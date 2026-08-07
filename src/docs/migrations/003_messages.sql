-- Gerçek Mesajlaşma — Supabase SQL Editor'da çalıştırılacak
-- Bu dosya sadece referans içindir, App.jsx'ten otomatik çalışmaz.

create table if not exists messages (
  id uuid primary key default gen_random_uuid(),
  thread_client_id uuid not null references auth.users(id),
  thread_therapist_id uuid not null references auth.users(id),
  sender_id uuid not null references auth.users(id),
  sender_name text not null,
  body text not null,
  created_at timestamptz not null default now()
);
alter table messages enable row level security;

create policy "select_own_thread" on messages
  for select using (auth.uid() = thread_client_id or auth.uid() = thread_therapist_id);

create policy "insert_own_message" on messages
  for insert with check (
    auth.uid() = sender_id
    and (auth.uid() = thread_client_id or auth.uid() = thread_therapist_id)
  );

-- ÖNEMLİ (SQL ile yapılamaz — manuel adım):
-- Supabase Dashboard → Database → Replication → "messages" tablosunun
-- yanındaki toggle'ı aç, böylece INSERT'ler anlık (realtime) olarak
-- karşı tarafa iletilir. Bu adım atlanırsa mesajlar sadece sayfa
-- yenilendiğinde görünür, anlık gelmez.
