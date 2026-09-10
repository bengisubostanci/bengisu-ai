import React, { useState, useEffect, useRef } from 'react';
import {
  Activity, Video, Mic, MicOff, Shield, Settings, AlertCircle,
  User, CheckCircle, Clock, Search, Sliders, MessageSquare,
  ChevronRight, Brain, Plus, Sparkles, Send, FileText, ChevronLeft, UserPlus,
  Users, Calendar, Globe, ArrowRight, Check, Star, Lock, Save, Edit3, Home,
  DollarSign, Award, Bookmark, Radio, ShieldAlert, Database, Heart, Menu, X
} from 'lucide-react';
import { supabase } from './supabaseClient';
import { Room, RoomEvent, Track } from 'livekit-client';

const MOCK_THERAPISTS = [
  { id: 1, name: 'Uzm. Psk. Bengisu Bostancı', specialties: ['Anksiyete', 'Panik Bozukluk', 'OKB', 'Depresyon'], approach: 'BDT (Bilişsel Davranışçı Terapi)', gender: 'Kadın', fee: 1200, rating: 4.9, reviewCount: 48, sessionCount: 320, bio: 'Kırıkkale Üniversitesi altyapısıyla klinik psikolojiyi harmanlayan, yapay zeka destekli BDT uzmanı.', available: true, nextSlot: 'Yarın 14:00' },
  { id: 2, name: 'Dr. Psk. Mehmet Kaya', specialties: ['Depresyon', 'Travma', 'TSSB', 'Anksiyete'], approach: 'EMDR & Travma Odaklı Terapi', gender: 'Erkek', fee: 1500, rating: 4.7, reviewCount: 63, sessionCount: 480, bio: 'EMDR sertifikalı, travma ve TSSB alanında uzmanlaşmış. 8 yıllık klinik deneyim.', available: true, nextSlot: 'Bugün 16:00' },
  { id: 3, name: 'Psk. Selin Arslan', specialties: ['İlişki Sorunları', 'Çift Terapisi', 'Aile İçi Sorunlar'], approach: 'Sistem Terapisi & Çift Terapisi', gender: 'Kadın', fee: 900, rating: 4.8, reviewCount: 92, sessionCount: 670, bio: 'Çift ve aile terapisinde 10 yıllık deneyim. İlişki dinamikleri ve iletişim odaklı çalışır.', available: true, nextSlot: 'Pazartesi 11:00' },
  { id: 4, name: 'Uzm. Psk. Ahmet Yılmaz', specialties: ['Kişisel Gelişim', 'Kariyer Stresi', 'Öfke Yönetimi'], approach: 'Kabul ve Kararlılık Terapisi (ACT)', gender: 'Erkek', fee: 1100, rating: 4.6, reviewCount: 37, sessionCount: 215, bio: 'ACT ve mindfulness temelli yaklaşımlarla değerlere uygun yaşam sürmene destek olur.', available: false, nextSlot: '15 Temmuz 10:00' },
  { id: 5, name: 'Psk. Zeynep Demir', specialties: ['Uyku Sorunları', 'Anksiyete', 'Depresyon', 'Kişisel Gelişim'], approach: 'BDT & Mindfulness', gender: 'Kadın', fee: 800, rating: 4.9, reviewCount: 115, sessionCount: 890, bio: 'Uyku bozuklukları ve kaygı yönetiminde uzman. Mindfulness tabanlı müdahaleler uygular.', available: true, nextSlot: 'Yarın 10:00' },
];

const QUIZ_QUESTIONS = [
  { id: 'topics', type: 'multi', question: 'Hangi konularda destek almak istiyorsun?', subtitle: 'Birden fazla seçebilirsin', options: ['Anksiyete / Panik', 'Depresyon', 'İlişki Sorunları', 'Travma / TSSB', 'Öfke Yönetimi', 'Uyku Sorunları', 'Kişisel Gelişim', 'Aile İçi Sorunlar'] },
  { id: 'experience', type: 'single', question: 'Daha önce terapi deneyimin var mı?', options: ['Hayır, ilk kez', 'Evet, az deneyimim var', 'Evet, düzenli terapi aldım'] },
  { id: 'sessionType', type: 'single', question: 'Nasıl bir seans düşünüyorsun?', options: ['Bireysel Terapi', 'Çift Terapisi', 'Aile Terapisi'] },
  { id: 'gender', type: 'single', question: 'Terapist cinsiyet tercihin var mı?', options: ['Kadın Terapist', 'Erkek Terapist', 'Fark Etmez'] },
  { id: 'budget', type: 'single', question: 'Seans başına bütçen ne kadar?', options: ['500 - 900 TL', '900 - 1200 TL', '1200 TL ve üzeri', 'Fark etmez'] },
];


export default function App() {
  const [userRole, setUserRole] = useState(() => localStorage.getItem('userRole') || 'therapist');
  const [currentPage, setCurrentPage] = useState(() => {
    const savedRole = localStorage.getItem('userRole');
    const savedPage = localStorage.getItem('currentPage');
    const RESTORABLE = ['dashboard', 'client_dashboard', 'therapist_profile', 'therapist_list'];
    if (savedRole && RESTORABLE.includes(savedPage)) return savedPage;
    return 'home';
  });
  const [activeTab, setActiveTab] = useState('appointments');
  const [authUser, setAuthUser] = useState(null);

  const [activeSessionId, setActiveSessionId] = useState(null);

  const [isListening, setIsListening] = useState(false);
  const [transcripts, setTranscripts] = useState([
    { id: 1, speaker: "Danışan (Canan Öz)", time: "14:02:11", text: "Geçen Salı günü iş yerinde aniden göğsüm sıkışmaya başladı. Nefes alamayacak gibi hissettim." }
  ]);
  const recognitionRef = useRef(null);
  const transcriptsRef = useRef(transcripts);
  useEffect(() => { transcriptsRef.current = transcripts; }, [transcripts]);

  const [isCameraActive, setIsCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState(null);
  const mainVideoRef = useRef(null);
  const pipVideoRef = useRef(null);
  const liveKitRoomRef = useRef(null);
  const paymentElementRef = useRef(null);
  const stripeRef = useRef(null);
  const stripeElementsRef = useRef(null);
  const hasNavigatedOnSignIn = useRef(false);
  const [stripeClientSecret, setStripeClientSecret] = useState(null);
  const [stripeLoading, setStripeLoading] = useState(false);
  const [stripeError, setStripeError] = useState('');

  const [therapistProfile, setTherapistProfile] = useState({
    title: "Uzm. Psk. Bengisu Bostancı",
    bio: "Kırıkkale Üniversitesi altyapısıyla klinik psikolojiyi harmanlayan, yapay zeka destekli og veri odaklı bilişsel davranışçı terapia (BDT) uzmanı.",
    specialties: "Anksiyete, Panik Bozukluk, OKB, Depresyon",
    sessionFee: "1200",
    rating: "4.9",
    isPublic: true,
    weeklyAvailability: {}
  });

  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [profileSaveSuccess, setProfileSaveSuccess] = useState(false);
  const [showPastSessions, setShowPastSessions] = useState(false);
  const [nowTick, setNowTick] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNowTick(Date.now()), 30000);
    return () => clearInterval(id);
  }, []);

  const [clientHomework, setClientHomework] = useState([
    { id: 1, task: "Her sabah 5 dakika diyafram nefesi egzersizi", done: false },
    { id: 2, task: "Kaygı anlarında bedensel duyumları günlüğe kaydetme", done: true }
  ]);

  const [seansNotlari, setSeansNotlari] = useState(["Anksiyete semptomları sabah saatlerinde yoğunlaşıyor."]);
  const [inputNote, setInputNote] = useState("");
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [questionHints, setQuestionHints] = useState('');
  const [hintsLoading, setHintsLoading] = useState(false);

  const [dsmSemptomlar, setDsmSemptomlar] = useState([]);
  const [dsmLoading, setDsmLoading] = useState(false);
  const [dsmError, setDsmError] = useState('');

  const [keyThemes, setKeyThemes] = useState([]);
  const [themesLoading, setThemesLoading] = useState(false);
  const [themesError, setThemesError] = useState('');

  // Randevu sistemi state'leri
  const [appointments, setAppointments] = useState([]);
  const [newAppointment, setNewAppointment] = useState({ date: '', time: '10:00', notes: '' });
  const [bookingLoading, setBookingLoading] = useState(false);
  const [bookingSuccess, setBookingSuccess] = useState(false);
  const [clientTab, setClientTab] = useState('overview');
  const [homeSection, setHomeSection] = useState('main');
  const [homeMobileMenuOpen, setHomeMobileMenuOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [calMonth, setCalMonth] = useState(new Date().getMonth());
  const [calYear, setCalYear] = useState(new Date().getFullYear());
  const [calSelectedDate, setCalSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [paymentModal, setPaymentModal] = useState(null);
  const [paymentLoading, setPaymentLoading] = useState(false);
  const [settingsTab, setSettingsTab] = useState('profile');
  const [selectedPackage, setSelectedPackage] = useState(null);
  const [selectedBookingDate, setSelectedBookingDate] = useState('');
  const [selectedBookingTime, setSelectedBookingTime] = useState('');
  const [bookedSlotsForDate, setBookedSlotsForDate] = useState([]);
  const [showTimeModal, setShowTimeModal] = useState(false);
  const [bookingWeekOffset, setBookingWeekOffset] = useState(0);
  const [checkoutDiscountCode, setCheckoutDiscountCode] = useState('');
  const [checkoutAgreed, setCheckoutAgreed] = useState(false);
  const [checkoutPaymentType, setCheckoutPaymentType] = useState('card');
  const [bioOpen, setBioOpen] = useState(false);
  const [quizStep, setQuizStep] = useState(0);
  const [quizAnswers, setQuizAnswers] = useState({ topics: [], experience: '', sessionType: '', gender: '', budget: '' });
  const [therapistFilter, setTherapistFilter] = useState({ specialty: '', gender: '', budget: '' });
  const [selectedListTherapist, setSelectedListTherapist] = useState(null);
  const [therapistList, setTherapistList] = useState([]);
  const [therapistListLoading, setTherapistListLoading] = useState(false);
  const [clientProfile, setClientProfile] = useState(null);
  const [clientProfileForm, setClientProfileForm] = useState({ first_name: '', last_name: '', email: '', phone: '', birth_date: '', gender: '' });
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileSaved, setProfileSaved] = useState(false);
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);
  const [registerName, setRegisterName] = useState('');
  const [registerEmail, setRegisterEmail] = useState('');
  const [registerPassword, setRegisterPassword] = useState('');
  const [registerConfirm, setRegisterConfirm] = useState('');
  const [registerError, setRegisterError] = useState('');
  const [registerLoading, setRegisterLoading] = useState(false);
  const [registerSuccess, setRegisterSuccess] = useState(false);

  // İletişim formu
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactMessage, setContactMessage] = useState('');
  const [contactSending, setContactSending] = useState(false);
  const [contactSuccess, setContactSuccess] = useState(false);
  const [contactError, setContactError] = useState('');

  // Terapist onay süreci
  const [therapistStatus, setTherapistStatus] = useState(null);
  const [diplomaPath, setDiplomaPath] = useState(null);
  const [diplomaFile, setDiplomaFile] = useState(null);
  const [diplomaUploading, setDiplomaUploading] = useState(false);
  const [diplomaUploadError, setDiplomaUploadError] = useState('');
  const [photoFile, setPhotoFile] = useState(null);
  const [photoUploading, setPhotoUploading] = useState(false);
  const [photoUploadError, setPhotoUploadError] = useState('');
  const [isAdmin, setIsAdmin] = useState(false);
  const [pendingTherapists, setPendingTherapists] = useState([]);
  const [pendingTherapistsLoading, setPendingTherapistsLoading] = useState(false);

  // Mesajlaşma
  const [chatMessages, setChatMessages] = useState([]);
  const [chatInput, setChatInput] = useState('');
  const [chatSending, setChatSending] = useState(false);
  const [chatLoading, setChatLoading] = useState(false);
  const [chatSendError, setChatSendError] = useState('');
  const [myClients, setMyClients] = useState([]);
  const [activeChatClientId, setActiveChatClientId] = useState(null);
  const messagesChannelRef = useRef(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        setAuthUser(session.user);
        const metaRole = session.user.user_metadata?.role;
        const savedRole = localStorage.getItem('userRole');
        const role = (metaRole === 'therapist' || metaRole === 'client') ? metaRole : savedRole;
        if (!role) {
          setCurrentPage('role_select');
        } else {
          setUserRole(role);
          localStorage.setItem('userRole', role);
          if (role === 'client') {
            loadClientProfile(session.user);
            if (!localStorage.getItem('hasSeenQuiz')) {
              setQuizStep(0);
              setQuizAnswers({ topics: [], experience: '', sessionType: '', gender: '', budget: '' });
              setCurrentPage('onboarding_quiz');
            }
          } else if (role === 'therapist') {
            Promise.all([checkIsAdmin(session.user), loadProfileFromSupabase(session.user)]).then(([admin, status]) => {
              if (!admin && status !== 'approved') setCurrentPage('pending_approval');
            });
          }
        }
      } else {
        localStorage.removeItem('userRole');
        localStorage.removeItem('currentPage');
        setCurrentPage('home');
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if ((event === 'SIGNED_IN' || event === 'INITIAL_SESSION') && session?.user) {
        setAuthUser(session.user);
        const metaRole = session.user.user_metadata?.role;
        const savedRole = localStorage.getItem('userRole');
        // user_metadata.role (kayıt anında yazılır) → localStorage → role_select
        const role = (metaRole === 'therapist' || metaRole === 'client') ? metaRole : savedRole;
        if (role) {
          setUserRole(role);
          localStorage.setItem('userRole', role);
          if (role === 'client') {
            loadClientProfile(session.user);
            if (event === 'SIGNED_IN' && !hasNavigatedOnSignIn.current) {
              hasNavigatedOnSignIn.current = true;
              if (!localStorage.getItem('hasSeenQuiz')) {
                setQuizStep(0);
                setQuizAnswers({ topics: [], experience: '', sessionType: '', gender: '', budget: '' });
                setCurrentPage('onboarding_quiz');
                localStorage.setItem('currentPage', 'client_dashboard');
              } else {
                setCurrentPage('client_dashboard');
                localStorage.setItem('currentPage', 'client_dashboard');
              }
            }
          } else if (role === 'therapist') {
            Promise.all([checkIsAdmin(session.user), loadProfileFromSupabase(session.user)]).then(([admin, status]) => {
              if (event === 'SIGNED_IN' && !hasNavigatedOnSignIn.current) {
                hasNavigatedOnSignIn.current = true;
                setCurrentPage(admin || status === 'approved' ? 'dashboard' : 'pending_approval');
                localStorage.setItem('currentPage', 'dashboard');
              }
            });
          }
        } else {
          setCurrentPage('role_select');
        }
      } else if (event === 'SIGNED_OUT') {
        hasNavigatedOnSignIn.current = false;
        setAuthUser(null);
        localStorage.removeItem('userRole');
        localStorage.removeItem('currentPage');
        setCurrentPage('home');
      }
    });
    return () => subscription.unsubscribe();
  }, []);

  const sendContactMessage = async (e) => {
    e.preventDefault();
    if (!contactName.trim() || !contactEmail.trim() || !contactMessage.trim()) return;
    setContactSending(true);
    setContactError('');
    const { error } = await supabase.from('contact_messages').insert([{
      name: contactName.trim(),
      email: contactEmail.trim(),
      message: contactMessage.trim(),
    }]);
    if (error) {
      setContactError('Mesaj gönderilemedi: ' + error.message);
      setContactSending(false);
      return;
    }
    // Bildirim e-postası — başarısız olsa da mesaj zaten kaydedildi
    try {
      await supabase.functions.invoke('send-contact-notification', {
        body: { name: contactName.trim(), email: contactEmail.trim(), message: contactMessage.trim() },
      });
    } catch (e) {}
    setContactSuccess(true);
    setContactName('');
    setContactEmail('');
    setContactMessage('');
    setContactSending(false);
  };

  const handleGoogleLogin = async () => {
    if (userRole) localStorage.setItem('userRole', userRole);
    await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin }
    });
  };

  const handleSignOut = async () => {
    localStorage.removeItem('userRole');
    localStorage.removeItem('currentPage');
    await supabase.auth.signOut();
  };

  // Refresh sonrası geri yüklenebilecek sayfalar
  const RESTORABLE_PAGES = ['dashboard', 'client_dashboard', 'therapist_profile', 'therapist_list'];

  const navigateTo = (page, tab = activeTab) => {
    setCurrentPage(page);
    setActiveTab(tab);
    if (RESTORABLE_PAGES.includes(page)) {
      localStorage.setItem('currentPage', page);
    } else {
      // checkout, hud gibi geçici sayfaları kaydetme
      const fallback = localStorage.getItem('userRole') === 'therapist' ? 'dashboard' : 'client_dashboard';
      localStorage.setItem('currentPage', fallback);
    }
    window.history.pushState({ page, tab }, "", "");
  };

  useEffect(() => {
    window.history.replaceState({ page: 'home', tab: 'appointments' }, "", "");
    const handlePopState = (event) => {
      if (event.state) {
        setCurrentPage(event.state.page);
        setActiveTab(event.state.tab);
      } else {
        setCurrentPage('home');
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [activeTab]);

  const loadProfileFromSupabase = async (user) => {
    const u = user || authUser;
    if (!u) return 'pending';
    const { data, error } = await supabase
      .from('therapists_nosql')
      .select('*')
      .eq('user_id', u.id)
      .single();
    if (!error && data) {
      setTherapistProfile(data.profile_data || data);
      setTherapistStatus(data.status || 'pending');
      setDiplomaPath(data.diploma_path || null);
      return data.status || 'pending';
    } else {
      // Yeni terapist — profil henüz yok, boş form göster
      setTherapistProfile({ title: '', bio: '', specialties: '', sessionFee: '', rating: '5.0', isPublic: true });
      setTherapistStatus('pending');
      setDiplomaPath(null);
      return 'pending';
    }
  };

  const checkIsAdmin = async (user) => {
    const u = user || authUser;
    if (!u) { setIsAdmin(false); return false; }
    const { data } = await supabase.from('admin_users').select('user_id').eq('user_id', u.id).maybeSingle();
    const admin = !!data;
    setIsAdmin(admin);
    return admin;
  };

  const uploadDiploma = async () => {
    if (!diplomaFile || !authUser) return;
    setDiplomaUploading(true);
    setDiplomaUploadError('');
    const ext = diplomaFile.name.split('.').pop();
    const path = `${authUser.id}/diploma.${ext}`;
    const { error: uploadError } = await supabase.storage
      .from('therapist-documents')
      .upload(path, diplomaFile, { upsert: true });
    if (uploadError) {
      setDiplomaUploadError('Yükleme başarısız: ' + uploadError.message);
      setDiplomaUploading(false);
      return;
    }
    const { error: dbError } = await supabase
      .from('therapists_nosql')
      .upsert([{ id: authUser.id, user_id: authUser.id, title: therapistProfile.title || '', profile_data: therapistProfile, diploma_path: path }], { onConflict: 'user_id' });
    if (dbError) {
      setDiplomaUploadError('Kayıt başarısız: ' + dbError.message);
    } else {
      setDiplomaPath(path);
    }
    setDiplomaUploading(false);
  };

  const uploadPhoto = async () => {
    if (!photoFile || !authUser) return;
    setPhotoUploading(true);
    setPhotoUploadError('');
    const ext = photoFile.name.split('.').pop();
    const path = `${authUser.id}/photo.${ext}`;
    const { error: uploadError } = await supabase.storage
      .from('therapist-photos')
      .upload(path, photoFile, { upsert: true });
    if (uploadError) {
      setPhotoUploadError('Yükleme başarısız: ' + uploadError.message);
      setPhotoUploading(false);
      return;
    }
    const { data: urlData } = supabase.storage.from('therapist-photos').getPublicUrl(path);
    const updatedProfile = { ...therapistProfile, photoUrl: urlData?.publicUrl };
    const { error: dbError } = await supabase
      .from('therapists_nosql')
      .upsert([{ id: authUser.id, user_id: authUser.id, title: updatedProfile.title || '', profile_data: updatedProfile }], { onConflict: 'user_id' });
    if (dbError) {
      setPhotoUploadError('Kayıt başarısız: ' + dbError.message);
    } else {
      setTherapistProfile(updatedProfile);
    }
    setPhotoUploading(false);
  };

  const renderTherapistAvatar = (title, photoUrl, sizeClass, textSizeClass) => (
    photoUrl ? (
      <img src={photoUrl} alt={title || 'Terapist'} className={`${sizeClass} rounded-2xl object-cover shadow-md shrink-0`} />
    ) : (
      <div className={`${sizeClass} rounded-2xl bg-gradient-to-tr from-violet-600 to-purple-600 flex items-center justify-center text-white font-black ${textSizeClass || 'text-xl'} shadow-md shrink-0`}>
        {title ? title.split(' ').pop().charAt(0) : 'B'}
      </div>
    )
  );

  const loadPendingTherapists = async () => {
    setPendingTherapistsLoading(true);
    const { data, error } = await supabase
      .from('therapists_nosql')
      .select('*')
      .eq('status', 'pending');
    setPendingTherapists(!error && data ? data : []);
    setPendingTherapistsLoading(false);
  };

  const reviewTherapist = async (userId, newStatus) => {
    await supabase.from('therapists_nosql').update({ status: newStatus }).eq('user_id', userId);
    setPendingTherapists(prev => prev.filter(t => t.user_id !== userId));
  };

  const viewDiploma = async (path) => {
    if (!path) return;
    const { data } = await supabase.storage.from('therapist-documents').createSignedUrl(path, 3600);
    if (data?.signedUrl) window.open(data.signedUrl, '_blank');
  };

  const loadTherapistList = async () => {
    setTherapistListLoading(true);
    const { data, error } = await supabase
      .from('therapists_nosql')
      .select('user_id, profile_data');
    if (!error && data && data.length > 0) {
      const mapped = data
        .filter(row => row.profile_data?.title)
        .map(row => {
          const p = row.profile_data;
          return {
            id: row.user_id,
            name: p.title || '',
            specialties: p.specialties ? p.specialties.split(',').map(s => s.trim()).filter(Boolean) : [],
            approach: p.approach || '',
            gender: p.gender || '',
            fee: Number(p.sessionFee) || 1000,
            rating: Number(p.rating) || 5.0,
            reviewCount: Number(p.reviewCount) || 0,
            sessionCount: Number(p.sessionCount) || 0,
            bio: p.bio || '',
            available: true,
            nextSlot: 'Yakında',
            profileData: p,
          };
        });
      setTherapistList(mapped);
    } else {
      setTherapistList([]);
    }
    setTherapistListLoading(false);
  };

  const loadClientProfile = async (user) => {
    if (!user) return;
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single();

    if (error && error.code === 'PGRST116') {
      // Profil yok — Google bilgileriyle oluştur
      const nameParts = (user.user_metadata?.full_name || '').split(' ');
      const first = nameParts[0] || '';
      const last = nameParts.slice(1).join(' ') || '';
      const newProfile = { id: user.id, full_name: user.user_metadata?.full_name || '', first_name: first, last_name: last, email: user.email, role: 'client' };
      await supabase.from('profiles').insert([newProfile]);
      setClientProfile(newProfile);
      setClientProfileForm({ first_name: first, last_name: last, email: user.email, phone: '', birth_date: '', gender: '' });
    } else if (!error && data) {
      setClientProfile(data);
      setClientProfileForm({
        first_name: data.first_name || '',
        last_name: data.last_name || '',
        email: data.email || user.email || '',
        phone: data.phone || '',
        birth_date: data.birth_date || '',
        gender: data.gender || '',
      });
    }
  };

  const saveClientProfile = async () => {
    if (!authUser) return;
    setProfileSaving(true);
    const { error } = await supabase.from('profiles').upsert({
      id: authUser.id,
      first_name: clientProfileForm.first_name,
      last_name: clientProfileForm.last_name,
      full_name: `${clientProfileForm.first_name} ${clientProfileForm.last_name}`.trim(),
      email: authUser.email,
      phone: clientProfileForm.phone,
      birth_date: clientProfileForm.birth_date || null,
      gender: clientProfileForm.gender,
      role: 'client',
    });
    if (!error) {
      setClientProfile(prev => ({ ...prev, ...clientProfileForm, full_name: `${clientProfileForm.first_name} ${clientProfileForm.last_name}`.trim() }));
      setProfileSaved(true);
      setTimeout(() => setProfileSaved(false), 3000);
    }
    setProfileSaving(false);
  };

  useEffect(() => {
    loadAppointments();
  }, []);

  // Checkout açılınca PaymentIntent oluştur
  useEffect(() => {
    if (currentPage !== 'checkout' || !selectedPackage) return;
    setStripeClientSecret(null);
    setStripeError('');
    const fee = Number(therapistProfile.sessionFee) || 1000;
    const amount = selectedPackage.discountPrice || selectedPackage.price || fee;
    setStripeLoading(true);
    supabase.functions.invoke('bright-function', { body: { amount, currency: 'try' } })
      .then(({ data, error }) => {
        if (!error && data?.clientSecret) {
          setStripeClientSecret(data.clientSecret);
        } else {
          setStripeError('Ödeme başlatılamadı. Lütfen tekrar deneyin.');
        }
        setStripeLoading(false);
      });
  }, [currentPage]);

  // clientSecret hazır olunca Stripe Elements'i bağla
  useEffect(() => {
    if (!stripeClientSecret || currentPage !== 'checkout' || !paymentElementRef.current) return;
    let mounted = true;
    import('@stripe/stripe-js').then(({ loadStripe }) => {
      loadStripe('pk_test_51Tt2UXKDDUxZ2Vj6ydYehyCKdDr7OTAI5Q5SKflyvLqwyt4qBug2aw4nCmsK9dv0USkafvAJMhd4aCy2tztqleMp00coGRPiOo').then(stripe => {
        if (!mounted || !stripe) return;
        stripeRef.current = stripe;
        const elements = stripe.elements({ clientSecret: stripeClientSecret, locale: 'tr' });
        stripeElementsRef.current = elements;
        const paymentEl = elements.create('payment', { layout: 'tabs' });
        paymentEl.mount(paymentElementRef.current);
      });
    });
    return () => { mounted = false; };
  }, [stripeClientSecret, currentPage]);

  useEffect(() => {
    const sub = supabase
      .channel('appointments-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'appointments' }, loadAppointments)
      .subscribe();
    return () => supabase.removeChannel(sub);
  }, []);

  useEffect(() => {
    if (currentPage === 'client_dashboard') {
      loadProfileFromSupabase();
    }
    if (currentPage === 'therapist_list') {
      loadTherapistList();
    }
  }, [currentPage]);

  useEffect(() => {
    if (!supabase || !activeSessionId) return;
    const sessionSubscription = supabase
      .channel('table-db-changes')
      .on('postgres_changes', { event: 'UPDATE', filter: `id=eq.${activeSessionId}`, schema: 'public', table: 'sessions_nosql' },
        payload => {
          if (payload.new && payload.new.transcript) {
            setTranscripts(payload.new.transcript);
          }
        }
      )
      .subscribe();
    return () => {
      if (sessionSubscription) supabase.removeChannel(sessionSubscription);
    };
  }, [activeSessionId]);

  // LiveKit Cloud proje URL'in (gizli değil, istemci tarafında kullanılabilir)
  const LIVEKIT_URL = 'wss://bengisu-ai-m6o5ogtm.livekit.cloud';

  const initLiveKitSession = async (sessionId) => {
    setCameraError(null);
    try {
      const displayName = userRole === 'therapist'
        ? (therapistProfile.title || 'Terapist')
        : (authUser?.user_metadata?.full_name || authUser?.email || 'Danışan');
      const { data, error } = await supabase.functions.invoke('livekit-token', {
        body: {
          roomName: sessionId,
          participantName: displayName,
          participantIdentity: authUser?.id ? `${userRole}-${authUser.id}` : `${userRole}-${sessionId}-${Date.now()}`,
        },
      });
      if (error || !data?.token) {
        setCameraError('Görüşme sunucusuna bağlanılamadı.');
        return;
      }

      const room = new Room();
      liveKitRoomRef.current = room;

      room.on(RoomEvent.TrackSubscribed, (track) => {
        if (track.kind === Track.Kind.Video && mainVideoRef.current) {
          track.attach(mainVideoRef.current);
        } else if (track.kind === Track.Kind.Audio) {
          const audioEl = track.attach();
          audioEl.autoplay = true;
          document.body.appendChild(audioEl);
        }
      });
      room.on(RoomEvent.TrackUnsubscribed, (track) => {
        if (track.kind === Track.Kind.Audio) {
          track.detach().forEach(el => el.remove());
        }
      });
      room.on(RoomEvent.LocalTrackPublished, (publication) => {
        if (publication.track?.kind === Track.Kind.Video && pipVideoRef.current) {
          publication.track.attach(pipVideoRef.current);
        }
      });

      await room.connect(LIVEKIT_URL, data.token);
      await room.localParticipant.setMicrophoneEnabled(true);
      await room.localParticipant.setCameraEnabled(true);
      setIsCameraActive(true);
    } catch (err) {
      console.error('LiveKit bağlantı hatası:', err?.name, err?.message);
      const messages = {
        NotAllowedError: 'Kamera/mikrofon izni reddedildi. Adres çubuğundaki kilit simgesine tıklayıp izin verin.',
        PermissionDeniedError: 'Kamera/mikrofon izni reddedildi. Adres çubuğundaki kilit simgesine tıklayıp izin verin.',
        NotFoundError: 'Kamera veya mikrofon bulunamadı. Cihazınızda bağlı bir kamera/mikrofon olduğundan emin olun.',
        DevicesNotFoundError: 'Kamera veya mikrofon bulunamadı. Cihazınızda bağlı bir kamera/mikrofon olduğundan emin olun.',
        NotReadableError: 'Kamera veya mikrofon başka bir uygulama tarafından kullanılıyor olabilir.',
        TrackStartError: 'Kamera veya mikrofon başka bir uygulama tarafından kullanılıyor olabilir.',
      };
      setCameraError(messages[err?.name] || `Görüşmeye bağlanılamadı. (${err?.name || 'Bilinmeyen hata'})`);
    }
  };

  // transcripts state'i başlangıçta örnek/mock bir danışan cümlesiyle geliyor
  // (bkz. useState tanımı) — gerçek konuşma olup olmadığını bundan ayırt etmek
  // için en az 2 kayıt (mock + en az bir gerçek girdi) aranıyor.
  const generateSessionSummary = async ({ silent = false } = {}) => {
    const currentTranscripts = transcriptsRef.current;
    if (currentTranscripts.length < 2) return;
    setSummaryLoading(true);
    const transcriptText = currentTranscripts.map(t => `${t.speaker}: ${t.text}`).join('\n');
    const prompt = `Aşağıda bir terapi seansının transkripti var. Bunu kısa (3-5 cümle), profesyonel bir seans özeti olarak yaz — ana konuşulan temalar, belirtilen duygu/semptomlar ve varsa önerilen bir sonraki adım. Sadece özeti yaz, başka açıklama ekleme.\n\nTranskript:\n${transcriptText}`;
    try {
      const { data, error } = await supabase.functions.invoke('ai-generate', { body: { prompt } });
      if (!error && data?.response) {
        setSeansNotlari(prev => [...prev, `🤖 AI Özeti: ${data.response}`]);
        if (activeSessionId) {
          await supabase.from('sessions_nosql').update({ ai_summary: data.response }).eq('id', activeSessionId);
        }
      } else if (!silent) {
        setSeansNotlari(prev => [...prev, '🤖 AI Özeti oluşturulamadı, lütfen tekrar deneyin.']);
      }
    } catch (e) {
      if (!silent) setSeansNotlari(prev => [...prev, '🤖 AI Özeti oluşturulamadı, lütfen tekrar deneyin.']);
    }
    setSummaryLoading(false);
  };

  const generateQuestionHints = async () => {
    if (transcripts.length === 0) return;
    setHintsLoading(true);
    const recent = transcripts.slice(-8).map(t => `${t.speaker}: ${t.text}`).join('\n');
    const prompt = `Aşağıda bir terapi seansından son birkaç konuşma var. Bir terapistin danışanına bir sonraki soruda sorabileceği 2-3 düşündürücü, açık uçlu soru öner. Sadece soruları madde işaretleriyle listele, başka açıklama ekleme.\n\nSon konuşmalar:\n${recent}`;
    try {
      const { data, error } = await supabase.functions.invoke('ai-generate', { body: { prompt } });
      setQuestionHints(!error && data?.response ? data.response : 'İpucu oluşturulamadı, lütfen tekrar deneyin.');
    } catch (e) {
      setQuestionHints('İpucu oluşturulamadı, lütfen tekrar deneyin.');
    }
    setHintsLoading(false);
  };

  const DSM_PANEL_COLORS = [
    { color: "from-rose-500 to-orange-500", glow: "shadow-rose-500/40" },
    { color: "from-amber-500 to-yellow-500", glow: "shadow-amber-500/40" },
    { color: "from-violet-500 to-indigo-500", glow: "shadow-violet-500/40" },
  ];

  // Danışanın konuşmalarındaki davranışsal/duygusal örüntüleri (tanı KOYMADAN,
  // sadece gözlemsel takip amacıyla) çıkarıp bu oturumun paneline yansıtır.
  const generateDsmAnalysis = async () => {
    const currentTranscripts = transcriptsRef.current;
    if (currentTranscripts.length < 2) return;
    setDsmLoading(true);
    setDsmError('');
    const transcriptText = currentTranscripts.map(t => `${t.speaker}: ${t.text}`).join('\n');
    const prompt = `Aşağıda bir terapi seansının transkripti var. SADECE danışanın konuşmalarına dayanarak, gözlemlenen davranışsal/duygusal örüntüleri belirle (klinik tanı koyma, sadece örüntü takibi). En fazla 3 örüntü seç. Her biri için kısa bir Türkçe isim ("ad") ve transkriptteki belirginliğine göre kabaca bir yoğunluk yüzdesi ("oran", 0-100 arası tam sayı) ver. SADECE şu formatta geçerli bir JSON dizisi döndür, başka hiçbir açıklama veya metin ekleme: [{"ad": "...", "oran": 60}]\n\nTranskript:\n${transcriptText}`;
    try {
      const { data, error } = await supabase.functions.invoke('ai-generate', { body: { prompt } });
      if (error || !data?.response) throw new Error('boş yanıt');
      const match = data.response.match(/\[[\s\S]*\]/);
      const parsed = JSON.parse(match ? match[0] : data.response);
      const cleaned = parsed
        .filter(p => p && typeof p.ad === 'string' && p.ad.trim())
        .slice(0, 3)
        .map((p, i) => ({
          id: i,
          ad: p.ad.trim(),
          oran: Math.max(0, Math.min(100, Math.round(Number(p.oran)) || 0)),
          ...DSM_PANEL_COLORS[i % DSM_PANEL_COLORS.length],
        }));
      if (cleaned.length === 0) throw new Error('boş sonuç');
      setDsmSemptomlar(cleaned);
      if (activeSessionId) {
        await supabase.from('sessions_nosql').update({ dsm_analysis: cleaned }).eq('id', activeSessionId);
      }
    } catch (e) {
      setDsmError('Analiz oluşturulamadı, lütfen tekrar deneyin.');
    }
    setDsmLoading(false);
  };

  // Konuşmada geçen önemli konuları (iş stresi, uyku sorunu vb.) kısa
  // etiketler halinde çıkarır — terapist seans sırasında kenarda görür.
  const generateKeyThemes = async () => {
    const currentTranscripts = transcriptsRef.current;
    if (currentTranscripts.length < 2) return;
    setThemesLoading(true);
    setThemesError('');
    const transcriptText = currentTranscripts.map(t => `${t.speaker}: ${t.text}`).join('\n');
    const prompt = `Aşağıda bir terapi seansının transkripti var. Konuşmada geçen önemli konu/tema başlıklarını kısa etiketler halinde çıkar (örnek: "İş stresi", "Uyku sorunu", "Aile ilişkileri"). En fazla 5 etiket seç, her biri 1-3 kelime olsun. SADECE şu formatta bir JSON dizisi döndür, başka hiçbir açıklama/metin ekleme: ["İş stresi", "Uyku sorunu"]\n\nTranskript:\n${transcriptText}`;
    try {
      const { data, error } = await supabase.functions.invoke('ai-generate', { body: { prompt } });
      if (error || !data?.response) throw new Error('boş yanıt');
      const match = data.response.match(/\[[\s\S]*\]/);
      const parsed = JSON.parse(match ? match[0] : data.response);
      const cleaned = parsed
        .filter(t => typeof t === 'string' && t.trim())
        .map(t => t.trim())
        .slice(0, 5);
      if (cleaned.length === 0) throw new Error('boş sonuç');
      setKeyThemes(cleaned);
      if (activeSessionId) {
        await supabase.from('sessions_nosql').update({ key_themes: cleaned }).eq('id', activeSessionId);
      }
    } catch (e) {
      setThemesError('Temalar çıkarılamadı, lütfen tekrar deneyin.');
    }
    setThemesLoading(false);
  };

  useEffect(() => {
    if (currentPage === 'hud') {
      const roomTargetId = activeSessionId || "bengisu-static-live-sync-room";
      initLiveKitSession(roomTargetId);
    } else {
      if (liveKitRoomRef.current) {
        liveKitRoomRef.current.disconnect();
        liveKitRoomRef.current = null;
      }
      if (userRole === 'therapist') {
        generateSessionSummary({ silent: true });
      }
      setIsCameraActive(false);
      setIsListening(false);
    }
  }, [currentPage]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!authUser) return;
    setIsSavingProfile(true);
    setProfileSaveSuccess(false);
    const { error } = await supabase
      .from('therapists_nosql')
      .upsert([{
        id: authUser.id,
        user_id: authUser.id,
        title: therapistProfile.title,
        profile_data: therapistProfile,
        updated_at: new Date().toISOString()
      }], { onConflict: 'user_id' });
    setIsSavingProfile(false);
    if (!error) {
      setProfileSaveSuccess(true);
      setTimeout(() => setProfileSaveSuccess(false), 3000);
    } else {
      alert('Profil kaydedilemedi: ' + error.message);
    }
  };

  const handleLoginAction = async (e) => {
    e.preventDefault();
    if (!loginEmail || !loginPassword) { setLoginError('E-posta ve şifre gerekli.'); return; }
    setLoginLoading(true);
    setLoginError('');
    const { data, error } = await supabase.auth.signInWithPassword({ email: loginEmail, password: loginPassword });
    if (error) {
      setLoginError('Giriş başarısız: ' + (error.message === 'Invalid login credentials' ? 'E-posta veya şifre hatalı.' : error.message));
    } else if (data?.user) {
      // Rolü kayıt sırasında yazılan user_metadata'dan al, toggle'dan değil
      const metaRole = data.user.user_metadata?.role;
      if (metaRole === 'therapist' || metaRole === 'client') {
        localStorage.setItem('userRole', metaRole);
      } else {
        // Eski hesaplar için fallback: toggle seçimi
        localStorage.setItem('userRole', userRole);
      }
    }
    setLoginLoading(false);
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    if (!registerName || !registerEmail || !registerPassword) { setRegisterError('Tüm alanları doldurun.'); return; }
    if (registerPassword !== registerConfirm) { setRegisterError('Şifreler eşleşmiyor.'); return; }
    if (registerPassword.length < 6) { setRegisterError('Şifre en az 6 karakter olmalı.'); return; }
    setRegisterLoading(true);
    setRegisterError('');
    const { error } = await supabase.auth.signUp({
      email: registerEmail,
      password: registerPassword,
      options: { data: { full_name: registerName, role: userRole } }
    });
    if (error) {
      setRegisterError(error.message === 'User already registered' ? 'Bu e-posta zaten kayıtlı.' : error.message);
    } else {
      localStorage.setItem('userRole', userRole);
      setRegisterSuccess(true);
    }
    setRegisterLoading(false);
  };

  const handleSeansOdasıBaslat = async (appointmentId) => {
    // Oda ID olarak appointment ID kullan — hem terapist hem danışan aynı odaya girer
    const roomId = appointmentId || "bengisu-static-live-sync-room";
    try {
      if (supabase && supabase.from) {
        await supabase.from('sessions_nosql').insert([{
          customer_id: appointmentId,
          therapist_id: authUser?.id || therapistProfile.title,
          transcript: []
        }]);
      }
    } catch (e) {}
    setActiveSessionId(roomId);
    navigateTo('hud');
  };

  const bulutaNoSQLTranskriptGonder = async (yeniMesajNesnesi) => {
    if (supabase && activeSessionId) {
      try {
        const { data: mevcutSeans } = await supabase.from('sessions_nosql').select('transcript').eq('id', activeSessionId).single();
        if (mevcutSeans) {
          const guncelTranscript = [...(mevcutSeans.transcript || []), yeniMesajNesnesi];
          await supabase.from('sessions_nosql').update({ transcript: guncelTranscript }).eq('id', activeSessionId);
        }
      } catch (e) {}
    }
  };

  const toggleListening = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) return;
    if (isListening) {
      if (recognitionRef.current) recognitionRef.current.stop();
      setIsListening(false);
    } else {
      const rec = new SpeechRecognition(); rec.continuous = true; rec.lang = 'tr-TR';
      rec.onresult = (e) => {
        const txt = e.results[e.results.length - 1][0].transcript.trim();
        if (txt) {
          const simdi = new Date().toLocaleTimeString('tr-TR');
          const kim = userRole === 'therapist' ? "Siz (Terapist)" : "Danışan (Canan Öz)";
          const yeniMesaj = { id: Date.now(), speaker: kim, time: simdi, text: txt };
          setTranscripts(p => [...p, yeniMesaj]);
          bulutaNoSQLTranskriptGonder({ speaker: kim, text: txt, time: simdi });
        }
      };
      rec.start(); recognitionRef.current = rec; setIsListening(true);
    }
  };

  const handleNotEkle = () => {
    if (!inputNote.trim()) return;
    setSeansNotlari(prev => [...prev, inputNote]); setInputNote("");
  };

  // transcripts state'i başlangıçta örnek/mock bir danışan cümlesiyle geliyor
  // (bkz. useState tanımı) — gerçek konuşma olup olmadığını bundan ayırt etmek
  // için en az 2 kayıt (mock + en az bir gerçek girdi) aranıyor.
  const handleToggleHomework = (id) => {
    setClientHomework(prev => prev.map(hw => hw.id === id ? { ...hw, done: !hw.done } : hw));
  };

  // Randevu sistemi fonksiyonları
  const loadAppointments = async () => {
    try {
      const { data, error } = await supabase
        .from('appointments')
        .select('*')
        .order('date', { ascending: true })
        .order('time', { ascending: true });
      if (!error && data) setAppointments(data);
    } catch (e) {}
  };

  const loadMyClients = async () => {
    if (!authUser) return;
    const mine = appointments.filter(a => a.therapist_id === authUser.id);
    const seen = new Map();
    mine.forEach(a => { if (!seen.has(a.user_id)) seen.set(a.user_id, a.patient_name); });
    setMyClients(Array.from(seen, ([user_id, patient_name]) => ({ user_id, patient_name })));
  };

  const loadMessages = async (clientId, therapistId) => {
    if (!clientId || !therapistId) { setChatMessages([]); return; }
    setChatLoading(true);
    setChatSendError('');
    const { data, error } = await supabase
      .from('messages')
      .select('*')
      .eq('thread_client_id', clientId)
      .eq('thread_therapist_id', therapistId)
      .order('created_at', { ascending: true });
    if (!error && data) setChatMessages(data);
    setChatLoading(false);

    if (messagesChannelRef.current) supabase.removeChannel(messagesChannelRef.current);
    messagesChannelRef.current = supabase
      .channel(`messages-${clientId}-${therapistId}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `thread_client_id=eq.${clientId}` },
        payload => {
          if (payload.new.thread_therapist_id === therapistId) {
            setChatMessages(prev => prev.some(m => m.id === payload.new.id) ? prev : [...prev, payload.new]);
          }
        }
      )
      .subscribe();
  };

  const sendMessage = async (clientId, therapistId) => {
    const body = chatInput.trim();
    if (!body || !authUser || !clientId || !therapistId) return;
    setChatSending(true);
    setChatSendError('');
    const senderName = userRole === 'therapist' ? (therapistProfile.title || 'Terapist') : (authUser.user_metadata?.full_name || authUser.email || 'Danışan');
    const { data, error } = await supabase.from('messages').insert([{
      thread_client_id: clientId,
      thread_therapist_id: therapistId,
      sender_id: authUser.id,
      sender_name: senderName,
      body,
    }]).select().single();
    if (!error) {
      setChatInput('');
      // Realtime her zaman güvenilir çalışmayabilir (replikasyon kapalıysa),
      // bu yüzden gönderilen mesajı ekrana anında kendimiz ekliyoruz.
      if (data) setChatMessages(prev => prev.some(m => m.id === data.id) ? prev : [...prev, data]);
    } else {
      setChatSendError('Mesaj gönderilemedi: ' + error.message);
    }
    setChatSending(false);
  };

  useEffect(() => {
    if (!authUser) return;
    if (currentPage === 'client_dashboard' && clientTab === 'messages') {
      const myTherapistId = appointments.find(a => a.user_id === authUser.id && a.status !== 'cancelled')?.therapist_id;
      if (myTherapistId) loadMessages(authUser.id, myTherapistId);
    }
    if (currentPage === 'dashboard' && activeTab === 'messages') {
      loadMyClients();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentPage, clientTab, activeTab, authUser]);

  const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  // "Randevu Al" formu terapist listesine hiç uğramadan (calendar'dan direkt)
  // açılabildiği için selectedListTherapist boş olabiliyor — bu durumda
  // önce mevcut bir randevudan, sonra tek terapistli kurulumdan gerçek
  // terapist kimliğini bulmaya çalışır. Asla therapistProfile.title gibi
  // görünen bir metni therapist_id olarak kaydetmez.
  const resolveMyTherapistId = async () => {
    if (selectedListTherapist?.id) return selectedListTherapist.id;
    const existing = appointments.find(a => a.user_id === authUser?.id && a.status !== 'cancelled')?.therapist_id;
    if (existing && UUID_RE.test(existing)) return existing;
    const { data } = await supabase.from('therapists_nosql').select('user_id').limit(1).maybeSingle();
    return data?.user_id || null;
  };

  const bookAppointment = async () => {
    if (!newAppointment.date || !newAppointment.time) return;
    setBookingLoading(true);
    try {
      const therapistId = await resolveMyTherapistId();
      const { error } = await supabase.from('appointments').insert([{
        user_id: authUser?.id,
        patient_name: authUser?.user_metadata?.full_name || authUser?.email || 'Danışan',
        therapist_id: therapistId,
        date: newAppointment.date,
        time: newAppointment.time,
        notes: newAppointment.notes,
        status: 'pending'
      }]);
      if (!error) {
        setBookingSuccess(true);
        setNewAppointment({ date: '', time: '10:00', notes: '' });
        setTimeout(() => setBookingSuccess(false), 4000);
      }
    } catch (e) {}
    setBookingLoading(false);
  };

  // Danışan-terapist ilişkisi henüz kurulmamış olabileceği için (RLS altında
  // ham appointments sorgusu başkasının randevusunu göstermez) dolu saatler
  // güvenli bir RPC (get_booked_slots) üzerinden çekilir.
  const loadBookedSlots = async (therapistId, dateStr) => {
    if (!therapistId || !dateStr) { setBookedSlotsForDate([]); return; }
    const { data, error } = await supabase.rpc('get_booked_slots', { p_therapist_id: String(therapistId), p_date: dateStr });
    setBookedSlotsForDate(!error && data ? data.map(r => r.slot_time) : []);
  };

  useEffect(() => {
    if (currentPage !== 'therapist_profile') return;
    const therapistId = selectedListTherapist?.id || therapistProfile.title;
    const dateStr = selectedBookingDate || new Date().toISOString().split('T')[0];
    loadBookedSlots(therapistId, dateStr);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentPage, selectedListTherapist, selectedBookingDate]);

  const checkoutBooking = async () => {
    if (!checkoutAgreed || !selectedBookingDate || !selectedBookingTime || !selectedPackage) return;
    if (!stripeRef.current || !stripeElementsRef.current) {
      setStripeError('Ödeme sistemi yüklenemedi. Sayfayı yenileyin.');
      return;
    }
    setBookingLoading(true);
    setStripeError('');
    const { error: stripeErr } = await stripeRef.current.confirmPayment({
      elements: stripeElementsRef.current,
      confirmParams: { return_url: window.location.origin },
      redirect: 'if_required',
    });
    if (stripeErr) {
      setStripeError(stripeErr.message || 'Ödeme başarısız. Kart bilgilerini kontrol edin.');
      setBookingLoading(false);
      return;
    }
    // Ödeme başarılı — kaydetmeden önce bu slotun bu arada başka biri tarafından alınmadığını doğrula
    const therapistIdForBooking = await resolveMyTherapistId();
    const { data: conflictTimes } = await supabase.rpc('get_booked_slots', { p_therapist_id: String(therapistIdForBooking), p_date: selectedBookingDate });
    const conflicting = (conflictTimes || []).some(r => r.slot_time === selectedBookingTime);
    if (conflicting) {
      setStripeError('Bu saat az önce başka bir danışan tarafından alındı. Lütfen farklı bir saat seçin.');
      setBookingLoading(false);
      await loadAppointments();
      return;
    }
    // Randevuyu kaydet
    const { error } = await supabase.from('appointments').insert([{
      user_id: authUser?.id,
      patient_name: authUser?.user_metadata?.full_name || authUser?.email || 'Danışan',
      therapist_id: therapistIdForBooking,
      date: selectedBookingDate,
      time: selectedBookingTime,
      notes: selectedPackage.label,
      status: 'confirmed',
      payment_status: 'paid'
    }]);
    if (!error) {
      await loadAppointments();
      setSelectedPackage(null);
      setSelectedBookingDate('');
      setSelectedBookingTime('');
      setCheckoutAgreed(false);
      setCheckoutDiscountCode('');
      setStripeClientSecret(null);
      setClientTab('calendar');
      navigateTo('client_dashboard');
    }
    setBookingLoading(false);
  };

  const canCancelAppointment = (apt) => {
    if (apt.status === 'cancelled') return false;
    const aptDateTime = new Date(`${apt.date}T${apt.time}:00`);
    const hoursUntil = (aptDateTime - new Date()) / (1000 * 60 * 60);
    return hoursUntil > 24;
  };

  const cancelAppointment = async (id) => {
    if (!window.confirm('Randevuyu iptal etmek istediğinize emin misiniz?')) return;
    const { error } = await supabase.from('appointments').update({ status: 'cancelled' }).eq('id', id);
    if (error) alert('İptal işlemi başarısız: ' + error.message);
    else await loadAppointments();
  };

  const completePayment = async (id) => {
    setPaymentLoading(true);
    const { error } = await supabase.from('appointments').update({ payment_status: 'paid' }).eq('id', id);
    if (error) {
      alert('Ödeme kaydedilemedi: ' + error.message);
    } else {
      await loadAppointments();
      setPaymentModal(null);
    }
    setPaymentLoading(false);
  };

  const updateAppointmentStatus = async (id, status) => {
    const { error } = await supabase.from('appointments').update({ status }).eq('id', id);
    if (error) {
      console.error('Randevu güncelleme hatası:', error);
      alert('Güncelleme başarısız: ' + error.message);
    } else {
      await loadAppointments();
    }
  };

  // --- ANASAYFA ---
  if (currentPage === 'home') {

    return (
      <div style={{ backgroundColor: '#071828', color: '#fff', minHeight: '100vh', fontFamily: 'system-ui, -apple-system, sans-serif' }}>
        <style>{`
          @import url('https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,300..800;1,9..144,300..800&display=swap');
          .fd { font-family: 'Fraunces', Georgia, serif !important; }
          @keyframes bm1 {
            0%,100% { border-radius: 62% 38% 34% 66%/60% 32% 68% 40%; }
            33%  { border-radius: 36% 64% 68% 32%/48% 62% 38% 52%; }
            66%  { border-radius: 52% 48% 36% 64%/34% 58% 42% 66%; }
          }
          @keyframes bm2 {
            0%,100% { border-radius: 42% 58% 66% 34%/46% 42% 58% 54%; }
            33%  { border-radius: 66% 34% 42% 58%/58% 54% 46% 42%; }
            66%  { border-radius: 34% 66% 54% 46%/42% 66% 34% 58%; }
          }
          .ba { animation: bm1 10s ease-in-out infinite; }
          .bb { animation: bm2 13s ease-in-out infinite; }
          @keyframes pdot { 0%,100%{opacity:1;transform:scale(1)} 50%{opacity:.45;transform:scale(1.4)} }
          .pdot { animation: pdot 2.2s ease-in-out infinite; }
          .nav-link { font-size:14px;font-weight:500;color:rgba(255,255,255,.5);background:none;border:none;cursor:pointer;transition:color .2s;padding:0; }
          .nav-link:hover { color:#fff; }
          .feat-card { background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.09);border-radius:18px;padding:28px 24px;transition:all .25s;cursor:default; }
          .feat-card:hover { background:rgba(56,189,248,.08);border-color:rgba(56,189,248,.35); }
          .stat-card { background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.08);border-radius:24px;padding:48px 32px;text-align:center; }
          .footer-link { font-size:13px;color:rgba(255,255,255,.32);background:none;border:none;cursor:pointer;transition:color .2s; }
          .footer-link:hover { color:rgba(255,255,255,.75); }
          .nav-links { display:flex;gap:36px; }
          .nav-hamburger { display:none;background:none;border:none;color:#fff;cursor:pointer;padding:6px;align-items:center;justify-content:center; }
          @media (max-width:760px) {
            .nav-links { display:none; }
            .nav-links.open { display:flex;flex-direction:column;position:absolute;top:64px;left:0;right:0;background:#071828;padding:24px 28px;gap:20px;border-bottom:1px solid rgba(255,255,255,.07);z-index:60; }
            .nav-hamburger { display:flex; }
          }
          .feat-grid { display:grid;grid-template-columns:repeat(4,1fr);gap:14px; }
          .stats-grid { max-width:1160px;margin:0 auto;display:grid;grid-template-columns:repeat(3,1fr);gap:24px; }
          @media (max-width:900px) {
            .feat-grid { grid-template-columns:repeat(2,1fr); }
          }
          @media (max-width:560px) {
            .feat-grid { grid-template-columns:1fr; }
          }
          @media (max-width:640px) {
            .stats-grid { grid-template-columns:1fr; }
          }
          @media (max-width:720px) {
            .step-row { justify-content:flex-start!important; }
            .step-card { width:100%!important; }
            .step-dot { display:none; }
            .step-line { display:none; }
          }
        `}</style>

        {/* ── NAVBAR ── */}
        <nav style={{ position:'sticky',top:0,zIndex:50,backgroundColor:'rgba(7,24,40,.88)',backdropFilter:'blur(24px)',WebkitBackdropFilter:'blur(24px)',borderBottom:'1px solid rgba(255,255,255,.07)' }}>
          <div style={{ maxWidth:1160,margin:'0 auto',padding:'0 28px',height:64,display:'flex',alignItems:'center',justifyContent:'space-between' }}>
            <div style={{ display:'flex',alignItems:'center',gap:10 }}>
              <div style={{ width:32,height:32,background:'linear-gradient(135deg,#0ea5e9,#3b82f6)',borderRadius:9,display:'flex',alignItems:'center',justifyContent:'center' }}>
                <span style={{ color:'#fff',fontSize:15,fontWeight:900 }}>B</span>
              </div>
              <span style={{ fontWeight:800,fontSize:17,letterSpacing:'-0.02em',color:'#fff' }}>
                Bengisu<span style={{ color:'#38bdf8' }}>-AI</span>
              </span>
            </div>

            <div className={`nav-links${homeMobileMenuOpen ? ' open' : ''}`}>
              {[
                { label: 'Nasıl Çalışır', id: 'nasil-calisir' },
                { label: 'Özellikler', id: 'ozellikler' },
                { label: 'Terapistler', action: () => navigateTo('therapist_list') },
                { label: 'SSS', id: 'sss' },
              ].map(item => (
                <button
                  key={item.label}
                  className="nav-link"
                  onClick={() => { setHomeMobileMenuOpen(false); item.action ? item.action() : document.getElementById(item.id)?.scrollIntoView({ behavior: 'smooth' }); }}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div style={{ display:'flex',gap:12,alignItems:'center' }}>
              <button className="nav-hamburger" onClick={() => setHomeMobileMenuOpen(v => !v)} aria-label="Menü">
                {homeMobileMenuOpen ? <X style={{ width:20,height:20 }} /> : <Menu style={{ width:20,height:20 }} />}
              </button>
              <button onClick={() => navigateTo('register')} className="nav-link" style={{ fontSize:14 }}>
                Kayıt Ol
              </button>
              <button onClick={() => navigateTo('login')} style={{ fontSize:14,fontWeight:700,color:'#fff',background:'linear-gradient(135deg,#0ea5e9,#3b82f6)',border:'none',borderRadius:999,padding:'10px 24px',cursor:'pointer',letterSpacing:'-0.01em' }}>
                Giriş Yap
              </button>
            </div>
          </div>
        </nav>

        {/* ── HERO ── */}
        <section style={{ minHeight:'calc(100vh - 64px)',position:'relative',overflow:'hidden',display:'flex',alignItems:'center' }}>
          {/* Dot grid */}
          <div style={{ position:'absolute',inset:0,backgroundImage:'radial-gradient(circle,rgba(255,255,255,.035) 1px,transparent 1px)',backgroundSize:'30px 30px',pointerEvents:'none' }} />

          {/* Blob group */}
          <div style={{ position:'absolute',right:'-6%',top:'50%',transform:'translateY(-50%)',width:720,height:720,pointerEvents:'none' }}>
            <div className="ba" style={{ position:'absolute',inset:0,background:'radial-gradient(ellipse at 44% 42%,rgba(56,189,248,.85) 0%,rgba(14,165,233,.7) 28%,rgba(2,132,199,.45) 52%,transparent 72%)' }} />
            <div className="bb" style={{ position:'absolute',inset:'9%',background:'radial-gradient(ellipse at 56% 36%,rgba(103,232,249,.6) 0%,rgba(34,211,238,.48) 38%,rgba(6,182,212,.28) 62%,transparent 78%)' }} />
            <div style={{ position:'absolute',bottom:'12%',right:'6%',width:230,height:210,background:'radial-gradient(ellipse,rgba(96,165,250,.45) 0%,rgba(59,130,246,.3) 50%,transparent 78%)',borderRadius:'50%',filter:'blur(12px)' }} />
            <div style={{ position:'absolute',top:'6%',left:'18%',width:180,height:160,background:'radial-gradient(ellipse,rgba(186,230,253,.4) 0%,transparent 68%)',borderRadius:'50%',filter:'blur(18px)' }} />
          </div>

          {/* Content */}
          <div style={{ maxWidth:1160,margin:'0 auto',padding:'0 28px 100px',position:'relative',zIndex:2,width:'100%' }}>
            {/* Badge */}
            <div style={{ display:'inline-flex',alignItems:'center',gap:10,background:'rgba(56,189,248,.1)',border:'1px solid rgba(56,189,248,.22)',borderRadius:999,padding:'7px 18px',marginBottom:52 }}>
              <span className="pdot" style={{ display:'block',width:7,height:7,background:'#7dd3fc',borderRadius:'50%' }} />
              <span style={{ fontSize:13,color:'rgba(255,255,255,.82)',fontWeight:500 }}>Uzman psikologlarla online terapi platformu</span>
            </div>

            {/* Headline */}
            <h1 className="fd" style={{ fontSize:'clamp(62px,7.5vw,96px)',fontWeight:700,lineHeight:1.03,letterSpacing:'-0.025em',color:'#fff',marginBottom:28,maxWidth:600 }}>
              Hisset,<br />konuş,<br /><em style={{ fontStyle:'italic',color:'#38bdf8' }}>iyileş</em> —
            </h1>

            {/* Subtitle */}
            <p style={{ fontSize:17,lineHeight:1.78,color:'rgba(255,255,255,.48)',maxWidth:400,marginBottom:52 }}>
              Seni yargılamadan dinleyen, alanında uzman terapistlerle güvenli bir alanda buluş. Randevu al, video seansına bağlan.
            </p>

            {/* CTAs */}
            <div style={{ display:'flex',gap:14,alignItems:'center',flexWrap:'wrap' }}>
              <button onClick={() => navigateTo('login')} style={{ background:'linear-gradient(135deg,#0ea5e9,#3b82f6)',color:'#fff',fontWeight:700,fontSize:16,padding:'16px 38px',borderRadius:999,border:'none',cursor:'pointer',boxShadow:'0 4px 24px rgba(14,165,233,.35)' }}>
                Terapiste Başvur →
              </button>
              <button style={{ background:'rgba(255,255,255,.07)',color:'rgba(255,255,255,.85)',fontWeight:600,fontSize:16,padding:'16px 38px',borderRadius:999,border:'1px solid rgba(255,255,255,.14)',cursor:'pointer' }}>
                Nasıl çalışır?
              </button>
            </div>

            {/* Scroll hint */}
            <div style={{ marginTop:72,display:'flex',flexDirection:'column',gap:10,alignItems:'flex-start' }}>
              <span style={{ fontSize:10,letterSpacing:'4px',color:'rgba(255,255,255,.22)',fontWeight:600 }}>KAYDIR</span>
              <div style={{ width:1,height:36,background:'linear-gradient(to bottom,rgba(255,255,255,.22),transparent)' }} />
            </div>
          </div>
        </section>

        {/* ── NASIL ÇALIŞIR ── */}
        <section id="nasil-calisir" style={{ padding:'130px 28px',position:'relative' }}>
          <div style={{ maxWidth:1160,margin:'0 auto' }}>
            <div style={{ marginBottom:90 }}>
              <div style={{ display:'flex',alignItems:'center',gap:16,marginBottom:22 }}>
                <div style={{ width:36,height:1,background:'rgba(255,255,255,.28)' }} />
                <span style={{ fontSize:11,fontWeight:700,letterSpacing:'3.5px',color:'rgba(255,255,255,.38)',textTransform:'uppercase' }}>NASIL ÇALIŞIR</span>
              </div>
              <h2 className="fd" style={{ fontSize:'clamp(38px,4.5vw,60px)',fontWeight:700,lineHeight:1.1,color:'#fff',maxWidth:480 }}>
                Dört adımda<br /><em style={{ fontStyle:'italic',color:'#38bdf8' }}>terapi başlar.</em>
              </h2>
              <p style={{ fontSize:16,color:'rgba(255,255,255,.4)',marginTop:20,maxWidth:460,lineHeight:1.75 }}>
                Kayıttan ilk görüşmene kadar dakikalar sürer. Sonrası, seninle büyüyen bir yolculuk.
              </p>
            </div>

            {/* Steps */}
            <div style={{ position:'relative' }}>
              {/* Wavy center line */}
              <svg className="step-line" viewBox="0 0 10 1400" style={{ position:'absolute',left:'50%',top:0,transform:'translateX(-50%)',height:'100%',width:60,overflow:'visible',pointerEvents:'none' }} preserveAspectRatio="none">
                <path d="M5,0 C60,175 -50,350 5,525 C60,700 -50,875 5,1050 C60,1225 -50,1300 5,1400" stroke="rgba(255,255,255,.1)" strokeWidth=".4" fill="none" strokeLinecap="round"/>
              </svg>

              {[
                { side:'right', num:'01', title:'Kayıt ol', desc:'E-posta veya Google hesabınla saniyeler içinde üye ol. Kredi kartı gerekmez.' },
                { side:'left',  num:'02', title:'Profilini oluştur', desc:'İhtiyaçlarını anlatan kısa bir anketi doldur — sana en uygun terapisti bulmak için.' },
                { side:'right', num:'03', title:'Terapistini seç', desc:'Filtrelenmiş listeden uzmanlık, ücret ve müsaitlik durumuna göre en doğru terapisti seç.' },
                { side:'left',  num:'04', title:'Seansa katıl', desc:'Güvenli video platformunda terapistinle bağlan. Yapay zeka destekli transkript otomatik oluşturulur.' },
              ].map((s, i) => (
                <div key={i} className="step-row" style={{ display:'flex',justifyContent:s.side === 'right' ? 'flex-end' : 'flex-start',marginBottom: i < 3 ? 80 : 0,position:'relative' }}>
                  <div className="step-dot" style={{ width:12,height:12,background:'#38bdf8',borderRadius:'50%',position:'absolute',left:'50%',top:'50%',transform:'translate(-50%,-50%)',zIndex:2,boxShadow:'0 0 0 4px rgba(56,189,248,.2)' }} />
                  <div className="step-card" style={{ width:'44%',background:'rgba(255,255,255,.04)',border:'1px solid rgba(255,255,255,.07)',borderRadius:20,padding:'30px 32px',backdropFilter:'blur(8px)' }}>
                    <span style={{ fontSize:10,fontWeight:700,letterSpacing:'3px',color:'#38bdf8',display:'block',marginBottom:14,textTransform:'uppercase' }}>ADIM {s.num}</span>
                    <h3 className="fd" style={{ fontSize:26,fontWeight:600,color:'#fff',marginBottom:12,lineHeight:1.2 }}>{s.title}</h3>
                    <p style={{ fontSize:15,color:'rgba(255,255,255,.48)',lineHeight:1.7 }}>{s.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── ÖZELLİKLER ── */}
        <section id="ozellikler" style={{ padding:'120px 28px',backgroundColor:'rgba(14,165,233,.04)' }}>
          <div style={{ maxWidth:1160,margin:'0 auto' }}>
            <div style={{ marginBottom:60 }}>
              <div style={{ display:'flex',alignItems:'center',gap:16,marginBottom:22 }}>
                <div style={{ width:36,height:1,background:'rgba(255,255,255,.28)' }} />
                <span style={{ fontSize:11,fontWeight:700,letterSpacing:'3.5px',color:'rgba(255,255,255,.38)',textTransform:'uppercase' }}>ÖZELLİKLER</span>
              </div>
              <h2 className="fd" style={{ fontSize:'clamp(34px,4vw,54px)',fontWeight:700,lineHeight:1.12,color:'#fff',maxWidth:580 }}>
                Bir terapist platformundan beklediğin her şey.{' '}
                <em style={{ fontStyle:'italic',color:'#38bdf8' }}>Ve fazlası.</em>
              </h2>
            </div>

            <div className="feat-grid">
              {[
                { e:'🎥', t:'Güvenli Video Seans', d:'WebRTC tabanlı, şifreli, kesintisiz video görüşme platformu.' },
                { e:'🧠', t:'Canlı AI Transkript', d:'Konuşmalar anlık transkripsiyonla kaydedilir, terapist notları otomatik oluşturulur.' },
                { e:'🔒', t:'KVKK Uyumlu', d:'Tüm veriler Türkiye KVKK mevzuatına tam uyumlu altyapıda korunur.' },
                { e:'📅', t:'Kolay Randevu', d:'Terapistin takviminden dilediğin saati seçip anında randevu oluştur.' },
                { e:'📊', t:'DSM-5 Analizi', d:'Seans verilerinden psikolojik belirtiler otomatik olarak takip edilir.' },
                { e:'💬', t:'Güvenli Mesajlaşma', d:'Seans dışında terapistinle özel, şifreli mesajlaşma kanalı.' },
                { e:'💳', t:'Esnek Paketler', d:'Tek seans veya çoklu paket al, şeffaf fiyatlandırma ile öde.' },
                { e:'⭐', t:'Onaylı Terapistler', d:'Diploma doğrulamalı, denetimli, uzman klinik psikologlar.' },
              ].map((f, i) => (
                <div key={i} className="feat-card">
                  <div style={{ width:44,height:44,background:'rgba(14,165,233,.16)',borderRadius:13,display:'flex',alignItems:'center',justifyContent:'center',fontSize:22,marginBottom:20 }}>
                    {f.e}
                  </div>
                  <h3 style={{ fontSize:14,fontWeight:700,color:'#fff',marginBottom:10,lineHeight:1.35 }}>{f.t}</h3>
                  <p style={{ fontSize:13,color:'rgba(255,255,255,.42)',lineHeight:1.65 }}>{f.d}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── İSTATİSTİKLER ── */}
        <section style={{ padding:'100px 28px' }}>
          <div className="stats-grid">
            {[
              { v:'500+', l:'Aktif Danışan' },
              { v:'12K+', l:'Tamamlanan Seans' },
              { v:'%97',  l:'Memnuniyet Oranı' },
            ].map((s, i) => (
              <div key={i} className="stat-card">
                <div className="fd" style={{ fontSize:58,fontWeight:700,color:'#38bdf8',lineHeight:1,marginBottom:14 }}>{s.v}</div>
                <div style={{ fontSize:15,color:'rgba(255,255,255,.42)',fontWeight:500 }}>{s.l}</div>
              </div>
            ))}
          </div>
        </section>

        {/* ── SSS ── */}
        <section id="sss" style={{ padding:'120px 28px' }}>
          <div style={{ maxWidth:760,margin:'0 auto' }}>
            <div style={{ marginBottom:60 }}>
              <div style={{ display:'flex',alignItems:'center',gap:16,marginBottom:22 }}>
                <div style={{ width:36,height:1,background:'rgba(255,255,255,.28)' }} />
                <span style={{ fontSize:11,fontWeight:700,letterSpacing:'3.5px',color:'rgba(255,255,255,.38)',textTransform:'uppercase' }}>SSS</span>
              </div>
              <h2 className="fd" style={{ fontSize:'clamp(32px,4vw,48px)',fontWeight:700,lineHeight:1.15,color:'#fff' }}>
                Sıkça sorulan<br /><em style={{ fontStyle:'italic',color:'#38bdf8' }}>sorular.</em>
              </h2>
            </div>
            <div style={{ display:'flex',flexDirection:'column',gap:14 }}>
              {[
                { q: 'Seans ne kadar sürer?', a: 'Standart bir seans 50 dakikadır. Terapistiniz ile farklı süre üzerinde de anlaşabilirsiniz.' },
                { q: 'Randevumu nasıl iptal edebilirim?', a: 'Seans Takvimi bölümünden randevunuzu en az 24 saat önce iptal edebilirsiniz.' },
                { q: 'Ödeme güvenli mi?', a: 'Tüm ödemeler şifreli bağlantı üzerinden gerçekleştirilir. Kart bilgileriniz sistemimizde saklanmaz.' },
                { q: 'Terapistimi değiştirebilir miyim?', a: 'Evet, istediğiniz zaman farklı bir terapist ile çalışmaya başlayabilirsiniz.' },
                { q: 'Seans kaydediliyor mu?', a: 'Ses ve görüntü kayıtları saklanmaz. Yalnızca yazılı transkriptler güvenli şekilde arşivlenir.' },
              ].map((item, i) => (
                <div key={i} style={{ background:'rgba(255,255,255,.04)',border:'1px solid rgba(255,255,255,.07)',borderRadius:16,padding:'22px 26px' }}>
                  <h4 style={{ fontSize:16,fontWeight:700,color:'#fff',marginBottom:8 }}>{item.q}</h4>
                  <p style={{ fontSize:14,color:'rgba(255,255,255,.48)',lineHeight:1.7 }}>{item.a}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── SON CTA ── */}
        <section style={{ padding:'120px 28px',textAlign:'center',position:'relative',overflow:'hidden' }}>
          <div style={{ position:'absolute',top:'50%',left:'50%',transform:'translate(-50%,-50%)',width:700,height:360,background:'radial-gradient(ellipse,rgba(14,165,233,.12) 0%,transparent 68%)',borderRadius:'50%',pointerEvents:'none' }} />
          <div style={{ position:'relative',zIndex:2 }}>
            <h2 className="fd" style={{ fontSize:'clamp(38px,5vw,64px)',fontWeight:700,color:'#fff',lineHeight:1.1,marginBottom:20 }}>
              Değişim yolculuğuna<br /><em style={{ fontStyle:'italic',color:'#38bdf8' }}>bugün başla.</em>
            </h2>
            <p style={{ fontSize:17,color:'rgba(255,255,255,.42)',marginBottom:44,lineHeight:1.65 }}>İlk seans ücretsiz. Kredi kartı gerekmez.</p>
            <button onClick={() => navigateTo('login')} style={{ background:'linear-gradient(135deg,#0ea5e9,#3b82f6)',color:'#fff',fontWeight:700,fontSize:17,padding:'18px 52px',borderRadius:999,border:'none',cursor:'pointer',boxShadow:'0 4px 24px rgba(14,165,233,.35)' }}>
              Ücretsiz Kayıt Ol →
            </button>
          </div>
        </section>

        {/* ── FOOTER ── */}
        <footer style={{ borderTop:'1px solid rgba(255,255,255,.06)',padding:'40px 28px' }}>
          <div style={{ maxWidth:1160,margin:'0 auto',display:'flex',alignItems:'center',justifyContent:'space-between',flexWrap:'wrap',gap:16 }}>
            <div style={{ display:'flex',alignItems:'center',gap:10 }}>
              <div style={{ width:28,height:28,background:'linear-gradient(135deg,#0ea5e9,#3b82f6)',borderRadius:8,display:'flex',alignItems:'center',justifyContent:'center' }}>
                <span style={{ color:'#fff',fontSize:13,fontWeight:900 }}>B</span>
              </div>
              <span style={{ fontWeight:700,fontSize:15,color:'rgba(255,255,255,.65)' }}>Bengisu<span style={{ color:'#38bdf8' }}>-AI</span></span>
            </div>
            <p style={{ fontSize:12,color:'rgba(255,255,255,.22)' }}>© 2026 Bengisu-AI. Tüm hakları saklıdır. KVKK Uyumlu.</p>
            <div style={{ display:'flex',gap:24 }}>
              <button onClick={() => navigateTo('kvkk')} className="footer-link">KVKK Aydınlatma</button>
              <button onClick={() => navigateTo('terms')} className="footer-link">Kullanım Şartları</button>
              <button onClick={() => navigateTo('contact')} className="footer-link">İletişim</button>
              <button onClick={() => navigateTo('login')} className="footer-link" style={{ color:'rgba(255,255,255,.55)' }}>Giriş Yap</button>
            </div>
          </div>
        </footer>
      </div>
    );
  }

  // --- İLETİŞİM ---
  if (currentPage === 'contact') {
    return (
      <div style={{ backgroundColor:'#0d0b18',color:'#fff',minHeight:'100vh',fontFamily:'system-ui,-apple-system,sans-serif' }}>
        <nav style={{ position:'sticky',top:0,zIndex:50,backgroundColor:'rgba(13,11,24,.9)',backdropFilter:'blur(20px)',borderBottom:'1px solid rgba(255,255,255,.06)',padding:'0 28px' }}>
          <div style={{ maxWidth:860,margin:'0 auto',height:60,display:'flex',alignItems:'center',justifyContent:'space-between' }}>
            <button onClick={() => navigateTo('home')} style={{ display:'flex',alignItems:'center',gap:10,background:'none',border:'none',cursor:'pointer' }}>
              <div style={{ width:28,height:28,background:'linear-gradient(135deg,#a855f7,#ec4899)',borderRadius:8,display:'flex',alignItems:'center',justifyContent:'center' }}>
                <span style={{ color:'#fff',fontSize:13,fontWeight:900 }}>B</span>
              </div>
              <span style={{ fontWeight:800,fontSize:16,color:'#fff' }}>Bengisu<span style={{ color:'#c084fc' }}>-AI</span></span>
            </button>
            <button onClick={() => navigateTo('home')} style={{ fontSize:13,color:'rgba(255,255,255,.45)',background:'none',border:'none',cursor:'pointer',display:'flex',alignItems:'center',gap:6 }}>
              ← Anasayfaya Dön
            </button>
          </div>
        </nav>

        <div style={{ maxWidth:640,margin:'0 auto',padding:'64px 28px 100px' }}>
          <div style={{ marginBottom:40 }}>
            <div style={{ display:'inline-flex',alignItems:'center',gap:8,background:'rgba(139,92,246,.15)',border:'1px solid rgba(139,92,246,.3)',borderRadius:999,padding:'5px 14px',marginBottom:24 }}>
              <span style={{ fontSize:12,color:'#c084fc',fontWeight:600,letterSpacing:'0.02em' }}>İLETİŞİM</span>
            </div>
            <h1 style={{ fontSize:'clamp(28px,4vw,42px)',fontWeight:800,color:'#fff',lineHeight:1.2,marginBottom:16,letterSpacing:'-0.02em' }}>
              Bize Yazın
            </h1>
            <p style={{ fontSize:15,color:'rgba(255,255,255,.45)',lineHeight:1.7 }}>
              Sorularınız, önerileriniz ya da destek talepleriniz için aşağıdaki formu doldurun, en kısa sürede size dönüş yapalım.
            </p>
          </div>

          {contactSuccess ? (
            <div style={{ background:'rgba(34,197,94,.1)',border:'1px solid rgba(34,197,94,.3)',borderRadius:16,padding:'24px 28px' }}>
              <p style={{ fontSize:15,color:'#4ade80',fontWeight:700,marginBottom:6 }}>Mesajınız alındı!</p>
              <p style={{ fontSize:14,color:'rgba(255,255,255,.55)',lineHeight:1.7 }}>En kısa sürede size dönüş yapacağız.</p>
            </div>
          ) : (
            <form onSubmit={sendContactMessage} style={{ display:'flex',flexDirection:'column',gap:18 }}>
              {contactError && (
                <div style={{ background:'rgba(244,63,94,.1)',border:'1px solid rgba(244,63,94,.3)',borderRadius:12,padding:'12px 16px',fontSize:13,color:'#fb7185' }}>
                  {contactError}
                </div>
              )}
              <div>
                <label style={{ fontSize:12,fontWeight:700,color:'rgba(255,255,255,.45)',textTransform:'uppercase',letterSpacing:'0.04em',display:'block',marginBottom:8 }}>Ad Soyad</label>
                <input
                  type="text"
                  value={contactName}
                  onChange={e => setContactName(e.target.value)}
                  required
                  style={{ width:'100%',padding:'12px 16px',fontSize:14,borderRadius:12,border:'1px solid rgba(255,255,255,.12)',background:'rgba(255,255,255,.04)',color:'#fff' }}
                />
              </div>
              <div>
                <label style={{ fontSize:12,fontWeight:700,color:'rgba(255,255,255,.45)',textTransform:'uppercase',letterSpacing:'0.04em',display:'block',marginBottom:8 }}>E-posta</label>
                <input
                  type="email"
                  value={contactEmail}
                  onChange={e => setContactEmail(e.target.value)}
                  required
                  style={{ width:'100%',padding:'12px 16px',fontSize:14,borderRadius:12,border:'1px solid rgba(255,255,255,.12)',background:'rgba(255,255,255,.04)',color:'#fff' }}
                />
              </div>
              <div>
                <label style={{ fontSize:12,fontWeight:700,color:'rgba(255,255,255,.45)',textTransform:'uppercase',letterSpacing:'0.04em',display:'block',marginBottom:8 }}>Mesaj</label>
                <textarea
                  rows="6"
                  value={contactMessage}
                  onChange={e => setContactMessage(e.target.value)}
                  required
                  style={{ width:'100%',padding:'12px 16px',fontSize:14,borderRadius:12,border:'1px solid rgba(255,255,255,.12)',background:'rgba(255,255,255,.04)',color:'#fff',resize:'vertical',fontFamily:'inherit' }}
                />
              </div>
              <button
                type="submit"
                disabled={contactSending}
                style={{ background:'linear-gradient(135deg,#a855f7,#ec4899)',color:'#fff',fontWeight:700,fontSize:15,padding:'14px 28px',borderRadius:999,border:'none',cursor:'pointer',opacity:contactSending?0.6:1 }}
              >
                {contactSending ? 'Gönderiliyor...' : 'Mesajı Gönder'}
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  // --- KVKK AYDINLATMA METNİ ---
  if (currentPage === 'kvkk') {
    const sections = [
      {
        title: '1. Veri Sorumlusunun Kimliği',
        content: `6698 sayılı Kişisel Verilerin Korunması Kanunu ("KVKK") kapsamında veri sorumlusu sıfatıyla Bengisu-AI Psikoloji Teknolojileri ("Şirket" veya "Bengisu-AI") tarafından kişisel verileriniz aşağıda açıklanan amaçlar çerçevesinde işlenmektedir.`
      },
      {
        title: '2. İşlenen Kişisel Veriler ve İşleme Amaçları',
        subsections: [
          {
            subtitle: '2.1 Kimlik ve İletişim Verileri',
            text: 'Ad, soyad, e-posta adresi ve telefon numarası; üyelik oluşturulması, kimlik doğrulama, randevu bildirimi gönderilmesi ve platformun teknik işletimi amacıyla işlenmektedir.'
          },
          {
            subtitle: '2.2 Özel Nitelikli Kişisel Veriler (Sağlık / Psikolojik Veriler)',
            text: 'Onboarding anket yanıtları, seans içi konuşma transkriptleri ve terapist notları; KVKK Madde 6 kapsamında özel nitelikli kişisel veri sayılmaktadır. Bu veriler yalnızca açık rızanıza dayanılarak, psikolojik danışmanlık hizmetinin sunulması amacıyla işlenmektedir. Terapistiniz dışında hiçbir üçüncü kişiyle paylaşılmaz.'
          },
          {
            subtitle: '2.3 Finansal Veriler',
            text: 'Ödeme işlemlerine ilişkin veriler (kart numarası hariç) Stripe ödeme altyapısı aracılığıyla işlenmektedir. Tam kart bilgileri Bengisu-AI sistemlerinde saklanmaz; PCI-DSS uyumlu Stripe ortamında işlenir.'
          },
          {
            subtitle: '2.4 Teknik ve Kullanım Verileri',
            text: 'IP adresi, cihaz bilgisi, tarayıcı türü ve platform kullanım logları; güvenlik, hata tespiti ve hizmet kalitesinin iyileştirilmesi amacıyla işlenmektedir.'
          },
          {
            subtitle: '2.5 Video ve Ses Verileri',
            text: 'Video seans görüntüsü ve ses akışı yalnızca seans sırasında uçtan uca şifreli WebRTC bağlantısıyla iletilmektedir. Seans kaydı yapılmaz; transkript oluşturulması için açık rızanız alınmaktadır.'
          }
        ]
      },
      {
        title: '3. Kişisel Verilerin Aktarılması',
        content: `Kişisel verileriniz; yalnızca hizmetin sunulması için zorunlu olan üçüncü taraflarla (Supabase – bulut veritabanı ve kimlik doğrulama altyapısı; Stripe – ödeme işlemleri) ve yasal zorunluluk bulunduğu hallerde yetkili kamu kurum ve kuruluşlarıyla paylaşılmaktadır. Bu aktarımlar KVKK'nın 8. ve 9. maddelerine uygun şekilde gerçekleştirilmektedir. Verileriniz herhangi bir reklam, pazarlama veya profilleme amacıyla üçüncü taraflara satılmaz veya kiralanmaz.`
      },
      {
        title: '4. Kişisel Veri Toplamanın Yöntemi ve Hukuki Sebepleri',
        content: `Verileriniz; web platformu üzerinden elektronik ortamda toplanmaktadır. İşlemenin hukuki sebepleri şunlardır:\n\n• Sözleşmenin kurulması veya ifası (KVKK m.5/2-c): Randevu ve seans hizmetlerinin sunulması\n• Meşru menfaat (KVKK m.5/2-f): Platform güvenliği ve hizmet kalitesinin iyileştirilmesi\n• Açık rıza (KVKK m.5/1 ve m.6/2): Özel nitelikli sağlık/psikolojik veriler ve transkript oluşturulması\n• Yasal yükümlülük (KVKK m.5/2-ç): Vergi, muhasebe ve yasal raporlama gereksinimleri`
      },
      {
        title: '5. Kişisel Verilerin Saklanma Süresi',
        content: `Kişisel verileriniz, işlenme amacının gerektirdiği süre boyunca ve ilgili yasal saklama yükümlülükleri kapsamında tutulmaktadır. Üyeliğinizi silmeniz halinde kişisel verileriniz, yasal zorunluluk bulunmadığı sürece 30 gün içinde kalıcı olarak silinir veya anonim hâle getirilir. Sağlık verileri ise Sağlık Bakanlığı mevzuatı gereğince belirlenen süreler boyunca saklanabilir.`
      },
      {
        title: '6. Veri Güvenliği',
        content: `Bengisu-AI, kişisel verilerinizin güvenliği için aşağıdaki teknik ve idari tedbirleri uygulamaktadır:\n\n• Tüm veri aktarımlarında TLS 1.3 şifrelemesi\n• Veritabanı erişiminde Row Level Security (RLS) politikaları\n• Video seanslarında uçtan uca WebRTC şifreleme\n• Ödeme verilerinde PCI-DSS uyumlu Stripe altyapısı\n• Erişim yetkilendirmesi ve düzenli güvenlik denetimleri`
      },
      {
        title: '7. İlgili Kişi Hakları (KVKK Madde 11)',
        content: `KVKK'nın 11. maddesi kapsamında aşağıdaki haklara sahipsiniz:\n\n• Kişisel verilerinizin işlenip işlenmediğini öğrenme\n• İşlenmişse buna ilişkin bilgi talep etme\n• İşlenme amacını ve bunların amacına uygun kullanılıp kullanılmadığını öğrenme\n• Yurt içinde veya yurt dışında aktarıldığı üçüncü kişileri bilme\n• Eksik veya yanlış işlenmiş verilerin düzeltilmesini isteme\n• KVKK'nın 7. maddesinde öngörülen şartlar çerçevesinde silinmesini veya yok edilmesini isteme\n• Yapılan işlemlerin aktarıldığı üçüncü kişilere bildirilmesini isteme\n• Yalnızca otomatik sistemler aracılığıyla analiz edilmesi suretiyle aleyhinize bir sonucun ortaya çıkmasına itiraz etme\n• Kanuna aykırı işlenmesi sebebiyle zarara uğramanız halinde zararın giderilmesini talep etme`
      },
      {
        title: '8. Haklarınızı Nasıl Kullanırsınız?',
        content: `Haklarınıza ilişkin taleplerinizi platformumuzun "Ayarlar" bölümünden veya aşağıdaki e-posta adresine yazılı olarak iletebilirsiniz:\n\nveri@bengisu-ai.com\n\nTalepleriniz, kimliğinizin doğrulanmasının ardından KVKK'nın 13. maddesi gereğince en geç 30 gün içinde sonuçlandırılacaktır. Başvurunun reddedilmesi, yetersiz yanıt verilmesi veya süresinde yanıt verilmemesi halinde Kişisel Verileri Koruma Kurulu'na şikâyette bulunma hakkınız saklıdır.`
      },
      {
        title: '9. Çerezler (Cookies)',
        content: `Platform, oturum yönetimi ve kimlik doğrulama için zorunlu çerezler kullanmaktadır. Analitik veya pazarlama çerezleri kullanılmamaktadır. Çerez tercihlerinizi tarayıcı ayarlarınızdan yönetebilirsiniz; ancak zorunlu çerezlerin devre dışı bırakılması platformun düzgün çalışmasını olumsuz etkileyebilir.`
      },
      {
        title: '10. Aydınlatma Metninde Yapılacak Değişiklikler',
        content: `Bu aydınlatma metni, mevzuat değişiklikleri veya platform güncellemeleri doğrultusunda güncellenebilir. Önemli değişiklikler e-posta bildirimi veya platform içi duyuru yoluyla size iletilecektir. Güncellenmiş metnin yürürlük tarihi en üstte belirtilecektir.\n\nSon güncelleme: Temmuz 2026`
      }
    ];

    return (
      <div style={{ backgroundColor:'#0d0b18',color:'#fff',minHeight:'100vh',fontFamily:'system-ui,-apple-system,sans-serif' }}>
        {/* Navbar */}
        <nav style={{ position:'sticky',top:0,zIndex:50,backgroundColor:'rgba(13,11,24,.9)',backdropFilter:'blur(20px)',borderBottom:'1px solid rgba(255,255,255,.06)',padding:'0 28px' }}>
          <div style={{ maxWidth:860,margin:'0 auto',height:60,display:'flex',alignItems:'center',justifyContent:'space-between' }}>
            <button onClick={() => navigateTo('home')} style={{ display:'flex',alignItems:'center',gap:10,background:'none',border:'none',cursor:'pointer' }}>
              <div style={{ width:28,height:28,background:'linear-gradient(135deg,#a855f7,#ec4899)',borderRadius:8,display:'flex',alignItems:'center',justifyContent:'center' }}>
                <span style={{ color:'#fff',fontSize:13,fontWeight:900 }}>B</span>
              </div>
              <span style={{ fontWeight:800,fontSize:16,color:'#fff' }}>Bengisu<span style={{ color:'#c084fc' }}>-AI</span></span>
            </button>
            <button onClick={() => navigateTo('home')} style={{ fontSize:13,color:'rgba(255,255,255,.45)',background:'none',border:'none',cursor:'pointer',display:'flex',alignItems:'center',gap:6 }}>
              ← Anasayfaya Dön
            </button>
          </div>
        </nav>

        {/* Content */}
        <div style={{ maxWidth:860,margin:'0 auto',padding:'64px 28px 100px' }}>
          {/* Header */}
          <div style={{ marginBottom:52,paddingBottom:40,borderBottom:'1px solid rgba(255,255,255,.08)' }}>
            <div style={{ display:'inline-flex',alignItems:'center',gap:8,background:'rgba(139,92,246,.15)',border:'1px solid rgba(139,92,246,.3)',borderRadius:999,padding:'5px 14px',marginBottom:24 }}>
              <span style={{ fontSize:12,color:'#c084fc',fontWeight:600,letterSpacing:'0.02em' }}>YASAL BELGE</span>
            </div>
            <h1 style={{ fontSize:'clamp(28px,4vw,42px)',fontWeight:800,color:'#fff',lineHeight:1.2,marginBottom:16,letterSpacing:'-0.02em' }}>
              KVKK Aydınlatma Metni
            </h1>
            <p style={{ fontSize:15,color:'rgba(255,255,255,.45)',lineHeight:1.7 }}>
              6698 sayılı Kişisel Verilerin Korunması Kanunu'nun 10. maddesi kapsamında hazırlanmıştır.
            </p>
            <p style={{ fontSize:13,color:'rgba(255,255,255,.28)',marginTop:12 }}>Son güncelleme: Temmuz 2026</p>
          </div>

          {/* Sections */}
          <div style={{ display:'flex',flexDirection:'column',gap:40 }}>
            {sections.map((sec, i) => (
              <div key={i} style={{ borderBottom:'1px solid rgba(255,255,255,.055)',paddingBottom:40 }}>
                <h2 style={{ fontSize:18,fontWeight:700,color:'#fff',marginBottom:16,letterSpacing:'-0.01em' }}>{sec.title}</h2>
                {sec.content && (
                  <p style={{ fontSize:14.5,color:'rgba(255,255,255,.52)',lineHeight:1.85,whiteSpace:'pre-line' }}>{sec.content}</p>
                )}
                {sec.subsections && (
                  <div style={{ display:'flex',flexDirection:'column',gap:20 }}>
                    {sec.subsections.map((sub, j) => (
                      <div key={j} style={{ background:'rgba(255,255,255,.03)',border:'1px solid rgba(255,255,255,.06)',borderRadius:14,padding:'20px 24px' }}>
                        <h3 style={{ fontSize:14,fontWeight:700,color:'#c084fc',marginBottom:10 }}>{sub.subtitle}</h3>
                        <p style={{ fontSize:14,color:'rgba(255,255,255,.5)',lineHeight:1.8 }}>{sub.text}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Footer note */}
          <div style={{ marginTop:52,background:'rgba(139,92,246,.08)',border:'1px solid rgba(139,92,246,.2)',borderRadius:16,padding:'24px 28px' }}>
            <p style={{ fontSize:14,color:'rgba(255,255,255,.55)',lineHeight:1.75 }}>
              <strong style={{ color:'#c084fc' }}>İletişim:</strong> Bu aydınlatma metniyle ilgili sorularınız için{' '}
              <span style={{ color:'#c084fc' }}>veri@bengisu-ai.com</span> adresine yazabilir veya platform içi destek sistemini kullanabilirsiniz.
            </p>
          </div>
        </div>
      </div>
    );
  }

  // --- KULLANIM ŞARTLARI ---
  if (currentPage === 'terms') {
    const sections = [
      {
        title: '1. Taraflar ve Kabul',
        content: `Bu Kullanım Şartları ("Şartlar"), Bengisu-AI Psikoloji Teknolojileri ("Şirket", "Bengisu-AI") tarafından işletilen bengisuai.com platformunu ("Platform") kullanan tüm danışanlar ve terapistler ("Kullanıcı") için geçerlidir. Platforma kayıt olarak veya platformu kullanarak bu Şartları okuduğunuzu, anladığınızı ve kabul ettiğinizi beyan edersiniz. Bu Şartları kabul etmiyorsanız Platformu kullanmamalısınız.`
      },
      {
        title: '2. Hizmetin Tanımı ve Kapsamı',
        content: `Bengisu-AI; danışanları lisanslı, bağımsız çalışan klinik psikolog ve psikologlarla ("Terapist") buluşturan, randevu planlama, ödeme tahsilatı ve güvenli video görüşme altyapısı sağlayan bir aracı teknoloji platformudur. Platform; tıbbi teşhis koyan, ilaç reçete eden veya psikiyatrik tedavi sunan bir sağlık kuruluşu değildir. Sunulan hizmetler, Terapistlerin kendi mesleki değerlendirmeleri doğrultusunda verdiği psikolojik danışmanlık hizmetlerinden ibarettir.`
      },
      {
        title: '3. Acil Durum Uyarısı',
        highlight: true,
        content: `Bu Platform, acil psikiyatrik veya psikolojik kriz durumları için tasarlanmamıştır ve bu amaçla kullanılamaz. Kendinize veya başka birine zarar verme riski taşıdığınızı düşünüyorsanız, intihar düşünceleri yaşıyorsanız veya bir kriz anındaysanız:\n\n• Acil Servis: 112\n• Psikolojik Destek Hattı (Aile ve Sosyal Hizmetler Bakanlığı): 183\n• En yakın hastanenin acil servisine başvurun\n\nTerapistiniz ve Platform, seans saatleri dışında veya seans sırasında ortaya çıkabilecek acil durumlara anlık müdahale edemez. Video seans sırasında bağlantı kopması, terapistin ulaşılamaz olması gibi durumlarda yukarıdaki acil hatları aramanız gerektiğini kabul edersiniz.`
      },
      {
        title: '4. Kullanıcı Sorumlulukları',
        content: `Platformu kullanırken:\n\n• Kayıt sırasında verdiğiniz bilgilerin doğru, güncel ve eksiksiz olduğunu taahhüt edersiniz\n• Hesap bilgilerinizin (e-posta, şifre) gizliliğinden ve hesabınız üzerinden yapılan tüm işlemlerden siz sorumlusunuz\n• Platformu yasa dışı amaçlarla, başka bir kullanıcıyı taciz etmek, tehdit etmek veya yanıltmak amacıyla kullanamazsınız\n• Terapistlerin ve diğer danışanların kişisel bilgilerini, seans içeriklerini izinsiz kaydedemez, paylaşamaz veya yayınlayamazsınız\n• 18 yaşından küçükseniz Platformu ancak yasal veli/vasi onayı ve gözetimiyle kullanabilirsiniz`
      },
      {
        title: '5. Terapistlerin Rolü ve Platformun Sorumluluk Sınırı',
        content: `Platformda listelenen Terapistler, kendi nam ve hesaplarına çalışan, ilgili mesleki mevzuata (Psikologlar Kanunu ve ilgili düzenlemeler) tabi bağımsız uzmanlardır. Bengisu-AI, Terapistlerin sunduğu diploma/lisans belgelerini kayıt sırasında inceler ve onaylar; ancak verilen danışmanlığın içeriği, kalitesi veya sonucu konusunda Terapistin mesleki kararlarına müdahale etmez ve bu kararlardan doğacak sonuçlardan sorumlu tutulamaz. Terapist seçimi ve bir terapi sürecine devam etme kararı tamamen danışana aittir.`
      },
      {
        title: '6. Randevu, İptal ve Ücretlendirme',
        content: `Randevular, Terapistin Platformda tanımladığı uygunluk saatlerine göre alınır. Ödemeler, seans veya paket satın alma anında güvenli ödeme altyapısı (Stripe) üzerinden tahsil edilir.\n\n• İptal: Bir randevu, seans saatinden en az 24 saat öncesine kadar ücretsiz iptal edilebilir. Bu süreden sonra yapılan iptallerde ücret iadesi yapılmayabilir.\n• Paketler: Birden fazla seans içeren paketler, satın alma anında belirtilen indirim oranıyla tek seferde tahsil edilir; kullanılmayan seanslar için iade talepleri Platform tarafından değerlendirilir, otomatik iade garantisi verilmez.\n• Teknik aksaklık: Ödeme sonrası bir randevu çakışması veya teknik hata nedeniyle seansın gerçekleşememesi durumunda, iade talebi İletişim formu üzerinden iletilerek Platform tarafından manuel olarak değerlendirilir.`
      },
      {
        title: '7. Fikri Mülkiyet',
        content: `Platformun tasarımı, yazılımı, logosu, markası ve tüm içeriği Bengisu-AI'ye aittir ve telif hakkı mevzuatıyla korunmaktadır. Kullanıcılar, Platform içeriğini önceden yazılı izin almadan çoğaltamaz, dağıtamaz veya ticari amaçla kullanamaz.`
      },
      {
        title: '8. Gizlilik ve Kişisel Verilerin Korunması',
        content: `Kişisel verilerinizin nasıl toplandığı, işlendiği ve korunduğu hakkında detaylı bilgi için KVKK Aydınlatma Metnimizi inceleyebilirsiniz. Bu Şartları kabul ederek, KVKK Aydınlatma Metni'nde açıklanan veri işleme faaliyetlerini de kabul etmiş olursunuz.`
      },
      {
        title: '9. Hizmetin Değiştirilmesi ve Hesap Sonlandırma',
        content: `Bengisu-AI, Platform hizmetlerini önceden bildirimde bulunarak değiştirme, güncelleme veya sonlandırma hakkını saklı tutar. Bu Şartların ihlali, dolandırıcılık şüphesi veya başka kullanıcılara zarar verecek davranışlar tespit edildiğinde, Bengisu-AI ilgili kullanıcının hesabını askıya alma veya kalıcı olarak kapatma hakkına sahiptir.`
      },
      {
        title: '10. Sorumluluğun Sınırlandırılması',
        content: `Bengisu-AI; Platformun kullanımından kaynaklanan dolaylı zararlardan, üçüncü taraf hizmet sağlayıcıların (ödeme altyapısı, video görüşme altyapısı, e-posta servisi gibi) kesinti veya hatalarından, ya da Terapistlerin sunduğu danışmanlığın içerik veya sonucundan sorumlu tutulamaz. Platform, "olduğu gibi" ve "mevcut olduğu ölçüde" sunulmaktadır; kesintisiz veya hatasız çalışacağına dair bir garanti verilmemektedir.`
      },
      {
        title: '11. Uyuşmazlıkların Çözümü',
        content: `Bu Şartlardan doğan uyuşmazlıklarda Türkiye Cumhuriyeti kanunları uygulanır. Uyuşmazlıkların çözümünde Şirket merkezinin bulunduğu yer mahkemeleri ve icra daireleri yetkilidir.`
      },
      {
        title: '12. Değişiklikler ve İletişim',
        content: `Bu Şartlar, yasal veya operasyonel gereklilikler doğrultusunda güncellenebilir; güncel sürüm her zaman bu sayfada yayınlanır. Sorularınız için İletişim sayfamızdaki formu kullanabilir veya destek@bengisu-ai.com adresine yazabilirsiniz.\n\nSon güncelleme: Ağustos 2026`
      }
    ];

    return (
      <div style={{ backgroundColor:'#0d0b18',color:'#fff',minHeight:'100vh',fontFamily:'system-ui,-apple-system,sans-serif' }}>
        <nav style={{ position:'sticky',top:0,zIndex:50,backgroundColor:'rgba(13,11,24,.9)',backdropFilter:'blur(20px)',borderBottom:'1px solid rgba(255,255,255,.06)',padding:'0 28px' }}>
          <div style={{ maxWidth:860,margin:'0 auto',height:60,display:'flex',alignItems:'center',justifyContent:'space-between' }}>
            <button onClick={() => navigateTo('home')} style={{ display:'flex',alignItems:'center',gap:10,background:'none',border:'none',cursor:'pointer' }}>
              <div style={{ width:28,height:28,background:'linear-gradient(135deg,#a855f7,#ec4899)',borderRadius:8,display:'flex',alignItems:'center',justifyContent:'center' }}>
                <span style={{ color:'#fff',fontSize:13,fontWeight:900 }}>B</span>
              </div>
              <span style={{ fontWeight:800,fontSize:16,color:'#fff' }}>Bengisu<span style={{ color:'#c084fc' }}>-AI</span></span>
            </button>
            <button onClick={() => navigateTo('home')} style={{ fontSize:13,color:'rgba(255,255,255,.45)',background:'none',border:'none',cursor:'pointer',display:'flex',alignItems:'center',gap:6 }}>
              ← Anasayfaya Dön
            </button>
          </div>
        </nav>

        <div style={{ maxWidth:860,margin:'0 auto',padding:'64px 28px 100px' }}>
          <div style={{ marginBottom:52,paddingBottom:40,borderBottom:'1px solid rgba(255,255,255,.08)' }}>
            <div style={{ display:'inline-flex',alignItems:'center',gap:8,background:'rgba(139,92,246,.15)',border:'1px solid rgba(139,92,246,.3)',borderRadius:999,padding:'5px 14px',marginBottom:24 }}>
              <span style={{ fontSize:12,color:'#c084fc',fontWeight:600,letterSpacing:'0.02em' }}>YASAL BELGE</span>
            </div>
            <h1 style={{ fontSize:'clamp(28px,4vw,42px)',fontWeight:800,color:'#fff',lineHeight:1.2,marginBottom:16,letterSpacing:'-0.02em' }}>
              Kullanım Şartları
            </h1>
            <p style={{ fontSize:15,color:'rgba(255,255,255,.45)',lineHeight:1.7 }}>
              Platformu kullanmadan önce lütfen dikkatlice okuyun.
            </p>
            <p style={{ fontSize:13,color:'rgba(255,255,255,.28)',marginTop:12 }}>Son güncelleme: Ağustos 2026</p>
          </div>

          <div style={{ display:'flex',flexDirection:'column',gap:40 }}>
            {sections.map((sec, i) => (
              <div key={i} style={sec.highlight ? { background:'rgba(244,63,94,.08)',border:'1px solid rgba(244,63,94,.3)',borderRadius:16,padding:'24px 28px' } : { borderBottom:'1px solid rgba(255,255,255,.055)',paddingBottom:40 }}>
                <h2 style={{ fontSize:18,fontWeight:700,color: sec.highlight ? '#fb7185' : '#fff',marginBottom:16,letterSpacing:'-0.01em' }}>{sec.title}</h2>
                {sec.content && (
                  <p style={{ fontSize:14.5,color: sec.highlight ? 'rgba(255,255,255,.7)' : 'rgba(255,255,255,.52)',lineHeight:1.85,whiteSpace:'pre-line' }}>{sec.content}</p>
                )}
              </div>
            ))}
          </div>

          <div style={{ marginTop:52,background:'rgba(139,92,246,.08)',border:'1px solid rgba(139,92,246,.2)',borderRadius:16,padding:'24px 28px' }}>
            <p style={{ fontSize:14,color:'rgba(255,255,255,.55)',lineHeight:1.75 }}>
              <strong style={{ color:'#c084fc' }}>İletişim:</strong> Bu şartlarla ilgili sorularınız için{' '}
              <button onClick={() => navigateTo('contact')} style={{ color:'#c084fc',background:'none',border:'none',cursor:'pointer',textDecoration:'underline',padding:0,fontSize:14 }}>İletişim formunu</button>{' '}kullanabilirsiniz.
            </p>
          </div>
        </div>
      </div>
    );
  }

  // --- KLİNİK GİRİŞ EKRANI ---
  if (currentPage === 'login') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-950 via-slate-900 to-violet-950 flex items-center justify-center p-4 font-sans">
        <div className="w-full max-w-md">
          <button
            onClick={() => navigateTo('home')}
            className="mb-6 flex items-center gap-2 text-slate-400 hover:text-white transition-colors text-sm font-medium"
          >
            <ChevronLeft className="w-4 h-4" />
            Ana Sayfaya Dön
          </button>

          <div className="bg-white rounded-3xl p-8 shadow-2xl">
            <div className="flex flex-col items-center mb-8">
              <img src="/logo.png" alt="Bengisu-AI" className="w-12 h-auto object-contain mb-4" />
              <h1 className="text-2xl font-black text-slate-900">Giriş Yap</h1>
              <p className="text-sm text-slate-400 mt-1">Hesabına güvenli giriş yap</p>
            </div>

            <form onSubmit={handleLoginAction} className="space-y-4">
              <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-2xl">
                <button type="button" onClick={() => setUserRole('therapist')} className={`py-2.5 text-sm font-bold rounded-xl transition-all ${userRole === 'therapist' ? 'bg-white text-indigo-600 shadow-md' : 'text-slate-500 hover:text-slate-800'}`}>
                  Terapist
                </button>
                <button type="button" onClick={() => setUserRole('client')} className={`py-2.5 text-sm font-bold rounded-xl transition-all ${userRole === 'client' ? 'bg-white text-indigo-600 shadow-md' : 'text-slate-500 hover:text-slate-800'}`}>
                  Danışan
                </button>
              </div>

              {loginError && (
                <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold rounded-xl">{loginError}</div>
              )}
              <div>
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1.5">E-Posta</label>
                <input
                  type="email"
                  value={loginEmail}
                  onChange={e => setLoginEmail(e.target.value)}
                  placeholder="ornek@mail.com"
                  className="w-full px-4 py-3 text-sm border border-slate-200 bg-slate-50 text-slate-900 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:bg-white transition-all"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1.5">Şifre</label>
                <input
                  type="password"
                  value={loginPassword}
                  onChange={e => setLoginPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-4 py-3 text-sm border border-slate-200 bg-slate-50 text-slate-900 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:bg-white transition-all"
                />
              </div>

              <button
                type="submit"
                disabled={loginLoading}
                className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white py-3.5 rounded-xl text-sm font-bold transition-all shadow-lg flex items-center justify-center gap-2"
              >
                {loginLoading ? 'Giriş yapılıyor...' : 'Giriş Yap'}
                {!loginLoading && <ChevronRight className="w-4 h-4" />}
              </button>

              <div className="relative flex items-center py-1">
                <div className="flex-1 border-t border-slate-200"></div>
                <span className="px-3 text-xs text-slate-400 font-medium">veya</span>
                <div className="flex-1 border-t border-slate-200"></div>
              </div>

              <button
                type="button"
                onClick={handleGoogleLogin}
                className="w-full flex items-center justify-center gap-3 border-2 border-slate-200 hover:border-slate-300 bg-white hover:bg-slate-50 text-slate-700 py-3 rounded-xl text-sm font-bold transition-all"
              >
                <svg width="18" height="18" viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg">
                  <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
                  <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
                  <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
                  <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.18 1.48-4.97 2.29-8.16 2.29-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
                  <path fill="none" d="M0 0h48v48H0z"/>
                </svg>
                Google ile Giriş Yap
              </button>

              <p className="text-center text-xs text-slate-400 pt-1">
                Hesabın yok mu?{' '}
                <button type="button" onClick={() => navigateTo('register')} className="text-indigo-600 font-bold hover:text-indigo-800">
                  Kayıt Ol
                </button>
              </p>
            </form>
          </div>
        </div>
      </div>
    );
  }

  // --- KAYIT OL ---
  if (currentPage === 'register') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-950 via-slate-900 to-violet-950 flex items-center justify-center p-4 font-sans">
        <div className="w-full max-w-md">
          <button onClick={() => navigateTo('home')} className="mb-6 flex items-center gap-2 text-slate-400 hover:text-white transition-colors text-sm font-medium">
            <ChevronLeft className="w-4 h-4" /> Ana Sayfaya Dön
          </button>

          <div className="bg-white rounded-3xl p-8 shadow-2xl">
            <div className="flex flex-col items-center mb-8">
              <img src="/logo.png" alt="Bengisu-AI" className="w-12 h-auto object-contain mb-4" />
              <h1 className="text-2xl font-black text-slate-900">Hesap Oluştur</h1>
              <p className="text-sm text-slate-400 mt-1">Ücretsiz hesabını oluştur, hemen başla</p>
            </div>

            {registerSuccess ? (
              <div className="text-center space-y-4">
                <div className="w-16 h-16 rounded-full bg-emerald-100 flex items-center justify-center mx-auto">
                  <CheckCircle className="w-8 h-8 text-emerald-600" />
                </div>
                <h3 className="font-black text-slate-900 text-lg">Neredeyse tamam!</h3>
                <p className="text-sm text-slate-500 leading-relaxed">
                  <span className="font-bold text-slate-700">{registerEmail}</span> adresine bir doğrulama e-postası gönderdik. Linke tıklayarak hesabını aktif et.
                </p>
                {userRole === 'therapist' && (
                  <p className="text-xs text-indigo-600 bg-indigo-50 border border-indigo-100 rounded-xl p-3 leading-relaxed">
                    Hesabını aktifleştirdikten sonra diploma/lisans belgeni yükleyeceksin — ekibimiz onayladıktan sonra terapist paneline erişebileceksin.
                  </p>
                )}
                <button onClick={() => navigateTo('login')} className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-3 rounded-xl text-sm font-bold transition-all mt-2">
                  Giriş Sayfasına Git
                </button>
              </div>
            ) : (
              <form onSubmit={handleRegister} className="space-y-4">
                <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-2xl">
                  <button type="button" onClick={() => setUserRole('therapist')} className={`py-2.5 text-sm font-bold rounded-xl transition-all ${userRole === 'therapist' ? 'bg-white text-indigo-600 shadow-md' : 'text-slate-500 hover:text-slate-800'}`}>
                    Terapist
                  </button>
                  <button type="button" onClick={() => setUserRole('client')} className={`py-2.5 text-sm font-bold rounded-xl transition-all ${userRole === 'client' ? 'bg-white text-indigo-600 shadow-md' : 'text-slate-500 hover:text-slate-800'}`}>
                    Danışan
                  </button>
                </div>

                {registerError && (
                  <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold rounded-xl">{registerError}</div>
                )}
                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1.5">Ad Soyad</label>
                  <input type="text" value={registerName} onChange={e => setRegisterName(e.target.value)} placeholder="Adın Soyadın" className="w-full px-4 py-3 text-sm border border-slate-200 bg-slate-50 text-slate-900 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:bg-white transition-all" />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1.5">E-Posta</label>
                  <input type="email" value={registerEmail} onChange={e => setRegisterEmail(e.target.value)} placeholder="ornek@mail.com" className="w-full px-4 py-3 text-sm border border-slate-200 bg-slate-50 text-slate-900 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:bg-white transition-all" />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1.5">Şifre</label>
                  <input type="password" value={registerPassword} onChange={e => setRegisterPassword(e.target.value)} placeholder="En az 6 karakter" className="w-full px-4 py-3 text-sm border border-slate-200 bg-slate-50 text-slate-900 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:bg-white transition-all" />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1.5">Şifre Tekrar</label>
                  <input type="password" value={registerConfirm} onChange={e => setRegisterConfirm(e.target.value)} placeholder="Şifreni tekrar gir" className="w-full px-4 py-3 text-sm border border-slate-200 bg-slate-50 text-slate-900 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:bg-white transition-all" />
                </div>

                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    id="kvkk-check"
                    required
                    className="mt-0.5 w-4 h-4 rounded accent-indigo-600 shrink-0"
                  />
                  <span className="text-xs text-slate-500 leading-relaxed">
                    <button type="button" onClick={() => navigateTo('kvkk')} className="text-indigo-600 font-semibold hover:underline">KVKK Aydınlatma Metni</button>'ni okudum ve kişisel verilerimin işlenmesine açık rıza veriyorum. Özel nitelikli sağlık/psikolojik verilerimin terapi hizmeti kapsamında işlenmesini kabul ediyorum.
                  </span>
                </label>

                <button type="submit" disabled={registerLoading} className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white py-3.5 rounded-xl text-sm font-bold transition-all shadow-lg">
                  {registerLoading ? 'Hesap oluşturuluyor...' : 'Kayıt Ol'}
                </button>

                <div className="relative flex items-center py-1">
                  <div className="flex-1 border-t border-slate-200"></div>
                  <span className="px-3 text-xs text-slate-400 font-medium">veya</span>
                  <div className="flex-1 border-t border-slate-200"></div>
                </div>

                <button type="button" onClick={handleGoogleLogin} className="w-full flex items-center justify-center gap-3 border-2 border-slate-200 hover:border-slate-300 bg-white hover:bg-slate-50 text-slate-700 py-3 rounded-xl text-sm font-bold transition-all">
                  <svg width="18" height="18" viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg">
                    <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
                    <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
                    <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
                    <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.18 1.48-4.97 2.29-8.16 2.29-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
                    <path fill="none" d="M0 0h48v48H0z"/>
                  </svg>
                  Google ile Kayıt Ol
                </button>

                <p className="text-center text-xs text-slate-400 pt-1">
                  Zaten hesabın var mı?{' '}
                  <button type="button" onClick={() => navigateTo('login')} className="text-indigo-600 font-bold hover:text-indigo-800">Giriş Yap</button>
                </p>
              </form>
            )}
          </div>
        </div>
      </div>
    );
  }

  // --- GOOGLE OAUTH SONRASI ROL SEÇİMİ ---
  if (currentPage === 'role_select') {
    const displayName = authUser?.user_metadata?.full_name || authUser?.email || 'Kullanıcı';
    const avatarUrl = authUser?.user_metadata?.avatar_url;
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-950 via-slate-900 to-violet-950 flex items-center justify-center font-sans p-4">
        <div className="w-full max-w-md bg-white rounded-3xl p-8 shadow-2xl">
          <div className="flex flex-col items-center mb-8">
            {avatarUrl && (
              <img src={avatarUrl} alt={displayName} className="w-16 h-16 rounded-full border-4 border-indigo-100 shadow-md mb-4" />
            )}
            <h1 className="text-2xl font-black text-slate-900">Hoş Geldiniz!</h1>
            <p className="text-slate-500 text-sm mt-1 text-center">{displayName} — hangi rolde devam etmek istiyorsunuz?</p>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <button
              onClick={async () => {
                localStorage.setItem('userRole', 'therapist');
                setUserRole('therapist');
                await supabase.auth.updateUser({ data: { role: 'therapist' } });
                const admin = await checkIsAdmin(authUser);
                const status = await loadProfileFromSupabase(authUser);
                navigateTo(admin || status === 'approved' ? 'dashboard' : 'pending_approval');
              }}
              className="p-6 border-2 border-slate-200 hover:border-indigo-400 bg-white hover:bg-indigo-50/40 rounded-2xl flex flex-col items-center gap-3 transition-all group"
            >
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-indigo-600 to-violet-600 flex items-center justify-center text-white shadow-lg group-hover:scale-105 transition-transform">
                <Shield className="w-7 h-7" />
              </div>
              <div className="text-center">
                <p className="font-extrabold text-slate-900">Terapist</p>
                <p className="text-xs text-slate-400 mt-0.5">Klinik Konsol</p>
              </div>
            </button>
            <button
              onClick={async () => {
                localStorage.setItem('userRole', 'client');
                setUserRole('client');
                await supabase.auth.updateUser({ data: { role: 'client' } });
                if (localStorage.getItem('hasSeenQuiz')) {
                  navigateTo('client_dashboard');
                } else {
                  setQuizStep(0);
                  setQuizAnswers({ topics: [], experience: '', sessionType: '', gender: '', budget: '' });
                  navigateTo('onboarding_quiz');
                }
              }}
              className="p-6 border-2 border-slate-200 hover:border-violet-400 bg-white hover:bg-violet-50/40 rounded-2xl flex flex-col items-center gap-3 transition-all group"
            >
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-violet-600 to-purple-600 flex items-center justify-center text-white shadow-lg group-hover:scale-105 transition-transform">
                <User className="w-7 h-7" />
              </div>
              <div className="text-center">
                <p className="font-extrabold text-slate-900">Danışan</p>
                <p className="text-xs text-slate-400 mt-0.5">Terapi Portalı</p>
              </div>
            </button>
          </div>
          <button onClick={handleSignOut} className="w-full mt-6 text-sm text-slate-400 hover:text-rose-500 font-medium transition-colors">
            Farklı hesapla giriş yap
          </button>
        </div>
      </div>
    );
  }

  // --- TERAPİST ONAY BEKLEME EKRANI ---
  if (!isAdmin && (currentPage === 'pending_approval' || (currentPage === 'dashboard' && userRole === 'therapist' && therapistStatus && therapistStatus !== 'approved'))) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-950 via-slate-900 to-violet-950 flex items-center justify-center p-4 font-sans">
        <div className="w-full max-w-md bg-white rounded-3xl p-8 shadow-2xl text-center space-y-5">
          <img src="/logo.png" alt="Bengisu-AI" className="w-12 h-auto object-contain mx-auto" />
          {therapistStatus === 'rejected' ? (
            <>
              <div className="w-16 h-16 rounded-full bg-rose-100 flex items-center justify-center mx-auto">
                <AlertCircle className="w-8 h-8 text-rose-600" />
              </div>
              <h1 className="text-xl font-black text-slate-900">Başvurunuz Reddedildi</h1>
              <p className="text-sm text-slate-500 leading-relaxed">Terapist başvurunuz incelendi ve şu an onaylanmadı. Detaylı bilgi için destek ekibimizle iletişime geçebilirsiniz.</p>
            </>
          ) : diplomaPath ? (
            <>
              <div className="w-16 h-16 rounded-full bg-amber-100 flex items-center justify-center mx-auto">
                <Clock className="w-8 h-8 text-amber-600" />
              </div>
              <h1 className="text-xl font-black text-slate-900">Başvurunuz İnceleniyor</h1>
              <p className="text-sm text-slate-500 leading-relaxed">Belgeniz alındı, ekibimiz en kısa sürede inceleyip sonucu bildirecek.</p>
            </>
          ) : (
            <>
              <div className="w-16 h-16 rounded-full bg-indigo-100 flex items-center justify-center mx-auto">
                <FileText className="w-8 h-8 text-indigo-600" />
              </div>
              <h1 className="text-xl font-black text-slate-900">Diploma/Lisans Belgeni Yükle</h1>
              <p className="text-sm text-slate-500 leading-relaxed">Terapist olarak devam edebilmek için diploma veya lisans belgeni yüklemen ve ekibimizin onaylaması gerekiyor.</p>
              {diplomaUploadError && (
                <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold rounded-xl text-left">{diplomaUploadError}</div>
              )}
              <input
                type="file"
                accept=".pdf,.jpg,.jpeg,.png"
                onChange={e => setDiplomaFile(e.target.files?.[0] || null)}
                className="w-full text-sm text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:bg-indigo-50 file:text-indigo-700 file:font-bold"
              />
              <button
                onClick={uploadDiploma}
                disabled={!diplomaFile || diplomaUploading}
                className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white py-3 rounded-xl text-sm font-bold transition-all"
              >
                {diplomaUploading ? 'Yükleniyor...' : 'Belgeyi Yükle'}
              </button>
            </>
          )}
          <button onClick={handleSignOut} className="w-full text-slate-400 hover:text-slate-600 text-xs font-semibold pt-2">Çıkış Yap</button>
        </div>
      </div>
    );
  }

  // --- TERAPİST DASHBOARD PANELİ ---
  if (currentPage === 'dashboard') {
    const paidAppointments = appointments.filter(a => a.payment_status === 'paid');
    const totalIncome = paidAppointments.length * Number(therapistProfile.sessionFee || 0);
    const todayStr = new Date().toISOString().split('T')[0];
    const myConfirmedAppointments = appointments
      .filter(a => a.status === 'confirmed')
      .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
    const uniqueClientCount = new Set(myConfirmedAppointments.map(a => a.user_id)).size;
    const todaysSessionCount = myConfirmedAppointments.filter(a => a.date === todayStr).length;
    // Günü geçmemiş (bugün dahil) randevular önce, en yakın tarihli en üstte;
    // geçmiş randevular ayrı bir bölümde, en yeni yapılan en üstte olacak şekilde.
    const upcomingAppointments = myConfirmedAppointments.filter(a => a.date >= todayStr);
    const pastAppointments = myConfirmedAppointments
      .filter(a => a.date < todayStr)
      .sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));
    // Seans saatinden 15 dk öncesinden, başlangıçtan 90 dk sonrasına kadar "yaklaşan/devam eden" say
    const isSessionImminent = (apt) => {
      if (apt.date !== todayStr) return false;
      const [h, m] = apt.time.split(':').map(Number);
      const sessionDate = new Date();
      sessionDate.setHours(h, m, 0, 0);
      const diffMinutes = (sessionDate.getTime() - nowTick) / 60000;
      return diffMinutes <= 15 && diffMinutes >= -90;
    };
    const stats = [
      { label: "Aktif Danışan", value: uniqueClientCount, icon: Users, color: "bg-indigo-50 text-indigo-600 border-indigo-100" },
      { label: "Bugünkü Seans", value: todaysSessionCount, icon: Calendar, color: "bg-amber-50 text-amber-600 border-amber-100" },
      { label: "Toplam Gelir", value: `${totalIncome.toLocaleString('tr-TR')} TL`, icon: DollarSign, color: "bg-emerald-50 text-emerald-600 border-emerald-100" },
    ];

    return (
      <div className="min-h-screen bg-slate-100 text-slate-700 flex flex-col font-sans">
        <header className="px-6 py-4 flex justify-between items-center bg-white border-b border-slate-200 shadow-sm z-10">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="md:hidden p-2 -ml-2 mr-1 text-slate-500 hover:text-slate-800 transition-all"
              aria-label="Menü"
            >
              <Menu className="w-5 h-5" />
            </button>
            <img src="/logo.png" alt="Bengisu-AI" className="h-8 w-auto object-contain" />
            <span className="font-black text-slate-900 text-base hidden sm:inline">Bengisu-AI Klinik Konsolu</span>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              Canlı
            </span>
          </div>
          <button onClick={handleSignOut} className="text-sm border px-4 py-2 rounded-xl text-rose-600 bg-white border-rose-200 font-semibold hover:bg-rose-50 transition-all">
            Çıkış Yap
          </button>
        </header>

        <div className="flex-1 flex overflow-hidden relative">
          {sidebarOpen && (
            <div className="fixed inset-0 bg-black/40 z-30 md:hidden" onClick={() => setSidebarOpen(false)} />
          )}
          <aside className={`w-60 p-4 flex flex-col justify-between bg-slate-900 text-slate-300 border-r border-slate-800 fixed md:static inset-y-0 left-0 z-40 transition-transform duration-300 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} md:translate-x-0`}>
            <div className="space-y-1">
              <div className="flex items-center justify-between mb-2 md:hidden">
                <span className="text-[10px] font-black uppercase tracking-widest px-3 text-slate-500">Menü</span>
                <button onClick={() => setSidebarOpen(false)} className="p-2 text-slate-400 hover:text-white transition-all" aria-label="Kapat">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <span className="text-[10px] font-black uppercase tracking-widest px-3 mb-4 hidden md:block text-slate-500">Menü</span>
              <button
                onClick={() => { navigateTo('dashboard', 'appointments'); setSidebarOpen(false); }}
                className={`w-full px-4 py-3 rounded-xl text-sm text-left flex items-center gap-3 transition-all ${activeTab === 'appointments' ? 'bg-indigo-600 text-white font-bold shadow-lg' : 'text-slate-400 hover:bg-white/5 hover:text-white'}`}
              >
                <Calendar className="w-4 h-4" /> Seans Listesi
              </button>
              <button
                onClick={() => { navigateTo('dashboard', 'appointment_requests'); setSidebarOpen(false); }}
                className={`w-full px-4 py-3 rounded-xl text-sm text-left flex items-center gap-3 transition-all ${activeTab === 'appointment_requests' ? 'bg-indigo-600 text-white font-bold shadow-lg' : 'text-slate-400 hover:bg-white/5 hover:text-white'}`}
              >
                <Users className="w-4 h-4" />
                <span>Randevu Talepleri</span>
                {appointments.filter(a => a.status === 'pending').length > 0 && (
                  <span className="ml-auto bg-amber-500 text-white text-[10px] font-black rounded-full w-5 h-5 flex items-center justify-center shrink-0">
                    {appointments.filter(a => a.status === 'pending').length}
                  </span>
                )}
              </button>
              <button
                onClick={() => { navigateTo('dashboard', 'profile'); setSidebarOpen(false); }}
                className={`w-full px-4 py-3 rounded-xl text-sm text-left flex items-center gap-3 transition-all ${activeTab === 'profile' ? 'bg-indigo-600 text-white font-bold shadow-lg' : 'text-slate-400 hover:bg-white/5 hover:text-white'}`}
              >
                <Edit3 className="w-4 h-4" /> Profilim
              </button>
              <button
                onClick={() => { navigateTo('dashboard', 'messages'); loadMyClients(); setSidebarOpen(false); }}
                className={`w-full px-4 py-3 rounded-xl text-sm text-left flex items-center gap-3 transition-all ${activeTab === 'messages' ? 'bg-indigo-600 text-white font-bold shadow-lg' : 'text-slate-400 hover:bg-white/5 hover:text-white'}`}
              >
                <MessageSquare className="w-4 h-4" /> Mesajlar
              </button>
              {isAdmin && (
                <button
                  onClick={() => { navigateTo('dashboard', 'admin_approvals'); loadPendingTherapists(); setSidebarOpen(false); }}
                  className={`w-full px-4 py-3 rounded-xl text-sm text-left flex items-center gap-3 transition-all ${activeTab === 'admin_approvals' ? 'bg-indigo-600 text-white font-bold shadow-lg' : 'text-slate-400 hover:bg-white/5 hover:text-white'}`}
                >
                  <ShieldAlert className="w-4 h-4" />
                  <span>Terapist Onayları</span>
                  {pendingTherapists.length > 0 && (
                    <span className="ml-auto bg-amber-500 text-white text-[10px] font-black rounded-full w-5 h-5 flex items-center justify-center shrink-0">
                      {pendingTherapists.length}
                    </span>
                  )}
                </button>
              )}
            </div>
            <div className="p-3.5 bg-white/5 border border-white/10 rounded-xl text-xs font-semibold text-slate-400 truncate">
              {therapistProfile.title}
            </div>
          </aside>

          <main className="flex-1 p-8 overflow-y-auto">
            {activeTab === 'appointments' && (
              <div className="max-w-4xl mx-auto space-y-6">
                <div>
                  <h2 className="text-2xl font-black text-slate-900">Seans Listesi</h2>
                  <p className="text-sm text-slate-400 mt-1">Bugünkü danışanlarınız ve yaklaşan randevular</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {stats.map((s, i) => (
                    <div key={i} className="bg-white border border-slate-200 rounded-2xl p-5 flex items-center gap-4 shadow-sm">
                      <div className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 ${s.color}`}>
                        <s.icon className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="text-xl font-black text-slate-900">{s.value}</p>
                        <p className="text-xs text-slate-400 font-medium">{s.label}</p>
                      </div>
                    </div>
                  ))}
                </div>

                {(() => {
                  const renderAppointmentCard = (apt, { isPast }) => (
                    <div
                      key={apt.id}
                      className={`bg-white border border-slate-200 rounded-2xl p-5 flex items-center justify-between gap-4 shadow-sm transition-all duration-200 ${isPast ? 'opacity-70' : 'hover:shadow-md hover:border-indigo-200'}`}
                    >
                      <div className="flex items-center gap-4">
                        <div className={`w-12 h-12 rounded-2xl bg-gradient-to-tr ${isPast ? 'from-slate-400 to-slate-500' : 'from-indigo-500 to-violet-600'} flex items-center justify-center text-white font-black text-xl shadow-md shrink-0`}>
                          {apt.patient_name?.charAt(0) || 'D'}
                        </div>
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <h4 className="font-extrabold text-base text-slate-900">{apt.patient_name || 'Danışan'}</h4>
                            <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${isPast ? 'bg-slate-100 text-slate-500 border border-slate-200' : apt.date === todayStr ? 'bg-amber-50 text-amber-700 border border-amber-200 animate-pulse' : 'bg-emerald-50 text-emerald-700 border border-emerald-100'}`}>
                              {isPast ? 'Geçmiş' : apt.date === todayStr ? 'Bugün' : 'Yaklaşan'}
                            </span>
                          </div>
                          {apt.notes && <p className="text-sm text-slate-500">{apt.notes}</p>}
                          <div className="flex items-center gap-4 text-xs text-slate-400">
                            <span className="flex items-center gap-1.5"><Clock className="w-3.5 h-3.5" />{new Date(apt.date + 'T12:00:00').toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' })} · {apt.time}</span>
                          </div>
                        </div>
                      </div>
                      {!isPast && (
                        <button
                          onClick={() => handleSeansOdasıBaslat(apt.id)}
                          className={`text-white text-sm font-bold px-5 py-3 rounded-xl shadow-md transition-all flex items-center gap-2 shrink-0 ${isSessionImminent(apt) ? 'bg-amber-500 hover:bg-amber-600 animate-pulse' : 'bg-indigo-600 hover:bg-indigo-700'}`}
                        >
                          <Video className="w-4 h-4" />
                          Seansı Başlat
                        </button>
                      )}
                    </div>
                  );
                  return (
                    <div className="space-y-3">
                      {upcomingAppointments.length === 0 ? (
                        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-slate-400 text-sm">
                          Henüz onaylanmış yaklaşan bir randevunuz yok.
                        </div>
                      ) : (
                        upcomingAppointments.map(apt => renderAppointmentCard(apt, { isPast: false }))
                      )}

                      {pastAppointments.length > 0 && (
                        <div className="pt-2">
                          <button
                            onClick={() => setShowPastSessions(v => !v)}
                            className="w-full text-center text-sm font-bold text-slate-500 hover:text-slate-700 py-3 rounded-xl border border-dashed border-slate-300 hover:border-slate-400 transition-all"
                          >
                            {showPastSessions ? 'Geçmiş Seansları Gizle' : `Geçmiş Seansları Göster (${pastAppointments.length})`}
                          </button>
                          {showPastSessions && (
                            <div className="space-y-3 mt-3">
                              {pastAppointments.map(apt => renderAppointmentCard(apt, { isPast: true }))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>
            )}

            {activeTab === 'appointment_requests' && (() => {
              const pending = appointments.filter(a => a.status === 'pending');
              const confirmed = appointments.filter(a => a.status === 'confirmed');
              const statusBadge = (status) => {
                if (status === 'pending') return 'bg-amber-50 text-amber-700 border border-amber-200';
                if (status === 'confirmed') return 'bg-emerald-50 text-emerald-700 border border-emerald-200';
                return 'bg-rose-50 text-rose-600 border border-rose-200';
              };
              const statusLabel = (status) => {
                if (status === 'pending') return 'Beklemede';
                if (status === 'confirmed') return 'Onaylandı';
                return 'İptal';
              };
              return (
                <div className="max-w-4xl mx-auto space-y-8">
                  <div>
                    <h2 className="text-2xl font-black text-slate-900">Randevu Talepleri</h2>
                    <p className="text-sm text-slate-400 mt-1">Danışanlardan gelen randevu taleplerini inceleyin ve onaylayın</p>
                  </div>

                  {/* Bekleyen talepler */}
                  <div className="space-y-3">
                    <h3 className="text-base font-extrabold text-slate-700 flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse"></span>
                      Bekleyen Talepler
                      {pending.length > 0 && (
                        <span className="text-xs font-bold bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full">{pending.length}</span>
                      )}
                    </h3>

                    {pending.length === 0 ? (
                      <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-slate-400 text-sm">
                        Bekleyen randevu talebi yok
                      </div>
                    ) : (
                      pending.map(apt => (
                        <div key={apt.id} className="bg-white border border-amber-200 rounded-2xl p-5 flex items-center justify-between gap-4 shadow-sm hover:shadow-md transition-all">
                          <div className="flex items-center gap-4">
                            <div className="w-11 h-11 rounded-xl bg-gradient-to-tr from-amber-400 to-orange-500 flex items-center justify-center text-white font-black text-lg shadow-md shrink-0">
                              {apt.patient_name?.charAt(0) || 'D'}
                            </div>
                            <div className="space-y-0.5">
                              <p className="font-extrabold text-slate-900">{apt.patient_name}</p>
                              <div className="flex items-center gap-3 text-sm text-slate-500">
                                <span className="flex items-center gap-1.5">
                                  <Calendar className="w-3.5 h-3.5 text-indigo-400" />
                                  {new Date(apt.date).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })}
                                </span>
                                <span className="flex items-center gap-1.5">
                                  <Clock className="w-3.5 h-3.5 text-indigo-400" />
                                  {apt.time}
                                </span>
                              </div>
                              {apt.notes && (
                                <p className="text-xs text-slate-400 italic mt-1">"{apt.notes}"</p>
                              )}
                            </div>
                          </div>
                          <div className="flex gap-2 shrink-0">
                            <button
                              onClick={() => updateAppointmentStatus(apt.id, 'confirmed')}
                              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold rounded-xl shadow-md transition-all flex items-center gap-1.5"
                            >
                              <Check className="w-4 h-4" /> Onayla
                            </button>
                            <button
                              onClick={() => updateAppointmentStatus(apt.id, 'cancelled')}
                              className="px-4 py-2 bg-white hover:bg-rose-50 text-rose-600 border border-rose-200 text-sm font-bold rounded-xl transition-all"
                            >
                              Reddet
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>

                  {/* Onaylı randevular + Gelir özeti */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="text-base font-extrabold text-slate-700 flex items-center gap-2">
                        <CheckCircle className="w-4 h-4 text-emerald-500" />
                        Onaylı Randevular
                        {confirmed.length > 0 && (
                          <span className="text-xs font-bold bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full">{confirmed.length}</span>
                        )}
                      </h3>
                      <div className="text-right">
                        <p className="text-xs text-slate-400">Tahsil edilen</p>
                        <p className="text-sm font-black text-emerald-600">
                          {(confirmed.filter(a => a.payment_status === 'paid').length * Number(therapistProfile.sessionFee || 0)).toLocaleString('tr-TR')} TL
                        </p>
                      </div>
                    </div>

                    {(() => {
                      const renderConfirmedCard = (apt, { isPast }) => (
                        <div key={apt.id} className={`bg-white border border-slate-200 rounded-2xl p-4 flex items-center justify-between gap-4 shadow-sm ${isPast ? 'opacity-70' : ''}`}>
                          <div className="flex items-center gap-3">
                            <div className={`w-10 h-10 rounded-xl bg-gradient-to-tr ${isPast ? 'from-slate-400 to-slate-500' : 'from-indigo-500 to-violet-600'} flex items-center justify-center text-white font-black shadow-md shrink-0`}>
                              {apt.patient_name?.charAt(0) || 'D'}
                            </div>
                            <div>
                              <p className="font-extrabold text-sm text-slate-900">{apt.patient_name}</p>
                              <div className="flex items-center gap-3 text-xs text-slate-400 mt-0.5">
                                <span>{new Date(apt.date).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' })}</span>
                                <span>·</span>
                                <span>{apt.time}</span>
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            {apt.payment_status === 'paid' ? (
                              <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1">
                                <DollarSign className="w-3 h-3" /> Ödendi
                              </span>
                            ) : (
                              <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                                Ödeme Bekleniyor
                              </span>
                            )}
                            <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${statusBadge(apt.status)}`}>
                              {isPast ? 'Geçmiş' : statusLabel(apt.status)}
                            </span>
                            {!isPast && (
                              <button
                                onClick={() => handleSeansOdasıBaslat(apt.id)}
                                className={`px-3 py-1.5 text-white text-xs font-bold rounded-xl transition-all flex items-center gap-1.5 ${isSessionImminent(apt) ? 'bg-amber-500 hover:bg-amber-600 animate-pulse' : 'bg-indigo-600 hover:bg-indigo-700'}`}
                              >
                                <Video className="w-3.5 h-3.5" /> Seansı Başlat
                              </button>
                            )}
                          </div>
                        </div>
                      );
                      return (
                        <>
                          {upcomingAppointments.length === 0 ? (
                            <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-slate-400 text-sm">
                              Yaklaşan onaylı randevu yok
                            </div>
                          ) : (
                            <div className="space-y-2">
                              {upcomingAppointments.map(apt => renderConfirmedCard(apt, { isPast: false }))}
                            </div>
                          )}

                          {pastAppointments.length > 0 && (
                            <div className="pt-2">
                              <button
                                onClick={() => setShowPastSessions(v => !v)}
                                className="w-full text-center text-sm font-bold text-slate-500 hover:text-slate-700 py-3 rounded-xl border border-dashed border-slate-300 hover:border-slate-400 transition-all"
                              >
                                {showPastSessions ? 'Geçmiş Randevuları Gizle' : `Geçmiş Randevuları Göster (${pastAppointments.length})`}
                              </button>
                              {showPastSessions && (
                                <div className="space-y-2 mt-3">
                                  {pastAppointments.map(apt => renderConfirmedCard(apt, { isPast: true }))}
                                </div>
                              )}
                            </div>
                          )}
                        </>
                      );
                    })()}
                  </div>
                </div>
              );
            })()}

            {activeTab === 'profile' && (
              <div className="max-w-4xl mx-auto space-y-6">
                <div>
                  <h2 className="text-2xl font-black text-slate-900">Profil Yönetimi</h2>
                  <p className="text-sm text-slate-400 mt-1">Danışanların göreceği profil bilgilerinizi düzenleyin</p>
                </div>

                {profileSaveSuccess && (
                  <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-semibold rounded-xl flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-emerald-600" />
                    Profil başarıyla kaydedildi ve canlı kullanıma açıldı!
                  </div>
                )}

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
                  <div className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
                    <form onSubmit={handleSaveProfile} className="space-y-5">
                      <div>
                        <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1.5">Profil Fotoğrafı</label>
                        <div className="flex items-center gap-4">
                          {renderTherapistAvatar(therapistProfile.title, therapistProfile.photoUrl, 'w-16 h-16', 'text-2xl')}
                          <div className="flex-1 space-y-2">
                            {photoUploadError && (
                              <p className="text-xs text-rose-600 font-semibold">{photoUploadError}</p>
                            )}
                            <div className="flex items-center gap-2">
                              <input
                                type="file"
                                accept=".jpg,.jpeg,.png,.webp"
                                onChange={e => setPhotoFile(e.target.files?.[0] || null)}
                                className="text-xs text-slate-500 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:bg-indigo-50 file:text-indigo-700 file:font-bold"
                              />
                              <button
                                type="button"
                                onClick={uploadPhoto}
                                disabled={!photoFile || photoUploading}
                                className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-bold px-4 py-2 rounded-lg transition-all shrink-0"
                              >
                                {photoUploading ? 'Yükleniyor...' : 'Yükle'}
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1.5">Unvan ve Tam İsim</label>
                          <input type="text" value={therapistProfile.title} onChange={(e) => setTherapistProfile({...therapistProfile, title: e.target.value})} className="w-full px-4 py-3 text-sm border border-slate-200 bg-slate-50 text-slate-900 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:bg-white transition-all" required />
                        </div>
                        <div>
                          <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1.5">Uzmanlık Alanları</label>
                          <input type="text" value={therapistProfile.specialties} onChange={(e) => setTherapistProfile({...therapistProfile, specialties: e.target.value})} className="w-full px-4 py-3 text-sm border border-slate-200 bg-slate-50 text-slate-900 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:bg-white transition-all" />
                        </div>
                      </div>
                      <div>
                        <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1.5">Seans Ücreti (TL)</label>
                        <div className="relative">
                          <DollarSign className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                          <input type="number" value={therapistProfile.sessionFee} onChange={(e) => setTherapistProfile({...therapistProfile, sessionFee: e.target.value})} className="w-full pl-10 pr-4 py-3 text-sm border border-slate-200 bg-slate-50 text-slate-900 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:bg-white transition-all" />
                        </div>
                      </div>
                      <div>
                        <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1.5">Biyografi</label>
                        <textarea rows="5" value={therapistProfile.bio} onChange={(e) => setTherapistProfile({...therapistProfile, bio: e.target.value})} className="w-full px-4 py-3 text-sm border border-slate-200 bg-slate-50 text-slate-900 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:bg-white transition-all leading-relaxed resize-none"></textarea>
                      </div>

                      <div className="pt-4 border-t border-slate-100">
                        <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1.5">Haftalık Uygunluk</label>
                        <p className="text-xs text-slate-400 mb-3">Danışanların randevu alabileceği gün ve saatleri seç. Boş bıraktığın günlerde randevu alınamaz.</p>
                        <div className="space-y-2">
                          {[
                            { key: 'monday', label: 'Pazartesi' },
                            { key: 'tuesday', label: 'Salı' },
                            { key: 'wednesday', label: 'Çarşamba' },
                            { key: 'thursday', label: 'Perşembe' },
                            { key: 'friday', label: 'Cuma' },
                            { key: 'saturday', label: 'Cumartesi' },
                            { key: 'sunday', label: 'Pazar' },
                          ].map(day => {
                            const daySlots = therapistProfile.weeklyAvailability?.[day.key] || [];
                            const toggleSlot = (time) => {
                              const current = therapistProfile.weeklyAvailability?.[day.key] || [];
                              const next = current.includes(time) ? current.filter(t => t !== time) : [...current, time].sort();
                              setTherapistProfile({
                                ...therapistProfile,
                                weeklyAvailability: { ...therapistProfile.weeklyAvailability, [day.key]: next }
                              });
                            };
                            return (
                              <div key={day.key} className="flex items-start gap-3 py-1.5">
                                <span className="text-xs font-bold text-slate-500 w-20 shrink-0 pt-1.5">{day.label}</span>
                                <div className="flex flex-wrap gap-1.5">
                                  {['10:00','11:00','12:00','13:00','14:00','15:00','16:00','17:00','18:00','19:00','20:00','21:00','22:00','23:00'].map(time => (
                                    <button
                                      key={time}
                                      type="button"
                                      onClick={() => toggleSlot(time)}
                                      className={`text-xs font-semibold px-2.5 py-1.5 rounded-lg border transition-all ${daySlots.includes(time) ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-slate-50 text-slate-400 border-slate-200 hover:border-indigo-300'}`}
                                    >
                                      {time}
                                    </button>
                                  ))}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      <div className="pt-2 border-t border-slate-100 flex justify-end">
                        <button type="submit" disabled={isSavingProfile} className="bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold px-6 py-3 rounded-xl shadow-md flex items-center gap-2 transition-all">
                          <Save className="w-4 h-4" />
                          {isSavingProfile ? "Kaydediliyor..." : "Profili Kaydet"}
                        </button>
                      </div>
                    </form>
                  </div>

                  <div className="space-y-3 sticky top-6">
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-wider pl-1">Danışan Önizlemesi</p>
                    <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
                      <div className="flex items-center gap-3">
                        {renderTherapistAvatar(therapistProfile.title, therapistProfile.photoUrl, 'w-12 h-12', 'text-xl')}
                        <div>
                          <h4 className="font-extrabold text-sm text-slate-900">{therapistProfile.title}</h4>
                          <span className="text-xs bg-indigo-50 border border-indigo-100 text-indigo-700 px-2 py-0.5 rounded-md font-bold">Klinik Psikolog</span>
                        </div>
                      </div>
                      <div className="border-t border-slate-100"></div>
                      <p className="text-xs text-slate-500 leading-relaxed h-20 overflow-y-auto">{therapistProfile.bio}</p>
                      <div className="space-y-2 border-t border-slate-100 pt-3">
                        <div className="flex justify-between text-xs"><span className="text-slate-400">Uzmanlık</span><span className="font-bold text-slate-700 truncate max-w-[130px]">{therapistProfile.specialties || "—"}</span></div>
                        <div className="flex justify-between text-xs"><span className="text-slate-400">Seans Bedeli</span><span className="font-bold text-indigo-600">{therapistProfile.sessionFee} TL</span></div>
                        <div className="flex justify-between text-xs"><span className="text-slate-400">Puan</span><span className="font-bold text-amber-500">★ {therapistProfile.rating}</span></div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'messages' && (
              <div className="max-w-5xl mx-auto">
                <div className="mb-6">
                  <h2 className="text-2xl font-black text-slate-900">Mesajlar</h2>
                  <p className="text-sm text-slate-400 mt-1">Danışanlarınızla yazışmalarınız</p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 h-[520px]">
                  <div className={`${activeChatClientId ? 'hidden md:block' : ''} bg-white border border-slate-200 rounded-2xl overflow-y-auto`}>
                    {myClients.length === 0 ? (
                      <p className="p-5 text-sm text-slate-400 text-center">Henüz bir danışanınız yok.</p>
                    ) : myClients.map(c => (
                      <button
                        key={c.user_id}
                        onClick={() => { setActiveChatClientId(c.user_id); loadMessages(c.user_id, authUser.id); }}
                        className={`w-full text-left px-4 py-3 border-b border-slate-100 text-sm font-semibold transition-all ${activeChatClientId === c.user_id ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-50'}`}
                      >
                        {c.patient_name}
                      </button>
                    ))}
                  </div>
                  <div className={`${!activeChatClientId ? 'hidden md:flex' : 'flex'} md:col-span-2 bg-white border border-slate-200 rounded-2xl flex-col`}>
                    {!activeChatClientId ? (
                      <div className="flex-1 flex items-center justify-center text-sm text-slate-400">Sohbet için bir danışan seç</div>
                    ) : (
                      <>
                        <button
                          onClick={() => setActiveChatClientId(null)}
                          className="md:hidden flex items-center gap-1.5 text-xs font-bold text-slate-500 px-4 pt-3"
                        >
                          <ChevronLeft className="w-3.5 h-3.5" /> Danışanlar
                        </button>
                        <div className="flex-1 overflow-y-auto p-5 space-y-3">
                          {chatLoading ? (
                            <p className="text-center text-sm text-slate-400">Yükleniyor...</p>
                          ) : chatMessages.length === 0 ? (
                            <p className="text-center text-sm text-slate-400">Henüz mesaj yok.</p>
                          ) : chatMessages.map(m => (
                            <div key={m.id} className={`flex ${m.sender_id === authUser.id ? 'justify-end' : 'justify-start'}`}>
                              <div className={`max-w-[75%] px-4 py-2.5 rounded-2xl text-sm ${m.sender_id === authUser.id ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-700'}`}>
                                {m.body}
                              </div>
                            </div>
                          ))}
                        </div>
                        {chatSendError && (
                          <p className="px-4 pt-2 text-xs font-semibold text-rose-600">{chatSendError}</p>
                        )}
                        <div className="p-4 border-t border-slate-100 flex gap-2">
                          <input
                            type="text"
                            value={chatInput}
                            onChange={e => setChatInput(e.target.value)}
                            onKeyDown={e => { if (e.key === 'Enter') sendMessage(activeChatClientId, authUser.id); }}
                            placeholder="Bir mesaj yaz..."
                            className="flex-1 px-4 py-2.5 text-sm border border-slate-200 bg-slate-50 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                          />
                          <button
                            onClick={() => sendMessage(activeChatClientId, authUser.id)}
                            disabled={chatSending || !chatInput.trim()}
                            className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white px-5 py-2.5 rounded-xl text-sm font-bold transition-all"
                          >
                            Gönder
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </div>
            )}

            {isAdmin && activeTab === 'admin_approvals' && (
              <div className="max-w-4xl mx-auto space-y-6">
                <div>
                  <h2 className="text-2xl font-black text-slate-900">Terapist Onayları</h2>
                  <p className="text-sm text-slate-400 mt-1">Onay bekleyen terapist başvurularını inceleyin</p>
                </div>
                {pendingTherapistsLoading ? (
                  <p className="text-sm text-slate-400">Yükleniyor...</p>
                ) : pendingTherapists.length === 0 ? (
                  <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-sm text-slate-400">
                    Onay bekleyen başvuru yok.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {pendingTherapists.map(t => (
                      <div key={t.user_id} className="bg-white border border-slate-200 rounded-2xl p-5 flex items-center justify-between gap-4 shadow-sm">
                        <div>
                          <h4 className="font-extrabold text-base text-slate-900">{t.profile_data?.title || t.title || 'İsimsiz Başvuru'}</h4>
                          <p className="text-sm text-slate-500">{t.profile_data?.specialties || '—'}</p>
                          <p className="text-xs text-slate-400 mt-1">Seans Ücreti: {t.profile_data?.sessionFee || '—'} TL</p>
                          {t.diploma_path ? (
                            <button onClick={() => viewDiploma(t.diploma_path)} className="text-xs text-indigo-600 font-bold hover:underline mt-1">
                              Belgeyi Görüntüle
                            </button>
                          ) : (
                            <p className="text-xs text-amber-600 font-semibold mt-1">Belge henüz yüklenmedi</p>
                          )}
                        </div>
                        <div className="flex gap-2 shrink-0">
                          <button onClick={() => reviewTherapist(t.user_id, 'approved')} className="bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold px-4 py-2.5 rounded-xl transition-all">
                            Onayla
                          </button>
                          <button onClick={() => reviewTherapist(t.user_id, 'rejected')} className="bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 text-sm font-bold px-4 py-2.5 rounded-xl transition-all">
                            Reddet
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </main>
        </div>
      </div>
    );
  }

  // --- DANIŞAN PORTAL PANELİ ---
  if (currentPage === 'client_dashboard') {
    const completedCount = clientHomework.filter(h => h.done).length;
    const totalCount = clientHomework.length;
    const progressPercent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
    const myAppointments = appointments.filter(a => a.user_id === authUser?.id);
    const todayStr = new Date().toISOString().split('T')[0];
    const timeSlots = ['09:00', '10:00', '11:00', '12:00', '14:00', '15:00', '16:00', '17:00'];
    const statusBadge = (s) => s === 'pending' ? 'bg-amber-50 text-amber-700 border border-amber-200' : s === 'confirmed' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-rose-50 text-rose-600 border border-rose-200';
    const statusLabel = (s) => s === 'pending' ? 'Beklemede' : s === 'confirmed' ? 'Onaylandı' : 'İptal Edildi';

    // Takvim yardımcıları
    const monthNames = ['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık'];
    const dayNamesShort = ['Pzt','Sal','Çar','Per','Cum','Cmt','Paz'];
    const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
    const rawFirst = new Date(calYear, calMonth, 1).getDay();
    const firstDayAdj = rawFirst === 0 ? 6 : rawFirst - 1;
    const calDays = [...Array(firstDayAdj).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => i + 1)];
    const aptByDate = myAppointments.reduce((acc, a) => { acc[a.date] = [...(acc[a.date] || []), a]; return acc; }, {});
    const selectedApts = aptByDate[calSelectedDate] || [];
    const prevMonth = () => { if (calMonth === 0) { setCalMonth(11); setCalYear(y => y - 1); } else setCalMonth(m => m - 1); };
    const nextMonth = () => { if (calMonth === 11) { setCalMonth(0); setCalYear(y => y + 1); } else setCalMonth(m => m + 1); };

    const navItems = [
      { key: 'overview', icon: Home, label: 'Ana Sayfa' },
      { key: 'calendar', icon: Calendar, label: 'Seans Takvimi' },
      { key: 'appointments', icon: Plus, label: 'Randevu Al' },
      { key: 'messages', icon: MessageSquare, label: 'Mesajlar' },
    ];
    const bottomNavItems = [
      { key: 'settings', icon: Settings, label: 'Ayarlar' },
      { key: 'support', icon: MessageSquare, label: 'Destek' },
    ];

    return (
      <div className="min-h-screen bg-gray-50 flex flex-col md:flex-row font-sans relative">
        {/* MOBİL ÜST BAR */}
        <div className="md:hidden flex items-center justify-between px-4 py-3 bg-white border-b border-gray-100">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setSidebarOpen(true)}
              className="p-2 -ml-2 text-slate-500 hover:text-slate-800 transition-all"
              aria-label="Menü"
            >
              <Menu className="w-5 h-5" />
            </button>
            <img src="/logo.png" alt="Bengisu-AI" className="h-7 w-auto object-contain" />
            <span className="font-black text-slate-900 text-sm">Bengisu<span className="text-violet-700">-AI</span></span>
          </div>
        </div>

        {sidebarOpen && (
          <div className="fixed inset-0 bg-black/40 z-30 md:hidden" onClick={() => setSidebarOpen(false)} />
        )}

        {/* SOL SİDEBAR */}
        <aside className={`w-56 bg-white border-r border-gray-100 flex flex-col shrink-0 min-h-screen fixed md:static inset-y-0 left-0 z-40 transition-transform duration-300 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} md:translate-x-0`}>
          {/* Logo */}
          <div className="px-5 py-5 border-b border-gray-100 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <img src="/logo.png" alt="Bengisu-AI" className="h-8 w-auto object-contain" />
              <div>
                <span className="font-black text-slate-900 text-sm">Bengisu<span className="text-violet-700">-AI</span></span>
                <p className="text-[9px] text-slate-400 font-medium leading-none">#AnlaşılmakİyiGelecek</p>
              </div>
            </div>
            <button onClick={() => setSidebarOpen(false)} className="md:hidden p-1.5 text-gray-400 hover:text-gray-700 transition-all" aria-label="Kapat">
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Arama */}
          <div className="px-4 py-3 border-b border-gray-100">
            <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-xl px-3 py-2">
              <Search className="w-3.5 h-3.5 text-gray-400 shrink-0" />
              <input className="bg-transparent text-xs text-gray-500 placeholder-gray-400 outline-none w-full" placeholder="Ara" />
            </div>
          </div>

          {/* Menü */}
          <nav className="flex-1 px-3 py-3 space-y-0.5">
            {navItems.map(item => (
              <button
                key={item.key}
                onClick={() => { item.key === 'appointments' ? navigateTo('therapist_list') : setClientTab(item.key); setSidebarOpen(false); }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                  clientTab === item.key
                    ? 'bg-violet-50 text-violet-700'
                    : 'text-gray-500 hover:bg-gray-50 hover:text-gray-800'
                }`}
              >
                <item.icon className={`w-4 h-4 shrink-0 ${clientTab === item.key ? 'text-violet-600' : 'text-gray-400'}`} />
                <span>{item.label}</span>
                {item.key === 'appointments' && myAppointments.filter(a => a.status === 'confirmed').length > 0 && (
                  <span className="ml-auto text-[10px] font-black bg-emerald-500 text-white rounded-full w-4 h-4 flex items-center justify-center">
                    {myAppointments.filter(a => a.status === 'confirmed').length}
                  </span>
                )}
              </button>
            ))}
          </nav>

          {/* Alt menü */}
          <div className="px-3 py-3 border-t border-gray-100 space-y-0.5">
            {bottomNavItems.map(item => (
              <button
                key={item.key}
                onClick={() => { setClientTab(item.key); setSidebarOpen(false); }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                  clientTab === item.key
                    ? 'bg-violet-50 text-violet-700'
                    : 'text-gray-500 hover:bg-gray-50 hover:text-gray-800'
                }`}
              >
                <item.icon className={`w-4 h-4 shrink-0 ${clientTab === item.key ? 'text-violet-600' : 'text-gray-400'}`} />
                <span>{item.label}</span>
              </button>
            ))}
          </div>

          {/* Kullanıcı */}
          <div className="px-4 py-3 border-t border-gray-100">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-violet-100 flex items-center justify-center text-violet-700 font-black text-sm shrink-0">
                {(clientProfile?.first_name || authUser?.user_metadata?.full_name || 'D').charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-800 truncate">
                  {clientProfile?.full_name || authUser?.user_metadata?.full_name || 'Danışan'}
                </p>
                <p className="text-[10px] text-slate-400">Danışan</p>
              </div>
              <button onClick={handleSignOut} className="ml-auto text-gray-400 hover:text-rose-500 transition-colors shrink-0" title="Çıkış Yap">
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </aside>

        {/* ANA İÇERİK */}
        <main className="flex-1 overflow-y-auto">

          {/* GENEL DURUM */}
          {clientTab === 'overview' && (
            <div className="p-8 max-w-5xl">
              <div className="mb-8">
                <h1 className="text-2xl font-black text-slate-900">Ana Sayfa</h1>
                <p className="text-sm text-slate-500 mt-0.5">Hoş geldiniz, {clientProfile?.first_name || authUser?.user_metadata?.full_name || 'Danışan'}</p>
              </div>

              {/* Aktif seans kartı */}
              <div className="bg-violet-700 rounded-3xl p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5 shadow-xl mb-8">
                <div className="text-white">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping"></span>
                    <h3 className="font-black text-lg">Aktif Seans Odası Hazır</h3>
                  </div>
                  <p className="text-violet-200 text-sm">Terapistiniz sizi bekliyor. Hazır olduğunuzda katılın.</p>
                </div>
                <button
                  onClick={() => {
                    const latest = myAppointments.find(a => a.status === 'confirmed');
                    if (latest) { setActiveSessionId(latest.id); navigateTo('hud'); }
                  }}
                  className="bg-white hover:bg-violet-50 text-violet-700 text-sm font-black px-6 py-3 rounded-2xl shadow-md transition-all flex items-center gap-2 shrink-0"
                >
                  <Video className="w-4 h-4" />
                  Seansa Bağlan
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Ödevler */}
                <div className="md:col-span-2 bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="font-black text-slate-900 text-base flex items-center gap-2">
                      <FileText className="w-4 h-4 text-violet-500" />
                      BDT Ödevlerim
                    </h2>
                    <span className="text-xs font-bold text-slate-400">
                      <span className="text-violet-600">{completedCount}</span>/{totalCount}
                    </span>
                  </div>
                  <div className="w-full bg-gray-100 rounded-full h-1.5 mb-5">
                    <div className="bg-violet-600 h-1.5 rounded-full transition-all duration-500" style={{ width: `${progressPercent}%` }}></div>
                  </div>
                  <div className="space-y-2.5">
                    {clientHomework.map(hw => (
                      <button
                        key={hw.id}
                        onClick={() => handleToggleHomework(hw.id)}
                        className={`w-full p-3.5 border rounded-xl text-sm text-left flex items-center justify-between transition-all ${hw.done ? 'bg-violet-50 border-violet-200 text-slate-400' : 'bg-white border-gray-200 text-slate-700 hover:border-violet-300'}`}
                      >
                        <span className={`font-medium ${hw.done ? 'line-through' : ''}`}>{hw.task}</span>
                        <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-all ${hw.done ? 'bg-violet-600 border-violet-600 text-white' : 'border-gray-300'}`}>
                          {hw.done && <Check className="w-3 h-3" />}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Terapist kartı */}
                <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm space-y-4">
                  <h2 className="font-black text-slate-900 text-base flex items-center gap-2">
                    <Bookmark className="w-4 h-4 text-violet-500" />
                    Terapistim
                  </h2>
                  <div className="flex items-center gap-3">
                    {renderTherapistAvatar(therapistProfile.title, therapistProfile.photoUrl, 'w-12 h-12', 'text-xl')}
                    <div>
                      <h4 className="font-bold text-sm text-slate-900">{therapistProfile.title}</h4>
                      <div className="flex items-center gap-1 mt-0.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                        <span className="text-xs text-emerald-600 font-semibold">Çevrimiçi</span>
                      </div>
                    </div>
                  </div>
                  <div className="space-y-2 text-xs pt-1 border-t border-gray-100">
                    <div className="flex justify-between"><span className="text-slate-400">Uzmanlık</span><span className="font-semibold text-slate-700 truncate max-w-[100px]">{therapistProfile.specialties}</span></div>
                    <div className="flex justify-between"><span className="text-slate-400">Seans Ücreti</span><span className="font-bold text-violet-600">{therapistProfile.sessionFee} TL</span></div>
                    <div className="flex justify-between"><span className="text-slate-400">Puan</span><span className="font-bold text-amber-500">★ {therapistProfile.rating}</span></div>
                  </div>
                  <button
                    onClick={() => navigateTo('therapist_list')}
                    className="w-full bg-violet-700 hover:bg-violet-800 text-white text-xs font-bold py-2.5 rounded-xl transition-all"
                  >
                    Terapist Bul
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* SEANS TAKVİMİ */}
          {clientTab === 'calendar' && (
            <div className="p-8">
              <div className="mb-6">
                <h1 className="text-2xl font-black text-slate-900">Seans Takvimi</h1>
                <p className="text-sm text-slate-500 mt-0.5">Onaylanan ve bekleyen randevularınız</p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Takvim */}
                <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
                  {/* Ay navigasyon */}
                  <div className="flex items-center justify-between mb-6">
                    <button onClick={prevMonth} className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100 transition-colors">
                      <ChevronLeft className="w-4 h-4 text-slate-600" />
                    </button>
                    <span className="font-black text-violet-700 text-base">{monthNames[calMonth]} {calYear}</span>
                    <button onClick={nextMonth} className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100 transition-colors">
                      <ChevronRight className="w-4 h-4 text-slate-600" />
                    </button>
                  </div>

                  {/* Gün başlıkları */}
                  <div className="grid grid-cols-7 mb-2">
                    {dayNamesShort.map(d => (
                      <div key={d} className="text-center text-xs font-bold text-slate-400 py-1">{d}</div>
                    ))}
                  </div>

                  {/* Günler */}
                  <div className="grid grid-cols-7 gap-0.5">
                    {calDays.map((day, i) => {
                      if (!day) return <div key={`e-${i}`} />;
                      const dateStr = `${calYear}-${String(calMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                      const hasApt = !!aptByDate[dateStr];
                      const isToday = dateStr === todayStr;
                      const isSelected = dateStr === calSelectedDate;
                      const aptStatus = hasApt ? aptByDate[dateStr][0].status : null;
                      return (
                        <button
                          key={day}
                          onClick={() => setCalSelectedDate(dateStr)}
                          className={`relative aspect-square flex flex-col items-center justify-center rounded-xl text-sm font-semibold transition-all ${
                            isSelected ? 'bg-violet-700 text-white' :
                            isToday ? 'border-2 border-violet-400 text-violet-700' :
                            'hover:bg-gray-50 text-slate-700'
                          }`}
                        >
                          {day}
                          {hasApt && (
                            <span className={`absolute bottom-1 w-1.5 h-1.5 rounded-full ${
                              aptStatus === 'confirmed' ? 'bg-emerald-500' :
                              aptStatus === 'pending' ? 'bg-amber-400' : 'bg-rose-400'
                            } ${isSelected ? 'bg-white/80' : ''}`} />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {/* Lejant */}
                  <div className="flex items-center gap-4 mt-4 pt-4 border-t border-gray-100 text-xs text-slate-500">
                    <div className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-emerald-500"></span> Onaylandı</div>
                    <div className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-amber-400"></span> Beklemede</div>
                    <div className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-rose-400"></span> İptal</div>
                  </div>
                </div>

                {/* Seçilen günün detayları */}
                <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
                  <h3 className="font-black text-slate-900 text-base mb-1">
                    {new Date(calSelectedDate + 'T12:00:00').toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', weekday: 'long' })}
                  </h3>

                  {selectedApts.length === 0 ? (
                    <div className="mt-4">
                      <div className="flex items-start gap-3 p-3 bg-gray-50 rounded-xl mb-5">
                        <Calendar className="w-4 h-4 text-violet-500 shrink-0 mt-0.5" />
                        <div>
                          <p className="text-xs font-bold text-slate-700">
                            {calSelectedDate === todayStr ? 'Bugün' : new Date(calSelectedDate + 'T12:00:00').toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' })}
                          </p>
                          <p className="text-xs text-slate-400">Bu gün için planlanmış seans yok.</p>
                        </div>
                      </div>

                      {/* Terapist önerisi */}
                      <div>
                        <div className="flex items-center justify-between mb-3">
                          <p className="text-sm font-black text-slate-800">Terapistim</p>
                          <button onClick={() => setClientTab('appointments')} className="text-xs text-violet-600 font-bold hover:underline">Randevu Al</button>
                        </div>
                        <div className="flex items-center gap-3 p-3 border border-gray-100 rounded-xl">
                          {renderTherapistAvatar(therapistProfile.title, therapistProfile.photoUrl, 'w-10 h-10', 'text-base')}
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-bold text-slate-900 truncate">{therapistProfile.title}</p>
                            <p className="text-xs text-slate-400">Uzman Klinik Psikolog</p>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <span className="text-amber-400 text-xs">★</span>
                            <span className="text-xs font-bold text-slate-700">{therapistProfile.rating}</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 mt-3">
                          <div className="flex items-center gap-1 text-xs text-emerald-600 font-semibold">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> Çevrimiçi
                          </div>
                        </div>
                        <button
                          onClick={() => { setNewAppointment({ ...newAppointment, date: calSelectedDate }); setClientTab('appointments'); }}
                          className="mt-4 w-full bg-violet-700 hover:bg-violet-800 text-white text-sm font-bold py-3 rounded-xl transition-all"
                        >
                          Bu Tarih için Randevu Al
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-4 space-y-3">
                      {selectedApts.map(apt => (
                        <div key={apt.id} className="border border-gray-100 rounded-xl p-4">
                          <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center gap-2 text-sm font-bold text-slate-800">
                              <Clock className="w-3.5 h-3.5 text-violet-500" />
                              {apt.time} · 50 dk
                            </div>
                            <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${statusBadge(apt.status)}`}>
                              {statusLabel(apt.status)}
                            </span>
                          </div>
                          <p className="text-xs text-slate-500 font-medium">{therapistProfile.title}</p>
                          {apt.notes && <p className="text-xs text-slate-400 mt-1 italic">"{apt.notes}"</p>}
                          {apt.status === 'confirmed' && (
                            <div className="mt-3 space-y-2">
                              {apt.payment_status !== 'paid' ? (
                                <button
                                  onClick={() => setPaymentModal(apt.id)}
                                  className="w-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold py-2.5 rounded-xl transition-all flex items-center justify-center gap-1.5"
                                >
                                  <DollarSign className="w-3.5 h-3.5" /> Ödeme Yap — {therapistProfile.sessionFee} TL
                                </button>
                              ) : (
                                <div className="flex items-center justify-center gap-1.5 text-xs text-emerald-600 font-bold py-1">
                                  <CheckCircle className="w-3.5 h-3.5" /> Ödeme Tamamlandı
                                </div>
                              )}
                              <button
                                onClick={() => { setActiveSessionId(apt.id); navigateTo('hud'); }}
                                className="w-full bg-violet-700 hover:bg-violet-800 text-white text-xs font-bold py-2.5 rounded-xl transition-all flex items-center justify-center gap-1.5"
                              >
                                <Video className="w-3.5 h-3.5" /> Seansa Bağlan
                              </button>
                              {canCancelAppointment(apt) ? (
                                <button
                                  onClick={() => cancelAppointment(apt.id)}
                                  className="w-full border border-rose-200 text-rose-500 hover:bg-rose-50 text-xs font-bold py-2 rounded-xl transition-all"
                                >
                                  Randevuyu İptal Et
                                </button>
                              ) : (
                                <p className="text-[10px] text-slate-400 text-center py-1">Seans saatine 24 saatten az kaldığı için iptal edilemez</p>
                              )}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Tüm randevular listesi */}
              {myAppointments.length > 0 && (
                <div className="mt-6 bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
                  <h3 className="font-black text-slate-900 text-base mb-4">Tüm Randevularım</h3>
                  <div className="space-y-2.5">
                    {myAppointments.map(apt => (
                      <div key={apt.id} className="flex items-center gap-4 p-3 rounded-xl hover:bg-gray-50 transition-all">
                        <div className="w-10 h-10 rounded-xl bg-gray-100 flex flex-col items-center justify-center shrink-0">
                          <span className="text-[9px] font-black text-slate-500 uppercase">{new Date(apt.date + 'T12:00:00').toLocaleDateString('tr-TR', { month: 'short' })}</span>
                          <span className="text-sm font-black text-slate-800 leading-none">{new Date(apt.date + 'T12:00:00').getDate()}</span>
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-bold text-slate-800">{new Date(apt.date + 'T12:00:00').toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
                          <p className="text-xs text-slate-400">{apt.time} · 50 dk</p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${statusBadge(apt.status)}`}>{statusLabel(apt.status)}</span>
                          {canCancelAppointment(apt) && (
                            <button
                              onClick={() => cancelAppointment(apt.id)}
                              className="text-xs font-bold text-rose-500 hover:text-rose-700 border border-rose-200 hover:bg-rose-50 px-2.5 py-1 rounded-full transition-all"
                            >
                              İptal
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* RANDEVU AL */}
          {clientTab === 'appointments' && (
            <div className="p-8 max-w-2xl">
              <div className="mb-6">
                <h1 className="text-2xl font-black text-slate-900">Randevu Al</h1>
                <p className="text-sm text-slate-500 mt-0.5">Terapistinizle yeni bir seans randevusu talep edin</p>
              </div>

              <div className="bg-white border border-gray-100 rounded-2xl p-6 shadow-sm space-y-5">
                <div className="flex items-center gap-3 pb-4 border-b border-gray-100">
                  {renderTherapistAvatar(therapistProfile.title, therapistProfile.photoUrl, 'w-11 h-11', 'text-base')}
                  <div>
                    <p className="font-bold text-sm text-slate-900">{therapistProfile.title}</p>
                    <p className="text-xs text-slate-400">Seans: {therapistProfile.sessionFee} TL · 50 dakika</p>
                  </div>
                </div>

                {bookingSuccess && (
                  <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center gap-2 text-emerald-800 text-sm font-semibold">
                    <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                    Randevu talebiniz iletildi! Terapistiniz onayladığında bildirim alacaksınız.
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1.5">Tarih</label>
                    <input
                      type="date"
                      min={todayStr}
                      value={newAppointment.date}
                      onChange={(e) => setNewAppointment({ ...newAppointment, date: e.target.value })}
                      className="w-full px-3 py-2.5 text-sm border border-gray-200 bg-gray-50 rounded-xl focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:bg-white transition-all"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1.5">Saat</label>
                    <select
                      value={newAppointment.time}
                      onChange={(e) => setNewAppointment({ ...newAppointment, time: e.target.value })}
                      className="w-full px-3 py-2.5 text-sm border border-gray-200 bg-gray-50 rounded-xl focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:bg-white transition-all"
                    >
                      {timeSlots.map(t => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1.5">Not (İsteğe bağlı)</label>
                  <textarea
                    rows="2"
                    value={newAppointment.notes}
                    onChange={(e) => setNewAppointment({ ...newAppointment, notes: e.target.value })}
                    placeholder="Görüşmek istediğiniz konu veya ek bilgi..."
                    className="w-full px-3 py-2.5 text-sm border border-gray-200 bg-gray-50 rounded-xl focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:bg-white transition-all resize-none"
                  />
                </div>

                <button
                  onClick={bookAppointment}
                  disabled={!newAppointment.date || bookingLoading}
                  className="w-full bg-violet-700 hover:bg-violet-800 disabled:opacity-50 disabled:cursor-not-allowed text-white py-3 rounded-xl text-sm font-bold transition-all flex items-center justify-center gap-2"
                >
                  <Calendar className="w-4 h-4" />
                  {bookingLoading ? 'Gönderiliyor...' : 'Randevu Talebi Gönder'}
                </button>
              </div>

              {myAppointments.length > 0 && (
                <div className="mt-6 bg-white border border-gray-100 rounded-2xl p-6 shadow-sm">
                  <h3 className="font-black text-slate-900 text-base mb-4">Randevularım</h3>
                  <div className="space-y-2.5">
                    {myAppointments.map(apt => (
                      <div key={apt.id} className="flex items-center gap-4 p-3 rounded-xl border border-gray-100">
                        <div className="w-10 h-10 rounded-xl bg-gray-100 flex flex-col items-center justify-center shrink-0">
                          <span className="text-[9px] font-black text-slate-500 uppercase">{new Date(apt.date + 'T12:00:00').toLocaleDateString('tr-TR', { month: 'short' })}</span>
                          <span className="text-sm font-black text-slate-800 leading-none">{new Date(apt.date + 'T12:00:00').getDate()}</span>
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-bold text-slate-800">{new Date(apt.date + 'T12:00:00').toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
                          <p className="text-xs text-slate-400">{apt.time} · {apt.notes && `"${apt.notes}"`}</p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          {apt.status === 'confirmed' && apt.payment_status !== 'paid' && (
                            <button
                              onClick={() => setPaymentModal(apt.id)}
                              className="text-xs font-bold px-3 py-1.5 rounded-full bg-emerald-600 text-white hover:bg-emerald-700 transition-all flex items-center gap-1"
                            >
                              <DollarSign className="w-3 h-3" /> Öde
                            </button>
                          )}
                          {apt.payment_status === 'paid' && (
                            <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">Ödendi</span>
                          )}
                          <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${statusBadge(apt.status)}`}>{statusLabel(apt.status)}</span>
                          {canCancelAppointment(apt) && (
                            <button
                              onClick={() => cancelAppointment(apt.id)}
                              className="text-xs font-bold text-rose-500 hover:text-rose-700 border border-rose-200 hover:bg-rose-50 px-2.5 py-1 rounded-full transition-all"
                            >
                              İptal
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* MESAJLAR */}
          {clientTab === 'messages' && (() => {
            const myTherapistId = appointments.find(a => a.user_id === authUser?.id && a.status !== 'cancelled')?.therapist_id;
            return (
              <div className="p-8 max-w-2xl">
                <div className="mb-6">
                  <h1 className="text-2xl font-black text-slate-900">Mesajlar</h1>
                  <p className="text-sm text-slate-500 mt-0.5">Terapistinizle yazışmalarınız</p>
                </div>
                {!myTherapistId ? (
                  <div className="bg-white border border-gray-100 rounded-2xl p-12 flex flex-col items-center justify-center text-center shadow-sm">
                    <div className="w-14 h-14 bg-violet-100 rounded-2xl flex items-center justify-center mb-4">
                      <MessageSquare className="w-7 h-7 text-violet-600" />
                    </div>
                    <h3 className="font-black text-slate-800 text-base mb-1">Henüz mesaj yok</h3>
                    <p className="text-sm text-slate-400">Mesajlaşmak için önce bir terapistten randevu almalısın.</p>
                  </div>
                ) : (
                  <div className="bg-white border border-gray-100 rounded-2xl shadow-sm flex flex-col h-[520px]">
                    <div className="flex-1 overflow-y-auto p-5 space-y-3">
                      {chatLoading ? (
                        <p className="text-center text-sm text-slate-400">Yükleniyor...</p>
                      ) : chatMessages.length === 0 ? (
                        <p className="text-center text-sm text-slate-400">Henüz mesaj yok, ilk mesajı sen gönder.</p>
                      ) : chatMessages.map(m => (
                        <div key={m.id} className={`flex ${m.sender_id === authUser.id ? 'justify-end' : 'justify-start'}`}>
                          <div className={`max-w-[75%] px-4 py-2.5 rounded-2xl text-sm ${m.sender_id === authUser.id ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-700'}`}>
                            {m.body}
                          </div>
                        </div>
                      ))}
                    </div>
                    {chatSendError && (
                      <p className="px-4 pt-2 text-xs font-semibold text-rose-600">{chatSendError}</p>
                    )}
                    <div className="p-4 border-t border-slate-100 flex gap-2">
                      <input
                        type="text"
                        value={chatInput}
                        onChange={e => setChatInput(e.target.value)}
                        onKeyDown={e => { if (e.key === 'Enter') sendMessage(authUser.id, myTherapistId); }}
                        placeholder="Bir mesaj yaz..."
                        className="flex-1 px-4 py-2.5 text-sm border border-slate-200 bg-slate-50 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                      />
                      <button
                        onClick={() => sendMessage(authUser.id, myTherapistId)}
                        disabled={chatSending || !chatInput.trim()}
                        className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white px-5 py-2.5 rounded-xl text-sm font-bold transition-all"
                      >
                        Gönder
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })()}

          {/* AYARLAR */}
          {clientTab === 'settings' && (
            <div className="flex flex-col md:flex-row min-h-full">
              {/* Mobilde yatay kaydırılabilir çip şeridi */}
              <div className="md:hidden flex gap-2 overflow-x-auto px-4 py-3 border-b border-gray-100 bg-white">
                {[
                  { key: 'profile', label: 'Profil Bilgileri', icon: User },
                  { key: 'payment', label: 'Ödeme Hesabı', icon: DollarSign },
                  { key: 'membership', label: 'Üyelik', icon: Award },
                  { key: 'language', label: 'Uygulama Dili', icon: Globe },
                  { key: 'live_support', label: 'Canlı Destek', icon: MessageSquare },
                  { key: 'refer', label: 'Arkadaşına Öner', icon: UserPlus },
                  { key: 'privacy', label: 'Aydınlatma Metni', icon: FileText },
                  { key: 'terms', label: 'Kullanıcı Sözleşmesi', icon: FileText },
                  { key: 'about', label: 'Bengisu-AI Hakkında', icon: Brain },
                  { key: 'faq', label: 'Sıkça Sorulan Sorular', icon: MessageSquare },
                ].map(item => (
                  <button
                    key={item.key}
                    onClick={() => setSettingsTab(item.key)}
                    className={`shrink-0 flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold whitespace-nowrap transition-all ${
                      settingsTab === item.key
                        ? 'bg-violet-600 text-white'
                        : 'bg-gray-100 text-slate-600'
                    }`}
                  >
                    <item.icon className="w-3.5 h-3.5 shrink-0" />
                    {item.label}
                  </button>
                ))}
              </div>

              {/* Sol ayarlar menüsü (masaüstü) */}
              <div className="hidden md:flex md:flex-col w-52 shrink-0 border-r border-gray-100 bg-white py-6 px-3">
                {[
                  {
                    group: 'Ayarlar',
                    items: [
                      { key: 'profile', label: 'Profil Bilgileri', icon: User },
                      { key: 'payment', label: 'Ödeme Hesabı', icon: DollarSign },
                      { key: 'membership', label: 'Üyelik', icon: Award },
                    ]
                  },
                  {
                    group: 'Uygulama Ayarları',
                    items: [
                      { key: 'language', label: 'Uygulama Dili', icon: Globe },
                    ]
                  },
                  {
                    group: 'Destek Merkezi',
                    items: [
                      { key: 'live_support', label: 'Canlı Destek', icon: MessageSquare },
                    ]
                  },
                  {
                    group: 'Davet Et',
                    items: [
                      { key: 'refer', label: 'Arkadaşına Öner', icon: UserPlus },
                    ]
                  },
                  {
                    group: 'Yasal',
                    items: [
                      { key: 'privacy', label: 'Aydınlatma Metni', icon: FileText },
                      { key: 'terms', label: 'Kullanıcı Sözleşmesi', icon: FileText },
                      { key: 'about', label: 'Bengisu-AI Hakkında', icon: Brain },
                      { key: 'faq', label: 'Sıkça Sorulan Sorular', icon: MessageSquare },
                    ]
                  },
                ].map(section => (
                  <div key={section.group} className="mb-4">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-3 mb-1">{section.group}</p>
                    {section.items.map(item => (
                      <button
                        key={item.key}
                        onClick={() => setSettingsTab(item.key)}
                        className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm transition-all ${
                          settingsTab === item.key
                            ? 'bg-violet-50 text-violet-700 font-bold'
                            : 'text-slate-600 hover:bg-gray-50'
                        }`}
                      >
                        <item.icon className={`w-3.5 h-3.5 shrink-0 ${settingsTab === item.key ? 'text-violet-600' : 'text-slate-400'}`} />
                        <span className="text-xs">{item.label}</span>
                      </button>
                    ))}
                  </div>
                ))}

                <div className="mt-auto pt-4 border-t border-gray-100 px-3">
                  <button
                    onClick={handleSignOut}
                    className="w-full text-xs font-bold text-rose-500 hover:text-rose-700 py-2 text-left transition-colors"
                  >
                    Hesabımı Sil
                  </button>
                  <p className="text-[10px] text-slate-300 mt-3">Sürüm 1.0.0</p>
                  <p className="text-[10px] text-slate-300">© 2026 Bengisu-AI</p>
                </div>
              </div>

              {/* Sağ içerik */}
              <div className="flex-1 overflow-y-auto">
                {/* Başlık */}
                <div className="px-8 py-5 border-b border-gray-100 bg-white flex items-center justify-between">
                  <div>
                    <h1 className="text-lg font-black text-slate-900">Genel Ayarlar</h1>
                    <p className="text-xs text-slate-400 mt-0.5">Uygulama ile ilgili temel ayarları bu ekranda yapabilirsin.</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center">
                      <span className="text-xs font-bold text-slate-600">C</span>
                    </div>
                  </div>
                </div>

                <div className="p-8">

                  {/* PROFİL BİLGİLERİ */}
                  {settingsTab === 'profile' && (
                    <div>
                      <div className="flex items-center justify-between mb-6">
                        <h2 className="text-base font-black text-slate-800">Profil Bilgileri</h2>
                        <button
                          onClick={saveClientProfile}
                          disabled={profileSaving}
                          className="bg-violet-700 hover:bg-violet-800 text-white text-sm font-bold px-6 py-2 rounded-xl transition-all disabled:opacity-60 flex items-center gap-2"
                        >
                          {profileSaving ? 'Kaydediliyor...' : profileSaved ? '✓ Kaydedildi' : 'Kaydet'}
                        </button>
                      </div>
                      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                        <div className="lg:col-span-2 space-y-5">
                          <h3 className="text-sm font-black text-slate-700">Profil Bilgileri</h3>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                              <label className="text-xs text-slate-500 block mb-1.5">İsim</label>
                              <input value={clientProfileForm.first_name} onChange={e => setClientProfileForm(f => ({ ...f, first_name: e.target.value }))} className="w-full px-3 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-violet-400/20 transition-all" />
                            </div>
                            <div>
                              <label className="text-xs text-slate-500 block mb-1.5">Soyisim</label>
                              <input value={clientProfileForm.last_name} onChange={e => setClientProfileForm(f => ({ ...f, last_name: e.target.value }))} className="w-full px-3 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-violet-400/20 transition-all" />
                            </div>
                          </div>
                          <p className="text-xs text-slate-400 -mt-2">Lütfen bilgileri latin alfabesi ile girin.</p>
                          <div>
                            <label className="text-xs text-slate-500 block mb-1.5">E-posta</label>
                            <input value={clientProfileForm.email} type="email" className="w-full px-3 py-2.5 text-sm border border-gray-200 rounded-xl bg-gray-50 text-slate-400 cursor-not-allowed" readOnly />
                          </div>
                          <div>
                            <label className="text-xs text-slate-500 block mb-1.5">Telefon Numarası</label>
                            <div className="flex gap-2">
                              <div className="flex items-center gap-1 px-3 py-2.5 border border-gray-200 rounded-xl bg-white text-sm font-semibold text-slate-700 shrink-0">
                                +90 <ChevronRight className="w-3 h-3 text-slate-400 rotate-90" />
                              </div>
                              <input value={clientProfileForm.phone} onChange={e => setClientProfileForm(f => ({ ...f, phone: e.target.value }))} className="flex-1 px-3 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-violet-400/20 transition-all" placeholder="555 000 00 00" />
                            </div>
                          </div>
                          <div>
                            <label className="text-xs text-slate-500 block mb-1.5">Cinsiyet</label>
                            <div className="relative">
                              <select value={clientProfileForm.gender} onChange={e => setClientProfileForm(f => ({ ...f, gender: e.target.value }))} className="w-full px-3 py-2.5 text-sm border border-gray-200 rounded-xl appearance-none bg-white focus:outline-none focus:ring-2 focus:ring-violet-400/20 text-slate-700">
                                <option value="">Cinsiyet Seçiniz</option>
                                <option>Kadın</option>
                                <option>Erkek</option>
                                <option>Belirtmek İstemiyorum</option>
                              </select>
                              <ChevronRight className="absolute right-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 rotate-90 pointer-events-none" />
                            </div>
                          </div>
                          <div>
                            <label className="text-xs text-slate-500 block mb-1.5">Doğum Günü</label>
                            <input type="date" value={clientProfileForm.birth_date} onChange={e => setClientProfileForm(f => ({ ...f, birth_date: e.target.value }))} className="w-full px-3 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-violet-400/20 transition-all" />
                          </div>
                        </div>

                        <div>
                          <h3 className="text-sm font-black text-slate-700 mb-4">Profil Resmi</h3>
                          <div className="flex items-center gap-4 mb-4">
                            <div className="w-16 h-16 rounded-full bg-gray-200 flex items-center justify-center shrink-0">
                              <User className="w-8 h-8 text-gray-400" />
                            </div>
                            <div>
                              <p className="text-sm font-bold text-slate-800">Profil Resmini Değiştir</p>
                              <div className="flex gap-3 mt-1">
                                <button className="text-xs text-slate-400 hover:text-slate-600">Sil</button>
                                <button className="text-xs text-violet-600 font-semibold hover:text-violet-800">Güncelle</button>
                              </div>
                            </div>
                          </div>
                          <div className="border-2 border-dashed border-gray-200 rounded-2xl p-6 flex flex-col items-center justify-center text-center bg-gray-50 cursor-pointer hover:border-violet-300 transition-colors">
                            <div className="w-8 h-8 bg-violet-100 rounded-xl flex items-center justify-center mb-2">
                              <Globe className="w-4 h-4 text-violet-500" />
                            </div>
                            <p className="text-xs font-semibold text-slate-600">Yüklemek için tıklayın</p>
                            <p className="text-[10px] text-slate-400 mt-0.5">veya sürükleyip bırakın</p>
                            <p className="text-[10px] text-slate-400 mt-1">SVG, PNG ya da JPG</p>
                            <p className="text-[10px] text-slate-400">(Min. 400×400px)</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* ÖDEME HESABI */}
                  {settingsTab === 'payment' && (
                    <div>
                      <div className="flex items-center justify-between mb-6">
                        <h2 className="text-base font-black text-slate-800">Ödeme Hesabı</h2>
                        <button className="flex items-center gap-1.5 bg-violet-700 hover:bg-violet-800 text-white text-sm font-bold px-5 py-2 rounded-xl transition-all">
                          <Plus className="w-4 h-4" /> Yeni Kart Ekle
                        </button>
                      </div>
                      <h3 className="text-sm font-bold text-slate-700 mb-3">Kredi ve Banka Kartlarım</h3>
                      <div className="bg-white border border-gray-200 rounded-2xl divide-y divide-gray-100">
                        <div className="flex items-center gap-4 p-4">
                          <div className="w-12 h-8 bg-gray-100 rounded-lg border border-gray-200 flex items-center justify-center shrink-0">
                            <DollarSign className="w-4 h-4 text-gray-400" />
                          </div>
                          <div className="flex-1">
                            <p className="text-sm font-bold text-slate-800">Canan Öz</p>
                            <p className="text-xs text-slate-400">•••• •••• •••• 4242</p>
                          </div>
                          <button className="text-xs text-slate-400 hover:text-rose-500 font-semibold transition-colors">Kartı Sil</button>
                        </div>
                      </div>
                      <p className="text-xs text-slate-400 mt-3">Ödeme bilgileriniz güvenli şekilde saklanmaktadır.</p>
                    </div>
                  )}

                  {/* ÜYELİK */}
                  {settingsTab === 'membership' && (
                    <div>
                      <h2 className="text-base font-black text-slate-800 mb-6">Üyelik</h2>
                      <div className="bg-gradient-to-br from-violet-600 to-purple-700 rounded-2xl p-6 text-white mb-6">
                        <div className="flex items-center gap-2 mb-1">
                          <Award className="w-5 h-5 text-amber-300" />
                          <span className="font-black text-lg">Temel Plan</span>
                        </div>
                        <p className="text-violet-200 text-sm">Mevcut üyelik planınız</p>
                        <div className="mt-4 flex items-center gap-2">
                          <span className="text-3xl font-black">Ücretsiz</span>
                        </div>
                      </div>
                      <div className="bg-white border border-gray-100 rounded-2xl p-5 space-y-3">
                        {['Sınırsız mesajlaşma', 'Aylık 1 ücretsiz seans', 'Seans geçmişi', 'Danışan portalı'].map((f, i) => (
                          <div key={i} className="flex items-center gap-2 text-sm text-slate-700">
                            <CheckCircle className="w-4 h-4 text-emerald-500 shrink-0" /> {f}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* UYGULAMA DİLİ */}
                  {settingsTab === 'language' && (
                    <div>
                      <div className="flex items-center justify-between mb-6">
                        <h2 className="text-base font-black text-slate-800">Uygulama Ayarları</h2>
                        <button className="bg-violet-700 hover:bg-violet-800 text-white text-sm font-bold px-6 py-2 rounded-xl transition-all">Kaydet</button>
                      </div>
                      <h3 className="text-sm font-bold text-slate-700 mb-3">Uygulama Dilini Seç</h3>
                      <div className="bg-white border border-gray-200 rounded-2xl divide-y divide-gray-100">
                        {[
                          { code: 'tr', label: 'Türkçe', selected: true },
                          { code: 'en', label: 'English', selected: false },
                          { code: 'de', label: 'Deutsch', selected: false },
                        ].map((lang) => (
                          <div key={lang.code} className="flex items-center justify-between px-5 py-3.5 hover:bg-gray-50 cursor-pointer transition-colors">
                            <span className="text-sm font-medium text-slate-800">{lang.label}</span>
                            {lang.selected && (
                              <div className="w-5 h-5 rounded-full bg-violet-700 flex items-center justify-center">
                                <Check className="w-3 h-3 text-white" />
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* CANLI DESTEK */}
                  {settingsTab === 'live_support' && (
                    <div>
                      <h2 className="text-base font-black text-slate-800 mb-6">Canlı Destek</h2>
                      <div className="space-y-3 mb-6">
                        {[
                          { title: 'Randevu iptal etme', desc: 'Randevunuzu seans başlamadan en az 24 saat önce iptal edebilirsiniz.' },
                          { title: 'Terapist değiştirme', desc: 'Profil bölümünden farklı bir terapist talep edebilirsiniz.' },
                          { title: 'Teknik sorunlar', desc: 'Seans sırasında sorun yaşıyorsanız sayfayı yenileyin veya farklı bir tarayıcı deneyin.' },
                          { title: 'Ödeme ve fatura', desc: 'Ödeme hesabınıza Ayarlar > Ödeme Hesabı bölümünden ulaşabilirsiniz.' },
                        ].map((faq, i) => (
                          <div key={i} className="bg-white border border-gray-100 rounded-xl p-4">
                            <h4 className="text-sm font-bold text-slate-800 mb-1">{faq.title}</h4>
                            <p className="text-xs text-slate-500 leading-relaxed">{faq.desc}</p>
                          </div>
                        ))}
                      </div>
                      <div className="bg-violet-50 border border-violet-200 rounded-2xl p-5">
                        <h3 className="text-sm font-black text-violet-800 mb-3">Bize Yazın</h3>
                        <textarea rows="3" placeholder="Mesajınızı yazın..." className="w-full px-3 py-2.5 text-sm border border-violet-200 bg-white rounded-xl focus:outline-none resize-none mb-3" />
                        <button className="w-full bg-violet-700 text-white text-sm font-bold py-2.5 rounded-xl hover:bg-violet-800 transition-all">Mesaj Gönder</button>
                      </div>
                    </div>
                  )}

                  {/* ARKADAŞINA ÖNER */}
                  {settingsTab === 'refer' && (
                    <div>
                      <h2 className="text-base font-black text-slate-800 mb-6">Arkadaşına Öner</h2>
                      <div className="bg-gradient-to-br from-violet-600 to-purple-700 rounded-2xl p-6 text-white mb-6 text-center">
                        <UserPlus className="w-10 h-10 text-violet-200 mx-auto mb-3" />
                        <h3 className="font-black text-lg mb-1">Arkadaşını Davet Et</h3>
                        <p className="text-violet-200 text-sm">Her başarılı davet için 1 ücretsiz seans kazanırsın.</p>
                      </div>
                      <div className="bg-white border border-gray-100 rounded-2xl p-5">
                        <p className="text-xs text-slate-500 mb-2">Davet linkin</p>
                        <div className="flex gap-2">
                          <input readOnly value="https://bengisu-ai.app/davet/canan-oz" className="flex-1 px-3 py-2.5 text-xs border border-gray-200 bg-gray-50 rounded-xl text-slate-500" />
                          <button className="px-4 py-2.5 bg-violet-700 text-white text-xs font-bold rounded-xl hover:bg-violet-800 transition-all">Kopyala</button>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* AYDINLATMA METNİ */}
                  {settingsTab === 'privacy' && (
                    <div>
                      <div className="flex items-center justify-between mb-6">
                        <h2 className="text-base font-black text-slate-800">Gizlilik & KVKK</h2>
                        <span className="text-xs text-slate-400">Son güncelleme: Temmuz 2026</span>
                      </div>

                      {/* Özet kartlar */}
                      <div className="grid grid-cols-1 gap-3 mb-6">
                        {[
                          { icon: '🔒', title: 'Verileriniz güvende', desc: 'Tüm veriler TLS 1.3 şifrelemesi ve KVKK uyumlu altyapıda korunur.' },
                          { icon: '🧠', title: 'Özel nitelikli veriler', desc: 'Psikolojik ve sağlık verileriniz yalnızca açık rızanıza dayanılarak, terapistinizle paylaşılır.' },
                          { icon: '💳', title: 'Ödeme güvenliği', desc: 'Kart bilgileriniz Bengisu-AI sistemlerinde saklanmaz; PCI-DSS uyumlu Stripe altyapısında işlenir.' },
                          { icon: '✋', title: 'Haklarınız', desc: 'Verilerinize erişim, düzeltme, silme ve itiraz haklarını dilediğiniz zaman kullanabilirsiniz.' },
                        ].map((c, i) => (
                          <div key={i} className="flex items-start gap-4 p-4 bg-slate-50 rounded-xl border border-gray-100">
                            <span className="text-xl shrink-0">{c.icon}</span>
                            <div>
                              <p className="text-sm font-bold text-slate-800 mb-0.5">{c.title}</p>
                              <p className="text-xs text-slate-500 leading-relaxed">{c.desc}</p>
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Tam metne git */}
                      <button
                        onClick={() => navigateTo('kvkk')}
                        className="w-full flex items-center justify-between px-5 py-4 bg-violet-50 hover:bg-violet-100 border border-violet-100 rounded-xl transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 bg-violet-100 rounded-lg flex items-center justify-center">
                            <Shield className="w-4 h-4 text-violet-600" />
                          </div>
                          <div className="text-left">
                            <p className="text-sm font-bold text-violet-800">KVKK Aydınlatma Metnini Oku</p>
                            <p className="text-xs text-violet-500">6698 sayılı Kanun kapsamında tam metin</p>
                          </div>
                        </div>
                        <ChevronRight className="w-4 h-4 text-violet-400" />
                      </button>

                      {/* Veri silme talebi */}
                      <div className="mt-4 p-4 border border-rose-100 rounded-xl bg-rose-50">
                        <p className="text-sm font-bold text-rose-700 mb-1">Verilerimi Sil</p>
                        <p className="text-xs text-rose-500 leading-relaxed mb-3">
                          Hesabınızı ve tüm kişisel verilerinizi silmek için destek ekibimize yazabilirsiniz. Yasal zorunluluk olmadıkça veriler 30 gün içinde kalıcı olarak silinir.
                        </p>
                        <a href="mailto:veri@bengisu-ai.com" className="text-xs font-bold text-rose-600 hover:underline">
                          veri@bengisu-ai.com →
                        </a>
                      </div>
                    </div>
                  )}

                  {/* KULLANICI SÖZLEŞMESİ */}
                  {settingsTab === 'terms' && (
                    <div>
                      <h2 className="text-base font-black text-slate-800 mb-6">Kullanıcı Sözleşmesi</h2>
                      <div className="bg-white border border-gray-100 rounded-2xl p-6 text-sm text-slate-600 leading-relaxed space-y-4 max-h-[60vh] overflow-y-auto">
                        <h3 className="font-black text-slate-900">KULLANICI SÖZLEŞMESİ</h3>
                        <p><strong>2.1. Platform:</strong> Bengisu-AI uygulamasını ifade eder.</p>
                        <p><strong>2.2. Danışan:</strong> Platform'a üye olan kişidir.</p>
                        <p><strong>2.3. Danışman:</strong> Platform üzerinden kayıt sistemi ile gerekli profil bilgilerini doldurmuş, "Klinik Psikolog" unvanını haiz olup Bengisu-AI uygulaması aracılığıyla çevrimiçi ortamda danışanlara Danışmanlık Hizmeti vermek istediğini beyan etmiş kişidir.</p>
                        <h4 className="font-bold text-slate-800">3. SÖZLEŞMENİN KONUSU VE AMACI</h4>
                        <p><strong>3.1.</strong> İşbu Sözleşme'nin konusu; Danışan'ın Platform'a üye olması ile birlikte Bengisu-AI ve Danışan arasında kurulacak ilişkinin, Danışan'ın alabileceği Danışmanlık Hizmeti'nin ve Bengisu-AI'ın sağlayacağı Platform hizmetine ilişkin şartların ve Taraflar'ın hak ve yükümlülüklerinin belirlenmesidir.</p>
                        <p><strong>3.2.</strong> İşbu Sözleşme'nin amacı, acil durumlarda yüz yüze tedavi yerine çevrimiçi tedavi yöntemine başvurulmasını teşvik etmek veya sağlamak değildir.</p>
                        <h4 className="font-bold text-slate-800">4. SÖZLEŞMENİN SÜRESİ VE KAPSAMI</h4>
                        <p><strong>4.1.</strong> İşbu Sözleşme, Danışan'ın Platform'a üye olması ile birlikte uygulanmaya başlar ve üyelik kullanımı devam edildiği müddetçe yürürlükte kalır.</p>
                      </div>
                    </div>
                  )}

                  {/* HAKKINDA */}
                  {settingsTab === 'about' && (
                    <div>
                      <h2 className="text-base font-black text-slate-800 mb-6">Bengisu-AI Hakkında</h2>
                      <div className="bg-white border border-gray-100 rounded-2xl p-6 text-center mb-4">
                        <img src="/logo.png" alt="Bengisu-AI" className="h-16 w-auto object-contain mx-auto mb-3" />
                        <h3 className="font-black text-slate-900 text-lg">Bengisu-AI</h3>
                        <p className="text-xs text-violet-600 font-semibold">#AnlaşılmakİyiGelecek</p>
                        <p className="text-xs text-slate-400 mt-1">Sürüm 1.0.0</p>
                      </div>
                      <div className="bg-white border border-gray-100 rounded-2xl p-5 text-sm text-slate-600 leading-relaxed">
                        <p>Bengisu-AI, klinik psikologların seans verimliliğini artırmak ve danışanların iyileşme sürecini desteklemek için geliştirilmiş yapay zeka destekli bir terapi platformudur.</p>
                        <p className="mt-3">Gerçek zamanlı ses deşifre, DSM-5 semptom analizi ve güvenli bulut altyapısı ile her seans daha verimli ve anlamlı hale gelir.</p>
                      </div>
                    </div>
                  )}

                  {/* SSS */}
                  {settingsTab === 'faq' && (
                    <div>
                      <h2 className="text-base font-black text-slate-800 mb-6">Sıkça Sorulan Sorular</h2>
                      <div className="space-y-3">
                        {[
                          { q: 'Seans ne kadar sürer?', a: 'Standart bir seans 50 dakikadır. Terapistiniz ile farklı süre üzerinde de anlaşabilirsiniz.' },
                          { q: 'Randevumu nasıl iptal edebilirim?', a: 'Seans Takvimi bölümünden randevunuzu en az 24 saat önce iptal edebilirsiniz.' },
                          { q: 'Ödeme güvenli mi?', a: 'Tüm ödemeler şifreli bağlantı üzerinden gerçekleştirilir. Kart bilgileriniz sistemimizde saklanmaz.' },
                          { q: 'Terapistimi değiştirebilir miyim?', a: 'Evet, istediğiniz zaman farklı bir terapist ile çalışmaya başlayabilirsiniz.' },
                          { q: 'Seans kaydediliyor mu?', a: 'Ses ve görüntü kayıtları saklanmaz. Yalnızca yazılı transkriptler güvenli şekilde arşivlenir.' },
                        ].map((item, i) => (
                          <div key={i} className="bg-white border border-gray-100 rounded-xl p-4">
                            <h4 className="text-sm font-bold text-slate-800 mb-1.5">{item.q}</h4>
                            <p className="text-xs text-slate-500 leading-relaxed">{item.a}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                </div>
              </div>
            </div>
          )}

          {/* DESTEK */}
          {clientTab === 'support' && (
            <div className="p-8 max-w-2xl">
              <div className="mb-6">
                <h1 className="text-2xl font-black text-slate-900">Destek</h1>
                <p className="text-sm text-slate-500 mt-0.5">Size nasıl yardımcı olabiliriz?</p>
              </div>
              <div className="space-y-4">
                {[
                  { title: 'Randevu iptal etme', desc: 'Randevunuzu en az 24 saat önce iptal edebilirsiniz.' },
                  { title: 'Terapist değiştirme', desc: 'Ayarlar bölümünden farklı bir terapist talep edebilirsiniz.' },
                  { title: 'Teknik sorunlar', desc: 'Seans sırasında sorun yaşıyorsanız sayfayı yenileyin.' },
                  { title: 'Ödeme ve fatura', desc: 'Fatura bilgilerinize Ayarlar > Ödeme bölümünden ulaşabilirsiniz.' },
                ].map((faq, i) => (
                  <div key={i} className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm">
                    <h3 className="text-sm font-black text-slate-800 mb-1">{faq.title}</h3>
                    <p className="text-xs text-slate-500 leading-relaxed">{faq.desc}</p>
                  </div>
                ))}
                <div className="bg-violet-50 border border-violet-200 rounded-2xl p-5">
                  <h3 className="text-sm font-black text-violet-800 mb-2">Başka sorunuz var mı?</h3>
                  <textarea
                    rows="3"
                    placeholder="Mesajınızı yazın..."
                    className="w-full px-3 py-2.5 text-sm border border-violet-200 bg-white rounded-xl focus:outline-none focus:ring-2 focus:ring-violet-500/20 transition-all resize-none mb-3"
                  />
                  <button className="w-full bg-violet-700 hover:bg-violet-800 text-white text-sm font-bold py-2.5 rounded-xl transition-all">
                    Mesaj Gönder
                  </button>
                </div>
              </div>
            </div>
          )}
        </main>

        {/* ÖDEME MODALİ */}
        {paymentModal !== null && (() => {
          const apt = appointments.find(a => a.id === paymentModal);
          if (!apt) return null;
          return (
            <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
              <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden">
                {/* Başlık */}
                <div className="bg-violet-700 px-6 py-5 text-white">
                  <p className="text-xs font-bold text-violet-300 uppercase tracking-widest mb-1">Güvenli Ödeme</p>
                  <h2 className="text-xl font-black">Seans Ödemesi</h2>
                  <div className="flex items-center justify-between mt-3 text-sm">
                    <span className="text-violet-200">
                      {new Date(apt.date + 'T12:00:00').toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })} · {apt.time}
                    </span>
                    <span className="font-black text-white text-lg">{therapistProfile.sessionFee} TL</span>
                  </div>
                </div>

                <div className="p-6 space-y-4">
                  {/* Terapist bilgisi */}
                  <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl">
                    {renderTherapistAvatar(therapistProfile.title, therapistProfile.photoUrl, 'w-9 h-9', 'text-sm')}
                    <div>
                      <p className="text-sm font-bold text-slate-800">{therapistProfile.title}</p>
                      <p className="text-xs text-slate-400">Klinik Psikolog · 50 dakika</p>
                    </div>
                    <div className="ml-auto flex items-center gap-1">
                      <Shield className="w-3.5 h-3.5 text-emerald-500" />
                      <span className="text-xs text-emerald-600 font-semibold">Güvenli</span>
                    </div>
                  </div>

                  {/* Kart formu */}
                  <div>
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1.5">Kart Numarası</label>
                    <input
                      type="text"
                      maxLength="19"
                      placeholder="0000 0000 0000 0000"
                      className="w-full px-4 py-3 text-sm border border-gray-200 bg-gray-50 rounded-xl focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:bg-white transition-all font-mono tracking-widest"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1.5">Son Kullanma</label>
                      <input
                        type="text"
                        placeholder="AA/YY"
                        maxLength="5"
                        className="w-full px-4 py-3 text-sm border border-gray-200 bg-gray-50 rounded-xl focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:bg-white transition-all"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1.5">CVV</label>
                      <input
                        type="password"
                        placeholder="•••"
                        maxLength="3"
                        className="w-full px-4 py-3 text-sm border border-gray-200 bg-gray-50 rounded-xl focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:bg-white transition-all"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1.5">Kart Üzerindeki İsim</label>
                    <input
                      type="text"
                      placeholder="AD SOYAD"
                      className="w-full px-4 py-3 text-sm border border-gray-200 bg-gray-50 rounded-xl focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:bg-white transition-all uppercase"
                    />
                  </div>

                  {/* Tutar */}
                  <div className="flex items-center justify-between py-3 border-t border-gray-100">
                    <span className="text-sm text-slate-500">Ödenecek tutar</span>
                    <span className="text-xl font-black text-slate-900">{therapistProfile.sessionFee} TL</span>
                  </div>

                  {/* Butonlar */}
                  <button
                    onClick={() => completePayment(paymentModal)}
                    disabled={paymentLoading}
                    className="w-full bg-violet-700 hover:bg-violet-800 disabled:opacity-60 text-white font-black py-3.5 rounded-xl transition-all flex items-center justify-center gap-2 text-sm"
                  >
                    {paymentLoading ? (
                      <span className="flex items-center gap-2"><span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin"></span> İşleniyor...</span>
                    ) : (
                      <><Shield className="w-4 h-4" /> {therapistProfile.sessionFee} TL Öde</>
                    )}
                  </button>
                  <button
                    onClick={() => setPaymentModal(null)}
                    className="w-full text-sm text-slate-400 hover:text-slate-600 font-semibold py-2 transition-colors"
                  >
                    İptal
                  </button>
                </div>
              </div>
            </div>
          );
        })()}
      </div>
    );
  }

  // --- ONBOARDING QUİZ ---
  if (currentPage === 'onboarding_quiz') {
    const q = QUIZ_QUESTIONS[quizStep];
    const isLast = quizStep === QUIZ_QUESTIONS.length - 1;

    const handleQuizSelect = (option) => {
      if (q.type === 'multi') {
        setQuizAnswers(prev => {
          const arr = prev.topics.includes(option)
            ? prev.topics.filter(t => t !== option)
            : [...prev.topics, option];
          return { ...prev, topics: arr };
        });
      } else {
        setQuizAnswers(prev => ({ ...prev, [q.id]: option }));
      }
    };

    const isSelected = (option) => q.type === 'multi'
      ? quizAnswers.topics.includes(option)
      : quizAnswers[q.id] === option;

    const canNext = q.type === 'multi' ? quizAnswers.topics.length > 0 : !!quizAnswers[q.id];

    const applyQuizFilters = () => {
      const genderMap = { 'Kadın Terapist': 'Kadın', 'Erkek Terapist': 'Erkek', 'Fark Etmez': '' };
      const budgetMap = { '500 - 900 TL': '900', '900 - 1200 TL': '1200', '1200 TL ve üzeri': '9999', 'Fark etmez': '' };
      setTherapistFilter({
        specialty: quizAnswers.topics[0] || '',
        gender: genderMap[quizAnswers.gender] || '',
        budget: budgetMap[quizAnswers.budget] || '',
      });
    };

    const handleNext = () => {
      if (isLast) {
        applyQuizFilters();
        localStorage.setItem('hasSeenQuiz', 'true');
        navigateTo('therapist_list');
      } else {
        setQuizStep(s => s + 1);
      }
    };

    const handleSkip = () => {
      setTherapistFilter({ specialty: '', gender: '', budget: '' });
      localStorage.setItem('hasSeenQuiz', 'true');
      navigateTo('therapist_list');
    };

    return (
      <div className="min-h-screen bg-[#f7f5f2] flex flex-col items-center justify-center p-6 font-sans">
        <div className="w-full max-w-lg">
          {/* Üst bar */}
          <div className="flex items-center justify-between mb-10">
            <div className="flex items-center gap-2.5">
              <img src="/logo.png" alt="logo" className="h-7 w-auto object-contain" />
              <span className="font-black text-slate-900 text-sm">Bengisu<span className="text-violet-700">-AI</span></span>
            </div>
            <button onClick={handleSkip} className="text-sm text-slate-400 hover:text-violet-700 font-semibold transition-colors">
              Atla →
            </button>
          </div>

          {/* Progress */}
          <div className="flex gap-1.5 mb-8">
            {QUIZ_QUESTIONS.map((_, i) => (
              <div key={i} className={`h-1 rounded-full flex-1 transition-all duration-300 ${i <= quizStep ? 'bg-violet-600' : 'bg-slate-200'}`} />
            ))}
          </div>

          {/* Soru */}
          <div className="mb-2">
            <p className="text-xs font-bold text-violet-500 uppercase tracking-widest mb-3">{quizStep + 1} / {QUIZ_QUESTIONS.length}</p>
            <h2 className="text-2xl font-black text-slate-900 leading-snug mb-1">{q.question}</h2>
            {q.subtitle && <p className="text-sm text-slate-400">{q.subtitle}</p>}
          </div>

          {/* Seçenekler */}
          <div className={`mt-7 ${q.type === 'multi' ? 'flex flex-wrap gap-2.5' : 'flex flex-col gap-3'}`}>
            {q.options.map(opt => (
              <button
                key={opt}
                onClick={() => handleQuizSelect(opt)}
                className={`transition-all font-semibold text-sm border-2 rounded-2xl ${
                  q.type === 'multi'
                    ? `px-4 py-2.5 ${isSelected(opt) ? 'bg-violet-600 border-violet-600 text-white shadow-md' : 'bg-white border-slate-200 text-slate-700 hover:border-violet-300'}`
                    : `w-full px-5 py-4 text-left flex items-center justify-between ${isSelected(opt) ? 'bg-violet-600 border-violet-600 text-white shadow-md' : 'bg-white border-slate-200 text-slate-700 hover:border-violet-300'}`
                }`}
              >
                <span>{opt}</span>
                {q.type === 'single' && isSelected(opt) && <Check className="w-4 h-4" />}
              </button>
            ))}
          </div>

          {/* Alt butonlar */}
          <div className="flex items-center justify-between mt-10">
            <button
              onClick={() => quizStep > 0 ? setQuizStep(s => s - 1) : handleSkip()}
              className="text-sm text-slate-400 hover:text-slate-700 font-semibold transition-colors"
            >
              {quizStep > 0 ? '← Geri' : 'Atla'}
            </button>
            <button
              onClick={handleNext}
              disabled={!canNext}
              className={`px-8 py-3 rounded-2xl font-black text-sm transition-all shadow-sm ${canNext ? 'bg-violet-700 hover:bg-violet-800 text-white' : 'bg-slate-100 text-slate-300 cursor-not-allowed'}`}
            >
              {isLast ? 'Terapist Bul' : 'İleri →'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // --- TERAPİST LİSTESİ ---
  if (currentPage === 'therapist_list') {
    const displayList = therapistList.length > 0 ? therapistList : MOCK_THERAPISTS;

    const filtered = displayList.filter(t => {
      if (therapistFilter.gender && t.gender !== therapistFilter.gender) return false;
      if (therapistFilter.specialty && !t.specialties.some(s => s.toLowerCase().includes(therapistFilter.specialty.toLowerCase()))) return false;
      if (therapistFilter.budget) {
        const max = Number(therapistFilter.budget);
        if (max < 9999 && t.fee > max) return false;
      }
      return true;
    });

    const hasActiveFilter = therapistFilter.gender || therapistFilter.specialty || therapistFilter.budget;

    return (
      <div className="min-h-screen bg-[#f7f5f2] font-sans">
        {/* Header */}
        <div className="bg-white border-b border-gray-100 sticky top-0 z-10">
          <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <button onClick={() => navigateTo('client_dashboard')} className="text-slate-400 hover:text-slate-700 transition-colors">
                <ChevronLeft className="w-5 h-5" />
              </button>
              <div>
                <h1 className="font-black text-slate-900 text-lg">Terapist Bul</h1>
                <p className="text-xs text-slate-400">{filtered.length} terapist listeleniyor</p>
              </div>
            </div>
            <button
              onClick={() => { setQuizStep(0); setQuizAnswers({ topics: [], experience: '', sessionType: '', gender: '', budget: '' }); localStorage.removeItem('hasSeenQuiz'); navigateTo('onboarding_quiz'); }}
              className="text-xs font-bold text-violet-600 hover:text-violet-800 bg-violet-50 px-3 py-2 rounded-xl transition-colors"
            >
              Anketi Yenile
            </button>
          </div>
        </div>

        <div className="max-w-5xl mx-auto px-6 py-6">
          {/* Filtreler */}
          <div className="bg-white rounded-2xl border border-gray-100 p-4 mb-6 shadow-sm">
            <div className="flex items-center gap-2 mb-3">
              <Sliders className="w-3.5 h-3.5 text-violet-500" />
              <span className="text-xs font-bold text-slate-600 uppercase tracking-wide">Filtreler</span>
              {hasActiveFilter && (
                <button onClick={() => setTherapistFilter({ specialty: '', gender: '', budget: '' })} className="ml-auto text-xs text-rose-500 font-semibold hover:text-rose-700">
                  Temizle
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {/* Cinsiyet */}
              {['Kadın', 'Erkek'].map(g => (
                <button key={g} onClick={() => setTherapistFilter(f => ({ ...f, gender: f.gender === g ? '' : g }))}
                  className={`text-xs font-semibold px-3 py-1.5 rounded-full border transition-all ${therapistFilter.gender === g ? 'bg-violet-600 border-violet-600 text-white' : 'bg-white border-gray-200 text-slate-600 hover:border-violet-300'}`}>
                  {g} Terapist
                </button>
              ))}
              <div className="w-px bg-gray-200 mx-1 self-stretch" />
              {/* Uzmanlık */}
              {['Anksiyete', 'Depresyon', 'İlişki Sorunları', 'Travma', 'Kişisel Gelişim'].map(s => (
                <button key={s} onClick={() => setTherapistFilter(f => ({ ...f, specialty: f.specialty === s ? '' : s }))}
                  className={`text-xs font-semibold px-3 py-1.5 rounded-full border transition-all ${therapistFilter.specialty === s ? 'bg-indigo-600 border-indigo-600 text-white' : 'bg-white border-gray-200 text-slate-600 hover:border-indigo-300'}`}>
                  {s}
                </button>
              ))}
              <div className="w-px bg-gray-200 mx-1 self-stretch" />
              {/* Bütçe */}
              {[{ label: '< 900 TL', val: '900' }, { label: '< 1200 TL', val: '1200' }].map(b => (
                <button key={b.val} onClick={() => setTherapistFilter(f => ({ ...f, budget: f.budget === b.val ? '' : b.val }))}
                  className={`text-xs font-semibold px-3 py-1.5 rounded-full border transition-all ${therapistFilter.budget === b.val ? 'bg-emerald-600 border-emerald-600 text-white' : 'bg-white border-gray-200 text-slate-600 hover:border-emerald-300'}`}>
                  {b.label}
                </button>
              ))}
            </div>
          </div>

          {/* Quiz özeti */}
          {quizAnswers.topics.length > 0 && (
            <div className="flex items-center gap-2 mb-4 flex-wrap">
              <span className="text-xs text-slate-400 font-medium">Anket sonuçlarına göre:</span>
              {quizAnswers.topics.map(t => (
                <span key={t} className="text-xs bg-violet-100 text-violet-700 font-bold px-2.5 py-1 rounded-full">{t}</span>
              ))}
            </div>
          )}

          {/* Terapist kartları */}
          {therapistListLoading ? (
            <div className="flex items-center justify-center py-20 text-slate-400 gap-3">
              <div className="w-5 h-5 border-2 border-violet-400 border-t-transparent rounded-full animate-spin" />
              <span className="text-sm font-medium">Terapistler yükleniyor...</span>
            </div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-16 text-slate-400">
              <Users className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p className="font-semibold">Bu filtreye uyan terapist bulunamadı.</p>
              <button onClick={() => setTherapistFilter({ specialty: '', gender: '', budget: '' })} className="mt-3 text-violet-600 text-sm font-bold hover:underline">Filtreleri temizle</button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filtered.map(t => (
                <div key={t.id} className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm hover:shadow-md hover:border-violet-200 transition-all">
                  <div className="flex items-start gap-4 mb-4">
                    {renderTherapistAvatar(t.name, t.profileData?.photoUrl, 'w-14 h-14', 'text-xl')}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-black text-slate-900 text-sm">{t.name}</h3>
                        {t.available && <span className="text-[10px] font-bold bg-emerald-50 text-emerald-600 border border-emerald-200 px-2 py-0.5 rounded-full">Müsait</span>}
                      </div>
                      <p className="text-xs text-slate-400 mt-0.5">{t.approach}</p>
                      <div className="flex items-center gap-3 mt-1.5">
                        <span className="text-xs font-bold text-amber-500">★ {t.rating}</span>
                        <span className="text-xs text-slate-400">({t.reviewCount} yorum)</span>
                        <span className="text-xs text-slate-300">·</span>
                        <span className="text-xs text-slate-400">{t.sessionCount} seans</span>
                      </div>
                    </div>
                  </div>

                  <p className="text-xs text-slate-500 mb-3 leading-relaxed line-clamp-2">{t.bio}</p>

                  <div className="flex flex-wrap gap-1.5 mb-4">
                    {t.specialties.map(s => (
                      <span key={s} className="text-[10px] font-semibold bg-slate-50 text-slate-500 border border-slate-100 px-2 py-0.5 rounded-full">{s}</span>
                    ))}
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-gray-50">
                    <div>
                      <span className="text-lg font-black text-violet-700">{t.fee} TL</span>
                      <span className="text-xs text-slate-400 font-medium"> / seans</span>
                      {t.available && <p className="text-[10px] text-emerald-500 font-semibold mt-0.5">İlk müsait: {t.nextSlot}</p>}
                    </div>
                    <button
                      onClick={() => {
                        setSelectedListTherapist(t);
                        setTherapistProfile({
                          title: t.name,
                          bio: t.bio,
                          specialties: t.specialties.join(', '),
                          sessionFee: t.fee,
                          rating: t.rating,
                          approach: t.approach,
                          gender: t.gender,
                          ...(t.profileData || {}),
                        });
                        navigateTo('therapist_profile');
                      }}
                      className="bg-violet-700 hover:bg-violet-800 text-white text-xs font-bold px-5 py-2.5 rounded-xl transition-all shadow-sm"
                    >
                      Profili Gör →
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  // --- TERAPİST PROFİL SAYFASI ---
  if (currentPage === 'therapist_profile') {
    // Listeden seçildiyse o terapistin verisini kullan, yoksa giriş yapan terapistin verisini
    const profileData = selectedListTherapist
      ? { title: selectedListTherapist.name, bio: selectedListTherapist.bio, specialties: selectedListTherapist.specialties.join(', '), sessionFee: selectedListTherapist.fee, rating: selectedListTherapist.rating, approach: selectedListTherapist.approach, ...(selectedListTherapist.profileData || {}) }
      : therapistProfile;

    const fee = Number(profileData.sessionFee) || 1000;
    const packages = [
      { key: 'single', label: 'Tek Seans', sessions: 1, price: fee, discountPrice: null, perSession: null },
      { key: '4x', label: '4 Seans', sessions: 4, price: fee * 4, discountPrice: Math.round(fee * 4 * 0.93), perSession: Math.round(fee * 0.93) },
      { key: '5x', label: '5 Seans', sessions: 5, price: fee * 5, discountPrice: Math.round(fee * 5 * 0.90), perSession: Math.round(fee * 0.90) },
      { key: '10x', label: '10 Seans', sessions: 10, price: fee * 10, discountPrice: Math.round(fee * 10 * 0.85), perSession: Math.round(fee * 0.85) },
    ];
    const specialtiesList = profileData.specialties
      ? (typeof profileData.specialties === 'string' ? profileData.specialties.split(',').map(s => s.trim()).filter(Boolean) : profileData.specialties)
      : ['Anksiyete', 'Panik Bozukluk', 'Depresyon', 'Bilişsel Davranışçı Terapi'];
    const nextConfirmed = appointments
      .filter(a => a.status === 'confirmed' && a.date >= new Date().toISOString().split('T')[0])
      .sort((a, b) => a.date.localeCompare(b.date))[0];

    // Takvim yardımcıları
    const trDayAbbr = ['PT', 'SA', 'ÇA', 'PE', 'CU', 'CT', 'PZ'];
    const getWeekDays = () => {
      const days = [];
      const base = new Date();
      base.setDate(base.getDate() + bookingWeekOffset * 8);
      for (let i = 0; i < 8; i++) {
        const d = new Date(base);
        d.setDate(base.getDate() + i);
        const dateStr = d.toISOString().split('T')[0];
        days.push({ dateStr, dayNum: d.getDate(), dayAbbr: trDayAbbr[d.getDay()] });
      }
      return days;
    };
    const weekDays = getWeekDays();
    const allTimeSlots = ['10:00','11:00','12:00','13:00','14:00','15:00','16:00','17:00','18:00','19:00','20:00','21:00','22:00','23:00'];
    const dayKeys = ['sunday','monday','tuesday','wednesday','thursday','friday','saturday'];
    const getAvailable = (dateStr) => {
      if (!dateStr) return [];
      const dow = new Date(dateStr + 'T12:00:00').getDay();
      const custom = profileData.weeklyAvailability?.[dayKeys[dow]];
      const base = custom !== undefined ? custom : ((dow === 0 || dow === 6) ? ['11:00','14:00','16:00'] : ['10:00','11:00','14:00','16:00','19:00']);
      // bookedSlotsForDate, bu tarih için ayrı bir useEffect + get_booked_slots RPC'siyle
      // (RLS altında başkasının randevusunu görmek için güvenli tek yol) yükleniyor.
      return base.filter(t => !bookedSlotsForDate.includes(t));
    };
    const availableSlots = getAvailable(selectedBookingDate || weekDays[0]?.dateStr);

    return (
      <div className="min-h-screen bg-gray-50 font-sans">
        {/* Header */}
        <div className="bg-white border-b border-gray-100 px-6 py-4 flex items-center justify-between sticky top-0 z-10">
          <div className="flex items-center gap-3">
            <button onClick={() => navigateTo('client_dashboard')} className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100 transition-colors">
              <ChevronLeft className="w-5 h-5 text-slate-600" />
            </button>
            <h1 className="font-black text-slate-900 text-base">Uzman Profili</h1>
          </div>
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-amber-100 flex items-center justify-center"><Award className="w-4 h-4 text-amber-500" /></div>
            <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center"><span className="text-xs font-bold text-slate-600">C</span></div>
          </div>
        </div>

        <div className="max-w-5xl mx-auto px-6 py-8 grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Sol - Terapist Bilgisi */}
          <div className="lg:col-span-2 space-y-4">
            {/* Kart */}
            <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
              <div className="flex items-start gap-4">
                {renderTherapistAvatar(therapistProfile.title, therapistProfile.photoUrl, 'w-16 h-16', 'text-2xl')}
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="font-black text-slate-900 text-lg">{therapistProfile.title}</h2>
                      <p className="text-sm text-slate-500">Uzman Klinik Psikolog</p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="font-black text-slate-900 text-lg">{therapistProfile.rating}</span>
                      <Star className="w-5 h-5 text-amber-400 fill-amber-400" />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Danışan Devamlılığı */}
            <div className="bg-emerald-50 border border-emerald-100 rounded-2xl px-5 py-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-emerald-500">💎</span>
                <span className="text-sm font-semibold text-slate-700">Danışan Devamlılığı: <strong>7.0</strong></span>
              </div>
              <div className="w-5 h-5 rounded-full bg-emerald-500 flex items-center justify-center text-white text-xs font-bold cursor-pointer">i</div>
            </div>

            {/* En Yakın Randevu */}
            {nextConfirmed ? (
              <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm space-y-1">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-slate-500">En Yakın Randevu Tarihi</span>
                  <span className="text-emerald-600 font-bold">
                    {nextConfirmed.date === new Date().toISOString().split('T')[0] ? 'Bugün' : 'Yakında'}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-slate-800">
                  <Calendar className="w-4 h-4 text-violet-500" />
                  <span className="font-bold">{new Date(nextConfirmed.date + 'T12:00:00').toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit', year: 'numeric' })}</span>
                  <span className="text-slate-400">·</span>
                  <span className="text-slate-500 text-sm">{new Date(nextConfirmed.date + 'T12:00:00').toLocaleDateString('tr-TR', { weekday: 'long' })}</span>
                  <span className="ml-auto font-bold">{nextConfirmed.time}</span>
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm flex items-center justify-between">
                <span className="text-sm text-slate-500">Henüz randevunuz yok</span>
                <button
                  onClick={() => { setSelectedPackage(packages[0]); setSelectedBookingDate(new Date().toISOString().split('T')[0]); setShowTimeModal(true); }}
                  className="text-sm text-violet-600 font-bold hover:underline"
                >Randevu Al</button>
              </div>
            )}

            {/* Uzman değiştir */}
            <div className="bg-white rounded-2xl border border-gray-100 p-4 shadow-sm flex items-center justify-between">
              <span className="text-sm text-slate-600">Uzmanı değiştirmek istiyor musun?</span>
              <button className="text-sm text-emerald-600 font-bold bg-emerald-50 hover:bg-emerald-100 px-3 py-1 rounded-xl transition-colors">Değiştir</button>
            </div>

            {/* Uzmanlık etiketleri */}
            <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
              <div className="flex flex-wrap gap-2">
                {specialtiesList.map((s, i) => (
                  <span key={i} className="px-3 py-1 text-xs border border-violet-200 text-violet-600 rounded-full font-medium">{s}</span>
                ))}
              </div>
            </div>

            {/* Uzman Hakkında accordion */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
              <button
                onClick={() => setBioOpen(o => !o)}
                className="w-full flex items-center justify-between px-5 py-4 text-sm font-bold text-slate-800 hover:bg-gray-50 transition-colors"
              >
                Uzman Hakkında
                <ChevronRight className={`w-4 h-4 text-slate-400 transition-transform ${bioOpen ? 'rotate-90' : ''}`} />
              </button>
              {bioOpen && (
                <div className="px-5 pb-5 text-sm text-slate-500 leading-relaxed border-t border-gray-100 pt-4">
                  {therapistProfile.bio || 'Uzman hakkında bilgi bulunmuyor.'}
                </div>
              )}
            </div>
          </div>

          {/* Sağ - Paketler */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm sticky top-20">
              <div className="px-5 py-4 border-b border-gray-100">
                <h3 className="font-black text-slate-900">Seanslar ve Paketler</h3>
              </div>
              <div className="divide-y divide-gray-100">
                {packages.map(pkg => (
                  <div key={pkg.key} className="px-5 py-4">
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-bold text-slate-800 text-sm">{pkg.label}</span>
                      <button
                        onClick={() => {
                          setSelectedPackage(pkg);
                          setSelectedBookingDate(new Date().toISOString().split('T')[0]);
                          setSelectedBookingTime('');
                          setShowTimeModal(true);
                        }}
                        className="bg-violet-700 hover:bg-violet-800 text-white text-xs font-bold px-4 py-1.5 rounded-full transition-all"
                      >
                        Seç
                      </button>
                    </div>
                    {pkg.discountPrice && (
                      <p className="text-xs text-slate-400 line-through">{pkg.price.toLocaleString('tr-TR')}.00₺</p>
                    )}
                    <p className="text-sm font-black text-slate-900">
                      {(pkg.discountPrice || pkg.price).toLocaleString('tr-TR')}.00₺
                      <span className="text-xs font-normal text-slate-400">/50dk</span>
                    </p>
                    {pkg.perSession && (
                      <p className="text-xs text-violet-600 font-semibold mt-0.5">Seans {pkg.perSession.toLocaleString('tr-TR')}₺</p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* SAAT SEÇİM MODALİ */}
        {showTimeModal && (
          <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden">
              {/* Modal başlık */}
              <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100">
                <h3 className="font-black text-slate-900 text-base">Randevu Saati Seçiniz</h3>
                <button onClick={() => setShowTimeModal(false)} className="w-7 h-7 flex items-center justify-center rounded-full hover:bg-gray-100 text-slate-500">✕</button>
              </div>

              <div className="px-6 py-5">
                {/* En yakın tarih bilgisi */}
                <div className="flex items-center justify-between mb-5">
                  <div>
                    <p className="text-xs text-slate-500 mb-0.5">En Yakın Randevu Tarihi</p>
                    <div className="flex items-center gap-1.5 text-sm font-semibold text-slate-700">
                      <Calendar className="w-3.5 h-3.5 text-violet-500" />
                      {selectedBookingDate && new Date(selectedBookingDate + 'T12:00:00').toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit', year: 'numeric' })}
                      {selectedBookingTime && <span className="ml-1">{selectedBookingTime}</span>}
                    </div>
                  </div>
                  {selectedBookingDate && selectedBookingTime && (
                    <button
                      onClick={() => { setShowTimeModal(false); navigateTo('checkout'); }}
                      className="bg-violet-700 hover:bg-violet-800 text-white text-sm font-bold px-5 py-2 rounded-xl transition-all"
                    >
                      Seç
                    </button>
                  )}
                </div>

                {/* Hafta navigasyonu */}
                <div className="flex items-center gap-1 mb-4">
                  <button
                    onClick={() => setBookingWeekOffset(o => Math.max(0, o - 1))}
                    disabled={bookingWeekOffset === 0}
                    className="w-7 h-7 flex items-center justify-center rounded-full hover:bg-gray-100 disabled:opacity-30 transition-colors shrink-0"
                  >
                    <ChevronLeft className="w-4 h-4 text-slate-600" />
                  </button>
                  <div className="flex-1 grid grid-cols-8 gap-0.5">
                    {weekDays.map(day => (
                      <button
                        key={day.dateStr}
                        onClick={() => { setSelectedBookingDate(day.dateStr); setSelectedBookingTime(''); }}
                        className={`flex flex-col items-center py-1.5 sm:py-2 px-0.5 sm:px-1 rounded-xl transition-all ${
                          selectedBookingDate === day.dateStr
                            ? 'bg-violet-700 text-white'
                            : 'hover:bg-gray-50 text-slate-600'
                        }`}
                      >
                        <span className="text-[8px] sm:text-[10px] font-bold">{day.dayAbbr}</span>
                        <span className="text-xs sm:text-sm font-black mt-0.5">{day.dayNum}</span>
                      </button>
                    ))}
                  </div>
                  <button
                    onClick={() => setBookingWeekOffset(o => o + 1)}
                    className="w-7 h-7 flex items-center justify-center rounded-full hover:bg-gray-100 transition-colors shrink-0"
                  >
                    <ChevronRight className="w-4 h-4 text-slate-600" />
                  </button>
                </div>

                {/* Seçili tarih */}
                {selectedBookingDate && (
                  <p className="text-center text-xs font-bold text-violet-700 mb-3">
                    {new Date(selectedBookingDate + 'T12:00:00').toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })}
                  </p>
                )}

                {/* Saat slotları */}
                <div className="grid grid-cols-3 gap-2">
                  {allTimeSlots.map(time => {
                    const avail = getAvailable(selectedBookingDate || weekDays[0]?.dateStr).includes(time);
                    const selected = selectedBookingTime === time;
                    return (
                      <button
                        key={time}
                        disabled={!avail}
                        onClick={() => setSelectedBookingTime(time)}
                        className={`py-2.5 rounded-xl text-sm font-semibold transition-all ${
                          selected
                            ? 'bg-teal-100 text-teal-700 border-2 border-teal-400'
                            : avail
                              ? 'bg-gray-50 border border-gray-200 text-slate-700 hover:border-violet-300'
                              : 'text-slate-300 cursor-not-allowed'
                        }`}
                      >
                        {time}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // --- ÖDEME SAYFASI ---
  if (currentPage === 'checkout') {
    const fee = Number(therapistProfile.sessionFee) || 1000;
    const totalPrice = selectedPackage
      ? (selectedPackage.discountPrice || selectedPackage.price)
      : fee;

    return (
      <div className="min-h-screen font-sans grid grid-cols-1 lg:grid-cols-2" style={{ backgroundColor: '#ece9f7' }}>
        {/* SOL - Randevu Detayları */}
        <div className="p-8 lg:p-12">
          <button
            onClick={() => navigateTo('therapist_profile')}
            className="flex items-center gap-2 mb-8"
          >
            <ChevronLeft className="w-4 h-4 text-slate-500" />
            <div className="flex items-center gap-1.5">
              <img src="/logo.png" alt="Bengisu-AI" className="h-6 w-auto object-contain" />
              <span className="font-black text-violet-700 text-sm">Bengisu-AI</span>
            </div>
          </button>

          <h2 className="font-black text-slate-900 text-xl mb-5">Randevu Detayları</h2>

          {/* Terapist kartı */}
          <div className="bg-white rounded-2xl p-4 mb-4 flex items-center gap-3 shadow-sm">
            {renderTherapistAvatar(therapistProfile.title, therapistProfile.photoUrl, 'w-14 h-14', 'text-xl')}
            <div>
              <p className="font-black text-slate-900">{therapistProfile.title}</p>
              <p className="text-xs text-slate-500">Uzman Klinik Psikolog</p>
            </div>
          </div>

          {/* Detaylar */}
          <div className="bg-white rounded-2xl p-5 mb-4 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm font-bold text-slate-700">Detaylar</span>
              <button
                onClick={() => { setShowTimeModal(true); navigateTo('therapist_profile'); }}
                className="text-xs text-violet-600 font-bold hover:underline"
              >Değiştir</button>
            </div>
            <div className="flex items-center gap-2 text-sm text-slate-700 mb-2">
              <Calendar className="w-3.5 h-3.5 text-violet-500" />
              <span className="font-semibold">
                {selectedBookingDate && new Date(selectedBookingDate + 'T12:00:00').toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric', weekday: 'long' })}
              </span>
              <span className="ml-auto font-bold">{selectedBookingTime}</span>
            </div>
            <div className="flex items-center gap-2 text-sm text-slate-500">
              <Globe className="w-3.5 h-3.5 text-violet-500" />
              <span>Seans Dili</span>
              <span className="ml-auto font-semibold text-slate-700">Türkçe</span>
            </div>
          </div>

          {/* İndirim Kuponu */}
          <div className="border-2 border-dashed border-violet-300 rounded-2xl p-5 mb-4">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-violet-500">🎁</span>
              <span className="text-sm font-black text-violet-700">İndirim Kuponunu Gir</span>
            </div>
            <p className="text-xs text-slate-500 mb-3">İndirim kuponunu girerek seansını indirimli şekilde kullan.</p>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="İndirim Kodunuzu Giriniz"
                value={checkoutDiscountCode}
                onChange={e => setCheckoutDiscountCode(e.target.value)}
                className="flex-1 px-3 py-2.5 text-sm border border-violet-200 bg-white rounded-xl focus:outline-none focus:ring-2 focus:ring-violet-300/40"
              />
              <button className="px-4 py-2.5 text-sm font-bold text-violet-600 hover:text-violet-800 transition-colors">Uygula</button>
            </div>
          </div>

          {/* Uyarı */}
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 mb-4">
            <div className="flex items-start gap-2">
              <span className="text-amber-500 shrink-0">ℹ</span>
              <div className="text-xs text-slate-600 leading-relaxed">
                <strong>Satın aldığınız her bir seans adeti için 14 gün kullanım süresi bulunmaktadır.</strong>
                <br />Örnek: 4'lü paket kullanım süresi 4×14 Gün = 56 Gün'dür.
              </div>
            </div>
          </div>

          {/* Seans Kuralları */}
          <div className="bg-white rounded-2xl p-5 shadow-sm">
            <h4 className="text-sm font-black text-slate-800 mb-3">Seans Kuralları</h4>
            <ul className="space-y-1.5 text-xs text-slate-500 leading-relaxed">
              <li>• Terapi seansı süresi 50 dakikadır.</li>
              <li>• Seans başlamadan en az 24 saat önce iptal bildirimi yapılmadığında seans ücreti iade edilmez.</li>
              <li>• Terapist, seansa 10 dakika geç kalındığında seansı iptal etme hakkını saklı tutar.</li>
              <li>• Teknik problemler nedeniyle bağlantı sağlanamadığı durumlarda seans yeniden planlanır.</li>
            </ul>
          </div>
        </div>

        {/* SAĞ - Ödeme */}
        <div className="bg-white p-8 lg:p-12">
          <h2 className="font-black text-slate-900 text-xl mb-5">Ödeme Yöntemi Seç</h2>

          {/* Ödeme tipi butonları */}
          <div className="grid grid-cols-2 gap-3 mb-6">
            <button
              onClick={() => setCheckoutPaymentType('card')}
              className={`p-4 border-2 rounded-xl text-sm font-semibold text-center transition-all flex flex-col items-center gap-2 ${
                checkoutPaymentType === 'card'
                  ? 'border-violet-500 bg-violet-50 text-violet-700'
                  : 'border-gray-200 text-slate-600 hover:border-gray-300'
              }`}
            >
              <span className="text-xl">💳</span>
              Kredi / Banka Kartı
            </button>
            <button
              onClick={() => setCheckoutPaymentType('stripe')}
              className={`p-4 border-2 rounded-xl text-sm font-semibold text-center transition-all flex flex-col items-center gap-2 ${
                checkoutPaymentType === 'stripe'
                  ? 'border-[#635BFF] bg-indigo-50 text-[#635BFF]'
                  : 'border-gray-200 text-slate-600 hover:border-gray-300'
              }`}
            >
              <svg viewBox="0 0 60 25" className="h-5 fill-current"><path d="M59.64 14.28h-8.06v-2.29c0-.86.42-1.69 1.6-1.69 1.18 0 1.59.83 1.59 1.69v.77h4.87v-.77C59.64 9.07 57.28 7 53.18 7c-4.1 0-6.47 2.07-6.47 5.99v1.29h-2.48v3.84h2.48v9.89h4.87v-9.89h4.06v-3.84zm-16.69 0h-4.87v13.73h4.87V14.28zm-2.44-7.55c-1.6 0-2.88 1.29-2.88 2.88s1.28 2.88 2.88 2.88c1.59 0 2.88-1.29 2.88-2.88s-1.29-2.88-2.88-2.88zm-8.19 7.55v1.93c-.93-1.34-2.57-2.18-4.64-2.18-3.96 0-7.1 3.21-7.1 7.25 0 4.04 3.14 7.25 7.1 7.25 2.07 0 3.71-.84 4.64-2.18v1.93h4.87V14.28h-4.87zm-3.82 10.07c-1.79 0-3.24-1.27-3.24-2.82 0-1.56 1.45-2.82 3.24-2.82s3.23 1.26 3.23 2.82c0 1.55-1.44 2.82-3.23 2.82zM11.68 7.27C7.58 7.27 5 9.34 5 13.26v1.02H2.52v3.84H5v9.89h4.87v-9.89h3.48v-3.84H9.87v-1.02c0-.86.41-1.43 1.58-1.43h1.9V7.27h-1.67z"/></svg>
              Stripe ile Öde
            </button>
          </div>

          {/* Stripe Payment Element — her iki seçenekte de göster */}
          {stripeLoading && (
            <div className="flex items-center justify-center py-10 text-slate-400 text-sm gap-2">
              <div className="w-4 h-4 border-2 border-violet-400 border-t-transparent rounded-full animate-spin" />
              Ödeme sistemi yükleniyor...
            </div>
          )}
          <div ref={paymentElementRef} className="mb-4" />
          {stripeError && (
            <div className="mb-4 p-3 bg-rose-50 border border-rose-200 text-rose-700 text-sm rounded-xl">
              {stripeError}
            </div>
          )}

          {/* Ücret */}
          <div className="flex items-center justify-between text-sm mb-5 py-3 border-t border-gray-100">
            <span className="text-slate-500">Seans Ücreti</span>
            <span className="font-black text-slate-900 text-base">{totalPrice.toLocaleString('tr-TR')}.00₺</span>
          </div>

          {/* Sözleşme onay */}
          <label className="flex items-start gap-3 mb-5 cursor-pointer">
            <input
              type="checkbox"
              checked={checkoutAgreed}
              onChange={e => setCheckoutAgreed(e.target.checked)}
              className="mt-0.5 accent-violet-700"
            />
            <span className="text-xs text-slate-500 leading-relaxed">
              <span className="text-violet-600 font-semibold cursor-pointer hover:underline">Mesafeli Satış Sözleşmesi</span>'ni okudum ve kabul ediyorum.
            </span>
          </label>

          {/* Ödeme Yap butonu */}
          <button
            onClick={checkoutBooking}
            disabled={!checkoutAgreed || bookingLoading}
            className={`w-full py-3.5 rounded-xl text-sm font-black transition-all ${
              checkoutAgreed && !bookingLoading
                ? 'bg-violet-700 hover:bg-violet-800 text-white shadow-lg'
                : 'bg-gray-200 text-gray-400 cursor-not-allowed'
            }`}
          >
            {bookingLoading ? 'İşleniyor...' : 'Ödeme Yap'}
          </button>

          {/* Güvenli ödeme */}
          <div className="mt-5 flex flex-col items-center gap-3">
            <div className="flex items-center gap-1.5 text-xs text-emerald-600 font-semibold">
              <Shield className="w-3.5 h-3.5" /> Güvenli Ödeme
            </div>
            <div className="flex items-center gap-3">
              {['iyzico', 'MC', 'VISA', 'AMEX', 'TROY'].map(logo => (
                <div key={logo} className="px-2 py-1 bg-gray-100 rounded text-[10px] font-black text-slate-500">{logo}</div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // --- SEANS ODASI HUD EKRANI ---
  if (currentPage === 'hud') {
    return (
      <div className="min-h-screen bg-[#020617] text-slate-100 flex flex-col font-sans antialiased overflow-y-auto lg:overflow-hidden select-none relative">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#0f172a_1px,transparent_1px),linear-gradient(to_bottom,#0f172a_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)] pointer-events-none opacity-40"></div>

        <div className="border-b border-slate-800/80 px-6 py-3.5 flex flex-wrap justify-between items-center gap-3 bg-slate-900/40 backdrop-blur-md z-10 relative">
          <div className="flex items-center gap-4">
            <button
              onClick={() => navigateTo(userRole === 'therapist' ? 'dashboard' : 'client_dashboard')}
              className="p-2 border border-slate-800 rounded-xl bg-slate-950 text-slate-400 hover:text-white hover:border-slate-700 transition-all shadow-lg"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2">
              <img src="/logo.png" alt="Bengisu-AI" className="h-6 w-auto object-contain" />
              <span className="font-black text-sm tracking-widest text-white uppercase bg-clip-text text-transparent bg-gradient-to-r from-white via-slate-200 to-slate-400">
                Bengisu-AI Live Engine
              </span>
            </div>
          </div>

          <div className="text-xs font-black text-indigo-400 bg-indigo-950/40 border border-indigo-100/10 px-4 py-2 rounded-xl backdrop-blur-sm uppercase tracking-wider">
            Kanal: <span className="text-white">{userRole === 'therapist' ? 'Terapist Konsolu' : 'Danışan Ekranı'}</span>
          </div>

          {userRole === 'therapist' ? (
            <button
              onClick={toggleListening}
              className={`px-5 py-2.5 rounded-xl text-xs font-black tracking-wide uppercase flex items-center gap-2 shadow-xl transition-all duration-300 ${isListening ? 'bg-rose-600 text-white animate-pulse shadow-rose-600/30 border border-rose-500' : 'bg-indigo-600 text-white shadow-indigo-600/30 hover:bg-indigo-500 border border-indigo-500'}`}
            >
              {isListening ? <MicOff className="w-4 h-4 animate-bounce" /> : <Mic className="w-4 h-4" />}
              {isListening ? "Deşifre Aktif" : "Sesi Deşifre Et"}
            </button>
          ) : (
            <div className="text-xs px-4 py-2 bg-slate-900/80 border border-slate-800 text-slate-400 font-extrabold uppercase tracking-widest rounded-xl flex items-center gap-2">
              <Radio className="w-3.5 h-3.5 text-emerald-400 animate-pulse" /> Seans Korumalı
            </div>
          )}
        </div>

        <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-5 p-5 overflow-y-auto lg:overflow-hidden relative z-10">
          <div className={`flex flex-col gap-4 lg:overflow-hidden min-w-0 relative ${userRole === 'therapist' ? 'lg:col-span-8' : 'lg:col-span-12'}`}>
            {cameraError && (
              <div className="p-4 bg-rose-950/50 border border-rose-900 text-rose-400 text-xs font-bold rounded-2xl flex items-center gap-2 backdrop-blur-md">
                <ShieldAlert className="w-4 h-4 shrink-0 text-rose-500" />
                <span>{cameraError}</span>
              </div>
            )}

            <div className="relative flex-1 rounded-[24px] overflow-hidden bg-slate-950 border border-slate-800/80 flex items-center justify-center shadow-2xl">
              <video ref={mainVideoRef} autoPlay playsInline className="w-full h-full object-cover transform -scale-x-100 bg-slate-950" />
              <div className="absolute bottom-5 left-5 bg-slate-950/80 backdrop-blur-md border border-slate-800 px-4 py-2 rounded-xl text-xs font-black tracking-wide shadow-xl">
                {userRole === 'therapist' ? 'Danışan: Canan Öz (Canlı Akış)' : `${therapistProfile.title} (Canlı)`}
              </div>
              <div className="absolute top-3 right-3 w-24 h-16 lg:top-5 lg:right-5 lg:w-56 lg:h-40 rounded-2xl overflow-hidden border-2 border-indigo-500 shadow-[0_0_15px_rgba(99,102,241,0.3)] bg-slate-950">
                <video ref={pipVideoRef} autoPlay playsInline muted className="w-full h-full object-cover transform -scale-x-100" />
                <div className="absolute bottom-2 left-2 bg-slate-950/80 border border-slate-800 px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider hidden lg:block">Siz</div>
              </div>
            </div>

            {userRole === 'therapist' ? (
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between px-1">
                  <span className="text-[10px] font-black tracking-widest uppercase text-slate-400">DSM-5 Örüntü Analizi (AI, tanı amaçlı değildir)</span>
                  <button
                    onClick={generateDsmAnalysis}
                    disabled={dsmLoading || transcripts.length < 2}
                    className="text-[10px] font-bold px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white transition-all shrink-0"
                  >
                    {dsmLoading ? 'Analiz Ediliyor...' : dsmSemptomlar.length > 0 ? 'Yenile' : 'Analiz Et'}
                  </button>
                </div>
                {dsmError && <p className="text-[10px] text-rose-400 px-1">{dsmError}</p>}
                {dsmSemptomlar.length === 0 ? (
                  <div className="h-28 bg-slate-900/60 border border-slate-800/80 rounded-2xl flex items-center justify-center text-center px-6">
                    <p className="text-xs text-slate-500 font-medium">
                      {transcripts.length < 2 ? 'Analiz için yeterli konuşma birikince burada görünecek.' : 'Seanstaki konuşmalardan örüntü analizi için "Analiz Et"e bas.'}
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:h-28">
                    {dsmSemptomlar.map(s => (
                      <div key={s.id} className="p-4 bg-slate-900/60 border border-slate-800/80 rounded-2xl flex flex-col justify-between shadow-xl backdrop-blur-sm">
                        <span className="text-[10px] font-black tracking-widest uppercase text-slate-400 truncate">{s.ad}</span>
                        <div className="space-y-2 mt-2">
                          <span className="text-2xl font-black text-white tracking-tight">%{s.oran}</span>
                          <div className="w-full h-2 bg-slate-950 rounded-full overflow-hidden border border-slate-800">
                            <div className={`h-full bg-gradient-to-r ${s.color} rounded-full transition-all duration-500 shadow-[0_0_8px] ${s.glow}`} style={{ width: `${s.oran}%` }}></div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="bg-slate-900/60 border border-slate-800 p-5 rounded-2xl h-36 flex flex-col justify-between backdrop-blur-sm">
                <span className="text-xs font-black uppercase tracking-widest text-indigo-400">Seans İçi Aktif BDT Ödevlerim</span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-2">
                  {clientHomework.map(hw => (
                    <div key={hw.id} className="p-3 border rounded-xl text-xs bg-slate-950/90 border-slate-800 text-slate-300 font-medium truncate flex items-center gap-2">
                      <div className={`w-2 h-2 rounded-full shrink-0 ${hw.done ? 'bg-emerald-400' : 'bg-indigo-400 animate-pulse'}`}></div>
                      {hw.task}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {userRole === 'therapist' && (
            <div className="lg:col-span-4 flex flex-col gap-4 lg:overflow-hidden min-w-0">
              <div className="max-h-72 lg:max-h-none lg:flex-1 bg-slate-900/60 border border-slate-800/80 rounded-[24px] p-5 flex flex-col lg:overflow-hidden backdrop-blur-sm shadow-xl">
                <span className="text-[10px] font-black tracking-widest uppercase text-indigo-400 mb-3 block">Canlı Transkript</span>
                <div className="flex-1 overflow-y-auto space-y-3 pr-1 text-xs">
                  {transcripts.map(t => (
                    <div key={t.id} className={`p-3.5 border rounded-xl ${t.speaker.includes('Danışan') ? 'bg-slate-950/60 border-slate-800 text-slate-200' : 'bg-indigo-950/30 border-indigo-900/40 text-indigo-200'}`}>
                      <div className="flex justify-between font-black text-[9px] text-slate-500 uppercase tracking-wider mb-1">
                        <span className={t.speaker.includes('Danışan') ? 'text-orange-400/80' : 'text-indigo-400/80'}>{t.speaker}</span>
                        <span>{t.time}</span>
                      </div>
                      <p className="leading-relaxed font-semibold">{t.text}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-slate-900/60 border border-slate-800/80 rounded-[20px] p-4 space-y-2.5 backdrop-blur-sm shadow-xl">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-black tracking-widest uppercase text-slate-400">Anahtar Temalar</span>
                  <button
                    onClick={generateKeyThemes}
                    disabled={themesLoading || transcripts.length < 2}
                    className="text-[10px] font-bold px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-500 disabled:opacity-50 text-white transition-all shrink-0"
                  >
                    {themesLoading ? 'Bulunuyor...' : keyThemes.length > 0 ? 'Yenile' : 'Temaları Bul'}
                  </button>
                </div>
                {themesError && <p className="text-[10px] text-rose-400">{themesError}</p>}
                {keyThemes.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {keyThemes.map((theme, i) => (
                      <span key={i} className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-teal-950/50 border border-teal-800/60 text-teal-300">
                        {theme}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="bg-slate-900/60 border border-slate-800/80 rounded-[20px] p-4 space-y-3 backdrop-blur-sm shadow-xl">
                <span className="text-[10px] font-black tracking-widest uppercase text-slate-400 block">Seans Notları</span>
                {seansNotlari.length > 0 && (
                  <div className="space-y-1.5 max-h-24 overflow-y-auto">
                    {seansNotlari.map((not, i) => (
                      <div key={i} className="text-[11px] text-slate-300 bg-slate-950/60 border border-slate-800 rounded-lg px-3 py-1.5 leading-relaxed">
                        {not}
                      </div>
                    ))}
                  </div>
                )}
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={inputNote}
                    onChange={(e) => setInputNote(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-indigo-500 font-semibold transition-all"
                    placeholder="Örn: Somatik yakınmalar arttı..."
                    onKeyDown={(e) => e.key === 'Enter' && handleNotEkle()}
                  />
                  <button onClick={handleNotEkle} className="p-2.5 bg-indigo-600 hover:bg-indigo-500 rounded-xl text-white shadow-lg transition-all shrink-0">
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="bg-slate-900/60 border border-slate-800/80 rounded-[20px] p-4 space-y-3 backdrop-blur-sm shadow-xl">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-black tracking-widest uppercase text-slate-400 block">Soru İpuçları</span>
                  <button
                    onClick={generateQuestionHints}
                    disabled={hintsLoading || transcripts.length === 0}
                    className="text-[10px] font-bold px-3 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white transition-all shrink-0"
                  >
                    {hintsLoading ? 'Oluşturuluyor...' : 'İpucu Al'}
                  </button>
                </div>
                {questionHints && (
                  <p className="text-[11px] text-slate-300 bg-slate-950/60 border border-slate-800 rounded-lg px-3 py-2 leading-relaxed whitespace-pre-line">{questionHints}</p>
                )}
              </div>

              <div className="bg-slate-900/60 border border-slate-800/80 rounded-[20px] p-4 space-y-2 backdrop-blur-sm shadow-xl">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-black tracking-widest uppercase text-slate-400 block">AI Seans Özeti</span>
                  <button
                    onClick={() => generateSessionSummary()}
                    disabled={summaryLoading || transcripts.length < 2}
                    className="text-[10px] font-bold px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white transition-all shrink-0"
                  >
                    {summaryLoading ? 'Oluşturuluyor...' : 'Özet Oluştur'}
                  </button>
                </div>
                <p className="text-[10px] text-slate-500 leading-relaxed">AI tarafından oluşturulur, kaydetmeden önce gözden geçirin. Özet ayrıca Seans Notları'na eklenir.</p>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  return null;
}
