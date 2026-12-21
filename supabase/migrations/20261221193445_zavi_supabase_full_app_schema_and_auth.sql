-- Additive Zavi AI schema migration. Existing user data is preserved.
create table if not exists public.user_roles (
 user_id uuid primary key references auth.users(id) on delete cascade,
 email text not null, role text not null check (role in ('owner','admin')),
 granted_by uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
alter table public.profiles
 add column if not exists onboarding_completed boolean not null default false,
 add column if not exists primary_goal text not null default 'Daily companion & desktop productivity',
 add column if not exists preferred_greeting text not null default 'Hey',
 add column if not exists selected_character text not null default 'assistant',
 add column if not exists custom_character_name text not null default 'Nova',
 add column if not exists custom_character_persona text not null default '',
 add column if not exists selected_voice_gender text not null default 'female',
 add column if not exists push_to_talk_key text not null default 'Backquote';
alter table public.user_settings
 add column if not exists ai_provider text not null default 'faizan-cloud',
 add column if not exists custom_endpoint_url text not null default '',
 add column if not exists custom_model_name text not null default 'gpt-4o-mini',
 add column if not exists voice_pitch numeric not null default 1,
 add column if not exists voice_rate numeric not null default 1,
 add column if not exists speech_language text not null default 'en-US';
alter table public.user_skills add column if not exists action_type text not null default 'prompt';
alter table public.messages
 add column if not exists character_id text not null default 'assistant',
 add column if not exists voice_gender text not null default 'female';

create table if not exists public.app_public_config (
 id smallint primary key default 1 check (id=1), brand_name text not null default 'Zavi AI',
 support_email text not null default 'support@faizanservice.com', whatsapp_number text not null default '',
 allow_public_registration boolean not null default true, free_release_active boolean not null default true,
 lifetime_price_label text not null default 'FREE', github_owner text not null default 'opc04382-cyber',
 github_repo text not null default 'Zavi-ai-3', installer_asset_name text not null default 'Zavi-AI-Setup.exe',
 app_version text not null default '1.0.0', announcement_banner text not null default '',
 update_notes text not null default '', cloud_ai_enabled boolean not null default true,
 updated_at timestamptz not null default now()
);
insert into public.app_public_config(id) values(1) on conflict(id) do nothing;
create table if not exists public.faq_items (
 id uuid primary key default gen_random_uuid(), question text not null, answer text not null,
 category text not null default 'General', order_index integer not null default 1,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.reviews (
 id uuid primary key default gen_random_uuid(), author_uid uuid not null references auth.users(id) on delete cascade,
 author_name text not null, platform_label text not null default 'Windows · Zavi AI',
 rating integer not null check(rating between 1 and 5), quote text not null,
 status text not null default 'pending' check(status in ('pending','approved','rejected')),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.purchase_proofs (
 id uuid primary key default gen_random_uuid(), submitter_uid uuid not null references auth.users(id) on delete cascade,
 payer_name text not null, whatsapp_number text not null default '', transaction_reference text not null,
 amount_paid text not null, plan_name text not null,
 status text not null default 'pending' check(status in ('pending','approved','rejected')),
 owner_note text not null default '', created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.support_tickets (
 id uuid primary key default gen_random_uuid(), submitter_uid uuid not null references auth.users(id) on delete cascade,
 sender_name text not null, sender_email text not null, subject text not null, message text not null,
 status text not null default 'open' check(status in ('open','in_progress','resolved')),
 admin_reply text not null default '', created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);

create or replace function public.is_zavi_admin()
returns boolean language sql stable security definer set search_path=''
as $$ select lower(coalesce(auth.jwt()->>'email',''))='opc04382@gmail.com'
 or exists(select 1 from public.user_roles r where r.user_id=(select auth.uid()) and r.role in ('owner','admin')); $$;
revoke all on function public.is_zavi_admin() from public;
grant execute on function public.is_zavi_admin() to authenticated;
create or replace function public.current_zavi_role()
returns text language sql stable security definer set search_path=''
as $$ select case when lower(coalesce(auth.jwt()->>'email',''))='opc04382@gmail.com' then 'owner'
 else (select r.role from public.user_roles r where r.user_id=(select auth.uid()) limit 1) end; $$;
revoke all on function public.current_zavi_role() from public;
grant execute on function public.current_zavi_role() to authenticated;
create or replace function public.grant_zavi_admin(target_user_id uuid,target_email text,target_role text)
returns void language plpgsql security definer set search_path=''
as $$ declare caller_role text; begin
 caller_role:=public.current_zavi_role();
 if caller_role is null then raise exception 'Administrator access required'; end if;
 if target_role not in ('admin','owner') then raise exception 'Invalid role'; end if;
 if target_role='owner' and caller_role<>'owner' then raise exception 'Only the owner can grant owner access'; end if;
 insert into public.user_roles(user_id,email,role,granted_by,updated_at)
 values(target_user_id,lower(trim(target_email)),target_role,(select auth.uid()),now())
 on conflict(user_id) do update set email=excluded.email,role=excluded.role,granted_by=excluded.granted_by,updated_at=now();
end; $$;
revoke all on function public.grant_zavi_admin(uuid,text,text) from public;
grant execute on function public.grant_zavi_admin(uuid,text,text) to authenticated;
create or replace function public.revoke_zavi_admin(target_user_id uuid)
returns void language plpgsql security definer set search_path=''
as $$ declare caller_role text; target_role text; begin
 caller_role:=public.current_zavi_role();
 select role into target_role from public.user_roles where user_id=target_user_id;
 if caller_role is null then raise exception 'Administrator access required'; end if;
 if target_role='owner' and caller_role<>'owner' then raise exception 'Only the owner can revoke owner access'; end if;
 delete from public.user_roles where user_id=target_user_id;
end; $$;
revoke all on function public.revoke_zavi_admin(uuid) from public;
grant execute on function public.revoke_zavi_admin(uuid) to authenticated;
create or replace function public.handle_new_zavi_user()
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
drop trigger if exists on_auth_user_created_zavi on auth.users;
create trigger on_auth_user_created_zavi after insert on auth.users for each row execute function public.handle_new_zavi_user();
insert into public.profiles(user_id,display_name)
select id,coalesce(raw_user_meta_data->>'full_name',split_part(email,'@',1)) from auth.users on conflict(user_id) do nothing;
insert into public.user_roles(user_id,email,role)
select id,lower(email),'owner' from auth.users where lower(email)='opc04382@gmail.com'
on conflict(user_id) do update set email=excluded.email,role='owner',updated_at=now();

-- Remove duplicate legacy policies and replace with owner/admin-scoped policies.
drop policy if exists conversations_owner_all on public.conversations;
drop policy if exists messages_owner_all on public.messages;
drop policy if exists paired_devices_owner_all on public.paired_devices;
drop policy if exists user_settings_owner_all on public.user_settings;
drop policy if exists profiles_owner_all on public.profiles;
drop policy if exists "Admin can manage pro activations" on public.pro_activations;
drop policy if exists "Users can read own pro activation" on public.pro_activations;
drop policy if exists "Admin can manage pro settings" on public.pro_settings;
drop policy if exists pro_settings_admin_read on public.pro_settings;
drop policy if exists app_runtime_settings_admin_all on public.app_runtime_settings;
drop policy if exists media_assets_admin_all on public.media_assets;
drop policy if exists voice_catalog_admin_all on public.voice_catalog;

alter table public.user_roles enable row level security;
alter table public.app_public_config enable row level security;
alter table public.faq_items enable row level security;
alter table public.reviews enable row level security;
alter table public.purchase_proofs enable row level security;
alter table public.support_tickets enable row level security;
create policy user_roles_read_admin_or_self on public.user_roles for select to authenticated
using(user_id=(select auth.uid()) or (select public.is_zavi_admin()));
create policy app_public_config_read_all on public.app_public_config for select to anon,authenticated using(true);
create policy app_public_config_admin_write on public.app_public_config for all to authenticated
using((select public.is_zavi_admin())) with check((select public.is_zavi_admin()));
create policy faq_items_read_all on public.faq_items for select to anon,authenticated using(true);
create policy faq_items_admin_write on public.faq_items for all to authenticated
using((select public.is_zavi_admin())) with check((select public.is_zavi_admin()));
create policy reviews_read_public_approved on public.reviews for select to anon,authenticated
using(status='approved' or author_uid=(select auth.uid()) or (select public.is_zavi_admin()));
create policy reviews_insert_own on public.reviews for insert to authenticated with check(author_uid=(select auth.uid()));
create policy reviews_admin_update on public.reviews for update to authenticated
using((select public.is_zavi_admin())) with check((select public.is_zavi_admin()));
create policy purchase_proofs_owner_read_insert on public.purchase_proofs for select to authenticated
using(submitter_uid=(select auth.uid()) or (select public.is_zavi_admin()));
create policy purchase_proofs_insert_own on public.purchase_proofs for insert to authenticated with check(submitter_uid=(select auth.uid()));
create policy purchase_proofs_admin_update on public.purchase_proofs for update to authenticated
using((select public.is_zavi_admin())) with check((select public.is_zavi_admin()));
create policy support_tickets_owner_read_insert on public.support_tickets for select to authenticated
using(submitter_uid=(select auth.uid()) or (select public.is_zavi_admin()));
create policy support_tickets_insert_own on public.support_tickets for insert to authenticated with check(submitter_uid=(select auth.uid()));
create policy support_tickets_admin_update on public.support_tickets for update to authenticated
using((select public.is_zavi_admin())) with check((select public.is_zavi_admin()));

create policy app_runtime_settings_admin_write on public.app_runtime_settings for insert to authenticated with check((select public.is_zavi_admin()));
create policy app_runtime_settings_admin_update on public.app_runtime_settings for update to authenticated using((select public.is_zavi_admin())) with check((select public.is_zavi_admin()));
create policy app_runtime_settings_admin_delete on public.app_runtime_settings for delete to authenticated using((select public.is_zavi_admin()));
create policy media_assets_admin_insert on public.media_assets for insert to authenticated with check((select public.is_zavi_admin()));
create policy media_assets_admin_update on public.media_assets for update to authenticated using((select public.is_zavi_admin())) with check((select public.is_zavi_admin()));
create policy media_assets_admin_delete on public.media_assets for delete to authenticated using((select public.is_zavi_admin()));
create policy voice_catalog_admin_insert on public.voice_catalog for insert to authenticated with check((select public.is_zavi_admin()));
create policy voice_catalog_admin_update on public.voice_catalog for update to authenticated using((select public.is_zavi_admin())) with check((select public.is_zavi_admin()));
create policy voice_catalog_admin_delete on public.voice_catalog for delete to authenticated using((select public.is_zavi_admin()));

create policy profiles_admin_select on public.profiles for select to authenticated using((select public.is_zavi_admin()));
create policy profiles_admin_update on public.profiles for update to authenticated using((select public.is_zavi_admin())) with check((select public.is_zavi_admin()));
create policy pro_settings_authenticated_read on public.pro_settings for select to anon,authenticated using(true);
create policy pro_settings_admin_write on public.pro_settings for update to authenticated using((select public.is_zavi_admin())) with check((select public.is_zavi_admin()));

grant select on public.app_public_config,public.faq_items,public.pro_settings to anon,authenticated;
grant select,insert,update,delete on public.profiles,public.user_settings,public.user_memories,public.user_skills,public.conversations,public.messages,public.paired_devices to authenticated;
grant select on public.user_roles to authenticated;
grant select,insert,update,delete on public.reviews,public.purchase_proofs,public.support_tickets to authenticated;
grant select on public.voice_catalog,public.media_assets,public.app_runtime_settings to authenticated;
grant usage,select on all sequences in schema public to authenticated;
