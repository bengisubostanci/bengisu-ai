-- DSM-5 Örüntü Analizi — Supabase SQL Editor'da çalıştırılacak
-- Bu dosya sadece referans içindir, App.jsx'ten otomatik çalışmaz.

alter table sessions_nosql add column if not exists dsm_analysis jsonb;
