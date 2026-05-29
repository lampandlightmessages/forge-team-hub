-- =============================================
-- FORGE TEAM HUB - Supabase Schema
-- Run this in your Supabase SQL editor
-- =============================================

-- PROFILES (extends auth.users)
create table public.profiles (
  id uuid references auth.users(id) on delete cascade primary key,
  display_name text not null,
  email text not null,
  role text not null default 'viewer' check (role in ('admin', 'assistant', 'viewer')),
  created_at timestamptz default now()
);

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, email, display_name)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1))
  );
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ANNOUNCEMENTS
create table public.announcements (
  id uuid default gen_random_uuid() primary key,
  title text not null,
  body text not null,
  pinned boolean default false,
  posted_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz default now()
);

-- WEEKLY SCHEDULE
create table public.weekly_schedule (
  id uuid default gen_random_uuid() primary key,
  day_of_week text not null check (day_of_week in ('Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday')),
  content_type text not null,
  title text not null,
  notes text,
  sort_order int default 0,
  created_at timestamptz default now()
);

-- SCHEDULE ITEMS (checklist completions)
create table public.schedule_items (
  id uuid default gen_random_uuid() primary key,
  schedule_id uuid references public.weekly_schedule(id) on delete cascade,
  completed boolean default false,
  completed_by uuid references public.profiles(id) on delete set null,
  completed_at timestamptz
);

-- DEV UPDATES
create table public.dev_updates (
  id uuid default gen_random_uuid() primary key,
  version text not null,
  summary text not null,
  details text,
  posted_by uuid references public.profiles(id) on delete set null,
  posted_at timestamptz default now()
);

-- =============================================
-- ROW LEVEL SECURITY
-- =============================================

alter table public.profiles enable row level security;
alter table public.announcements enable row level security;
alter table public.weekly_schedule enable row level security;
alter table public.schedule_items enable row level security;
alter table public.dev_updates enable row level security;

-- Helper: get current user role
create or replace function public.get_my_role()
returns text as $$
  select role from public.profiles where id = auth.uid();
$$ language sql security definer stable;

-- PROFILES policies
create policy "Users can read all profiles"
  on public.profiles for select
  to authenticated using (true);

create policy "Users can update own profile"
  on public.profiles for update
  to authenticated using (id = auth.uid());

create policy "Admins can update any profile"
  on public.profiles for update
  to authenticated using (public.get_my_role() = 'admin');

-- ANNOUNCEMENTS policies
create policy "Authenticated users can read announcements"
  on public.announcements for select
  to authenticated using (true);

create policy "Admins can insert announcements"
  on public.announcements for insert
  to authenticated with check (public.get_my_role() = 'admin');

create policy "Admins can update announcements"
  on public.announcements for update
  to authenticated using (public.get_my_role() = 'admin');

create policy "Admins can delete announcements"
  on public.announcements for delete
  to authenticated using (public.get_my_role() = 'admin');

-- WEEKLY SCHEDULE policies
create policy "Authenticated users can read schedule"
  on public.weekly_schedule for select
  to authenticated using (true);

create policy "Admins can manage schedule"
  on public.weekly_schedule for all
  to authenticated using (public.get_my_role() = 'admin')
  with check (public.get_my_role() = 'admin');

-- SCHEDULE ITEMS policies
create policy "Authenticated users can read schedule items"
  on public.schedule_items for select
  to authenticated using (true);

create policy "Authenticated users can upsert schedule items"
  on public.schedule_items for insert
  to authenticated with check (true);

create policy "Authenticated users can update schedule items"
  on public.schedule_items for update
  to authenticated using (true);

-- DEV UPDATES policies
create policy "Authenticated users can read dev updates"
  on public.dev_updates for select
  to authenticated using (true);

create policy "Admins can manage dev updates"
  on public.dev_updates for all
  to authenticated using (public.get_my_role() = 'admin')
  with check (public.get_my_role() = 'admin');

-- =============================================
-- REALTIME
-- Enable realtime on all tables in Supabase dashboard:
-- Database > Replication > enable for:
--   announcements, weekly_schedule, schedule_items, dev_updates
-- =============================================
