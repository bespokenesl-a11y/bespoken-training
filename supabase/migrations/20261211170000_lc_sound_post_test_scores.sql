-- Per-sound Language Clarity post-test scores.
--
-- The admin enters a 0-100 score and the post-test date for each assigned
-- sound. 90 or higher = objective met (worked out on the page, not stored).
--
-- Who may write what, for the anon and authenticated roles:
--   * admins: anything (existing "admins full access" policy).
--   * trainers: only status, assigned_at and assigned_note on their own
--     students' sounds (existing RLS picks the rows; this trigger limits the
--     columns, so a trainer can't set a score or change the sound itself).
--   * students: read only (no write policy exists).
-- postgres, service_role and SECURITY DEFINER functions are not restricted.

alter table public.language_clarity_sound_objectives
  add column if not exists post_test_pct smallint,
  add column if not exists post_test_date date;

alter table public.language_clarity_sound_objectives
  add constraint language_clarity_sound_objectives_post_test_pct_range
    check (post_test_pct is null or post_test_pct between 0 and 100),
  add constraint language_clarity_sound_objectives_post_test_pair
    check ((post_test_pct is null) = (post_test_date is null));

create or replace function public.guard_lc_sound_objective_writes()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
declare
  trainer_columns text[] := array['status', 'assigned_at', 'assigned_note', 'updated_at'];
begin
  if current_user not in ('anon', 'authenticated') then
    return new;
  end if;
  if public.is_admin(auth.uid()) then
    return new;
  end if;

  if tg_op = 'INSERT' then
    if new.post_test_pct is not null or new.post_test_date is not null then
      raise exception 'Only an admin can record a post-test score.' using errcode = '42501';
    end if;
    return new;
  end if;

  if new.post_test_pct is distinct from old.post_test_pct
     or new.post_test_date is distinct from old.post_test_date then
    raise exception 'Only an admin can record a post-test score.' using errcode = '42501';
  end if;
  if (to_jsonb(new) - trainer_columns) is distinct from (to_jsonb(old) - trainer_columns) then
    raise exception 'Trainers can change only a sound''s assign status and note.' using errcode = '42501';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_lc_sound_objectives_guard on public.language_clarity_sound_objectives;
create trigger trg_lc_sound_objectives_guard
  before insert or update on public.language_clarity_sound_objectives
  for each row execute function public.guard_lc_sound_objective_writes();
