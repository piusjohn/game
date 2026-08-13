import React from 'react';
import {
  Gamepad2,
  Trophy,
  HelpCircle,
  Volume2,
  VolumeX,
  Radio,
  Zap,
  Swords,
} from 'lucide-react';
import { GuestProfile } from '../types';
import { sound } from '../services/sound';

interface NavbarProps {
  currentTab: 'lobbies' | 'arena' | 'leaderboard' | 'guide';
  onSelectTab: (tab: 'lobbies' | 'arena' | 'leaderboard' | 'guide') => void;
  isInLobbyOrGame: boolean;
  profile: GuestProfile;
  onOpenProfile: () => void;
  isMuted: boolean;
  onToggleMute: () => void;
  isConnected: boolean;
  ping: number;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentTab,
  onSelectTab,
  isInLobbyOrGame,
  profile,
  onOpenProfile,
  isMuted,
  onToggleMute,
  isConnected,
  ping,
}) => {
  return (
    <header className="sticky top-0 z-40 w-full bg-slate-950/90 border-b border-cyan-500/20 backdrop-blur-md px-4 lg:px-8 py-3 transition-colors">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
        {/* Brand Logo */}
        <div
          id="app-logo"
          onClick={() => {
            sound.playClick();
            onSelectTab('lobbies');
          }}
          className="flex items-center gap-3 cursor-pointer group"
        >
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-400 to-blue-600 p-0.5 shadow-[0_0_20px_rgba(0,240,255,0.4)] group-hover:scale-105 transition">
            <div className="w-full h-full bg-slate-950 rounded-[10px] flex items-center justify-center text-cyan-400">
              <Gamepad2 className="w-5 h-5 group-hover:rotate-12 transition-transform" />
            </div>
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-extrabold tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-teal-300 to-blue-500 text-lg">
                NEON CLASH
              </span>
              <span className="text-[10px] uppercase font-bold tracking-widest px-1.5 py-0.5 rounded bg-cyan-500/10 border border-cyan-500/30 text-cyan-300">
                LIVE
              </span>
            </div>
            <p className="text-[11px] text-slate-400 font-mono hidden sm:block">Multiplayer Battle Arena</p>
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav className="flex items-center gap-1 sm:gap-2">
          <button
            id="nav-lobbies-btn"
            onClick={() => {
              sound.playClick();
              onSelectTab('lobbies');
            }}
            className={`flex items-center gap-2 px-3 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
              currentTab === 'lobbies'
                ? 'bg-cyan-500/15 text-cyan-400 border border-cyan-500/40 shadow-[0_0_15px_rgba(0,240,255,0.2)]'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900 border border-transparent'
            }`}
          >
            <Radio className="w-4 h-4" />
            <span>Lobbies</span>
          </button>

          {isInLobbyOrGame && (
            <button
              id="nav-arena-btn"
              onClick={() => {
                sound.playClick();
                onSelectTab('arena');
              }}
              className={`flex items-center gap-2 px-3 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all animate-pulse ${
                currentTab === 'arena'
                  ? 'bg-rose-500/20 text-rose-400 border border-rose-500/40 shadow-[0_0_15px_rgba(244,63,94,0.3)]'
                  : 'text-rose-400/90 hover:text-rose-300 hover:bg-rose-950/30 border border-rose-500/20'
              }`}
            >
              <Swords className="w-4 h-4" />
              <span>Active Arena</span>
            </button>
          )}

          <button
            id="nav-leaderboard-btn"
            onClick={() => {
              sound.playClick();
              onSelectTab('leaderboard');
            }}
            className={`flex items-center gap-2 px-3 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
              currentTab === 'leaderboard'
                ? 'bg-amber-500/15 text-amber-400 border border-amber-500/40 shadow-[0_0_15px_rgba(245,158,11,0.2)]'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900 border border-transparent'
            }`}
          >
            <Trophy className="w-4 h-4" />
            <span className="hidden sm:inline">Global</span> Leaderboard
          </button>

          <button
            id="nav-guide-btn"
            onClick={() => {
              sound.playClick();
              onSelectTab('guide');
            }}
            className={`p-2 rounded-xl text-xs font-semibold transition-all ${
              currentTab === 'guide'
                ? 'bg-purple-500/15 text-purple-400 border border-purple-500/40'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900 border border-transparent'
            }`}
            title="How to Play & Game Modes"
          >
            <HelpCircle className="w-4 h-4" />
          </button>
        </nav>

        {/* Right Section: Ping + Sound + Profile */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Real-time Ping Indicator */}
          <div
            id="ping-indicator"
            className="hidden md:flex items-center gap-1.5 px-2.5 py-1.5 bg-slate-900/90 border border-slate-800 rounded-lg text-[11px] font-mono"
            title={isConnected ? `Ping: ${ping}ms` : 'Connecting to Server...'}
          >
            <span
              className={`w-2 h-2 rounded-full ${
                !isConnected
                  ? 'bg-rose-500 animate-ping'
                  : ping < 60
                  ? 'bg-emerald-400'
                  : ping < 150
                  ? 'bg-amber-400'
                  : 'bg-rose-400'
              }`}
            />
            <span className="text-slate-300">{isConnected ? `${ping}ms` : 'Offline'}</span>
          </div>

          {/* Sound Toggle */}
          <button
            id="sound-toggle-btn"
            onClick={() => {
              onToggleMute();
            }}
            className="p-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-cyan-400 transition"
            title={isMuted ? 'Unmute Audio SFX' : 'Mute Audio SFX'}
          >
            {isMuted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-cyan-400" />}
          </button>

          {/* Guest Profile Chip */}
          <button
            id="profile-chip-btn"
            onClick={() => {
              sound.playClick();
              onOpenProfile();
            }}
            className="flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-cyan-500/50 transition group"
            title="Edit Guest Pilot Profile"
          >
            <div
              className="w-7 h-7 rounded-lg flex items-center justify-center text-sm shadow-md border"
              style={{
                backgroundColor: `${profile.color}20`,
                borderColor: profile.color,
              }}
            >
              {profile.avatar}
            </div>
            <div className="text-left hidden sm:block">
              <p className="text-xs font-bold text-slate-100 group-hover:text-cyan-400 transition truncate max-w-[90px]">
                {profile.name}
              </p>
              <p className="text-[10px] text-slate-400 font-mono">Guest Pilot</p>
            </div>
          </button>
        </div>
      </div>
    </header>
  );
};
