-- Item 2: students may still update their own rounds (retest.html writes
-- words / status / notes / completed_at / ready_at), but only an admin may
-- set post_test_pct or post_test_result_id.
-- Same SECURITY INVOKER pattern as the profiles guard: postgres,
-- service_role and SECURITY DEFINER functions are not restricted.

create or replace function public.guard_vocab_round_post_test()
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
    if new.post_test_pct is not null or new.post_test_result_id is not null then
      raise exception 'Only an admin can set post_test_pct or post_test_result_id'
        using errcode = '42501';
    end if;
  else
    if new.post_test_pct is distinct from old.post_test_pct
       or new.post_test_result_id is distinct from old.post_test_result_id then
      raise exception 'Only an admin can change post_test_pct or post_test_result_id'
        using errcode = '42501';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_vocab_rounds_guard_post_test on public.vocab_training_groups;
create trigger trg_vocab_rounds_guard_post_test
  before insert or update on public.vocab_training_groups
  for each row execute function public.guard_vocab_round_post_test();
