interface PauseOverlayProps {
  onResume: () => void;
  onRestart: () => void;
  onTitle: () => void;
}

export function PauseOverlay({ onResume, onRestart, onTitle }: PauseOverlayProps) {
  return (
    <div className="fixed inset-0 z-20 flex items-center justify-center bg-[#070d18]/70 p-4">
      <div className="w-full max-w-xs rounded-2xl bg-[#0d182b]/96 border border-white/15 p-6 text-center shadow-2xl">
        <div className="text-xs font-semibold text-sky-300">잠시 정차 중</div>
        <h2 className="font-display mt-1.5 text-3xl text-white">일시정지</h2>
        <p className="mt-2 text-xs text-slate-400">잠깐 숨 고르고 다시 출발하세요.</p>

        <div className="mt-5 flex flex-col gap-2">
          <button
            type="button"
            onClick={onResume}
            className="game-btn w-full rounded-xl bg-amber-400 py-3 text-sm font-black text-slate-950 shadow-[0_3px_0_#b45309] hover:brightness-105 cursor-pointer"
          >
            계속 버티기 (ESC / P)
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="game-btn w-full rounded-xl bg-slate-800 py-2.5 text-sm font-bold text-slate-200 hover:bg-slate-700 cursor-pointer"
          >
            처음부터 다시하기
          </button>
          <button
            type="button"
            onClick={onTitle}
            className="game-btn w-full rounded-xl bg-transparent py-2 text-xs font-semibold text-slate-400 hover:text-white cursor-pointer"
          >
            타이틀 화면으로
          </button>
        </div>
      </div>
    </div>
  );
}
