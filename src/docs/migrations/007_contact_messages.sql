-- İletişim formu — Supabase SQL Editor'da çalıştırılacak
-- Bu dosya sadece referans içindir, App.jsx'ten otomatik çalışmaz.

create table if not exists contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  message text not null,
  created_at timestamptz not null default now()
);
alter table contact_messages enable row level security;

-- Giriş yapmamış ziyaretçiler dahil herkes mesaj gönderebilir
create policy "insert_anyone" on contact_messages
  for insert with check (true);

-- Gönderilen mesajları sadece admin okuyabilir
create policy "select_admin_only" on contact_messages
  for select using (auth.uid() in (select user_id from admin_users));
