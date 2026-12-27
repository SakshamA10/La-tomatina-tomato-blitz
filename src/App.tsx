import { Component, type ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { TomatinaGameOver } from './components/TomatinaGameOver';
import { TomatinaHud } from './components/TomatinaHud';
import { TomatinaTitle } from './components/TomatinaTitle';
import { TomatinaArenaEngine } from './game/arenaEngine';
import { TomatinaAudio } from './game/audio';
import { loadRecords, saveRecords, updateRecordsWithRun } from './game/storage';
import type {
  FloatingCallout,
  GameOverSummary,
  HudSnapshot,
  SavedRecords,
  WaveBanner,
} from './game/types';

class GameErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }

  componentDidCatch(error: Error): void {
    console.error('[TomatoBlitz] Recovered UI error:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="relative w-full h-full flex items-center justify-center bg-[#5BB5FF] p-4">
          <div className="comic-card rounded-xl px-8 py-6 text-center max-w-sm">
            <h1 className="font-display text-3xl font-extrabold text-[#1A1412]">
              Oops! Tomato Jam
            </h1>
            <p className="text-sm font-semibold text-[#5B4C43] mt-2">
              The arena ran into a graphics hiccup. Reload to jump right back in.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="comic-btn-primary mt-5 px-6 py-2.5 rounded-lg text-xs font-extrabold uppercase cursor-pointer"
            >
              Reload Game
            </button>
          </div>
        </main>
      );
    }
    return this.props.children;
  }
}

function TomatoBlitzApp() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<TomatinaArenaEngine | null>(null);
  const audioRef = useRef<TomatinaAudio | null>(null);
  const timersRef = useRef<Set<number>>(new Set());

  const [records, setRecords] = useState<SavedRecords>(() => loadRecords());
  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [callouts, setCallouts] = useState<FloatingCallout[]>([]);
  const [waveBanner, setWaveBanner] = useState<WaveBanner | null>(null);
  const [summary, setSummary] = useState<GameOverSummary | null>(null);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [contextLost, setContextLost] = useState(false);

  // Initialize isolated Three.js arena once
  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const initial = loadRecords();
    const audio = new TomatinaAudio(initial.soundEnabled);
    audioRef.current = audio;

    const scheduleTimer = (fn: () => void, ms: number) => {
      const id = window.setTimeout(() => {
        timersRef.current.delete(id);
        fn();
      }, ms);
      timersRef.current.add(id);
    };

    const engine = new TomatinaArenaEngine(mount, audio, {
      onHudUpdate: (snapshot) => {
        setHud(snapshot);
      },
      onCallout: (c) => {
        setCallouts((prev) => [...prev.slice(-6), c]);
        scheduleTimer(() => {
          setCallouts((prev) => prev.filter((item) => item.id !== c.id));
        }, 780);
      },
      onWaveBanner: (banner) => {
        setWaveBanner(banner);
        scheduleTimer(() => {
          setWaveBanner((prev) => (prev?.id === banner.id ? null : prev));
        }, 2200);
      },
      onGameOver: (score, wave, bestCombo, splats, messPct, victory) => {
        setRecords((prev) => {
          const { records: next, summary: nextSummary } = updateRecordsWithRun(
            prev,
            score,
            wave,
            bestCombo,
            splats,
            messPct,
            victory
          );
          setSummary(nextSummary);
          return next;
        });
      },
      onContextLost: (lost) => {
        setContextLost(lost);
      },
    });

    engineRef.current = engine;

    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
      timersRef.current.clear();
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  const handlePlay = useCallback(() => {
    setSummary(null);
    setCallouts([]);
    engineRef.current?.startNewGame();
  }, []);

  const handleTogglePause = useCallback(() => {
    engineRef.current?.togglePause();
  }, []);

  const handleToggleSound = useCallback(() => {
    setRecords((prev) => {
      const next = { ...prev, soundEnabled: !prev.soundEnabled };
      audioRef.current?.setEnabled(next.soundEnabled);
      if (next.soundEnabled) {
        audioRef.current?.unlock();
      }
      saveRecords(next);
      return next;
    });
  }, []);

  // Global H (hide/show dock) and M (mute) shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'KeyH') setDockCollapsed((v) => !v);
      else if (e.code === 'KeyM') handleToggleSound();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleToggleSound]);

  const phase = hud?.phase ?? 'TITLE_MENU';

  return (
    <main className="relative w-full h-full overflow-hidden bg-[#5BB5FF]">
      {/* Isolated WebGL mount container — never re-rendered by HUD updates */}
      <div
        ref={mountRef}
        className={`absolute inset-0 w-full h-full ${
          phase === 'PLAYING' ? 'cursor-crosshair' : 'cursor-default'
        }`}
        aria-label="La Tomatina: Tomato Blitz 3D game arena"
      />

      {/* Title Screen over live sunlit tomato-splatter plaza */}
      {phase === 'TITLE_MENU' && (
        <TomatinaTitle records={records} onPlay={handlePlay} />
      )}

      {/* Active Gameplay HUD */}
      {(phase === 'PLAYING' || phase === 'PAUSED') && hud && (
        <TomatinaHud
          hud={hud}
          isPaused={phase === 'PAUSED'}
          soundEnabled={records.soundEnabled}
          dockCollapsed={dockCollapsed}
          onToggleDock={() => setDockCollapsed((v) => !v)}
          onTogglePause={handleTogglePause}
          onToggleSound={handleToggleSound}
          onTriggerMega={() => engineRef.current?.triggerMegaFromHud()}
          onTriggerDash={() => engineRef.current?.triggerDashFromHud()}
        />
      )}

      {/* Get-Ready Starting Countdown Banner */}
      {phase === 'INTRO' && hud?.introLabel && (
        <div
          key={hud.introLabel}
          className="animate-modal-in pointer-events-none fixed top-14 left-1/2 -translate-x-1/2 z-20 text-center"
        >
          <p
            className="font-display text-4xl sm:text-6xl font-extrabold text-[#FFB800] whitespace-nowrap"
            style={{
              WebkitTextStroke: '3px #1A1412',
              textShadow: '0 6px 0 #1A1412',
            }}
          >
            {hud.introLabel}
          </p>
        </div>
      )}

      {/* Projected Comic Hit Callouts */}
      {phase === 'PLAYING' && (
        <div className="pointer-events-none fixed inset-0 z-20 overflow-hidden">
          {callouts.map((c) => (
            <span
              key={c.id}
              className="animate-pop-burst fixed font-display font-extrabold text-lg sm:text-xl whitespace-nowrap"
              style={{
                left: `${c.screenX}px`,
                top: `${c.screenY}px`,
                color: c.color,
                WebkitTextStroke: '2px #1A1412',
                textShadow: '0 3px 0 #1A1412',
              }}
            >
              {c.text}
            </span>
          ))}
        </div>
      )}

      {/* Wave Announcement Banner */}
      {waveBanner && phase === 'PLAYING' && (
        <div
          key={waveBanner.id}
          className="animate-banner-drop pointer-events-none fixed top-20 left-1/2 z-20 text-center"
        >
          <p
            className="font-display text-2xl sm:text-4xl font-extrabold text-[#FFB800] whitespace-nowrap"
            style={{
              WebkitTextStroke: '2px #1A1412',
              textShadow: '0 4px 0 #1A1412',
            }}
          >
            {waveBanner.title}
          </p>
          <p className="mt-0.5 text-xs sm:text-sm font-bold text-[#FFF8EC] bg-[#1A1412] inline-block px-3 py-0.5 rounded-md">
            {waveBanner.subtitle}
          </p>
        </div>
      )}

      {/* Pause Overlay */}
      {phase === 'PAUSED' && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#1A1412]/45">
          <div className="comic-card animate-modal-in rounded-xl px-8 py-6 text-center">
            <h2 className="font-display text-3xl font-extrabold text-[#1A1412]">Paused</h2>
            <p className="text-sm font-semibold text-[#5B4C43] mt-1">Catch your breath before the next volley.</p>
            <div className="mt-5 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={handlePlay}
                className="comic-btn-gold px-5 py-2.5 rounded-lg text-xs font-extrabold uppercase cursor-pointer"
              >
                Restart
              </button>
              <button
                type="button"
                onClick={handleTogglePause}
                className="comic-btn-primary px-6 py-2.5 rounded-lg text-xs font-extrabold uppercase cursor-pointer"
              >
                Resume
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Game Over Summary */}
      {phase === 'GAME_OVER' && summary && (
        <TomatinaGameOver summary={summary} onPlayAgain={handlePlay} />
      )}

      {/* WebGL Context Lost Recovery Notice */}
      {contextLost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1A1412]/70 p-4">
          <div className="comic-card animate-modal-in rounded-xl px-8 py-6 text-center max-w-sm">
            <h2 className="font-display text-2xl font-extrabold text-[#1A1412]">
              Graphics Paused
            </h2>
            <p className="text-sm font-semibold text-[#5B4C43] mt-1.5">
              Your browser reset the 3D view to save memory. Tap below to reload the arena.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="comic-btn-primary mt-5 px-6 py-2.5 rounded-lg text-xs font-extrabold uppercase cursor-pointer"
            >
              Reload Game
            </button>
          </div>
        </div>
      )}
    </main>
  );
}

export default function App() {
  return (
    <GameErrorBoundary>
      <TomatoBlitzApp />
    </GameErrorBoundary>
  );
}
