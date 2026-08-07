-- Terapist Onay Süreci — Supabase SQL Editor'da çalıştırılacak
-- Bu dosya sadece referans içindir, App.jsx'ten otomatik çalışmaz.

-- 1. admin_users tablosu
create table if not exists admin_users (
  user_id uuid primary key references auth.users(id),
  created_at timestamptz default now()
);
alter table admin_users enable row level security;
create policy "self_check_admin" on admin_users
  for select using (auth.uid() = user_id);

-- 2. therapists_nosql'a status kolonu
alter table therapists_nosql
  add column if not exists status text not null default 'pending'
  check (status in ('pending','approved','rejected'));

-- 3. Mevcut kayıtlı terapist profillerini onaylı say (geriye dönük kırılma olmasın)
update therapists_nosql set status = 'approved';

-- 4. RLS aktif et
alter table therapists_nosql enable row level security;

-- 5. Herkes onaylıları görebilir, terapist kendi satırını, admin hepsini görebilir
create policy "select_approved_or_own_or_admin" on therapists_nosql
  for select using (
    status = 'approved'
    or auth.uid() = user_id
    or auth.uid() in (select user_id from admin_users)
  );

-- 6. Terapist sadece kendi satırını oluşturabilir
create policy "insert_own_row" on therapists_nosql
  for insert with check (auth.uid() = user_id);

-- 7. status alanının sadece admin tarafından değiştirilebilmesi için trigger
create or replace function lock_therapist_status()
returns trigger as $$
begin
  if not (auth.uid() in (select user_id from admin_users)) then
    new.status := old.status;
  end if;
  return new;
end;
$$ language plpgsql security definer;

create trigger trg_lock_therapist_status
  before update on therapists_nosql
  for each row execute function lock_therapist_status();

-- 8. Terapist kendi satırını güncelleyebilir, admin herhangi birini güncelleyebilir
create policy "update_own_or_admin" on therapists_nosql
  for update using (
    auth.uid() = user_id
    or auth.uid() in (select user_id from admin_users)
  );

-- 9. Kendi hesabını ilk admin yap (SENİN kendi auth UID'inle değiştir)
-- UID'ini bulmak için: Supabase Dashboard → Authentication → Users → kendi e-postan → User UID kopyala
insert into admin_users (user_id) values ('ae997585-dcd1-4b85-8e1d-26a567a20183');

-- 10. Belge (diploma/lisans) referansı için kolon
alter table therapists_nosql
  add column if not exists diploma_path text;

-- 11. Storage bucket policy'leri
-- ÖNEMLİ: Önce Supabase Dashboard → Storage → "New bucket" → adı `therapist-documents`,
-- "Private" (public değil) olarak oluştur. Aşağıdaki policy'ler o bucket'ı korur.
create policy "therapist_upload_own_docs" on storage.objects
  for insert with check (
    bucket_id = 'therapist-documents'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "therapist_read_own_docs" on storage.objects
  for select using (
    bucket_id = 'therapist-documents'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or auth.uid() in (select user_id from admin_users)
    )
  );
