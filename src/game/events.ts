import { BusEventDef, DifficultyConfig, DifficultyId } from './types';

export const TARGET_GAME_MINUTES = 540; // 09:00

export const DIFFICULTIES: Record<DifficultyId, DifficultyConfig> = {
  easy: {
    id: 'easy',
    label: '여유 폭설',
    realSeconds: 56,
    baseUrgeRate: 5.0,
    lateUrgeRate: 5.2,
    eventMinInterval: 4.5,
    eventMaxInterval: 6.4,
    holdPower: 1.9,
    mentalDrain: 1.8,
    description: '약 56초 플레이 · 실수 몇 번은 버틸 수 있는 입문 난이도',
  },
  normal: {
    id: 'normal',
    label: '대관령 기본',
    realSeconds: 72,
    baseUrgeRate: 6.2,
    lateUrgeRate: 6.8,
    eventMinInterval: 3.4,
    eventMaxInterval: 5.0,
    holdPower: 1.55,
    mentalDrain: 2.35,
    description: '약 72초 플레이 · 쉴 틈 없는 긴장감의 표준 난이도',
  },
  hard: {
    id: 'hard',
    label: '기록적 폭설',
    realSeconds: 88,
    baseUrgeRate: 6.9,
    lateUrgeRate: 7.4,
    eventMinInterval: 2.6,
    eventMaxInterval: 4.0,
    holdPower: 1.35,
    mentalDrain: 2.9,
    description: '약 88초 플레이 · 한 번만 방심해도 끝나는 극한 생존',
  },
};

export const BUS_EVENTS: BusEventDef[] = [
  {
    id: 'bump',
    kind: 'bump',
    banner: '과속방지턱 충격! 엉덩이가 공중에 떴습니다!',
    speech: '으아악!! 방지턱이 산만하네!!',
    urgeHit: 16.5,
    mentalHit: 6,
    safePosture: 0,
    telegraph: true,
    telegraphText: '전방 과속방지턱! 중앙(균형) 유지!',
  },
  {
    id: 'curve_left',
    kind: 'curve_left',
    banner: '대관령 좌커브! 몸이 오른쪽으로 쏠립니다!',
    speech: '어이쿠! 왼쪽으로 체중 실어야 해!',
    urgeHit: 15.5,
    mentalHit: 5,
    safePosture: -1,
    telegraph: true,
    telegraphText: '급커브 진입! ← 좌측으로 기울이세요!',
  },
  {
    id: 'curve_right',
    kind: 'curve_right',
    banner: '대관령 우커브! 버스가 크게 기웁니다!',
    speech: '오른쪽! 오른쪽으로 버텨라!',
    urgeHit: 15.5,
    mentalHit: 5,
    safePosture: 1,
    telegraph: true,
    telegraphText: '급커브 진입! → 우측으로 기울이세요!',
  },
  {
    id: 'ramen',
    kind: 'ramen',
    banner: '옆자리 승객이 컵라면 국물을 후루룩 마십니다...',
    speech: '제발 그 국물 소리 좀...',
    urgeHit: 11.0,
    mentalHit: 7,
    safePosture: null,
  },
  {
    id: 'cider',
    kind: 'cider',
    banner: '치이익— 뒷자리에서 사이다 캔 따는 소리가 울립니다.',
    speech: '탄산 소리... 머릿속에서 쏴아아...',
    urgeHit: 11.5,
    mentalHit: 8,
    safePosture: null,
  },
  {
    id: 'driver',
    kind: 'driver',
    banner: "기사님 안내: '앞차 헛바퀴로 2시간 더 정체됩니다.'",
    speech: '2시간... 아니 9시간 채우겠네...',
    urgeHit: 9.0,
    mentalHit: 14,
    safePosture: null,
  },
  {
    id: 'heater',
    kind: 'heater',
    banner: '버스 히터가 풀가동됩니다. 창문에 성에가 끼고 졸음이...',
    speech: '따뜻해서 더 미치겠네... 창문(E) 열까...',
    urgeHit: 8.5,
    mentalHit: 13,
    safePosture: null,
  },
  {
    id: 'watercolor',
    kind: 'watercolor',
    banner: '문득 미술실 수채화 물통 비우는 장면이 떠올랐습니다...',
    speech: '물통... 맑은 물... 생각하지 마!!',
    urgeHit: 10.5,
    mentalHit: 8,
    safePosture: null,
  },
  {
    id: 'snowmelt',
    kind: 'snowmelt',
    banner: '차창 틈에서 눈 녹은 물이 똑... 똑... 떨어집니다.',
    speech: '똑... 똑... 이건 고문이야...',
    urgeHit: 9.5,
    mentalHit: 8,
    safePosture: null,
  },
  {
    id: 'mirage',
    kind: 'mirage',
    banner: "전광판 착시: '대관령 휴게소 500m'인 줄 알았으나 '50km'였습니다.",
    speech: '0이 하나 더 있었잖아!!',
    urgeHit: 9.5,
    mentalHit: 15,
    safePosture: null,
  },
  {
    id: 'brake',
    kind: 'brake',
    banner: '기사님 급정거! 안전벨트가 아랫배를 꾹 눌렀습니다!',
    speech: '으억!! 배 누르지 마세요 기사님!!',
    urgeHit: 18.5,
    mentalHit: 9,
    safePosture: 0,
    telegraph: true,
    telegraphText: '전방 급정거 주의! 중앙 자세로 버티세요!',
  },
  {
    id: 'radio',
    kind: 'radio',
    banner: '버스 라디오에서 청정 계곡 물 흐르는 소리가 흘러나옵니다...',
    speech: '졸졸졸... 선곡이 악의적이야!!',
    urgeHit: 11.0,
    mentalHit: 8,
    safePosture: null,
  },
  {
    id: 'phone',
    kind: 'phone',
    banner: '옆자리 승객이 폭포수 ASMR 영상을 크게 틉니다!',
    speech: '이어폰... 이어폰 좀 껴주세요...',
    urgeHit: 12.5,
    mentalHit: 9,
    safePosture: null,
  },
  {
    id: 'gust',
    kind: 'gust',
    banner: '대관령 강풍 돌풍! 버스가 좌우로 크게 흔들립니다!',
    speech: '버스 날아가겠다! 얼어붙을 것 같아!',
    urgeHit: 10.5,
    mentalHit: 10,
    safePosture: null,
  },
];

export const HOLD_SPEECH_POOL = [
  '조금만... 조금만 더!',
  '아랫배에 힘을 꽉!',
  '영호쌤은 강하다...!',
  '붓 잡던 손으로 무릎을 꽉!',
  '휴게소만 생각하자!',
  '다리 꼬고 버텨보자(F)!',
];

export const MILESTONES: { minute: number; banner: string; speech: string }[] = [
  {
    minute: 180,
    banner: '03:00 돌파 — 이제 겨우 3분의 1 지났습니다!',
    speech: '3시간 버텼다... 다리가 저려온다...',
  },
  {
    minute: 360,
    banner: '06:00 돌파 — 해가 지고 대관령 밤 눈보라가 시작됩니다!',
    speech: '6시간째... 이건 거의 수행인데?',
  },
  {
    minute: 480,
    banner: '08:00 돌파 — 멀리 대관령 휴게소 불빛이 보입니다!',
    speech: '저 불빛... 휴게소야! 1시간만 더!!',
  },
];

export function getTimePhaseLabel(gameMinutes: number): string {
  if (gameMinutes < 120) return '새벽 출발';
  if (gameMinutes < 270) return '폭설 정체';
  if (gameMinutes < 390) return '해 질 녘';
  if (gameMinutes < 480) return '심야 고립';
  return '휴게소 접근';
}

export function getRankTitle(
  isClear: boolean,
  difficulty: DifficultyId,
  perfectDodges: number,
  gameMinutes: number
): string {
  if (isClear) {
    if (difficulty === 'hard') return '전설의 대관령 수호신';
    if (perfectDodges >= 3) return '강철 균형의 달인';
    return '휴게소 극적 생환자';
  }
  if (gameMinutes >= 450) return '문턱 앞의 비극';
  if (gameMinutes >= 270) return '대관령 수채화 사고';
  if (gameMinutes >= 120) return '고요해진 고속버스';
  return '출발 직후의 참사';
}

export function formatGameTime(minutes: number): string {
  const clamped = Math.max(0, Math.min(TARGET_GAME_MINUTES, Math.floor(minutes)));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}
