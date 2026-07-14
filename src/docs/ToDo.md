# ToDo — Canlıya Almadan Önce

Öncelik sırasına göre. Her madde tamamlandığında `- [x]` işaretle.

---

## 🔴 Olmazsa Olmaz (Launch Blocker)

### 1. Supabase Row Level Security (RLS)
- [ ] `appointments` tablosu — kullanıcı sadece kendi randevularını görebilsin
- [ ] `appointments` tablosu — kullanıcı sadece kendi randevusunu silebilsin/güncelleyebilsin
- [ ] `therapists_nosql` tablosu — terapist sadece kendi profilini düzenleyebilsin
- [ ] RLS politikalarını Supabase Dashboard'da test et

### 2. Hardcoded Kullanıcı Verisi Temizliği
- [ ] `checkoutBooking` içindeki `patient_name: 'Canan Öz'` → giriş yapan kullanıcının gerçek adıyla değiştir
- [ ] `therapist_id` alanı string (terapist adı) yerine UUID kullanmalı
- [ ] Client dashboard'daki "Canan Öz" referanslarını auth user'dan çek
- [ ] Supabase `users` veya `profiles` tablosuna kullanıcı adı/soyadı kaydet

### 3. Gerçek Ödeme Entegrasyonu
- [x] İyzico veya Stripe entegrasyonu araştır ve karar ver → **Stripe seçildi**
- [x] Ödeme gateway'ini entegre et → **Stripe + Edge Function (`bright-function`)**
- [x] Checkout sayfasındaki form gerçek ödeme akışına bağla → **Payment Element mount**
- [x] Başarılı ödeme sonrası `payment_status: 'paid'` güncelle
- [ ] Başarısız ödeme durumunu handle et (kullanıcıya hata mesajı göster)

### 4. KVKK / Gizlilik
- [x] Kayıt / ilk giriş sırasında açık rıza onayı al → **kayıt formunda zorunlu checkbox**
- [ ] Gizlilik Politikası sayfasını gerçek hukuki metinle doldur
- [ ] Kullanım Şartları sayfasını doldur
- [x] KVKK aydınlatma metni ekle → **tam sayfa + 10 bölüm (2026-07-14)**
- [x] "Verilerimi sil" talebi için mekanizma oluştur → **Ayarlar → Gizlilik'te e-posta linki**

---

## 🟡 Önemli (İlk Ay İçinde)

### 5. Gerçek Kullanıcı Profili
- [ ] Supabase'de `profiles` tablosu oluştur (id, name, surname, phone, avatar_url, role)
- [ ] Kayıt sonrası profil oluşturma adımı ekle
- [ ] Danışan ayarlar sayfasındaki profil formu Supabase'e kaydetsin
- [ ] Avatar yükleme (Supabase Storage)

### 6. Terapist Veritabanı
- [x] `therapists_nosql` tablosu var — `profile_data` JSON kolonu (2026-07-14)
- [x] `loadTherapistList()` ile Supabase'den gerçek terapist verisi çekiliyor (2026-07-14)
- [x] Terapist profil sayfası ve checkout seçilen terapistin verisine bağlı (2026-07-14)
- [ ] Terapist listesi filtrelerini gerçek DB sorgusuyla çalıştır (şu an client-side filter)
- [ ] DB boşsa MOCK_THERAPISTS fallback yerine "terapist bulunamadı" mesajı göster

### 7. E-posta Bildirimleri
- [ ] Supabase Edge Functions kur
- [ ] Randevu onaylandığında danışana e-posta gönder
- [ ] Randevu iptal edildiğinde bildirim gönder
- [ ] Seans 24 saat öncesinde hatırlatma e-postası
- [ ] E-posta servisi seç (Resend veya SendGrid)

### 8. WebRTC Stabilitesi
- [ ] Supabase Realtime veya harici signaling sunucusu kur
- [ ] İki farklı cihazdaki kullanıcıların bağlanabildiğini test et
- [ ] Bağlantı kopunca yeniden bağlanma mantığı ekle
- [ ] Seans odası URL'sini danışana ilet

### 9. Mobile Responsive
- [ ] Terapist dashboard sidebar'ı mobilde hamburger menüye dönüştür
- [ ] Danışan dashboard sidebar'ı mobilde alt nav'a al
- [ ] Terapist listesi kartları mobilde tam genişlik
- [ ] Checkout sayfası tek sütun mobile layout
- [ ] Quiz sayfası mobilde test et

---

## 🟢 Sonraya Bırakılabilir (Post-Launch)

### 10. Gerçek Mesajlaşma
- [ ] Supabase Realtime ile chat kanalı oluştur
- [ ] `messages` tablosu (sender_id, receiver_id, content, created_at)
- [ ] Mesajlar sekmesini gerçek veriyle doldur
- [ ] Okunmadı sayacı

### 11. Terapist Doğrulama
- [ ] Terapist kaydında belge yükleme (diploma, lisans)
- [ ] Admin onay paneli
- [ ] Onaylanmış terapist badge'i

### 12. Kod Yapısı İyileştirme
- [ ] `App.jsx` (~2600+ satır) component'lere böl
- [ ] `pages/` klasörü oluştur — her sayfa ayrı dosya
- [ ] Custom hook'lar çıkar (`useAuth`, `useAppointments`, `useProfile`)
- [ ] Global state yönetimi ekle (Context API veya Zustand)

### 13. Terapist Paneli Geliştirmeleri
- [ ] Gelir grafiği (aylık kazanç, seans sayısı)
- [ ] Danışan notları ve seans geçmişi
- [ ] Müsaitlik takvimi — terapist kendi uygun saatlerini belirlesin
- [ ] Danışan bilgi kartı (randevu talebi gelince)

### 14. SEO & Performans
- [ ] `index.html` meta tags (title, description, og:image)
- [ ] Code splitting — her sayfa lazy load
- [ ] Görsel optimizasyonu
- [ ] Lighthouse skoru kontrol et

---

## Tamamlananlar ✅

- [x] Sekme değişince sayfa sıfırlanma hatası — `hasNavigatedOnSignIn` ref ile düzeltildi (2026-07-14)
- [x] Stripe ödeme entegrasyonu — Edge Function + Payment Element + test onaylandı (2026-07-14)
- [x] Gerçek terapist listesi — `therapists_nosql` tablosundan çekiliyor (2026-07-14)
- [x] Anasayfa yeniden tasarım — Fraunces font, animasyonlu blob, wavy step çizgisi (2026-07-14)
- [x] Anasayfa renk paleti — terapötik mavi (`#071828`, `#38bdf8`) (2026-07-14)
- [x] KVKK Aydınlatma Metni sayfası — 10 bölüm, tam hukuki metin (2026-07-14)
- [x] Kayıt formuna KVKK onay checkbox'ı eklendi (2026-07-14)
- [x] Ayarlar → Gizlilik & KVKK sekmesi güncellendi (2026-07-14)
- [x] Navbar "Dashboard" butonu kaldırıldı (2026-07-14)
- [x] Randevu onay butonu düzeltmesi
- [x] Refresh redirect sorunu (localStorage + lazy useState + INITIAL_SESSION)
- [x] Anasayfa Terappin tarzı yeniden tasarım
- [x] Danışan portalı yeniden tasarım (takvim, mesajlar, ayarlar, destek)
- [x] Ayarlar sayfası iki sütunlu Terappin tarzı
- [x] Randevu/ödeme akışı yeniden tasarım (profil → zaman seçimi → checkout)
- [x] 24 saat iptal kuralı
- [x] `payment_status` kolonu (`appointments` tablosuna eklendi)
- [x] Onboarding quiz (5 adım, skip seçeneği)
- [x] Terapist listesi (filtreler, kart görünümü)
- [x] İlk giriş akışı (quiz → liste → profil → checkout)
- [x] Rol atama hatası — `user_metadata.role` önceliği, toggle'dan bağımsız
- [x] role_select → `supabase.auth.updateUser` ile kalıcı kayıt
- [x] SIGNED_IN sonrası doğru dashboard'a yönlendirme (terapist/danışan)
- [x] WebRTC — iki taraf aynı oda ID'sine (`apt.id`) bağlanıyor
- [x] WebRTC — `client-ready` sinyali ile geç katılım sorunu çözüldü
- [x] Terapist "Randevu Talepleri" → onaylı randevulardan "Seansı Başlat" butonu
- [x] `vite.config.js` — yerel ağ erişimi için `host: true`
