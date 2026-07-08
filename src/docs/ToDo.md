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
- [ ] İyzico veya Stripe entegrasyonu araştır ve karar ver
- [ ] Ödeme gateway'ini entegre et
- [ ] Checkout sayfasındaki form gerçek ödeme akışına bağla
- [ ] Başarılı ödeme sonrası `payment_status: 'paid'` güncelle
- [ ] Başarısız ödeme durumunu handle et

### 4. KVKK / Gizlilik
- [ ] Kayıt / ilk giriş sırasında açık rıza onayı al (checkbox + modal)
- [ ] Gizlilik Politikası sayfasını gerçek hukuki metinle doldur (şu an placeholder)
- [ ] Kullanım Şartları sayfasını doldur
- [ ] KVKK aydınlatma metni ekle
- [ ] "Verilerimi sil" talebi için mekanizma oluştur

---

## 🟡 Önemli (İlk Ay İçinde)

### 5. Gerçek Kullanıcı Profili
- [ ] Supabase'de `profiles` tablosu oluştur (id, name, surname, phone, avatar_url, role)
- [ ] Kayıt sonrası profil oluşturma adımı ekle
- [ ] Danışan ayarlar sayfasındaki profil formu Supabase'e kaydetsin
- [ ] Avatar yükleme (Supabase Storage)

### 6. Terapist Veritabanı
- [ ] `therapists` tablosu oluştur (şu an mock veri kullanılıyor)
- [ ] `MOCK_THERAPISTS` sabit verisini Supabase tablosundan çek
- [ ] Terapist listesi filtrelerini gerçek DB sorgusuyla çalıştır
- [ ] Terapist profil sayfasını seçilen terapistin verisine bağla (şu an hep aynı profil açılıyor)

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
