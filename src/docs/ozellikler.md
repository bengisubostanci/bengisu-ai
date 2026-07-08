# Mevcut Özellikler

## Terapist Paneli (`dashboard`)

### Sidebar Tabları

| Tab | İçerik |
|---|---|
| `appointments` | Aktif randevular, ödeme durumu, seans başlatma |
| `appointment_requests` | Bekleyen randevu talepleri — Onayla / Reddet |
| `profile` | Terapist profil düzenleme (Supabase'e kaydediliyor) |
| `settings` | Ayarlar (placeholder) |

### Randevu Onaylama

```js
const updateAppointmentStatus = async (id, status) => {
  const { error } = await supabase.from('appointments').update({ status }).eq('id', id);
  if (error) {
    alert('Güncelleme başarısız: ' + error.message);
  } else {
    await loadAppointments();
  }
};
```

### Ödeme Takibi

- `payment_status: 'paid'` olan randevular → "Tahsil Edildi" badge
- `payment_status: 'unpaid'` → "Ödeme Bekleniyor" badge + "Ödeme Al" butonu
- Toplam gelir: `paidAppointments.length × sessionFee` TL

---

## Danışan Portalı (`client_dashboard`)

### Sidebar Tabları

| Tab | İçerik |
|---|---|
| `overview` | Ana sayfa — ödevler, terapist kartı, aktif seans |
| `calendar` | Seans takvimi — randevu noktaları + detay |
| `appointments` (→ `therapist_list`) | Terapist Bul sayfasına yönlendirir |
| `messages` | Mesajlar (UI, gerçek chat yok) |
| `settings` | İki sütunlu ayarlar sayfası |
| `support` | Destek / SSS |

### Seans Takvimi

- Aylık takvim — her randevu gününde renkli nokta (yeşil=onaylı, sarı=bekleyen, kırmızı=iptal)
- Güne tıklanınca sağ panelde randevu detayı
- 24 saat kuralı: `canCancelAppointment` — seanstan 24 saatten az kaldıysa iptal butonu gösterilmez

```js
const canCancelAppointment = (apt) => {
  if (apt.status === 'cancelled') return false;
  const aptDateTime = new Date(`${apt.date}T${apt.time}:00`);
  const hoursUntil = (aptDateTime - new Date()) / (1000 * 60 * 60);
  return hoursUntil > 24;
};
```

### Ayarlar Sayfası (İki Sütunlu Terappin Tarzı)

Sol nav kategorileri: Ayarlar, Uygulama Ayarları, Destek Merkezi, Davet Et, Yasal

| settingsTab | İçerik |
|---|---|
| `profile` | Ad, soyad, doğum tarihi, telefon, avatar |
| `payment` | Kayıtlı kartlar, fatura bilgisi |
| `membership` | Plan detayı, yükseltme |
| `language` | Dil seçimi, bildirim tercihleri |
| `support` | SSS accordion |
| `legal` | KVKK metni, Kullanım Şartları |

---

## Onboarding Quiz (`onboarding_quiz`)

İlk kez giriş yapan danışana gösterilir (`hasSeenQuiz` localStorage'da yoksa).

### 5 Adım

1. Hangi konularda destek istiyorsun? (çoklu seçim)
2. Daha önce terapi deneyimin var mı?
3. Nasıl bir seans düşünüyorsun?
4. Terapist cinsiyet tercihin var mı?
5. Seans başına bütçen ne kadar?

### Davranış

- Her adımda seçim yapılmadan "İleri" butonu pasif
- "Atla →" ile quiz atlanır → direkt `therapist_list`
- Quiz tamamlanınca `hasSeenQuiz: 'true'` localStorage'a yazılır
- Cevaplara göre `therapistFilter` otomatik set edilir

---

## Terapist Listesi (`therapist_list`)

### Mock Terapistler (gerçek DB henüz yok)

| # | İsim | Uzmanlık | Ücret | Cinsiyet |
|---|---|---|---|---|
| 1 | Uzm. Psk. Bengisu Bostancı | Anksiyete, OKB, Depresyon | 1200 TL | Kadın |
| 2 | Dr. Psk. Mehmet Kaya | Depresyon, Travma, TSSB | 1500 TL | Erkek |
| 3 | Psk. Selin Arslan | İlişki Sorunları, Çift Terapisi | 900 TL | Kadın |
| 4 | Uzm. Psk. Ahmet Yılmaz | Kişisel Gelişim, Öfke Yönetimi | 1100 TL | Erkek |
| 5 | Psk. Zeynep Demir | Uyku Sorunları, Anksiyete | 800 TL | Kadın |

### Filtreler

- Cinsiyet (Kadın / Erkek)
- Uzmanlık (Anksiyete, Depresyon, İlişki Sorunları, Travma, Kişisel Gelişim)
- Bütçe (< 900 TL / < 1200 TL)
- "Anketi Yenile" butonu ile quiz tekrar çalıştırılabilir

---

## Terapist Profil + Randevu Akışı

### Akış

```
therapist_list → therapist_profile → (time modal) → checkout → client_dashboard
```

### Paketler

Terapist `sessionFee`'ye göre otomatik hesaplanır:

| Paket | İndirim |
|---|---|
| Tek Seans | — |
| 4 Seans Paketi | %7 indirim |
| 5 Seans Paketi | %10 indirim |
| 10 Seans Paketi | %15 indirim |

### Zaman Slotu Seçimi

- Haftalık takvim, `bookingWeekOffset` ile ileri/geri
- Hafta sonu: `['11:00','14:00','16:00']`
- Hafta içi: `['10:00','11:00','14:00','16:00','19:00']`

### checkoutBooking

```js
const checkoutBooking = async () => {
  if (!checkoutAgreed || !selectedBookingDate || !selectedBookingTime || !selectedPackage) return;
  const { error } = await supabase.from('appointments').insert([{
    patient_name: 'Canan Öz',          // ← hardcoded, gerçek kullanıcıyla değiştirilmeli
    therapist_id: therapistProfile.title,
    date: selectedBookingDate,
    time: selectedBookingTime,
    notes: selectedPackage.label,
    status: 'confirmed',
    payment_status: 'paid'
  }]);
};
```

---

## WebRTC / Canlı Seans HUD (`hud`)

- Terapist panelinden "Seansa Başla" → `hud` sayfası
- Kamera + mikrofon açılır
- Canlı konuşma transkripsiyonu (Web Speech API)
- AI destekli not önerileri (placeholder)
- Danışan tarafında "Seansa Bağlan" butonu

---

## Auth Akışı

```
Google OAuth → onAuthStateChange(SIGNED_IN)
  → savedRole var mı?
    → EVET: dashboard veya client_dashboard
    → HAYIR: role_select

role_select → Terapist seç → dashboard
           → Danışan seç → hasSeenQuiz?
               → HAYIR: onboarding_quiz → therapist_list
               → EVET:  client_dashboard
```
