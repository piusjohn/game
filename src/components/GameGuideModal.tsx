import React from 'react';
import { X, Swords, Crosshair, Zap, Shield, Sparkles, HelpCircle, Gamepad } from 'lucide-react';
import { sound } from '../services/sound';

interface GameGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const GameGuideModal: React.FC<GameGuideModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div id="guide-modal-backdrop" className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div
        id="guide-modal-card"
        className="w-full max-w-2xl max-h-[85vh] overflow-y-auto bg-slate-900 border border-cyan-500/30 rounded-2xl p-6 shadow-[0_0_40px_rgba(0,240,255,0.15)] text-slate-100 relative space-y-6"
      >
        <button
          onClick={() => {
            sound.playClick();
            onClose();
          }}
          className="absolute top-4 right-4 text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-purple-500/20 border border-purple-400/40 flex items-center justify-center text-purple-400">
            <HelpCircle className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-xl font-bold tracking-wide text-white">Pilot Flight Manual</h2>
            <p className="text-xs text-slate-400">Rules, Power-Ups, and Tactical Advice</p>
          </div>
        </div>

        {/* Game Modes Section */}
        <div className="space-y-3">
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
            <Gamepad className="w-4 h-4 text-cyan-400" />
            Arena Game Modes
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="bg-slate-950/80 border border-cyan-500/30 rounded-xl p-4 space-y-2">
              <div className="flex items-center gap-2 text-cyan-300 font-bold text-sm">
                <Swords className="w-4 h-4" />
                Grid Royale
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                Steer your neon light-cycle at high speeds. Your glowing light-ribbon is lethal — force opponents to crash into your trail or border walls while collecting powerups!
              </p>
            </div>

            <div className="bg-slate-950/80 border border-purple-500/30 rounded-xl p-4 space-y-2">
              <div className="flex items-center gap-2 text-purple-300 font-bold text-sm">
                <Crosshair className="w-4 h-4" />
                Target Blitz
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                High-octane reflex rush! Click or tap moving target spheres before they bounce away. Strike Golden Targets for +350 pts, but beware hazardous Red Bombs!
              </p>
            </div>
          </div>
        </div>

        {/* Power-Ups Grid */}
        <div className="space-y-3">
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
            <Zap className="w-4 h-4 text-amber-400" />
            Tactical Power-Ups
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
            <div className="flex items-center gap-3 bg-slate-950 p-2.5 rounded-xl border border-slate-800">
              <div className="w-8 h-8 rounded-lg bg-cyan-500/20 text-cyan-300 flex items-center justify-center text-base font-bold">
                ⚡
              </div>
              <div>
                <span className="font-bold text-white block">Hyper Boost</span>
                <span className="text-slate-400 text-[11px]">Increases max velocity by +65% for 4.5 seconds.</span>
              </div>
            </div>

            <div className="flex items-center gap-3 bg-slate-950 p-2.5 rounded-xl border border-slate-800">
              <div className="w-8 h-8 rounded-lg bg-emerald-500/20 text-emerald-300 flex items-center justify-center text-base font-bold">
                🛡️
              </div>
              <div>
                <span className="font-bold text-white block">Energy Shield</span>
                <span className="text-slate-400 text-[11px]">Absorbs one lethal trail collision and grants 1s shield.</span>
              </div>
            </div>

            <div className="flex items-center gap-3 bg-slate-950 p-2.5 rounded-xl border border-slate-800">
              <div className="w-8 h-8 rounded-lg bg-purple-500/20 text-purple-300 flex items-center justify-center text-base font-bold">
                ❄️
              </div>
              <div>
                <span className="font-bold text-white block">EMP Freeze Pulse</span>
                <span className="text-slate-400 text-[11px]">Disrupts and slows all opposing pilots for 3.5 seconds.</span>
              </div>
            </div>

            <div className="flex items-center gap-3 bg-slate-950 p-2.5 rounded-xl border border-slate-800">
              <div className="w-8 h-8 rounded-lg bg-rose-500/20 text-rose-300 flex items-center justify-center text-base font-bold">
                💥
              </div>
              <div>
                <span className="font-bold text-white block">Laser Beam</span>
                <span className="text-slate-400 text-[11px]">Fires forward beam disintegrating all obstacle trails ahead.</span>
              </div>
            </div>
          </div>
        </div>

        {/* Controls Info */}
        <div className="space-y-2 bg-slate-950/80 p-4 rounded-xl border border-slate-800 text-xs">
          <h4 className="font-bold text-white uppercase">Controls</h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-slate-300 font-mono text-[11px]">
            <div>• <kbd className="text-cyan-300">A / D</kbd> or <kbd className="text-cyan-300">◄ / ►</kbd> : Steer Ship</div>
            <div>• <kbd className="text-cyan-300">SPACE</kbd> or <kbd className="text-cyan-300">W</kbd> : Hyper Boost</div>
            <div>• Mobile : On-screen touch arrows + Boost button</div>
            <div>• Target Blitz : Direct Click/Tap on targets</div>
          </div>
        </div>

        <button
          onClick={() => {
            sound.playClick();
            onClose();
          }}
          className="w-full py-2.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold rounded-xl text-sm transition"
        >
          Got It, Ready to Battle!
        </button>
      </div>
    </div>
  );
};
