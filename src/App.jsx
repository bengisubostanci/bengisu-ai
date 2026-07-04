import React, { useState, useEffect, useRef } from 'react';
import {
  Activity, Video, Mic, MicOff, Shield, Settings, AlertCircle,
  User, CheckCircle, Clock, Search, Sliders, MessageSquare,
  ChevronRight, Brain, Plus, Sparkles, Send, FileText, ChevronLeft, UserPlus,
  Users, Calendar, Globe, ArrowRight, Check, Star, Lock, Save, Edit3, Home,
  DollarSign, Award, Bookmark, Radio, ShieldAlert, Database, Heart
} from 'lucide-react';
import { supabase } from './supabaseClient';

export default function App() {
  const [userRole, setUserRole] = useState('therapist');
  const [currentPage, setCurrentPage] = useState('home');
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

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        setAuthUser(session.user);
        const savedRole = localStorage.getItem('userRole');
        if (savedRole) {
          setUserRole(savedRole);
          setCurrentPage(savedRole === 'therapist' ? 'dashboard' : 'client_dashboard');
        } else {
          setCurrentPage('role_select');
        }
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_IN' && session?.user) {
        setAuthUser(session.user);
        const savedRole = localStorage.getItem('userRole');
        if (savedRole) {
          setUserRole(savedRole);
          setCurrentPage(savedRole === 'therapist' ? 'dashboard' : 'client_dashboard');
        } else {
          setCurrentPage('role_select');
        }
      } else if (event === 'SIGNED_OUT') {
        setAuthUser(null);
        localStorage.removeItem('userRole');
        setCurrentPage('home');
      }
    });
    return () => subscription.unsubscribe();
  }, []);

  const handleGoogleLogin = async () => {
    await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin }
    });
  };

  const handleSignOut = async () => {
    localStorage.removeItem('userRole');
    await supabase.auth.signOut();
  };

  const navigateTo = (page, tab = activeTab) => {
    setCurrentPage(page);
    setActiveTab(tab);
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

  const loadProfileFromSupabase = async () => {
    if (supabase && supabase.from) {
      try {
        const { data, error } = await supabase
          .from('therapists_nosql')
          .select('*')
          .limit(1)
          .single();
        if (!error && data) {
          setTherapistProfile(data.profile_data || data);
        }
      } catch (e) {}
    }
  };

  useEffect(() => {
    loadProfileFromSupabase();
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
    setIsSavingProfile(true);
    setProfileSaveSuccess(false);
    try {
      if (supabase && supabase.from) {
        await supabase
          .from('therapists_nosql')
          .upsert([{ id: 'bengisu-profile-static-id', title: therapistProfile.title, profile_data: therapistProfile, updated_at: new Date().toISOString() }]);
      }
    } catch (err) {}
    setTimeout(() => {
      setIsSavingProfile(false);
      setProfileSaveSuccess(true);
      setTimeout(() => setProfileSaveSuccess(false), 3000);
    }, 800);
  };

  const handleLoginAction = () => {
    if (userRole === 'therapist') {
      navigateTo('dashboard');
    } else {
      navigateTo('client_dashboard');
    }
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
        patient_name: 'Canan Öz',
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
              <h1 className="text-2xl font-black text-slate-900">Klinik Giriş</h1>
              <p className="text-sm text-slate-400 mt-1">Güvenli yapay zeka terapi portalı</p>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-2xl">
                <button
                  type="button"
                  onClick={() => setUserRole('therapist')}
                  className={`py-2.5 text-sm font-bold rounded-xl transition-all ${userRole === 'therapist' ? 'bg-white text-indigo-600 shadow-md' : 'text-slate-500 hover:text-slate-800'}`}
                >
                  Terapist
                </button>
                <button
                  type="button"
                  onClick={() => setUserRole('client')}
                  className={`py-2.5 text-sm font-bold rounded-xl transition-all ${userRole === 'client' ? 'bg-white text-indigo-600 shadow-md' : 'text-slate-500 hover:text-slate-800'}`}
                >
                  Danışan
                </button>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1.5">E-Posta</label>
                <input
                  type="text"
                  className="w-full px-4 py-3 text-sm border border-slate-200 bg-slate-50 text-slate-900 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:bg-white transition-all"
                  defaultValue={userRole === 'therapist' ? "psk@bengisu.com" : "canan@oz.com"}
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1.5">Şifre</label>
                <input
                  type="password"
                  className="w-full px-4 py-3 text-sm border border-slate-200 bg-slate-50 text-slate-900 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:bg-white transition-all"
                  defaultValue="********"
                />
              </div>

              <button
                onClick={handleLoginAction}
                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-3.5 rounded-xl text-sm font-bold transition-all shadow-lg flex items-center justify-center gap-2"
              >
                {userRole === 'therapist' ? 'Klinik Hesabımla Giriş' : 'Danışan Portalına Giriş'}
                <ChevronRight className="w-4 h-4" />
              </button>

              <div className="relative flex items-center py-1">
                <div className="flex-1 border-t border-slate-200"></div>
                <span className="px-3 text-xs text-slate-400 font-medium">veya</span>
                <div className="flex-1 border-t border-slate-200"></div>
              </div>

              <button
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
            </div>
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
              onClick={() => { localStorage.setItem('userRole', 'therapist'); setUserRole('therapist'); navigateTo('dashboard'); }}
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
              onClick={() => { localStorage.setItem('userRole', 'client'); setUserRole('client'); navigateTo('client_dashboard'); }}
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
    const stats = [
      { label: "Aktif Danışan", value: activePatients.length, icon: Users, color: "bg-indigo-50 text-indigo-600 border-indigo-100" },
      { label: "Bugünkü Seans", value: 1, icon: Calendar, color: "bg-amber-50 text-amber-600 border-amber-100" },
      { label: "Aylık Gelir", value: "6.000 TL", icon: DollarSign, color: "bg-emerald-50 text-emerald-600 border-emerald-100" },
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

                  {/* Onaylı randevular */}
                  <div className="space-y-3">
                    <h3 className="text-base font-extrabold text-slate-700 flex items-center gap-2">
                      <CheckCircle className="w-4 h-4 text-emerald-500" />
                      Onaylı Randevular
                      {confirmed.length > 0 && (
                        <span className="text-xs font-bold bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full">{confirmed.length}</span>
                      )}
                    </h3>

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
                            <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${statusBadge(apt.status)}`}>
                              {statusLabel(apt.status)}
                            </span>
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
    const myAppointments = appointments.filter(a => a.patient_name === 'Canan Öz');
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
                onClick={() => setClientTab(item.key)}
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
              <div className="w-8 h-8 rounded-full bg-violet-100 flex items-center justify-center text-violet-700 font-black text-sm shrink-0">C</div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-800 truncate">Canan Öz</p>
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
                <p className="text-sm text-slate-500 mt-0.5">Hoş geldiniz, Canan Öz</p>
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
                    onClick={() => setClientTab('appointments')}
                    className="w-full bg-violet-700 hover:bg-violet-800 text-white text-xs font-bold py-2.5 rounded-xl transition-all"
                  >
                    Randevu Al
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
                            <button
                              onClick={() => handleSeansOdasıBaslat(1)}
                              className="mt-3 w-full bg-violet-700 hover:bg-violet-800 text-white text-xs font-bold py-2.5 rounded-xl transition-all flex items-center justify-center gap-1.5"
                            >
                              <Video className="w-3.5 h-3.5" /> Seansa Bağlan
                            </button>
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
                        <span className={`text-xs font-bold px-2.5 py-1 rounded-full shrink-0 ${statusBadge(apt.status)}`}>{statusLabel(apt.status)}</span>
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
                        <span className={`text-xs font-bold px-2.5 py-1 rounded-full shrink-0 ${statusBadge(apt.status)}`}>{statusLabel(apt.status)}</span>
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
            <div className="p-8 max-w-2xl">
              <div className="mb-6">
                <h1 className="text-2xl font-black text-slate-900">Ayarlar</h1>
                <p className="text-sm text-slate-500 mt-0.5">Hesap ve bildirim tercihleriniz</p>
              </div>
              <div className="space-y-4">
                {[
                  { label: 'Ad Soyad', value: 'Canan Öz', type: 'text' },
                  { label: 'E-posta', value: 'canan@oz.com', type: 'email' },
                  { label: 'Telefon', value: '+90 555 000 00 00', type: 'tel' },
                ].map((f, i) => (
                  <div key={i} className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-2">{f.label}</label>
                    <input
                      type={f.type}
                      defaultValue={f.value}
                      className="w-full px-3 py-2.5 text-sm border border-gray-200 bg-gray-50 rounded-xl focus:outline-none focus:ring-2 focus:ring-violet-500/20 transition-all"
                    />
                  </div>
                ))}
                <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-bold text-slate-800">E-posta Bildirimleri</p>
                      <p className="text-xs text-slate-400 mt-0.5">Randevu onayları için e-posta al</p>
                    </div>
                    <div className="w-10 h-5 bg-violet-600 rounded-full flex items-center justify-end px-0.5 cursor-pointer">
                      <div className="w-4 h-4 bg-white rounded-full shadow"></div>
                    </div>
                  </div>
                </div>
                <button className="w-full bg-violet-700 hover:bg-violet-800 text-white text-sm font-bold py-3 rounded-xl transition-all">
                  Değişiklikleri Kaydet
                </button>
                <button onClick={handleSignOut} className="w-full border border-rose-200 text-rose-600 hover:bg-rose-50 text-sm font-bold py-3 rounded-xl transition-all">
                  Çıkış Yap
                </button>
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
