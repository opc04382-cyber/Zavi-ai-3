drop policy if exists reviews_read_public_approved on public.reviews;
create policy reviews_read_public_approved on public.reviews for select to anon using(status='approved');
create policy reviews_owner_or_admin_read on public.reviews for select to authenticated
using(status='approved' or author_uid=(select auth.uid()) or (select private.is_zavi_admin()));
grant select on public.reviews to anon;
