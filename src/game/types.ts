export type GameState = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'VICTORY' | 'GAME_OVER';

export type OfficeId = 'lurah' | 'walikota' | 'gubernur' | 'presiden';

export type CandidateId = 'budi' | 'sari' | 'raka';

export interface CandidateArchetype {
  id: CandidateId;
  name: string;
  styleLabel: string;
  tagline: string;
  primaryColor: string;
  accentColor: string;
}

export interface OfficeConfig {
  id: OfficeId;
  tier: number;
  title: string;
  englishTitle: string;
  regionName: string;
  stageLength: number;
  targetPercent: number;
  skyTop: string;
  skyBottom: string;
  horizonColor: string;
  groundTop: string;
  groundBody: string;
  accentColor: string;
  rivalName: string;
  rivalTitle: string;
  rivalQuote: string;
  slogans: string[];
  bossMaxHp: number;
  difficultyMult: number;
}

export interface Platform {
  id: number;
  x: number;
  y: number;
  w: number;
  h: number;
  kind: 'gerobak' | 'halte' | 'podium' | 'awning' | 'bridge';
  label?: string;
}

export interface Voter {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  converted: boolean;
  animTimer: number;
  cheerJump: number;
  shirtVariant: number;
}

export type EnemyKind = 'buzzer' | 'rumor' | 'angkot' | 'pothole';

export interface Enemy {
  id: number;
  kind: EnemyKind;
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  state: 'patrol' | 'windup' | 'attack' | 'fixed';
  stateTimer: number;
  hitFlash: number;
  facing: 1 | -1;
  baseY: number;
}

export interface Baliho {
  id: number;
  x: number;
  y: number;
  flipped: boolean;
  flipAnim: number;
}

export interface Pickup {
  id: number;
  kind: 'ballot' | 'kopi' | 'nasikotak';
  x: number;
  y: number;
  baseY: number;
  bobPhase: number;
  collected: boolean;
}

export interface Projectile {
  id: number;
  owner: 'player' | 'enemy';
  kind: 'orasi' | 'visimisi' | 'hoax' | 'spin';
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  life: number;
  maxLife: number;
  damage: number;
  text?: string;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  gravity: number;
}

export interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface BossState {
  active: boolean;
  defeated: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  state: 'idle' | 'windup' | 'attack' | 'recover';
  stateTimer: number;
  hitFlash: number;
  facing: 1 | -1;
  attackPattern: number;
}

export interface PlayerState {
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  grounded: boolean;
  coyoteTimer: number;
  jumpBufferTimer: number;
  jumpsLeft: number;
  hp: number;
  maxHp: number;
  stamina: number;
  maxStamina: number;
  hype: number;
  invulnTimer: number;
  hitFlash: number;
  actionTimer: number;
  actionKind: 'none' | 'orasi' | 'toss' | 'rally';
  animTimer: number;
  squashX: number;
  squashY: number;
  orasiCooldown: number;
  tossCooldown: number;
  mualafCooldown: number;
}

export interface HudSnapshot {
  officeId: OfficeId;
  officeTitle: string;
  hp: number;
  maxHp: number;
  stamina: number;
  maxStamina: number;
  hype: number;
  electability: number;
  targetPercent: number;
  votes: number;
  votersConverted: number;
  balihosFlipped: number;
  progress: number;
  bossActive: boolean;
  bossName: string;
  bossHp: number;
  bossMaxHp: number;
  bossDefeated: boolean;
  rallyBannerText: string;
  timeSeconds: number;
  mualafCooldown: number;
}

export interface OfficeRecord {
  won: boolean;
  bestPercent: number;
  bestVotes: number;
  stars: number;
}

export interface CampaignSaveData {
  records: Record<OfficeId, OfficeRecord>;
  selectedCandidate: CandidateId;
  selectedOffice: OfficeId;
  muted: boolean;
}
