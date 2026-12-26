import { useCallback, useEffect, useRef, useState } from 'react';
import { ControlBar } from './components/ControlBar';
import { HudOverlay } from './components/HudOverlay';
import { PauseOverlay } from './components/PauseOverlay';
import { ResultOverlay } from './components/ResultOverlay';
import { TitleOverlay } from './components/TitleOverlay';
import { DaegwallyeongEngine } from './game/engine';
import { TARGET_GAME_MINUTES } from './game/events';
import { DifficultyId, HudSnapshot } from './game/types';

const INITIAL_HUD: HudSnapshot = {
  mode: 'TITLE_MENU',
  difficulty: 'normal',
  gameMinutes: 0,
  targetMinutes: TARGET_GAME_MINUTES,
  urge: 8,
  minUrge: 0,
  mental: 100,
  posture: 0,
  holdCombo: 0,
  maxHoldCombo: 0,
  perfectDodges: 0,
  skills: {
    q: { cd: 0, maxCd: 16, active: 0 },
    e: { cd: 0, maxCd: 12, active: 0 },
    w: { cd: 0, maxCd: 15, active: 0 },
    f: { cd: 0, maxCd: 14, active: 0 },
  },
  banner: null,
  telegraph: null,
  muted: false,
  records: {
    bestMinutes: 0,
    totalClears: 0,
    totalFails: 0,
    totalRuns: 0,
    maxCombo: 0,
    totalPerfectDodges: 0,
    clearedHard: false,
  },
  lastFailCause: '',
  lastRankTitle: '',
  phaseLabel: '새벽 출발',
  failAnimProgress: 0,
};

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<DaegwallyeongEngine | null>(null);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [pressedKeys, setPressedKeys] = useState<Record<string, boolean>>({});
  const [webglError, setWebglError] = useState(false);

  const flashKey = useCallback((key: 'hold' | 'left' | 'right') => {
    setPressedKeys((prev) => ({ ...prev, [key]: true }));
    window.setTimeout(() => {
      setPressedKeys((prev) => ({ ...prev, [key]: false }));
    }, 95);
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let engine: DaegwallyeongEngine;
    try {
      engine = new DaegwallyeongEngine(
        container,
        (snapshot) => {
          setHud(snapshot);
        },
        (lost) => setWebglError(lost)
      );
      engineRef.current = engine;
      engine.startLoop();
    } catch {
      setWebglError(true);
      return;
    }

    const handleResize = () => engine.resize();
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        e.preventDefault();
      }
      if (e.repeat && (e.code === 'Space' || e.code === 'ArrowUp')) {
        return; // Require real tapping for authentic holding-it rhythm!
      }

      const engine = engineRef.current;
      if (!engine) return;

      if (e.code === 'KeyM') {
        engine.toggleMute();
        return;
      }

      if (e.code === 'KeyP' || e.code === 'Escape') {
        engine.togglePause();
        return;
      }

      if (hud.mode === 'TITLE_MENU') {
        if (e.code === 'Enter' || e.code === 'Space') {
          engine.startGame();
        }
        return;
      }

      if (hud.mode === 'FAIL_ANIM') {
        if (e.code === 'Space' || e.code === 'Enter') {
          engine.skipFailAnim();
        }
        return;
      }

      if (hud.mode === 'CLEAR' || hud.mode === 'GAME_OVER') {
        if (e.code === 'KeyR' || e.code === 'Enter') {
          engine.startGame();
        }
        return;
      }

      if (hud.mode !== 'PLAYING') return;

      if (e.code === 'Space' || e.code === 'ArrowUp') {
        engine.actionHold();
        flashKey('hold');
      } else if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        engine.actionShift(-1);
        flashKey('left');
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        engine.actionShift(1);
        flashKey('right');
      } else if (e.code === 'KeyQ') {
        engine.actionMeditate();
      } else if (e.code === 'KeyE') {
        engine.actionWindow();
      } else if (e.code === 'KeyW') {
        engine.actionCoffee();
      } else if (e.code === 'KeyF') {
        engine.actionLegCross();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [hud.mode, flashKey]);

  const handleSelectDifficulty = useCallback((id: DifficultyId) => {
    engineRef.current?.setDifficulty(id);
  }, []);

  const handleStart = useCallback(() => {
    engineRef.current?.startGame();
  }, []);

  const handleReturnTitle = useCallback(() => {
    engineRef.current?.returnToTitle();
  }, []);

  const handleToggleMute = useCallback(() => {
    engineRef.current?.toggleMute();
  }, []);

  const handleTogglePause = useCallback(() => {
    engineRef.current?.togglePause();
  }, []);

  const handleHold = useCallback(() => {
    engineRef.current?.actionHold();
    flashKey('hold');
  }, [flashKey]);

  const handleShift = useCallback(
    (dir: -1 | 1) => {
      engineRef.current?.actionShift(dir);
      flashKey(dir === -1 ? 'left' : 'right');
    },
    [flashKey]
  );

  const handleMeditate = useCallback(() => engineRef.current?.actionMeditate(), []);
  const handleWindow = useCallback(() => engineRef.current?.actionWindow(), []);
  const handleCoffee = useCallback(() => engineRef.current?.actionCoffee(), []);
  const handleLegCross = useCallback(() => engineRef.current?.actionLegCross(), []);
  const handleSkipFailAnim = useCallback(() => engineRef.current?.skipFailAnim(), []);

  const dangerAlpha =
    hud.mode === 'PLAYING' && hud.urge >= 78
      ? Math.min(0.45, ((hud.urge - 78) / 22) * 0.45)
      : 0;

  return (
    <main className="relative h-dvh w-screen overflow-hidden bg-[#0b1322]">
      {/* Dedicated empty mount container for Three.js WebGL canvas */}
      <div ref={mountRef} className="absolute inset-0 h-full w-full" />

      {/* Subtle screen-edge crimson danger vignette */}
      {dangerAlpha > 0 && (
        <div
          className="pointer-events-none absolute inset-0 z-[5] transition-opacity duration-100"
          style={{
            boxShadow: `inset 0 0 110px rgba(225, 29, 72, ${dangerAlpha.toFixed(2)})`,
          }}
        />
      )}

      {webglError && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#0b1322] p-6 text-center">
          <div className="max-w-sm rounded-2xl border border-white/15 bg-[#0d182b] p-6">
            <h2 className="font-display text-2xl text-white">3D 화면을 불러올 수 없습니다</h2>
            <p className="mt-2 text-sm text-slate-300">
              브라우저의 WebGL 가속이 꺼져 있거나 컨텍스트가 중단되었습니다. 페이지를 새로고침해 주세요.
            </p>
          </div>
        </div>
      )}

      <HudOverlay
        hud={hud}
        onToggleMute={handleToggleMute}
        onTogglePause={handleTogglePause}
      />

      {hud.mode === 'PLAYING' && (
        <ControlBar
          hud={hud}
          pressedKeys={pressedKeys}
          onHold={handleHold}
          onShift={handleShift}
          onMeditate={handleMeditate}
          onWindow={handleWindow}
          onCoffee={handleCoffee}
          onLegCross={handleLegCross}
        />
      )}

      {hud.mode === 'FAIL_ANIM' && (
        <div
          onClick={handleSkipFailAnim}
          className="fixed inset-0 z-10 flex items-end justify-center pb-6 cursor-pointer"
        >
          <button
            type="button"
            onClick={handleSkipFailAnim}
            className="game-btn rounded-xl border border-white/20 bg-[#0b1322]/88 px-4 py-2 text-xs font-bold text-slate-200 hover:bg-slate-800 cursor-pointer"
          >
            결과 보기 (클릭 / Space / Enter)
          </button>
        </div>
      )}

      {hud.mode === 'TITLE_MENU' && (
        <TitleOverlay
          difficulty={hud.difficulty}
          records={hud.records}
          onSelectDifficulty={handleSelectDifficulty}
          onStart={handleStart}
        />
      )}

      {hud.mode === 'PAUSED' && (
        <PauseOverlay
          onResume={handleTogglePause}
          onRestart={handleStart}
          onTitle={handleReturnTitle}
        />
      )}

      {(hud.mode === 'CLEAR' || hud.mode === 'GAME_OVER') && (
        <ResultOverlay
          hud={hud}
          onRetry={handleStart}
          onTitle={handleReturnTitle}
        />
      )}
    </main>
  );
}
