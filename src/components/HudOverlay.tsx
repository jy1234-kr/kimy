import { Pause, Play, Volume2, VolumeX } from 'lucide-react';
import { formatGameTime } from '../game/events';
import { BannerTone, HudSnapshot } from '../game/types';

interface HudOverlayProps {
  hud: HudSnapshot;
  onToggleMute: () => void;
  onTogglePause: () => void;
}

function getUrgeState(urge: number): { label: string; textClass: string; barClass: string } {
  if (urge >= 80) {
    return {
      label: '임계',
      textClass: 'text-rose-400',
      barClass: 'bg-gradient-to-r from-orange-500 to-rose-500 danger-bar-anim',
    };
  }
  if (urge >= 60) {
    return {
      label: '긴박',
      textClass: 'text-orange-300',
      barClass: 'bg-gradient-to-r from-amber-400 to-orange-500',
    };
  }
  if (urge >= 35) {
    return {
      label: '주의',
      textClass: 'text-amber-300',
      barClass: 'bg-gradient-to-r from-emerald-400 to-amber-400',
    };
  }
  return {
    label: '안정',
    textClass: 'text-emerald-300',
    barClass: 'bg-emerald-400',
  };
}

function getBannerStyle(tone: BannerTone): string {
  switch (tone) {
    case 'danger':
      return 'bg-rose-950/90 border-rose-400/60 text-rose-100';
    case 'warn':
      return 'bg-amber-950/90 border-amber-400/60 text-amber-100';
    case 'calm':
    case 'success':
      return 'bg-emerald-950/90 border-emerald-400/60 text-emerald-100';
    default:
      return 'bg-slate-900/90 border-sky-400/45 text-sky-100';
  }
}

export function HudOverlay({ hud, onToggleMute, onTogglePause }: HudOverlayProps) {
  const timeProgress = Math.min(100, (hud.gameMinutes / hud.targetMinutes) * 100);
  const urgeInt = Math.round(hud.urge);
  const mentalInt = Math.round(hud.mental);
  const urgeState = getUrgeState(urgeInt);
  const postureLabel = hud.posture === -1 ? '좌측' : hud.posture === 1 ? '우측' : '중앙';

  const activeBuffs: string[] = [];
  if (hud.skills.q.active > 0) activeBuffs.push(`명상 ${hud.skills.q.active.toFixed(1)}s`);
  if (hud.skills.f.active > 0) activeBuffs.push(`다리꼬기 ${hud.skills.f.active.toFixed(1)}s`);
  if (hud.skills.e.active > 0) activeBuffs.push(`환기 ${hud.skills.e.active.toFixed(1)}s`);
  if (hud.skills.w.active > 0) activeBuffs.push(`이뇨 ${hud.skills.w.active.toFixed(1)}s`);

  if (hud.mode === 'FAIL_ANIM') {
    return (
      <div className="pointer-events-none fixed inset-x-0 top-0 z-10 flex justify-center px-4 pt-5">
        <div className="rounded-xl border border-rose-400/70 bg-rose-950/92 px-5 py-2 text-sm sm:text-base font-black text-rose-100 shadow-xl">
          {hud.banner?.text || '앗... 결국 댐이 무너지고 말았습니다...'}
        </div>
      </div>
    );
  }

  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-10 flex flex-col gap-2 px-3 pt-3 sm:px-5 sm:pt-4">
      <div className="flex items-start justify-between gap-2 sm:gap-4">
        {/* Left: Elapsed 9-hour progress */}
        <div className="rounded-xl bg-[#0b1322]/90 border border-white/14 px-3.5 py-2.5">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-sky-200/90 whitespace-nowrap">
            <span>대관령 고립</span>
            <span aria-hidden="true" className="text-slate-500">·</span>
            <span className="text-slate-300">{hud.phaseLabel}</span>
          </div>
          <div className="mt-0.5 flex items-baseline gap-1.5">
            <span className="font-mono-num text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              {formatGameTime(hud.gameMinutes)}
            </span>
            <span className="font-mono-num text-xs font-semibold text-slate-400">/ 09:00</span>
          </div>
          <div className="mt-1.5 h-1.5 w-36 sm:w-48 overflow-hidden rounded-full bg-slate-800/90">
            <div
              className="h-full rounded-full bg-gradient-to-r from-sky-400 to-amber-300 transition-[width] duration-75"
              style={{ width: `${timeProgress}%` }}
            />
          </div>
        </div>

        {/* Right: Urge meter + compact icon controls */}
        <div className="flex items-start gap-2">
          <div className="w-44 sm:w-60 rounded-xl bg-[#0b1322]/90 border border-white/14 px-3.5 py-2.5">
            <div className="flex items-baseline justify-between gap-2 text-xs font-bold">
              <div className="flex items-center gap-1.5 whitespace-nowrap">
                <span className="text-amber-300">요의</span>
                <span className={`text-[11px] ${urgeState.textClass}`}>{urgeState.label}</span>
              </div>
              <span className="font-mono-num text-sm font-extrabold text-white">{urgeInt}%</span>
            </div>
            <div className="relative mt-1.5 h-3 w-full overflow-hidden rounded-full bg-slate-800/90">
              {hud.minUrge >= 1 && (
                <div
                  className="pointer-events-none absolute inset-y-0 left-0 bg-amber-500/25"
                  style={{ width: `${Math.min(100, Math.round(hud.minUrge))}%` }}
                />
              )}
              <div
                className={`relative h-full rounded-full transition-[width] duration-75 ${urgeState.barClass}`}
                style={{ width: `${urgeInt}%` }}
              />
              {hud.minUrge >= 2 && (
                <div
                  className="pointer-events-none absolute inset-y-0 w-0.5 bg-white/85"
                  style={{ left: `${Math.min(98, hud.minUrge)}%` }}
                  title={`최소 요의 한계 ${Math.round(hud.minUrge)}%`}
                />
              )}
            </div>
            <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-300 whitespace-nowrap">
              <span>
                멘탈 <strong className="font-mono-num text-sky-200">{mentalInt}%</strong>
              </span>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span>
                자세 <strong className="text-white">{postureLabel}</strong>
              </span>
              {hud.holdCombo >= 3 && (
                <>
                  <span aria-hidden="true" className="text-slate-600">·</span>
                  <span className="font-mono-num font-bold text-amber-300">{hud.holdCombo}연타</span>
                </>
              )}
            </div>
          </div>

          <div className="pointer-events-auto flex flex-col gap-1.5 sm:flex-row">
            {(hud.mode === 'PLAYING' || hud.mode === 'PAUSED') && (
              <button
                type="button"
                onClick={onTogglePause}
                aria-label={hud.mode === 'PAUSED' ? '계속하기' : '일시정지'}
                title="일시정지 (P / ESC)"
                className="game-btn flex h-10 w-10 items-center justify-center rounded-xl bg-[#0b1322]/82 border border-white/15 text-slate-200 hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-amber-400 cursor-pointer"
              >
                {hud.mode === 'PAUSED' ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
              </button>
            )}
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={hud.muted ? '소리 켜기' : '소리 끄기'}
              title="음소거 (M)"
              className="game-btn flex h-10 w-10 items-center justify-center rounded-xl bg-[#0b1322]/82 border border-white/15 text-amber-300 hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-amber-400 cursor-pointer"
            >
              {hud.muted ? <VolumeX className="h-4 w-4 text-slate-400" /> : <Volume2 className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </div>

      {/* Active skill buffs (clean unboxed text line) */}
      {activeBuffs.length > 0 && (
        <div className="flex justify-center">
          <div className="rounded-lg bg-[#0b1322]/88 px-3 py-1 text-xs font-semibold text-emerald-200 font-mono-num">
            {activeBuffs.join('  ·  ')}
          </div>
        </div>
      )}

      {/* Telegraphed Hazard Alert */}
      {hud.telegraph && hud.mode === 'PLAYING' && (
        <div className="flex justify-center">
          <div className="w-full max-w-sm overflow-hidden rounded-xl bg-amber-950/95 border border-amber-300/75 px-4 py-2 text-center shadow-lg">
            <div className="text-xs sm:text-sm font-bold text-amber-100 whitespace-nowrap truncate">
              {hud.telegraph.text}
            </div>
            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-amber-900/70">
              <div
                className="h-full bg-amber-300"
                style={{ width: `${Math.min(100, Math.round(hud.telegraph.progress * 100))}%` }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Event Notification Banner */}
      {!hud.telegraph && hud.banner && hud.mode === 'PLAYING' && (
        <div className="flex justify-center">
          <div
            className={`rounded-xl border px-4 py-1.5 text-xs sm:text-sm font-bold shadow-lg ${getBannerStyle(
              hud.banner.tone
            )}`}
          >
            {hud.banner.text}
          </div>
        </div>
      )}
    </div>
  );
}
