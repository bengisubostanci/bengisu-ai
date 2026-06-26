import React, { useState, useEffect, useRef } from 'react';
import { 
  Activity, Video, Mic, MicOff, Shield, Settings, AlertCircle, 
  User, CheckCircle, Clock, Search, Sliders, MessageSquare, 
  ChevronRight, Brain, Plus, Sparkles, Send, FileText, ChevronLeft, UserPlus,
  Users, Calendar, Globe, ArrowRight, Check, Star, Lock, Save, Edit3, Home,
  DollarSign, Award, Bookmark, Radio, ShieldAlert
} from 'lucide-react';
import { supabase } from './supabaseClient';

export default function App() {
  // Global Sayfa, Rol ve Tema Yönetimi
  const [userRole, setUserRole] = useState('therapist'); 
  const [currentPage, setCurrentPage] = useState('home'); 
  const [activeTab, setActiveTab] = useState('appointments'); 

  // NoSQL Veri Tabanı Seans ID Sistemi
  const [activeSessionId, setActiveSessionId] = useState(null);

  // Mikrofon ve Ses Tanıma State'leri
  const [isListening, setIsListening] = useState(false);
  const [transcripts, setTranscripts] = useState([
    { id: 1, speaker: "Danışan (Canan Öz)", time: "14:02:11", text: "Geçen Salı günü iş yerinde aniden göğsüm sıkışmaya başladı. Nefes alamayacak gibi hissettim." }
  ]);
  const recognitionRef = useRef(null);

  // Kamera ve WebRTC Bağlantı Sistemleri
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState(null);
  const mainVideoRef = useRef(null); 
  const pipVideoRef = useRef(null);  
  const localStreamRef = useRef(null);
  const peerConnectionRef = useRef(null);
  const realtimeChannelRef = useRef(null);

  // Klinik Dashboard ve Grafik Verileri
  const [activePatients] = useState([
    { id: 1, name: "Canan Öz", status: "Seans Zamanı", type: "Anksiyete / Panik Bozukluk", lastSession: "2 hafta önce", time: "Bugün 14:00", attendance: "%100", totalSessions: 8, revenue: "2,400 TL" },
    { id: 2, name: "Ahmet Yılmaz", status: "Aktif", type: "Depresif Bozukluk", lastSession: "5 gün önce", time: "Yarın 11:30", attendance: "%85", totalSessions: 12, revenue: "3,600 TL" }
  ]);

  // Terapist Profil State'i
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

  // 🧭 TARAYICI GERİ-İLERİ BUTONU YÖNETİMİ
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

  // Veri Tabanından Profil Bilgilerini Çekme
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
  }, []);

  useEffect(() => {
    if (currentPage === 'client_dashboard') {
      loadProfileFromSupabase();
    }
  }, [currentPage]);

  // 🌐 SUPABASE REALTIME CANLI SEANS VE TRANSKRİPT DİNLEME MOTORU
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

  // 📹 WebRTC + SUPABASE BROADCAST SİNYALLEŞME BAĞLANTI SİSTEMİ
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

  const theme = {
    bg: "bg-[#f8fafc] text-slate-700",
    card: "bg-white backdrop-blur-md border border-slate-200/60 shadow-xl rounded-2xl",
    sidebar: "bg-gradient-to-b from-slate-900 to-indigo-950 text-white border-r border-slate-800",
    header: "border-b border-slate-200/60 bg-white/80 backdrop-blur-md",
    navActive: "bg-gradient-to-r from-indigo-500/10 to-violet-500/5 text-indigo-600 font-bold border-l-4 border-indigo-600 shadow-sm rounded-r-xl"
  };

  // --- ANASAYFA ---
  if (currentPage === 'home') {
    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-50 via-white to-slate-50 text-slate-800 font-sans selection:bg-indigo-100">
        <nav className="max-w-7xl mx-auto px-6 py-4 flex justify-between items-center bg-white/70 backdrop-blur-md sticky top-0 z-50 border-b border-slate-100 shadow-sm">
          <div className="flex items-center gap-3">
            <img src="/logo.png" alt="Bengisu-AI" className="h-9 w-auto object-contain" />
            <span className="font-black text-slate-900 text-xl tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-slate-900 to-indigo-950">Bengisu-AI</span>
          </div>
          <button onClick={() => navigateTo('login')} className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold px-6 py-3 rounded-xl shadow-lg transition-all flex items-center gap-2">
            <Lock className="w-3.5 h-3.5" />
            <span>Klinik Girişi</span>
          </button>
        </nav>

        <header className="max-w-7xl mx-auto px-6 pt-20 pb-24 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-gradient-to-r from-indigo-50 to-violet-50 border border-indigo-100 rounded-full text-indigo-700 text-xs font-bold shadow-sm">
              <Sparkles className="w-3.5 h-3.5 text-indigo-600 animate-pulse" />
              <span>Yapay Zeka Destekli Yeni Nesil Psikoterapi Portalı</span>
            </div>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-slate-900 tracking-tight leading-none">
              Klinik Psikolojide <br />
              <span className="bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 via-purple-600 to-violet-600">Veri Odaklı HUD Dönemi</span>
            </h1>
            <p className="text-base sm:text-lg text-slate-500 max-w-2xl font-medium leading-relaxed">
              Bengisu-AI, Bilişsel Davranışçı Terapi (BDT) ekolünü, gerçek zamanlı ses deşifre motoru, canlı DSM-5 somatik sıkışma grafikleri ve bulut tabanlı güvenli NoSQL altyapısı ile harmanlayan yapay zeka destekli bir psikolog asistanı ve terapi platformudur.
            </p>
            <div className="pt-4 flex justify-center lg:justify-start">
              <button onClick={() => navigateTo('login')} className="bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold px-8 py-4 rounded-xl shadow-xl flex items-center gap-2 transition-all">
                <span>Hemen Keşfetmeye Başla</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
          
          <div className="lg:col-span-5 flex justify-center">
            <div className="relative w-72 h-72 sm:w-85 sm:h-85 bg-gradient-to-tr from-indigo-500/10 via-purple-500/5 to-violet-500/10 rounded-[48px] flex items-center justify-center shadow-2xl border border-white p-8">
              <div className="absolute inset-6 bg-gradient-to-br from-white to-slate-50 rounded-[36px] p-6 flex flex-col items-center justify-center shadow-inner overflow-hidden border border-slate-100">
                <img src="/logo.png" alt="Bengisu-AI" className="w-24 h-auto object-contain mb-2" />
                <span className="font-black text-slate-900 tracking-tight text-lg">Bengisu-AI</span>
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">Live Engine</span>
              </div>
              <div className="absolute -top-4 -right-4 bg-white px-4 py-2 rounded-2xl shadow-lg border border-slate-100 flex items-center gap-2">
                <Activity className="w-4 h-4 text-rose-500 animate-pulse" />
                <span className="text-[10px] font-black text-slate-700">Canlı DSM-5 Analizi</span>
              </div>
            </div>
          </div>
        </header>
      </div>
    );
  }

  // --- KLİNİK GİRİŞ EKRANI ---
  if (currentPage === 'login') {
    return (
      <div className="min-h-screen bg-gradient-to-tr from-slate-900 via-indigo-950 to-slate-900 flex items-center justify-center font-sans p-4 relative overflow-hidden">
        <div className="w-full max-w-md p-8 bg-white/90 backdrop-blur-xl border border-white/20 shadow-2xl rounded-3xl relative">
          <button onClick={() => navigateTo('home')} className="absolute top-6 left-6 p-2 text-slate-400 hover:text-slate-600 border border-slate-200/60 bg-white rounded-xl shadow-sm transition-all"><ChevronLeft className="w-4 h-4" /></button>
          
          <div className="flex flex-col items-center mt-6 mb-6">
            <img src="/logo.png" alt="Bengisu-AI" className="w-14 h-auto object-contain mb-3" />
            <h1 className="text-2xl font-black text-center text-slate-900 tracking-tight">Bengisu-AI Giriş</h1>
            <p className="text-xs text-center text-slate-400 font-medium mt-1">Yapay Zeka Destekli Güvenli Klinik Portalı</p>
          </div>

          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-2 p-1.5 bg-slate-100 rounded-2xl mb-2">
              <button type="button" onClick={() => setUserRole('therapist')} className={`py-2.5 text-xs font-bold rounded-xl transition-all ${userRole === 'therapist' ? 'bg-white text-indigo-600 shadow-md' : 'text-slate-500 hover:text-slate-800'}`}>Terapist Modu</button>
              <button type="button" onClick={() => setUserRole('client')} className={`py-2.5 text-xs font-bold rounded-xl transition-all ${userRole === 'client' ? 'bg-white text-indigo-600 shadow-md' : 'text-slate-500 hover:text-slate-800'}`}>Danışan Modu</button>
            </div>

            <div>
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5 pl-1">E-Posta Adresi</label>
              <input type="text" className="w-full px-4 py-3 text-xs border border-slate-200 bg-white text-slate-900 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20" defaultValue={userRole === 'therapist' ? "psk@bengisu.com" : "canan@oz.com"} />
            </div>
            <div>
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5 pl-1">Şifre</label>
              <input type="password" className="w-full px-4 py-3 text-xs border border-slate-200 bg-white text-slate-900 rounded-xl focus:outline-none" defaultValue="********" />
            </div>
            
            <button onClick={handleLoginAction} className="w-full bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white py-3.5 rounded-xl text-xs font-bold transition-all shadow-xl flex items-center justify-center gap-2 mt-2">
              <span>{userRole === 'therapist' ? 'Klinik Hesabımla Güvenli Giriş' : 'Danışan Portalı Girişi'}</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  // --- TERAPİST DASHBOARD PANELİ ---
  if (currentPage === 'dashboard') {
    return (
      <div className="min-h-screen bg-slate-50 text-slate-700 flex flex-col font-sans overflow-hidden">
        <header className="px-6 py-3.5 flex justify-between items-center z-10 bg-white border-b border-slate-200 shadow-sm">
          <div className="flex items-center gap-3">
            <img src="/logo.png" alt="Bengisu-AI" className="h-8 w-auto object-contain" />
            <span className="font-black text-slate-900 text-base tracking-tight">Bengisu-AI Klinik Konsolu</span>
            <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/60 animate-pulse flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
              Bulut Bağlantısı Aktif
            </span>
          </div>
          <button onClick={() => navigateTo('home')} className="text-xs border px-4 py-2 rounded-xl text-rose-600 bg-rose-50/60 border-rose-100 font-bold hover:bg-rose-50 transition-all">Güvenli Çıkış</button>
        </header>

        <div className="flex-1 flex overflow-hidden">
          <aside className="w-64 p-4 flex flex-col justify-between bg-gradient-to-b from-slate-900 via-slate-950 to-indigo-950 text-slate-300 border-r border-slate-800 shadow-2xl">
            <div className="space-y-2">
              <span className="text-[10px] font-black uppercase tracking-widest px-3 block mb-4 text-slate-500">Klinik Yönetimi</span>
              <button onClick={() => navigateTo('dashboard', 'appointments')} className={`w-full px-4 py-3 rounded-xl text-xs text-left flex items-center gap-3 transition-all ${activeTab === 'appointments' ? 'bg-indigo-600 text-white font-bold shadow-lg shadow-indigo-600/20' : 'text-slate-400 hover:bg-white/5 hover:text-white'}`}><Calendar className="w-4 h-4" /> Seans Randevuları</button>
              <button onClick={() => navigateTo('dashboard', 'profile')} className={`w-full px-4 py-3 rounded-xl text-xs text-left flex items-center gap-3 transition-all ${activeTab === 'profile' ? 'bg-indigo-600 text-white font-bold shadow-lg shadow-indigo-600/20' : 'text-slate-400 hover:bg-white/5 hover:text-white'}`}><Edit3 className="w-4 h-4" /> Profilimi Düzenle</button>
            </div>
            <div className="p-4 rounded-2xl bg-white/5 border border-white/10 text-xs font-bold text-indigo-200 truncate">
              {therapistProfile.title}
            </div>
          </aside>

          <main className="flex-1 p-8 overflow-y-auto max-w-5xl mx-auto w-full">
            {activeTab === 'appointments' && (
              <div className="space-y-6">
                <div className="border-l-4 border-indigo-600 pl-4 py-0.5">
                  <h2 className="text-xl font-black text-slate-900 tracking-tight">Bugünkü Klinik Seans Listesi</h2>
                  <p className="text-xs text-slate-400 font-medium mt-0.5">Danışanlarınızın listesinden tek tıkla gelişmiş canlı HUD odasını tetikleyin.</p>
                </div>

                <div className="grid grid-cols-1 gap-4">
                  {activePatients.map(patient => (
                    <div key={patient.id} className="p-6 border border-slate-200/70 bg-white rounded-2xl shadow-xl shadow-slate-100/40 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 hover:border-indigo-200 hover:shadow-2xl transition-all duration-300">
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-2">
                          <h4 className="font-extrabold text-base text-slate-900">{patient.name}</h4>
                          <span className={`text-[10px] font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider ${patient.status === 'Seans Zamanı' ? 'bg-amber-50 text-amber-700 border border-amber-200 animate-pulse' : 'bg-emerald-50 text-emerald-700 border border-emerald-100'}`}>{patient.status}</span>
                        </div>
                        <p className="text-xs text-slate-500 font-semibold">{patient.type} <span className="text-slate-300 mx-1.5">•</span> Son Seans: {patient.lastSession}</p>
                        <div className="text-[11px] text-slate-400 font-medium flex items-center gap-4 pt-1">
                          <span className="flex items-center gap-1.5 bg-slate-50 px-2 py-1 rounded-md border border-slate-100"><Clock className="w-3.5 h-3.5 text-slate-400" /> {patient.time}</span>
                          <span className="flex items-center gap-1.5 bg-slate-50 px-2 py-1 rounded-md border border-slate-100"><CheckCircle className="w-3.5 h-3.5 text-emerald-500" /> Devam: {patient.attendance}</span>
                        </div>
                      </div>

                      <button onClick={() => handleSeansOdasıBaslat(patient.id)} className="bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white text-xs font-bold px-5 py-3 rounded-xl shadow-lg transition-all flex items-center gap-2 w-full sm:w-auto justify-center">
                        <Video className="w-4 h-4" />
                        <span>Canlı Seans HUD Odasını Başlat</span>
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'profile' && (
              <div className="space-y-6">
                <div className="border-l-4 border-indigo-600 pl-4 py-0.5">
                  <h2 className="text-xl font-black text-slate-900 tracking-tight">Terapist Profil Kartı Yönetimi</h2>
                  <p className="text-xs text-slate-400 font-medium mt-0.5">Buraya eklediğiniz bilgiler otomatik olarak Danışan Panelindeki "Terapist Bilgisi" alanında listelenir.</p>
                </div>

                {profileSaveSuccess && (
                  <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold rounded-xl flex items-center gap-2 shadow-md animate-pulse">
                    <CheckCircle className="w-4 h-4 text-emerald-600" />
                    <span>Profil bilgileriniz başarıyla bulut veri tabanına kaydedildi ve canlı kullanıma açıldı!</span>
                  </div>
                )}

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                  <div className="lg:col-span-8 bg-white border border-slate-200 shadow-xl rounded-3xl p-6">
                    <form onSubmit={handleSaveProfile} className="space-y-6">
                      <div className="bg-slate-50 border border-slate-100 p-4 rounded-2xl flex items-center gap-4">
                        <img src="/logo.png" alt="Bengisu-AI" className="w-10 h-auto object-contain" />
                        <div>
                          <h3 className="font-extrabold text-sm text-slate-800">Klinik Kimlik & Kartvizit Portu</h3>
                          <p className="text-xs text-slate-400">Danışanlarınızın sizi bulabilmesi için genel görünüm ayarları.</p>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="text-[10px] font-black text-slate-400 tracking-wider block mb-1.5 pl-1">Unvan ve Tam İsim</label>
                          <input type="text" value={therapistProfile.title} onChange={(e) => setTherapistProfile({...therapistProfile, title: e.target.value})} className="w-full px-4 py-3 text-xs border border-slate-200 bg-slate-50/60 text-slate-900 font-bold rounded-xl focus:outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500/10" required />
                        </div>
                        <div>
                          <label className="text-[10px] font-black text-slate-400 tracking-wider block mb-1.5 pl-1">Uzmanlık Alanları (OKB, Anksiyete vb.)</label>
                          <input type="text" value={therapistProfile.specialties} onChange={(e) => setTherapistProfile({...therapistProfile, specialties: e.target.value})} className="w-full px-4 py-3 text-xs border border-slate-200 bg-slate-50/60 text-slate-900 font-semibold rounded-xl focus:outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500/10" />
                        </div>
                      </div>

                      <div>
                        <label className="text-[10px] font-black text-slate-400 tracking-wider block mb-1.5 pl-1">Tek Seans Ücreti (TL)</label>
                        <div className="relative">
                          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400"><DollarSign className="w-4 h-4" /></div>
                          <input type="number" value={therapistProfile.sessionFee} onChange={(e) => setTherapistProfile({...therapistProfile, sessionFee: e.target.value})} className="w-full pl-10 pr-4 py-3 text-xs border border-slate-200 bg-slate-50/60 text-slate-900 font-bold rounded-xl focus:outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500/10" />
                        </div>
                      </div>

                      <div>
                        <label className="text-[10px] font-black text-slate-400 tracking-wider block mb-1.5 pl-1">Biyografi & BDT Klinik Özgeçmişi</label>
                        <textarea rows="5" value={therapistProfile.bio} onChange={(e) => setTherapistProfile({...therapistProfile, bio: e.target.value})} className="w-full px-4 py-3 text-xs border border-slate-200 bg-slate-50/60 text-slate-900 font-medium rounded-xl focus:outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500/10 leading-relaxed"></textarea>
                      </div>

                      <div className="pt-2 border-t border-slate-100 flex justify-end">
                        <button type="submit" disabled={isSavingProfile} className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold px-6 py-3.5 rounded-xl shadow-lg shadow-indigo-600/10 flex items-center gap-2 transition-all">
                          <Save className="w-4 h-4" />
                          <span>{isSavingProfile ? "NoSQL Senkronizasyonu Açık..." : "Profil Bilgilerini Canlı Veritabanına Kaydet"}</span>
                        </button>
                      </div>
                    </form>
                  </div>

                  <div className="lg:col-span-4 space-y-4 sticky top-6">
                    <span className="text-[10px] font-black tracking-widest uppercase text-slate-400 block pl-1">Danışan Kartı Önizlemesi</span>
                    <div className="border border-slate-200 bg-gradient-to-b from-white to-slate-50 p-6 rounded-3xl shadow-xl space-y-4 relative overflow-hidden">
                      <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-500/5 rounded-full blur-2xl"></div>
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-indigo-600 to-violet-600 flex items-center justify-center text-white font-black text-sm shadow-md">
                          {therapistProfile.title ? therapistProfile.title.split(' ').pop().charAt(0) : 'B'}
                        </div>
                        <div>
                          <h4 className="font-extrabold text-sm text-slate-900">{therapistProfile.title}</h4>
                          <p className="text-[10px] bg-indigo-50 border border-indigo-100 text-indigo-700 px-2.5 py-0.5 rounded-md font-black inline-block uppercase tracking-wider mt-0.5">Uzm. Klinik Psikolog</p>
                        </div>
                      </div>
                      <div className="border-t border-slate-100 my-2"></div>
                      <p className="text-xs text-slate-500 leading-relaxed font-semibold h-24 overflow-y-auto pr-1">{therapistProfile.bio}</p>
                      
                      <div className="space-y-2 pt-2">
                        <div className="text-[11px] font-bold text-slate-400 flex items-center gap-1.5"><Award className="w-3.5 h-3.5 text-indigo-500" /> Uzmanlıklar: <span className="text-slate-700 font-extrabold truncate max-w-[140px] ml-auto">{therapistProfile.specialties || "Belirtilmedi"}</span></div>
                        <div className="text-[11px] font-bold text-slate-400 flex items-center gap-1.5"><DollarSign className="w-3.5 h-3.5 text-indigo-500" /> Seans Bedeli: <span className="text-indigo-600 font-black ml-auto">{therapistProfile.sessionFee} TL</span></div>
                        <div className="text-[11px] font-bold text-slate-400 flex items-center gap-1.5"><Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" /> Klinik Skor: <span className="text-amber-600 font-black ml-auto">★ {therapistProfile.rating}</span></div>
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
    return (
      <div className="min-h-screen bg-slate-50 text-slate-700 flex flex-col font-sans overflow-hidden">
        <header className="px-6 py-4 flex justify-between items-center z-10 bg-white border-b border-slate-200 shadow-sm">
          <div className="flex items-center gap-3">
            <img src="/logo.png" alt="Bengisu-AI" className="h-8 w-auto object-contain" />
            <span className="font-black text-slate-900 text-base tracking-tight">Bengisu-AI Danışan Portalı</span>
          </div>
          <button onClick={() => navigateTo('home')} className="text-xs border px-4 py-2 rounded-xl text-rose-600 bg-rose-50/60 border-rose-100 font-bold hover:bg-rose-50 transition-all">Güvenli Çıkış</button>
        </header>

        <div className="flex-1 flex overflow-hidden">
          <aside className="w-64 p-4 flex flex-col justify-between bg-gradient-to-b from-slate-900 to-slate-950 text-slate-300 border-r border-slate-800 shadow-xl">
            <div className="space-y-1.5">
              <span className="text-[10px] font-black uppercase tracking-widest px-3 block mb-3 text-slate-400">Kullanıcı Menüsü</span>
              <button className="w-full px-4 py-3 rounded-xl text-xs text-left flex items-center gap-3 bg-white/5 text-white font-bold border-l-4 border-indigo-500"><Home className="w-4 h-4 text-indigo-400" /> Klinik Genel Durum</button>
            </div>
            <div className="p-3.5 bg-slate-800/40 border border-slate-800 rounded-xl text-xs font-semibold text-slate-400 truncate">Danışan: Canan Öz</div>
          </aside>

          <main className="flex-1 p-8 overflow-y-auto max-w-5xl mx-auto w-full space-y-8">
            <div className="p-6 bg-gradient-to-r from-indigo-600 via-indigo-700 to-violet-700 rounded-3xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-5 shadow-xl shadow-indigo-600/20 relative overflow-hidden group">
              <div className="space-y-1 text-white relative z-10">
                <h3 className="font-black text-lg flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping"></span>
                  Aktif Terapi Odası Hazır!
                </h3>
                <p className="text-xs text-indigo-100 font-medium">Uzm. Psk. Bengisu Bostancı canlı seans odasını başlattı. Katılmak için bekletiliyorsunuz.</p>
              </div>
              <button onClick={() => handleSeansOdasıBaslat(1)} className="bg-white hover:bg-slate-50 text-indigo-700 text-xs font-black px-6 py-3.5 rounded-xl shadow-lg transition-all flex items-center gap-2 w-full sm:w-auto justify-center">
                <Video className="w-4 h-4 text-indigo-600" />
                <span>Canlı Seansa Bağlan</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="md:col-span-2 space-y-4">
                <h2 className="text-base font-black text-slate-900 tracking-tight flex items-center gap-2">
                  <FileText className="w-4 h-4 text-slate-400" />
                  Aktif Klinik BDT Ödevlerim
                </h2>
                <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3 shadow-xl">
                  {clientHomework.map(hw => (
                    <button key={hw.id} onClick={() => handleToggleHomework(hw.id)} className={`w-full p-4 border rounded-xl text-xs text-left flex items-center justify-between transition-all duration-200 ${hw.done ? 'bg-indigo-50/40 border-indigo-100/60 text-slate-400 line-through' : 'bg-slate-50/80 border-slate-200/80 text-slate-700 font-semibold hover:border-slate-300 hover:bg-white'}`}>
                      <span className="font-semibold pr-4">{hw.task}</span>
                      <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${hw.done ? 'bg-indigo-600 border-indigo-600 text-white' : 'border-slate-300 bg-white'}`}>{hw.done && "✓"}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-4">
                <h2 className="text-base font-black text-slate-900 tracking-tight flex items-center gap-2">
                  <Bookmark className="w-4 h-4 text-slate-400" />
                  Terapist Bilgisi
                </h2>
                <div className="border border-slate-200 bg-white p-5 rounded-2xl shadow-xl space-y-4 relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-tr from-indigo-500/10 to-transparent rounded-full blur-xl"></div>
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-600 flex items-center justify-center text-white font-black text-sm shadow-md">
                      {therapistProfile.title ? therapistProfile.title.split(' ').pop().charAt(0) : 'B'}
                    </div>
                    <div>
                      <h4 className="font-extrabold text-sm text-slate-900">{therapistProfile.title}</h4>
                      <p className="text-[10px] bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded-md font-black inline-block uppercase tracking-wider mt-0.5">Uzm. Klinik Psikolog</p>
                    </div>
                  </div>
                  <div className="border-t border-slate-100 my-1"></div>
                  <p className="text-xs text-slate-500 leading-relaxed font-semibold max-h-32 overflow-y-auto pr-1">{therapistProfile.bio}</p>
                  <div className="border-t border-slate-100 pt-3 space-y-2 text-xs font-bold text-slate-400">
                    <div className="flex justify-between"><span>Uzmanlıklar:</span><span className="font-extrabold text-slate-700 truncate max-w-[140px]">{therapistProfile.specialties}</span></div>
                    <div className="flex justify-between"><span>Seans Bedeli:</span><span className="font-black text-indigo-600">{therapistProfile.sessionFee} TL</span></div>
                    <div className="flex justify-between items-center"><span>Klinik Puanı:</span><span className="text-amber-500 font-extrabold flex items-center gap-1">★ {therapistProfile.rating}</span></div>
                  </div>
                </div>
              </div>
            </div>
          </main>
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
            <button onClick={() => navigateTo(userRole === 'therapist' ? 'dashboard' : 'client_dashboard')} className="p-2 border border-slate-800 rounded-xl bg-slate-950 text-slate-400 hover:text-white hover:border-slate-700 transition-all shadow-lg"><ChevronLeft className="w-4 h-4" /></button>
            <div className="flex items-center gap-2">
              <img src="/logo.png" alt="Bengisu-AI" className="h-6 w-auto object-contain brightness-120" />
              <span className="font-black text-sm tracking-widest text-white uppercase bg-clip-text text-transparent bg-gradient-to-r from-white via-slate-200 to-slate-400">Bengisu-AI Live Engine</span>
            </div>
          </div>
          
          <div className="text-xs font-black text-indigo-400 bg-indigo-950/40 border border-indigo-100/10 px-4 py-2 rounded-xl backdrop-blur-sm shadow-inner uppercase tracking-wider">
            Kanal: <span className="text-white font-black">{userRole === 'therapist' ? 'Terapist Konsolu' : 'Danışan Ekranı'}</span>
          </div>

          {userRole === 'therapist' ? (
            <button onClick={toggleListening} className={`px-5 py-2.5 rounded-xl text-xs font-black tracking-wide uppercase flex items-center gap-2 shadow-xl transition-all duration-300 ${isListening ? 'bg-rose-600 text-white animate-pulse shadow-rose-600/30 border border-rose-500' : 'bg-indigo-600 text-white shadow-indigo-600/30 hover:bg-indigo-500 border border-indigo-500'}`}>
              {isListening ? <MicOff className="w-4 h-4 animate-bounce" /> : <Mic className="w-4 h-4" />}
              <span>{isListening ? "Deşifre Aktif" : "Sesi Deşifre Et"}</span>
            </button>
          ) : (
            <div className="text-xs px-4 py-2 bg-slate-900/80 border border-slate-800 text-slate-400 font-extrabold uppercase tracking-widest rounded-xl flex items-center gap-2">
              <Radio className="w-3.5 h-3.5 text-emerald-400 animate-pulse" /> Seans Korumalı
            </div>
          )}
        </div>

        <div className="flex-1 grid grid-cols-12 gap-5 p-5 overflow-hidden relative z-10">
          <div className={`flex flex-col gap-4 overflow-hidden relative ${userRole === 'therapist' ? 'col-span-8' : 'col-span-12'}`}>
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
              
              <div className="absolute top-5 right-5 w-56 h-38 rounded-2xl overflow-hidden border-2 border-indigo-500 shadow-[0_0_15px_rgba(99,102,241,0.3)] bg-slate-950">
                <video ref={pipVideoRef} autoPlay playsInline muted className="w-full h-full object-cover transform -scale-x-100" />
                <div className="absolute bottom-2 left-2 bg-slate-950/80 border border-slate-800 px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider">Siz</div>
              </div>
            </div>

            {/* Alt DSM Grafikleri */}
            {userRole === 'therapist' ? (
              <div className="grid grid-cols-3 gap-4 h-38">
                {dsmSemptomlar.map(s => (
                  <div key={s.id} className="p-4.5 bg-slate-900/60 border border-slate-800/80 rounded-2xl flex flex-col justify-between shadow-xl backdrop-blur-sm relative overflow-hidden group">
                    <span className="text-[10px] font-black tracking-widest uppercase text-slate-400 truncate pl-0.5">{s.ad}</span>
                    <div className="space-y-2 mt-2">
                      <div className="flex justify-between items-baseline">
                        <span className="text-2xl font-black text-white tracking-tight">%{s.oran}</span>
                      </div>
                      <div className="w-full h-2 bg-slate-950 rounded-full overflow-hidden border border-slate-800">
                        <div className={`h-full bg-gradient-to-r ${s.color} rounded-full transition-all duration-500 shadow-[0_0_8px] ${s.glow}`} style={{ width: `${s.oran}%` }}></div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="bg-slate-900/60 border border-slate-800 p-5 rounded-2xl h-38 flex flex-col justify-between backdrop-blur-sm">
                <span className="text-xs font-black uppercase tracking-widest text-indigo-400 flex items-center gap-2">Seans İçi Aktif BDT Ödevlerim</span>
                <div className="grid grid-cols-2 gap-4 mt-2">
                  {clientHomework.map(hw => (
                    <div key={hw.id} className="p-3 border rounded-xl text-xs bg-slate-950/90 border-slate-800 text-slate-300 font-medium truncate flex items-center gap-2">
                      <div className={`w-2 h-2 rounded-full ${hw.done ? 'bg-emerald-400' : 'bg-indigo-400 animate-pulse'}`}></div>
                      {hw.task}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {userRole === 'therapist' && (
            <div className="col-span-4 flex flex-col gap-4 overflow-hidden">
              <div className="flex-1 bg-slate-900/60 border border-slate-800/80 rounded-[24px] p-5 flex flex-col overflow-hidden backdrop-blur-sm shadow-xl">
                <span className="text-[10px] font-black tracking-widest uppercase text-indigo-400 mb-3 block pl-0.5">Satır İçi Canlı Transkript</span>
                <div className="flex-1 overflow-y-auto space-y-3.5 pr-1 text-xs">
                  {transcripts.map(t => (
                    <div key={t.id} className={`p-3.5 border rounded-xl transition-all ${t.speaker.includes('Danışan') ? 'bg-slate-950/60 border-slate-800 text-slate-200' : 'bg-indigo-950/30 border-indigo-900/40 text-indigo-200'}`}>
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
                <span className="text-[10px] font-black tracking-widest uppercase text-slate-400 block pl-0.5">Klinik Seans Notları</span>
                <div className="flex gap-2">
                  <input type="text" value={inputNote} onChange={(e) => setInputNote(e.target.value)} className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-indigo-500 font-semibold transition-all" placeholder="Örn: Somatik yakınmalar arttı..." onKeyDown={(e) => e.key === 'Enter' && handleNotEkle()} />
                  <button onClick={handleNotEkle} className="p-2.5 bg-indigo-600 hover:bg-indigo-500 rounded-xl text-white shadow-lg shadow-indigo-600/20 transition-all shrink-0"><Plus className="w-4 h-4" /></button>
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