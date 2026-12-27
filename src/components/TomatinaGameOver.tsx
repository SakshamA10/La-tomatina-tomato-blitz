import { RotateCcw, Trophy } from 'lucide-react';
import type { GameOverSummary } from '../game/types';

interface TomatinaGameOverProps {
  summary: GameOverSummary;
  onPlayAgain: () => void;
}

export function TomatinaGameOver({ summary, onPlayAgain }: TomatinaGameOverProps) {
  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#1A1412]/55"
      role="dialog"
      aria-modal="true"
      aria-label="Game over summary"
    >
      <div className="comic-card animate-modal-in w-full max-w-md rounded-xl p-7 text-center text-[#1A1412]">
        <div className="flex items-center justify-center gap-2 mb-1">
          {summary.isNewRecord && (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wider bg-[#FFB800] border-2 border-[#1A1412] rounded-md">
              <Trophy className="w-3.5 h-3.5" />
              New Record
            </span>
          )}
        </div>

        <h2 className={`font-display text-3xl sm:text-4xl font-extrabold leading-tight ${summary.victory ? 'text-[#B45309]' : 'text-[#E52822]'}`}>
          {summary.victory ? '¡Campeón! Victory!' : 'Totally Splatted!'}
        </h2>
        <p className="text-sm font-semibold text-[#5B4C43] mt-1">
          {summary.victory
            ? 'You conquered all 50 waves of Buñol!'
            : 'The plaza is drenched in glorious tomato sauce.'}
        </p>

        <div className="mt-5 grid grid-cols-2 gap-3 text-left">
          <div className="p-3 rounded-lg bg-[#FFF1D6] border-2 border-[#1A1412]">
            <p className="text-[11px] font-bold uppercase text-[#7A5E4B]">Final Score</p>
            <p className="font-mono-num text-2xl font-bold text-[#1A1412]">
              {summary.score.toLocaleString()}
            </p>
          </div>
          <div className="p-3 rounded-lg bg-[#FFF1D6] border-2 border-[#1A1412]">
            <p className="text-[11px] font-bold uppercase text-[#7A5E4B]">Best Score</p>
            <p className="font-mono-num text-2xl font-bold text-[#E52822]">
              {summary.bestScore.toLocaleString()}
            </p>
          </div>
        </div>

        <div className="mt-3 grid grid-cols-4 gap-2 py-3 border-y-2 border-[#1A1412]/15 text-center">
          <div>
            <p className="text-[10px] font-bold uppercase text-[#7A5E4B]">Wave</p>
            <p className="font-mono-num text-base font-bold">{summary.wave}/50</p>
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase text-[#7A5E4B]">Combo</p>
            <p className="font-mono-num text-base font-bold">×{summary.bestCombo}</p>
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase text-[#7A5E4B]">Splats</p>
            <p className="font-mono-num text-base font-bold">{summary.splats}</p>
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase text-[#7A5E4B]">Mess</p>
            <p className="font-mono-num text-base font-bold">{summary.messPct}%</p>
          </div>
        </div>

        <button
          type="button"
          onClick={onPlayAgain}
          className="mt-6 w-full comic-btn-primary inline-flex items-center justify-center gap-2 py-3.5 rounded-lg text-sm font-extrabold uppercase tracking-wide cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Play Again</span>
        </button>
      </div>
    </div>
  );
}
