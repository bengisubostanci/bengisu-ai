-- Regresyon testi sırasında bulunan 2 açığın düzeltmesi — Supabase SQL Editor'da
-- zaten çalıştırıldı, bu dosya sadece referans/kayıt amaçlıdır.

-- 1. therapists_nosql'da bu migration'lardan ÖNCE var olan, çok gevşek
-- (herkese select/insert/update izni veren) eski politikaları kaldır.
-- Bu politikalar 002_therapist_approval.sql'deki kısıtlayıcı politikalarla
-- "OR" ile birleştiği için onay durumu (status) hiçe sayılıyordu.
drop policy if exists "Herkes profil ekleyebilir veya güncelleyebilir" on therapists_nosql;
drop policy if exists "Herkes profil görebilir" on therapists_nosql;
drop policy if exists "Herkes profil güncelleyebilir" on therapists_nosql;
drop policy if exists "Terapist profilleri herkese açık" on therapists_nosql;

-- 2. sessions_nosql (seans transkriptleri — özel nitelikli sağlık verisi)
-- tablosunda RLS hiç yoktu, anon key ile herkese açıktı.
alter table sessions_nosql enable row level security;

create policy "select_related_or_admin" on sessions_nosql
  for select using (
    auth.uid()::text = therapist_id::text
    or auth.uid() in (select user_id from admin_users)
    or exists (
      select 1 from appointments a
      where a.id::text = sessions_nosql.customer_id::text
      and a.user_id::text = auth.uid()::text
    )
  );

create policy "insert_related" on sessions_nosql
  for insert with check (
    auth.uid()::text = therapist_id::text
    or exists (
      select 1 from appointments a
      where a.id::text = sessions_nosql.customer_id::text
      and a.user_id::text = auth.uid()::text
    )
  );

create policy "update_related_or_admin" on sessions_nosql
  for update using (
    auth.uid()::text = therapist_id::text
    or auth.uid() in (select user_id from admin_users)
  );
