import { BusAudio } from './audio';
import {
  BUS_EVENTS,
  DIFFICULTIES,
  HOLD_SPEECH_POOL,
  MILESTONES,
  TARGET_GAME_MINUTES,
  getRankTitle,
  getTimePhaseLabel,
} from './events';
import { Daegwallyeong3DView } from './scene3d';
import {
  BannerTone,
  DifficultyId,
  FloatingText,
  FxParticle,
  GameMode,
  HudSnapshot,
  PendingHazard,
  PersistentRecords,
  Posture,
  RenderState,
  SnowParticle,
} from './types';

const STORAGE_KEY = 'yeongho_daegwallyeong_records_v2';

const SKILL_CD_Q = 16;
const SKILL_CD_E = 12;
const SKILL_CD_W = 15;
const SKILL_CD_F = 14;
const FAIL_ANIM_DURATION = 2.4;

function loadRecords(): PersistentRecords {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        bestMinutes: 0,
        totalClears: 0,
        totalFails: 0,
        totalRuns: 0,
        maxCombo: 0,
        totalPerfectDodges: 0,
        clearedHard: false,
      };
    }
    const parsed = JSON.parse(raw);
    return {
      bestMinutes: Number(parsed.bestMinutes) || 0,
      totalClears: Number(parsed.totalClears) || 0,
      totalFails: Number(parsed.totalFails) || 0,
      totalRuns: Number(parsed.totalRuns) || 0,
      maxCombo: Number(parsed.maxCombo) || 0,
      totalPerfectDodges: Number(parsed.totalPerfectDodges) || 0,
      clearedHard: Boolean(parsed.clearedHard),
    };
  } catch {
    return {
      bestMinutes: 0,
      totalClears: 0,
      totalFails: 0,
      totalRuns: 0,
      maxCombo: 0,
      totalPerfectDodges: 0,
      clearedHard: false,
    };
  }
}

function saveRecords(records: PersistentRecords): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  } catch {
    // Ignore storage quota issues
  }
}

export class DaegwallyeongEngine {
  private view3d: Daegwallyeong3DView;
  private audio = new BusAudio();
  private onHudUpdate: (snapshot: HudSnapshot) => void;

  private rafId: number | null = null;
  private timeoutId: number | null = null;
  private destroyed = false;
  private lastFrame = 0;
  private hudEmitAccum = 0;
  private width = 1280;
  private height = 720;

  // Game state
  private mode: GameMode = 'TITLE_MENU';
  private difficulty: DifficultyId = 'normal';
  private records: PersistentRecords = loadRecords();
  private gameMinutes = 0;
  private urge = 8;
  private mental = 100;
  private posture: Posture = 0;
  private postureSmooth = 0;
  private swayX = 0;
  private rollAngle = 0;
  private bumpOffset = 0;
  private brakePitch = 0;
  private shakeTime = 0;
  private shakeMag = 0;
  private holdAnim = 0;
  private animTime = 0;

  // Combo & stats
  private holdCombo = 0;
  private maxHoldCombo = 0;
  private holdComboTimer = 0;
  private lastHoldTapAt = 0;
  private perfectDodges = 0;
  private lastFailCause = '';
  private lastRankTitle = '';

  // Skills
  private cdQ = 0;
  private cdE = 0;
  private cdW = 0;
  private cdF = 0;
  private meditateTime = 0;
  private windowOpenTime = 0;
  private coffeeBoostTime = 0;
  private coffeeSipAnim = 0;
  private legCrossTime = 0;
  private fogLevel = 0.28;

  // Events & atmosphere
  private eventTimer = 4.6;
  private lastEventId = '';
  private pendingHazard: PendingHazard | null = null;
  private passedMilestones = new Set<number>();
  private banner: { text: string; tone: BannerTone } | null = null;
  private bannerTimer = 0;
  private speechText = '';
  private speechTimer = 0;
  private heartTimer = 0.7;
  private neighborAction: 'idle' | 'ramen' | 'cider' | 'sleep' | 'phone' | 'shock' = 'sleep';
  private neighborTimer = 0;
  private gustTime = 0;
  private radioTime = 0;
  private failAnimTimer = 0;
  private endProgress = 0;

  // Particles
  private snowflakes: SnowParticle[] = [];
  private floatingTexts: FloatingText[] = [];
  private fxParticles: FxParticle[] = [];

  constructor(
    container: HTMLElement,
    onHudUpdate: (snapshot: HudSnapshot) => void,
    onContextLost?: (lost: boolean) => void
  ) {
    this.view3d = new Daegwallyeong3DView(container, onContextLost);
    this.onHudUpdate = onHudUpdate;

    this.initSnow();
    this.resize();
    this.emitHud();
  }

  private initSnow(): void {
    this.snowflakes = [];
  }

  startLoop(): void {
    if (this.rafId !== null || this.timeoutId !== null) return;
    this.destroyed = false;
    this.lastFrame = performance.now();

    const afterDraw = (cb: () => void) => {
      const gl = this.view3d.getContext();
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.destroyed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          this.timeoutId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.timeoutId = window.setTimeout(cb, 80);
        }
      };
      this.timeoutId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (this.destroyed) return;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrame) / 1000));
      this.lastFrame = now;
      this.update(dt);
      this.render(dt);
      if (this.view3d.isSoftwareGl) {
        afterDraw(tick);
      } else {
        this.rafId = requestAnimationFrame(tick);
      }
    };

    if (this.view3d.isSoftwareGl) {
      this.rafId = requestAnimationFrame(tick);
    } else {
      this.rafId = requestAnimationFrame(tick);
    }
  }

  destroy(): void {
    this.destroyed = true;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.timeoutId !== null) {
      clearTimeout(this.timeoutId);
      this.timeoutId = null;
    }
    this.view3d.dispose();
  }

  resize(): void {
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.view3d.resize();
  }

  setDifficulty(id: DifficultyId): void {
    this.difficulty = id;
    this.emitHud();
  }

  toggleMute(): void {
    this.audio.init();
    this.audio.toggleMute();
    this.emitHud();
  }

  togglePause(): void {
    if (this.mode === 'PLAYING') {
      this.mode = 'PAUSED';
      this.emitHud();
    } else if (this.mode === 'PAUSED') {
      this.mode = 'PLAYING';
      this.lastFrame = performance.now();
      this.emitHud();
    }
  }

  startGame(): void {
    this.audio.init();
    const cfg = DIFFICULTIES[this.difficulty];
    this.mode = 'PLAYING';
    this.gameMinutes = 0;
    this.urge = 8;
    this.mental = 100;
    this.posture = 0;
    this.postureSmooth = 0;
    this.shakeTime = 0;
    this.shakeMag = 0;
    this.bumpOffset = 0;
    this.brakePitch = 0;
    this.holdAnim = 0;
    this.holdCombo = 0;
    this.maxHoldCombo = 0;
    this.holdComboTimer = 0;
    this.lastHoldTapAt = 0;
    this.perfectDodges = 0;
    this.lastFailCause = '';
    this.lastRankTitle = '';

    this.cdQ = 0;
    this.cdE = 0;
    this.cdW = 0;
    this.cdF = 0;
    this.meditateTime = 0;
    this.windowOpenTime = 0;
    this.coffeeBoostTime = 0;
    this.coffeeSipAnim = 0;
    this.legCrossTime = 0;
    this.fogLevel = 0.22;

    this.eventTimer = Math.max(3.6, cfg.eventMinInterval * 0.8);
    this.lastEventId = '';
    this.pendingHazard = null;
    this.passedMilestones.clear();
    this.banner = null;
    this.bannerTimer = 0;
    this.neighborAction = 'sleep';
    this.neighborTimer = 0;
    this.gustTime = 0;
    this.radioTime = 0;
    this.failAnimTimer = 0;
    this.endProgress = 0;
    this.floatingTexts = [];
    this.fxParticles = [];

    this.setSpeech('대관령 눈이 왜 이렇게 많이 와... 출발하자마자 느낌이 싸하네...', 3.4);
    this.showBanner('눈보라로 고속버스 고립! 09:00 휴게소까지 버티세요!', 'info', 3.0);
    this.emitHud();
  }

  returnToTitle(): void {
    this.mode = 'TITLE_MENU';
    this.pendingHazard = null;
    this.banner = null;
    this.speechTimer = 0;
    this.failAnimTimer = 0;
    this.neighborAction = 'sleep';
    this.emitHud();
  }

  skipFailAnim(): void {
    if (this.mode !== 'FAIL_ANIM') return;
    this.finalizeGameOver();
  }

  private getMinUrge(): number {
    const progress = Math.max(0, Math.min(1, this.gameMinutes / TARGET_GAME_MINUTES));
    const maxFloor =
      this.difficulty === 'hard' ? 52 : this.difficulty === 'normal' ? 42 : 28;
    return progress * maxFloor;
  }

  // ----------------------------------------------------------------
  // Player Controls
  // ----------------------------------------------------------------
  actionHold(): void {
    if (this.mode !== 'PLAYING') return;
    this.audio.init();
    this.holdAnim = 1.0;

    const now = performance.now();
    const elapsedMs = this.lastHoldTapAt > 0 ? now - this.lastHoldTapAt : 220;
    this.lastHoldTapAt = now;
    // Soft diminishing return against ultra-fast mashing / macros
    const paceFactor = elapsedMs < 95 ? Math.max(0.45, elapsedMs / 95) : 1.0;

    // Combo builds when tapping consistently within 0.55s
    if (this.holdComboTimer > 0) {
      this.holdCombo = Math.min(99, this.holdCombo + 1);
    } else {
      this.holdCombo = 1;
    }
    this.holdComboTimer = 0.55;
    if (this.holdCombo > this.maxHoldCombo) {
      this.maxHoldCombo = this.holdCombo;
    }

    this.audio.holdTap(this.holdCombo);

    const cfg = DIFFICULTIES[this.difficulty];
    const mentalFactor = this.mental >= 55 ? 1.0 : this.mental >= 30 ? 0.74 : 0.54;
    const comboBonus = Math.min(0.4, Math.floor(this.holdCombo / 10) * 0.14);
    const crossMult = this.legCrossTime > 0 ? 1.15 : 1.0;
    const relief = (cfg.holdPower * mentalFactor + comboBonus) * crossMult * paceFactor;

    const floor = this.getMinUrge();
    this.urge = Math.max(floor, this.urge - relief);
    this.mental = Math.max(6, this.mental - (this.meditateTime > 0 ? 0.35 : 0.8));

    // Subtle floating feedback every few taps or on milestones
    if (this.holdCombo === 1 || this.holdCombo % 5 === 0) {
      const label =
        this.holdCombo >= 15
          ? `집중! -${relief.toFixed(1)}%`
          : `-${relief.toFixed(1)}%`;
      this.spawnFloat(label, '#fde68a', this.width / 2 + (Math.random() - 0.5) * 90, this.height * 0.45, 0.92);
    }

    if (this.holdCombo % 14 === 0 && this.speechTimer <= 0.2) {
      this.setSpeech(HOLD_SPEECH_POOL[Math.floor(Math.random() * HOLD_SPEECH_POOL.length)], 2.0);
    }

    // Tiny sweat flick at high urge
    if (this.urge >= 65) {
      this.spawnParticles('sweat', 2);
    }

    this.emitHud();
  }

  actionShift(dir: -1 | 1): void {
    if (this.mode !== 'PLAYING') return;
    const next = Math.max(-1, Math.min(1, this.posture + dir)) as Posture;
    if (next === this.posture) return;

    this.audio.init();
    this.audio.shift();
    this.posture = next;
    this.spawnFloat(next === -1 ? '좌측 기울기' : next === 1 ? '우측 기울기' : '중앙 균형', '#bae6fd', this.width / 2 + next * 55, this.height * 0.52, 0.85);
    this.emitHud();
  }

  actionMeditate(): void {
    if (this.mode !== 'PLAYING' || this.cdQ > 0) return;
    this.audio.init();
    this.audio.meditate();
    this.cdQ = SKILL_CD_Q;
    this.meditateTime = 2.8;
    const floor = this.getMinUrge();
    this.urge = Math.max(floor, this.urge - 10);
    this.mental = Math.min(100, this.mental + 12);
    this.setSpeech('마음속으로 잔잔한 대관령 수채화를 그리자...', 3.2);
    this.showBanner('미술 명상 발동! 2.8초 동안 요의 상승이 느려집니다.', 'calm', 2.4);
    this.spawnParticles('watercolor', 24);
    this.spawnFloat('수채화 평온 -10%', '#6ee7b7', this.width / 2, this.height * 0.42, 1.08);
    this.emitHud();
  }

  actionWindow(): void {
    if (this.mode !== 'PLAYING' || this.cdE > 0) return;
    this.audio.init();
    this.audio.windowBlast();
    this.cdE = SKILL_CD_E;
    this.windowOpenTime = 2.2;
    this.fogLevel = Math.max(0, this.fogLevel - 0.65);
    this.mental = Math.min(100, this.mental + 16);
    const floor = this.getMinUrge();
    this.urge = Math.max(floor, this.urge - 3);
    if (this.neighborAction === 'ramen') {
      this.neighborTimer = Math.min(this.neighborTimer, 0.5);
    }
    this.setSpeech('으악 차가워! 대관령 칼바람에 정신이 번쩍!', 2.6);
    this.showBanner('창문 열기! 찬바람으로 멘탈 회복 및 성에 제거.', 'info', 2.4);
    this.spawnParticles('wind', 22);
    this.spawnFloat('멘탈 +16%', '#7dd3fc', this.width / 2, this.height * 0.42, 1.05);
    this.emitHud();
  }

  actionCoffee(): void {
    if (this.mode !== 'PLAYING' || this.cdW > 0) return;
    this.audio.init();
    this.audio.coffee();
    this.cdW = SKILL_CD_W;
    this.coffeeSipAnim = 1.0;
    this.coffeeBoostTime = 5.0;
    this.mental = Math.min(100, this.mental + 32);
    this.urge = Math.min(99, this.urge + 11);
    this.setSpeech('꿀꺽... 아 맞다, 커피는 이뇨작용이 있지?!', 2.9);
    this.showBanner('캔커피 섭취! 멘탈 +32% / 5초간 이뇨 폭주 주의!', 'warn', 2.8);
    this.spawnParticles('spark', 16);
    this.spawnFloat('이뇨 폭주! +11%', '#fbbf24', this.width / 2, this.height * 0.42, 1.05);
    this.emitHud();
  }

  actionLegCross(): void {
    if (this.mode !== 'PLAYING' || this.cdF > 0) return;
    this.audio.init();
    this.audio.legCross();
    this.cdF = SKILL_CD_F;
    this.legCrossTime = 2.6;
    const floor = this.getMinUrge();
    this.urge = Math.max(floor, this.urge - 4);
    this.mental = Math.min(100, this.mental + 4);
    this.setSpeech('다리를 꽉 꼬아보자... 잠깐이나마 버틸 만해!', 2.6);
    this.showBanner('다리 꼬기 발동! 2.6초간 참기 강화 및 돌발 충격 완화!', 'calm', 2.4);
    this.spawnFloat('다리 꼬기! -4%', '#fde68a', this.width / 2, this.height * 0.42, 1.06);
    this.emitHud();
  }

  // ----------------------------------------------------------------
  // Simulation Loop
  // ----------------------------------------------------------------
  private update(dt: number): void {
    this.animTime += dt;

    // Snow always falls (alive title & end screens)
    const windMult = this.windowOpenTime > 0 ? 3.2 : 1.0;
    for (const s of this.snowflakes) {
      s.x += s.vx * dt * windMult;
      s.y += s.vy * dt * (this.windowOpenTime > 0 ? 1.65 : 1.0);
      if (s.y > 1.06) {
        s.y = -0.05;
        s.x = Math.random() * 1.25;
      }
      if (s.x < -0.08) {
        s.x = 1.08;
      }
    }

    // Smooth posture interpolation
    this.postureSmooth += (this.posture - this.postureSmooth) * Math.min(1, dt * 13);

    // Decay visual timers
    if (this.shakeTime > 0) this.shakeTime = Math.max(0, this.shakeTime - dt);
    if (this.bumpOffset !== 0) {
      this.bumpOffset += (0 - this.bumpOffset) * Math.min(1, dt * 12);
      if (Math.abs(this.bumpOffset) < 0.2) this.bumpOffset = 0;
    }
    if (this.brakePitch !== 0) {
      this.brakePitch += (0 - this.brakePitch) * Math.min(1, dt * 7);
      if (Math.abs(this.brakePitch) < 0.002) this.brakePitch = 0;
    }
    if (this.holdAnim > 0) this.holdAnim = Math.max(0, this.holdAnim - dt * 6.5);
    if (this.coffeeSipAnim > 0) this.coffeeSipAnim = Math.max(0, this.coffeeSipAnim - dt * 1.4);
    if (this.speechTimer > 0) this.speechTimer = Math.max(0, this.speechTimer - dt);
    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) this.banner = null;
    }
    if (this.windowOpenTime > 0) {
      this.windowOpenTime = Math.max(0, this.windowOpenTime - dt);
      if (Math.random() < 0.45) this.spawnParticles('wind', 1);
    }
    if (this.gustTime > 0) this.gustTime = Math.max(0, this.gustTime - dt);
    if (this.radioTime > 0) this.radioTime = Math.max(0, this.radioTime - dt);
    if (this.meditateTime > 0 && Math.random() < 0.35) {
      this.spawnParticles('watercolor', 1);
    }
    if (this.neighborTimer > 0 && this.mode === 'PLAYING') {
      this.neighborTimer -= dt;
      if (this.neighborTimer <= 0) this.neighborAction = 'sleep';
    }

    // Floating texts update
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life -= dt;
      ft.y += ft.vy * dt;
      if (ft.life <= 0) this.floatingTexts.splice(i, 1);
    }

    // FX particles update
    for (let i = this.fxParticles.length - 1; i >= 0; i--) {
      const p = this.fxParticles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.kind === 'sweat') p.vy += 260 * dt;
      if (p.life <= 0) this.fxParticles.splice(i, 1);
    }

    // Gentle bus sway (intensified during wind gusts)
    const gustMult = this.gustTime > 0 ? 2.4 : 1.0;
    this.swayX = Math.sin(this.animTime * 2.1 * (this.gustTime > 0 ? 1.5 : 1.0)) * 4.5 * gustMult;
    this.rollAngle = Math.sin(this.animTime * 1.7 * (this.gustTime > 0 ? 1.5 : 1.0)) * 0.018 * gustMult;

    if (this.mode === 'FAIL_ANIM') {
      this.failAnimTimer += dt;
      this.hudEmitAccum += dt;
      if (this.hudEmitAccum >= 0.05) {
        this.hudEmitAccum = 0;
        this.emitHud();
      }
      if (this.failAnimTimer >= FAIL_ANIM_DURATION) {
        this.finalizeGameOver();
      }
      return;
    }

    if (this.mode === 'CLEAR' || this.mode === 'GAME_OVER') {
      this.endProgress = Math.min(1, this.endProgress + dt * 1.2);
      return;
    }

    if (this.mode !== 'PLAYING') {
      return;
    }

    const cfg = DIFFICULTIES[this.difficulty];
    const minPerSec = TARGET_GAME_MINUTES / cfg.realSeconds;

    // Combo decay
    if (this.holdComboTimer > 0) {
      this.holdComboTimer -= dt;
      if (this.holdComboTimer <= 0) this.holdCombo = 0;
    }

    // Progress game clock
    const timeMult = this.meditateTime > 0 ? 1.12 : 1.0;
    this.gameMinutes += minPerSec * dt * timeMult;

    // Check milestones (03:00, 06:00, 08:00)
    for (const ms of MILESTONES) {
      if (this.gameMinutes >= ms.minute && !this.passedMilestones.has(ms.minute)) {
        this.passedMilestones.add(ms.minute);
        this.audio.milestone();
        this.showBanner(ms.banner, 'info', 3.4);
        this.setSpeech(ms.speech, 3.2);
      }
    }

    if (this.gameMinutes >= TARGET_GAME_MINUTES) {
      this.gameMinutes = TARGET_GAME_MINUTES;
      this.finishGame(true, '');
      return;
    }

    // Cooldowns & buffs
    this.cdQ = Math.max(0, this.cdQ - dt);
    this.cdE = Math.max(0, this.cdE - dt);
    this.cdW = Math.max(0, this.cdW - dt);
    this.cdF = Math.max(0, this.cdF - dt);
    this.meditateTime = Math.max(0, this.meditateTime - dt);
    this.coffeeBoostTime = Math.max(0, this.coffeeBoostTime - dt);
    this.legCrossTime = Math.max(0, this.legCrossTime - dt);

    // Fog slowly creeps up from warm bus heater
    if (this.windowOpenTime <= 0) {
      this.fogLevel = Math.min(0.82, this.fogLevel + dt * 0.025);
    }

    // Compute urge rate & rising bladder floor
    const progress = this.gameMinutes / TARGET_GAME_MINUTES;
    let urgeRate = cfg.baseUrgeRate + progress * cfg.lateUrgeRate;
    if (this.meditateTime > 0) urgeRate *= 0.42;
    if (this.legCrossTime > 0) urgeRate *= 0.75;
    if (this.coffeeBoostTime > 0) urgeRate *= 1.75;
    if (this.mental < 40) urgeRate *= 1.3;

    const floor = this.getMinUrge();
    this.urge = Math.max(floor, Math.min(100, this.urge + urgeRate * dt));
    this.mental = Math.max(6, this.mental - cfg.mentalDrain * dt);

    // Heartbeat audio at critical urge
    if (this.urge >= 78) {
      this.heartTimer -= dt;
      if (this.heartTimer <= 0) {
        this.heartTimer = this.urge >= 91 ? 0.42 : 0.68;
        this.audio.heartbeat();
      }
    }

    // Pending telegraphed hazard countdown
    if (this.pendingHazard) {
      this.pendingHazard.remaining -= dt;
      if (this.pendingHazard.remaining <= 0) {
        const hazard = this.pendingHazard.event;
        this.pendingHazard = null;
        this.resolveEvent(hazard, true);
      }
    } else {
      this.eventTimer -= dt;
      if (this.eventTimer <= 0) {
        this.eventTimer =
          cfg.eventMinInterval + Math.random() * (cfg.eventMaxInterval - cfg.eventMinInterval);
        this.triggerNextEvent();
      }
    }

    if (this.urge >= 100) {
      this.startFailAnim();
      return;
    }

    // Throttled HUD updates to React (~20fps for crisp meters without React churn)
    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.05) {
      this.hudEmitAccum = 0;
      this.emitHud();
    }
  }

  private triggerNextEvent(): void {
    const candidates = BUS_EVENTS.filter((e) => e.id !== this.lastEventId);
    const ev = candidates[Math.floor(Math.random() * candidates.length)];
    this.lastEventId = ev.id;

    if (ev.telegraph) {
      const warnWindow =
        this.difficulty === 'hard' ? 0.92 : this.difficulty === 'normal' ? 1.12 : 1.32;
      this.pendingHazard = {
        event: ev,
        remaining: warnWindow,
        total: warnWindow,
      };
      this.audio.warning();
      this.emitHud();
    } else {
      this.resolveEvent(ev, false);
    }
  }

  private resolveEvent(ev: (typeof BUS_EVENTS)[number], fromTelegraph: boolean): void {
    if (fromTelegraph && ev.safePosture !== null && this.posture === ev.safePosture) {
      // Perfect dodge!
      this.perfectDodges += 1;
      this.audio.perfectDodge();
      this.mental = Math.min(100, this.mental + 6);
      this.urge = Math.max(this.getMinUrge(), this.urge - 1.5);
      this.addShake(3.5, 0.16);
      this.showBanner(`완벽 방어! ${ev.banner}`, 'success', 2.4);
      this.setSpeech('휴! 완벽하게 버텼다!!', 2.1);
      this.spawnFloat('완벽 방어!', '#6ee7b7', this.width / 2, this.height * 0.4, 1.15);
      this.spawnParticles('spark', 12);
      this.emitHud();
      return;
    }

    // Shock impact
    const isBump =
      ev.kind === 'bump' ||
      ev.kind === 'curve_left' ||
      ev.kind === 'curve_right' ||
      ev.kind === 'brake';
    if (ev.kind === 'brake') {
      this.audio.brakeScreech();
      this.brakePitch = -0.09;
      this.addShake(14, 0.42);
      this.bumpOffset = -16;
    } else if (ev.kind === 'radio') {
      this.audio.radioWater();
      this.radioTime = 3.5;
      this.addShake(3, 0.16);
    } else if (ev.kind === 'phone') {
      this.audio.radioWater();
      this.neighborAction = 'phone';
      this.neighborTimer = 3.2;
      this.addShake(3.5, 0.18);
    } else if (ev.kind === 'gust') {
      this.audio.windowBlast();
      this.gustTime = 3.0;
      this.addShake(8, 0.34);
    } else {
      this.audio.bump(isBump);
      this.addShake(isBump ? 12 : 4.5, isBump ? 0.36 : 0.22);
      if (ev.kind === 'bump') {
        this.bumpOffset = -24;
      }
    }

    // Posture & leg-cross mitigate non-telegraphed small jolts
    let mitigation = ev.safePosture === null && this.posture !== 0 ? 0.88 : 1.0;
    if (ev.safePosture === null && this.legCrossTime > 0) {
      mitigation *= 0.65;
    }
    const hit = ev.urgeHit * mitigation;
    this.urge = Math.min(100, this.urge + hit);
    this.lastFailCause = ev.banner;

    if (ev.mentalHit) {
      this.mental = Math.max(6, this.mental - ev.mentalHit);
    }

    if (ev.kind === 'ramen') {
      this.neighborAction = 'ramen';
      this.neighborTimer = 3.2;
      this.fogLevel = Math.min(0.88, this.fogLevel + 0.14);
      this.spawnParticles('steam', 10);
    } else if (ev.kind === 'cider') {
      this.neighborAction = 'cider';
      this.neighborTimer = 2.6;
    } else if (ev.kind === 'heater') {
      this.fogLevel = Math.min(0.9, this.fogLevel + 0.25);
    }

    this.showBanner(ev.banner, isBump ? 'danger' : 'warn', 2.8);
    this.setSpeech(ev.speech, 2.7);
    this.spawnFloat(`+${hit.toFixed(0)}%`, '#fb7185', this.width / 2 + (Math.random() - 0.5) * 60, this.height * 0.43, 1.08);
    this.emitHud();
  }

  private startFailAnim(): void {
    this.mode = 'FAIL_ANIM';
    this.failAnimTimer = 0;
    this.pendingHazard = null;
    this.neighborAction = 'shock';
    this.neighborTimer = 99;
    this.audio.peeSplash();
    this.addShake(9, 0.35);
    this.setSpeech('앗... 아앗...!! 죄송합니다 기사님...', 2.6);
    this.showBanner('앗... 결국 댐이 무너지고 말았습니다...', 'danger', 2.4);
    this.emitHud();
  }

  private finalizeGameOver(): void {
    this.finishGame(false, this.lastFailCause || '극한의 요의를 견디지 못했습니다.');
  }

  private finishGame(isClear: boolean, failCause: string): void {
    this.mode = isClear ? 'CLEAR' : 'GAME_OVER';
    this.pendingHazard = null;
    this.endProgress = 0;
    this.lastRankTitle = getRankTitle(isClear, this.difficulty, this.perfectDodges, this.gameMinutes);

    this.records.totalRuns += 1;
    this.records.totalPerfectDodges += this.perfectDodges;
    if (this.gameMinutes > this.records.bestMinutes) {
      this.records.bestMinutes = Math.floor(this.gameMinutes);
    }
    if (this.maxHoldCombo > this.records.maxCombo) {
      this.records.maxCombo = this.maxHoldCombo;
    }
    if (isClear) {
      this.records.totalClears += 1;
      if (this.difficulty === 'hard') {
        this.records.clearedHard = true;
      }
      this.audio.win();
      this.spawnParticles('watercolor', 36);
      this.spawnParticles('spark', 28);
    } else {
      this.records.totalFails += 1;
      this.lastFailCause = failCause;
      this.audio.lose();
    }

    saveRecords(this.records);
    this.emitHud();
  }

  private showBanner(text: string, tone: BannerTone, dur: number): void {
    this.banner = { text, tone };
    this.bannerTimer = dur;
  }

  private setSpeech(text: string, dur: number): void {
    this.speechText = text;
    this.speechTimer = dur;
  }

  private addShake(mag: number, dur: number): void {
    this.shakeMag = Math.max(this.shakeMag, mag);
    this.shakeTime = Math.max(this.shakeTime, dur);
  }

  private spawnFloat(text: string, color: string, _x: number, _y: number, _scale = 1): void {
    this.view3d.spawnFloat(text, color);
  }

  private spawnParticles(_kind: FxParticle['kind'], _count: number): void {
    // Handled natively in 3D by Daegwallyeong3DView
  }

  private render(dt: number): void {
    const failAnimProgress =
      this.mode === 'FAIL_ANIM'
        ? Math.min(1, this.failAnimTimer / FAIL_ANIM_DURATION)
        : this.mode === 'GAME_OVER'
          ? 1
          : 0;

    const state: RenderState = {
      mode: this.mode,
      gameMinutes: this.gameMinutes,
      targetMinutes: TARGET_GAME_MINUTES,
      urge: this.urge,
      mental: this.mental,
      posture: this.posture,
      postureSmooth: this.postureSmooth,
      swayX: this.swayX,
      rollAngle: this.rollAngle,
      bumpOffset: this.bumpOffset,
      brakePitch: this.brakePitch,
      shakeTime: this.shakeTime,
      shakeMag: this.shakeMag,
      holdAnim: this.holdAnim,
      animTime: this.animTime,
      meditateTime: this.meditateTime,
      windowOpenTime: this.windowOpenTime,
      coffeeBoostTime: this.coffeeBoostTime,
      coffeeSipAnim: this.coffeeSipAnim,
      legCrossTime: this.legCrossTime,
      gustTime: this.gustTime,
      radioTime: this.radioTime,
      fogLevel: this.fogLevel,
      ramenSteamTime: this.neighborAction === 'ramen' ? this.neighborTimer : 0,
      driverTalkTime: 0,
      speechText: this.speechText,
      speechTimer: this.speechTimer,
      neighborAction: this.neighborAction,
      neighborTimer: this.neighborTimer,
      pendingHazard: this.pendingHazard,
      snowflakes: this.snowflakes,
      floatingTexts: this.floatingTexts,
      fxParticles: this.fxParticles,
      endProgress: this.endProgress,
      failAnimProgress,
    };

    this.view3d.render(state, dt);
  }

  private emitHud(): void {
    const failAnimProgress =
      this.mode === 'FAIL_ANIM'
        ? Math.min(1, this.failAnimTimer / FAIL_ANIM_DURATION)
        : this.mode === 'GAME_OVER'
          ? 1
          : 0;

    this.onHudUpdate({
      mode: this.mode,
      difficulty: this.difficulty,
      gameMinutes: this.gameMinutes,
      targetMinutes: TARGET_GAME_MINUTES,
      urge: this.urge,
      minUrge: this.getMinUrge(),
      mental: this.mental,
      posture: this.posture,
      holdCombo: this.holdCombo,
      maxHoldCombo: this.maxHoldCombo,
      perfectDodges: this.perfectDodges,
      skills: {
        q: { cd: this.cdQ, maxCd: SKILL_CD_Q, active: this.meditateTime },
        e: { cd: this.cdE, maxCd: SKILL_CD_E, active: this.windowOpenTime },
        w: { cd: this.cdW, maxCd: SKILL_CD_W, active: this.coffeeBoostTime },
        f: { cd: this.cdF, maxCd: SKILL_CD_F, active: this.legCrossTime },
      },
      banner: this.banner,
      telegraph: this.pendingHazard
        ? {
            text: this.pendingHazard.event.telegraphText || '충격 대비!',
            safePosture: this.pendingHazard.event.safePosture,
            progress: 1 - this.pendingHazard.remaining / this.pendingHazard.total,
          }
        : null,
      muted: this.audio.isMuted(),
      records: { ...this.records },
      lastFailCause: this.lastFailCause,
      lastRankTitle: this.lastRankTitle,
      phaseLabel: getTimePhaseLabel(this.gameMinutes),
      failAnimProgress,
    });
  }
}
