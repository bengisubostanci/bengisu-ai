import React, { useState, useEffect, useRef } from 'react';
import {
  Activity, Video, Mic, MicOff, Shield, Settings, AlertCircle,
  User, CheckCircle, Clock, Search, Sliders, MessageSquare,
  ChevronRight, Brain, Plus, Sparkles, Send, FileText, ChevronLeft, UserPlus,
  Users, Calendar, Globe, ArrowRight, Check, Star, Lock, Save, Edit3, Home,
  DollarSign, Award, Bookmark, Radio, ShieldAlert, Database, Heart
} from 'lucide-react';
import { supabase } from './supabaseClient';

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

  const [isCameraActive, setIsCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState(null);
  const mainVideoRef = useRef(null);
  const pipVideoRef = useRef(null);
  const localStreamRef = useRef(null);
  const peerConnectionRef = useRef(null);
  const realtimeChannelRef = useRef(null);

  const [activePatients] = useState([
    { id: 1, name: "Canan Öz", status: "Seans Zamanı", type: "Anksiyete / Panik Bozukluk", lastSession: "2 hafta önce", time: "Bugün 14:00", attendance: "%100", totalSessions: 8, revenue: "2,400 TL" },
    { id: 2, name: "Ahmet Yılmaz", status: "Aktif", type: "Depresif Bozukluk", lastSession: "5 gün önce", time: "Yarın 11:30", attendance: "%85", totalSessions: 12, revenue: "3,600 TL" }
  ]);

  const [therapistProfile, setTherapistProfile] = useState({
    title: "Uzm. Psk. Bengisu Bostancı",
    bio: "Kırıkkale Üniversitesi altyapısıyla klinik psikolojiyi harmanlayan, yapay zeka destekli og veri odaklı bilişsel davranışçı terapia (BDT) uzmanı.",
    specialties: "Anksiyete, Panik Bozukluk, OKB, Depresyon",
    sessionFee: "1200",
    rating: "4.9",
    isPublic: true
  });

  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [profileSaveSuccess, setProfileSaveSuccess] = useState(false);

  const [clientHomework, setClientHomework] = useState([
    { id: 1, task: "Her sabah 5 dakika diyafram nefesi egzersizi", done: false },
    { id: 2, task: "Kaygı anlarında bedensel duyumları günlüğe kaydetme", done: true }
  ]);

  const [seansNotlari, setSeansNotlari] = useState(["Anksiyete semptomları sabah saatlerinde yoğunlaşıyor."]);
  const [inputNote, setInputNote] = useState("");

  const [dsmSemptomlar] = useState([
    { id: 1, ad: "Somatik Sıkışma (Göğüs ağrısı/Nefes darlığı)", oran: 75, color: "from-rose-500 to-orange-500", glow: "shadow-rose-500/40" },
    { id: 2, ad: "Anksiyete Sıklığı / Kaçınma", oran: 45, color: "from-amber-500 to-yellow-500", glow: "shadow-amber-500/40" },
    { id: 3, ad: "Bilişsel Çarpıtma (Felaketleştirme)", oran: 60, color: "from-violet-500 to-indigo-500", glow: "shadow-violet-500/40" }
  ]);

  // Randevu sistemi state'leri
  const [appointments, setAppointments] = useState([]);
  const [newAppointment, setNewAppointment] = useState({ date: '', time: '10:00', notes: '' });
  const [bookingLoading, setBookingLoading] = useState(false);
  const [bookingSuccess, setBookingSuccess] = useState(false);
  const [clientTab, setClientTab] = useState('overview');
  const [homeSection, setHomeSection] = useState('main');
  const [calMonth, setCalMonth] = useState(new Date().getMonth());
  const [calYear, setCalYear] = useState(new Date().getFullYear());
  const [calSelectedDate, setCalSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [paymentModal, setPaymentModal] = useState(null);
  const [paymentLoading, setPaymentLoading] = useState(false);
  const [settingsTab, setSettingsTab] = useState('profile');
  const [selectedPackage, setSelectedPackage] = useState(null);
  const [selectedBookingDate, setSelectedBookingDate] = useState('');
  const [selectedBookingTime, setSelectedBookingTime] = useState('');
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
            loadProfileFromSupabase(session.user);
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
            if (event === 'SIGNED_IN') {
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
            loadProfileFromSupabase(session.user);
            if (event === 'SIGNED_IN') {
              setCurrentPage('dashboard');
              localStorage.setItem('currentPage', 'dashboard');
            }
          }
        } else {
          setCurrentPage('role_select');
        }
      } else if (event === 'SIGNED_OUT') {
        setAuthUser(null);
        localStorage.removeItem('userRole');
        localStorage.removeItem('currentPage');
        setCurrentPage('home');
      }
    });
    return () => subscription.unsubscribe();
  }, []);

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
    if (!u) return;
    const { data, error } = await supabase
      .from('therapists_nosql')
      .select('*')
      .eq('user_id', u.id)
      .single();
    if (!error && data) {
      setTherapistProfile(data.profile_data || data);
    } else {
      // Yeni terapist — profil henüz yok, boş form göster
      setTherapistProfile({ title: '', bio: '', specialties: '', sessionFee: '', rating: '5.0', isPublic: true });
    }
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

  const initWebRTCLiveSystem = async (sessionId) => {
    try {
      const iceServers = { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun1.l.google.com:19302' }] };
      peerConnectionRef.current = new RTCPeerConnection(iceServers);

      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach(track => {
          peerConnectionRef.current.addTrack(track, localStreamRef.current);
        });
      }

      peerConnectionRef.current.ontrack = (event) => {
        if (mainVideoRef.current && event.streams[0]) {
          mainVideoRef.current.srcObject = event.streams[0];
        }
      };

      peerConnectionRef.current.onicecandidate = (event) => {
        if (event.candidate && realtimeChannelRef.current) {
          realtimeChannelRef.current.send({
            type: 'broadcast',
            event: 'webrtc-signal',
            payload: { candidate: event.candidate, sender: userRole }
          });
        }
      };

      realtimeChannelRef.current = supabase.channel(`video-room-${sessionId}`);

      realtimeChannelRef.current
        .on('broadcast', { event: 'webrtc-signal' }, async ({ payload }) => {
          if (payload.sender === userRole) return;
          if (payload.sdp) {
            await peerConnectionRef.current.setRemoteDescription(new RTCSessionDescription(payload.sdp));
            if (payload.sdp.type === 'offer') {
              const answer = await peerConnectionRef.current.createAnswer();
              await peerConnectionRef.current.setLocalDescription(answer);
              realtimeChannelRef.current.send({
                type: 'broadcast',
                event: 'webrtc-signal',
                payload: { sdp: answer, sender: userRole }
              });
            }
          } else if (payload.candidate) {
            try {
              await peerConnectionRef.current.addIceCandidate(new RTCIceCandidate(payload.candidate));
            } catch (e) {}
          }
        })
        .subscribe(async (status) => {
          if (status === 'SUBSCRIBED' && userRole === 'therapist') {
            const offer = await peerConnectionRef.current.createOffer();
            await peerConnectionRef.current.setLocalDescription(offer);
            realtimeChannelRef.current.send({
              type: 'broadcast',
              event: 'webrtc-signal',
              payload: { sdp: offer, sender: userRole }
            });
          }
        });
    } catch (e) {
      setCameraError("WebRTC bağlantı köprüsü kurulamadı.");
    }
  };

  const startCameraSystem = async () => {
    setCameraError(null);
    try {
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach(track => track.stop());
      }
      const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 1280, height: 720 }, audio: true });
      localStreamRef.current = stream;
      if (pipVideoRef.current) pipVideoRef.current.srcObject = stream;
      if (mainVideoRef.current && !mainVideoRef.current.srcObject) {
        mainVideoRef.current.srcObject = stream.clone();
      }
      setIsCameraActive(true);
    } catch (err) {
      setCameraError("Kamera donanımınız aktif değil ya da izin verilmedi.");
    }
  };

  useEffect(() => {
    if (currentPage === 'hud') {
      const initHUD = async () => {
        await startCameraSystem();
        const roomTargetId = activeSessionId || "bengisu-static-live-sync-room";
        initWebRTCLiveSystem(roomTargetId);
      };
      initHUD();
    } else {
      if (localStreamRef.current) localStreamRef.current.getTracks().forEach(track => track.stop());
      if (peerConnectionRef.current) peerConnectionRef.current.close();
      if (supabase && realtimeChannelRef.current) supabase.removeChannel(realtimeChannelRef.current);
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

  const handleSeansOdasıBaslat = async (patientId) => {
    try {
      if (supabase && supabase.from) {
        const { data, error } = await supabase
          .from('sessions_nosql')
          .insert([{ customer_id: patientId, therapist_id: therapistProfile.title, transcript: transcripts }])
          .select()
          .single();
        if (!error && data) {
          setActiveSessionId(data.id);
          navigateTo('hud');
          return;
        }
      }
    } catch (e) {}
    setActiveSessionId("bengisu-static-live-sync-room");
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

  const bookAppointment = async () => {
    if (!newAppointment.date || !newAppointment.time) return;
    setBookingLoading(true);
    try {
      const { error } = await supabase.from('appointments').insert([{
        user_id: authUser?.id,
        patient_name: authUser?.user_metadata?.full_name || authUser?.email || 'Danışan',
        therapist_id: therapistProfile.title,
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

  const checkoutBooking = async () => {
    if (!checkoutAgreed || !selectedBookingDate || !selectedBookingTime || !selectedPackage) return;
    setBookingLoading(true);
    try {
      const { error } = await supabase.from('appointments').insert([{
        user_id: authUser?.id,
        patient_name: authUser?.user_metadata?.full_name || authUser?.email || 'Danışan',
        therapist_id: therapistProfile.title,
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
        setClientTab('calendar');
        navigateTo('client_dashboard');
      }
    } catch (e) {}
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
    const features = [
      {
        icon: Mic,
        color: "bg-violet-100 text-violet-700",
        title: "Canlı Ses Deşifre",
        desc: "Türkçe konuşma tanıma motoru ile seans transkriptleri otomatik ve anlık olarak oluşturulur."
      },
      {
        icon: Activity,
        color: "bg-rose-100 text-rose-600",
        title: "DSM-5 Semptom Analizi",
        desc: "Somatik sıkışma, anksiyete ve bilişsel çarpıtma oranları gerçek zamanlı grafiklere yansır."
      },
      {
        icon: Database,
        color: "bg-emerald-100 text-emerald-700",
        title: "Güvenli Bulut Depolama",
        desc: "Tüm seans notları ve transkriptler şifreli NoSQL bulut veritabanında güvenle saklanır."
      },
      {
        icon: Shield,
        color: "bg-indigo-100 text-indigo-700",
        title: "KVKK Uyumlu",
        desc: "Danışan verileri Türkiye KVKK mevzuatına tam uyumlu şifreleme ve erişim kontrolüyle korunur."
      }
    ];

    const steps = [
      { num: "01", title: "Terapistle Eşleş", desc: "Uzmanlık alanına, çalışma saatlerine ve dilinize göre size en uygun terapisti seçin." },
      { num: "02", title: "Randevu Al", desc: "Takvimden uygun bir saat seçin, randevu talebiniz anında terapiste iletilir." },
      { num: "03", title: "Seansa Katıl", desc: "Güvenli video platformumuzda terapistinizle bağlanın, yapay zeka asistan devreye girer." },
      { num: "04", title: "İlerlemenizi Takip Edin", desc: "Seans notları, ödevler ve DSM analiz raporları danışan panelinizde saklanır." },
    ];

    return (
      <div className="min-h-screen font-sans" style={{ backgroundColor: '#f7f3ee' }}>

        {/* Duyuru Bandı */}
        <div className="bg-violet-100 text-violet-800 text-center text-xs font-semibold py-2.5 px-4 tracking-wide">
          🎉 İlk seans ücretsiz — <span className="underline cursor-pointer" onClick={() => navigateTo('login')}>Hemen kaydol ve başla →</span>
        </div>

        {/* Navigasyon */}
        <nav className="sticky top-0 z-50 bg-[#f7f3ee]/90 backdrop-blur-md border-b border-[#e8e0d5]">
          <div className="max-w-6xl mx-auto px-6 py-4 flex justify-between items-center">
            <div className="flex items-center gap-3">
              <img src="/logo.png" alt="Bengisu-AI" className="h-9 w-auto object-contain" />
              <div>
                <span className="font-black text-slate-900 text-lg tracking-tight">Bengisu<span className="text-violet-700">-AI</span></span>
                <p className="text-[10px] text-slate-400 font-medium leading-none">#AnlaşılmakİyiGelecek</p>
              </div>
            </div>
            <div className="hidden md:flex items-center gap-8">
              <button
                onClick={() => setHomeSection('about')}
                className={`text-sm font-semibold transition-colors ${homeSection === 'about' ? 'text-violet-700' : 'text-slate-600 hover:text-slate-900'}`}
              >
                Hakkımızda
              </button>
              <button
                onClick={() => setHomeSection('how')}
                className={`text-sm font-semibold transition-colors ${homeSection === 'how' ? 'text-violet-700' : 'text-slate-600 hover:text-slate-900'}`}
              >
                Nasıl Çalışır
              </button>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => navigateTo('login')}
                className="text-sm font-semibold text-slate-600 hover:text-slate-900 transition-colors"
              >
                Giriş Yap
              </button>
              <button
                onClick={() => navigateTo('login')}
                className="bg-violet-700 hover:bg-violet-800 text-white text-sm font-bold px-5 py-2.5 rounded-xl shadow-md transition-all"
              >
                Ücretsiz Kayıt Ol
              </button>
            </div>
          </div>
        </nav>

        {/* HAKKIMIZDA SAYFASI */}
        {homeSection === 'about' && (
          <div className="max-w-5xl mx-auto px-6 py-24">
            <div className="text-center mb-16">
              <span className="inline-block bg-violet-100 text-violet-700 text-xs font-bold uppercase tracking-widest px-4 py-1.5 rounded-full mb-4">Hakkımızda</span>
              <h2 className="text-4xl font-black text-slate-900 leading-tight mb-4">Terapiyi geleceğe<br />taşıyoruz</h2>
              <p className="text-slate-500 text-base max-w-2xl mx-auto leading-relaxed">
                Bengisu-AI, klinik psikologların seans verimliliğini artırmak ve danışanların gelişimini izlemek için geliştirilen yapay zeka destekli bir terapi platformudur.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-16">
              <div className="bg-white rounded-3xl p-8 shadow-sm border border-[#e8e0d5]">
                <div className="w-12 h-12 bg-violet-100 rounded-2xl flex items-center justify-center mb-5">
                  <Sparkles className="w-6 h-6 text-violet-700" />
                </div>
                <h3 className="text-xl font-black text-slate-900 mb-3">Misyonumuz</h3>
                <p className="text-slate-500 text-sm leading-relaxed">
                  Psikolojik sağlık hizmetlerini herkes için erişilebilir kılmak. Terapistlere yapay zeka ile güçlendirilmiş araçlar sunarak seans kalitesini yükseltmek ve danışanların iyileşme sürecini hızlandırmak.
                </p>
              </div>
              <div className="bg-white rounded-3xl p-8 shadow-sm border border-[#e8e0d5]">
                <div className="w-12 h-12 bg-rose-100 rounded-2xl flex items-center justify-center mb-5">
                  <Heart className="w-6 h-6 text-rose-500" />
                </div>
                <h3 className="text-xl font-black text-slate-900 mb-3">Değerlerimiz</h3>
                <p className="text-slate-500 text-sm leading-relaxed">
                  Gizlilik ve güven en öncelikli değerimizdir. KVKK uyumlu altyapımız ve uçtan uca şifreleme ile danışan verileri tam güvencededir. Etik yapay zeka kullanımı prensibimizden asla taviz vermeyiz.
                </p>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-6 text-center">
              {[
                { val: "500+", label: "Aktif Danışan" },
                { val: "12K+", label: "Tamamlanan Seans" },
                { val: "%97", label: "Danışan Memnuniyeti" },
              ].map((s, i) => (
                <div key={i} className="bg-white rounded-2xl p-6 border border-[#e8e0d5]">
                  <div className="text-3xl font-black text-violet-700 mb-1">{s.val}</div>
                  <div className="text-sm text-slate-500 font-medium">{s.label}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* NASIL ÇALIŞIR SAYFASI */}
        {homeSection === 'how' && (
          <div className="max-w-5xl mx-auto px-6 py-24">
            <div className="text-center mb-16">
              <span className="inline-block bg-violet-100 text-violet-700 text-xs font-bold uppercase tracking-widest px-4 py-1.5 rounded-full mb-4">Nasıl Çalışır</span>
              <h2 className="text-4xl font-black text-slate-900 leading-tight mb-4">4 adımda terapiye başla</h2>
              <p className="text-slate-500 text-base max-w-xl mx-auto">Kayıt olduktan dakikalar sonra profesyonel destek almaya başlayabilirsiniz.</p>
            </div>
            <div className="space-y-5">
              {steps.map((s, i) => (
                <div key={i} className="bg-white rounded-2xl p-6 border border-[#e8e0d5] flex items-start gap-6 hover:shadow-md transition-all">
                  <div className="w-14 h-14 bg-violet-700 text-white rounded-2xl flex items-center justify-center font-black text-lg shrink-0">
                    {s.num}
                  </div>
                  <div>
                    <h3 className="font-extrabold text-slate-900 text-base mb-1">{s.title}</h3>
                    <p className="text-slate-500 text-sm leading-relaxed">{s.desc}</p>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-12 text-center">
              <button
                onClick={() => navigateTo('login')}
                className="bg-violet-700 hover:bg-violet-800 text-white font-bold px-10 py-4 rounded-2xl shadow-lg transition-all text-base"
              >
                Hemen Başla →
              </button>
            </div>
          </div>
        )}

        {/* ANA HERO */}
        {homeSection === 'main' && (
          <>
            <section className="max-w-6xl mx-auto px-6 pt-16 pb-20 grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
              <div className="space-y-7">
                <h1 className="text-5xl lg:text-6xl font-black text-slate-900 leading-tight tracking-tight">
                  Psikolojik sağlığında<br />
                  <em className="not-italic text-violet-700">adım at</em>
                </h1>
                <p className="text-base text-slate-500 leading-relaxed max-w-md">
                  Bilimsel temelli yaklaşımlar ve yapay zeka destekli araçlarla, terapistinizle birlikte daha sağlıklı bir yaşama doğru yol alın.
                </p>
                <div className="flex items-center gap-4">
                  <button
                    onClick={() => navigateTo('login')}
                    className="bg-violet-700 hover:bg-violet-800 text-white font-bold px-8 py-4 rounded-2xl shadow-lg transition-all text-base"
                  >
                    HEMEN BAŞLA →
                  </button>
                  <div className="flex items-center gap-2 text-slate-400 text-sm font-medium">
                    <Shield className="w-4 h-4 text-emerald-500" />
                    KVKK Uyumlu
                  </div>
                </div>
                <div className="flex items-center gap-3 pt-2">
                  <div className="flex -space-x-2">
                    {['bg-violet-400','bg-indigo-400','bg-rose-400'].map((c,i) => (
                      <div key={i} className={`w-8 h-8 rounded-full ${c} border-2 border-[#f7f3ee] flex items-center justify-center text-white text-xs font-bold`}>
                        {['A','B','C'][i]}
                      </div>
                    ))}
                  </div>
                  <div>
                    <div className="flex gap-0.5">
                      {[1,2,3,4,5].map(s => <span key={s} className="text-amber-400 text-xs">★</span>)}
                    </div>
                    <p className="text-xs text-slate-500 font-medium">1.000+ değerlendirme</p>
                  </div>
                </div>
              </div>

              <div className="flex justify-center">
                <div className="relative">
                  <div className="w-80 h-96 bg-gradient-to-br from-violet-200 to-indigo-200 rounded-[48px] overflow-hidden flex items-end justify-center shadow-2xl">
                    <div className="w-full h-3/4 bg-gradient-to-t from-violet-300/40 to-transparent flex items-center justify-center pb-8">
                      <div className="bg-white/90 backdrop-blur rounded-2xl px-6 py-4 shadow-xl flex flex-col items-center">
                        <img src="/logo.png" alt="Bengisu-AI" className="w-16 h-auto object-contain mb-2" />
                        <span className="font-black text-slate-900 text-sm">Bengisu-AI</span>
                        <span className="text-[10px] text-violet-600 font-bold uppercase tracking-wider">Live Engine</span>
                      </div>
                    </div>
                  </div>
                  <div className="absolute -top-4 -right-6 bg-white px-4 py-3 rounded-2xl shadow-xl border border-slate-100 flex items-center gap-2.5">
                    <div className="w-8 h-8 bg-amber-100 rounded-xl flex items-center justify-center">
                      <span className="text-amber-500 text-sm">★</span>
                    </div>
                    <div>
                      <p className="text-xs font-black text-slate-900">12K+ Seans</p>
                      <p className="text-[10px] text-slate-400">Tamamlandı</p>
                    </div>
                  </div>
                  <div className="absolute -bottom-4 -left-6 bg-violet-700 px-4 py-3 rounded-2xl shadow-xl flex items-center gap-2.5">
                    <Activity className="w-4 h-4 text-white animate-pulse" />
                    <div>
                      <p className="text-xs font-black text-white">Canlı DSM-5</p>
                      <p className="text-[10px] text-violet-300">Analiz aktif</p>
                    </div>
                  </div>
                  <div className="absolute top-1/2 -left-8 bg-white px-3 py-2 rounded-xl shadow-lg border border-slate-100 flex items-center gap-2">
                    <div className="w-5 h-5 bg-violet-100 rounded-lg flex items-center justify-center">
                      <span className="text-violet-700 text-xs">🧠</span>
                    </div>
                    <span className="text-xs font-bold text-slate-700">Terapist</span>
                  </div>
                </div>
              </div>
            </section>

            <section className="bg-white border-t border-[#e8e0d5] py-20">
              <div className="max-w-6xl mx-auto px-6">
                <div className="text-center mb-12">
                  <h2 className="text-3xl font-black text-slate-900">Platform Özellikleri</h2>
                  <p className="text-slate-500 mt-2 text-sm">Her seans için güçlü klinik araçlar</p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
                  {features.map((f, i) => (
                    <div key={i} className="bg-[#f7f3ee] border border-[#e8e0d5] rounded-3xl p-6 hover:shadow-md hover:bg-white transition-all duration-300">
                      <div className={`w-11 h-11 rounded-2xl flex items-center justify-center mb-4 ${f.color}`}>
                        <f.icon className="w-5 h-5" />
                      </div>
                      <h3 className="font-extrabold text-slate-900 text-sm mb-2">{f.title}</h3>
                      <p className="text-slate-500 text-xs leading-relaxed">{f.desc}</p>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            <section className="py-16 bg-violet-700">
              <div className="max-w-3xl mx-auto px-6 text-center">
                <h2 className="text-3xl font-black text-white mb-3">Değişim yolculuğuna başla</h2>
                <p className="text-violet-200 text-sm mb-8">İlk seans ücretsiz. Kredi kartı gerekmez.</p>
                <button
                  onClick={() => navigateTo('login')}
                  className="bg-white text-violet-700 font-black px-10 py-4 rounded-2xl shadow-xl hover:shadow-2xl transition-all text-base"
                >
                  Ücretsiz Kayıt Ol →
                </button>
              </div>
            </section>

            <footer className="bg-white border-t border-[#e8e0d5] py-8">
              <div className="max-w-6xl mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-4">
                <div className="flex items-center gap-2">
                  <img src="/logo.png" alt="Bengisu-AI" className="h-7 w-auto object-contain" />
                  <span className="font-black text-slate-900 text-sm">Bengisu<span className="text-violet-700">-AI</span></span>
                </div>
                <p className="text-xs text-slate-400">© 2026 Bengisu-AI. Tüm hakları saklıdır. KVKK Uyumlu.</p>
                <div className="flex gap-5">
                  <button onClick={() => setHomeSection('about')} className="text-xs text-slate-500 hover:text-slate-800 font-medium">Hakkımızda</button>
                  <button onClick={() => setHomeSection('how')} className="text-xs text-slate-500 hover:text-slate-800 font-medium">Nasıl Çalışır</button>
                  <button onClick={() => navigateTo('login')} className="text-xs text-slate-500 hover:text-slate-800 font-medium">Giriş Yap</button>
                  <button onClick={() => navigateTo('register')} className="text-xs bg-violet-700 hover:bg-violet-800 text-white font-bold px-4 py-1.5 rounded-full transition-all">Kayıt Ol</button>
                </div>
              </div>
            </footer>
          </>
        )}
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
                navigateTo('dashboard');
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

  // --- TERAPİST DASHBOARD PANELİ ---
  if (currentPage === 'dashboard') {
    const paidAppointments = appointments.filter(a => a.payment_status === 'paid');
    const totalIncome = paidAppointments.length * Number(therapistProfile.sessionFee || 0);
    const stats = [
      { label: "Aktif Danışan", value: activePatients.length, icon: Users, color: "bg-indigo-50 text-indigo-600 border-indigo-100" },
      { label: "Bugünkü Seans", value: 1, icon: Calendar, color: "bg-amber-50 text-amber-600 border-amber-100" },
      { label: "Toplam Gelir", value: `${totalIncome.toLocaleString('tr-TR')} TL`, icon: DollarSign, color: "bg-emerald-50 text-emerald-600 border-emerald-100" },
    ];

    return (
      <div className="min-h-screen bg-slate-100 text-slate-700 flex flex-col font-sans">
        <header className="px-6 py-4 flex justify-between items-center bg-white border-b border-slate-200 shadow-sm z-10">
          <div className="flex items-center gap-3">
            <img src="/logo.png" alt="Bengisu-AI" className="h-8 w-auto object-contain" />
            <span className="font-black text-slate-900 text-base">Bengisu-AI Klinik Konsolu</span>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              Canlı
            </span>
          </div>
          <button onClick={handleSignOut} className="text-sm border px-4 py-2 rounded-xl text-rose-600 bg-white border-rose-200 font-semibold hover:bg-rose-50 transition-all">
            Çıkış Yap
          </button>
        </header>

        <div className="flex-1 flex overflow-hidden">
          <aside className="w-60 p-4 flex flex-col justify-between bg-slate-900 text-slate-300 border-r border-slate-800">
            <div className="space-y-1">
              <span className="text-[10px] font-black uppercase tracking-widest px-3 block mb-4 text-slate-500">Menü</span>
              <button
                onClick={() => navigateTo('dashboard', 'appointments')}
                className={`w-full px-4 py-3 rounded-xl text-sm text-left flex items-center gap-3 transition-all ${activeTab === 'appointments' ? 'bg-indigo-600 text-white font-bold shadow-lg' : 'text-slate-400 hover:bg-white/5 hover:text-white'}`}
              >
                <Calendar className="w-4 h-4" /> Seans Listesi
              </button>
              <button
                onClick={() => navigateTo('dashboard', 'appointment_requests')}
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
                onClick={() => navigateTo('dashboard', 'profile')}
                className={`w-full px-4 py-3 rounded-xl text-sm text-left flex items-center gap-3 transition-all ${activeTab === 'profile' ? 'bg-indigo-600 text-white font-bold shadow-lg' : 'text-slate-400 hover:bg-white/5 hover:text-white'}`}
              >
                <Edit3 className="w-4 h-4" /> Profilim
              </button>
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

                <div className="grid grid-cols-3 gap-4">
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

                <div className="space-y-3">
                  {activePatients.map(patient => (
                    <div
                      key={patient.id}
                      className="bg-white border border-slate-200 rounded-2xl p-5 flex items-center justify-between gap-4 shadow-sm hover:shadow-md hover:border-indigo-200 transition-all duration-200"
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-indigo-500 to-violet-600 flex items-center justify-center text-white font-black text-xl shadow-md shrink-0">
                          {patient.name.charAt(0)}
                        </div>
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <h4 className="font-extrabold text-base text-slate-900">{patient.name}</h4>
                            <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${patient.status === 'Seans Zamanı' ? 'bg-amber-50 text-amber-700 border border-amber-200 animate-pulse' : 'bg-emerald-50 text-emerald-700 border border-emerald-100'}`}>
                              {patient.status}
                            </span>
                          </div>
                          <p className="text-sm text-slate-500">{patient.type}</p>
                          <div className="flex items-center gap-4 text-xs text-slate-400">
                            <span className="flex items-center gap-1.5"><Clock className="w-3.5 h-3.5" />{patient.time}</span>
                            <span className="flex items-center gap-1.5"><CheckCircle className="w-3.5 h-3.5 text-emerald-500" />Devam: {patient.attendance}</span>
                          </div>
                        </div>
                      </div>
                      <button
                        onClick={() => handleSeansOdasıBaslat(patient.id)}
                        className="bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold px-5 py-3 rounded-xl shadow-md transition-all flex items-center gap-2 shrink-0"
                      >
                        <Video className="w-4 h-4" />
                        Seansı Başlat
                      </button>
                    </div>
                  ))}
                </div>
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

                    {confirmed.length === 0 ? (
                      <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-slate-400 text-sm">
                        Onaylı randevu yok
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {confirmed.map(apt => (
                          <div key={apt.id} className="bg-white border border-slate-200 rounded-2xl p-4 flex items-center justify-between gap-4 shadow-sm">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-500 to-violet-600 flex items-center justify-center text-white font-black shadow-md shrink-0">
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
                                {statusLabel(apt.status)}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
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
                        <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-indigo-600 to-violet-600 flex items-center justify-center text-white font-black text-xl shadow-md">
                          {therapistProfile.title ? therapistProfile.title.split(' ').pop().charAt(0) : 'B'}
                        </div>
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
      <div className="min-h-screen bg-gray-50 flex font-sans">
        {/* SOL SİDEBAR */}
        <aside className="w-56 bg-white border-r border-gray-100 flex flex-col shrink-0 min-h-screen">
          {/* Logo */}
          <div className="px-5 py-5 border-b border-gray-100">
            <div className="flex items-center gap-2.5">
              <img src="/logo.png" alt="Bengisu-AI" className="h-8 w-auto object-contain" />
              <div>
                <span className="font-black text-slate-900 text-sm">Bengisu<span className="text-violet-700">-AI</span></span>
                <p className="text-[9px] text-slate-400 font-medium leading-none">#AnlaşılmakİyiGelecek</p>
              </div>
            </div>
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
                onClick={() => item.key === 'appointments' ? navigateTo('therapist_list') : setClientTab(item.key)}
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
                onClick={() => setClientTab(item.key)}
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
                  onClick={() => handleSeansOdasıBaslat(1)}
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
                    <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-violet-600 to-purple-600 flex items-center justify-center text-white font-black text-xl shadow-md">
                      {therapistProfile.title ? therapistProfile.title.split(' ').pop().charAt(0) : 'B'}
                    </div>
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
                          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-violet-600 to-purple-600 flex items-center justify-center text-white font-black shrink-0">
                            {therapistProfile.title ? therapistProfile.title.split(' ').pop().charAt(0) : 'B'}
                          </div>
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
                                onClick={() => handleSeansOdasıBaslat(1)}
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
                  <div className="w-11 h-11 rounded-xl bg-gradient-to-tr from-violet-600 to-purple-600 flex items-center justify-center text-white font-black shadow-md">
                    {therapistProfile.title ? therapistProfile.title.split(' ').pop().charAt(0) : 'B'}
                  </div>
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

                <div className="grid grid-cols-2 gap-4">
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
          {clientTab === 'messages' && (
            <div className="p-8 max-w-2xl">
              <div className="mb-6">
                <h1 className="text-2xl font-black text-slate-900">Mesajlar</h1>
                <p className="text-sm text-slate-500 mt-0.5">Terapistinizle yazışmalarınız</p>
              </div>
              <div className="bg-white border border-gray-100 rounded-2xl p-12 flex flex-col items-center justify-center text-center shadow-sm">
                <div className="w-14 h-14 bg-violet-100 rounded-2xl flex items-center justify-center mb-4">
                  <MessageSquare className="w-7 h-7 text-violet-600" />
                </div>
                <h3 className="font-black text-slate-800 text-base mb-1">Henüz mesaj yok</h3>
                <p className="text-sm text-slate-400">Terapistinizle mesajlaşma özelliği yakında aktif olacak.</p>
              </div>
            </div>
          )}

          {/* AYARLAR */}
          {clientTab === 'settings' && (
            <div className="flex min-h-full">
              {/* Sol ayarlar menüsü */}
              <div className="w-52 shrink-0 border-r border-gray-100 bg-white py-6 px-3 flex flex-col">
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
                          <div className="grid grid-cols-2 gap-4">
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
                      <h2 className="text-base font-black text-slate-800 mb-6">Aydınlatma Metni</h2>
                      <div className="bg-white border border-gray-100 rounded-2xl p-6 text-sm text-slate-600 leading-relaxed space-y-4 max-h-[60vh] overflow-y-auto">
                        <h3 className="font-black text-slate-900">KİŞİSEL VERİLERİN KORUNMASI AYDINLATMA METNİ</h3>
                        <p>Bengisu-AI olarak kişisel verilerinizin güvenliği konusunda azami hassasiyet göstermekteyiz. Bu aydınlatma metni, 6698 sayılı Kişisel Verilerin Korunması Kanunu ("KVKK") kapsamında hazırlanmıştır.</p>
                        <h4 className="font-bold text-slate-800">1. Veri Sorumlusu</h4>
                        <p>Bengisu-AI platformu bünyesinde toplanan kişisel verilerinizin veri sorumlusu Bengisu-AI'dır.</p>
                        <h4 className="font-bold text-slate-800">2. İşlenen Kişisel Veriler</h4>
                        <p>Ad, soyad, e-posta adresi, telefon numarası, doğum tarihi, cinsiyet, ödeme bilgileri ve seans kayıtları işlenmektedir.</p>
                        <h4 className="font-bold text-slate-800">3. Kişisel Verilerin İşlenme Amaçları</h4>
                        <p>Verileriniz; hizmet sunumu, randevu yönetimi, ödeme işlemleri, yasal yükümlülüklerin yerine getirilmesi ve iletişim amacıyla işlenmektedir.</p>
                        <h4 className="font-bold text-slate-800">4. Saklama Süresi</h4>
                        <p>Kişisel verileriniz ilgili mevzuatta öngörülen süreler boyunca saklanmaktadır. Bu sürenin sona ermesi veya ilişkinin sona ermesi halinde veriler silinmektedir.</p>
                        <h4 className="font-bold text-slate-800">5. Haklarınız</h4>
                        <p>KVKK'nın 11. maddesi kapsamında; verilerinize erişim, düzeltme, silme, işlemenin kısıtlanması ve itiraz haklarına sahipsiniz.</p>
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
                    <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-violet-600 to-purple-600 flex items-center justify-center text-white font-black text-sm shrink-0">
                      {therapistProfile.title ? therapistProfile.title.split(' ').pop().charAt(0) : 'B'}
                    </div>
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
    const allSpecialties = [...new Set(MOCK_THERAPISTS.flatMap(t => t.specialties))];

    const filtered = MOCK_THERAPISTS.filter(t => {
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
          {filtered.length === 0 ? (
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
                    <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-violet-600 to-purple-500 flex items-center justify-center text-white font-black text-xl shadow-md shrink-0">
                      {t.name.split(' ').pop().charAt(0)}
                    </div>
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
    const fee = Number(therapistProfile.sessionFee) || 1000;
    const packages = [
      { key: 'single', label: 'Tek Seans', sessions: 1, price: fee, discountPrice: null, perSession: null },
      { key: '4x', label: '4 Seans', sessions: 4, price: fee * 4, discountPrice: Math.round(fee * 4 * 0.93), perSession: Math.round(fee * 0.93) },
      { key: '5x', label: '5 Seans', sessions: 5, price: fee * 5, discountPrice: Math.round(fee * 5 * 0.90), perSession: Math.round(fee * 0.90) },
      { key: '10x', label: '10 Seans', sessions: 10, price: fee * 10, discountPrice: Math.round(fee * 10 * 0.85), perSession: Math.round(fee * 0.85) },
    ];
    const specialtiesList = therapistProfile.specialties
      ? therapistProfile.specialties.split(',').map(s => s.trim()).filter(Boolean)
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
    const allTimeSlots = ['10:00','11:00','12:00','13:00','14:00','15:00','16:00','17:00','18:00','19:00','20:00','21:00','22:00'];
    const getAvailable = (dateStr) => {
      if (!dateStr) return [];
      const dow = new Date(dateStr + 'T12:00:00').getDay();
      return (dow === 0 || dow === 6) ? ['11:00','14:00','16:00'] : ['10:00','11:00','14:00','16:00','19:00'];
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
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-violet-600 to-purple-600 flex items-center justify-center text-white font-black text-2xl shadow-lg shrink-0">
                  {therapistProfile.title ? therapistProfile.title.split(' ').pop().charAt(0) : 'B'}
                </div>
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
                        className={`flex flex-col items-center py-2 px-1 rounded-xl transition-all ${
                          selectedBookingDate === day.dateStr
                            ? 'bg-violet-700 text-white'
                            : 'hover:bg-gray-50 text-slate-600'
                        }`}
                      >
                        <span className="text-[10px] font-bold">{day.dayAbbr}</span>
                        <span className="text-sm font-black mt-0.5">{day.dayNum}</span>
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
            <div className="w-14 h-14 rounded-xl bg-gradient-to-tr from-violet-600 to-purple-600 flex items-center justify-center text-white font-black text-xl shadow-md shrink-0">
              {therapistProfile.title ? therapistProfile.title.split(' ').pop().charAt(0) : 'B'}
            </div>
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
          <h2 className="font-black text-slate-900 text-xl mb-5">Ödeme Tipi Seç</h2>

          {/* Ödeme tipi */}
          <div className="grid grid-cols-3 gap-3 mb-6">
            {[
              { key: 'card', label: 'Kredi/Banka\nKartı', icon: '💳' },
              { key: 'paycell', label: 'Paycell ile\nÖde', icon: '📱' },
              { key: 'vodafone', label: 'Vodafone Pay\nile Faturana\nYansıt', icon: '🔴' },
            ].map(pt => (
              <button
                key={pt.key}
                onClick={() => setCheckoutPaymentType(pt.key)}
                className={`p-3 border-2 rounded-xl text-xs font-semibold text-center transition-all leading-snug ${
                  checkoutPaymentType === pt.key
                    ? 'border-violet-500 bg-violet-50 text-violet-700'
                    : 'border-gray-200 text-slate-600 hover:border-gray-300'
                }`}
              >
                <div className="text-lg mb-1">{pt.icon}</div>
                {pt.label}
              </button>
            ))}
          </div>

          <h3 className="font-black text-slate-900 text-base mb-3">Ödeme Yöntemi</h3>

          {/* Kayıtlı kart */}
          <div className="border-2 border-violet-200 bg-violet-50/30 rounded-xl p-4 flex items-center gap-3 mb-3">
            <div className="w-10 h-7 bg-gray-800 rounded-md flex items-center justify-center shrink-0">
              <span className="text-white text-[8px] font-black">TROY</span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold text-slate-800">Canan Öz</p>
              <p className="text-xs text-slate-400">•••• •••• •••• 4242</p>
            </div>
            <div className="w-5 h-5 rounded-full bg-violet-700 flex items-center justify-center shrink-0">
              <Check className="w-3 h-3 text-white" />
            </div>
          </div>

          {/* Yeni kart ekle */}
          <button className="w-full border border-gray-200 rounded-xl p-3.5 flex items-center gap-2 text-sm font-semibold text-slate-600 hover:bg-gray-50 transition-colors mb-6">
            <div className="w-5 h-5 rounded-full border-2 border-gray-400 flex items-center justify-center">
              <Plus className="w-3 h-3 text-gray-400" />
            </div>
            Yeni Kart Ekle
          </button>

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
      <div className="min-h-screen bg-[#020617] text-slate-100 flex flex-col font-sans antialiased overflow-hidden select-none relative">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#0f172a_1px,transparent_1px),linear-gradient(to_bottom,#0f172a_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)] pointer-events-none opacity-40"></div>

        <div className="border-b border-slate-800/80 px-6 py-3.5 flex justify-between items-center bg-slate-900/40 backdrop-blur-md z-10 relative">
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

        <div className="flex-1 grid grid-cols-12 gap-5 p-5 overflow-hidden relative z-10">
          <div className={`flex flex-col gap-4 overflow-hidden min-w-0 relative ${userRole === 'therapist' ? 'col-span-8' : 'col-span-12'}`}>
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
              <div className="absolute top-5 right-5 w-56 h-40 rounded-2xl overflow-hidden border-2 border-indigo-500 shadow-[0_0_15px_rgba(99,102,241,0.3)] bg-slate-950">
                <video ref={pipVideoRef} autoPlay playsInline muted className="w-full h-full object-cover transform -scale-x-100" />
                <div className="absolute bottom-2 left-2 bg-slate-950/80 border border-slate-800 px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider">Siz</div>
              </div>
            </div>

            {userRole === 'therapist' ? (
              <div className="grid grid-cols-3 gap-4 h-36">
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
            ) : (
              <div className="bg-slate-900/60 border border-slate-800 p-5 rounded-2xl h-36 flex flex-col justify-between backdrop-blur-sm">
                <span className="text-xs font-black uppercase tracking-widest text-indigo-400">Seans İçi Aktif BDT Ödevlerim</span>
                <div className="grid grid-cols-2 gap-4 mt-2">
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
            <div className="col-span-4 flex flex-col gap-4 overflow-hidden min-w-0">
              <div className="flex-1 bg-slate-900/60 border border-slate-800/80 rounded-[24px] p-5 flex flex-col overflow-hidden backdrop-blur-sm shadow-xl">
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
            </div>
          )}
        </div>
      </div>
    );
  }

  return null;
}
