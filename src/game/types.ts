export type GameMode = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'FAIL_ANIM' | 'CLEAR' | 'GAME_OVER';

export type DifficultyId = 'easy' | 'normal' | 'hard';

export interface DifficultyConfig {
  id: DifficultyId;
  label: string;
  realSeconds: number;
  baseUrgeRate: number;
  lateUrgeRate: number;
  eventMinInterval: number;
  eventMaxInterval: number;
  holdPower: number;
  mentalDrain: number;
  description: string;
}

export type Posture = -1 | 0 | 1;

export type EventKind =
  | 'bump'
  | 'curve_left'
  | 'curve_right'
  | 'brake'
  | 'ramen'
  | 'driver'
  | 'heater'
  | 'cider'
  | 'watercolor'
  | 'snowmelt'
  | 'mirage'
  | 'radio'
  | 'phone'
  | 'gust';

export interface BusEventDef {
  id: string;
  kind: EventKind;
  banner: string;
  speech: string;
  urgeHit: number;
  mentalHit?: number;
  /** Safe posture to negate/mitigate the shock. null means any non-center posture helps slightly */
  safePosture: Posture | null;
  /** If true, shows a brief anticipation warning before impact */
  telegraph?: boolean;
  telegraphText?: string;
}

export interface PendingHazard {
  event: BusEventDef;
  remaining: number;
  total: number;
}

export type BannerTone = 'danger' | 'warn' | 'calm' | 'info' | 'success';

export interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  scale: number;
}

export interface SnowParticle {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  depth: number; // 0 far, 1 mid, 2 near
  alpha: number;
}

export interface FxParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  kind: 'watercolor' | 'steam' | 'wind' | 'spark' | 'sweat';
}

export interface PersistentRecords {
  bestMinutes: number;
  totalClears: number;
  totalFails: number;
  totalRuns: number;
  maxCombo: number;
  totalPerfectDodges: number;
  clearedHard: boolean;
}

export interface HudSnapshot {
  mode: GameMode;
  difficulty: DifficultyId;
  gameMinutes: number;
  targetMinutes: number;
  urge: number;
  minUrge: number;
  mental: number;
  posture: Posture;
  holdCombo: number;
  maxHoldCombo: number;
  perfectDodges: number;
  skills: {
    q: { cd: number; maxCd: number; active: number };
    e: { cd: number; maxCd: number; active: number };
    w: { cd: number; maxCd: number; active: number };
    f: { cd: number; maxCd: number; active: number };
  };
  banner: {
    text: string;
    tone: BannerTone;
  } | null;
  telegraph: {
    text: string;
    safePosture: Posture | null;
    progress: number; // 0 -> 1
  } | null;
  muted: boolean;
  records: PersistentRecords;
  lastFailCause: string;
  lastRankTitle: string;
  phaseLabel: string;
  failAnimProgress: number;
}

export interface RenderState {
  mode: GameMode;
  gameMinutes: number;
  targetMinutes: number;
  urge: number;
  mental: number;
  posture: Posture;
  postureSmooth: number;
  swayX: number;
  rollAngle: number;
  bumpOffset: number;
  brakePitch: number;
  shakeTime: number;
  shakeMag: number;
  holdAnim: number;
  animTime: number;
  meditateTime: number;
  windowOpenTime: number;
  coffeeBoostTime: number;
  coffeeSipAnim: number;
  legCrossTime: number;
  gustTime: number;
  radioTime: number;
  fogLevel: number;
  ramenSteamTime: number;
  driverTalkTime: number;
  speechText: string;
  speechTimer: number;
  neighborAction: 'idle' | 'ramen' | 'cider' | 'sleep' | 'phone' | 'shock';
  neighborTimer: number;
  pendingHazard: PendingHazard | null;
  snowflakes: SnowParticle[];
  floatingTexts: FloatingText[];
  fxParticles: FxParticle[];
  endProgress: number;
  failAnimProgress: number;
}
