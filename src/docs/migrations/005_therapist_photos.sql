-- Terapist profil fotoğrafı — Supabase SQL Editor'da çalıştırılacak
-- Bu dosya sadece referans içindir, App.jsx'ten otomatik çalışmaz.

-- ÖNEMLİ (manuel adım): Önce Supabase Dashboard → Storage → "New bucket"
-- → adı `therapist-photos` → bu sefer "Public bucket" AÇIK (diploma
-- bucket'ının aksine, profil fotoğrafı danışanlara herkese açık
-- görünmeli).

create policy "therapist_upload_own_photo" on storage.objects
  for insert with check (
    bucket_id = 'therapist-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "therapist_update_own_photo" on storage.objects
  for update using (
    bucket_id = 'therapist-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "public_read_photos" on storage.objects
  for select using (bucket_id = 'therapist-photos');
