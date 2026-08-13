import fs from 'fs';
import path from 'path';
import { LeaderboardEntry, PlayerStats } from '../src/types.js';

const DATA_FILE = path.join(process.cwd(), 'leaderboard-data.json');

// Default initial high-score champions for an active global arcade ladder
const DEFAULT_LEADERBOARD: LeaderboardEntry[] = [
  {
    rank: 1,
    id: 'bot_hyper_valkyrie',
    name: 'Valkyrie_99',
    avatar: '⚡',
    color: '#00F0FF',
    wins: 142,
    matchesPlayed: 180,
    winRate: 78.8,
    kills: 412,
    highScore: 8940,
    totalScore: 92450,
    bestStreak: 16,
    lastPlayed: Date.now() - 1000 * 60 * 15,
  },
  {
    rank: 2,
    id: 'bot_neon_phantom',
    name: 'NeonPhantom',
    avatar: '👻',
    color: '#BD00FF',
    wins: 118,
    matchesPlayed: 165,
    winRate: 71.5,
    kills: 350,
    highScore: 7820,
    totalScore: 78900,
    bestStreak: 12,
    lastPlayed: Date.now() - 1000 * 60 * 45,
  },
  {
    rank: 3,
    id: 'bot_cyber_samurai',
    name: 'CyberKage',
    avatar: '⚔️',
    color: '#FF0055',
    wins: 95,
    matchesPlayed: 130,
    winRate: 73.0,
    kills: 290,
    highScore: 7100,
    totalScore: 64200,
    bestStreak: 9,
    lastPlayed: Date.now() - 1000 * 60 * 120,
  },
  {
    rank: 4,
    id: 'bot_solar_flare',
    name: 'SolarPulse',
    avatar: '🔥',
    color: '#FF8800',
    wins: 84,
    matchesPlayed: 125,
    winRate: 67.2,
    kills: 245,
    highScore: 6450,
    totalScore: 56700,
    bestStreak: 7,
    lastPlayed: Date.now() - 1000 * 60 * 200,
  },
  {
    rank: 5,
    id: 'bot_glitch_runner',
    name: 'ZeroGlitch',
    avatar: '👾',
    color: '#00FF66',
    wins: 76,
    matchesPlayed: 110,
    winRate: 69.0,
    kills: 210,
    highScore: 5900,
    totalScore: 49800,
    bestStreak: 8,
    lastPlayed: Date.now() - 1000 * 60 * 300,
  },
  {
    rank: 6,
    id: 'bot_arc_reactor',
    name: 'ArcVortex',
    avatar: '🌀',
    color: '#FFE600',
    wins: 62,
    matchesPlayed: 98,
    winRate: 63.2,
    kills: 185,
    highScore: 5320,
    totalScore: 41200,
    bestStreak: 6,
    lastPlayed: Date.now() - 1000 * 60 * 600,
  },
  {
    rank: 7,
    id: 'bot_hyper_drive',
    name: 'NovaDrive',
    avatar: '🚀',
    color: '#00F0FF',
    wins: 51,
    matchesPlayed: 85,
    winRate: 60.0,
    kills: 140,
    highScore: 4800,
    totalScore: 34500,
    bestStreak: 5,
    lastPlayed: Date.now() - 1000 * 60 * 900,
  }
];

interface StoredData {
  players: Record<string, PlayerStats>;
}

class LeaderboardStorage {
  private data: StoredData = { players: {} };

  constructor() {
    this.load();
  }

  private load() {
    try {
      if (fs.existsSync(DATA_FILE)) {
        const raw = fs.readFileSync(DATA_FILE, 'utf8');
        this.data = JSON.parse(raw);
      } else {
        // Initialize with champion profiles
        for (const entry of DEFAULT_LEADERBOARD) {
          this.data.players[entry.id] = {
            id: entry.id,
            name: entry.name,
            avatar: entry.avatar,
            color: entry.color,
            matchesPlayed: entry.matchesPlayed,
            wins: entry.wins,
            kills: entry.kills,
            highScore: entry.highScore,
            currentStreak: 0,
            bestStreak: entry.bestStreak,
            totalScore: entry.totalScore,
            lastPlayed: entry.lastPlayed,
          };
        }
        this.save();
      }
    } catch (e) {
      console.warn('Could not load leaderboard data, starting fresh', e);
    }
  }

  private save() {
    try {
      fs.writeFileSync(DATA_FILE, JSON.stringify(this.data, null, 2), 'utf8');
    } catch (e) {
      console.error('Failed to save leaderboard data', e);
    }
  }

  public getPlayerStats(playerId: string): PlayerStats | null {
    return this.data.players[playerId] || null;
  }

  public recordMatchResult(
    playerId: string,
    playerName: string,
    avatar: string,
    color: any,
    isWin: boolean,
    killsGained: number,
    scoreGained: number
  ): PlayerStats {
    let stat = this.data.players[playerId];
    if (!stat) {
      stat = {
        id: playerId,
        name: playerName,
        avatar: avatar || '⚡',
        color: color || '#00F0FF',
        matchesPlayed: 0,
        wins: 0,
        kills: 0,
        highScore: 0,
        currentStreak: 0,
        bestStreak: 0,
        totalScore: 0,
        lastPlayed: Date.now(),
      };
    }

    stat.name = playerName || stat.name;
    stat.avatar = avatar || stat.avatar;
    stat.color = color || stat.color;
    stat.matchesPlayed += 1;
    stat.kills += killsGained;
    stat.totalScore += scoreGained;
    stat.lastPlayed = Date.now();

    if (scoreGained > stat.highScore) {
      stat.highScore = scoreGained;
    }

    if (isWin) {
      stat.wins += 1;
      stat.currentStreak += 1;
      if (stat.currentStreak > stat.bestStreak) {
        stat.bestStreak = stat.currentStreak;
      }
    } else {
      stat.currentStreak = 0;
    }

    this.data.players[playerId] = stat;
    this.save();
    return stat;
  }

  public getLeaderboard(limit = 50): LeaderboardEntry[] {
    const list = Object.values(this.data.players);
    // Sort by wins (primary), then total score (secondary)
    list.sort((a, b) => {
      if (b.wins !== a.wins) return b.wins - a.wins;
      return b.totalScore - a.totalScore;
    });

    return list.slice(0, limit).map((p, idx) => {
      const winRate = p.matchesPlayed > 0 ? Math.round((p.wins / p.matchesPlayed) * 1000) / 10 : 0;
      return {
        rank: idx + 1,
        id: p.id,
        name: p.name,
        avatar: p.avatar,
        color: p.color,
        wins: p.wins,
        matchesPlayed: p.matchesPlayed,
        winRate,
        kills: p.kills,
        highScore: p.highScore,
        totalScore: p.totalScore,
        bestStreak: p.bestStreak,
        lastPlayed: p.lastPlayed,
      };
    });
  }
}

export const leaderboardStorage = new LeaderboardStorage();
