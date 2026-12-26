import { DIFFICULTIES, formatGameTime } from '../game/events';
import { HudSnapshot } from '../game/types';

interface ResultOverlayProps {
  hud: HudSnapshot;
  onRetry: () => void;
  onTitle: () => void;
}

export function ResultOverlay({ hud, onRetry, onTitle }: ResultOverlayProps) {
  const isClear = hud.mode === 'CLEAR';
  const diffLabel = DIFFICULTIES[hud.difficulty].label;

  return (
    <div className="fixed inset-0 z-20 flex items-center justify-center bg-[#070d18]/74 p-4">
      <div className="w-full max-w-md rounded-2xl bg-[#0d182b]/96 border border-white/15 p-6 sm:p-7 text-center shadow-2xl">
        <div
          className={`text-xs font-bold tracking-wide ${
            isClear ? 'text-emerald-300' : 'text-rose-300'
          }`}
        >
          {isClear ? '생존 성공' : '생존 실패'}
          <span aria-hidden="true" className="mx-2 text-slate-600">·</span>
          {diffLabel}
        </div>

        <h2 className="font-display mt-2 text-3xl sm:text-4xl text-white">
          {isClear ? '대관령 휴게소 도착!' : '결국 참지 못했다...'}
        </h2>

        {hud.lastRankTitle && (
          <div
            className={`mt-1.5 text-xs sm:text-sm font-extrabold tracking-wide ${
              isClear ? 'text-amber-300' : 'text-sky-300'
            }`}
          >
            획득 칭호: {hud.lastRankTitle}
          </div>
        )}

        <p className="mt-2.5 text-sm leading-relaxed text-slate-300 [text-wrap:balance]">
          {isClear
            ? '김영호 선생님은 9시간의 폭설 사투 끝에 휴게소 문턱을 밟으며 전설로 남았습니다.'
            : hud.lastFailCause
              ? `${hud.lastFailCause} 그 순간 버스 안이 조용해졌고, 영호쌤은 창밖의 눈보라만 바라보았습니다.`
              : '버스 안이 잠시 조용해졌고, 영호쌤은 말없이 창밖의 눈보라만 바라보았습니다.'}
        </p>

        <div className="mt-5 grid grid-cols-2 gap-y-3 gap-x-4 border-y border-white/10 py-4 text-center">
          <div>
            <div className="text-xs text-slate-400">버틴 시간</div>
            <div className="font-mono-num mt-0.5 text-xl font-extrabold text-sky-300">
              {formatGameTime(hud.gameMinutes)}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-400">최고 기록</div>
            <div className="font-mono-num mt-0.5 text-xl font-extrabold text-amber-300">
              {formatGameTime(hud.records.bestMinutes)}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-400">완벽 자세 방어</div>
            <div className="font-mono-num mt-0.5 text-lg font-bold text-emerald-300">
              {hud.perfectDodges}회
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-400">최대 연타 콤보</div>
            <div className="font-mono-num mt-0.5 text-lg font-bold text-white">
              {hud.maxHoldCombo}
            </div>
          </div>
        </div>

        <div className="mt-3 text-xs text-slate-400">
          누적 성공 <strong className="font-mono-num text-emerald-300">{hud.records.totalClears}회</strong>
          <span aria-hidden="true" className="mx-2 text-slate-600">·</span>
          누적 사고 <strong className="font-mono-num text-rose-300">{hud.records.totalFails}회</strong>
          <span aria-hidden="true" className="mx-2 text-slate-600">·</span>
          완벽 방어 합계 <strong className="font-mono-num text-sky-300">{hud.records.totalPerfectDodges}회</strong>
        </div>

        <div className="mt-5 flex flex-col gap-2">
          <button
            type="button"
            onClick={onRetry}
            className="game-btn w-full rounded-xl bg-amber-400 py-3.5 text-sm sm:text-base font-black text-slate-950 shadow-[0_4px_0_#b45309] hover:brightness-105 cursor-pointer"
          >
            다시 도전하기 (R / Enter)
          </button>
          <button
            type="button"
            onClick={onTitle}
            className="game-btn w-full rounded-xl bg-slate-800/80 py-2.5 text-sm font-bold text-slate-200 hover:bg-slate-700/80 cursor-pointer"
          >
            난이도 선택으로 돌아가기
          </button>
        </div>
      </div>
    </div>
  );
}
