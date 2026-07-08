# Bu Oturumda Yapılan Değişiklikler

Tüm değişiklikler `src/App.jsx` dosyasında yapılmıştır.

---

## 1. Randevu Onay Butonu Düzeltmesi

**Sorun:** Terapist panelindeki onay butonu sessizce başarısız oluyordu.

**Çözüm:**
- `try/catch` kaldırıldı, hata `alert()` ile gösterilir
- Başarılı güncellemede `loadAppointments()` direkt çağrılır (Realtime'a güvenmek yerine)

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

---

## 2. Refresh Redirect Sorunu — Kök Neden ve Çözüm

**Sorun:** Her sayfa yenilemesinde anasayfaya yönlendiriyordu.

**Kök neden:** İki ayrı sorun vardı:

1. `useState('home')` ile başlıyordu, `getSession()` async olduğu için component kısa süre 'home' render ediyordu
2. Supabase v2'de refresh'te `SIGNED_IN` değil `INITIAL_SESSION` olayı tetikleniyor — bu handle edilmiyordu
3. `navigateTo` localStorage'a `currentPage` kaydetmiyordu

**Çözüm — 3 katmanlı:**

```js
// 1. useState lazy initializer ile senkron yükleme (async beklemiyor)
const [currentPage, setCurrentPage] = useState(() => {
  const savedRole = localStorage.getItem('userRole');
  const savedPage = localStorage.getItem('currentPage');
  const RESTORABLE = ['dashboard', 'client_dashboard', 'therapist_profile', 'therapist_list'];
  if (savedRole && RESTORABLE.includes(savedPage)) return savedPage;
  return 'home';
});

// 2. navigateTo'da localStorage'a kayıt
const navigateTo = (page, tab) => {
  setCurrentPage(page);
  if (RESTORABLE_PAGES.includes(page)) localStorage.setItem('currentPage', page);
  else localStorage.setItem('currentPage', fallback);
  window.history.pushState({ page, tab }, "", "");
};

// 3. INITIAL_SESSION olayı da handle edildi
supabase.auth.onAuthStateChange((event, session) => {
  if ((event === 'SIGNED_IN' || event === 'INITIAL_SESSION') && session?.user) { ... }
});
```

---

## 3. Anasayfa Yeniden Tasarımı (Terappin Tarzı)

- Krem arka plan (`#f7f5f2`)
- Mor/violet renk paleti
- Nav: "Hakkımızda" ve "Nasıl Çalışır" (Uzmanlar/Blog/Testler kaldırıldı)
- `homeSection` state ile tek sayfa içinde bölümler arası geçiş

---

## 4. Danışan Portalı Yeniden Tasarımı

- Beyaz sidebar (Terappin tarzı)
- Yeni tablar: Seans Takvimi, Mesajlar, Ayarlar, Destek
- Aylık takvim — renkli randevu noktaları
- 24 saatlik iptal kuralı (`canCancelAppointment`)

---

## 5. Ayarlar Sayfası Yeniden Tasarımı

İki sütunlu Terappin tarzı — Profil, Ödeme, Üyelik, Dil, Destek, Yasal alt sayfaları.

---

## 6. Ödeme/Randevu Akışı Yeniden Tasarımı

**Yeni akış:** `therapist_profile` → zaman seçim modalı → `checkout`

- Terapist profil sayfası: bio, yaklaşım, paketler
- Paket seçimi: tek seans veya indirimli paketler
- Haftalık zaman slotu seçimi (`showTimeModal`)
- Checkout: iki sütunlu özet + ödeme formu

---

## 7. Onboarding Quiz + Terapist Listesi (Bu Oturumda)

### Eklenen sabit veriler (component dışında)

```js
const MOCK_THERAPISTS = [ /* 5 terapist */ ];
const QUIZ_QUESTIONS = [ /* 5 soru */ ];
```

### Yeni state'ler

```js
const [quizStep, setQuizStep]
const [quizAnswers, setQuizAnswers]
const [therapistFilter, setTherapistFilter]
const [selectedListTherapist, setSelectedListTherapist]
```

### Yeni sayfalar

- `onboarding_quiz` — 5 adımlı eşleştirme anketi
- `therapist_list` — filtreli terapist kartları

### Değiştirilen davranışlar

- Danışan rolü seçince → `hasSeenQuiz` kontrolü → ilk girişte quiz
- Sidebar "Randevu Al" → `therapist_list`'e yönlendirir
- Overview "Terapist Bul" butonu → `therapist_list`
- `RESTORABLE_PAGES`'e `therapist_list` eklendi

---

## 8. useState Hook Hataları

**Sorun:** `homeSection` ve `bioOpen` state'leri `if (currentPage === '...')` bloğu içinde `React.useState` ile tanımlanmıştı → React hook kuralı ihlali.

**Çözüm:** Her ikisi de component'in en üstüne taşındı.

---

## Bilinen Eksikler / Teknik Borç

| # | Sorun | Öncelik |
|---|---|---|
| 1 | `patient_name: 'Canan Öz'` hardcoded | Yüksek |
| 2 | Supabase RLS politikaları yok | Yüksek |
| 3 | Gerçek ödeme entegrasyonu yok (İyzico/Stripe) | Yüksek |
| 4 | KVKK onay akışı yok | Yüksek |
| 5 | `MOCK_THERAPISTS` — gerçek Supabase tablosu yok | Orta |
| 6 | WebRTC sinyal sunucusu eksik | Orta |
| 7 | Mesajlaşma sadece UI, gerçek chat yok | Orta |
| 8 | E-posta bildirimleri yok | Orta |
| 9 | App.jsx tek dosyada 2600+ satır | Düşük |
| 10 | Mobile responsive kontrol edilmedi | Düşük |
