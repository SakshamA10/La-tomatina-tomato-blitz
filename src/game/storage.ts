import type { GameOverSummary, SavedRecords } from './types';

const STORAGE_KEY = 'la_tomatina_blitz_records_v1';

const DEFAULT_RECORDS: SavedRecords = {
  bestScore: 0,
  bestWave: 1,
  bestCombo: 1,
  bestMessPct: 0,
  soundEnabled: true,
};

export function loadRecords(): SavedRecords {
  if (typeof window === 'undefined') return { ...DEFAULT_RECORDS };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_RECORDS };
    const parsed = JSON.parse(raw) as Partial<SavedRecords>;
    return {
      bestScore: typeof parsed.bestScore === 'number' ? Math.max(0, Math.floor(parsed.bestScore)) : 0,
      bestWave: typeof parsed.bestWave === 'number' ? Math.max(1, Math.floor(parsed.bestWave)) : 1,
      bestCombo: typeof parsed.bestCombo === 'number' ? Math.max(1, Math.floor(parsed.bestCombo)) : 1,
      bestMessPct: typeof parsed.bestMessPct === 'number' ? Math.max(0, Math.min(100, Math.round(parsed.bestMessPct))) : 0,
      soundEnabled: typeof parsed.soundEnabled === 'boolean' ? parsed.soundEnabled : true,
    };
  } catch {
    return { ...DEFAULT_RECORDS };
  }
}

export function saveRecords(records: SavedRecords): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function updateRecordsWithRun(
  prev: SavedRecords,
  score: number,
  wave: number,
  bestCombo: number,
  splats: number,
  messPct: number,
  victory = false
): { records: SavedRecords; summary: GameOverSummary } {
  const isNewRecord = score > prev.bestScore;
  const updated: SavedRecords = {
    bestScore: Math.max(prev.bestScore, score),
    bestWave: Math.max(prev.bestWave, wave),
    bestCombo: Math.max(prev.bestCombo, bestCombo),
    bestMessPct: Math.max(prev.bestMessPct, messPct),
    soundEnabled: prev.soundEnabled,
  };
  saveRecords(updated);
  return {
    records: updated,
    summary: {
      score,
      bestScore: updated.bestScore,
      isNewRecord,
      wave,
      bestWave: updated.bestWave,
      bestCombo,
      splats,
      messPct,
      victory,
    },
  };
}
