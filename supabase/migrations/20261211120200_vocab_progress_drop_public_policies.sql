-- Item 5: vocab_progress is unused (0 rows; no reference in any repo, edge
-- function, view or database function as of 2026-12-11). Remove its public
-- read / insert / update policies. The admin read policy stays.

drop policy if exists "public can read vocab progress"   on public.vocab_progress;
drop policy if exists "public can insert vocab progress" on public.vocab_progress;
drop policy if exists "public can update vocab progress" on public.vocab_progress;
