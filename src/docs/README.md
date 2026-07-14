# Bengisu-AI Dokümantasyon

Bu klasör projenin teknik dokümantasyonunu içerir.

## Dosyalar

| Dosya | İçerik |
|---|---|
| [proje-genel-bakis.md](./proje-genel-bakis.md) | Teknoloji yığını, dosya yapısı, Supabase bağlantısı |
| [routing-ve-state.md](./routing-ve-state.md) | Sayfa yönlendirme, state yönetimi, auth flow, localStorage |
| [ozellikler.md](./ozellikler.md) | Tüm özelliklerin detaylı açıklaması |
| [yapilan-degisiklikler.md](./yapilan-degisiklikler.md) | Yapılan değişiklikler, düzeltmeler, bilinen eksikler |
| [canliya-alma-rehberi.md](./canliya-alma-rehberi.md) | Vercel deploy, Supabase ayarları, TURN sunucusu, WebRTC akışı |
| [ToDo.md](./ToDo.md) | Öncelik sırasına göre yapılacaklar listesi |

## Hızlı Özet

- **Tek dosya SPA:** Tüm uygulama `src/App.jsx` içinde
- **Routing:** `currentPage` state → `if (currentPage === '...')` blokları
- **Auth:** Email/şifre veya Google OAuth → Supabase → `user_metadata.role` öncelikli
- **Roller:** `therapist` (Klinik Konsol) | `client` (Terapi Portalı)
- **Danışan ilk giriş akışı:** Quiz → Terapist Listesi → Profil → Checkout
- **WebRTC oda ID:** `apt.id` (appointment UUID) — her iki taraf aynı kanala girer
