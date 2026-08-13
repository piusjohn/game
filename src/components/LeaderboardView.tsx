import React, { useState } from 'react';
import {
  Trophy,
  Crown,
  Medal,
  Flame,
  Search,
  Zap,
  Swords,
  Target,
  Sparkles,
  TrendingUp,
  User,
} from 'lucide-react';
import { GuestProfile, LeaderboardEntry } from '../types';
import { sound } from '../services/sound';

interface LeaderboardViewProps {
  leaderboard: LeaderboardEntry[];
  currentProfile: GuestProfile;
  onOpenProfile: () => void;
}

type SortField = 'wins' | 'totalScore' | 'winRate' | 'kills' | 'highScore';

export const LeaderboardView: React.FC<LeaderboardViewProps> = ({
  leaderboard,
  currentProfile,
  onOpenProfile,
}) => {
  const [search, setSearch] = useState('');
  const [sortField, setSortField] = useState<SortField>('wins');

  // Sort and filter entries
  const sorted = [...leaderboard].sort((a, b) => {
    if (sortField === 'wins') {
      if (b.wins !== a.wins) return b.wins - a.wins;
      return b.totalScore - a.totalScore;
    }
    if (sortField === 'totalScore') return b.totalScore - a.totalScore;
    if (sortField === 'winRate') {
      if (b.winRate !== a.winRate) return b.winRate - a.winRate;
      return b.wins - a.wins;
    }
    if (sortField === 'kills') return b.kills - a.kills;
    if (sortField === 'highScore') return b.highScore - a.highScore;
    return 0;
  });

  const filtered = sorted.filter((p) =>
    p.name.toLowerCase().includes(search.trim().toLowerCase())
  );

  const topThree = sorted.slice(0, 3);
  const myEntry = leaderboard.find((p) => p.id === currentProfile.id);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-8">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-slate-900 via-slate-900/90 to-amber-950/40 border border-amber-500/30 p-6 lg:p-8 shadow-[0_0_30px_rgba(245,158,11,0.1)]">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-400 text-xs font-semibold uppercase tracking-wider">
              <Trophy className="w-3.5 h-3.5" />
              Global Arena Ladder
            </div>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight text-white">
              HALL OF <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-400 to-yellow-300">NEON LEGENDS</span>
            </h1>
            <p className="text-slate-400 text-sm leading-relaxed">
              Real-time global rankings updated live after every multiplayer battle. Win matches, achieve kill streaks, and claim your place on the podium.
            </p>
          </div>

          {/* User Career Quick Snapshot */}
          <div className="w-full md:w-auto bg-slate-950/80 border border-slate-800 rounded-2xl p-4 flex items-center gap-4">
            <div
              className="w-14 h-14 rounded-2xl flex items-center justify-center text-3xl shadow-lg border-2"
              style={{
                backgroundColor: `${currentProfile.color}20`,
                borderColor: currentProfile.color,
              }}
            >
              {currentProfile.avatar}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-white">{currentProfile.name}</span>
                <span className="text-[10px] uppercase font-bold px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-300">
                  {myEntry ? `Rank #${myEntry.rank}` : 'Unranked'}
                </span>
              </div>
              <p className="text-xs text-slate-400 font-mono mt-0.5">
                {myEntry ? `${myEntry.wins} Wins • ${myEntry.kills} Kills` : 'Play a match to get ranked!'}
              </p>
              <button
                onClick={() => {
                  sound.playClick();
                  onOpenProfile();
                }}
                className="text-[11px] text-cyan-400 hover:text-cyan-300 font-semibold mt-1 block"
              >
                Edit Battle Pass →
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Top 3 Champions Podium */}
      {topThree.length >= 3 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
          {/* Rank 2 (Silver) */}
          <div className="order-2 md:order-1 rounded-2xl bg-slate-900/90 border border-slate-700/80 p-5 flex flex-col items-center text-center shadow-lg relative mt-0 md:mt-4">
            <div className="absolute -top-3 px-3 py-0.5 rounded-full bg-slate-700 border border-slate-500 text-slate-200 text-xs font-bold uppercase tracking-wider flex items-center gap-1">
              <Medal className="w-3.5 h-3.5 text-slate-300" />
              #2 Silver
            </div>
            <div
              className="w-16 h-16 rounded-2xl flex items-center justify-center text-3xl my-3 shadow-md border-2"
              style={{ backgroundColor: `${topThree[1].color}20`, borderColor: topThree[1].color }}
            >
              {topThree[1].avatar}
            </div>
            <h3 className="text-base font-bold text-white">{topThree[1].name}</h3>
            <p className="text-xs text-cyan-400 font-mono font-bold mt-0.5">{topThree[1].wins} Arena Wins</p>
            <div className="grid grid-cols-2 gap-2 w-full mt-4 pt-4 border-t border-slate-800 text-[11px] font-mono">
              <div className="bg-slate-950/60 p-2 rounded-lg">
                <span className="text-slate-500 block">Win Rate</span>
                <span className="text-slate-200 font-bold">{topThree[1].winRate}%</span>
              </div>
              <div className="bg-slate-950/60 p-2 rounded-lg">
                <span className="text-slate-500 block">Kills</span>
                <span className="text-slate-200 font-bold">{topThree[1].kills}</span>
              </div>
            </div>
          </div>

          {/* Rank 1 (Gold Champion) */}
          <div className="order-1 md:order-2 rounded-2xl bg-gradient-to-b from-slate-900 via-slate-900 to-amber-950/30 border-2 border-amber-400/60 p-6 flex flex-col items-center text-center shadow-[0_0_35px_rgba(245,158,11,0.2)] relative -mt-2">
            <div className="absolute -top-4 px-4 py-1 rounded-full bg-gradient-to-r from-amber-400 to-yellow-400 text-slate-950 text-xs font-black uppercase tracking-widest flex items-center gap-1.5 shadow-md">
              <Crown className="w-4 h-4 fill-current" />
              #1 CHAMPION
            </div>
            <div
              className="w-20 h-20 rounded-2xl flex items-center justify-center text-4xl my-3 shadow-lg border-2 animate-pulse"
              style={{ backgroundColor: `${topThree[0].color}25`, borderColor: topThree[0].color }}
            >
              {topThree[0].avatar}
            </div>
            <h3 className="text-lg font-black text-white">{topThree[0].name}</h3>
            <p className="text-sm text-amber-400 font-mono font-black mt-0.5">{topThree[0].wins} Arena Wins</p>
            <div className="grid grid-cols-2 gap-2 w-full mt-4 pt-4 border-t border-slate-800 text-xs font-mono">
              <div className="bg-slate-950/80 p-2.5 rounded-xl border border-slate-800">
                <span className="text-slate-400 block text-[10px]">Win Rate</span>
                <span className="text-amber-300 font-bold">{topThree[0].winRate}%</span>
              </div>
              <div className="bg-slate-950/80 p-2.5 rounded-xl border border-slate-800">
                <span className="text-slate-400 block text-[10px]">Total Score</span>
                <span className="text-cyan-300 font-bold">{topThree[0].totalScore}</span>
              </div>
            </div>
          </div>

          {/* Rank 3 (Bronze) */}
          <div className="order-3 rounded-2xl bg-slate-900/90 border border-amber-900/60 p-5 flex flex-col items-center text-center shadow-lg relative mt-0 md:mt-4">
            <div className="absolute -top-3 px-3 py-0.5 rounded-full bg-amber-900 border border-amber-700 text-amber-200 text-xs font-bold uppercase tracking-wider flex items-center gap-1">
              <Medal className="w-3.5 h-3.5 text-amber-400" />
              #3 Bronze
            </div>
            <div
              className="w-16 h-16 rounded-2xl flex items-center justify-center text-3xl my-3 shadow-md border-2"
              style={{ backgroundColor: `${topThree[2].color}20`, borderColor: topThree[2].color }}
            >
              {topThree[2].avatar}
            </div>
            <h3 className="text-base font-bold text-white">{topThree[2].name}</h3>
            <p className="text-xs text-amber-400 font-mono font-bold mt-0.5">{topThree[2].wins} Arena Wins</p>
            <div className="grid grid-cols-2 gap-2 w-full mt-4 pt-4 border-t border-slate-800 text-[11px] font-mono">
              <div className="bg-slate-950/60 p-2 rounded-lg">
                <span className="text-slate-500 block">Win Rate</span>
                <span className="text-slate-200 font-bold">{topThree[2].winRate}%</span>
              </div>
              <div className="bg-slate-950/60 p-2 rounded-lg">
                <span className="text-slate-500 block">Kills</span>
                <span className="text-slate-200 font-bold">{topThree[2].kills}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Filter and Search Controls */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 bg-slate-900/80 border border-slate-800 rounded-2xl p-4">
        {/* Sort Filter Tabs */}
        <div className="flex items-center gap-1 overflow-x-auto pb-1 sm:pb-0">
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider mr-2 hidden md:inline">
            Rank By:
          </span>
          <button
            onClick={() => {
              sound.playClick();
              setSortField('wins');
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
              sortField === 'wins'
                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Total Wins
          </button>
          <button
            onClick={() => {
              sound.playClick();
              setSortField('totalScore');
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
              sortField === 'totalScore'
                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Total Score
          </button>
          <button
            onClick={() => {
              sound.playClick();
              setSortField('winRate');
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
              sortField === 'winRate'
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Win Rate %
          </button>
          <button
            onClick={() => {
              sound.playClick();
              setSortField('kills');
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
              sortField === 'kills'
                ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Kills
          </button>
        </div>

        {/* Search */}
        <div className="relative sm:w-64">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search pilot..."
            className="w-full bg-slate-950 border border-slate-700 rounded-xl pl-9 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
          />
        </div>
      </div>

      {/* Ladder Table */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950/80 text-slate-400 uppercase tracking-wider font-semibold border-b border-slate-800">
              <tr>
                <th className="py-3.5 px-4">Rank</th>
                <th className="py-3.5 px-4">Pilot Call-Sign</th>
                <th className="py-3.5 px-4 text-center">Matches</th>
                <th className="py-3.5 px-4 text-center">Wins</th>
                <th className="py-3.5 px-4 text-center">Win Rate</th>
                <th className="py-3.5 px-4 text-center">Kills</th>
                <th className="py-3.5 px-4 text-right">Total Score</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-mono">
              {filtered.map((player, idx) => {
                const isMe = player.id === currentProfile.id;
                const isTop3 = idx < 3;

                return (
                  <tr
                    key={player.id}
                    className={`transition-colors ${
                      isMe
                        ? 'bg-cyan-950/30 font-bold border-l-4 border-cyan-400'
                        : 'hover:bg-slate-800/50'
                    }`}
                  >
                    {/* Rank */}
                    <td className="py-3.5 px-4 font-black">
                      {idx === 0 ? (
                        <span className="text-amber-400 flex items-center gap-1 font-sans">
                          🥇 #1
                        </span>
                      ) : idx === 1 ? (
                        <span className="text-slate-300 flex items-center gap-1 font-sans">
                          🥈 #2
                        </span>
                      ) : idx === 2 ? (
                        <span className="text-amber-600 flex items-center gap-1 font-sans">
                          🥉 #3
                        </span>
                      ) : (
                        <span className="text-slate-400">#{idx + 1}</span>
                      )}
                    </td>

                    {/* Pilot */}
                    <td className="py-3.5 px-4 font-sans">
                      <div className="flex items-center gap-2.5">
                        <div
                          className="w-7 h-7 rounded-lg flex items-center justify-center text-sm shadow border"
                          style={{
                            backgroundColor: `${player.color}20`,
                            borderColor: player.color,
                          }}
                        >
                          {player.avatar}
                        </div>
                        <span className="font-bold text-slate-100">{player.name}</span>
                        {isMe && (
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-300">
                            YOU
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Matches */}
                    <td className="py-3.5 px-4 text-center text-slate-400">{player.matchesPlayed}</td>

                    {/* Wins */}
                    <td className="py-3.5 px-4 text-center text-amber-400 font-bold">{player.wins}</td>

                    {/* Win Rate */}
                    <td className="py-3.5 px-4 text-center text-emerald-400 font-bold">
                      {player.winRate}%
                    </td>

                    {/* Kills */}
                    <td className="py-3.5 px-4 text-center text-rose-400 font-bold">{player.kills}</td>

                    {/* Total Score */}
                    <td className="py-3.5 px-4 text-right text-cyan-300 font-black">
                      {player.totalScore.toLocaleString()}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
