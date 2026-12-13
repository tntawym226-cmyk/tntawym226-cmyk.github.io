-- ============================================================
-- TANTAWE — الحساب والمزامنة: جداول قاعدة البيانات وصلاحياتها
-- ------------------------------------------------------------
-- شغّل الملف ده مرة واحدة في Supabase: SQL Editor → New query → الصق → Run.
-- آمن لو شغّلته تاني (كل حاجة بتتعمل «لو مش موجودة»).
--
-- القاعدة: كل صف ليه صاحب (user_id / id = صاحب الحساب)، والصلاحيات (RLS)
-- بتمنع أي مستخدم يقرا أو يكتب صف مش بتاعه. مفيش أي مفتاح سري هنا.
-- ============================================================

-- ------------------------------------------------------------
-- 1) بيانات الزائر: الاسم والإيميل والموافقة على النشرة
-- ------------------------------------------------------------
create table if not exists public.profiles (
  id               uuid primary key references auth.users (id) on delete cascade,
  full_name        text,
  email            text,
  marketing_opt_in boolean not null default false,
  consent_at       timestamptz,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "profiles: read own"   on public.profiles;
drop policy if exists "profiles: insert own" on public.profiles;
drop policy if exists "profiles: update own" on public.profiles;

create policy "profiles: read own" on public.profiles
  for select to authenticated
  using (auth.uid() = id);

create policy "profiles: insert own" on public.profiles
  for insert to authenticated
  with check (auth.uid() = id);

create policy "profiles: update own" on public.profiles
  for update to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

revoke all on public.profiles from anon;
grant select, insert, update on public.profiles to authenticated;

-- ------------------------------------------------------------
-- 2) حالة الأدوات والبرامج: مفتاح + قيمته، لكل مستخدم
-- ------------------------------------------------------------
create table if not exists public.app_state (
  user_id    uuid not null references auth.users (id) on delete cascade,
  key        text not null,
  value      text not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, key)
);

alter table public.app_state enable row level security;

drop policy if exists "app_state: read own"   on public.app_state;
drop policy if exists "app_state: insert own" on public.app_state;
drop policy if exists "app_state: update own" on public.app_state;
drop policy if exists "app_state: delete own" on public.app_state;

create policy "app_state: read own" on public.app_state
  for select to authenticated
  using (auth.uid() = user_id);

create policy "app_state: insert own" on public.app_state
  for insert to authenticated
  with check (auth.uid() = user_id);

create policy "app_state: update own" on public.app_state
  for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "app_state: delete own" on public.app_state
  for delete to authenticated
  using (auth.uid() = user_id);

revoke all on public.app_state from anon;
grant select, insert, update, delete on public.app_state to authenticated;

-- ------------------------------------------------------------
-- 3) وقت التعديل بيتكتب من السيرفر، مش من جهاز الزائر
--    (عشان المقارنة بين جهازين تبقى على نفس الساعة)
-- ------------------------------------------------------------
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_touch on public.profiles;
create trigger profiles_touch
  before insert or update on public.profiles
  for each row execute function public.touch_updated_at();

drop trigger if exists app_state_touch on public.app_state;
create trigger app_state_touch
  before insert or update on public.app_state
  for each row execute function public.touch_updated_at();

-- ------------------------------------------------------------
-- 4) صف البيانات بيتعمل لوحده أول مرة المستخدم يدخل
--    (كمان لو الحساب اتعمل قبل ما الجداول دي تتعمل)
-- ------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, email, marketing_opt_in, consent_at)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    new.email,
    coalesce((new.raw_user_meta_data ->> 'marketing_opt_in')::boolean, false),
    case when coalesce((new.raw_user_meta_data ->> 'marketing_opt_in')::boolean, false)
         then now() else null end
  )
  on conflict (id) do update
    set email = excluded.email,
        full_name = coalesce(nullif(excluded.full_name, ''), public.profiles.full_name);
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ------------------------------------------------------------
-- 5) كام صف في كل جدول (للمراجعة السريعة من الداشبورد)
-- ------------------------------------------------------------
create or replace view public.signups_summary as
  select
    count(*)                                          as total_accounts,
    count(*) filter (where marketing_opt_in)           as newsletter_yes,
    max(created_at)                                    as newest
  from public.profiles;

revoke all on public.signups_summary from anon, authenticated;
