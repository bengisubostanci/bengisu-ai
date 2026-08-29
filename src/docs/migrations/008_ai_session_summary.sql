-- AI Seans Özeti — Supabase SQL Editor'da çalıştırılacak
-- Bu dosya sadece referans içindir, App.jsx'ten otomatik çalışmaz.

alter table sessions_nosql add column if not exists ai_summary text;
