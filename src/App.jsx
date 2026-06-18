import { useEffect, useMemo, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import {
  ArrowLeft,
  Bell,
  CarTaxiFront,
  Check,
  ChevronDown,
  CircleHelp,
  Database,
  Eye,
  Languages,
  Lock,
  MessageCircle,
  RefreshCw,
  Send,
  Share2,
  ShieldCheck,
  Users,
  X
} from 'lucide-react';

const cityData = {
  newYork: {
    emoji: '🗽',
    map: 'grid',
    accent: '#ffd166',
    locations: [
      'Times Square',
      'Central Park',
      'Grand Central Terminal',
      'Brooklyn Bridge',
      'Wall Street',
      'JFK Terminal 4',
      'Washington Square Park',
      'SoHo'
    ]
  },
  bangalore: {
    emoji: '🌧️',
    map: 'traffic',
    accent: '#ffc107',
    locations: [
      'Kempegowda Airport',
      'MG Road',
      'Indiranagar',
      'Koramangala',
      'Whitefield',
      'Electronic City',
      'Majestic',
      'Cubbon Park',
      'Brigade Road'
    ]
  },
  seoul: {
    emoji: '🏙️',
    map: 'neon',
    accent: '#7dd3fc',
    locations: [
      'Gangnam Station',
      'Hongdae',
      'Myeongdong',
      'Seoul Station',
      'Itaewon',
      'COEX Mall',
      'Gyeongbokgung Palace',
      'Dongdaemun',
      'Lotte World Tower'
    ]
  }
};

const copy = {
  en: {
    currentLanguage: 'English',
    appTag: 'Fake cab booking game',
    address: 'Pickup city',
    searchPlaceholder: 'Select pickup and destination',
    reset: 'Reset',
    banner: 'DEMO / MOCKUP only - no real taxi, no payment, no real location tracking.',
    safetyBanner:
      'Big safety note: do not share your real name, phone number, exact address, payment info, or private details. EazeeCab is just a fun fake cab game.',
    heroTitle: 'Your cab is almost here. Forever.',
    heroSub:
      'Book a fake cab, watch one suspiciously busy driver circle the city, chat with him, and decide whether strangers can share your ride.',
    noRealRide: 'No real ride',
    aiDriver: 'AI driver chat',
    safeShare: 'Preset rider chat',
    booking: 'Book EazeeCab',
    bookingSub: 'Pick a city, pickup, destination, and ride type.',
    city: 'City',
    pickup: 'Pickup',
    destination: 'Destination',
    rideType: 'Ride type',
    mini: 'Eazee Mini',
    sedan: 'Eazee Sedan',
    chaos: 'Chaos XL',
    fare: 'Fake fare',
    demand: 'Drama fee',
    total: 'Total pretend fare',
    book: 'Book fake cab',
    trackingTitle: 'Cab tracking',
    trackingSub: 'Everyone here sees the same cab, but nobody is supposed to notice.',
    eta: 'min',
    etaLabel: 'arrival-ish',
    driver: 'Driver',
    status: 'Current status',
    riders: 'Nearby riders',
    roomHint: 'Hidden shared cab',
    shareTitle: 'Cab share request',
    accept: 'Accept share',
    decline: 'No, move them',
    driverChat: 'Driver chat',
    driverInput: 'Ask the driver why he is like this',
    playerChat: 'Cab chat',
    gossipTarget: 'Ping target',
    everyone: 'Everyone',
    chatTab: 'Chat',
    pingTab: 'Ping',
    driverTab: 'Driver roast',
    dayTab: 'My day',
    chatPlaceholder: 'Type a safe cab message',
    send: 'Send',
    timeline: 'Ride log',
    restart: 'New booking',
    waiting: 'Waiting for driver negotiation...',
    connect: 'Connecting to dispatch...',
    fallbackDriver: 'Ravi Kim',
    call: 'Ping',
    shareOnly: 'Chat with riders, ping someone, or roast the driver. Contact info is blocked.',
    safety: 'No numbers, no names, no real addresses.',
    help: 'Help',
    close: 'Close'
  },
  ko: {
    currentLanguage: '한국어',
    appTag: '가짜 택시 예약 게임',
    address: '픽업 도시',
    searchPlaceholder: '픽업과 목적지를 선택하세요',
    reset: '초기화',
    banner: 'DEMO / MOCKUP 전용 - 실제 택시, 결제, 위치 추적은 없습니다.',
    safetyBanner:
      '중요 안전 안내: 실명, 전화번호, 정확한 주소, 결제 정보, 개인 정보를 공유하지 마세요. EazeeCab은 재미용 가짜 택시 게임입니다.',
    heroTitle: '택시가 거의 왔어요. 영원히요.',
    heroSub:
      '가짜 택시를 예약하고, 수상하게 바쁜 기사 한 명이 도시를 도는 모습을 보며, 채팅하고 합승을 결정하는 시뮬레이션입니다.',
    noRealRide: '실제 탑승 없음',
    aiDriver: 'AI 기사 채팅',
    safeShare: '고정 문구 합승 채팅',
    booking: 'EazeeCab 예약',
    bookingSub: '도시, 픽업, 목적지, 차량 타입을 선택하세요.',
    city: '도시',
    pickup: '픽업',
    destination: '목적지',
    rideType: '차량 타입',
    mini: '이지 미니',
    sedan: '이지 세단',
    chaos: '카오스 XL',
    fare: '가짜 요금',
    demand: '드라마 수수료',
    total: '예상 장난 요금',
    book: '가짜 택시 예약',
    trackingTitle: '택시 추적',
    trackingSub: '모두 같은 택시를 보고 있지만 아무도 눈치채면 안 됩니다.',
    eta: '분',
    etaLabel: '도착 비슷함',
    driver: '기사',
    status: '현재 상태',
    riders: '근처 승객',
    roomHint: '숨겨진 합승 택시',
    shareTitle: '합승 요청',
    accept: '합승 수락',
    decline: '아니요, 옮기기',
    driverChat: '기사 채팅',
    driverInput: '기사에게 왜 이러는지 물어보세요',
    playerChat: '택시 채팅',
    gossipTarget: '핑 대상',
    everyone: '모두',
    chatTab: '채팅',
    pingTab: '핑',
    driverTab: '기사 놀리기',
    dayTab: '오늘 이야기',
    chatPlaceholder: '안전한 택시 메시지를 입력하세요',
    send: '보내기',
    timeline: '탑승 기록',
    restart: '새 예약',
    waiting: '기사의 협상 대기 중...',
    connect: '배차 연결 중...',
    fallbackDriver: '라비 킴',
    call: '핑',
    shareOnly: '승객과 채팅하고, 누군가를 핑하거나, 기사를 놀릴 수 있어요. 연락처 정보는 차단됩니다.',
    safety: '번호, 이름, 실제 주소 공유 없음.',
    help: '도움말',
    close: '닫기'
  },
  hi: {
    currentLanguage: 'हिन्दी',
    appTag: 'Fake cab booking game',
    address: 'Pickup city',
    searchPlaceholder: 'Pickup aur destination select karo',
    reset: 'Reset',
    banner: 'DEMO / MOCKUP only - real taxi, payment, location tracking kuch nahi.',
    safetyBanner:
      'Big safety note: apna real naam, phone number, exact address, payment info ya private details share mat karo. EazeeCab sirf fun fake cab game hai.',
    heroTitle: 'Cab bas aa hi rahi hai. Hamesha.',
    heroSub:
      'Fake cab book karo, same suspicious driver ko city mein ghoomte dekho, usse chat karo, aur decide karo kaun share karega.',
    noRealRide: 'Real ride nahi',
    aiDriver: 'AI driver chat',
    safeShare: 'Preset rider chat',
    booking: 'EazeeCab book karo',
    bookingSub: 'City, pickup, destination aur ride type select karo.',
    city: 'City',
    pickup: 'Pickup',
    destination: 'Destination',
    rideType: 'Ride type',
    mini: 'Eazee Mini',
    sedan: 'Eazee Sedan',
    chaos: 'Chaos XL',
    fare: 'Fake fare',
    demand: 'Drama fee',
    total: 'Total pretend fare',
    book: 'Fake cab book karo',
    trackingTitle: 'Cab tracking',
    trackingSub: 'Sab same cab dekh rahe hain, par kisi ko pata nahi chalna chahiye.',
    eta: 'min',
    etaLabel: 'arrival-ish',
    driver: 'Driver',
    status: 'Current status',
    riders: 'Nearby riders',
    roomHint: 'Hidden shared cab',
    shareTitle: 'Cab share request',
    accept: 'Share accept',
    decline: 'Nahi, shift karo',
    driverChat: 'Driver chat',
    driverInput: 'Driver se poochho ye kya scene hai',
    playerChat: 'Cab chat',
    gossipTarget: 'Ping target',
    everyone: 'Sab',
    chatTab: 'Chat',
    pingTab: 'Ping',
    driverTab: 'Driver roast',
    dayTab: 'Mera din',
    chatPlaceholder: 'Safe cab message type karo',
    send: 'Send',
    timeline: 'Ride log',
    restart: 'New booking',
    waiting: 'Driver negotiation chal raha hai...',
    connect: 'Dispatch connect ho raha hai...',
    fallbackDriver: 'Ravi Kim',
    call: 'Ping',
    shareOnly: 'Riders se chat karo, kisi ko ping karo, ya driver ko roast karo. Contact info block hoga.',
    safety: 'Number, naam, real address share nahi hoga.',
    help: 'Help',
    close: 'Close'
  }
};

const infoCopy = {
  en: {
    title: 'What does EazeeCab track?',
    subtitle:
      'EazeeCab is a fake cab game. When Firebase is connected, anonymous game and chat events may be stored so the creator can review safety, tune the jokes, and understand what is fun.',
    trackedTitle: 'May be tracked',
    tracked: [
      'Booking choices: city, pickup/destination labels, ride type, language, and fake fare.',
      'Game events: anonymous rider slot, room/cab id, cab position, ETA, share accept/decline, and ride log moments.',
      'Chats: messages typed to the AI driver and preset rider-gossip messages.',
      'Safety signals: blocked phone numbers, links, emails, handles, or contact-sharing attempts.'
    ],
    notTrackedTitle: 'Not collected',
    notTracked: [
      'No real GPS tracking, no real taxi dispatch, no payment, no contacts, no required real name.',
      'Rider-to-rider chat uses preset phrases only. No custom private text is shared between players.'
    ],
    firebaseTitle: 'Firebase telemetry',
    firebase:
      'The backend can write anonymous game/chat events to Firestore using firebase.json when FIREBASE_TELEMETRY_ENABLED=true.',
    disclaimer:
      'Do not share your real name, phone number, exact address, or private details. This site is entertainment only and is not responsible for real-world meetups, rides, payments, or arrangements.'
  },
  ko: {
    title: 'EazeeCab은 무엇을 기록하나요?',
    subtitle:
      'EazeeCab은 가짜 택시 게임입니다. Firebase가 연결되면 안전 확인, 재미 개선, 사용 흐름 파악을 위해 익명 게임/채팅 이벤트가 저장될 수 있습니다.',
    trackedTitle: '기록될 수 있는 것',
    tracked: [
      '예약 선택: 도시, 픽업/목적지 라벨, 차량 타입, 언어, 가짜 요금.',
      '게임 이벤트: 익명 승객 슬롯, 방/택시 id, 택시 위치, ETA, 합승 수락/거절, 탑승 기록.',
      '채팅: AI 기사에게 보낸 메시지와 고정 문구 승객 잡담.',
      '안전 신호: 차단된 전화번호, 링크, 이메일, 계정명, 연락처 공유 시도.'
    ],
    notTrackedTitle: '수집하지 않는 것',
    notTracked: [
      '실제 GPS 추적, 실제 택시 배차, 결제, 연락처, 필수 실명은 수집하지 않습니다.',
      '승객 간 채팅은 고정 문구만 사용합니다. 플레이어 간 자유 비공개 텍스트는 공유되지 않습니다.'
    ],
    firebaseTitle: 'Firebase 텔레메트리',
    firebase:
      'FIREBASE_TELEMETRY_ENABLED=true로 설정하면 백엔드가 firebase.json을 사용해 익명 게임/채팅 이벤트를 Firestore에 기록할 수 있습니다.',
    disclaimer:
      '실명, 전화번호, 정확한 주소, 개인 정보를 공유하지 마세요. 이 사이트는 오락용이며 실제 만남, 탑승, 결제, 약속에 책임지지 않습니다.'
  },
  hi: {
    title: 'EazeeCab kya track karta hai?',
    subtitle:
      'EazeeCab ek fake cab game hai. Firebase connect hone ke baad anonymous game aur chat events store ho sakte hain, taaki safety review, jokes improve, aur fun samajh sakein.',
    trackedTitle: 'Track ho sakta hai',
    tracked: [
      'Booking choices: city, pickup/destination labels, ride type, language, aur fake fare.',
      'Game events: anonymous rider slot, room/cab id, cab position, ETA, share accept/decline, aur ride log moments.',
      'Chats: AI driver ko bheje messages aur preset rider-gossip messages.',
      'Safety signals: blocked phone numbers, links, emails, handles, ya contact-sharing attempts.'
    ],
    notTrackedTitle: 'Collect nahi hota',
    notTracked: [
      'Real GPS tracking, real taxi dispatch, payment, contacts, ya required real name collect nahi hota.',
      'Rider-to-rider chat sirf preset phrases se hota hai. Players ke beech custom private text share nahi hota.'
    ],
    firebaseTitle: 'Firebase telemetry',
    firebase:
      'FIREBASE_TELEMETRY_ENABLED=true karne par backend firebase.json use karke anonymous game/chat events Firestore mein likh sakta hai.',
    disclaimer:
      'Apna real naam, phone number, exact address, ya private details share mat karo. Ye site sirf entertainment hai aur real-world meetups, rides, payments, ya arrangements ke liye responsible nahi hai.'
  }
};

const socialPresetGroups = {
  en: {
    ping: [
      'Ping. Are you also seeing this cab do side quests?',
      'Ping. I need a witness for this ETA.'
    ],
    driver: [
      'This driver is collecting riders like achievements.',
      'The cab moved three pixels and called it progress.'
    ],
    day: [
      'My day was normal until this cab entered it.',
      'I came here tired and now I am emotionally in traffic.'
    ]
  },
  ko: {
    ping: [
      '핑. 이 택시도 사이드 퀘스트 중인 거 보이죠?',
      '핑. 이 ETA를 증명해 줄 목격자가 필요해요.'
    ],
    driver: [
      '이 기사는 승객을 업적처럼 모으고 있어요.',
      '택시가 세 픽셀 움직이고 진행이라고 하네요.'
    ],
    day: [
      '오늘은 평범했는데 이 택시가 들어왔어요.',
      '피곤해서 왔는데 감정적으로 정체 중입니다.'
    ]
  },
  hi: {
    ping: [
      'Ping. Tum bhi dekh rahe ho cab side quest kar rahi hai?',
      'Ping. Is ETA ka witness chahiye mujhe.'
    ],
    driver: [
      'Driver riders ko achievement jaise collect kar raha hai.',
      'Cab teen pixel chali aur progress bol diya.'
    ],
    day: [
      'Mera din normal tha, phir ye cab aa gayi.',
      'Main tired aaya tha, ab emotionally traffic mein hoon.'
    ]
  }
};

const driverQuickLines = {
  en: ['Where are you?', 'How many people?', 'Why did ETA increase?', 'Can you come cheaper?'],
  ko: ['어디세요?', '몇 명인가요?', '왜 ETA가 늘었죠?', '조금 더 싸게 가능해요?'],
  hi: ['Kahan ho?', 'Kitne log hain?', 'ETA kyu badh gaya?', 'Cheaper aaoge kya?']
};

const cityNames = {
  newYork: { en: 'New York', ko: '뉴욕', hi: 'New York' },
  bangalore: { en: 'Bangalore', ko: '방갈로르', hi: 'Bangalore' },
  seoul: { en: 'Seoul', ko: '서울', hi: 'Seoul' }
};

function formatMoney(value, city) {
  if (city === 'seoul') return `${new Intl.NumberFormat('ko-KR').format(value)}원`;
  if (city === 'bangalore') return `₹${new Intl.NumberFormat('en-IN').format(value)}`;
  return `$${new Intl.NumberFormat('en-US').format(value)}`;
}

function rideFare(city, rideType) {
  const base = {
    newYork: 18,
    bangalore: 280,
    seoul: 14000
  }[city];
  const multiplier = {
    mini: 1,
    sedan: 1.35,
    chaos: 1.8
  }[rideType];
  const drama = city === 'bangalore' ? 49 : city === 'newYork' ? 4 : 2200;
  return {
    base: Math.round(base * multiplier),
    drama,
    total: Math.round(base * multiplier + drama)
  };
}

function App() {
  const [language, setLanguage] = useState('en');
  const [city, setCity] = useState('bangalore');
  const [pickup, setPickup] = useState(cityData.bangalore.locations[1]);
  const [destination, setDestination] = useState(cityData.bangalore.locations[3]);
  const [rideType, setRideType] = useState('mini');
  const [page, setPage] = useState('booking');
  const [socketStatus, setSocketStatus] = useState('connecting');
  const [room, setRoom] = useState(null);
  const [driverMessages, setDriverMessages] = useState([]);
  const [driverInput, setDriverInput] = useState('');
  const [chatOpen, setChatOpen] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);
  const [safetyNotice, setSafetyNotice] = useState('');
  const [driverLoading, setDriverLoading] = useState(false);
  const socketRef = useRef(null);

  const t = copy[language];
  const fare = useMemo(() => rideFare(city, rideType), [city, rideType]);

  useEffect(() => {
    const socket = io();
    socketRef.current = socket;

    socket.on('connect', () => setSocketStatus('connected'));
    socket.on('disconnect', () => setSocketStatus('connecting'));
    socket.on('room:update', (payload) => {
      setRoom(payload);
      setPage('tracking');
    });
    socket.on('chat:blocked', (payload) => {
      setSafetyNotice(payload?.message || copy.en.safety);
      window.setTimeout(() => setSafetyNotice(''), 4200);
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  useEffect(() => {
    const defaultLocations = cityData[city].locations;
    setPickup(defaultLocations[1] || defaultLocations[0]);
    setDestination(defaultLocations[3] || defaultLocations[1] || defaultLocations[0]);
  }, [city]);

  function bookRide() {
    const socket = socketRef.current;
    if (!socket?.connected) return;
    setDriverMessages([]);
    socket.emit('ride:book', {
      city,
      language,
      pickup,
      destination,
      rideType: rideTypeLabel(rideType, language)
    });
    setPage('tracking');
  }

  function resetRide() {
    setPage('booking');
    setRoom(null);
    setDriverMessages([]);
    setChatOpen(false);
  }

  function answerShare(accept) {
    socketRef.current?.emit('share:answer', { accept });
  }

  function sendPreset(text, targetId, kind) {
    socketRef.current?.emit('preset:send', { text, targetId, kind });
  }

  function sendRiderChat(text, targetId, kind) {
    socketRef.current?.emit('chat:send', { text, targetId, kind });
  }

  async function sendDriverMessage(text = driverInput) {
    const message = text.trim();
    if (!message || driverLoading) return;

    const mine = { id: crypto.randomUUID(), role: 'user', text: message };
    setDriverMessages((current) => [...current, mine]);
    setDriverInput('');
    setDriverLoading(true);

    try {
      const response = await fetch('/api/driver-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message,
          language,
          city,
          roomId: room?.id || null,
          status: room?.cab?.status || '',
          riders: room?.riders?.length || 1,
          history: [...driverMessages, mine].slice(-8).map((entry) => ({
            role: entry.role,
            text: entry.text
          }))
        })
      });
      const json = await response.json();
      setDriverMessages((current) => [
        ...current,
        { id: crypto.randomUUID(), role: 'driver', text: json.reply || fallbackLocalDriver(language) }
      ]);
    } catch {
      setDriverMessages((current) => [
        ...current,
        { id: crypto.randomUUID(), role: 'driver', text: fallbackLocalDriver(language) }
      ]);
    } finally {
      setDriverLoading(false);
    }
  }

  const cabStatus = room?.cab?.status || t.connect;
  const currentCityName = cityNames[city][language] || cityNames[city].en;
  const activeRoom = room || {
    city,
    language,
    capacity: 4,
    driver: { name: t.fallbackDriver, cab: 'EZ-404', rating: '4.97', avatar: '🚕' },
    cab: { x: 28, y: 46, eta: 9, mood: 64, status: t.connect },
    riders: [],
    logs: [],
    messages: [],
    sharePrompt: null
  };

  return (
    <div className={`app theme-${city}`}>
      <div className="phone-shell">
        <div className="screen">
          {page === 'booking' ? (
            <BookingPage
              t={t}
              language={language}
              setLanguage={setLanguage}
              city={city}
              setCity={setCity}
              pickup={pickup}
              setPickup={setPickup}
              destination={destination}
              setDestination={setDestination}
              rideType={rideType}
              setRideType={setRideType}
              fare={fare}
              socketStatus={socketStatus}
              bookRide={bookRide}
              currentCityName={currentCityName}
              onOpenInfo={() => setInfoOpen(true)}
            />
          ) : (
            <TrackingPage
              t={t}
              language={language}
              city={city}
              room={activeRoom}
              cabStatus={cabStatus}
              onBack={() => setPage('booking')}
              onReset={resetRide}
              onAnswerShare={answerShare}
              onSendPreset={sendPreset}
              onSendRiderChat={sendRiderChat}
              safetyNotice={safetyNotice}
              chatOpen={chatOpen}
              setChatOpen={setChatOpen}
              driverMessages={driverMessages}
              driverInput={driverInput}
              setDriverInput={setDriverInput}
              sendDriverMessage={sendDriverMessage}
              driverLoading={driverLoading}
              onOpenInfo={() => setInfoOpen(true)}
            />
          )}
          <InfoSheet open={infoOpen} onClose={() => setInfoOpen(false)} language={language} t={t} />
        </div>
      </div>
    </div>
  );
}

function BookingPage({
  t,
  language,
  setLanguage,
  city,
  setCity,
  pickup,
  setPickup,
  destination,
  setDestination,
  rideType,
  setRideType,
  fare,
  socketStatus,
  bookRide,
  currentCityName,
  onOpenInfo
}) {
  return (
    <div className="page active">
      <StatusBar />
      <header className="appbar">
        <div className="appbar-top">
          <div className="brand-chip">
            <CarTaxiFront size={18} />
            <span>EazeeCab</span>
          </div>
          <div className="location-stack">
            <div className="location-title">{t.address}</div>
            <div className="location-main">
              {cityData[city].emoji} {currentCityName} <ChevronDown size={14} />
            </div>
          </div>
          <div className="top-actions">
            <button className="help-btn" type="button" onClick={onOpenInfo} aria-label={t.help} title={t.help}>
              <CircleHelp size={18} />
            </button>
            <LanguageSwitch language={language} setLanguage={setLanguage} />
          </div>
        </div>
      </header>

      <main className="content">
        <div className="demo-banner">{t.banner}</div>
        <div className="safety-banner">
          <Lock size={16} />
          <span>{t.safetyBanner}</span>
        </div>
        <section className="hero-card taxi-hero">
          <div>
            <div className="app-tag">{t.appTag}</div>
            <h1>{t.heroTitle}</h1>
            <p>{t.heroSub}</p>
          </div>
          <div className="cab-orbit" aria-hidden="true">
            <div className="orbit-line" />
            <div className="orbit-cab">🚕</div>
          </div>
          <div className="pill-row">
            <div className="pill">
              <ShieldCheck size={14} /> {t.noRealRide}
            </div>
            <div className="pill">
              <MessageCircle size={14} /> {t.aiDriver}
            </div>
            <div className="pill">
              <Users size={14} /> {t.safeShare}
            </div>
          </div>
        </section>

        <section className="section">
          <div className="section-title">
            <div>
              <h2>{t.booking}</h2>
              <div className="sub">{t.bookingSub}</div>
            </div>
          </div>

          <div className="form-grid">
            <Field label={t.city}>
              <Segmented
                value={city}
                onChange={setCity}
                options={Object.keys(cityData).map((key) => ({
                  value: key,
                  label: `${cityData[key].emoji} ${cityNames[key][language] || cityNames[key].en}`
                }))}
              />
            </Field>

            <Field label={t.pickup}>
              <Select value={pickup} onChange={setPickup} options={cityData[city].locations} />
            </Field>

            <Field label={t.destination}>
              <Select value={destination} onChange={setDestination} options={cityData[city].locations} />
            </Field>

            <Field label={t.rideType}>
              <div className="ride-options">
                {[
                  ['mini', t.mini, '🚕'],
                  ['sedan', t.sedan, '🚘'],
                  ['chaos', t.chaos, '🏁']
                ].map(([value, label, icon]) => (
                  <button
                    key={value}
                    className={`ride-option ${rideType === value ? 'active' : ''}`}
                    type="button"
                    onClick={() => setRideType(value)}
                  >
                    <span>{icon}</span>
                    <strong>{label}</strong>
                  </button>
                ))}
              </div>
            </Field>
          </div>
        </section>

        <section className="section fare-section">
          <div className="summary">
            <div className="sum-row">
              <span>{t.fare}</span>
              <strong>{formatMoney(fare.base, city)}</strong>
            </div>
            <div className="sum-row">
              <span>{t.demand}</span>
              <strong>{formatMoney(fare.drama, city)}</strong>
            </div>
            <div className="sum-row total">
              <span>{t.total}</span>
              <strong>{formatMoney(fare.total, city)}</strong>
            </div>
          </div>
        </section>

        <div className="sub-footer">
          <span>
            Developed with ❤️ by{' '}
            <a href="https://justadev.company" target="_blank" rel="noopener noreferrer">
              justadev.company
            </a>
          </span>
        </div>
      </main>

      <div className="bottom-bar">
        <div className="bottom-total">
          <span>{socketStatus === 'connected' ? t.total : t.connect}</span>
          <strong>{formatMoney(fare.total, city)}</strong>
        </div>
        <button className="order-btn" type="button" disabled={socketStatus !== 'connected'} onClick={bookRide}>
          {t.book}
        </button>
      </div>
    </div>
  );
}

function TrackingPage({
  t,
  language,
  city,
  room,
  cabStatus,
  onBack,
  onReset,
  onAnswerShare,
  onSendPreset,
  onSendRiderChat,
  safetyNotice,
  chatOpen,
  setChatOpen,
  driverMessages,
  driverInput,
  setDriverInput,
  sendDriverMessage,
  driverLoading,
  onOpenInfo
}) {
  const currentUserPending = room.sharePrompt?.isPendingRider;
  const safeChatLogRef = useRef(null);
  const [gossipTargetId, setGossipTargetId] = useState(null);
  const [gossipKind, setGossipKind] = useState('chat');
  const [riderChatInput, setRiderChatInput] = useState('');
  const otherRiders = room.riders.filter((rider) => !rider.isYou);
  const gossipGroups = socialPresetGroups[language] || socialPresetGroups.en;

  useEffect(() => {
    if (!safeChatLogRef.current) return;
    safeChatLogRef.current.scrollTo({
      top: safeChatLogRef.current.scrollHeight,
      behavior: 'smooth'
    });
  }, [room.messages.length]);

  useEffect(() => {
    if (!gossipTargetId) return;
    if (!otherRiders.some((rider) => rider.id === gossipTargetId)) {
      setGossipTargetId(null);
    }
  }, [gossipTargetId, otherRiders]);

  function submitRiderChat(event) {
    event.preventDefault();
    const text = riderChatInput.trim();
    if (!text) return;
    onSendRiderChat(text, gossipTargetId, gossipKind);
    setRiderChatInput('');
  }

  return (
    <div className="page active">
      <StatusBar />
      <header className="tracking-header">
        <div className="tracking-top">
          <button className="back-btn" type="button" onClick={onBack} aria-label="Back">
            <ArrowLeft size={19} />
          </button>
          <div className="tracking-heading">
            <h2>{t.trackingTitle}</h2>
            <div className="tracking-sub">{t.trackingSub}</div>
          </div>
          <div className="tracking-actions">
            <button className="back-btn" type="button" onClick={onOpenInfo} aria-label={t.help} title={t.help}>
              <CircleHelp size={18} />
            </button>
            <button className="back-btn" type="button" onClick={() => setChatOpen(true)} aria-label="Chat">
              <MessageCircle size={18} />
            </button>
          </div>
        </div>
      </header>

      <main className="tracking-scroll">
        <div className="demo-banner">{t.banner}</div>
        <div className="safety-banner">
          <Lock size={16} />
          <span>{t.safetyBanner}</span>
        </div>

        <section className={`map-card ${cityData[city].map}`}>
          <div className="map-grid" />
          <div className="road one" />
          <div className="road two" />
          <div className="road three" />
          <div className="map-pin store-pin">📍</div>
          <div className="map-pin home-pin">🏁</div>
          <div className="cab-marker" style={{ left: `${room.cab.x}%`, top: `${room.cab.y}%` }}>
            🚕
          </div>
          <div className="map-label store-label">{room.riders[0]?.pickup || t.pickup}</div>
          <div className="map-label home-label">{room.riders[0]?.destination || t.destination}</div>
          <div className="map-label rider-label">{cabStatus}</div>
        </section>

        <section className="eta-card">
          <div className="eta-top">
            <div>
              <div className="eta-big">
                {room.cab.eta}
                <span>{t.eta}</span>
              </div>
              <div className="eta-small">{t.etaLabel}</div>
            </div>
            <div className="eta-badge">{cabStatus}</div>
          </div>
          <div className="mood-meter">
            <span>{room.driver.name}</span>
            <div>
              <i style={{ width: `${room.cab.mood}%` }} />
            </div>
          </div>
        </section>

        {room.sharePrompt && (
          <section className={`share-card ${currentUserPending ? 'pending' : ''}`}>
            <div className="share-icon">
              <Share2 size={20} />
            </div>
            <div className="share-copy">
              <h3>{t.shareTitle}</h3>
              <p>{currentUserPending ? t.waiting : room.sharePrompt.text}</p>
              <div className="share-route">
                {room.sharePrompt.pickup} → {room.sharePrompt.destination}
              </div>
            </div>
            {!currentUserPending && (
              <div className="share-actions">
                <button type="button" onClick={() => onAnswerShare(true)}>
                  <Check size={16} /> {t.accept}
                </button>
                <button type="button" className="ghost-danger" onClick={() => onAnswerShare(false)}>
                  <X size={16} /> {t.decline}
                </button>
              </div>
            )}
          </section>
        )}

        <section className="track-card">
          <div className="section-title">
            <div>
              <h2>{t.driver}</h2>
              <div className="sub">{t.status}: {cabStatus}</div>
            </div>
          </div>
          <div className="driver-card">
            <div className="avatar">{room.driver.avatar}</div>
            <div>
              <div className="rider-name">{room.driver.name}</div>
              <div className="rider-meta">
                {room.driver.cab} · ★ {room.driver.rating} · {t.roomHint}
              </div>
            </div>
            <button className="call-btn" type="button" onClick={() => setChatOpen(true)}>
              {t.call}
            </button>
          </div>
        </section>

        <section className="track-card">
          <div className="section-title">
            <div>
              <h2>{t.riders}</h2>
              <div className="sub">
                {room.riders.length}/{room.capacity} · {t.safety}
              </div>
            </div>
          </div>
          <div className="rider-grid">
            {Array.from({ length: room.capacity }).map((_, index) => {
              const rider = room.riders[index];
              return (
                <div className={`seat ${rider ? 'filled' : ''}`} key={index}>
                  <div className="seat-avatar">{rider ? (rider.isYou ? '🙂' : '🧍') : '·'}</div>
                  <strong>{rider?.label || 'Open'}</strong>
                  <span>{rider ? rider.destination : 'Waiting'}</span>
                </div>
              );
            })}
          </div>
        </section>

        {room.riders.length > 1 && (
          <section className="track-card">
            <div className="section-title">
              <div>
                <h2>{t.playerChat}</h2>
                <div className="sub">{t.shareOnly}</div>
              </div>
            </div>

            <div className="gossip-controls">
              <div className="target-row" aria-label={t.gossipTarget}>
                <button
                  type="button"
                  className={!gossipTargetId ? 'active' : ''}
                  onClick={() => setGossipTargetId(null)}
                >
                  <Users size={13} /> {t.everyone}
                </button>
                {otherRiders.map((rider) => (
                  <button
                    key={rider.id}
                    type="button"
                    className={gossipTargetId === rider.id ? 'active' : ''}
                    onClick={() => setGossipTargetId(rider.id)}
                  >
                    <Bell size={13} /> {rider.label}
                  </button>
                ))}
              </div>

              <div className="gossip-tabs">
                {[
                  ['chat', t.chatTab],
                  ['ping', t.pingTab],
                  ['driver', t.driverTab],
                  ['day', t.dayTab]
                ].map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    className={gossipKind === value ? 'active' : ''}
                    onClick={() => setGossipKind(value)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <form className="rider-chat-input" onSubmit={submitRiderChat}>
              <input
                value={riderChatInput}
                onChange={(event) => setRiderChatInput(event.target.value)}
                maxLength={180}
                placeholder={gossipKind === 'driver' ? t.driverTab : t.chatPlaceholder}
              />
              <button type="submit" disabled={!riderChatInput.trim()} aria-label={t.send}>
                <Send size={16} />
              </button>
            </form>

            {safetyNotice && (
              <div className="chat-warning">
                <Lock size={14} />
                <span>{safetyNotice}</span>
              </div>
            )}

            <div className="preset-row">
              {(gossipGroups[gossipKind] || []).map((line) => (
                <button key={line} type="button" onClick={() => onSendPreset(line, gossipTargetId, gossipKind)}>
                  {line}
                </button>
              ))}
            </div>
            <div className="safe-chat-log" ref={safeChatLogRef}>
              {room.messages.length ? (
                room.messages.map((message) => (
                  <div
                    className={`safe-message ${message.kind || 'chat'} ${message.fromRole || 'rider'} ${message.isPinged ? 'pinged' : ''}`}
                    key={message.id}
                  >
                    <strong>
                      {message.from} <span>→</span> {message.to}
                    </strong>
                    <span>{message.text}</span>
                  </div>
                ))
              ) : (
                <div className="empty-line">{t.shareOnly}</div>
              )}
            </div>
          </section>
        )}

        <section className="track-card log-card">
          <div className="section-title">
            <div>
              <h2>{t.timeline}</h2>
              <div className="sub">{cabStatus}</div>
            </div>
          </div>
          <div className="timeline">
            {room.logs.map((log) => (
              <div className={`timeline-item ${log.tone}`} key={log.id}>
                <div className="timeline-dot" />
                <div className="timeline-text">
                  <strong>{log.tone === 'good' ? 'OK' : log.tone === 'share' ? 'Share' : 'Delay'}</strong>
                  <span>{log.text}</span>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>

      <div className="tracking-bottom">
        <div className="bottom-total">
          <span>{t.status}</span>
          <strong>{cabStatus}</strong>
        </div>
        <button type="button" onClick={onReset}>
          <RefreshCw size={16} /> {t.restart}
        </button>
      </div>

      <DriverChat
        open={chatOpen}
        onClose={() => setChatOpen(false)}
        t={t}
        language={language}
        messages={driverMessages}
        input={driverInput}
        setInput={setDriverInput}
        sendMessage={sendDriverMessage}
        loading={driverLoading}
        driver={room.driver}
      />
    </div>
  );
}

function DriverChat({ open, onClose, t, language, messages, input, setInput, sendMessage, loading, driver }) {
  const driverLogRef = useRef(null);

  useEffect(() => {
    if (!open || !driverLogRef.current) return;
    driverLogRef.current.scrollTo({
      top: driverLogRef.current.scrollHeight,
      behavior: 'smooth'
    });
  }, [messages.length, loading, open]);

  return (
    <div className={`chat-panel ${open ? 'open' : ''}`}>
      <div className="chat-backdrop" onClick={onClose} />
      <section className="chat-sheet" aria-hidden={!open}>
        <div className="chat-head">
          <div className="driver-mini">
            <div className="avatar small">{driver.avatar}</div>
            <div>
              <strong>{t.driverChat}</strong>
              <span>{driver.name} · OpenRouter ready</span>
            </div>
          </div>
          <button type="button" className="icon-only" onClick={onClose} aria-label="Close chat">
            <X size={18} />
          </button>
        </div>

        <div className="quick-driver">
          {driverQuickLines[language].map((line) => (
            <button key={line} type="button" onClick={() => sendMessage(line)}>
              {line}
            </button>
          ))}
        </div>

        <div className="driver-log" ref={driverLogRef}>
          {messages.length ? (
            messages.map((message) => (
              <div className={`driver-bubble ${message.role}`} key={message.id}>
                {message.text}
              </div>
            ))
          ) : (
            <div className="driver-empty">{t.driverInput}</div>
          )}
          {loading && <div className="driver-bubble driver typing">...</div>}
        </div>

        <form
          className="chat-input"
          onSubmit={(event) => {
            event.preventDefault();
            sendMessage();
          }}
        >
          <input value={input} onChange={(event) => setInput(event.target.value)} placeholder={t.driverInput} />
          <button type="submit" disabled={loading || !input.trim()} aria-label={t.send}>
            <Send size={17} />
          </button>
        </form>
      </section>
    </div>
  );
}

function InfoSheet({ open, onClose, language, t }) {
  const info = infoCopy[language] || infoCopy.en;

  return (
    <div className={`info-panel ${open ? 'open' : ''}`}>
      <div className="info-backdrop" onClick={onClose} />
      <section className="info-sheet" aria-hidden={!open}>
        <div className="sheet-handle" />
        <div className="info-head">
          <div>
            <div className="info-kicker">EazeeCab</div>
            <h2>{info.title}</h2>
            <p>{info.subtitle}</p>
          </div>
          <button type="button" className="icon-only" onClick={onClose} aria-label={t.close}>
            <X size={18} />
          </button>
        </div>

        <div className="info-grid">
          <InfoBlock icon={<Eye size={18} />} title={info.trackedTitle} items={info.tracked} />
          <InfoBlock icon={<ShieldCheck size={18} />} title={info.notTrackedTitle} items={info.notTracked} />
          <div className="info-note">
            <Database size={18} />
            <div>
              <strong>{info.firebaseTitle}</strong>
              <span>{info.firebase}</span>
            </div>
          </div>
          <div className="info-disclaimer">
            <Lock size={18} />
            <span>{info.disclaimer}</span>
          </div>
        </div>
      </section>
    </div>
  );
}

function InfoBlock({ icon, title, items }) {
  return (
    <div className="info-block">
      <div className="info-block-title">
        {icon}
        <strong>{title}</strong>
      </div>
      <ul>
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  );
}

function LanguageSwitch({ language, setLanguage }) {
  return (
    <div className="language-switch" title="Language">
      <Languages size={15} />
      <select value={language} onChange={(event) => setLanguage(event.target.value)}>
        <option value="en">EN</option>
        <option value="ko">KO</option>
        <option value="hi">HI</option>
      </select>
    </div>
  );
}

function StatusBar() {
  return (
    <div className="statusbar">
      <span>9:41</span>
      <span>5G 92%</span>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
    </label>
  );
}

function Select({ value, onChange, options }) {
  return (
    <select className="input select" value={value} onChange={(event) => onChange(event.target.value)}>
      {options.map((option) => (
        <option key={option} value={option}>
          {option}
        </option>
      ))}
    </select>
  );
}

function Segmented({ value, onChange, options }) {
  return (
    <div className="segmented">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          className={value === option.value ? 'active' : ''}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

function rideTypeLabel(type, language) {
  const labels = {
    mini: { en: 'Eazee Mini', ko: '이지 미니', hi: 'Eazee Mini' },
    sedan: { en: 'Eazee Sedan', ko: '이지 세단', hi: 'Eazee Sedan' },
    chaos: { en: 'Chaos XL', ko: '카오스 XL', hi: 'Chaos XL' }
  };
  return labels[type]?.[language] || labels[type]?.en || type;
}

function fallbackLocalDriver(language) {
  const lines = {
    en: 'I am almost there. Please do not measure almost with science.',
    ko: '거의 다 왔어요. 과학적으로 측정하지는 말아 주세요.',
    hi: 'Bas almost aa gaya. Almost ko science se mat naapna.'
  };
  return lines[language] || lines.en;
}

export default App;
