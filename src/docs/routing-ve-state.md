# Routing ve State Yönetimi

## Sayfa Yönlendirme

`currentPage` state'i hangi sayfanın gösterileceğini belirler.
`navigateTo(page, tab?)` fonksiyonu ile sayfa geçişi yapılır.

### Mevcut Sayfalar

| currentPage | Açıklama | Kime görünür |
|---|---|---|
| `home` | Anasayfa (Terappin tarzı, krem arka plan) | Herkese |
| `login` | Giriş formu | Herkese |
| `role_select` | Google OAuth sonrası rol seçimi | OAuth sonrası |
| `dashboard` | Terapist paneli | Terapist |
| `client_dashboard` | Danışan portalı | Danışan |
| `onboarding_quiz` | İlk giriş anketi (terapist eşleştirme) | Danışan (ilk giriş) |
| `therapist_list` | Terapist listesi + filtreler | Danışan |
| `therapist_profile` | Terapist profili + paketler + randevu | Danışan |
| `checkout` | Ödeme sayfası | Danışan |
| `hud` | Canlı seans HUD (video + transkript) | Terapist |

## navigateTo Fonksiyonu

```js
const RESTORABLE_PAGES = ['dashboard', 'client_dashboard', 'therapist_profile', 'therapist_list'];

const navigateTo = (page, tab = activeTab) => {
  setCurrentPage(page);
  setActiveTab(tab);
  if (RESTORABLE_PAGES.includes(page)) {
    localStorage.setItem('currentPage', page);
  } else {
    // checkout, hud, onboarding_quiz gibi geçici sayfalar kaydedilmez
    const fallback = localStorage.getItem('userRole') === 'therapist' ? 'dashboard' : 'client_dashboard';
    localStorage.setItem('currentPage', fallback);
  }
  window.history.pushState({ page, tab }, "", "");
};
```

## Refresh Sonrası Sayfa Geri Yükleme

### useState Lazy Initializer (senkron, async beklemiyor)

```js
const [currentPage, setCurrentPage] = useState(() => {
  const savedRole = localStorage.getItem('userRole');
  const savedPage = localStorage.getItem('currentPage');
  const RESTORABLE = ['dashboard', 'client_dashboard', 'therapist_profile', 'therapist_list'];
  if (savedRole && RESTORABLE.includes(savedPage)) return savedPage;
  return 'home';
});

const [userRole, setUserRole] = useState(
  () => localStorage.getItem('userRole') || 'therapist'
);
```

### Auth useEffect

```js
useEffect(() => {
  // Session doğrulama (async)
  supabase.auth.getSession().then(({ data: { session } }) => {
    if (session?.user) {
      setAuthUser(session.user);
      const savedRole = localStorage.getItem('userRole');
      if (!savedRole) setCurrentPage('role_select');
      // currentPage zaten lazy initializer'dan yüklendi
    } else {
      // Geçerli session yok
      localStorage.removeItem('userRole');
      localStorage.removeItem('currentPage');
      setCurrentPage('home');
    }
  });

  supabase.auth.onAuthStateChange((event, session) => {
    if ((event === 'SIGNED_IN' || event === 'INITIAL_SESSION') && session?.user) {
      setAuthUser(session.user);
      const savedRole = localStorage.getItem('userRole');
      if (savedRole) setUserRole(savedRole);
      else setCurrentPage('role_select');
    } else if (event === 'SIGNED_OUT') {
      setAuthUser(null);
      localStorage.removeItem('userRole');
      localStorage.removeItem('currentPage');
      setCurrentPage('home');
    }
  });
}, []);
```

## localStorage Anahtarları

| Anahtar | Değer | Açıklama |
|---|---|---|
| `userRole` | `'therapist'` \| `'client'` | Kullanıcı rolü |
| `currentPage` | sayfa adı | Refresh'te geri yüklenecek sayfa |
| `hasSeenQuiz` | `'true'` | Danışan quiz'i tamamladıysa set edilir |

## Ana State Değişkenleri

```js
const [userRole, setUserRole]           // 'therapist' | 'client'
const [currentPage, setCurrentPage]     // aktif sayfa
const [activeTab, setActiveTab]         // terapist dashboard tab
const [authUser, setAuthUser]           // Supabase auth user objesi
const [clientTab, setClientTab]         // danışan dashboard tab
const [settingsTab, setSettingsTab]     // ayarlar alt menü

// Randevu
const [appointments, setAppointments]
const [bookingLoading, setBookingLoading]
const [paymentModal, setPaymentModal]

// Terapist profil + randevu akışı
const [selectedPackage, setSelectedPackage]
const [selectedBookingDate, setSelectedBookingDate]
const [selectedBookingTime, setSelectedBookingTime]
const [showTimeModal, setShowTimeModal]
const [bookingWeekOffset, setBookingWeekOffset]

// Checkout
const [checkoutDiscountCode, setCheckoutDiscountCode]
const [checkoutAgreed, setCheckoutAgreed]
const [checkoutPaymentType, setCheckoutPaymentType]

// Takvim
const [calMonth, setCalMonth]
const [calYear, setCalYear]
const [calSelectedDate, setCalSelectedDate]

// Onboarding quiz + terapist listesi
const [quizStep, setQuizStep]
const [quizAnswers, setQuizAnswers]
const [therapistFilter, setTherapistFilter]
const [selectedListTherapist, setSelectedListTherapist]
```
