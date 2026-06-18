import 'dotenv/config';
import express from 'express';
import { createServer } from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Server } from 'socket.io';
import { trackEvent } from './telemetry.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const isProduction = process.env.NODE_ENV === 'production';
const port = Number(process.env.PORT || 4000);

const app = express();
app.use(express.json());

if (isProduction) {
  const distPath = path.join(__dirname, '..', 'dist');
  app.use(express.static(distPath));
  app.get(/.*/, (_, res) => {
    res.sendFile(path.join(distPath, 'index.html'));
  });
}

const server = createServer(app);
const io = new Server(server, {
  cors: {
    origin: isProduction ? false : ['http://localhost:5173', 'http://127.0.0.1:5173'],
    methods: ['GET', 'POST']
  }
});

const MAX_PLAYERS = 4;
const CAB_TICK_MS = 1800;
const CAB_STEP_PERCENT = 1.35;
const ETA_TICK_INTERVAL = 5;
const rooms = new Map();
const socketIndex = new Map();

const driverProfile = {
  name: 'Ravi Kim',
  cab: 'EZ-404',
  rating: '4.97',
  avatar: '🚕'
};

const cityRiderNames = {
  newYork: [
    'Ugly Naked Guy',
    'Spider-Man',
    'Liz Lemon',
    'Kramer',
    'Carrie Bradshaw',
    'Joey Tribbiani',
    'Ted Mosby',
    'Holly Golightly',
    'Ghostbuster Ray',
    'Royal Tenenbaum',
    'Blair Waldorf',
    'Bodega Batman'
  ],
  bangalore: [
    'Kichcha',
    'Loose Maada',
    'Doodh Peda',
    'Appu',
    'Aramugam',
    'Jaggu',
    'Tony',
    'Gende',
    'Vicky',
    'Daali',
    'Richi',
    'Signal Shetty'
  ],
  seoul: [
    'Yoon Se-ri',
    'Ri Jeong-hyeok',
    'Kim Ju-meok',
    'Pyo Chi-su',
    'Geum Eun-dong',
    'Lee Joonki',
    'Ryu Dongryong',
    'Kim Tan',
    'Hong Cha-young',
    'Do Bong-soon',
    'Hong Du-sik',
    'Goblin Uncle'
  ]
};

const cityRoutes = {
  newYork: [
    { x: 18, y: 28, status: { en: 'One block away', ko: '한 블록 근처예요', hi: 'Bas ek block door' } },
    { x: 31, y: 42, status: { en: 'Stuck behind a delivery truck', ko: '배달 트럭 뒤에 막혔어요', hi: 'Delivery truck ke peeche atka hoon' } },
    { x: 49, y: 34, status: { en: 'Taking the scenic shortcut', ko: '풍경 좋은 지름길로 가는 중', hi: 'Shortcut le raha hoon, thoda scenic hai' } },
    { x: 67, y: 55, status: { en: 'Bridge drama detected', ko: '다리 쪽 정체가 있어요', hi: 'Bridge pe thoda drama hai' } },
    { x: 80, y: 68, status: { en: 'Almost there, somehow', ko: '이상하게 거의 다 왔어요', hi: 'Almost aa gaya, somehow' } }
  ],
  bangalore: [
    { x: 16, y: 35, status: { en: 'At the signal', ko: '신호 대기 중이에요', hi: 'Signal pe hoon, 2 minute' } },
    { x: 29, y: 54, status: { en: 'Asking destination again', ko: '목적지를 다시 확인 중', hi: 'Location exact batao na' } },
    { x: 47, y: 43, status: { en: 'Negotiating traffic emotionally', ko: '교통 체증과 협상 중', hi: 'Traffic ko emotionally handle kar raha hoon' } },
    { x: 62, y: 66, status: { en: 'Pickup is too inside', ko: '픽업 지점이 안쪽이에요', hi: 'Pickup bahut andar hai sir' } },
    { x: 78, y: 74, status: { en: 'Nearby but spiritually delayed', ko: '가깝지만 마음은 지연 중', hi: 'Paas hoon, par spiritually delayed' } }
  ],
  seoul: [
    { x: 20, y: 24, status: { en: 'Departing neatly', ko: '정상적으로 출발했어요', hi: 'Neatly nikal gaya hoon' } },
    { x: 35, y: 39, status: { en: 'Navigation recalculating politely', ko: '내비게이션이 정중히 재탐색 중', hi: 'Navigation politely recalculate kar raha hai' } },
    { x: 54, y: 46, status: { en: 'Waiting through perfect traffic order', ko: '질서 있는 정체 속 이동 중', hi: 'Perfect traffic order mein wait kar raha hoon' } },
    { x: 70, y: 59, status: { en: 'Near the pickup gate', ko: '픽업 게이트 근처예요', hi: 'Pickup gate ke paas hoon' } },
    { x: 82, y: 70, status: { en: 'Almost arrived with manners', ko: '예의 바르게 거의 도착했어요', hi: 'Manners ke saath almost arrived' } }
  ]
};

const cityEvents = {
  newYork: {
    en: [
      'Driver says the cab is one block away, then takes a philosophical U-turn.',
      'A stranger waves at the cab and claims they booked it first.',
      'The driver asks if tunnel fees are a personality trait.'
    ],
    ko: [
      '기사가 한 블록 남았다고 말한 뒤 철학적인 유턴을 했습니다.',
      '낯선 사람이 손을 흔들며 자신이 먼저 예약했다고 주장합니다.',
      '기사가 터널비도 성격의 일부인지 묻습니다.'
    ],
    hi: [
      'Driver bolta hai one block away, phir philosophical U-turn le leta hai.',
      'Ek stranger haath dikha ke bolta hai cab maine pehle book ki thi.',
      'Driver poochta hai tunnel fee personality trait hai kya.'
    ]
  },
  bangalore: {
    en: [
      'Driver asks destination again after accepting the ride.',
      'Driver asks how many people, then audits the luggage spiritually.',
      'Driver says cancel in app, he will come cheaper, then adds mysterious toll.'
    ],
    ko: [
      '기사가 수락한 뒤 목적지를 다시 묻습니다.',
      '기사가 몇 명인지 묻고 짐까지 진지하게 점검합니다.',
      '기사가 앱에서 취소하면 싸게 간다더니 알 수 없는 톨비를 추가합니다.'
    ],
    hi: [
      'Ride accept karne ke baad driver destination phir se poochta hai.',
      'Driver poochta hai kitne log hain, phir luggage ka spiritual audit karta hai.',
      'Driver bolta hai app cancel karo cheaper aata hoon, phir mysterious toll add karta hai.'
    ]
  },
  seoul: {
    en: [
      'Driver apologizes to the navigation before ignoring it.',
      'The cab waits at an extremely correct crosswalk.',
      'A polite passenger asks for a share with military-level punctuality.'
    ],
    ko: [
      '기사가 내비게이션에게 사과한 뒤 조용히 무시합니다.',
      '택시가 지나치게 정확한 횡단보도 앞에서 대기합니다.',
      '정시성이 군사 작전 같은 승객이 합승을 요청합니다.'
    ],
    hi: [
      'Driver navigation ko sorry bolke ignore kar deta hai.',
      'Cab ek bahut hi correct crosswalk pe wait karti hai.',
      'Ek polite passenger military punctuality ke saath share request karta hai.'
    ]
  }
};

const sharePrompts = {
  en: {
    incoming: 'Another rider requested this cab. Accept a cab share or let me “find” them another ride?',
    accepted: 'Share accepted. Same cab, many stories.',
    declined: 'Share declined. I moved the new rider, but wow, premium attitude today.'
  },
  ko: {
    incoming: '다른 승객이 이 택시를 요청했어요. 합승을 받을까요, 아니면 다른 차를 “찾아볼까요”?',
    accepted: '합승이 수락됐어요. 같은 택시, 많은 이야기.',
    declined: '합승 거절됐어요. 새 승객은 옮겼지만, 오늘 아주 프리미엄 태도네요.'
  },
  hi: {
    incoming: 'Ek aur rider ne same cab request kiya. Share accept karoge ya main unko “dusri” ride dhoondhu?',
    accepted: 'Share accept ho gaya. Same cab, full kahani.',
    declined: 'Share decline ho gaya. New rider ko shift kar diya, par wah premium attitude hai aaj.'
  }
};

const socialPresets = {
  en: [
    'Ping. Are you also seeing this cab do side quests?',
    'Ping. I need a witness for this ETA.',
    'This driver is collecting riders like achievements.',
    'The cab moved three pixels and called it progress.',
    'My day was normal until this cab entered it.',
    'I came here tired and now I am emotionally in traffic.'
  ],
  ko: [
    '핑. 이 택시도 사이드 퀘스트 중인 거 보이죠?',
    '핑. 이 ETA를 증명해 줄 목격자가 필요해요.',
    '이 기사는 승객을 업적처럼 모으고 있어요.',
    '택시가 세 픽셀 움직이고 진행이라고 하네요.',
    '오늘은 평범했는데 이 택시가 들어왔어요.',
    '피곤해서 왔는데 감정적으로 정체 중입니다.'
  ],
  hi: [
    'Ping. Tum bhi dekh rahe ho cab side quest kar rahi hai?',
    'Ping. Is ETA ka witness chahiye mujhe.',
    'Driver riders ko achievement jaise collect kar raha hai.',
    'Cab teen pixel chali aur progress bol diya.',
    'Mera din normal tha, phir ye cab aa gayi.',
    'Main tired aaya tha, ab emotionally traffic mein hoon.'
  ]
};

const safetyWarnings = {
  en: 'Safety block: please do not share phone numbers, links, emails, handles, real names, or exact addresses in EazeeCab.',
  ko: '안전 차단: EazeeCab에서 전화번호, 링크, 이메일, 계정명, 실명, 정확한 주소를 공유하지 마세요.',
  hi: 'Safety block: EazeeCab mein phone number, links, email, handles, real naam, ya exact address share mat karo.'
};

const driverFallbacks = {
  en: [
    'I am very close. Close is a flexible concept in this app.',
    'Please confirm destination again. My cab accepts rides first and geography later.',
    'If you cancel, I can come cheaper. In-game cheaper. Emotionally expensive.',
    'How many people? The cab is small but my confidence is large.'
  ],
  ko: [
    '거의 다 왔어요. 이 앱에서 “거의”는 아주 유연한 개념입니다.',
    '목적지를 다시 확인해 주세요. 이 택시는 먼저 수락하고 지리는 나중에 봅니다.',
    '취소하면 더 싸게 갈 수 있어요. 게임 안에서만요. 감정적으로는 비쌉니다.',
    '몇 명이세요? 택시는 작지만 제 자신감은 큽니다.'
  ],
  hi: [
    'Bas paas hi hoon. Paas ka matlab app mein flexible hai.',
    'Location exact batao na. Cab pehle accept karti hai, geography baad mein.',
    'Aap cancel karo, main cheaper aa jaunga. Game mein cheaper, emotionally costly.',
    'Kitne log hain? Cab chhoti hai par confidence bada hai.'
  ]
};

const driverComebacks = {
  en: [
    'Driver: Bold words from people sharing one fake cab. I moved 1.3 pixels for you.',
    'Driver: Roasting me will add two emotional minutes to the ETA.',
    'Driver: I accept this feedback and will ignore it at the next signal.',
    'Driver: Everyone relax. This cab is powered by confidence and weak GPS.'
  ],
  ko: [
    '기사: 가짜 택시 한 대를 같이 타면서 말이 세시네요. 그래도 1.3픽셀 움직였습니다.',
    '기사: 저를 놀리면 감정 ETA가 2분 늘어납니다.',
    '기사: 의견은 접수했고 다음 신호에서 조용히 무시하겠습니다.',
    '기사: 진정하세요. 이 택시는 자신감과 약한 GPS로 움직입니다.'
  ],
  hi: [
    'Driver: Same fake cab share kar rahe ho aur roast bhi? Maine tumhare liye 1.3 pixel move kiya.',
    'Driver: Mujhe roast karoge toh emotional ETA do minute badh jayega.',
    'Driver: Feedback receive hua. Next signal pe politely ignore karunga.',
    'Driver: Relax sab log. Ye cab confidence aur weak GPS se chalti hai.'
  ]
};

function makeId(prefix) {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}`;
}

function pickDifferent(list, previous) {
  if (!list.length) return '';
  if (list.length === 1) return list[0];
  const candidates = list.filter((item) => item !== previous);
  return candidates[Math.floor(Math.random() * candidates.length)];
}

function containsContactInfo(text = '') {
  const value = String(text).toLowerCase();
  const phonePattern = /(?:\+?\d[\d\s().-]{7,}\d)/;
  const emailPattern = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i;
  const urlPattern = /\b(?:https?:\/\/|www\.|[a-z0-9-]+\.(?:com|net|org|io|in|co|kr)\b)/i;
  const handlePattern = /(?:whatsapp|telegram|kakao|kakaotalk|line|instagram|insta|snapchat|signal)\s*[:=]?\s*@?[a-z0-9_.-]{3,}/i;
  const atHandlePattern = /(^|\s)@[a-z0-9_.-]{3,}/i;
  return (
    phonePattern.test(value) ||
    emailPattern.test(value) ||
    urlPattern.test(value) ||
    handlePattern.test(value) ||
    atHandlePattern.test(value)
  );
}

function safetyWarning(language) {
  return safetyWarnings[language] || safetyWarnings.en;
}

function publicRiderLabel(index, language) {
  const labels = {
    en: ['Rider A', 'Rider B', 'Rider C', 'Rider D'],
    ko: ['승객 A', '승객 B', '승객 C', '승객 D'],
    hi: ['Rider A', 'Rider B', 'Rider C', 'Rider D']
  };
  return labels[language]?.[index] || labels.en[index];
}

function selfRiderPrefix(language) {
  if (language === 'ko') return '나';
  if (language === 'hi') return 'Aap';
  return 'You';
}

function assignRiderName(room, rider) {
  if (rider.displayName) return;

  const pool = cityRiderNames[room.city] || cityRiderNames.bangalore;
  const usedNames = new Set(room.riders.map((entry) => entry.displayName).filter(Boolean));
  const availableNames = pool.filter((name) => !usedNames.has(name));
  const candidatePool = availableNames.length ? availableNames : pool;

  rider.displayName = candidatePool[Math.floor(Math.random() * candidatePool.length)];
}

function formatRiderLabel(room, rider, viewerSocketId, fallbackIndex = 0) {
  const displayName = rider?.displayName || publicRiderLabel(fallbackIndex, room.language);
  if (rider?.socketId === viewerSocketId) {
    return `${selfRiderPrefix(room.language)} · ${displayName}`;
  }
  return displayName;
}

function cityLabel(city, language) {
  const labels = {
    newYork: { en: 'New York', ko: '뉴욕', hi: 'New York' },
    bangalore: { en: 'Bangalore', ko: '방갈로르', hi: 'Bangalore' },
    seoul: { en: 'Seoul', ko: '서울', hi: 'Seoul' }
  };
  return labels[city]?.[language] || labels[city]?.en || city;
}

function makeRoom(city, language) {
  const route = cityRoutes[city] || cityRoutes.bangalore;
  const id = makeId('room');
  const room = {
    id,
    city,
    language,
    driver: driverProfile,
    riders: [],
    pending: null,
    routeIndex: 0,
    targetIndex: route.length > 1 ? 1 : 0,
    cabX: route[0]?.x || 20,
    cabY: route[0]?.y || 30,
    tickCount: 0,
    lastEventText: '',
    eta: 9 + Math.floor(Math.random() * 5),
    mood: 62,
    route,
    logs: [],
    messages: [],
    createdAt: Date.now(),
    tickHandle: null
  };

  room.logs.push({
    id: makeId('log'),
    text: firstLog(city, language),
    tone: 'good',
    at: Date.now()
  });

  room.tickHandle = setInterval(() => tickRoom(room.id), CAB_TICK_MS);
  rooms.set(id, room);
  return room;
}

function firstLog(city, language) {
  const text = {
    en: `Fake cab assigned in ${cityLabel(city, language)}. Driver says he is already nearby, spiritually.`,
    ko: `${cityLabel(city, language)}에서 가짜 택시가 배정됐어요. 기사는 마음만은 이미 근처라고 합니다.`,
    hi: `${cityLabel(city, language)} mein fake cab assign ho gaya. Driver bolta hai spiritually paas hoon.`
  };
  return text[language] || text.en;
}

function tickRoom(roomId) {
  const room = rooms.get(roomId);
  if (!room) return;

  if (!room.riders.length && !room.pending) {
    clearInterval(room.tickHandle);
    rooms.delete(roomId);
    return;
  }

  room.tickCount += 1;

  const target = room.route[room.targetIndex] || room.route[0];
  const dx = target.x - room.cabX;
  const dy = target.y - room.cabY;
  const distance = Math.hypot(dx, dy);

  if (distance <= CAB_STEP_PERCENT) {
    room.cabX = target.x;
    room.cabY = target.y;
    room.routeIndex = room.targetIndex;
    room.targetIndex = (room.targetIndex + 1) % room.route.length;
  } else {
    const ratio = CAB_STEP_PERCENT / distance;
    room.cabX += dx * ratio;
    room.cabY += dy * ratio;
  }

  const shouldUpdateEta = room.tickCount % ETA_TICK_INTERVAL === 0;
  const shouldDelay = shouldUpdateEta && Math.random() > 0.54;

  if (shouldUpdateEta) {
    const etaDrift = shouldDelay ? 2 : -1;
    room.eta = Math.max(3, Math.min(24, room.eta + etaDrift));
    room.mood = Math.max(20, Math.min(95, room.mood + (shouldDelay ? -5 : 1)));
  }

  if (shouldDelay) {
    const language = room.language;
    const list = cityEvents[room.city]?.[language] || cityEvents.bangalore.en;
    const eventText = pickDifferent(list, room.lastEventText);
    room.lastEventText = eventText;
    room.logs.unshift({
      id: makeId('log'),
      text: eventText,
      tone: 'chaos',
      at: Date.now()
    });
    room.logs = room.logs.slice(0, 8);
  }

  broadcastRoom(room);
}

function serializeRoom(room, socketId) {
  const activeRiders = room.riders.map((rider, index) => ({
    id: rider.socketId,
    label: formatRiderLabel(room, rider, socketId, index),
    displayName: rider.displayName,
    pickup: rider.pickup,
    destination: rider.destination,
    isYou: rider.socketId === socketId
  }));

  const point = room.route[room.routeIndex] || room.route[0];
  return {
    id: room.id,
    city: room.city,
    language: room.language,
    driver: room.driver,
    cab: {
      x: Number(room.cabX.toFixed(2)),
      y: Number(room.cabY.toFixed(2)),
      status: point.status[room.language] || point.status.en,
      eta: room.eta,
      mood: room.mood
    },
    riders: activeRiders,
    capacity: MAX_PLAYERS,
    logs: room.logs,
    messages: room.messages.slice(-18).map((message) => serializeMessage(room, message, socketId)),
    sharePrompt: room.pending
      ? {
          pendingId: room.pending.socketId,
          text: sharePrompts[room.language].incoming,
          pickup: room.pending.pickup,
          destination: room.pending.destination,
          isPendingRider: room.pending.socketId === socketId
        }
      : null
  };
}

function serializeMessage(room, message, socketId) {
  return {
    id: message.id,
    from: message.fromRole === 'driver' ? driverDisplayLabel(room.language) : riderDisplayLabel(room, message.fromId, socketId),
    to: riderDisplayLabel(room, message.targetId, socketId),
    text: message.text,
    kind: message.kind,
    fromRole: message.fromRole || 'rider',
    isPinged: Boolean(message.targetId && message.targetId === socketId),
    isMine: message.fromId === socketId,
    at: message.at
  };
}

function driverDisplayLabel(language) {
  if (language === 'ko') return '기사';
  if (language === 'hi') return 'Driver';
  return 'Driver';
}

function riderDisplayLabel(room, riderId, viewerSocketId) {
  if (!riderId) {
    return room.language === 'ko' ? '모두' : room.language === 'hi' ? 'Sab' : 'Everyone';
  }

  const index = room.riders.findIndex((rider) => rider.socketId === riderId);
  if (index >= 0) return formatRiderLabel(room, room.riders[index], viewerSocketId, index);

  return room.language === 'ko' ? '승객' : 'Rider';
}

function broadcastRoom(room) {
  [...room.riders, room.pending].filter(Boolean).forEach((rider) => {
    io.to(rider.socketId).emit('room:update', serializeRoom(room, rider.socketId));
  });
}

function findRoom(city, language) {
  return [...rooms.values()].find((room) => {
    return (
      room.city === city &&
      room.language === language &&
      !room.pending &&
      room.riders.length > 0 &&
      room.riders.length < MAX_PLAYERS
    );
  });
}

function addRiderToRoom(room, rider) {
  rider.roomId = room.id;
  assignRiderName(room, rider);
  room.riders.push(rider);
  socketIndex.set(rider.socketId, room.id);
  io.sockets.sockets.get(rider.socketId)?.join(room.id);
}

function movePendingToNewRoom(room, reason = 'declined') {
  const pending = room.pending;
  if (!pending) return null;

  room.pending = null;
  const language = room.language;
  room.logs.unshift({
    id: makeId('log'),
    text: sharePrompts[language].declined,
    tone: 'roast',
    at: Date.now()
  });
  const newRoom = makeRoom(pending.city, pending.language);
  addRiderToRoom(newRoom, pending);
  newRoom.logs.unshift({
    id: makeId('log'),
    text:
      reason === 'full'
        ? fallbackText(pending.language, 'full')
        : fallbackText(pending.language, 'moved'),
    tone: 'chaos',
    at: Date.now()
  });
  broadcastRoom(room);
  broadcastRoom(newRoom);
  return newRoom;
}

function fallbackText(language, key) {
  const lines = {
    en: {
      full: 'Driver says the old cab is full, then assigns himself again with suspicious confidence.',
      moved: 'Driver complains: “They rejected sharing? Fine, I will pretend this is a totally different cab.”'
    },
    ko: {
      full: '기사가 기존 택시가 꽉 찼다며 수상한 자신감으로 본인을 다시 배정합니다.',
      moved: '기사가 투덜댑니다. “합승을 거절해요? 좋아요, 완전히 다른 택시인 척하죠.”'
    },
    hi: {
      full: 'Driver bolta hai old cab full hai, phir suspicious confidence se khud ko again assign karta hai.',
      moved: 'Driver complain karta hai: “Share reject? Theek hai, main totally different cab ban jaata hoon.”'
    }
  };
  return lines[language]?.[key] || lines.en[key];
}

function appendRiderMessage(room, socketId, text, targetId, kind, source) {
  const validTarget = room.riders.some((entry) => entry.socketId === targetId && entry.socketId !== socketId);
  const safeKind = ['ping', 'driver', 'day', 'chat'].includes(kind) ? kind : 'chat';

  room.messages.push({
    id: makeId('msg'),
    fromId: socketId,
    targetId: validTarget ? targetId : null,
    kind: safeKind,
    fromRole: 'rider',
    text,
    at: Date.now()
  });

  trackEvent(source === 'preset' ? 'rider_gossip' : 'rider_chat', {
    roomId: room.id,
    city: room.city,
    language: room.language,
    kind: safeKind,
    target: validTarget ? 'specific_rider' : 'everyone',
    text
  });

  broadcastRoom(room);

  if (safeKind === 'driver') {
    queueDriverComeback(room.id, text);
  }
}

function queueDriverComeback(roomId, roastText) {
  setTimeout(async () => {
    const room = rooms.get(roomId);
    if (!room || !room.riders.length) return;

    const reply = await generateDriverComeback(room, roastText);
    room.messages.push({
      id: makeId('msg'),
      fromId: null,
      targetId: null,
      kind: 'driver-reply',
      fromRole: 'driver',
      text: reply,
      at: Date.now()
    });

    trackEvent('driver_comeback', {
      roomId: room.id,
      city: room.city,
      language: room.language,
      roastText,
      reply
    });

    broadcastRoom(room);
  }, 900);
}

async function generateDriverComeback(room, roastText) {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    return pickDifferent(driverComebacks[room.language] || driverComebacks.en, room.lastDriverComeback || '');
  }

  try {
    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': process.env.OPENROUTER_SITE_URL || 'http://localhost:5173',
        'X-Title': 'EazeeCab'
      },
      body: JSON.stringify({
        model: process.env.OPENROUTER_MODEL || 'openai/gpt-4o-mini',
        messages: [
          {
            role: 'system',
            content: [
              driverSystemPrompt(room.language, room.city),
              'A rider just roasted you in the shared cab chat.',
              'Roast back playfully. No insults about protected traits, no threats, no private info, no contact sharing.',
              'Keep it under 24 words.'
            ].join(' ')
          },
          {
            role: 'user',
            content: `Rider roast: ${roastText}`
          }
        ],
        temperature: 0.9,
        frequency_penalty: 0.6,
        presence_penalty: 0.4,
        max_tokens: 70
      })
    });

    if (!response.ok) throw new Error(`OpenRouter failed with ${response.status}`);
    const json = await response.json();
    const reply = cleanDriverReply(json.choices?.[0]?.message?.content);
    if (reply) {
      room.lastDriverComeback = reply;
      return reply;
    }
  } catch (error) {
    console.error(error);
  }

  const fallback = pickDifferent(driverComebacks[room.language] || driverComebacks.en, room.lastDriverComeback || '');
  room.lastDriverComeback = fallback;
  return fallback;
}

io.on('connection', (socket) => {
  socket.emit('connected', { id: socket.id });

  socket.on('ride:book', (payload = {}) => {
    const rider = {
      socketId: socket.id,
      city: payload.city || 'bangalore',
      language: payload.language || 'en',
      pickup: payload.pickup || 'Pickup point',
      destination: payload.destination || 'Destination',
      rideType: payload.rideType || 'Eazee Mini',
      bookedAt: Date.now()
    };

    const currentRoomId = socketIndex.get(socket.id);
    if (currentRoomId) {
      const current = rooms.get(currentRoomId);
      if (current) {
        current.riders = current.riders.filter((entry) => entry.socketId !== socket.id);
        if (current.pending?.socketId === socket.id) current.pending = null;
        broadcastRoom(current);
      }
      socketIndex.delete(socket.id);
    }

    const existingRoom = findRoom(rider.city, rider.language);
    if (!existingRoom) {
      const room = makeRoom(rider.city, rider.language);
      addRiderToRoom(room, rider);
      trackEvent('ride_booked', {
        roomId: room.id,
        city: rider.city,
        language: rider.language,
        rideType: rider.rideType,
        roomSize: room.riders.length
      });
      broadcastRoom(room);
      return;
    }

    if (existingRoom.riders.length >= MAX_PLAYERS) {
      const newRoom = makeRoom(rider.city, rider.language);
      addRiderToRoom(newRoom, rider);
      newRoom.logs.unshift({
        id: makeId('log'),
        text: fallbackText(rider.language, 'full'),
        tone: 'chaos',
        at: Date.now()
      });
      trackEvent('ride_booked', {
        roomId: newRoom.id,
        city: rider.city,
        language: rider.language,
        rideType: rider.rideType,
        roomSize: newRoom.riders.length,
        reason: 'room_full'
      });
      broadcastRoom(newRoom);
      return;
    }

    existingRoom.pending = rider;
    socketIndex.set(rider.socketId, existingRoom.id);
    socket.join(existingRoom.id);
    existingRoom.logs.unshift({
      id: makeId('log'),
      text: sharePrompts[existingRoom.language].incoming,
      tone: 'share',
      at: Date.now()
    });
    trackEvent('share_requested', {
      roomId: existingRoom.id,
      city: existingRoom.city,
      language: existingRoom.language,
      roomSize: existingRoom.riders.length
    });
    broadcastRoom(existingRoom);
  });

  socket.on('share:answer', ({ accept }) => {
    const roomId = socketIndex.get(socket.id);
    const room = rooms.get(roomId);
    if (!room || !room.pending) return;

    if (!room.riders.some((rider) => rider.socketId === socket.id)) return;

    if (accept && room.riders.length < MAX_PLAYERS) {
      const pending = room.pending;
      room.pending = null;
      addRiderToRoom(room, pending);
      room.logs.unshift({
        id: makeId('log'),
        text: sharePrompts[room.language].accepted,
        tone: 'good',
        at: Date.now()
      });
      trackEvent('share_answered', {
        roomId: room.id,
        city: room.city,
        language: room.language,
        accepted: true,
        roomSize: room.riders.length
      });
      broadcastRoom(room);
      return;
    }

    trackEvent('share_answered', {
      roomId: room.id,
      city: room.city,
      language: room.language,
      accepted: false,
      roomSize: room.riders.length
    });
    movePendingToNewRoom(room);
  });

  socket.on('preset:send', ({ text, targetId = null, kind = 'chat' }) => {
    const roomId = socketIndex.get(socket.id);
    const room = rooms.get(roomId);
    if (!room || !text) return;

    const rider = room.riders.find((entry) => entry.socketId === socket.id);
    if (!rider) return;

    const safeText = String(text).slice(0, 120);
    if (containsContactInfo(safeText)) {
      socket.emit('chat:blocked', { message: safetyWarning(room.language) });
      trackEvent('blocked_contact_attempt', {
        roomId: room.id,
        city: room.city,
        language: room.language,
        channel: 'rider_gossip'
      });
      return;
    }

    const allowedLines = socialPresets[room.language] || socialPresets.en;
    if (!allowedLines.includes(safeText)) return;

    appendRiderMessage(room, socket.id, safeText, targetId, kind, 'preset');
  });

  socket.on('chat:send', ({ text, targetId = null, kind = 'chat' }) => {
    const roomId = socketIndex.get(socket.id);
    const room = rooms.get(roomId);
    if (!room || !text) return;

    const rider = room.riders.find((entry) => entry.socketId === socket.id);
    if (!rider) return;

    const safeText = String(text).trim().replace(/\s+/g, ' ').slice(0, 180);
    if (!safeText) return;

    if (containsContactInfo(safeText)) {
      socket.emit('chat:blocked', { message: safetyWarning(room.language) });
      trackEvent('blocked_contact_attempt', {
        roomId: room.id,
        city: room.city,
        language: room.language,
        channel: 'rider_free_chat'
      });
      return;
    }

    appendRiderMessage(room, socket.id, safeText, targetId, kind, 'typed');
  });

  socket.on('disconnect', () => {
    const roomId = socketIndex.get(socket.id);
    const room = rooms.get(roomId);
    socketIndex.delete(socket.id);
    if (!room) return;

    room.riders = room.riders.filter((rider) => rider.socketId !== socket.id);
    if (room.pending?.socketId === socket.id) room.pending = null;
    room.logs.unshift({
      id: makeId('log'),
      text:
        room.language === 'ko'
          ? '한 승객이 조용히 앱을 닫았습니다. 기사는 이것도 경로 변경이라고 주장합니다.'
          : room.language === 'hi'
            ? 'Ek rider quietly app close kar gaya. Driver bolta hai ye bhi route change hai.'
            : 'A rider quietly closed the app. Driver claims this is also a route change.',
      tone: 'chaos',
      at: Date.now()
    });
    broadcastRoom(room);
  });
});

app.post('/api/driver-chat', async (req, res) => {
  const { message, language = 'en', city = 'bangalore', roomId = null, status = '', riders = 1, history = [] } = req.body || {};
  if (!message || typeof message !== 'string') {
    res.status(400).json({ error: 'message is required' });
    return;
  }

  if (containsContactInfo(message)) {
    trackEvent('blocked_contact_attempt', {
      roomId,
      city,
      language,
      channel: 'driver_chat'
    });
    res.json({ reply: safetyWarning(language), blocked: true });
    return;
  }

  const chatHistory = normalizeChatHistory(history, message);

  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    const reply = fallbackDriverReply(language, chatHistory);
    trackEvent('driver_chat', {
      roomId,
      city,
      language,
      riders,
      status,
      message,
      reply,
      ai: false
    });
    res.json({ reply });
    return;
  }

  try {
    const openRouterMessages = [
      {
        role: 'system',
        content: driverSystemPrompt(language, city)
      },
      {
        role: 'user',
        content: [
          `Ride context: city=${city}, selected_language=${language}, cab_status="${status}", riders_in_same_fake_cab=${riders}.`,
          'Continue the chat below as the driver. Answer the newest rider message directly.',
          'Do not repeat any recent sentence, excuse, opening phrase, or joke.'
        ].join(' ')
      },
      ...chatHistory.map((entry) => ({
        role: entry.role === 'driver' ? 'assistant' : 'user',
        content: entry.text
      }))
    ];

    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': process.env.OPENROUTER_SITE_URL || 'http://localhost:5173',
        'X-Title': 'EazeeCab'
      },
      body: JSON.stringify({
        model: process.env.OPENROUTER_MODEL || 'openai/gpt-4o-mini',
        messages: openRouterMessages,
        temperature: 0.95,
        frequency_penalty: 0.75,
        presence_penalty: 0.55,
        max_tokens: 90
      })
    });

    if (!response.ok) {
      throw new Error(`OpenRouter failed with ${response.status}`);
    }

    const json = await response.json();
    const reply = cleanDriverReply(json.choices?.[0]?.message?.content) || fallbackDriverReply(language, chatHistory);
    trackEvent('driver_chat', {
      roomId,
      city,
      language,
      riders,
      status,
      message,
      reply,
      ai: true
    });
    res.json({ reply });
  } catch (error) {
    console.error(error);
    const reply = fallbackDriverReply(language, chatHistory);
    trackEvent('driver_chat', {
      roomId,
      city,
      language,
      riders,
      status,
      message,
      reply,
      ai: false,
      fallbackReason: 'openrouter_error'
    });
    res.json({ reply });
  }
});

function normalizeChatHistory(history, message) {
  const safeHistory = Array.isArray(history)
    ? history
        .filter((entry) => entry && typeof entry.text === 'string')
        .map((entry) => ({
          role: entry.role === 'driver' ? 'driver' : 'user',
          text: entry.text.slice(0, 240)
        }))
        .slice(-8)
    : [];

  if (!safeHistory.length || safeHistory[safeHistory.length - 1].text !== message) {
    safeHistory.push({ role: 'user', text: message.slice(0, 240) });
  }

  return safeHistory;
}

function driverSystemPrompt(language, city) {
  const languageRule = {
    en: 'Reply in casual English.',
    ko: 'Reply in Korean with a polite but slightly ridiculous taxi-driver tone.',
    hi: 'Reply in natural Hinglish using simple Hindi words in Latin script.'
  }[language] || 'Reply in casual English.';

  const cityFlavor = {
    newYork:
      'New York flavor: blunt, fast-talking, traffic drama, one-block excuses, bridge/tunnel confusion.',
    bangalore:
      'Bangalore flavor: asks exact location again, asks how many people, complains pickup is too inside, jokingly says cancel in app for cheaper, adds fake toll or traffic drama.',
    seoul:
      'Seoul flavor: polite, precise, apologizes to navigation, over-explains signals and pickup gates.'
  }[city] || 'Use playful local taxi chaos.';

  return [
    'You are Ravi Kim, the fictional driver in EazeeCab, a fake taxi booking game.',
    'This is not a real taxi. Keep the illusion playful but never imply a real ride is happening.',
    languageRule,
    cityFlavor,
    'Never ask for real phone numbers, full names, payment details, or exact real addresses.',
    'Never share private info. Never tell the user to actually cancel a real booking.',
    'Keep each reply under 28 words.',
    'Vary every response. Do not repeat recent wording, excuses, first words, or punchlines.',
    'If the user complains, invent a fresh tiny delay or negotiation. Be funny, not annoying.'
  ].join(' ');
}

function cleanDriverReply(reply) {
  if (!reply || typeof reply !== 'string') return '';
  return reply.replace(/^["“]|["”]$/g, '').trim().slice(0, 320);
}

function fallbackDriverReply(language, history = []) {
  const lines = driverFallbacks[language] || driverFallbacks.en;
  const lastDriverLine = [...history].reverse().find((entry) => entry.role === 'driver')?.text || '';
  return pickDifferent(lines, lastDriverLine);
}

server.listen(port, () => {
  console.log(`EazeeCab server listening on http://localhost:${port}`);
});
