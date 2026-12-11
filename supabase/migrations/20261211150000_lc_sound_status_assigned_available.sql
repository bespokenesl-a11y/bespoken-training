-- Item 6: Language Clarity sounds have only two statuses, assigned and
-- available. Every "practicing" or "resolved" row becomes "assigned", then
-- the check constraint drops the two old values.
--
-- APPLY ONLY AFTER the staff-roster code (one Assign/Unassign toggle) is
-- live on GitHub Pages, so no page writes the old statuses afterwards.
-- resolved_at is left as history; nothing reads it any more.

update public.language_clarity_sound_objectives
   set status = 'assigned',
       assigned_at = coalesce(assigned_at, now())
 where status in ('practicing', 'resolved');

alter table public.language_clarity_sound_objectives
  drop constraint language_clarity_sound_objectives_status_check;

alter table public.language_clarity_sound_objectives
  add constraint language_clarity_sound_objectives_status_check
  check (status in ('available', 'assigned'));
