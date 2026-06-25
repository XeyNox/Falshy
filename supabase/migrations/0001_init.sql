-- Works table
create table if not exists public.works (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  description text,
  category text,
  image_path text not null,
  published boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists works_published_order_idx
  on public.works (published, sort_order);

-- Row Level Security
alter table public.works enable row level security;

-- Public can read only published works
create policy "public reads published works"
  on public.works for select
  using (published = true);

-- WARNING: The following authenticated policies (read/write/delete) grant full access
-- to ANY authenticated user — effectively treating every authenticated user as admin.
-- This is safe ONLY while public sign-up is disabled (see docs/supabase-setup.md).
-- Phase 3 MUST scope these policies by role/claim before visitor accounts are added.
-- Authenticated admin can read everything (incl. drafts)
create policy "admin reads all works"
  on public.works for select to authenticated
  using (true);

-- Authenticated admin can write
create policy "admin inserts works"
  on public.works for insert to authenticated with check (true);
create policy "admin updates works"
  on public.works for update to authenticated using (true) with check (true);
create policy "admin deletes works"
  on public.works for delete to authenticated using (true);

-- Storage bucket for images (public read)
insert into storage.buckets (id, name, public)
values ('works', 'works', true)
on conflict (id) do nothing;

create policy "public reads work images"
  on storage.objects for select
  using (bucket_id = 'works');
create policy "admin uploads work images"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'works');
create policy "admin updates work images"
  on storage.objects for update to authenticated
  using (bucket_id = 'works');
create policy "admin deletes work images"
  on storage.objects for delete to authenticated
  using (bucket_id = 'works');
