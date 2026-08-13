export type GameMode = 'grid_royale' | 'neon_reflex';

export type PlayerColor = '#00F0FF' | '#FF0055' | '#00FF66' | '#FFE600' | '#BD00FF' | '#FF8800';

export interface GuestProfile {
  id: string;
  name: string;
  avatar: string;
  color: PlayerColor;
  customTitle?: string;
  createdAt: number;
}

export interface PlayerStats {
  id: string;
  name: string;
  avatar: string;
  color: PlayerColor;
  matchesPlayed: number;
  wins: number;
  kills: number;
  highScore: number;
  currentStreak: number;
  bestStreak: number;
  totalScore: number;
  lastPlayed: number;
}

export interface LobbyPlayer {
  id: string;
  name: string;
  avatar: string;
  color: PlayerColor;
  isHost: boolean;
  isReady: boolean;
  isBot: boolean;
  ping: number;
  score: number;
  roundWins: number;
}

export type LobbyStatus = 'waiting' | 'starting' | 'playing' | 'round_end' | 'game_over';

export interface LobbyRoom {
  id: string;
  name: string;
  mode: GameMode;
  isPrivate: boolean;
  password?: string;
  maxPlayers: number;
  players: LobbyPlayer[];
  status: LobbyStatus;
  hostId: string;
  botFill: boolean;
  totalRounds: number;
  currentRound: number;
  createdAt: number;
}

export interface LobbySummary {
  id: string;
  name: string;
  mode: GameMode;
  isPrivate: boolean;
  playerCount: number;
  maxPlayers: number;
  status: LobbyStatus;
  hasBots: boolean;
  hostName: string;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  senderColor: string;
  senderAvatar: string;
  text: string;
  emote?: string;
  timestamp: number;
  isSystem?: boolean;
}

export type PowerUpType = 'boost' | 'shield' | 'freeze' | 'laser' | 'eraser' | 'super_charge';

export interface PowerUp {
  id: string;
  type: PowerUpType;
  x: number;
  y: number;
  radius: number;
  duration?: number;
}

export interface TrailPoint {
  x: number;
  y: number;
}

export interface PlayerGameState {
  id: string;
  name: string;
  color: PlayerColor;
  avatar: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number; // in radians
  speed: number;
  isAlive: boolean;
  isInvulnerable: boolean;
  invulnerableTime: number;
  score: number;
  roundWins: number;
  kills: number;
  trail: TrailPoint[];
  powerups: {
    boostUntil?: number;
    shieldUntil?: number;
    freezeUntil?: number;
    laserUntil?: number;
  };
  isBot?: boolean;
}

export interface ReflexTarget {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  points: number;
  color: string;
  type: 'standard' | 'golden' | 'bomb' | 'multiplier';
  spawnTime: number;
  expiresAt: number;
}

export interface GameSnapshot {
  tick: number;
  mode: GameMode;
  state: 'countdown' | 'running' | 'round_over' | 'match_over';
  countdown: number | null;
  roundTimeRemaining: number;
  currentRound: number;
  totalRounds: number;
  players: PlayerGameState[];
  powerups: PowerUp[];
  reflexTargets?: ReflexTarget[];
  winnerId?: string | null;
  winnerName?: string | null;
}

export interface GameEvent {
  type: 'kill' | 'death' | 'powerup' | 'round_win' | 'match_win' | 'collision' | 'respawn' | 'laser_blast' | 'target_hit';
  timestamp: number;
  data: {
    killerId?: string;
    killerName?: string;
    victimId?: string;
    victimName?: string;
    playerId?: string;
    playerName?: string;
    winnerId?: string;
    winnerName?: string;
    powerupType?: PowerUpType;
    scoreChange?: number;
    targetType?: string;
    x?: number;
    y?: number;
    message?: string;
  };
}

export interface LeaderboardEntry {
  rank: number;
  id: string;
  name: string;
  avatar: string;
  color: PlayerColor;
  wins: number;
  matchesPlayed: number;
  winRate: number;
  kills: number;
  highScore: number;
  totalScore: number;
  bestStreak: number;
  lastPlayed: number;
}

export interface ClientInputMessage {
  type: 'input';
  steering: number; // -1 (left), 0 (straight), 1 (right) or angle in radians
  isBoost: boolean;
  action?: string;
  targetHitId?: string;
  seq: number;
}
