-- Folder PIN protection: credentials stay in a private table, never in the public category API.
alter table public.video_categories
  add column if not exists is_pin_protected boolean not null default false;

create table if not exists public.category_pin_credentials (
  category_id uuid primary key references public.video_categories(id) on delete cascade,
  pin_salt text not null,
  pin_hash text not null,
  updated_at timestamptz not null default now()
);
alter table public.category_pin_credentials enable row level security;
revoke all on public.category_pin_credentials from anon, authenticated;

create table if not exists public.category_pin_attempts (
  id bigint generated always as identity primary key,
  category_id uuid not null references public.video_categories(id) on delete cascade,
  ip_hash text not null,
  attempted_at timestamptz not null default now()
);
create index if not exists category_pin_attempts_lookup_idx
  on public.category_pin_attempts(category_id, ip_hash, attempted_at desc);
alter table public.category_pin_attempts enable row level security;
revoke all on public.category_pin_attempts from anon, authenticated;

create or replace function public.is_video_category_pin_protected(p_category_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((select c.is_pin_protected from public.video_categories c where c.id = p_category_id), false);
$$;
revoke all on function public.is_video_category_pin_protected(uuid) from public;
grant execute on function public.is_video_category_pin_protected(uuid) to anon, authenticated;

drop policy if exists "Lecture publique des vidéos" on public.videos;
create policy "Lecture publique des vidéos"
on public.videos for select
using (
  (is_published = true and (category_id is null or not public.is_video_category_pin_protected(category_id)))
  or (select auth.uid()) = '6683090f-57d1-4d9b-b358-6107e909c40f'::uuid
);
