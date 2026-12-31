-- CRIP Smart Guide — SOS Live Chat Realtime Tables (v2: Multi-Passenger Triage & Staff Assignment)
-- Safe to run on both fresh databases and existing databases (idempotent).
-- Run in Supabase Dashboard -> SQL Editor -> New query -> Run

-- 1. Passenger SOS Chat Sessions
create table if not exists public.sos_chat_sessions (
  id text primary key,
  ship_name text default '',
  language text default 'en',
  passenger_label text default '',
  status text default 'open',
  priority text default 'normal',
  assigned_to text default '',
  unread_admin integer default 0,
  last_message text default '',
  last_message_at timestamptz default now(),
  created_at timestamptz default now()
);

-- Safe incremental columns if table already existed from v1
alter table public.sos_chat_sessions add column if not exists priority text default 'normal';
alter table public.sos_chat_sessions add column if not exists assigned_to text default '';

create index if not exists idx_sos_sessions_priority_time
  on public.sos_chat_sessions (status, priority, last_message_at desc);

-- 2. 2-Way SOS Chat Messages
create table if not exists public.sos_chat_messages (
  id uuid primary key default gen_random_uuid(),
  session_id text not null references public.sos_chat_sessions(id) on delete cascade,
  sender text not null check (sender in ('passenger', 'admin')),
  sender_name text default '',
  text text not null,
  translated_text text default '',
  gps jsonb default null,
  created_at timestamptz default now()
);

-- Safe incremental column if messages table already existed from v1/v2
alter table public.sos_chat_messages add column if not exists sender_name text default '';

create index if not exists idx_sos_messages_session_time
  on public.sos_chat_messages (session_id, created_at);

-- 3. Row Level Security & Grants (public passenger & admin CMS access)
grant select, insert, update, delete on public.sos_chat_sessions to anon, authenticated;
grant select, insert, update, delete on public.sos_chat_messages to anon, authenticated;

alter table public.sos_chat_sessions enable row level security;
alter table public.sos_chat_messages enable row level security;

drop policy if exists "Allow public read/write sos_chat_sessions" on public.sos_chat_sessions;
create policy "Allow public read/write sos_chat_sessions"
  on public.sos_chat_sessions for all using (true) with check (true);

drop policy if exists "Allow public read/write sos_chat_messages" on public.sos_chat_messages;
create policy "Allow public read/write sos_chat_messages"
  on public.sos_chat_messages for all using (true) with check (true);

-- 4. Enable Supabase Realtime publication
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'sos_chat_sessions'
  ) then
    alter publication supabase_realtime add table public.sos_chat_sessions;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'sos_chat_messages'
  ) then
    alter publication supabase_realtime add table public.sos_chat_messages;
  end if;
end $$;
