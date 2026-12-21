-- Move privileged authorization helpers out of the exposed public schema.
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;
create or replace function private.is_zavi_admin()
returns boolean language sql stable security definer set search_path=''
as $$ select lower(coalesce(auth.jwt()->>'email',''))='opc04382@gmail.com'
 or exists(select 1 from public.user_roles r where r.user_id=(select auth.uid()) and r.role in ('owner','admin')); $$;
revoke all on function private.is_zavi_admin() from public,anon,authenticated;
grant execute on function private.is_zavi_admin() to authenticated;
create or replace function private.current_zavi_role()
returns text language sql stable security definer set search_path=''
as $$ select case when lower(coalesce(auth.jwt()->>'email',''))='opc04382@gmail.com' then 'owner'
 else (select r.role from public.user_roles r where r.user_id=(select auth.uid()) limit 1) end; $$;
revoke all on function private.current_zavi_role() from public,anon,authenticated;
grant execute on function private.current_zavi_role() to authenticated;
create or replace function private.grant_zavi_admin(target_user_id uuid,target_email text,target_role text)
returns void language plpgsql security definer set search_path=''
as $$ declare caller_role text; begin
 caller_role:=private.current_zavi_role();
 if caller_role is null then raise exception 'Administrator access required'; end if;
 if target_role not in ('admin','owner') then raise exception 'Invalid role'; end if;
 if target_role='owner' and caller_role<>'owner' then raise exception 'Only the owner can grant owner access'; end if;
 insert into public.user_roles(user_id,email,role,granted_by,updated_at)
 values(target_user_id,lower(trim(target_email)),target_role,(select auth.uid()),now())
 on conflict(user_id) do update set email=excluded.email,role=excluded.role,granted_by=excluded.granted_by,updated_at=now();
end; $$;
revoke all on function private.grant_zavi_admin(uuid,text,text) from public,anon;
grant execute on function private.grant_zavi_admin(uuid,text,text) to authenticated;
create or replace function private.revoke_zavi_admin(target_user_id uuid)
returns void language plpgsql security definer set search_path=''
as $$ declare caller_role text; target_role text; begin
 caller_role:=private.current_zavi_role();
 select role into target_role from public.user_roles where user_id=target_user_id;
 if caller_role is null then raise exception 'Administrator access required'; end if;
 if target_role='owner' and caller_role<>'owner' then raise exception 'Only the owner can revoke owner access'; end if;
 delete from public.user_roles where user_id=target_user_id;
end; $$;
revoke all on function private.revoke_zavi_admin(uuid) from public,anon;
grant execute on function private.revoke_zavi_admin(uuid) to authenticated;
create or replace function public.is_zavi_admin()
returns boolean language sql stable security invoker set search_path=''
as $$ select private.is_zavi_admin(); $$;
revoke all on function public.is_zavi_admin() from public,anon;
grant execute on function public.is_zavi_admin() to authenticated;
create or replace function public.grant_zavi_admin(target_user_id uuid,target_email text,target_role text)
returns void language sql security invoker set search_path=''
as $$ select private.grant_zavi_admin(target_user_id,target_email,target_role); $$;
revoke all on function public.grant_zavi_admin(uuid,text,text) from public,anon;
grant execute on function public.grant_zavi_admin(uuid,text,text) to authenticated;
create or replace function public.revoke_zavi_admin(target_user_id uuid)
returns void language sql security invoker set search_path=''
as $$ select private.revoke_zavi_admin(target_user_id); $$;
revoke all on function public.revoke_zavi_admin(uuid) from public,anon;
grant execute on function public.revoke_zavi_admin(uuid) to authenticated;
create or replace function private.handle_new_zavi_user()
returns trigger language plpgsql security definer set search_path=''
as $$ begin
 insert into public.profiles(user_id,display_name)
 values(new.id,coalesce(new.raw_user_meta_data->>'full_name',split_part(new.email,'@',1))) on conflict(user_id) do nothing;
 if lower(coalesce(new.email,''))='opc04382@gmail.com' then
  insert into public.user_roles(user_id,email,role) values(new.id,lower(new.email),'owner')
  on conflict(user_id) do update set email=excluded.email,role='owner',updated_at=now();
 end if;
 return new;
end; $$;
revoke all on function private.handle_new_zavi_user() from public,anon,authenticated;
drop trigger if exists on_auth_user_created_zavi on auth.users;
create trigger on_auth_user_created_zavi after insert on auth.users for each row execute function private.handle_new_zavi_user();
drop function if exists public.handle_new_zavi_user();

drop policy if exists user_roles_read_admin_or_self on public.user_roles;
create policy user_roles_read_admin_or_self on public.user_roles for select to authenticated
using(user_id=(select auth.uid()) or (select private.is_zavi_admin()));
drop policy if exists app_public_config_admin_write on public.app_public_config;
create policy app_public_config_admin_insert on public.app_public_config for insert to authenticated with check((select private.is_zavi_admin()));
create policy app_public_config_admin_update on public.app_public_config for update to authenticated using((select private.is_zavi_admin())) with check((select private.is_zavi_admin()));
create policy app_public_config_admin_delete on public.app_public_config for delete to authenticated using((select private.is_zavi_admin()));
drop policy if exists faq_items_admin_write on public.faq_items;
create policy faq_items_admin_insert on public.faq_items for insert to authenticated with check((select private.is_zavi_admin()));
create policy faq_items_admin_update on public.faq_items for update to authenticated using((select private.is_zavi_admin())) with check((select private.is_zavi_admin()));
create policy faq_items_admin_delete on public.faq_items for delete to authenticated using((select private.is_zavi_admin()));
drop policy if exists pro_activations_admin_write on public.pro_activations;
create policy pro_activations_admin_insert on public.pro_activations for insert to authenticated with check((select private.is_zavi_admin()));
create policy pro_activations_admin_update on public.pro_activations for update to authenticated using((select private.is_zavi_admin())) with check((select private.is_zavi_admin()));
create policy pro_activations_admin_delete on public.pro_activations for delete to authenticated using((select private.is_zavi_admin()));
drop policy if exists "Authenticated users can read pro settings" on public.pro_settings;
drop policy if exists profile_owner_all on public.profiles;
drop policy if exists profiles_admin_select on public.profiles;
drop policy if exists profiles_admin_update on public.profiles;
create policy profiles_select_own_or_admin on public.profiles for select to authenticated
using(user_id=(select auth.uid()) or (select private.is_zavi_admin()));
create policy profiles_insert_own on public.profiles for insert to authenticated with check(user_id=(select auth.uid()));
create policy profiles_update_own_or_admin on public.profiles for update to authenticated
using(user_id=(select auth.uid()) or (select private.is_zavi_admin()))
with check(user_id=(select auth.uid()) or (select private.is_zavi_admin()));
drop policy if exists app_runtime_settings_admin_write on public.app_runtime_settings;
drop policy if exists app_runtime_settings_admin_update on public.app_runtime_settings;
drop policy if exists app_runtime_settings_admin_delete on public.app_runtime_settings;
create policy app_runtime_settings_admin_insert on public.app_runtime_settings for insert to authenticated with check((select private.is_zavi_admin()));
create policy app_runtime_settings_admin_update on public.app_runtime_settings for update to authenticated using((select private.is_zavi_admin())) with check((select private.is_zavi_admin()));
create policy app_runtime_settings_admin_delete on public.app_runtime_settings for delete to authenticated using((select private.is_zavi_admin()));
drop policy if exists media_assets_admin_insert on public.media_assets;
drop policy if exists media_assets_admin_update on public.media_assets;
drop policy if exists media_assets_admin_delete on public.media_assets;
create policy media_assets_admin_insert on public.media_assets for insert to authenticated with check((select private.is_zavi_admin()));
create policy media_assets_admin_update on public.media_assets for update to authenticated using((select private.is_zavi_admin())) with check((select private.is_zavi_admin()));
create policy media_assets_admin_delete on public.media_assets for delete to authenticated using((select private.is_zavi_admin()));
drop policy if exists voice_catalog_admin_insert on public.voice_catalog;
drop policy if exists voice_catalog_admin_update on public.voice_catalog;
drop policy if exists voice_catalog_admin_delete on public.voice_catalog;
create policy voice_catalog_admin_insert on public.voice_catalog for insert to authenticated with check((select private.is_zavi_admin()));
create policy voice_catalog_admin_update on public.voice_catalog for update to authenticated using((select private.is_zavi_admin())) with check((select private.is_zavi_admin()));
create policy voice_catalog_admin_delete on public.voice_catalog for delete to authenticated using((select private.is_zavi_admin()));
drop policy if exists pro_settings_admin_write on public.pro_settings;
create policy pro_settings_admin_update on public.pro_settings for update to authenticated using((select private.is_zavi_admin())) with check((select private.is_zavi_admin()));

drop function if exists public.current_zavi_role();
