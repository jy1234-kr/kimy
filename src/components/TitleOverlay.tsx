import { DIFFICULTIES, formatGameTime } from '../game/events';
import { DifficultyId, PersistentRecords } from '../game/types';

interface TitleOverlayProps {
  difficulty: DifficultyId;
  records: PersistentRecords;
  onSelectDifficulty: (id: DifficultyId) => void;
  onStart: () => void;
}

const DIFF_ORDER: DifficultyId[] = ['easy', 'normal', 'hard'];

export function TitleOverlay({
  difficulty,
  records,
  onSelectDifficulty,
  onStart,
}: TitleOverlayProps) {
  const currentDiff = DIFFICULTIES[difficulty];

  return (
    <div className="fixed inset-0 z-20 flex items-center justify-center bg-[#070d18]/68 p-4">
      <div className="w-full max-w-lg rounded-2xl bg-[#0d182b]/95 border border-white/14 p-6 sm:p-8 text-center shadow-2xl">
        <div className="text-xs font-medium tracking-wide text-sky-300">
          폭설 고속버스 서바이벌
          <span aria-hidden="true" className="mx-2 text-slate-600">·</span>
          미술 선생님 김영호 실화 모티브
        </div>

        <h1 className="font-display mt-2.5 text-4xl sm:text-5xl tracking-normal text-white [text-wrap:balance]">
          영호쌤의 <span className="text-amber-400">대관령 9시간</span>
        </h1>

        <p className="mt-3 text-sm leading-relaxed text-slate-300 [text-wrap:balance]">
          폭설로 꽉 막힌 대관령 고속버스 안. 휴게소에 도착하는{' '}
          <strong className="font-mono-num text-sky-200">09:00</strong>까지 요의가 100%에 닿지 않도록
          정신력과 균형감각으로 버티세요.
        </p>

        {/* Difficulty segmented selector */}
        <div className="mt-5">
          <div className="inline-flex w-full rounded-xl bg-slate-950/75 p-1 border border-white/10">
            {DIFF_ORDER.map((id) => {
              const cfg = DIFFICULTIES[id];
              const active = difficulty === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onSelectDifficulty(id)}
                  className={`flex-1 rounded-lg px-2 py-2 text-xs sm:text-sm font-bold transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-sky-500 text-slate-950 shadow-sm'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {cfg.label}
                </button>
              );
            })}
          </div>
          <div className="mt-2 text-xs text-slate-400">{currentDiff.description}</div>
        </div>

        {/* Concise controls guide without nested card clutter */}
        <div className="mt-5 grid grid-cols-2 gap-x-4 gap-y-2.5 border-y border-white/10 py-4 text-left text-xs">
          <div className="flex items-center gap-2">
            <span className="keycap shrink-0">SPACE</span>
            <span className="text-slate-200">연타로 참기</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="keycap shrink-0">A / D</span>
            <span className="text-slate-200">커브·급정거 자세 대응</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="keycap shrink-0">Q / F</span>
            <span className="text-emerald-200">미술 명상 / 다리 꼬기</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="keycap shrink-0">E / W</span>
            <span className="text-sky-200">창문 환기 / 캔커피(주의)</span>
          </div>
        </div>

        {/* Previous best record line */}
        {(records.bestMinutes > 0 || records.totalClears > 0 || records.totalFails > 0) && (
          <div className="mt-3.5 text-xs text-slate-400">
            최고 기록 <strong className="font-mono-num text-amber-300">{formatGameTime(records.bestMinutes)}</strong>
            <span aria-hidden="true" className="mx-2 text-slate-600">·</span>
            성공 <strong className="font-mono-num text-emerald-300">{records.totalClears}</strong>
            <span aria-hidden="true" className="mx-1 text-slate-600">/</span>
            사고 <strong className="font-mono-num text-rose-300">{records.totalFails}</strong>
            <span aria-hidden="true" className="mx-2 text-slate-600">·</span>
            최대 콤보 <strong className="font-mono-num text-sky-300">{records.maxCombo}</strong>
          </div>
        )}

        <button
          type="button"
          onClick={onStart}
          className="game-btn mt-5 w-full rounded-xl bg-amber-400 py-3.5 text-base font-black text-slate-950 shadow-[0_4px_0_#b45309] hover:brightness-105 cursor-pointer"
        >
          출발하기 (Enter / Space)
        </button>
      </div>
    </div>
  );
}
