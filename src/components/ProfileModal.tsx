import React, { useState } from 'react';
import { X, Shuffle, Check, Sparkles } from 'lucide-react';
import { GuestProfile, PlayerColor } from '../types';
import { sound } from '../services/sound';

interface ProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  profile: GuestProfile;
  onSave: (updated: Partial<GuestProfile>) => void;
}

const AVATARS = ['⚡', '👾', '👻', '⚔️', '🚀', '🤖', '🛸', '🔥', '👑', '🎯', '🐱', '🌀'];
const COLORS: { color: PlayerColor; label: string }[] = [
  { color: '#00F0FF', label: 'Cyan Pulse' },
  { color: '#FF0055', label: 'Neon Crimson' },
  { color: '#00FF66', label: 'Cyber Emerald' },
  { color: '#FFE600', label: 'Solar Yellow' },
  { color: '#BD00FF', label: 'Hyper Violet' },
  { color: '#FF8800', label: 'Plasma Orange' },
];

const RANDOM_NAMES = [
  'VortexRider',
  'CyberPhantom',
  'PulseSurge',
  'NovaBlade',
  'ShadowDrift',
  'HyperValkyrie',
  'GridMaster',
  'ZeroGlitch',
  'ArcReactor',
  'LaserFang',
  'QuantumDash',
  'TitanAero',
];

export const ProfileModal: React.FC<ProfileModalProps> = ({ isOpen, onClose, profile, onSave }) => {
  const [name, setName] = useState(profile.name);
  const [avatar, setAvatar] = useState(profile.avatar);
  const [color, setColor] = useState<PlayerColor>(profile.color);

  if (!isOpen) return null;

  const handleRandomizeName = () => {
    sound.playClick();
    const random = RANDOM_NAMES[Math.floor(Math.random() * RANDOM_NAMES.length)];
    const num = Math.floor(10 + Math.random() * 89);
    setName(`${random}_${num}`);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    sound.playClick();
    const cleanName = name.trim() || `Rider_${Math.floor(100 + Math.random() * 900)}`;
    onSave({ name: cleanName, avatar, color });
    onClose();
  };

  return (
    <div id="profile-modal-backdrop" className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div
        id="profile-modal-card"
        className="w-full max-w-md bg-slate-900 border border-cyan-500/30 rounded-2xl p-6 shadow-[0_0_40px_rgba(0,240,255,0.15)] text-slate-100 relative"
      >
        <button
          id="close-profile-modal-btn"
          onClick={() => {
            sound.playClick();
            onClose();
          }}
          className="absolute top-4 right-4 text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-xl bg-cyan-500/20 border border-cyan-400/40 flex items-center justify-center text-cyan-400">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-xl font-bold tracking-wide text-white">Guest Battle Pass</h2>
            <p className="text-xs text-slate-400">No login required — your profile syncs instantly</p>
          </div>
        </div>

        <form onSubmit={handleSave} className="space-y-5">
          {/* Avatar & Color Preview */}
          <div className="flex items-center justify-center p-4 bg-slate-950/60 rounded-xl border border-slate-800">
            <div className="flex flex-col items-center gap-2">
              <div
                className="w-20 h-20 rounded-2xl flex items-center justify-center text-4xl shadow-lg transition-transform duration-300 transform hover:scale-105 border-2"
                style={{
                  backgroundColor: `${color}15`,
                  borderColor: color,
                  boxShadow: `0 0 25px ${color}40`,
                }}
              >
                {avatar}
              </div>
              <span className="text-sm font-semibold text-white tracking-wide">{name || 'Unnamed Rider'}</span>
            </div>
          </div>

          {/* Nickname Input */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
              Battle Call-Sign
            </label>
            <div className="flex gap-2">
              <input
                id="profile-name-input"
                type="text"
                maxLength={18}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter pilot name..."
                className="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400"
              />
              <button
                id="random-name-btn"
                type="button"
                onClick={handleRandomizeName}
                title="Random Name"
                className="px-3 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-xl text-slate-300 hover:text-white transition flex items-center justify-center"
              >
                <Shuffle className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Avatar Selector */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
              Select Avatar
            </label>
            <div className="grid grid-cols-6 gap-2">
              {AVATARS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setAvatar(emoji);
                  }}
                  className={`h-11 rounded-xl flex items-center justify-center text-xl transition-all ${
                    avatar === emoji
                      ? 'bg-slate-800 border-2 border-cyan-400 scale-105 shadow-[0_0_12px_rgba(0,240,255,0.4)]'
                      : 'bg-slate-950/80 border border-slate-800 hover:bg-slate-800/80'
                  }`}
                >
                  {emoji}
                </button>
              ))}
            </div>
          </div>

          {/* Color Selector */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
              Signature Neon Color
            </label>
            <div className="grid grid-cols-6 gap-2">
              {COLORS.map(({ color: c, label }) => (
                <button
                  key={c}
                  type="button"
                  title={label}
                  onClick={() => {
                    sound.playClick();
                    setColor(c);
                  }}
                  className={`h-9 rounded-xl flex items-center justify-center transition-all ${
                    color === c ? 'ring-2 ring-white scale-110 shadow-lg' : 'opacity-70 hover:opacity-100'
                  }`}
                  style={{ backgroundColor: c }}
                >
                  {color === c && <Check className="w-4 h-4 text-black font-bold" />}
                </button>
              ))}
            </div>
          </div>

          {/* Save Action */}
          <div className="flex gap-3 pt-2">
            <button
              id="cancel-profile-btn"
              type="button"
              onClick={() => {
                sound.playClick();
                onClose();
              }}
              className="flex-1 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium rounded-xl text-sm transition"
            >
              Cancel
            </button>
            <button
              id="save-profile-btn"
              type="submit"
              className="flex-1 py-2.5 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-bold rounded-xl text-sm shadow-[0_0_20px_rgba(0,240,255,0.3)] transition"
            >
              Save Profile
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
