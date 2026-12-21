drop policy if exists media_assets_read_active on public.media_assets;
create policy media_assets_read_active on public.media_assets for select to authenticated
using(is_active=true or (select private.is_zavi_admin()));
drop policy if exists voice_catalog_read_active on public.voice_catalog;
create policy voice_catalog_read_active on public.voice_catalog for select to authenticated
using(is_active=true or (select private.is_zavi_admin()));
drop policy if exists pro_activations_owner_read on public.pro_activations;
create policy pro_activations_owner_read on public.pro_activations for select to authenticated
using(user_id=(select auth.uid()) or (select private.is_zavi_admin()));
