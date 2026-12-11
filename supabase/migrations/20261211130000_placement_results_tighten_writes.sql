-- Item 3: APPLY ONLY AFTER the vocabulary-placement-test change that saves
-- with the signed-in user's token is merged and live on Netlify.
--
-- Students: insert only their own rows, test_type 'pre'.
-- Admins:   insert any row (admin.html records post-tests).
-- Nobody but postgres / service_role may update rows.

drop policy if exists "public can insert placement results" on public.placement_results;
drop policy if exists "public can update placement results" on public.placement_results;

create policy "students insert own pre-test results"
  on public.placement_results for insert to authenticated
  with check (user_id = auth.uid() and test_type = 'pre');

create policy "admins insert placement results"
  on public.placement_results for insert to authenticated
  with check (public.is_admin(auth.uid()));
