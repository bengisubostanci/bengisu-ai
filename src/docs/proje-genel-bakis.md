# Bengisu-AI — Proje Genel Bakış

## Teknoloji Yığını

| Katman | Teknoloji |
|---|---|
| Frontend | React 19 + Vite 8 |
| Stil | Tailwind CSS 4.3.1 |
| Backend / Auth / DB | Supabase JS v2 (`^2.108.2`) |
| İkonlar | lucide-react |
| Gerçek Zamanlı | Supabase Realtime (postgres_changes) |
| Video | WebRTC (kısmi implementasyon) |

## Dosya Yapısı

```
bengisu-ai/
├── src/
│   ├── App.jsx              ← Tüm uygulama tek dosyada (~2600+ satır)
│   ├── supabaseClient.js    ← Supabase bağlantısı
│   ├── docs/                ← Bu klasör
│   ├── assets/
│   ├── App.css
│   ├── index.css
│   └── main.jsx
├── public/
│   └── logo.png
└── ...
```

## Supabase Bağlantısı

```js
// src/supabaseClient.js
const supabaseUrl = 'https://klpcjmwioilodvqxtvxr.supabase.co';
const supabaseAnonKey = 'sb_publishable_rB4T1jWeFYs032u0xvDP4A_TQrpvA8t';
```

## Supabase Tabloları

| Tablo | Açıklama |
|---|---|
| `appointments` | Randevular — date, time, patient_name, therapist_id, status, payment_status, notes |
| `therapists_nosql` | Terapist profil verisi (JSON formatında) |

### Gerekli SQL (eğer çalıştırılmadıysa)

```sql
ALTER TABLE appointments ADD COLUMN IF NOT EXISTS payment_status TEXT DEFAULT 'unpaid';
```

## Uygulama Mimarisi

Tek sayfa uygulaması (SPA). Routing, `currentPage` state'i ile kontrol edilir.
Tüm sayfalar `App.jsx` içinde `if (currentPage === '...')` bloğu ile render edilir.
