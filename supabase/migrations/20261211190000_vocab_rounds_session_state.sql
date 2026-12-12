-- Saved progress for a training round in progress (retest.html "Save and exit"
-- and resume from any device). Holds only what the page needs to pick up
-- where the student left off: round id, question order and position, each
-- word's pass/step, results so far, saved_at and a version number. No correct
-- answers. Null when no round is in progress; cleared when the round's final
-- save succeeds.
--
-- Access: the existing policies already let a student update only their own
-- rounds ("users update own vocab training groups": user_id = auth.uid()),
-- admins have full access, trainers read only. The existing guard trigger
-- still stops students from setting post_test_pct / post_test_result_id.
-- Nothing else changes.

alter table public.vocab_training_groups
  add column if not exists session_state jsonb;

-- Keep it a small JSON object (a full 10-word round is about 3 KB).
alter table public.vocab_training_groups
  drop constraint if exists vocab_training_groups_session_state_shape;
alter table public.vocab_training_groups
  add constraint vocab_training_groups_session_state_shape
  check (session_state is null
         or (jsonb_typeof(session_state) = 'object'
             and pg_column_size(session_state) <= 65536));

comment on column public.vocab_training_groups.session_state is
  'Progress of an unfinished training round (retest.html). Null when not in progress. Not a result: admin and trainer views read words/status only.';
