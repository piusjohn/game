import {
  GameEvent,
  GameMode,
  GameSnapshot,
  LobbyPlayer,
  LobbyRoom,
  PlayerColor,
  PlayerGameState,
  PowerUp,
  PowerUpType,
  ReflexTarget,
  TrailPoint,
} from '../src/types.js';
import { leaderboardStorage } from './storage.js';

export const ARENA_WIDTH = 1000;
export const ARENA_HEIGHT = 700;
const BASE_SPEED = 220; // px/sec
const BOOST_SPEED = 360; // px/sec
const TURN_RATE = 3.6; // radians/sec
const TRAIL_SPACING = 5; // px between recorded trail points
const ROUND_TIME = 90; // seconds max per round

const COLORS: PlayerColor[] = [
  '#00F0FF',
  '#FF0055',
  '#00FF66',
  '#FFE600',
  '#BD00FF',
  '#FF8800',
];

interface PlayerInputState {
  steering: number; // -1 to 1
  isBoost: boolean;
  action?: string;
  seq: number;
}

export class GameInstance {
  public lobby: LobbyRoom;
  private mode: GameMode;
  private state: 'countdown' | 'running' | 'round_over' | 'match_over' = 'countdown';
  private countdown: number | null = 3;
  private roundTimeRemaining: number = ROUND_TIME;
  private currentRound: number = 1;
  private totalRounds: number = 3;

  private players: Map<string, PlayerGameState> = new Map();
  private inputs: Map<string, PlayerInputState> = new Map();
  private powerups: PowerUp[] = [];
  private reflexTargets: ReflexTarget[] = [];
  private targetIdCounter = 1;

  private tickCount: number = 0;
  private lastTickTime: number = Date.now();
  private intervalId: NodeJS.Timeout | null = null;
  private onBroadcastState: (snapshot: GameSnapshot) => void;
  private onBroadcastEvent: (event: GameEvent) => void;
  private onMatchFinished: (lobbyId: string) => void;

  private roundTransitionTimer: NodeJS.Timeout | null = null;

  constructor(
    lobby: LobbyRoom,
    onBroadcastState: (snapshot: GameSnapshot) => void,
    onBroadcastEvent: (event: GameEvent) => void,
    onMatchFinished: (lobbyId: string) => void
  ) {
    this.lobby = lobby;
    this.mode = lobby.mode;
    this.totalRounds = lobby.totalRounds || 3;
    this.currentRound = 1;
    this.onBroadcastState = onBroadcastState;
    this.onBroadcastEvent = onBroadcastEvent;
    this.onMatchFinished = onMatchFinished;

    this.initPlayers();
  }

  private initPlayers() {
    this.players.clear();
    const count = this.lobby.players.length;
    const centerX = ARENA_WIDTH / 2;
    const centerY = ARENA_HEIGHT / 2;
    const spawnRadius = Math.min(ARENA_WIDTH, ARENA_HEIGHT) * 0.38;

    this.lobby.players.forEach((p, idx) => {
      const angle = (idx / Math.max(1, count)) * Math.PI * 2;
      const x = Math.max(60, Math.min(ARENA_WIDTH - 60, centerX + Math.cos(angle) * spawnRadius));
      const y = Math.max(60, Math.min(ARENA_HEIGHT - 60, centerY + Math.sin(angle) * spawnRadius));
      // Face towards center initially
      const faceAngle = Math.atan2(centerY - y, centerX - x);

      const pState: PlayerGameState = {
        id: p.id,
        name: p.name,
        color: p.color || COLORS[idx % COLORS.length],
        avatar: p.avatar,
        x,
        y,
        vx: Math.cos(faceAngle) * BASE_SPEED,
        vy: Math.sin(faceAngle) * BASE_SPEED,
        angle: faceAngle,
        speed: BASE_SPEED,
        isAlive: true,
        isInvulnerable: true,
        invulnerableTime: 2.5, // 2.5s spawn shield
        score: 0,
        roundWins: 0,
        kills: 0,
        trail: [{ x, y }],
        powerups: {},
        isBot: p.isBot,
      };

      this.players.set(p.id, pState);
      this.inputs.set(p.id, { steering: 0, isBoost: false, seq: 0 });
    });
  }

  public start() {
    this.startCountdown();
    // Run authoritative tick at 35 Hz (~28.5ms)
    this.lastTickTime = Date.now();
    this.intervalId = setInterval(() => this.tick(), 1000 / 35);
  }

  public stop() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
    if (this.roundTransitionTimer) {
      clearTimeout(this.roundTransitionTimer);
      this.roundTransitionTimer = null;
    }
  }

  public handleInput(playerId: string, input: { steering: number; isBoost: boolean; action?: string; targetHitId?: string; seq: number }) {
    if (this.mode === 'neon_reflex' && input.targetHitId) {
      this.handleReflexHit(playerId, input.targetHitId);
      return;
    }

    const current = this.inputs.get(playerId);
    if (current) {
      current.steering = Math.max(-1, Math.min(1, input.steering));
      current.isBoost = !!input.isBoost;
      current.action = input.action;
      current.seq = input.seq;
    }
  }

  private startCountdown() {
    this.state = 'countdown';
    this.countdown = 3;
    this.roundTimeRemaining = this.mode === 'neon_reflex' ? 45 : ROUND_TIME;
    this.resetRoundPositions();

    const countdownInterval = setInterval(() => {
      if (this.countdown === null) {
        clearInterval(countdownInterval);
        return;
      }
      this.countdown -= 1;
      if (this.countdown <= 0) {
        this.countdown = null;
        this.state = 'running';
        clearInterval(countdownInterval);
        this.onBroadcastEvent({
          type: 'respawn',
          timestamp: Date.now(),
          data: { message: `Round ${this.currentRound} START!` },
        });
      }
    }, 1000);
  }

  private resetRoundPositions() {
    const count = this.players.size;
    const centerX = ARENA_WIDTH / 2;
    const centerY = ARENA_HEIGHT / 2;
    const spawnRadius = Math.min(ARENA_WIDTH, ARENA_HEIGHT) * 0.38;

    let idx = 0;
    this.players.forEach((p) => {
      const angle = (idx / Math.max(1, count)) * Math.PI * 2 + (this.currentRound * 0.7);
      const x = Math.max(70, Math.min(ARENA_WIDTH - 70, centerX + Math.cos(angle) * spawnRadius));
      const y = Math.max(70, Math.min(ARENA_HEIGHT - 70, centerY + Math.sin(angle) * spawnRadius));
      const faceAngle = Math.atan2(centerY - y, centerX - x);

      p.x = x;
      p.y = y;
      p.angle = faceAngle;
      p.vx = Math.cos(faceAngle) * BASE_SPEED;
      p.vy = Math.sin(faceAngle) * BASE_SPEED;
      p.speed = BASE_SPEED;
      p.isAlive = true;
      p.isInvulnerable = true;
      p.invulnerableTime = 2.0;
      p.trail = [{ x, y }];
      p.powerups = {};
      idx++;
    });

    this.powerups = [];
    this.reflexTargets = [];
    if (this.mode === 'grid_royale') {
      this.spawnInitialPowerUps();
    }
  }

  private spawnInitialPowerUps() {
    const types: PowerUpType[] = ['boost', 'shield', 'freeze', 'laser', 'eraser'];
    for (let i = 0; i < 4; i++) {
      const type = types[Math.floor(Math.random() * types.length)];
      this.powerups.push({
        id: `pow_${Date.now()}_${i}`,
        type,
        x: 100 + Math.random() * (ARENA_WIDTH - 200),
        y: 100 + Math.random() * (ARENA_HEIGHT - 200),
        radius: 16,
      });
    }
  }

  private tick() {
    this.tickCount++;
    const now = Date.now();
    const dt = Math.min(0.1, (now - this.lastTickTime) / 1000);
    this.lastTickTime = now;

    if (this.state === 'running') {
      this.roundTimeRemaining = Math.max(0, this.roundTimeRemaining - dt);

      if (this.mode === 'grid_royale') {
        this.updateGridRoyale(dt);
      } else {
        this.updateReflexArena(dt);
      }

      // Check round end conditions
      if (this.roundTimeRemaining <= 0) {
        this.handleRoundEnd('Time Expired!');
      }
    }

    // Broadcast snapshot
    const snapshot: GameSnapshot = {
      tick: this.tickCount,
      mode: this.mode,
      state: this.state,
      countdown: this.countdown,
      roundTimeRemaining: Math.ceil(this.roundTimeRemaining),
      currentRound: this.currentRound,
      totalRounds: this.totalRounds,
      players: Array.from(this.players.values()),
      powerups: this.powerups,
      reflexTargets: this.reflexTargets,
    };

    this.onBroadcastState(snapshot);
  }

  private updateGridRoyale(dt: number) {
    const now = Date.now();

    // Periodically spawn powerups
    if (this.powerups.length < 5 && Math.random() < 0.02) {
      const types: PowerUpType[] = ['boost', 'shield', 'freeze', 'laser', 'eraser'];
      this.powerups.push({
        id: `pow_${now}_${Math.random()}`,
        type: types[Math.floor(Math.random() * types.length)],
        x: 80 + Math.random() * (ARENA_WIDTH - 160),
        y: 80 + Math.random() * (ARENA_HEIGHT - 160),
        radius: 16,
      });
    }

    // Update bot inputs
    this.updateBotAI();

    // Move players
    this.players.forEach((p) => {
      if (!p.isAlive) return;

      const input = this.inputs.get(p.id) || { steering: 0, isBoost: false, seq: 0 };

      // Update invulnerability
      if (p.isInvulnerable) {
        p.invulnerableTime -= dt;
        if (p.invulnerableTime <= 0) {
          p.isInvulnerable = false;
        }
      }

      // Check frozen
      const isFrozen = p.powerups.freezeUntil && p.powerups.freezeUntil > now;
      const isBoosted = (p.powerups.boostUntil && p.powerups.boostUntil > now) || input.isBoost;

      let targetSpeed = BASE_SPEED;
      if (isFrozen) targetSpeed = BASE_SPEED * 0.45;
      else if (isBoosted) targetSpeed = BOOST_SPEED;

      p.speed = targetSpeed;

      // Turn angle
      const turnSpeed = isFrozen ? TURN_RATE * 0.6 : TURN_RATE;
      p.angle += input.steering * turnSpeed * dt;

      // Update position
      const nextX = p.x + Math.cos(p.angle) * p.speed * dt;
      const nextY = p.y + Math.sin(p.angle) * p.speed * dt;

      p.vx = Math.cos(p.angle) * p.speed;
      p.vy = Math.sin(p.angle) * p.speed;

      // Power-up check
      for (let i = this.powerups.length - 1; i >= 0; i--) {
        const pow = this.powerups[i];
        const dist = Math.hypot(nextX - pow.x, nextY - pow.y);
        if (dist < pow.radius + 12) {
          this.applyPowerUp(p, pow.type);
          this.powerups.splice(i, 1);
          this.onBroadcastEvent({
            type: 'powerup',
            timestamp: now,
            data: { playerId: p.id, playerName: p.name, powerupType: pow.type, x: pow.x, y: pow.y },
          });
        }
      }

      // Collision checks if not invulnerable
      if (!p.isInvulnerable) {
        // 1. Arena Boundary collision
        const margin = 10;
        if (nextX < margin || nextX > ARENA_WIDTH - margin || nextY < margin || nextY > ARENA_HEIGHT - margin) {
          this.handlePlayerDeath(p, null, 'crashed into the border grid');
          return;
        }

        // 2. Trail collisions
        let killer: PlayerGameState | null = null;
        let collisionDetected = false;

        for (const other of this.players.values()) {
          const trail = other.trail;
          // For self trail, ignore the last ~12 points to avoid self tail collision on turning
          const maxIndex = other.id === p.id ? Math.max(0, trail.length - 14) : trail.length - 1;

          for (let s = 0; s < maxIndex; s++) {
            const p1 = trail[s];
            const p2 = trail[s + 1];
            if (!p2) break;

            if (this.pointToSegmentDistance(nextX, nextY, p1.x, p1.y, p2.x, p2.y) < 7) {
              collisionDetected = true;
              killer = other.id !== p.id ? other : null;
              break;
            }
          }
          if (collisionDetected) break;
        }

        if (collisionDetected) {
          // Check shield
          if (p.powerups.shieldUntil && p.powerups.shieldUntil > now) {
            p.powerups.shieldUntil = 0; // absorb hit
            p.isInvulnerable = true;
            p.invulnerableTime = 1.0;
            this.onBroadcastEvent({
              type: 'collision',
              timestamp: now,
              data: { playerId: p.id, playerName: p.name, message: 'Shield absorbed collision!' },
            });
          } else {
            this.handlePlayerDeath(p, killer, killer ? `crashed into ${killer.name}'s trail` : 'crashed into own trail');
            return;
          }
        }
      }

      p.x = nextX;
      p.y = nextY;

      // Add to trail if distance from last point exceeds threshold
      const lastPoint = p.trail[p.trail.length - 1];
      if (!lastPoint || Math.hypot(p.x - lastPoint.x, p.y - lastPoint.y) >= TRAIL_SPACING) {
        p.trail.push({ x: p.x, y: p.y });
        // Cap trail max length for memory/performance
        if (p.trail.length > 500) {
          p.trail.shift();
        }
      }
    });

    // Check round victory in Royale
    const alivePlayers = Array.from(this.players.values()).filter((p) => p.isAlive);
    if (alivePlayers.length <= 1 && this.players.size > 1) {
      const winner = alivePlayers[0] || null;
      this.handleRoundEnd(winner ? `${winner.name} won the round!` : 'Double KO Round!');
    } else if (alivePlayers.length === 0 && this.players.size === 1) {
      this.handleRoundEnd('Solo round ended');
    }
  }

  private updateReflexArena(dt: number) {
    const now = Date.now();

    // Spawn targets if fewer than 6
    if (this.reflexTargets.length < 6 && Math.random() < 0.08) {
      const types: ('standard' | 'golden' | 'bomb' | 'multiplier')[] = ['standard', 'standard', 'golden', 'bomb', 'multiplier'];
      const type = types[Math.floor(Math.random() * types.length)];
      const radius = type === 'golden' ? 22 : type === 'bomb' ? 26 : 28;
      const points = type === 'golden' ? 350 : type === 'bomb' ? -200 : type === 'multiplier' ? 150 : 100;
      const color = type === 'golden' ? '#FFE600' : type === 'bomb' ? '#FF0055' : type === 'multiplier' ? '#BD00FF' : '#00F0FF';

      this.reflexTargets.push({
        id: `target_${this.targetIdCounter++}`,
        x: 60 + Math.random() * (ARENA_WIDTH - 120),
        y: 60 + Math.random() * (ARENA_HEIGHT - 120),
        vx: (Math.random() - 0.5) * 90,
        vy: (Math.random() - 0.5) * 90,
        radius,
        points,
        color,
        type,
        spawnTime: now,
        expiresAt: now + (type === 'golden' ? 4000 : 7000),
      });
    }

    // Move targets & expire
    for (let i = this.reflexTargets.length - 1; i >= 0; i--) {
      const t = this.reflexTargets[i];
      if (now > t.expiresAt) {
        this.reflexTargets.splice(i, 1);
        continue;
      }

      t.x += t.vx * dt;
      t.y += t.vy * dt;

      if (t.x < t.radius || t.x > ARENA_WIDTH - t.radius) t.vx *= -1;
      if (t.y < t.radius || t.y > ARENA_HEIGHT - t.radius) t.vy *= -1;
    }

    // Bot click simulation for reflex arena
    this.players.forEach((p) => {
      if (p.isBot && this.reflexTargets.length > 0 && Math.random() < 0.04) {
        const nonBombs = this.reflexTargets.filter((t) => t.type !== 'bomb');
        if (nonBombs.length > 0) {
          const target = nonBombs[Math.floor(Math.random() * nonBombs.length)];
          this.handleReflexHit(p.id, target.id);
        }
      }
    });
  }

  private handleReflexHit(playerId: string, targetId: string) {
    const player = this.players.get(playerId);
    if (!player || this.state !== 'running') return;

    const targetIdx = this.reflexTargets.findIndex((t) => t.id === targetId);
    if (targetIdx === -1) return;

    const target = this.reflexTargets[targetIdx];
    this.reflexTargets.splice(targetIdx, 1);

    player.score = Math.max(0, player.score + target.points);
    if (target.points > 0) {
      player.kills += 1; // Used as target hit count
    }

    this.onBroadcastEvent({
      type: 'target_hit',
      timestamp: Date.now(),
      data: {
        playerId: player.id,
        playerName: player.name,
        targetType: target.type,
        scoreChange: target.points,
        x: target.x,
        y: target.y,
      },
    });
  }

  private applyPowerUp(player: PlayerGameState, type: PowerUpType) {
    const now = Date.now();
    player.score += 75;

    switch (type) {
      case 'boost':
        player.powerups.boostUntil = now + 4500;
        break;
      case 'shield':
        player.powerups.shieldUntil = now + 8000;
        break;
      case 'freeze':
        // Freeze all enemies for 3.5s
        this.players.forEach((other) => {
          if (other.id !== player.id && !other.isInvulnerable) {
            other.powerups.freezeUntil = now + 3500;
          }
        });
        break;
      case 'eraser':
        // Erase 60% of trail
        if (player.trail.length > 10) {
          player.trail = player.trail.slice(Math.floor(player.trail.length * 0.6));
        }
        break;
      case 'laser':
        // Clear obstacles in front of player
        this.fireLaser(player);
        break;
    }
  }

  private fireLaser(player: PlayerGameState) {
    const laserLength = 300;
    const laserX = player.x + Math.cos(player.angle) * laserLength;
    const laserY = player.y + Math.sin(player.angle) * laserLength;

    this.players.forEach((other) => {
      other.trail = other.trail.filter((pt) => {
        return this.pointToSegmentDistance(pt.x, pt.y, player.x, player.y, laserX, laserY) > 25;
      });
    });

    this.onBroadcastEvent({
      type: 'laser_blast',
      timestamp: Date.now(),
      data: { playerId: player.id, playerName: player.name, x: laserX, y: laserY },
    });
  }

  private handlePlayerDeath(victim: PlayerGameState, killer: PlayerGameState | null, reason: string) {
    victim.isAlive = false;

    if (killer && killer.id !== victim.id) {
      killer.kills += 1;
      killer.score += 350;
    }

    this.onBroadcastEvent({
      type: 'death',
      timestamp: Date.now(),
      data: {
        victimId: victim.id,
        victimName: victim.name,
        killerId: killer?.id,
        killerName: killer?.name,
        x: victim.x,
        y: victim.y,
        message: `${victim.name} ${reason}!`,
      },
    });
  }

  private handleRoundEnd(message: string) {
    this.state = 'round_over';

    // Award round win to highest scorer or sole survivor
    const alive = Array.from(this.players.values()).filter((p) => p.isAlive);
    let roundWinner: PlayerGameState | null = null;

    if (alive.length === 1) {
      roundWinner = alive[0];
    } else {
      // Pick highest score of current round
      const sorted = Array.from(this.players.values()).sort((a, b) => b.score - a.score);
      roundWinner = sorted[0] || null;
    }

    if (roundWinner) {
      roundWinner.roundWins += 1;
      roundWinner.score += 500;
    }

    this.onBroadcastEvent({
      type: 'round_win',
      timestamp: Date.now(),
      data: {
        winnerId: roundWinner?.id,
        winnerName: roundWinner?.name,
        message: `${message} (Round ${this.currentRound}/${this.totalRounds})`,
      },
    });

    // Check if match over
    if (this.currentRound >= this.totalRounds) {
      this.roundTransitionTimer = setTimeout(() => {
        this.handleMatchEnd();
      }, 3500);
    } else {
      this.roundTransitionTimer = setTimeout(() => {
        this.currentRound += 1;
        this.startCountdown();
      }, 3500);
    }
  }

  private handleMatchEnd() {
    this.state = 'match_over';

    const ranked = Array.from(this.players.values()).sort((a, b) => {
      if (b.roundWins !== a.roundWins) return b.roundWins - a.roundWins;
      return b.score - a.score;
    });

    const matchWinner = ranked[0] || null;

    // Record stats to leaderboard storage for all players
    this.players.forEach((p) => {
      const isWinner = matchWinner ? matchWinner.id === p.id : false;
      leaderboardStorage.recordMatchResult(
        p.id,
        p.name,
        p.avatar,
        p.color,
        isWinner,
        p.kills,
        p.score
      );
    });

    this.onBroadcastEvent({
      type: 'match_win',
      timestamp: Date.now(),
      data: {
        winnerId: matchWinner?.id,
        winnerName: matchWinner?.name,
        message: `🏆 ${matchWinner ? matchWinner.name : 'Match'} is the Arena Champion!`,
      },
    });

    this.onMatchFinished(this.lobby.id);
  }

  private updateBotAI() {
    const now = Date.now();
    this.players.forEach((bot) => {
      if (!bot.isBot || !bot.isAlive) return;

      const currentInput = this.inputs.get(bot.id);
      if (!currentInput) return;

      // 3-Ray Sensor: Cast rays forward (0 deg), left (45 deg), and right (45 deg)
      const lookDist = 70;
      const angles = [-0.65, 0, 0.65]; // left, straight, right
      const rayScores = angles.map((deltaAngle) => {
        const testAngle = bot.angle + deltaAngle;
        const testX = bot.x + Math.cos(testAngle) * lookDist;
        const testY = bot.y + Math.sin(testAngle) * lookDist;

        // Check arena borders
        if (testX < 20 || testX > ARENA_WIDTH - 20 || testY < 20 || testY > ARENA_HEIGHT - 20) {
          return -999;
        }

        // Check trails
        let clear = 100;
        for (const other of this.players.values()) {
          const trail = other.trail;
          const maxIndex = other.id === bot.id ? Math.max(0, trail.length - 12) : trail.length - 1;
          for (let s = 0; s < maxIndex; s += 2) {
            const p1 = trail[s];
            const p2 = trail[s + 1] || p1;
            const d = this.pointToSegmentDistance(testX, testY, p1.x, p1.y, p2.x, p2.y);
            if (d < 25) {
              clear -= (25 - d) * 10;
            }
          }
        }

        // Attract toward nearest powerup
        if (this.powerups.length > 0) {
          let closestDist = 9999;
          this.powerups.forEach((pow) => {
            const d = Math.hypot(testX - pow.x, testY - pow.y);
            if (d < closestDist) closestDist = d;
          });
          if (closestDist < 250) {
            clear += (250 - closestDist) * 0.2;
          }
        }

        return clear;
      });

      // Best choice
      const leftScore = rayScores[0];
      const straightScore = rayScores[1];
      const rightScore = rayScores[2];

      if (straightScore > leftScore && straightScore > rightScore && straightScore > 0) {
        currentInput.steering = 0;
      } else if (leftScore > rightScore) {
        currentInput.steering = -1;
      } else {
        currentInput.steering = 1;
      }

      // Random boost if clear straight ahead
      currentInput.isBoost = straightScore > 80 && Math.random() < 0.1;
    });
  }

  private pointToSegmentDistance(px: number, py: number, x1: number, y1: number, x2: number, y2: number): number {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    if (lenSq === 0) return Math.hypot(px - x1, py - y1);

    let t = ((px - x1) * dx + (py - y1) * dy) / lenSq;
    t = Math.max(0, Math.min(1, t));

    const projX = x1 + t * dx;
    const projY = y1 + t * dy;
    return Math.hypot(px - projX, py - projY);
  }
}
