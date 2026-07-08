# Bengisu-AI Dokümantasyon

Bu klasör projenin teknik dokümantasyonunu içerir.

## Dosyalar

| Dosya | İçerik |
|---|---|
| [proje-genel-bakis.md](./proje-genel-bakis.md) | Teknoloji yığını, dosya yapısı, Supabase bağlantısı |
| [routing-ve-state.md](./routing-ve-state.md) | Sayfa yönlendirme, state yönetimi, localStorage anahtarları |
| [ozellikler.md](./ozellikler.md) | Tüm özelliklerin detaylı açıklaması |
| [yapilan-degisiklikler.md](./yapilan-degisiklikler.md) | Bu oturumda yapılan değişiklikler ve bilinen eksikler |

## Hızlı Özet

- **Tek dosya SPA:** Tüm uygulama `src/App.jsx` içinde
- **Routing:** `currentPage` state → `if (currentPage === '...')` blokları
- **Auth:** Google OAuth → Supabase → localStorage (userRole, currentPage)
- **Roller:** `therapist` (Klinik Konsol) | `client` (Terapi Portalı)
- **Danışan ilk giriş akışı:** Quiz → Terapist Listesi → Profil → Checkout
