-- Robolingo Webchat (LINE OA) Database Schema
-- Run this SQL in Supabase SQL Editor

-- 1. Table: line_users
create table if not exists public.line_users (
  id text primary key,
  display_name text not null default 'LINE User',
  picture_url text,
  status_message text,
  last_message text,
  last_message_at timestamptz default now(),
  unread_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Table: messages
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  line_user_id text not null references public.line_users(id) on delete cascade,
  sender_type text not null check (sender_type in ('user', 'admin')),
  message_type text not null default 'text' check (message_type in ('text', 'sticker', 'image', 'other')),
  content text not null,
  line_message_id text unique,
  created_at timestamptz not null default now()
);

-- 3. Indexes for fast chat queries
create index if not exists idx_line_users_last_message_at
  on public.line_users (last_message_at desc);

create index if not exists idx_messages_line_user_created
  on public.messages (line_user_id, created_at asc);

-- 4. Enable Row Level Security (RLS)
alter table public.line_users enable row level security;
alter table public.messages enable row level security;

-- Allow read-only access for anon key so browser Supabase Realtime can receive updates
-- (All writes go through Next.js API routes using SUPABASE_SERVICE_ROLE_KEY)
drop policy if exists "Allow public read on line_users" on public.line_users;
create policy "Allow public read on line_users"
  on public.line_users for select
  using (true);

drop policy if exists "Allow public read on messages" on public.messages;
create policy "Allow public read on messages"
  on public.messages for select
  using (true);

-- 5. Enable Supabase Realtime on both tables
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'line_users'
  ) then
    alter publication supabase_realtime add table public.line_users;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'messages'
  ) then
    alter publication supabase_realtime add table public.messages;
  end if;
end $$;
