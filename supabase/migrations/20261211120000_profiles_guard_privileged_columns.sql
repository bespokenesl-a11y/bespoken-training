-- Item 1: non-admins may not set or change is_admin, is_trainer, trainer_id,
-- trainer_frozen on public.profiles (insert or update).
--
-- SECURITY INVOKER on purpose: current_user is the role PostgREST switched to
-- (anon / authenticated). Inside SECURITY DEFINER functions such as
-- claim_trainer_approval() and handle_new_user(), current_user is the
-- function owner (postgres), so those keep working. postgres, service_role
-- (edge functions) and the SQL editor are not restricted.

create or replace function public.guard_profile_privileged_columns()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  if current_user not in ('anon', 'authenticated') then
    return new;
  end if;

  if public.is_admin(auth.uid()) then
    return new;
  end if;

  if tg_op = 'INSERT' then
    if new.is_admin is distinct from false
       or new.is_trainer is distinct from false
       or new.trainer_frozen is distinct from false
       or new.trainer_id is not null then
      raise exception 'Only an admin can set is_admin, is_trainer, trainer_id or trainer_frozen'
        using errcode = '42501';
    end if;
  else
    if new.is_admin is distinct from old.is_admin
       or new.is_trainer is distinct from old.is_trainer
       or new.trainer_frozen is distinct from old.trainer_frozen
       or new.trainer_id is distinct from old.trainer_id then
      raise exception 'Only an admin can change is_admin, is_trainer, trainer_id or trainer_frozen'
        using errcode = '42501';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_profiles_guard_privileged_columns on public.profiles;
create trigger trg_profiles_guard_privileged_columns
  before insert or update on public.profiles
  for each row execute function public.guard_profile_privileged_columns();
