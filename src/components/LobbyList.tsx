import React, { useState } from 'react';
import {
  Plus,
  Zap,
  Users,
  Lock,
  Search,
  Bot,
  RefreshCw,
  Swords,
  Crosshair,
  Shield,
  Layers,
  ChevronRight,
} from 'lucide-react';
import { GameMode, LobbySummary } from '../types';
import { sound } from '../services/sound';

interface LobbyListProps {
  lobbies: LobbySummary[];
  onJoinLobby: (lobbyId: string, password?: string) => void;
  onQuickMatch: (mode?: GameMode) => void;
  onCreateLobby: (options: {
    name: string;
    mode: GameMode;
    isPrivate?: boolean;
    password?: string;
    maxPlayers?: number;
    botFill?: boolean;
    totalRounds?: number;
  }) => void;
  onRefresh: () => void;
}

export const LobbyList: React.FC<LobbyListProps> = ({
  lobbies,
  onJoinLobby,
  onQuickMatch,
  onCreateLobby,
  onRefresh,
}) => {
  const [search, setSearch] = useState('');
  const [selectedMode, setSelectedMode] = useState<'all' | GameMode>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'waiting' | 'playing'>('all');
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  // Password Prompt Modal
  const [passwordPromptLobbyId, setPasswordPromptLobbyId] = useState<string | null>(null);
  const [enteredPassword, setEnteredPassword] = useState('');

  // Create Modal state
  const [createName, setCreateName] = useState('');
  const [createMode, setCreateMode] = useState<GameMode>('grid_royale');
  const [createMaxPlayers, setCreateMaxPlayers] = useState(6);
  const [createRounds, setCreateRounds] = useState(3);
  const [createBotFill, setCreateBotFill] = useState(true);
  const [createIsPrivate, setCreateIsPrivate] = useState(false);
  const [createPassword, setCreatePassword] = useState('');

  // Filter lobbies
  const filteredLobbies = lobbies.filter((l) => {
    if (selectedMode !== 'all' && l.mode !== selectedMode) return false;
    if (statusFilter === 'waiting' && l.status !== 'waiting') return false;
    if (statusFilter === 'playing' && l.status !== 'playing') return false;
    if (search.trim() && !l.name.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const totalPlayersOnline = lobbies.reduce((acc, l) => acc + l.playerCount, 0);
  const activeMatches = lobbies.filter((l) => l.status === 'playing').length;

  const handleJoinClick = (lobby: LobbySummary) => {
    sound.playClick();
    if (lobby.isPrivate) {
      setPasswordPromptLobbyId(lobby.id);
      setEnteredPassword('');
    } else {
      onJoinLobby(lobby.id);
    }
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sound.playClick();
    onCreateLobby({
      name: createName.trim() || 'Neon Battleground',
      mode: createMode,
      maxPlayers: createMaxPlayers,
      totalRounds: createRounds,
      botFill: createBotFill,
      isPrivate: createIsPrivate,
      password: createPassword.trim() || undefined,
    });
    setIsCreateModalOpen(false);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Top Banner & Quick Match Hero */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-slate-900 via-slate-900/90 to-cyan-950/40 border border-cyan-500/30 p-6 lg:p-8 shadow-[0_0_30px_rgba(0,240,255,0.08)]">
        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 text-xs font-semibold uppercase tracking-wider">
              <Zap className="w-3.5 h-3.5 animate-pulse" />
              Real-Time Multiplayer Lobbies
            </div>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight text-white">
              DOMINATE THE <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-500">NEON GRID</span>
            </h1>
            <p className="text-slate-400 text-sm leading-relaxed">
              Instant action without accounts or logins. Join live public lobbies, battle against real opponents & smart AI bots, cut down enemy light-trails, and climb the global ladder.
            </p>

            {/* Quick Live Server Stats */}
            <div className="flex items-center gap-4 pt-2 text-xs text-slate-300 font-mono">
              <span className="flex items-center gap-1.5 bg-slate-950/80 px-2.5 py-1 rounded-md border border-slate-800">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                <strong className="text-white">{totalPlayersOnline + 12}</strong> Pilots in Arena
              </span>
              <span className="flex items-center gap-1.5 bg-slate-950/80 px-2.5 py-1 rounded-md border border-slate-800">
                <Swords className="w-3.5 h-3.5 text-cyan-400" />
                <strong className="text-white">{activeMatches}</strong> Live Battles
              </span>
            </div>
          </div>

          {/* Action CTAs */}
          <div className="flex flex-col sm:flex-row items-stretch gap-3 w-full md:w-auto">
            <button
              id="quick-match-btn"
              onClick={() => {
                sound.playClick();
                onQuickMatch();
              }}
              className="flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-xl bg-gradient-to-r from-cyan-500 via-teal-400 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-black text-sm uppercase tracking-wider shadow-[0_0_25px_rgba(0,240,255,0.4)] hover:shadow-[0_0_35px_rgba(0,240,255,0.6)] transform hover:-translate-y-0.5 transition-all"
            >
              <Zap className="w-5 h-5 fill-slate-950" />
              <span>Instant Quick Match</span>
            </button>

            <button
              id="create-lobby-btn"
              onClick={() => {
                sound.playClick();
                setIsCreateModalOpen(true);
              }}
              className="flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-slate-800/80 hover:bg-slate-800 border border-cyan-500/40 hover:border-cyan-400 text-cyan-300 font-bold text-sm transition"
            >
              <Plus className="w-4 h-4" />
              <span>Create Lobby</span>
            </button>
          </div>
        </div>
      </div>

      {/* Lobby Controls & Filter Bar */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
        {/* Game Mode Tabs */}
        <div className="flex items-center gap-1 bg-slate-900/90 p-1 rounded-xl border border-slate-800">
          <button
            id="filter-all-modes"
            onClick={() => {
              sound.playClick();
              setSelectedMode('all');
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
              selectedMode === 'all'
                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            All Arenas ({lobbies.length})
          </button>
          <button
            id="filter-grid-royale"
            onClick={() => {
              sound.playClick();
              setSelectedMode('grid_royale');
            }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
              selectedMode === 'grid_royale'
                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Swords className="w-3.5 h-3.5" />
            Grid Royale
          </button>
          <button
            id="filter-neon-reflex"
            onClick={() => {
              sound.playClick();
              setSelectedMode('neon_reflex');
            }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
              selectedMode === 'neon_reflex'
                ? 'bg-purple-500/20 text-purple-300 border border-purple-500/40'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Crosshair className="w-3.5 h-3.5" />
            Target Blitz
          </button>
        </div>

        {/* Search and Refresh */}
        <div className="flex items-center gap-2">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              id="lobby-search-input"
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search rooms..."
              className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-9 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
            />
          </div>

          <button
            id="refresh-lobbies-btn"
            onClick={() => {
              sound.playClick();
              onRefresh();
            }}
            className="p-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-400 hover:text-cyan-400 transition"
            title="Refresh Lobbies"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Lobbies Grid */}
      {filteredLobbies.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-950/40 p-12 text-center space-y-4">
          <div className="w-12 h-12 rounded-xl bg-slate-900 flex items-center justify-center text-slate-500 mx-auto">
            <Layers className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white">No Matching Lobbies Found</h3>
            <p className="text-xs text-slate-400 mt-1">Create your own custom arena or launch an instant Quick Match!</p>
          </div>
          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="px-4 py-2 bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/40 rounded-xl text-cyan-300 text-xs font-bold transition"
          >
            Create New Arena
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredLobbies.map((lobby) => {
            const isFull = lobby.playerCount >= lobby.maxPlayers;
            const isPlaying = lobby.status === 'playing';

            return (
              <div
                key={lobby.id}
                id={`lobby-card-${lobby.id}`}
                className="group relative rounded-2xl bg-slate-900/80 border border-slate-800 hover:border-cyan-500/40 p-5 transition-all duration-200 hover:shadow-[0_0_25px_rgba(0,240,255,0.12)] flex flex-col justify-between"
              >
                <div>
                  {/* Card Header: Mode & Status */}
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                          lobby.mode === 'grid_royale'
                            ? 'bg-cyan-500/15 border-cyan-500/30 text-cyan-300'
                            : 'bg-purple-500/15 border-purple-500/30 text-purple-300'
                        }`}
                      >
                        {lobby.mode === 'grid_royale' ? (
                          <>
                            <Swords className="w-3 h-3" />
                            Grid Royale
                          </>
                        ) : (
                          <>
                            <Crosshair className="w-3 h-3" />
                            Target Blitz
                          </>
                        )}
                      </span>
                      {lobby.isPrivate && (
                        <span className="p-1 rounded bg-slate-800 text-amber-400" title="Password Protected">
                          <Lock className="w-3 h-3" />
                        </span>
                      )}
                      {lobby.hasBots && (
                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 text-[10px]" title="Bot Filled">
                          <Bot className="w-3 h-3 text-cyan-400" />
                          AI
                        </span>
                      )}
                    </div>

                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-md uppercase tracking-wider ${
                        isPlaying
                          ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                          : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                      }`}
                    >
                      {isPlaying ? 'In Battle' : 'Waiting'}
                    </span>
                  </div>

                  {/* Room Name & Host */}
                  <h3 className="text-base font-bold text-white group-hover:text-cyan-300 transition truncate">
                    {lobby.name}
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Host: <span className="text-slate-300 font-medium">{lobby.hostName}</span>
                  </p>
                </div>

                {/* Footer: Player count & Join Action */}
                <div className="pt-4 mt-4 border-t border-slate-800/80 flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs text-slate-400 font-mono">
                    <Users className="w-3.5 h-3.5 text-cyan-400" />
                    <span className="font-semibold text-slate-200">
                      {lobby.playerCount} / {lobby.maxPlayers}
                    </span>
                    <span className="text-slate-500">Slots</span>
                  </div>

                  <button
                    id={`join-btn-${lobby.id}`}
                    onClick={() => handleJoinClick(lobby)}
                    className={`flex items-center gap-1 px-3.5 py-1.5 rounded-xl text-xs font-bold transition ${
                      isPlaying
                        ? 'bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-slate-700'
                        : isFull
                        ? 'bg-slate-800 text-slate-400 cursor-not-allowed'
                        : 'bg-cyan-500 hover:bg-cyan-400 text-slate-950 shadow-[0_0_15px_rgba(0,240,255,0.3)]'
                    }`}
                  >
                    <span>{isPlaying ? 'Spectate / Join' : 'Join Arena'}</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create Lobby Modal */}
      {isCreateModalOpen && (
        <div id="create-lobby-modal" className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg bg-slate-900 border border-cyan-500/30 rounded-2xl p-6 shadow-[0_0_40px_rgba(0,240,255,0.15)] text-slate-100">
            <h2 className="text-xl font-bold text-white mb-1">Create Multiplayer Lobby</h2>
            <p className="text-xs text-slate-400 mb-5">Configure arena rules and invite players or bots</p>

            <form onSubmit={handleCreateSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                  Arena Room Name
                </label>
                <input
                  type="text"
                  maxLength={24}
                  value={createName}
                  onChange={(e) => setCreateName(e.target.value)}
                  placeholder="e.g. Cyber Grid Showdown"
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-400"
                />
              </div>

              {/* Game Mode */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                  Game Mode
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setCreateMode('grid_royale')}
                    className={`p-3 rounded-xl border text-left transition ${
                      createMode === 'grid_royale'
                        ? 'bg-cyan-500/15 border-cyan-400 text-cyan-300 shadow-[0_0_15px_rgba(0,240,255,0.2)]'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:bg-slate-800'
                    }`}
                  >
                    <div className="flex items-center gap-2 font-bold text-sm text-white mb-1">
                      <Swords className="w-4 h-4 text-cyan-400" />
                      Grid Royale
                    </div>
                    <p className="text-[11px] text-slate-400">Steer neon light cycles, deploy powerups, avoid trails.</p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setCreateMode('neon_reflex')}
                    className={`p-3 rounded-xl border text-left transition ${
                      createMode === 'neon_reflex'
                        ? 'bg-purple-500/15 border-purple-400 text-purple-300 shadow-[0_0_15px_rgba(168,85,247,0.2)]'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:bg-slate-800'
                    }`}
                  >
                    <div className="flex items-center gap-2 font-bold text-sm text-white mb-1">
                      <Crosshair className="w-4 h-4 text-purple-400" />
                      Target Blitz
                    </div>
                    <p className="text-[11px] text-slate-400">High-speed target accuracy rush with combo multipliers.</p>
                  </button>
                </div>
              </div>

              {/* Max Players & Rounds */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                    Max Pilots (2-8)
                  </label>
                  <select
                    value={createMaxPlayers}
                    onChange={(e) => setCreateMaxPlayers(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-400"
                  >
                    <option value={2}>2 Players (1v1 Duel)</option>
                    <option value={4}>4 Players (Squad)</option>
                    <option value={6}>6 Players (Standard)</option>
                    <option value={8}>8 Players (Full Chaos)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                    Match Rounds
                  </label>
                  <select
                    value={createRounds}
                    onChange={(e) => setCreateRounds(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-400"
                  >
                    <option value={1}>1 Round (Sudden Death)</option>
                    <option value={3}>3 Rounds (Best of 3)</option>
                    <option value={5}>5 Rounds (Tournament)</option>
                  </select>
                </div>
              </div>

              {/* Bot Fill & Private Options */}
              <div className="space-y-2 pt-1">
                <label className="flex items-center gap-2.5 cursor-pointer text-sm text-slate-200">
                  <input
                    type="checkbox"
                    checked={createBotFill}
                    onChange={(e) => setCreateBotFill(e.target.checked)}
                    className="rounded bg-slate-950 border-slate-700 text-cyan-500 focus:ring-cyan-400 w-4 h-4"
                  />
                  <span>Auto-fill empty slots with smart AI bots</span>
                </label>

                <label className="flex items-center gap-2.5 cursor-pointer text-sm text-slate-200">
                  <input
                    type="checkbox"
                    checked={createIsPrivate}
                    onChange={(e) => setCreateIsPrivate(e.target.checked)}
                    className="rounded bg-slate-950 border-slate-700 text-cyan-500 focus:ring-cyan-400 w-4 h-4"
                  />
                  <span>Private Lobby (Requires password)</span>
                </label>
              </div>

              {createIsPrivate && (
                <div>
                  <input
                    type="password"
                    placeholder="Enter lobby password..."
                    value={createPassword}
                    onChange={(e) => setCreatePassword(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-2 text-sm text-white focus:outline-none focus:border-cyan-400"
                  />
                </div>
              )}

              {/* Modal Buttons */}
              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="flex-1 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold rounded-xl text-sm transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-bold rounded-xl text-sm shadow-[0_0_20px_rgba(0,240,255,0.3)] transition"
                >
                  Create & Launch
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Password Prompt Modal */}
      {passwordPromptLobbyId && (
        <div id="password-prompt-modal" className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm bg-slate-900 border border-amber-500/30 rounded-2xl p-6 shadow-xl text-slate-100">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400">
                <Lock className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">Private Arena</h3>
                <p className="text-xs text-slate-400">Enter password to join room</p>
              </div>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                onJoinLobby(passwordPromptLobbyId, enteredPassword);
                setPasswordPromptLobbyId(null);
              }}
              className="space-y-4"
            >
              <input
                type="password"
                autoFocus
                placeholder="Passcode..."
                value={enteredPassword}
                onChange={(e) => setEnteredPassword(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-2 text-sm text-white focus:outline-none focus:border-amber-400"
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setPasswordPromptLobbyId(null)}
                  className="flex-1 py-2 bg-slate-800 text-slate-300 rounded-xl text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-xl text-xs font-bold"
                >
                  Unlock & Join
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
