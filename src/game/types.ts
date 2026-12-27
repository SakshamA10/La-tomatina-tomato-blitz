export type GamePhase = 'TITLE_MENU' | 'INTRO' | 'PLAYING' | 'PAUSED' | 'GAME_OVER';

export type EnemyArchetype = 'rookie' | 'runner' | 'shield' | 'boss';

export type PowerUpType = 'triple' | 'golden' | 'chili' | 'towel';

export interface FloatingCallout {
  id: number;
  text: string;
  color: string;
  screenX: number; // px
  screenY: number; // px
}

export interface WaveBanner {
  id: number;
  wave: number;
  title: string;
  subtitle: string;
}

export interface HudSnapshot {
  phase: GamePhase;
  score: number;
  wave: number;
  enemiesRemaining: number;
  combo: number;
  comboTimerPct: number; // 0..100
  hp: number;
  maxHp: number;
  megaCharge: number; // 0..100
  dashReadyPct: number; // 0..100
  messPct: number; // 0..100
  splats: number;
  tripleTimer: number; // seconds remaining
  chiliTimer: number; // seconds remaining
  bestCombo: number;
  truckCountdown: number;
  isBossWave: boolean;
  bossHpPct: number; // 0..100 when boss alive
  introLabel?: string;
  totalWaves: number;
}

export interface GameOverSummary {
  score: number;
  bestScore: number;
  isNewRecord: boolean;
  wave: number;
  bestWave: number;
  bestCombo: number;
  splats: number;
  messPct: number;
  victory?: boolean;
}

export interface SavedRecords {
  bestScore: number;
  bestWave: number;
  bestCombo: number;
  bestMessPct: number;
  soundEnabled: boolean;
}

export interface ArenaObstacle {
  x: number;
  z: number;
  radius: number;
  height: number;
}

export const ARENA_HALF_W = 22; // Plaza spans x: [-22, 22]
export const ARENA_HALF_D = 18; // Plaza spans z: [-18, 18]
export const TOTAL_WAVES = 50;
