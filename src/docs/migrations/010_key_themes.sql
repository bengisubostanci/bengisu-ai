-- Anahtar Tema Etiketleme — Supabase SQL Editor'da çalıştırılacak
-- Bu dosya sadece referans içindir, App.jsx'ten otomatik çalışmaz.

alter table sessions_nosql add column if not exists key_themes jsonb;
