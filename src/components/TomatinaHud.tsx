import { ChevronDown, ChevronUp, Flame, Heart, Pause, Play, Volume2, VolumeX, Zap } from 'lucide-react';
import type { HudSnapshot } from '../game/types';

interface TomatinaHudProps {
  hud: HudSnapshot;
  isPaused: boolean;
  soundEnabled: boolean;
  dockCollapsed: boolean;
  onToggleDock: () => void;
  onTogglePause: () => void;
  onToggleSound: () => void;
  onTriggerMega: () => void;
  onTriggerDash: () => void;
}

export function TomatinaHud({
  hud,
  isPaused,
  soundEnabled,
  dockCollapsed,
  onToggleDock,
  onTogglePause,
  onToggleSound,
  onTriggerMega,
  onTriggerDash,
}: TomatinaHudProps) {
  const megaReady = hud.megaCharge >= 100;
  const dashReady = hud.dashReadyPct >= 100;
  const comboMult = Math.min(12, 1 + Math.floor(Math.max(0, hud.combo - 1) / 2));

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-3 sm:p-4">
      {/* Top Row: Unobstructed edge-pinned comic HUD */}
      <div className="flex items-start justify-between gap-2 sm:gap-3">
        {/* Top-Left: Score & Live Combo */}
        <div className="pointer-events-auto comic-strip rounded-lg px-3.5 py-2 text-[#FFF8EC] min-w-[140px]">
          <div className="flex items-baseline justify-between gap-3">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#FFB800]">Score</span>
            {hud.combo >= 2 && (
              <span className="font-mono-num text-xs font-bold text-[#FF6B6B]">
                ×{comboMult}
              </span>
            )}
          </div>
          <p className="font-mono-num text-xl sm:text-2xl font-bold leading-tight text-[#FFF8EC]">
            {hud.score.toLocaleString()}
          </p>
          {hud.combo >= 2 && (
            <div className="mt-1.5 h-1.5 w-full rounded-full bg-white/15 overflow-hidden">
              <div
                className="h-full bg-[#FFB800] transition-all duration-100"
                style={{ width: `${hud.comboTimerPct}%` }}
              />
            </div>
          )}
        </div>

        {/* Top-Center: Wave, Rivals, Hearts & Boss HP */}
        <div className="flex flex-col items-center gap-1.5">
          <div className="pointer-events-auto comic-strip rounded-lg px-4 py-2 flex items-center gap-3 sm:gap-4 text-[#FFF8EC]">
            <div className="flex items-baseline gap-1.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#FFB800]">Wave</span>
              <span className="font-mono-num text-lg font-bold">
                {hud.wave}
                <span className="text-xs font-semibold text-white/55">/{hud.totalWaves}</span>
              </span>
            </div>

            <span aria-hidden="true" className="text-white/25">·</span>

            <div className="hidden sm:flex items-baseline gap-1.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#9BD6FF]">Left</span>
              <span className="font-mono-num text-base font-bold">{hud.enemiesRemaining}</span>
            </div>

            <span aria-hidden="true" className="hidden sm:inline text-white/25">·</span>

            <div className="flex items-center gap-1" aria-label={`Health ${hud.hp} of ${hud.maxHp}`}>
              {Array.from({ length: hud.maxHp }).map((_, i) => (
                <Heart
                  key={i}
                  className={`w-4 h-4 ${
                    i < hud.hp ? 'fill-[#E52822] text-[#E52822]' : 'text-white/25'
                  }`}
                />
              ))}
            </div>
          </div>

          {hud.isBossWave && hud.bossHpPct > 0 && (
            <div className="comic-strip rounded-md px-3 py-1.5 w-56 sm:w-72">
              <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-[#FFB800] mb-1">
                <span>El Gigante</span>
                <span className="font-mono-num">{hud.bossHpPct}%</span>
              </div>
              <div className="h-2 w-full rounded-sm bg-white/15 overflow-hidden">
                <div
                  className="h-full bg-[#E52822] transition-all duration-100"
                  style={{ width: `${hud.bossHpPct}%` }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Top-Right: Plaza Mess %, Mute, Pause */}
        <div className="pointer-events-auto flex items-center gap-2">
          <div className="hidden md:flex comic-strip rounded-lg px-3 py-2 items-baseline gap-1.5 text-[#FFF8EC]">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#FF6B6B]">Mess</span>
            <span className="font-mono-num text-base font-bold">{hud.messPct}%</span>
          </div>

          <button
            type="button"
            onClick={onToggleSound}
            className="comic-strip rounded-lg w-10 h-10 inline-flex items-center justify-center text-[#FFF8EC] hover:text-[#FFB800] transition-colors cursor-pointer"
            aria-label={soundEnabled ? 'Mute sound' : 'Unmute sound'}
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={onTogglePause}
            className="comic-strip rounded-lg w-10 h-10 inline-flex items-center justify-center text-[#FFF8EC] hover:text-[#FFB800] transition-colors cursor-pointer"
            aria-label={isPaused ? 'Resume game' : 'Pause game'}
          >
            {isPaused ? <Play className="w-4 h-4 fill-current" /> : <Pause className="w-4 h-4 fill-current" />}
          </button>
        </div>
      </div>

      {/* Bottom-Center: Consolidated Collapsible Action Dock */}
      <div className="flex flex-col items-center">
        <button
          type="button"
          onClick={onToggleDock}
          className="pointer-events-auto comic-strip rounded-t-md px-3 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#FFF8EC]/85 hover:text-[#FFB800] inline-flex items-center gap-1 cursor-pointer mb-[-2px] z-10"
          title="Toggle action bar (H)"
        >
          {dockCollapsed ? (
            <>
              <ChevronUp className="w-3 h-3" />
              <span>Controls</span>
            </>
          ) : (
            <>
              <ChevronDown className="w-3 h-3" />
              <span>Hide</span>
            </>
          )}
        </button>

        {!dockCollapsed && (
          <div className="pointer-events-auto comic-strip rounded-lg px-3 sm:px-4 py-2 flex flex-wrap items-center justify-center gap-3 sm:gap-4 text-[#FFF8EC] max-w-[min(940px,94vw)]">
            {/* Mega Bomb Meter */}
            <button
              type="button"
              onClick={onTriggerMega}
              disabled={!megaReady}
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-md border-2 border-[#1A1412] text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                megaReady
                  ? 'bg-[#FFB800] text-[#1A1412] hover:bg-[#FFC933]'
                  : 'bg-white/10 text-white/75 cursor-not-allowed'
              }`}
            >
              <Flame className="w-3.5 h-3.5" />
              <span>Mega Bomb</span>
              <span className="font-mono-num">{hud.megaCharge}%</span>
            </button>

            {/* Dash Meter */}
            <button
              type="button"
              onClick={onTriggerDash}
              disabled={!dashReady}
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-md border-2 border-[#1A1412] text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                dashReady
                  ? 'bg-[#E52822] text-[#FFF8EC] hover:bg-[#F43B35]'
                  : 'bg-white/10 text-white/75 cursor-not-allowed'
              }`}
            >
              <Zap className="w-3.5 h-3.5" />
              <span>Dash</span>
              <span className="font-mono-num">{dashReady ? 'Ready' : `${hud.dashReadyPct}%`}</span>
            </button>

            {/* Active Buff Timers */}
            {hud.tripleTimer > 0 && (
              <span className="font-mono-num text-xs font-bold text-[#60A5FA] whitespace-nowrap">
                Triple {hud.tripleTimer.toFixed(1)}s
              </span>
            )}
            {hud.chiliTimer > 0 && (
              <span className="font-mono-num text-xs font-bold text-[#FB923C] whitespace-nowrap">
                Chili {hud.chiliTimer.toFixed(1)}s
              </span>
            )}

            {/* Compact Keyboard Reference */}
            <div className="hidden md:flex items-center gap-2.5 text-[11px] font-semibold text-white/75 whitespace-nowrap">
              <span>WASD Move</span>
              <span aria-hidden="true">·</span>
              <span>Click Throw</span>
              <span aria-hidden="true">·</span>
              <span>Space Dash</span>
              <span aria-hidden="true">·</span>
              <span>Right-Click / E Mega</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
