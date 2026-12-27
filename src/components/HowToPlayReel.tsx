import { useEffect, useState } from 'react';
import { Crown, Flame, Heart, Shield, Sparkles, Zap } from 'lucide-react';

interface ReelSlide {
  id: string;
  label: string;
  keyHint: string;
  title: string;
  caption: string;
}

const SLIDES: ReelSlide[] = [
  {
    id: 'move',
    label: 'Move',
    keyHint: 'WASD / Arrows',
    title: 'Sprint in 8 Directions',
    caption: 'Hold two keys together (W+A, S+D) to strafe diagonally while aiming with your cursor.',
  },
  {
    id: 'throw',
    label: 'Throw',
    keyHint: 'Left-Click',
    title: 'Hurl Tomatoes & Chain Combos',
    caption: 'Hold or tap to lob juicy arcing tomatoes. Rapid hits stack your combo multiplier up to ×12.',
  },
  {
    id: 'dash',
    label: 'Dash',
    keyHint: 'Space / Shift',
    title: 'Slip-Dash Through Danger',
    caption: 'Zip across the plaza in any direction (even diagonally) to dodge mortar rings safely.',
  },
  {
    id: 'shield',
    label: 'Shields',
    keyHint: '3–5 Hits',
    title: 'Crack & Shatter Brass Shields',
    caption: 'Every front hit weakens a shield until it shatters, turning the guard into a regular rival.',
  },
  {
    id: 'mega',
    label: 'Mega',
    keyHint: 'E / Right-Click',
    title: 'Golden Mega Tomato Bomb',
    caption: 'Slowly recharges on its own and jumps faster with every hit. Blast huge areas & break shields!',
  },
  {
    id: 'waves',
    label: '50 Waves',
    keyHint: 'Boss · Every 2 Waves',
    title: 'Power-Ups & El Gigante',
    caption: 'Grab Triple Sling, Chili Boost, Golden Tomato, & Towels (+1 Heart) to survive all 50 waves.',
  },
];

function SlideStage({ id }: { id: string }) {
  if (id === 'move') {
    return (
      <div className="relative h-24 w-44 rounded-lg bg-[#E6CBA8] border-2 border-[#1A1412] overflow-hidden shrink-0 flex items-center justify-center">
        <div
          className="absolute inset-0 opacity-30"
          style={{
            backgroundImage:
              'linear-gradient(to right, #9C7856 1px, transparent 1px), linear-gradient(to bottom, #9C7856 1px, transparent 1px)',
            backgroundSize: '18px 18px',
          }}
        />
        <div className="relative z-10 animate-reel-diagonal flex flex-col items-center">
          <div className="w-7 h-7 rounded-full bg-[#FFF8EC] border-2 border-[#1A1412] flex items-center justify-center shadow-[0_2px_0_#1A1412]">
            <div className="w-4 h-1.5 bg-[#E52822] rounded-sm" />
          </div>
          <div className="w-5 h-2 rounded-full bg-[#1A1412]/30 mt-0.5" />
        </div>
        <div className="absolute right-3 top-3 w-5 h-5 rounded-full border-2 border-[#E52822] flex items-center justify-center animate-reel-pulse">
          <div className="w-1.5 h-1.5 rounded-full bg-[#FFB800]" />
        </div>
        <div className="absolute left-2 bottom-2 flex items-center gap-0.5 text-[9px] font-extrabold text-[#FFF8EC]">
          <span className="px-1 py-0.5 rounded bg-[#E52822] border border-[#1A1412]">W</span>
          <span className="px-1 py-0.5 rounded bg-[#E52822] border border-[#1A1412]">A</span>
          <span className="px-1 py-0.5 rounded bg-[#1A1412]/80 border border-[#1A1412]">S</span>
          <span className="px-1 py-0.5 rounded bg-[#1A1412]/80 border border-[#1A1412]">D</span>
        </div>
      </div>
    );
  }

  if (id === 'throw') {
    return (
      <div className="relative h-24 w-44 rounded-lg bg-[#E6CBA8] border-2 border-[#1A1412] overflow-hidden shrink-0 flex items-center justify-between px-4">
        <div
          className="absolute inset-0 opacity-25"
          style={{
            backgroundImage: 'radial-gradient(#9C7856 1px, transparent 1px)',
            backgroundSize: '14px 14px',
          }}
        />
        <div className="relative z-10 w-6 h-6 rounded-full bg-[#FFF8EC] border-2 border-[#1A1412] shadow-[0_2px_0_#1A1412]" />
        <div className="absolute left-1/2 top-1/2 -ml-2 -mt-2 w-4 h-4 rounded-full bg-[#E52822] border-2 border-[#1A1412] animate-reel-arc" />
        <div className="relative z-10">
          <div className="w-7 h-7 rounded-full bg-[#2563EB] border-2 border-[#1A1412] shadow-[0_2px_0_#1A1412]" />
          <span className="absolute -top-4 -right-2 text-[10px] font-display font-extrabold text-[#FFB800] animate-reel-burst" style={{ WebkitTextStroke: '0.8px #1A1412' }}>
            ×3!
          </span>
        </div>
        <div className="absolute right-3 bottom-2 w-8 h-3 rounded-full bg-[#E52822]/75 animate-reel-burst" />
      </div>
    );
  }

  if (id === 'dash') {
    return (
      <div className="relative h-24 w-44 rounded-lg bg-[#E6CBA8] border-2 border-[#1A1412] overflow-hidden shrink-0 flex items-center justify-center">
        <div className="w-14 h-14 rounded-full border-4 border-dashed border-[#E52822] animate-reel-pulse opacity-85" />
        <div className="absolute w-7 h-7 rounded-full bg-[#FFB800] border-2 border-[#1A1412] flex items-center justify-center shadow-[0_2px_0_#1A1412] animate-reel-dash">
          <Zap className="w-3.5 h-3.5 text-[#1A1412] fill-current" />
        </div>
        <span className="absolute bottom-1.5 right-2 px-1.5 py-0.5 rounded bg-[#1A1412] text-[#FFB800] text-[9px] font-extrabold uppercase tracking-wide">
          Space
        </span>
      </div>
    );
  }

  if (id === 'shield') {
    return (
      <div className="relative h-24 w-44 rounded-lg bg-[#E6CBA8] border-2 border-[#1A1412] overflow-hidden shrink-0 flex items-center justify-between px-5">
        <div className="w-6 h-6 rounded-full bg-[#FFF8EC] border-2 border-[#1A1412] shadow-[0_2px_0_#1A1412]" />
        <div className="absolute left-1/2 top-1/2 -ml-2 -mt-2 w-3.5 h-3.5 rounded-full bg-[#E52822] border-2 border-[#1A1412] animate-reel-arc" />
        <div className="relative flex items-center">
          <div className="w-3.5 h-9 rounded-sm border-2 border-[#1A1412] mr-0.5 flex items-center justify-center animate-reel-shield">
            <Shield className="w-3 h-3 text-[#1A1412]" />
          </div>
          <div className="w-7 h-7 rounded-full bg-[#2F855A] border-2 border-[#1A1412] shadow-[0_2px_0_#1A1412]" />
        </div>
        <span className="absolute top-1.5 right-2 text-[9px] font-extrabold text-[#1A1412] bg-[#FFB800] px-1.5 py-0.5 rounded border border-[#1A1412]">
          3 → 2 → 1 → Break
        </span>
      </div>
    );
  }

  if (id === 'mega') {
    return (
      <div className="relative h-24 w-44 rounded-lg bg-[#2B1F19] border-2 border-[#1A1412] overflow-hidden shrink-0 flex flex-col items-center justify-center px-3 gap-2">
        <div className="relative flex items-center justify-center">
          <div className="w-10 h-10 rounded-full bg-[#FFB800] border-2 border-[#1A1412] flex items-center justify-center shadow-[0_3px_0_#1A1412] animate-reel-float">
            <Flame className="w-5 h-5 text-[#E52822] fill-current" />
          </div>
          <div className="absolute w-14 h-14 rounded-full border-2 border-[#FFB800] animate-reel-burst" />
        </div>
        <div className="w-full h-3 rounded bg-white/15 border border-[#1A1412] overflow-hidden">
          <div className="h-full bg-[#FFB800] animate-reel-charge" />
        </div>
        <span className="text-[9px] font-extrabold uppercase tracking-wider text-[#FFB800]">
          Auto + Hit Charge
        </span>
      </div>
    );
  }

  return (
    <div className="relative h-24 w-44 rounded-lg bg-[#E6CBA8] border-2 border-[#1A1412] overflow-hidden shrink-0 flex flex-col items-center justify-center gap-2 px-2">
      <div className="flex items-center gap-2">
        <div className="w-7 h-7 rounded-md bg-[#2563EB] border-2 border-[#1A1412] flex items-center justify-center text-[#FFF8EC] animate-reel-float">
          <Sparkles className="w-3.5 h-3.5" />
        </div>
        <div className="w-7 h-7 rounded-md bg-[#FF4500] border-2 border-[#1A1412] flex items-center justify-center text-[#FFF8EC] animate-reel-pulse">
          <Flame className="w-3.5 h-3.5" />
        </div>
        <div className="w-7 h-7 rounded-md bg-[#FFB800] border-2 border-[#1A1412] flex items-center justify-center text-[#1A1412] animate-reel-float">
          <Crown className="w-3.5 h-3.5" />
        </div>
        <div className="w-7 h-7 rounded-md bg-[#10B981] border-2 border-[#1A1412] flex items-center justify-center text-[#FFF8EC] animate-reel-pulse">
          <Heart className="w-3.5 h-3.5 fill-current" />
        </div>
      </div>
      <span className="text-[9px] font-extrabold uppercase tracking-wider text-[#FFF8EC] bg-[#E52822] px-2 py-0.5 rounded border border-[#1A1412]">
        El Gigante · Every 2 Waves
      </span>
    </div>
  );
}

export function HowToPlayReel() {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % SLIDES.length);
    }, 3200);
    return () => window.clearInterval(id);
  }, []);

  const slide = SLIDES[index];

  return (
    <div className="w-full max-w-xl comic-card rounded-xl p-3 text-left text-[#1A1412]">
      <div className="flex items-center justify-between gap-2 mb-2 px-0.5">
        <span className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#E52822]">
          How to Play
        </span>
        <div className="flex items-center gap-1" role="tablist" aria-label="How to play features">
          {SLIDES.map((s, i) => (
            <button
              key={s.id}
              type="button"
              role="tab"
              aria-selected={i === index}
              onClick={() => setIndex(i)}
              className={`px-2 py-0.5 rounded text-[10px] font-extrabold border border-[#1A1412] transition-colors cursor-pointer whitespace-nowrap ${
                i === index
                  ? 'bg-[#FFB800] text-[#1A1412]'
                  : 'bg-[#FFF1D6] text-[#5B4C43] hover:bg-[#FFE3AE]'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      <div key={slide.id} className="animate-modal-in flex flex-col sm:flex-row items-center gap-3">
        <SlideStage id={slide.id} />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="font-display text-base font-extrabold text-[#1A1412] leading-tight">
              {slide.title}
            </h2>
            <span className="px-1.5 py-0.5 rounded bg-[#1A1412] text-[#FFB800] text-[10px] font-extrabold uppercase tracking-wide whitespace-nowrap">
              {slide.keyHint}
            </span>
          </div>
          <p className="mt-1 text-xs font-semibold text-[#5B4C43] leading-relaxed">
            {slide.caption}
          </p>
        </div>
      </div>
    </div>
  );
}
