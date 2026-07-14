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

---

## 13. Sekme Değişince Sayfa Sıfırlanma Hatası (2026-07-14)

**Sorun:** Tarayıcıda başka bir sekmeye geçilip geri dönünce uygulama önceki sayfaya (dashboard/client_dashboard) yönlendiriyordu.

**Kök neden:** Supabase, sekme tekrar aktif olduğunda token yenilemesi yaparak `SIGNED_IN` olayını yeniden tetikliyor. `onAuthStateChange` içindeki yönlendirme kodu her `SIGNED_IN`'de çalışıyordu.

**Çözüm:** `hasNavigatedOnSignIn` ref'i ile yönlendirme yalnızca ilk gerçek girişte yapılır:

```js
const hasNavigatedOnSignIn = useRef(false);

// SIGNED_IN handler içinde:
if (event === 'SIGNED_IN' && !hasNavigatedOnSignIn.current) {
  hasNavigatedOnSignIn.current = true;
  setCurrentPage('dashboard'); // veya client_dashboard
}

// SIGNED_OUT handler içinde (reset):
hasNavigatedOnSignIn.current = false;
```

---

## 14. Stripe Ödeme Entegrasyonu Tamamlandı (2026-07-14)

**Yapılanlar:**
- Supabase Edge Function (`bright-function`) ile PaymentIntent oluşturma
- `@stripe/stripe-js` imperative API ile Payment Element mount
- Ödeme başarılıysa randevu `appointments` tablosuna `payment_status: 'paid'` ile kaydediliyor

**Checkout sayfasına ödeme tipi toggle eklendi:**
```jsx
// İki buton yan yana: 'card' | 'stripe'
// Her iki seçenekte de Stripe Payment Element gösteriliyor
const [checkoutPaymentType, setCheckoutPaymentType] = useState('card');
```

**Test edildi:** `4242 4242 4242 4242` test kartı ile başarılı ödeme onaylandı.

---

## 15. Gerçek Terapist Listesi — DB'den Çekme (2026-07-14)

**Sorun:** `therapist_list` sayfası `MOCK_THERAPISTS` (5 hardcoded terapist) kullanıyordu.

**Çözüm:**

```js
// Yeni state
const [therapistList, setTherapistList] = useState([]);
const [therapistListLoading, setTherapistListLoading] = useState(false);

// therapists_nosql tablosundan çek, profile_data alanını normalize et
const loadTherapistList = async () => {
  const { data } = await supabase.from('therapists_nosql').select('user_id, profile_data');
  const mapped = data.filter(r => r.profile_data?.title).map(r => ({
    id: r.user_id,
    name: r.profile_data.title,
    specialties: r.profile_data.specialties?.split(',').map(s => s.trim()) || [],
    fee: Number(r.profile_data.sessionFee) || 1000,
    rating: Number(r.profile_data.rating) || 5.0,
    bio: r.profile_data.bio || '',
    ...
  }));
  setTherapistList(mapped);
};
```

**Fallback:** DB boşsa `MOCK_THERAPISTS` gösterilir — `displayList = therapistList.length > 0 ? therapistList : MOCK_THERAPISTS`

**Terapist profil sayfası ve checkout:** Listeden terapist seçilince `setTherapistProfile()` çağrılır → profil ve checkout sayfaları seçilen terapistin verisini gösterir. `therapist_id` randevu kaydında UUID olarak saklanır.

---

## 16. Anasayfa Komple Yeniden Tasarımı (2026-07-14)

**İlham:** cigdemai.com tasarım dili (Fraunces serif font, koyu zemin, organik blob, wavy step çizgisi)

**Yeni bölümler (tek sayfalı scroll):**

| Bölüm | Açıklama |
|---|---|
| Navbar | Logo + 4 nav link + Giriş Yap butonu |
| Hero | Tam ekran, animasyonlu blob, büyük serif başlık, 2 CTA |
| Nasıl Çalışır | Wavy SVG çizgisi, 4 adım kartı (sağ-sol alternating) |
| Özellikler | 4×2 dark kart grid |
| İstatistikler | 3 büyük rakam (500+, 12K+, %97) |
| CTA | Son çağrı bölümü |
| Footer | Logo + copyright + linkler |

**Teknik detaylar:**
- Google Fonts `Fraunces` — `@import` ile style tag içinde
- CSS `@keyframes` animasyonu ile blob morph
- `border-radius` trick ile organik şekil
- Tüm stil inline — Tailwind sınıfı yok (dark tema Tailwind'le çakışıyor)

---

## 17. Anasayfa Renk Paleti — Terapötik Mavi (2026-07-14)

**Değişim:** Mor/siyah (`#0d0b18`, `#c084fc`) → Okyanus mavisi

| Öğe | Eski | Yeni |
|---|---|---|
| Arka plan | `#0d0b18` (koyu mor-siyah) | `#071828` (derin okyanus mavisi) |
| Ana vurgu | `#c084fc` mor | `#38bdf8` açık mavi |
| Butonlar | Şeftali/pembe | `#0ea5e9 → #3b82f6` mavi gradyan |
| Blob | Mor/lavender | Cyan/gökyüzü mavisi/teal |
| Adım etiketi | Turuncu `#e8836a` | `#38bdf8` mavi |

---

## 18. KVKK Aydınlatma Metni (2026-07-14)

**Yeni sayfa:** `currentPage === 'kvkk'`

**İçerik (10 bölüm):**
1. Veri Sorumlusunun Kimliği
2. İşlenen Kişisel Veriler (kimlik, sağlık/psikolojik, finansal, teknik, video/ses)
3. Kişisel Verilerin Aktarılması (Supabase, Stripe)
4. Hukuki Sebepler (sözleşme, meşru menfaat, açık rıza, yasal yükümlülük)
5. Saklama Süresi
6. Veri Güvenliği (TLS 1.3, RLS, WebRTC şifreleme, PCI-DSS)
7. İlgili Kişi Hakları (KVKK Madde 11)
8. Başvuru Yöntemi (veri@bengisu-ai.com)
9. Çerezler
10. Güncelleme Politikası

**Erişim noktaları:**
- Anasayfa footer → "KVKK Aydınlatma" linki
- Kayıt formu → zorunlu onay checkbox (form submit öncesi)
- Ayarlar → Gizlilik & KVKK sekmesi → "KVKK Aydınlatma Metnini Oku" butonu

**Ayarlar sekmesi içeriği güncellendi:**
- 4 özet kart (şifreleme, özel veri, ödeme güvenliği, haklar)
- Tam metne yönlendiren buton
- "Verilerimi Sil" bölümü (e-posta linki)

---

## Bilinen Eksikler / Teknik Borç

| # | Sorun | Öncelik |
|---|---|---|
| 1 | Gerçek ödeme entegrasyonu yok (İyzico/Stripe) | Yüksek |
| 2 | KVKK onay akışı yok | Yüksek |
| 3 | `MOCK_THERAPISTS` — gerçek Supabase tablosu yok | Orta |
| 4 | Terapist doğrulama (diploma/lisans kontrolü) yok | Orta |
| 5 | Mesajlaşma sadece UI, gerçek chat yok | Orta |
| 6 | E-posta bildirimleri yok | Orta |
| 7 | TURN sunucusu eklenmedi (WebRTC farklı ağlarda garantisiz) | Orta |
| 8 | App.jsx tek dosyada ~2700+ satır | Düşük |
| 9 | Mobile responsive kontrol edilmedi | Düşük |

---

## 9. Rol Atama Hatası Düzeltmesi (2026-07-10)

**Sorun:** İki farklı hesap (terapist + danışan) her ikisi de terapist dashboard'u açıyordu.

**Kök neden:** `handleLoginAction` rolü UI toggle'dan (default: 'therapist') localStorage'a yazıyordu. Farklı ağdan e-posta doğrulama linki ile giriş yapıldığında localStorage boştu, toggle default'u geçerli oluyordu.

**Çözüm — 3 katmanlı öncelik:**

```js
// 1. Kayıt anında user_metadata'ya role yaz
await supabase.auth.signUp({
  options: { data: { full_name: name, role: userRole } }
});

// 2. Login'de metadata'dan oku, toggle'dan değil
const { data } = await supabase.auth.signInWithPassword(...);
const metaRole = data.user.user_metadata?.role;
if (metaRole === 'therapist' || metaRole === 'client') {
  localStorage.setItem('userRole', metaRole);
}

// 3. onAuthStateChange ve getSession'da öncelik sırası:
// user_metadata.role → localStorage → role_select
const role = (metaRole === 'therapist' || metaRole === 'client') ? metaRole : savedRole;
```

**role_select'te de kalıcı kayıt:**
```js
// Rol seçilince Supabase'e de yaz — localStorage silinse bile korunur
await supabase.auth.updateUser({ data: { role: 'therapist' } });
```

---

## 10. SIGNED_IN Sonrası Yönlendirme Düzeltmesi (2026-07-10)

**Sorun:** E-posta doğrulama linki ile giriş yapan terapist, dashboard'a yönlendirilmiyordu. Önceki oturumun `currentPage` değeri (client_dashboard) yükleniyordu.

**Çözüm:** `onAuthStateChange` içinde yalnızca `SIGNED_IN` eventinde (yeni giriş / e-posta doğrulama) açık yönlendirme eklendi. `INITIAL_SESSION` (refresh) dokunulmadı:

```js
if (event === 'SIGNED_IN') {
  if (role === 'therapist') {
    setCurrentPage('dashboard');
    localStorage.setItem('currentPage', 'dashboard');
  } else if (role === 'client') {
    if (!localStorage.getItem('hasSeenQuiz')) {
      setCurrentPage('onboarding_quiz');
    } else {
      setCurrentPage('client_dashboard');
    }
    localStorage.setItem('currentPage', 'client_dashboard');
  }
}
```

---

## 11. WebRTC — Farklı Bilgisayardan Seans (2026-07-10)

**Sorun:** İki taraf hiç aynı Supabase Realtime kanalına giremiyordu.
- Terapist: `sessions_nosql`'e yeni kayıt ekleyip o ID'yi oda adı yapıyordu
- Danışan: `handleSeansOdasıBaslat(1)` ile **ayrı bir session** oluşturup farklı odaya giriyordu

**Çözüm:**

Oda ID olarak `appointment.id` kullanılır — hem terapist hem danışan bu ID'yi zaten biliyor:

```js
// Terapist
const handleSeansOdasıBaslat = async (appointmentId) => {
  const roomId = appointmentId || "bengisu-static-live-sync-room";
  setActiveSessionId(roomId);
  navigateTo('hud');
};

// Danışan (takvim butonu)
onClick={() => { setActiveSessionId(apt.id); navigateTo('hud'); }}

// Danışan (overview banner butonu)
onClick={() => {
  const latest = myAppointments.find(a => a.status === 'confirmed');
  if (latest) { setActiveSessionId(latest.id); navigateTo('hud'); }
}}
```

**Geç katılım sorunu çözümü (client-ready sinyali):**

Danışan terapistten sonra katılsa bile bağlantı kurulur:

```js
// client-ready: danışan odaya girince terapiste sinyal gönderir
// subscribe callback'te:
if (userRole === 'therapist') {
  await sendOffer(); // ilk offer
} else {
  realtimeChannelRef.current.send({
    type: 'broadcast', event: 'webrtc-signal',
    payload: { type: 'client-ready', sender: 'client' }
  });
}

// broadcast listener'da:
if (payload.type === 'client-ready' && userRole === 'therapist') {
  await sendOffer(); // danışan gelince yeniden offer gönder
}
```

**Terapist paneline "Seansı Başlat" butonu eklendi:**
- Konum: "Randevu Talepleri" → Onaylı Randevular listesi
- Her onaylı randevunun yanında `apt.id` ile oda açan Video butonu

**TURN sunucusu (henüz eklenmedi):**
- Şu an sadece Google STUN var
- Çoğu ev/mobil bağlantısında çalışır (~%80)
- Kurumsal ağ/VPN'de çalışmayabilir
- Çözüm: [metered.ca](https://metered.ca) ücretsiz TURN → credentials alınca `iceServers` array'ine eklenir (kodda yorum satırı olarak bırakıldı)

---

## 12. Canlıya Alma Hazırlığı (2026-07-10)

**vite.config.js — yerel ağ erişimi:**
```js
server: { host: true }
```
`npm run dev` sonrası terminalde `Network: http://192.168.x.x:5173` adresi çıkar — aynı WiFi'daki cihazlardan açılabilir.

**Vercel deploy adımları:**
1. `git push` → GitHub
2. vercel.com → "New Project" → repo seç → Deploy
3. Vite otomatik algılanır, ayar gerekmez
4. Deploy sonrası Supabase'de Allowed Origins güncellenmeli

**Supabase deploy sonrası yapılacak:**
- Dashboard → Authentication → URL Configuration
- "Site URL" → Vercel URL'ini yaz (örn. `https://bengisu-ai.vercel.app`)
- "Redirect URLs" → aynı URL'yi ekle
