import { HudSnapshot } from '../game/types';

interface ControlBarProps {
  hud: HudSnapshot;
  pressedKeys: Record<string, boolean>;
  onHold: () => void;
  onShift: (dir: -1 | 1) => void;
  onMeditate: () => void;
  onWindow: () => void;
  onCoffee: () => void;
  onLegCross: () => void;
}

export function ControlBar({
  hud,
  pressedKeys,
  onHold,
  onShift,
  onMeditate,
  onWindow,
  onCoffee,
  onLegCross,
}: ControlBarProps) {
  const disabled = hud.mode !== 'PLAYING';
  const qReady = hud.skills.q.cd <= 0 && !disabled;
  const eReady = hud.skills.e.cd <= 0 && !disabled;
  const wReady = hud.skills.w.cd <= 0 && !disabled;
  const fReady = hud.skills.f.cd <= 0 && !disabled;

  const qPct = (hud.skills.q.cd / hud.skills.q.maxCd) * 100;
  const ePct = (hud.skills.e.cd / hud.skills.e.maxCd) * 100;
  const wPct = (hud.skills.w.cd / hud.skills.w.maxCd) * 100;
  const fPct = (hud.skills.f.cd / hud.skills.f.maxCd) * 100;

  return (
    <div className="fixed inset-x-0 bottom-0 z-10 flex flex-col items-center gap-2 px-3 pb-3 sm:px-5 sm:pb-4">
      {/* Primary actions row */}
      <div className="flex w-full max-w-2xl items-stretch justify-center gap-2">
        <button
          type="button"
          data-pressed={pressedKeys.left ? 'true' : undefined}
          disabled={disabled || hud.posture === -1}
          onPointerDown={(e) => {
            e.preventDefault();
            onShift(-1);
          }}
          className="game-btn flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl bg-slate-900/90 border border-sky-400/35 px-3 sm:px-4 text-xs sm:text-sm font-bold text-sky-100 hover:bg-slate-800 disabled:opacity-45 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span className="keycap hidden sm:inline-flex">A / ←</span>
          <span>좌로 기울기</span>
        </button>

        <button
          type="button"
          data-pressed={pressedKeys.hold ? 'true' : undefined}
          disabled={disabled}
          onPointerDown={(e) => {
            e.preventDefault();
            onHold();
          }}
          className="game-btn flex min-h-[48px] flex-1 max-w-[260px] items-center justify-center gap-2 rounded-xl bg-amber-400 border border-amber-200 px-4 text-sm sm:text-base font-black text-slate-950 shadow-[0_4px_0_#b45309] hover:brightness-105 disabled:opacity-50 whitespace-nowrap cursor-pointer"
        >
          <span className="hidden sm:inline-flex items-center justify-center rounded bg-slate-950/85 px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-200">
            SPACE
          </span>
          <span>참기! 연타</span>
        </button>

        <button
          type="button"
          data-pressed={pressedKeys.right ? 'true' : undefined}
          disabled={disabled || hud.posture === 1}
          onPointerDown={(e) => {
            e.preventDefault();
            onShift(1);
          }}
          className="game-btn flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl bg-slate-900/90 border border-sky-400/35 px-3 sm:px-4 text-xs sm:text-sm font-bold text-sky-100 hover:bg-slate-800 disabled:opacity-45 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span>우로 기울기</span>
          <span className="keycap hidden sm:inline-flex">D / →</span>
        </button>
      </div>

      {/* Skills row with smooth cooldown overlay fills */}
      <div className="grid w-full max-w-2xl grid-cols-2 sm:grid-cols-4 gap-2">
        <button
          type="button"
          disabled={!qReady}
          onClick={onMeditate}
          className="game-btn relative flex min-h-[40px] items-center justify-between gap-1.5 overflow-hidden rounded-lg bg-emerald-950/90 border border-emerald-400/45 px-2.5 text-xs font-bold text-emerald-100 disabled:opacity-65 whitespace-nowrap cursor-pointer"
        >
          {hud.skills.q.cd > 0 && (
            <span
              className="pointer-events-none absolute inset-y-0 left-0 bg-slate-950/65"
              style={{ width: `${qPct}%` }}
            />
          )}
          <span className="relative flex items-center gap-1.5">
            <span className="keycap">Q</span>
            <span>미술 명상</span>
          </span>
          <span className="relative font-mono-num text-[11px] font-extrabold text-emerald-300">
            {hud.skills.q.cd <= 0 ? '가능' : `${Math.ceil(hud.skills.q.cd)}s`}
          </span>
        </button>

        <button
          type="button"
          disabled={!eReady}
          onClick={onWindow}
          className="game-btn relative flex min-h-[40px] items-center justify-between gap-1.5 overflow-hidden rounded-lg bg-sky-950/90 border border-sky-400/45 px-2.5 text-xs font-bold text-sky-100 disabled:opacity-65 whitespace-nowrap cursor-pointer"
        >
          {hud.skills.e.cd > 0 && (
            <span
              className="pointer-events-none absolute inset-y-0 left-0 bg-slate-950/65"
              style={{ width: `${ePct}%` }}
            />
          )}
          <span className="relative flex items-center gap-1.5">
            <span className="keycap">E</span>
            <span>창문 열기</span>
          </span>
          <span className="relative font-mono-num text-[11px] font-extrabold text-sky-300">
            {hud.skills.e.cd <= 0 ? '가능' : `${Math.ceil(hud.skills.e.cd)}s`}
          </span>
        </button>

        <button
          type="button"
          disabled={!wReady}
          onClick={onCoffee}
          className="game-btn relative flex min-h-[40px] items-center justify-between gap-1.5 overflow-hidden rounded-lg bg-amber-950/92 border border-amber-400/45 px-2.5 text-xs font-bold text-amber-100 disabled:opacity-65 whitespace-nowrap cursor-pointer"
        >
          {hud.skills.w.cd > 0 && (
            <span
              className="pointer-events-none absolute inset-y-0 left-0 bg-slate-950/65"
              style={{ width: `${wPct}%` }}
            />
          )}
          <span className="relative flex items-center gap-1.5">
            <span className="keycap">W</span>
            <span>캔커피</span>
          </span>
          <span className="relative font-mono-num text-[11px] font-extrabold text-amber-300">
            {hud.skills.w.cd <= 0 ? '가능' : `${Math.ceil(hud.skills.w.cd)}s`}
          </span>
        </button>

        <button
          type="button"
          disabled={!fReady}
          onClick={onLegCross}
          className="game-btn relative flex min-h-[40px] items-center justify-between gap-1.5 overflow-hidden rounded-lg bg-violet-950/92 border border-violet-400/45 px-2.5 text-xs font-bold text-violet-100 disabled:opacity-65 whitespace-nowrap cursor-pointer"
        >
          {hud.skills.f.cd > 0 && (
            <span
              className="pointer-events-none absolute inset-y-0 left-0 bg-slate-950/65"
              style={{ width: `${fPct}%` }}
            />
          )}
          <span className="relative flex items-center gap-1.5">
            <span className="keycap">F</span>
            <span>다리 꼬기</span>
          </span>
          <span className="relative font-mono-num text-[11px] font-extrabold text-violet-300">
            {hud.skills.f.cd <= 0 ? '가능' : `${Math.ceil(hud.skills.f.cd)}s`}
          </span>
        </button>
      </div>
    </div>
  );
}
