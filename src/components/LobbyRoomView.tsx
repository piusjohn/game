import React, { useState, useEffect, useRef } from 'react';
import {
  Users,
  Crown,
  Bot,
  Play,
  CheckCircle2,
  Circle,
  Copy,
  Check,
  LogOut,
  Send,
  Plus,
  Trash2,
  Swords,
  Crosshair,
  Shield,
  Zap,
} from 'lucide-react';
import { ChatMessage, GameMode, GuestProfile, LobbyPlayer, LobbyRoom, PlayerColor } from '../types';
import { sound } from '../services/sound';

interface LobbyRoomViewProps {
  lobby: LobbyRoom;
  chatMessages: ChatMessage[];
  currentProfile: GuestProfile;
  onLeaveLobby: () => void;
  onToggleReady: () => void;
  onStartGame: () => void;
  onAddBot: () => void;
  onRemoveBot: (botId?: string) => void;
  onUpdateSettings: (settings: Partial<LobbyRoom>) => void;
  onSendMessage: (text: string, emote?: string) => void;
  onSelectColor: (color: PlayerColor) => void;
}

const COLORS: PlayerColor[] = ['#00F0FF', '#FF0055', '#00FF66', '#FFE600', '#BD00FF', '#FF8800'];
const QUICK_EMOTES = ['⚡', '🔥', '👑', '💀', '🛡️', '🎯', '🚀', '😎'];

export const LobbyRoomView: React.FC<LobbyRoomViewProps> = ({
  lobby,
  chatMessages,
  currentProfile,
  onLeaveLobby,
  onToggleReady,
  onStartGame,
  onAddBot,
  onRemoveBot,
  onUpdateSettings,
  onSendMessage,
  onSelectColor,
}) => {
  const [chatInput, setChatInput] = useState('');
  const [copied, setCopied] = useState(false);
  const chatBottomRef = useRef<HTMLDivElement>(null);

  const me = lobby.players.find((p) => p.id === currentProfile.id);
  const isHost = me?.isHost || lobby.hostId === currentProfile.id;
  const allReady = lobby.players.length >= 1 && lobby.players.every((p) => p.isReady);

  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  const handleCopyLink = () => {
    sound.playClick();
    navigator.clipboard.writeText(`${window.location.origin}?room=${lobby.id}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    sound.playClick();
    onSendMessage(chatInput.trim());
    setChatInput('');
  };

  const handleEmoteClick = (emote: string) => {
    sound.playClick();
    onSendMessage('', emote);
  };

  // Build slots array matching maxPlayers
  const slots: (LobbyPlayer | null)[] = [];
  for (let i = 0; i < lobby.maxPlayers; i++) {
    slots.push(lobby.players[i] || null);
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900/90 border border-cyan-500/30 rounded-2xl p-5 shadow-[0_0_30px_rgba(0,240,255,0.1)]">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-cyan-500/20 border border-cyan-400/40 flex items-center justify-center text-cyan-400">
            {lobby.mode === 'grid_royale' ? <Swords className="w-6 h-6" /> : <Crosshair className="w-6 h-6" />}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-black text-white">{lobby.name}</h1>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider border ${
                  lobby.mode === 'grid_royale'
                    ? 'bg-cyan-500/15 border-cyan-500/40 text-cyan-300'
                    : 'bg-purple-500/15 border-purple-500/40 text-purple-300'
                }`}
              >
                {lobby.mode === 'grid_royale' ? 'Grid Royale' : 'Target Blitz'}
              </span>
            </div>
            <p className="text-xs text-slate-400 font-mono mt-0.5">
              Room ID: <span className="text-slate-300 font-semibold">{lobby.id}</span> • Best of {lobby.totalRounds} Rounds
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Share Code Button */}
          <button
            id="copy-room-link-btn"
            onClick={handleCopyLink}
            className="flex items-center gap-1.5 px-3 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 hover:text-white rounded-xl text-xs font-semibold transition"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? 'Link Copied!' : 'Invite Code'}</span>
          </button>

          {/* Leave Button */}
          <button
            id="leave-lobby-btn"
            onClick={() => {
              sound.playClick();
              onLeaveLobby();
            }}
            className="flex items-center gap-1.5 px-3 py-2 bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 rounded-xl text-xs font-semibold transition"
          >
            <LogOut className="w-4 h-4" />
            <span>Leave</span>
          </button>
        </div>
      </div>

      {/* Main Grid: Slots & Match Config / Chat */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Player Slots & Settings (8 cols) */}
        <div className="lg:col-span-8 space-y-6">
          {/* Player Roster Grid */}
          <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-cyan-400" />
                <h2 className="text-sm font-bold text-white uppercase tracking-wider">
                  Pilot Slots ({lobby.players.length} / {lobby.maxPlayers})
                </h2>
              </div>

              {isHost && lobby.players.length < lobby.maxPlayers && (
                <button
                  id="add-bot-btn"
                  onClick={() => {
                    sound.playClick();
                    onAddBot();
                  }}
                  className="flex items-center gap-1 px-3 py-1 bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/30 text-cyan-300 rounded-lg text-xs font-bold transition"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <Bot className="w-3.5 h-3.5" />
                  <span>Add AI Bot</span>
                </button>
              )}
            </div>

            {/* Slots Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {slots.map((player, idx) => {
                if (!player) {
                  return (
                    <div
                      key={`empty-${idx}`}
                      className="border border-dashed border-slate-800 rounded-xl p-4 flex items-center justify-between text-slate-500 bg-slate-950/30"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center text-xs font-mono">
                          #{idx + 1}
                        </div>
                        <span className="text-xs font-medium">Empty Slot</span>
                      </div>

                      {isHost && (
                        <button
                          onClick={() => {
                            sound.playClick();
                            onAddBot();
                          }}
                          className="text-xs text-cyan-400 hover:text-cyan-300 font-semibold p-1 hover:bg-slate-800 rounded transition"
                        >
                          + Bot
                        </button>
                      )}
                    </div>
                  );
                }

                const isMe = player.id === currentProfile.id;

                return (
                  <div
                    key={player.id}
                    id={`player-slot-${player.id}`}
                    className={`rounded-xl p-4 border transition-all flex items-center justify-between ${
                      isMe
                        ? 'bg-slate-900 border-cyan-500/50 shadow-[0_0_15px_rgba(0,240,255,0.15)]'
                        : 'bg-slate-950/80 border-slate-800'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      {/* Avatar */}
                      <div
                        className="w-11 h-11 rounded-xl flex items-center justify-center text-xl shadow-md border-2 relative"
                        style={{
                          backgroundColor: `${player.color}20`,
                          borderColor: player.color,
                        }}
                      >
                        {player.avatar}
                        {player.isHost && (
                          <span className="absolute -top-1.5 -right-1.5 p-0.5 rounded-full bg-amber-500 text-slate-950">
                            <Crown className="w-3 h-3 fill-slate-950" />
                          </span>
                        )}
                      </div>

                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="text-sm font-bold text-white truncate max-w-[110px]">
                            {player.name}
                          </span>
                          {isMe && (
                            <span className="text-[10px] bg-cyan-500/20 text-cyan-300 px-1 rounded font-bold">
                              YOU
                            </span>
                          )}
                          {player.isBot && (
                            <span className="text-[10px] bg-slate-800 text-slate-400 px-1 rounded flex items-center gap-0.5">
                              <Bot className="w-2.5 h-2.5" /> AI
                            </span>
                          )}
                        </div>

                        {/* Color Selector for Self */}
                        {isMe ? (
                          <div className="flex items-center gap-1 mt-1.5">
                            {COLORS.map((c) => (
                              <button
                                key={c}
                                type="button"
                                onClick={() => {
                                  sound.playClick();
                                  onSelectColor(c);
                                }}
                                className={`w-4 h-4 rounded-full transition-transform ${
                                  player.color === c ? 'scale-125 ring-1 ring-white' : 'opacity-60 hover:opacity-100'
                                }`}
                                style={{ backgroundColor: c }}
                              />
                            ))}
                          </div>
                        ) : (
                          <p className="text-[11px] text-slate-400 font-mono mt-0.5">
                            Ping: {player.ping}ms
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Ready state / kick bot */}
                    <div className="flex items-center gap-2">
                      <span
                        className={`flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-lg ${
                          player.isReady
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                            : 'bg-slate-800 text-slate-400 border border-slate-700'
                        }`}
                      >
                        {player.isReady ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Circle className="w-3.5 h-3.5" />}
                        <span>{player.isReady ? 'READY' : 'WAITING'}</span>
                      </span>

                      {isHost && player.isBot && (
                        <button
                          onClick={() => {
                            sound.playClick();
                            onRemoveBot(player.id);
                          }}
                          className="p-1.5 text-slate-500 hover:text-rose-400 rounded hover:bg-slate-800 transition"
                          title="Remove Bot"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Host Controls & Arena Settings */}
          {isHost && (
            <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 space-y-4">
              <div className="flex items-center gap-2">
                <Crown className="w-4 h-4 text-amber-400" />
                <h3 className="text-sm font-bold text-white uppercase tracking-wider">Host Arena Settings</h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Game Mode</label>
                  <select
                    value={lobby.mode}
                    onChange={(e) => onUpdateSettings({ mode: e.target.value as GameMode })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-400"
                  >
                    <option value="grid_royale">Grid Royale</option>
                    <option value="neon_reflex">Target Blitz</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Rounds to Win</label>
                  <select
                    value={lobby.totalRounds}
                    onChange={(e) => onUpdateSettings({ totalRounds: Number(e.target.value) })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-400"
                  >
                    <option value={1}>1 Round (Fast)</option>
                    <option value={3}>3 Rounds (Best of 3)</option>
                    <option value={5}>5 Rounds (Match)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Bot Fill</label>
                  <select
                    value={lobby.botFill ? 'true' : 'false'}
                    onChange={(e) => onUpdateSettings({ botFill: e.target.value === 'true' })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-400"
                  >
                    <option value="true">Enabled (Auto-Bot)</option>
                    <option value="false">Disabled (Humans Only)</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* Action CTAs: Ready Toggle + Start Match */}
          <div className="flex flex-col sm:flex-row items-stretch gap-3">
            <button
              id="ready-toggle-btn"
              onClick={() => {
                sound.playClick();
                onToggleReady();
              }}
              className={`flex-1 py-4 rounded-xl font-black text-sm uppercase tracking-wider transition-all flex items-center justify-center gap-2 ${
                me?.isReady
                  ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-[0_0_25px_rgba(16,185,129,0.4)]'
                  : 'bg-slate-800 hover:bg-slate-700 border border-cyan-500/40 text-cyan-300 shadow-[0_0_15px_rgba(0,240,255,0.15)]'
              }`}
            >
              <CheckCircle2 className="w-5 h-5" />
              <span>{me?.isReady ? 'READY TO BATTLE (CLICK TO UNREADY)' : 'PRESS TO GET READY'}</span>
            </button>

            {isHost && (
              <button
                id="start-match-btn"
                onClick={() => {
                  sound.playClick();
                  onStartGame();
                }}
                className={`px-8 py-4 rounded-xl font-black text-sm uppercase tracking-wider flex items-center justify-center gap-2 transition-all ${
                  allReady
                    ? 'bg-gradient-to-r from-cyan-400 to-blue-500 hover:from-cyan-300 hover:to-blue-400 text-slate-950 shadow-[0_0_30px_rgba(0,240,255,0.5)] animate-bounce'
                    : 'bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/40 text-cyan-300'
                }`}
              >
                <Play className="w-5 h-5 fill-current" />
                <span>START MATCH</span>
              </button>
            )}
          </div>
        </div>

        {/* Right Column: Live Room Chat (4 cols) */}
        <div className="lg:col-span-4 flex flex-col h-[520px] bg-slate-900/80 border border-slate-800 rounded-2xl p-4">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-800">
            <Zap className="w-4 h-4 text-cyan-400" />
            <h3 className="text-sm font-bold text-white uppercase tracking-wider">Lobby Radio Comms</h3>
          </div>

          {/* Chat Messages Stream */}
          <div className="flex-1 overflow-y-auto space-y-2.5 py-3 pr-1 text-xs">
            {chatMessages.length === 0 ? (
              <p className="text-slate-500 text-center py-8">No messages yet. Send a greeting or emote!</p>
            ) : (
              chatMessages.map((msg) => (
                <div
                  key={msg.id}
                  className={`p-2 rounded-xl transition ${
                    msg.isSystem ? 'bg-cyan-950/30 border border-cyan-500/20 text-cyan-300 text-[11px]' : 'bg-slate-950/70 border border-slate-800/80'
                  }`}
                >
                  {!msg.isSystem && (
                    <div className="flex items-center gap-1.5 mb-1">
                      <span>{msg.senderAvatar}</span>
                      <span className="font-bold" style={{ color: msg.senderColor }}>
                        {msg.senderName}
                      </span>
                    </div>
                  )}
                  {msg.emote && <div className="text-2xl my-1">{msg.emote}</div>}
                  {msg.text && <p className="text-slate-200 leading-relaxed break-words">{msg.text}</p>}
                </div>
              ))
            )}
            <div ref={chatBottomRef} />
          </div>

          {/* Quick Emote Bar */}
          <div className="flex items-center justify-between gap-1 py-2 border-t border-slate-800">
            {QUICK_EMOTES.map((emoji) => (
              <button
                key={emoji}
                type="button"
                onClick={() => handleEmoteClick(emoji)}
                className="w-8 h-8 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-800 text-sm flex items-center justify-center hover:scale-110 transition"
              >
                {emoji}
              </button>
            ))}
          </div>

          {/* Chat Form */}
          <form onSubmit={handleSendChat} className="flex gap-2 pt-2">
            <input
              type="text"
              maxLength={100}
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Send message..."
              className="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-400"
            />
            <button
              type="submit"
              className="p-2 bg-cyan-500 hover:bg-cyan-400 text-slate-950 rounded-xl transition font-bold"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
