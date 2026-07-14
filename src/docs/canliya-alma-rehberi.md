# Canlıya Alma Rehberi

## Gerekli Servisler

| Servis | Amaç | Ücret |
|---|---|---|
| GitHub | Kod deposu | Ücretsiz |
| Vercel | Frontend hosting | Ücretsiz |
| Supabase | Veritabanı + Auth (zaten kurulu) | Ücretsiz plan |
| Metered.ca | TURN sunucusu (WebRTC garantisi) | Ücretsiz (50GB/ay) |

---

## Adım 1 — GitHub'a Push

```bash
git add .
git commit -m "production ready"
git push -u origin main
```

Eğer remote yoksa:
```bash
git remote add origin https://github.com/KULLANICI_ADIN/bengisu-ai.git
git push -u origin main
```

---

## Adım 2 — Vercel Deploy

1. [vercel.com](https://vercel.com) → GitHub ile giriş yap
2. "New Project" → GitHub repo'nu seç
3. Framework: **Vite** (otomatik algılanır)
4. Environment Variables: gerekmez (Supabase bilgileri kodda)
5. "Deploy" — ~2 dakika

Deploy sonrası URL: `https://bengisu-ai.vercel.app` (veya özel domain)

---

## Adım 3 — Supabase Ayarları (Deploy Sonrası Zorunlu)

Vercel URL'i alındıktan sonra:

1. [supabase.com](https://supabase.com) → Proje → **Authentication** → **URL Configuration**
2. **Site URL** → `https://bengisu-ai.vercel.app` yaz
3. **Redirect URLs** → `https://bengisu-ai.vercel.app/**` ekle
4. Kaydet

Bu yapılmazsa Google OAuth ve e-posta doğrulama linkleri yanlış yere yönlendirir.

---

## Adım 4 — TURN Sunucusu (WebRTC Garantisi)

STUN tek başına çoğu ağda çalışır (%80). Kurumsal ağ, VPN, sıkı firewall olan danışanlar için TURN şart.

### Metered.ca Kurulumu

1. [metered.ca](https://www.metered.ca) → kayıt ol (ücretsiz)
2. Dashboard → **TURN Server** → credentials al:
   ```
   Username: xxxxxxxxxx
   Credential: yyyyyyyyyy
   ```
3. `src/App.jsx` içinde `initWebRTCLiveSystem` fonksiyonunu bul, yorum satırlarını aç:
   ```js
   const iceServers = { iceServers: [
     { urls: 'stun:stun.l.google.com:19302' },
     { urls: 'stun:stun1.l.google.com:19302' },
     { urls: 'turn:relay.metered.ca:80', username: 'USERNAME', credential: 'CREDENTIAL' },
     { urls: 'turn:relay.metered.ca:443', username: 'USERNAME', credential: 'CREDENTIAL' },
   ] };
   ```
4. `git push` → Vercel otomatik yeniden deploy eder

---

## Özel Domain (İsteğe Bağlı)

Vercel'de ücretsiz özel domain bağlanabilir:
1. Vercel → Proje → **Settings** → **Domains**
2. Domain adını gir (örn. `bengisu.com`)
3. Domain kayıt şirketinde DNS ayarı yap (Vercel gösterir)
4. Supabase'deki Site URL ve Redirect URL'leri de yeni domain ile güncelle

---

## WebRTC Seans Akışı (Yeni)

```
Terapist:
  Randevu Talepleri → Onaylı randevu → "Seansı Başlat"
  → HUD açılır, video-room-{apt.id} kanalında bekler

Danışan (farklı bilgisayar/ağ):
  Takvim → Onaylı randevu → "Seansa Bağlan"
  → Aynı video-room-{apt.id} kanalına girer
  → client-ready sinyali → terapist offer gönderir
  → WebRTC bağlantısı kurulur
```

### STUN vs TURN

| Durum | STUN | TURN |
|---|---|---|
| İki ev interneti | Çalışır | - |
| Mobil (4G/5G) | Genellikle çalışır | - |
| Kurumsal ağ | Çalışmayabilir | Gerekli |
| VPN | Çalışmayabilir | Gerekli |

---

## Checklist — Canlıya Almadan Önce

- [ ] GitHub'a push edildi
- [ ] Vercel deploy başarılı
- [ ] Supabase Site URL güncellendi
- [ ] Supabase Redirect URL güncellendi
- [ ] Farklı ağdan giriş testi yapıldı
- [ ] Metered.ca TURN kuruldu (opsiyonel ama önerilen)
- [ ] Farklı ağdan WebRTC seans testi yapıldı
- [ ] KVKK metni hazırlandı
- [ ] Gerçek ödeme entegrasyonu yapıldı
