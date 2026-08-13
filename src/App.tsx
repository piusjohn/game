/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { Navbar } from './components/Navbar';
import { LobbyList } from './components/LobbyList';
import { LobbyRoomView } from './components/LobbyRoomView';
import { GameArena } from './components/GameArena';
import { LeaderboardView } from './components/LeaderboardView';
import { ProfileModal } from './components/ProfileModal';
import { GameGuideModal } from './components/GameGuideModal';
import { socket } from './services/socket';
import { sound } from './services/sound';
import {
  ChatMessage,
  ClientInputMessage,
  GameEvent,
  GameMode,
  GameSnapshot,
  GuestProfile,
  LeaderboardEntry,
  LobbyRoom,
  LobbySummary,
  PlayerColor,
} from './types';

export default function App() {
  // Navigation & modals
  const [currentTab, setCurrentTab] = useState<'lobbies' | 'arena' | 'leaderboard' | 'guide'>('lobbies');
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [isGuideModalOpen, setIsGuideModalOpen] = useState(false);
  const [isMuted, setIsMuted] = useState(sound.isMuted());
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Connection & Profile
  const [isConnected, setIsConnected] = useState(socket.isConnected);
  const [ping, setPing] = useState(socket.ping);
  const [profile, setProfile] = useState<GuestProfile>(() => {
    const saved = socket.getSavedProfile();
    return {
      id: saved?.id || `guest_${Math.random().toString(36).substring(2, 9)}`,
      name: saved?.name || `Rider_${Math.floor(100 + Math.random() * 900)}`,
      avatar: saved?.avatar || '⚡',
      color: saved?.color || '#00F0FF',
      createdAt: saved?.createdAt || Date.now(),
    };
  });

  // Real-time server state
  const [lobbies, setLobbies] = useState<LobbySummary[]>([]);
  const [currentLobby, setCurrentLobby] = useState<LobbyRoom | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [gameSnapshot, setGameSnapshot] = useState<GameSnapshot | null>(null);
  const [gameEvents, setGameEvents] = useState<GameEvent[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);

  // Setup WebSocket listeners
  useEffect(() => {
    const unsubConn = socket.on('connection_change', ({ isConnected: conn }) => {
      setIsConnected(conn);
    });

    const unsubPing = socket.on('ping', (p) => {
      setPing(p);
    });

    const unsubAuth = socket.on('auth:ack', (data) => {
      if (data?.profile) {
        setProfile((prev) => ({
          ...prev,
          ...data.profile,
        }));
        socket.saveProfile(data.profile);
      }
    });

    const unsubLobbies = socket.on('lobby:list_update', (data) => {
      if (data?.lobbies) {
        setLobbies(data.lobbies);
      }
    });

    const unsubLobbyState = socket.on('lobby:state', (data) => {
      if (data?.lobby) {
        setCurrentLobby(data.lobby);
        if (data.chat) {
          setChatMessages(data.chat);
        }
        setCurrentTab('arena');
      }
    });

    const unsubChat = socket.on('lobby:chat_msg', (msg: ChatMessage) => {
      setChatMessages((prev) => [...prev.slice(-45), msg]);
    });

    const unsubGameTick = socket.on('game:tick', (snap: GameSnapshot) => {
      setGameSnapshot(snap);
      if (snap && snap.state !== 'match_over') {
        setCurrentTab('arena');
      }
    });

    const unsubGameEvent = socket.on('game:event', (ev: GameEvent) => {
      setGameEvents((prev) => [...prev.slice(-30), ev]);
    });

    const unsubLeaderboard = socket.on('leaderboard:data', (data) => {
      if (data?.topPlayers) {
        setLeaderboard(data.topPlayers);
      }
    });

    const unsubError = socket.on('lobby:error', (data) => {
      showToast(data?.message || 'Lobby operation failed');
    });

    // Check URL parameters for direct room join
    const params = new URLSearchParams(window.location.search);
    const directRoom = params.get('room');
    if (directRoom) {
      setTimeout(() => {
        socket.joinLobby(directRoom);
      }, 500);
    }

    return () => {
      unsubConn();
      unsubPing();
      unsubAuth();
      unsubLobbies();
      unsubLobbyState();
      unsubChat();
      unsubGameTick();
      unsubGameEvent();
      unsubLeaderboard();
      unsubError();
    };
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const handleUpdateProfile = (updated: Partial<GuestProfile>) => {
    const next = { ...profile, ...updated };
    setProfile(next);
    socket.saveProfile(next);
    socket.updateProfile(updated);
  };

  const handleToggleMute = () => {
    const nextMuted = sound.toggleMute();
    setIsMuted(nextMuted);
  };

  const handleLeaveLobby = () => {
    socket.leaveLobby();
    setCurrentLobby(null);
    setGameSnapshot(null);
    setGameEvents([]);
    setCurrentTab('lobbies');
    socket.fetchLobbyList();
  };

  const handleSelectTab = (tab: 'lobbies' | 'arena' | 'leaderboard' | 'guide') => {
    if (tab === 'guide') {
      setIsGuideModalOpen(true);
      return;
    }
    setCurrentTab(tab);
    if (tab === 'leaderboard') {
      socket.fetchLeaderboard();
    } else if (tab === 'lobbies') {
      socket.fetchLobbyList();
    }
  };

  const isInLobbyOrGame = !!currentLobby;
  const isGameRunning = currentLobby?.status === 'playing' || !!gameSnapshot;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-cyan-500 selection:text-slate-950">
      {/* Toast Notification Alert */}
      {toastMessage && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-slate-900 border border-rose-500/50 text-rose-300 text-xs font-semibold shadow-2xl animate-bounce">
          {toastMessage}
        </div>
      )}

      {/* Main Top Header */}
      <Navbar
        currentTab={currentTab}
        onSelectTab={handleSelectTab}
        isInLobbyOrGame={isInLobbyOrGame}
        profile={profile}
        onOpenProfile={() => setIsProfileModalOpen(true)}
        isMuted={isMuted}
        onToggleMute={handleToggleMute}
        isConnected={isConnected}
        ping={ping}
      />

      {/* View Switcher */}
      <main className="flex-1">
        {currentTab === 'lobbies' && (
          <LobbyList
            lobbies={lobbies}
            onJoinLobby={(id, pass) => socket.joinLobby(id, pass)}
            onQuickMatch={(mode) => socket.quickMatch(mode)}
            onCreateLobby={(options) => socket.createLobby(options)}
            onRefresh={() => socket.fetchLobbyList()}
          />
        )}

        {currentTab === 'arena' && currentLobby && (
          <>
            {isGameRunning ? (
              <GameArena
                lobby={currentLobby}
                snapshot={gameSnapshot}
                events={gameEvents}
                currentProfile={profile}
                onSendInput={(input: ClientInputMessage) => socket.sendInput(input)}
                onRematch={() => socket.requestRematch()}
                onLeave={handleLeaveLobby}
                onSendEmote={(emote) => socket.sendChatMessage('', emote)}
              />
            ) : (
              <LobbyRoomView
                lobby={currentLobby}
                chatMessages={chatMessages}
                currentProfile={profile}
                onLeaveLobby={handleLeaveLobby}
                onToggleReady={() => socket.toggleReady()}
                onStartGame={() => socket.startGame()}
                onAddBot={() => socket.addBot()}
                onRemoveBot={(id) => socket.removeBot(id)}
                onUpdateSettings={(settings) => socket.updateLobbySettings(settings)}
                onSendMessage={(text, emote) => socket.sendChatMessage(text, emote)}
                onSelectColor={(color: PlayerColor) => handleUpdateProfile({ color })}
              />
            )}
          </>
        )}

        {currentTab === 'arena' && !currentLobby && (
          <div className="max-w-md mx-auto my-16 text-center p-8 bg-slate-900/60 rounded-2xl border border-slate-800 space-y-4">
            <h2 className="text-lg font-bold text-white">No Active Battle Room</h2>
            <p className="text-xs text-slate-400">Join an existing room or create a custom arena from the Lobbies list.</p>
            <button
              onClick={() => {
                sound.playClick();
                setCurrentTab('lobbies');
              }}
              className="px-5 py-2.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold rounded-xl text-xs transition"
            >
              Browse Lobbies
            </button>
          </div>
        )}

        {currentTab === 'leaderboard' && (
          <LeaderboardView
            leaderboard={leaderboard}
            currentProfile={profile}
            onOpenProfile={() => setIsProfileModalOpen(true)}
          />
        )}
      </main>

      {/* Profile Battle Pass Modal */}
      <ProfileModal
        isOpen={isProfileModalOpen}
        onClose={() => setIsProfileModalOpen(false)}
        profile={profile}
        onSave={handleUpdateProfile}
      />

      {/* Pilot Guide & Manual Modal */}
      <GameGuideModal
        isOpen={isGuideModalOpen}
        onClose={() => setIsGuideModalOpen(false)}
      />
    </div>
  );
}
