-- appointments RLS — Supabase SQL Editor'da çalıştırılacak
-- Bu dosya sadece referans içindir, App.jsx'ten otomatik çalışmaz.

alter table appointments enable row level security;

create policy "select_own_or_therapist_or_admin" on appointments
  for select using (
    auth.uid()::text = user_id::text
    or auth.uid()::text = therapist_id::text
    or auth.uid() in (select user_id from admin_users)
  );

create policy "insert_own" on appointments
  for insert with check (auth.uid()::text = user_id::text);

create policy "update_own_or_therapist_or_admin" on appointments
  for update using (
    auth.uid()::text = user_id::text
    or auth.uid()::text = therapist_id::text
    or auth.uid() in (select user_id from admin_users)
  );

-- Danışan-terapist ilişkisi henüz kurulmamış biri için (randevu almadan
-- önce dolu saatleri görebilmek amacıyla) sadece tarih/saat döndüren,
-- isim/not/ödeme bilgisi sızdırmayan dar bir fonksiyon:
create or replace function get_booked_slots(p_therapist_id text, p_date text)
returns table(slot_time text) as $$
  select a.time::text as slot_time
  from appointments a
  where a.therapist_id::text = p_therapist_id
    and a.date::text = p_date
    and a.status <> 'cancelled';
$$ language sql security definer stable;

grant execute on function get_booked_slots(text, text) to anon, authenticated;
