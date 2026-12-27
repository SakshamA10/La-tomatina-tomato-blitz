import { Play, Trophy } from 'lucide-react';
import type { SavedRecords } from '../game/types';
import { HowToPlayReel } from './HowToPlayReel';

interface TomatinaTitleProps {
  records: SavedRecords;
  onPlay: () => void;
}

export function TomatinaTitle({ records, onPlay }: TomatinaTitleProps) {
  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col items-center p-4 sm:p-6 text-center overflow-y-auto touch-pan-y">
      <div className="pointer-events-auto my-auto flex flex-col items-center max-w-xl w-full animate-modal-in">
        <p className="text-[11px] font-extrabold uppercase tracking-[0.22em] text-[#FFF8EC] bg-[#1A1412] px-3.5 py-1 rounded-md border-2 border-[#FFB800] mb-2">
          Buñol, Spain · 50-Wave 3D Festival Arena
        </p>

        <h1
          className="font-display font-extrabold text-[#FFF8EC] leading-[0.95] tracking-tight"
          style={{
            fontSize: 'clamp(2.8rem, 7vw, 4.8rem)',
            textShadow: '0 6px 0 #1A1412, 0 12px 26px rgba(26, 20, 18, 0.35)',
            WebkitTextStroke: '3px #1A1412',
          }}
        >
          Tomato Blitz
        </h1>

        <p
          className="mt-1.5 font-display text-base sm:text-lg font-bold text-[#FFB800]"
          style={{
            textShadow: '0 3px 0 #1A1412',
            WebkitTextStroke: '1px #1A1412',
          }}
        >
          La Tomatina Battle Arena
        </p>

        <div className="mt-5 flex flex-col sm:flex-row items-center gap-3">
          <button
            type="button"
            onClick={onPlay}
            className="comic-btn-primary inline-flex items-center justify-center gap-2.5 px-10 py-3.5 rounded-lg text-base font-extrabold uppercase tracking-wide cursor-pointer whitespace-nowrap"
          >
            <Play className="w-5 h-5 fill-current" />
            <span>Play Now</span>
          </button>
        </div>

        <div className="mt-5 w-full flex justify-center">
          <HowToPlayReel />
        </div>

        {records.bestScore > 0 && (
          <div className="mt-3.5 inline-flex items-center gap-2 text-xs font-bold text-[#1A1412] bg-[#FFB800] border-2 border-[#1A1412] px-3.5 py-1 rounded-md shadow-[0_3px_0_#1A1412]">
            <Trophy className="w-3.5 h-3.5" />
            <span>
              Best <span className="font-mono-num">{records.bestScore.toLocaleString()}</span> · Wave{' '}
              <span className="font-mono-num">{records.bestWave}/50</span> · Combo{' '}
              <span className="font-mono-num">×{records.bestCombo}</span>
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
