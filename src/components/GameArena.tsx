import React, { useEffect, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  Trophy,
  Flame,
  Shield,
  Zap,
  RotateCcw,
  LogOut,
  Crosshair,
  Volume2,
  VolumeX,
  Sparkles,
  ArrowLeft,
  ArrowRight,
  Send,
} from 'lucide-react';
import {
  ClientInputMessage,
  GameEvent,
  GameSnapshot,
  GuestProfile,
  LobbyRoom,
  PlayerColor,
  PlayerGameState,
  PowerUp,
  ReflexTarget,
} from '../types';
import { sound } from '../services/sound';
import { ARENA_HEIGHT, ARENA_WIDTH } from '../../server/gameEngine';

interface GameArenaProps {
  lobby: LobbyRoom;
  snapshot: GameSnapshot | null;
  events: GameEvent[];
  currentProfile: GuestProfile;
  onSendInput: (input: ClientInputMessage) => void;
  onRematch: () => void;
  onLeave: () => void;
  onSendEmote: (emote: string) => void;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
}

interface FloatingText {
  id: string;
  x: number;
  y: number;
  text: string;
  color: string;
  alpha: number;
  vy: number;
}

export const GameArena: React.FC<GameArenaProps> = ({
  lobby,
  snapshot,
  events,
  currentProfile,
  onSendInput,
  onRematch,
  onLeave,
  onSendEmote,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Particles and visual FX stored in refs to avoid re-render stutter
  const particlesRef = useRef<Particle[]>([]);
  const floatingTextsRef = useRef<FloatingText[]>([]);
  const screenShakeRef = useRef<number>(0);
  const lastEventCountRef = useRef<number>(0);
  const lastCountdownRef = useRef<number | null>(null);

  // Input states
  const inputSeqRef = useRef<number>(0);
  const steeringRef = useRef<number>(0);
  const isBoostRef = useRef<boolean>(false);

  // Rematch state
  const [rematchRequested, setRematchRequested] = useState(false);

  // Handle countdown sound triggers
  useEffect(() => {
    if (snapshot?.countdown !== undefined) {
      if (snapshot.countdown !== lastCountdownRef.current) {
        if (snapshot.countdown !== null && snapshot.countdown > 0) {
          sound.playCountdownBeep(false);
        } else if (snapshot.countdown === 0 || (lastCountdownRef.current === 1 && snapshot.countdown === null)) {
          sound.playCountdownBeep(true);
        }
        lastCountdownRef.current = snapshot.countdown;
      }
    }
  }, [snapshot?.countdown]);

  // Handle game events for visual FX & sounds
  useEffect(() => {
    if (!events || events.length === lastEventCountRef.current) return;
    const newEvents = events.slice(lastEventCountRef.current);
    lastEventCountRef.current = events.length;

    newEvents.forEach((ev) => {
      if (ev.type === 'death') {
        sound.playExplosion();
        screenShakeRef.current = 14;
        // Spawn death explosion particles
        if (ev.data.x !== undefined && ev.data.y !== undefined) {
          spawnExplosion(ev.data.x, ev.data.y, '#FF0055', 40);
        }
      } else if (ev.type === 'powerup') {
        sound.playPowerUp();
        if (ev.data.x !== undefined && ev.data.y !== undefined) {
          spawnPowerUpParticles(ev.data.x, ev.data.y, '#00F0FF');
        }
      } else if (ev.type === 'laser_blast') {
        sound.playLaser();
        screenShakeRef.current = 6;
      } else if (ev.type === 'target_hit') {
        const isPositive = (ev.data.scoreChange || 0) > 0;
        sound.playTargetHit(isPositive);
        if (ev.data.x !== undefined && ev.data.y !== undefined) {
          spawnFloatingText(
            ev.data.x,
            ev.data.y,
            `${isPositive ? '+' : ''}${ev.data.scoreChange}`,
            isPositive ? '#00FF66' : '#FF0055'
          );
        }
      } else if (ev.type === 'match_win') {
        sound.playVictory();
        confetti({
          particleCount: 120,
          spread: 80,
          origin: { y: 0.6 },
        });
      }
    });
  }, [events]);

  const spawnExplosion = (x: number, y: number, color: string, count: number = 30) => {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 60 + Math.random() * 240;
      particlesRef.current.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: 3 + Math.random() * 5,
        color,
        alpha: 1,
        life: 0,
        maxLife: 0.6 + Math.random() * 0.5,
      });
    }
  };

  const spawnPowerUpParticles = (x: number, y: number, color: string) => {
    for (let i = 0; i < 20; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 40 + Math.random() * 120;
      particlesRef.current.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: 2 + Math.random() * 3,
        color,
        alpha: 1,
        life: 0,
        maxLife: 0.5,
      });
    }
  };

  const spawnFloatingText = (x: number, y: number, text: string, color: string) => {
    floatingTextsRef.current.push({
      id: `ft_${Date.now()}_${Math.random()}`,
      x,
      y,
      text,
      color,
      alpha: 1,
      vy: -60,
    });
  };

  // Keyboard input listeners
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['ArrowLeft', 'KeyA'].includes(e.code)) {
        steeringRef.current = -1;
        sendCurrentInput();
      } else if (['ArrowRight', 'KeyD'].includes(e.code)) {
        steeringRef.current = 1;
        sendCurrentInput();
      } else if (['Space', 'KeyW', 'ArrowUp'].includes(e.code)) {
        isBoostRef.current = true;
        sendCurrentInput();
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (['ArrowLeft', 'KeyA'].includes(e.code) && steeringRef.current === -1) {
        steeringRef.current = 0;
        sendCurrentInput();
      } else if (['ArrowRight', 'KeyD'].includes(e.code) && steeringRef.current === 1) {
        steeringRef.current = 0;
        sendCurrentInput();
      } else if (['Space', 'KeyW', 'ArrowUp'].includes(e.code)) {
        isBoostRef.current = false;
        sendCurrentInput();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  const sendCurrentInput = () => {
    inputSeqRef.current++;
    onSendInput({
      type: 'input',
      steering: steeringRef.current,
      isBoost: isBoostRef.current,
      seq: inputSeqRef.current,
    });
  };

  // Main Canvas Rendering Loop
  useEffect(() => {
    let animationFrameId: number;
    let lastRenderTime = performance.now();

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const render = (time: number) => {
      const dt = Math.min(0.1, (time - lastRenderTime) / 1000);
      lastRenderTime = time;

      // Clear & Background
      ctx.save();
      ctx.fillStyle = '#050711';
      ctx.fillRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);

      // Screen Shake
      if (screenShakeRef.current > 0) {
        const shakeX = (Math.random() - 0.5) * screenShakeRef.current;
        const shakeY = (Math.random() - 0.5) * screenShakeRef.current;
        ctx.translate(shakeX, shakeY);
        screenShakeRef.current = Math.max(0, screenShakeRef.current - dt * 25);
      }

      // Draw Grid Matrix Background
      drawCyberGrid(ctx, time);

      // Draw Outer Boundary with Glow
      drawArenaBoundary(ctx);

      // Draw PowerUps
      if (snapshot?.powerups) {
        snapshot.powerups.forEach((pow) => drawPowerUp(ctx, pow, time));
      }

      // If Reflex Mode, Draw Reflex Targets
      if (snapshot?.mode === 'neon_reflex' && snapshot.reflexTargets) {
        snapshot.reflexTargets.forEach((target) => drawReflexTarget(ctx, target, time));
      }

      // Draw Player Trails & Ships
      if (snapshot?.players) {
        // Draw all trails first
        snapshot.players.forEach((p) => {
          drawPlayerTrail(ctx, p);
        });

        // Draw player heads/ships
        snapshot.players.forEach((p) => {
          drawPlayerShip(ctx, p, time, p.id === currentProfile.id);
        });
      }

      // Update & Draw Particles
      updateAndDrawParticles(ctx, dt);

      // Update & Draw Floating Texts
      updateAndDrawFloatingTexts(ctx, dt);

      ctx.restore();
      animationFrameId = requestAnimationFrame(render);
    };

    animationFrameId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animationFrameId);
  }, [snapshot, currentProfile.id]);

  const drawCyberGrid = (ctx: CanvasRenderingContext2D, time: number) => {
    ctx.save();
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.06)';
    ctx.lineWidth = 1;

    const gridSize = 40;
    ctx.beginPath();
    for (let x = 0; x < ARENA_WIDTH; x += gridSize) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, ARENA_HEIGHT);
    }
    for (let y = 0; y < ARENA_HEIGHT; y += gridSize) {
      ctx.moveTo(0, y);
      ctx.lineTo(ARENA_WIDTH, y);
    }
    ctx.stroke();

    // Subtle moving scanner line
    const scannerY = (time * 0.08) % ARENA_HEIGHT;
    const gradient = ctx.createLinearGradient(0, scannerY - 30, 0, scannerY + 30);
    gradient.addColorStop(0, 'rgba(0, 240, 255, 0)');
    gradient.addColorStop(0.5, 'rgba(0, 240, 255, 0.08)');
    gradient.addColorStop(1, 'rgba(0, 240, 255, 0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, scannerY - 30, ARENA_WIDTH, 60);

    ctx.restore();
  };

  const drawArenaBoundary = (ctx: CanvasRenderingContext2D) => {
    ctx.save();
    ctx.strokeStyle = '#00F0FF';
    ctx.lineWidth = 4;
    ctx.shadowColor = '#00F0FF';
    ctx.shadowBlur = 12;
    ctx.strokeRect(6, 6, ARENA_WIDTH - 12, ARENA_HEIGHT - 12);

    // Hazard corner markings
    ctx.strokeStyle = '#FF0055';
    ctx.lineWidth = 3;
    const cornerSize = 25;

    // Top-Left
    ctx.beginPath();
    ctx.moveTo(12, 12 + cornerSize);
    ctx.lineTo(12, 12);
    ctx.lineTo(12 + cornerSize, 12);
    ctx.stroke();

    // Top-Right
    ctx.beginPath();
    ctx.moveTo(ARENA_WIDTH - 12 - cornerSize, 12);
    ctx.lineTo(ARENA_WIDTH - 12, 12);
    ctx.lineTo(ARENA_WIDTH - 12, 12 + cornerSize);
    ctx.stroke();

    // Bottom-Left
    ctx.beginPath();
    ctx.moveTo(12, ARENA_HEIGHT - 12 - cornerSize);
    ctx.lineTo(12, ARENA_HEIGHT - 12);
    ctx.lineTo(12 + cornerSize, ARENA_HEIGHT - 12);
    ctx.stroke();

    // Bottom-Right
    ctx.beginPath();
    ctx.moveTo(ARENA_WIDTH - 12 - cornerSize, ARENA_HEIGHT - 12);
    ctx.lineTo(ARENA_WIDTH - 12, ARENA_HEIGHT - 12);
    ctx.lineTo(ARENA_WIDTH - 12, ARENA_HEIGHT - 12 - cornerSize);
    ctx.stroke();

    ctx.restore();
  };

  const drawPlayerTrail = (ctx: CanvasRenderingContext2D, player: PlayerGameState) => {
    if (!player.trail || player.trail.length < 2) return;

    ctx.save();
    ctx.strokeStyle = player.color;
    ctx.shadowColor = player.color;
    ctx.shadowBlur = player.isAlive ? 10 : 3;
    ctx.lineWidth = player.isAlive ? 5 : 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.globalAlpha = player.isAlive ? 0.9 : 0.4;

    ctx.beginPath();
    ctx.moveTo(player.trail[0].x, player.trail[0].y);

    for (let i = 1; i < player.trail.length; i++) {
      ctx.lineTo(player.trail[i].x, player.trail[i].y);
    }
    // Connect to current player position if alive
    if (player.isAlive) {
      ctx.lineTo(player.x, player.y);
    }
    ctx.stroke();

    // Core bright white inner ribbon
    if (player.isAlive) {
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.5;
      ctx.shadowBlur = 0;
      ctx.globalAlpha = 0.85;
      ctx.stroke();
    }

    ctx.restore();
  };

  const drawPlayerShip = (
    ctx: CanvasRenderingContext2D,
    player: PlayerGameState,
    time: number,
    isSelf: boolean
  ) => {
    if (!player.isAlive) return;

    ctx.save();
    ctx.translate(player.x, player.y);
    ctx.rotate(player.angle);

    // Directional headlight cone
    const coneGrad = ctx.createRadialGradient(0, 0, 5, 40, 0, 70);
    coneGrad.addColorStop(0, `${player.color}40`);
    coneGrad.addColorStop(1, 'transparent');
    ctx.fillStyle = coneGrad;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 70, -0.35, 0.35);
    ctx.closePath();
    ctx.fill();

    // Invulnerability / Shield Bubble
    const now = Date.now();
    const hasShield = (player.powerups.shieldUntil && player.powerups.shieldUntil > now) || player.isInvulnerable;
    if (hasShield) {
      ctx.strokeStyle = player.isInvulnerable ? '#FFE600' : '#00F0FF';
      ctx.lineWidth = 2;
      ctx.shadowColor = player.isInvulnerable ? '#FFE600' : '#00F0FF';
      ctx.shadowBlur = 15;
      ctx.beginPath();
      ctx.arc(0, 0, 18 + Math.sin(time * 0.01) * 2, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Ship Body (Cyber Arrowhead)
    ctx.fillStyle = '#0F172A';
    ctx.strokeStyle = player.color;
    ctx.lineWidth = 2.5;
    ctx.shadowColor = player.color;
    ctx.shadowBlur = 12;

    ctx.beginPath();
    ctx.moveTo(14, 0); // Nose
    ctx.lineTo(-10, -9); // Left wing
    ctx.lineTo(-6, 0); // Engine indent
    ctx.lineTo(-10, 9); // Right wing
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Cockpit glowing core
    ctx.fillStyle = player.color;
    ctx.beginPath();
    ctx.arc(0, 0, 3, 0, Math.PI * 2);
    ctx.fill();

    // Thruster fire
    const isBoosted = player.speed > 250;
    ctx.fillStyle = isBoosted ? '#FF0055' : '#00F0FF';
    ctx.beginPath();
    ctx.moveTo(-6, -3);
    ctx.lineTo(-14 - Math.random() * (isBoosted ? 12 : 6), 0);
    ctx.lineTo(-6, 3);
    ctx.closePath();
    ctx.fill();

    ctx.restore();

    // Draw Player Name Tag above ship
    ctx.save();
    ctx.font = 'bold 10px monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = isSelf ? '#00F0FF' : '#E2E8F0';
    ctx.shadowColor = '#000000';
    ctx.shadowBlur = 4;
    ctx.fillText(`${player.avatar} ${player.name}`, player.x, player.y - 20);

    if (isSelf) {
      ctx.fillStyle = '#00F0FF';
      ctx.font = 'bold 8px sans-serif';
      ctx.fillText('▲ YOU', player.x, player.y - 30);
    }
    ctx.restore();
  };

  const drawPowerUp = (ctx: CanvasRenderingContext2D, pow: PowerUp, time: number) => {
    ctx.save();
    ctx.translate(pow.x, pow.y);

    const pulse = Math.sin(time * 0.005 + pow.x) * 3;
    const colors: Record<string, string> = {
      boost: '#00F0FF',
      shield: '#00FF66',
      freeze: '#BD00FF',
      laser: '#FF0055',
      eraser: '#FFE600',
    };
    const color = colors[pow.type] || '#00F0FF';

    // Outer glow ring
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.shadowColor = color;
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.arc(0, 0, pow.radius + pulse, 0, Math.PI * 2);
    ctx.stroke();

    // Background orb
    ctx.fillStyle = `${color}25`;
    ctx.beginPath();
    ctx.arc(0, 0, pow.radius, 0, Math.PI * 2);
    ctx.fill();

    // Icon glyph
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const glyphs: Record<string, string> = {
      boost: '⚡',
      shield: '🛡️',
      freeze: '❄️',
      laser: '💥',
      eraser: '🧹',
    };
    ctx.fillText(glyphs[pow.type] || '★', 0, 1);

    ctx.restore();
  };

  const drawReflexTarget = (ctx: CanvasRenderingContext2D, target: ReflexTarget, time: number) => {
    ctx.save();
    ctx.translate(target.x, target.y);

    ctx.strokeStyle = target.color;
    ctx.fillStyle = `${target.color}30`;
    ctx.lineWidth = 3;
    ctx.shadowColor = target.color;
    ctx.shadowBlur = 15;

    ctx.beginPath();
    ctx.arc(0, 0, target.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Inner bulls-eye ring
    ctx.beginPath();
    ctx.arc(0, 0, target.radius * 0.5, 0, Math.PI * 2);
    ctx.stroke();

    // Label
    ctx.font = 'bold 11px monospace';
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const label = target.type === 'bomb' ? '💣' : target.type === 'golden' ? '⭐' : `+${target.points}`;
    ctx.fillText(label, 0, 0);

    ctx.restore();
  };

  const updateAndDrawParticles = (ctx: CanvasRenderingContext2D, dt: number) => {
    for (let i = particlesRef.current.length - 1; i >= 0; i--) {
      const p = particlesRef.current[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        particlesRef.current.splice(i, 1);
        continue;
      }

      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.alpha = Math.max(0, 1 - p.life / p.maxLife);

      ctx.save();
      ctx.fillStyle = p.color;
      ctx.globalAlpha = p.alpha;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 6;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  };

  const updateAndDrawFloatingTexts = (ctx: CanvasRenderingContext2D, dt: number) => {
    for (let i = floatingTextsRef.current.length - 1; i >= 0; i--) {
      const ft = floatingTextsRef.current[i];
      ft.y += ft.vy * dt;
      ft.alpha -= dt * 1.5;

      if (ft.alpha <= 0) {
        floatingTextsRef.current.splice(i, 1);
        continue;
      }

      ctx.save();
      ctx.font = 'bold 16px sans-serif';
      ctx.fillStyle = ft.color;
      ctx.globalAlpha = ft.alpha;
      ctx.textAlign = 'center';
      ctx.shadowColor = '#000000';
      ctx.shadowBlur = 6;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }
  };

  // Canvas Click for Reflex Mode
  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (snapshot?.mode !== 'neon_reflex' || !canvasRef.current) return;

    const rect = canvasRef.current.getBoundingClientRect();
    const scaleX = ARENA_WIDTH / rect.width;
    const scaleY = ARENA_HEIGHT / rect.height;

    const clickX = (e.clientX - rect.left) * scaleX;
    const clickY = (e.clientY - rect.top) * scaleY;

    // Check hit against reflex targets
    if (snapshot.reflexTargets) {
      for (const target of snapshot.reflexTargets) {
        const dist = Math.hypot(clickX - target.x, clickY - target.y);
        if (dist <= target.radius + 8) {
          inputSeqRef.current++;
          onSendInput({
            type: 'input',
            steering: 0,
            isBoost: false,
            targetHitId: target.id,
            seq: inputSeqRef.current,
          });
          break;
        }
      }
    }
  };

  const myPlayerState = snapshot?.players.find((p) => p.id === currentProfile.id);
  const isMatchOver = snapshot?.state === 'match_over';
  const isRoundOver = snapshot?.state === 'round_over';
  const isCountdown = snapshot?.state === 'countdown' && snapshot.countdown !== null;

  // Ranked players for scoreboard
  const rankedPlayers = [...(snapshot?.players || [])].sort((a, b) => {
    if (b.roundWins !== a.roundWins) return b.roundWins - a.roundWins;
    return b.score - a.score;
  });

  return (
    <div className="max-w-7xl mx-auto px-2 sm:px-4 lg:px-8 py-4 space-y-4">
      {/* Top HUD Status Bar */}
      <div className="flex items-center justify-between gap-3 bg-slate-900/90 border border-cyan-500/30 rounded-2xl px-4 py-3 shadow-[0_0_20px_rgba(0,240,255,0.1)]">
        <div className="flex items-center gap-3">
          <button
            id="back-to-lobby-btn"
            onClick={() => {
              sound.playClick();
              onLeave();
            }}
            className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-white px-2.5 py-1.5 rounded-lg hover:bg-slate-800 transition"
          >
            <LogOut className="w-4 h-4 text-rose-400" />
            <span className="hidden sm:inline">Exit Arena</span>
          </button>

          <div className="h-4 w-px bg-slate-800" />

          <div>
            <span className="text-xs font-bold text-cyan-400 uppercase tracking-wider">
              {lobby.name}
            </span>
            <p className="text-[11px] text-slate-400 font-mono">
              Round {snapshot?.currentRound || 1} of {snapshot?.totalRounds || 3}
            </p>
          </div>
        </div>

        {/* Center: Timer or Countdown */}
        <div className="flex items-center gap-2 bg-slate-950 px-4 py-1.5 rounded-xl border border-slate-800 font-mono">
          <span className="text-xs text-slate-400">TIME:</span>
          <span className="text-base font-black text-cyan-300">
            {snapshot?.roundTimeRemaining !== undefined ? `${snapshot.roundTimeRemaining}s` : '00:00'}
          </span>
        </div>

        {/* Right: Quick Pilot Standings / My Score */}
        <div className="flex items-center gap-3">
          <div className="text-right hidden sm:block">
            <span className="text-[10px] text-slate-400 font-bold uppercase">MY SCORE</span>
            <p className="text-sm font-black text-white">{myPlayerState?.score || 0} pts</p>
          </div>

          <div
            className="w-8 h-8 rounded-lg flex items-center justify-center text-sm shadow-md border"
            style={{
              backgroundColor: `${currentProfile.color}25`,
              borderColor: currentProfile.color,
            }}
          >
            {currentProfile.avatar}
          </div>
        </div>
      </div>

      {/* Main Game Stage + Live HUD */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Canvas Stage (9 cols) */}
        <div className="lg:col-span-9 flex flex-col items-center space-y-3">
          <div
            ref={containerRef}
            className="relative w-full aspect-[1000/700] max-h-[72vh] rounded-2xl overflow-hidden border-2 border-cyan-500/40 shadow-[0_0_40px_rgba(0,240,255,0.15)] bg-slate-950"
          >
            <canvas
              ref={canvasRef}
              width={ARENA_WIDTH}
              height={ARENA_HEIGHT}
              onClick={handleCanvasClick}
              className="w-full h-full object-contain cursor-crosshair"
            />

            {/* Countdown Overlay */}
            {isCountdown && (
              <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-black/60 backdrop-blur-sm pointer-events-none animate-fadeIn">
                <div className="text-7xl sm:text-9xl font-black tracking-widest text-transparent bg-clip-text bg-gradient-to-br from-cyan-300 via-teal-200 to-blue-500 animate-pulse">
                  {snapshot?.countdown}
                </div>
                <p className="text-sm font-mono text-cyan-300 uppercase tracking-widest mt-2">
                  Prepare for Grid Launch
                </p>
              </div>
            )}

            {/* Round Over Overlay */}
            {isRoundOver && !isMatchOver && (
              <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-black/75 backdrop-blur-sm pointer-events-none animate-fadeIn p-6 text-center">
                <div className="w-14 h-14 rounded-2xl bg-cyan-500/20 border border-cyan-400/50 flex items-center justify-center text-3xl mb-3">
                  ⚡
                </div>
                <h2 className="text-2xl sm:text-3xl font-black text-white uppercase tracking-wider">
                  Round {snapshot?.currentRound} Finished
                </h2>
                <p className="text-sm text-cyan-300 font-mono mt-1">Starting next round in 3 seconds...</p>
              </div>
            )}

            {/* Match Over Grand Victory Overlay */}
            {isMatchOver && (
              <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-black/85 backdrop-blur-md p-6 text-center animate-fadeIn">
                <div className="w-16 h-16 rounded-2xl bg-amber-500/20 border border-amber-400 flex items-center justify-center text-4xl shadow-[0_0_30px_rgba(245,158,11,0.5)] mb-3 animate-bounce">
                  🏆
                </div>
                <h2 className="text-2xl sm:text-4xl font-black text-white tracking-tight">
                  ARENA CHAMPION
                </h2>
                <div className="my-2 flex items-center gap-2 px-4 py-1.5 rounded-full bg-slate-900 border border-cyan-500/40">
                  <span className="text-xl">{rankedPlayers[0]?.avatar}</span>
                  <span className="text-base font-extrabold text-cyan-300">
                    {rankedPlayers[0]?.name}
                  </span>
                  <span className="text-xs text-amber-400 font-bold ml-1">
                    ({rankedPlayers[0]?.roundWins} Round Wins)
                  </span>
                </div>

                <div className="flex gap-3 mt-5">
                  <button
                    id="rematch-btn"
                    onClick={() => {
                      sound.playClick();
                      setRematchRequested(true);
                      onRematch();
                    }}
                    className="flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-black text-sm uppercase tracking-wider shadow-[0_0_25px_rgba(0,240,255,0.4)] transition"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>{rematchRequested ? 'Rematch Sent!' : 'Play Rematch'}</span>
                  </button>

                  <button
                    id="return-lobby-btn"
                    onClick={() => {
                      sound.playClick();
                      onLeave();
                    }}
                    className="flex items-center gap-2 px-5 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-sm transition"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Lobbies</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Controls Bar & Mobile Touch Steering Controls */}
          <div className="w-full flex flex-col sm:flex-row items-center justify-between gap-3 bg-slate-900/80 border border-slate-800 rounded-xl p-3">
            {/* Quick Emote Reactions */}
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] text-slate-400 font-bold uppercase mr-1">Emotes:</span>
              {['⚡', '🔥', '💀', '🛡️', '👑', '😎'].map((em) => (
                <button
                  key={em}
                  onClick={() => {
                    sound.playClick();
                    onSendEmote(em);
                  }}
                  className="w-8 h-8 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-800 text-sm flex items-center justify-center hover:scale-110 transition"
                >
                  {em}
                </button>
              ))}
            </div>

            {/* Desktop Key Guide */}
            <div className="text-[11px] text-slate-400 font-mono hidden md:flex items-center gap-3">
              <span>
                <kbd className="px-1.5 py-0.5 bg-slate-800 rounded border border-slate-700 text-cyan-300">A</kbd> /{' '}
                <kbd className="px-1.5 py-0.5 bg-slate-800 rounded border border-slate-700 text-cyan-300">D</kbd> or{' '}
                <kbd className="px-1.5 py-0.5 bg-slate-800 rounded border border-slate-700 text-cyan-300">◄</kbd>{' '}
                <kbd className="px-1.5 py-0.5 bg-slate-800 rounded border border-slate-700 text-cyan-300">►</kbd> Steer
              </span>
              <span>
                <kbd className="px-2 py-0.5 bg-slate-800 rounded border border-slate-700 text-cyan-300">SPACE</kbd> Boost
              </span>
            </div>

            {/* Touch Controls for Mobile / Tablets */}
            <div className="flex md:hidden items-center gap-2 w-full justify-between pt-2 border-t border-slate-800">
              <button
                onTouchStart={() => {
                  steeringRef.current = -1;
                  sendCurrentInput();
                }}
                onTouchEnd={() => {
                  steeringRef.current = 0;
                  sendCurrentInput();
                }}
                onMouseDown={() => {
                  steeringRef.current = -1;
                  sendCurrentInput();
                }}
                onMouseUp={() => {
                  steeringRef.current = 0;
                  sendCurrentInput();
                }}
                className="flex-1 py-3 bg-slate-800 active:bg-cyan-500/30 border border-slate-700 rounded-xl flex items-center justify-center text-cyan-300 font-bold text-lg select-none"
              >
                <ArrowLeft className="w-6 h-6" />
              </button>

              <button
                onTouchStart={() => {
                  isBoostRef.current = true;
                  sendCurrentInput();
                }}
                onTouchEnd={() => {
                  isBoostRef.current = false;
                  sendCurrentInput();
                }}
                onMouseDown={() => {
                  isBoostRef.current = true;
                  sendCurrentInput();
                }}
                onMouseUp={() => {
                  isBoostRef.current = false;
                  sendCurrentInput();
                }}
                className="flex-1 py-3 bg-cyan-500/20 active:bg-cyan-500/40 border border-cyan-500/40 rounded-xl flex items-center justify-center text-cyan-300 font-black text-xs uppercase tracking-wider select-none"
              >
                <Zap className="w-5 h-5 fill-cyan-400" />
                <span>BOOST</span>
              </button>

              <button
                onTouchStart={() => {
                  steeringRef.current = 1;
                  sendCurrentInput();
                }}
                onTouchEnd={() => {
                  steeringRef.current = 0;
                  sendCurrentInput();
                }}
                onMouseDown={() => {
                  steeringRef.current = 1;
                  sendCurrentInput();
                }}
                onMouseUp={() => {
                  steeringRef.current = 0;
                  sendCurrentInput();
                }}
                className="flex-1 py-3 bg-slate-800 active:bg-cyan-500/30 border border-slate-700 rounded-xl flex items-center justify-center text-cyan-300 font-bold text-lg select-none"
              >
                <ArrowRight className="w-6 h-6" />
              </button>
            </div>
          </div>
        </div>

        {/* Right Sidebar: Live Match Leaderboard & Kill Feed (3 cols) */}
        <div className="lg:col-span-3 space-y-4">
          {/* Active Round Leaderboard */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-slate-800">
              <div className="flex items-center gap-1.5">
                <Trophy className="w-4 h-4 text-amber-400" />
                <h3 className="text-xs font-bold text-white uppercase tracking-wider">Live Standing</h3>
              </div>
              <span className="text-[10px] text-slate-400 font-mono">
                {snapshot?.players.filter((p) => p.isAlive).length || 0} Alive
              </span>
            </div>

            <div className="space-y-2">
              {rankedPlayers.map((player, idx) => {
                const isMe = player.id === currentProfile.id;

                return (
                  <div
                    key={player.id}
                    className={`p-2.5 rounded-xl border flex items-center justify-between text-xs transition-all ${
                      isMe
                        ? 'bg-slate-800/90 border-cyan-500/50 shadow-[0_0_10px_rgba(0,240,255,0.1)]'
                        : 'bg-slate-950/60 border-slate-800/80'
                    } ${!player.isAlive ? 'opacity-40 grayscale' : ''}`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-slate-500 w-3.5 text-center">
                        #{idx + 1}
                      </span>
                      <div
                        className="w-6 h-6 rounded-md flex items-center justify-center text-xs border"
                        style={{
                          backgroundColor: `${player.color}20`,
                          borderColor: player.color,
                        }}
                      >
                        {player.avatar}
                      </div>
                      <div className="truncate max-w-[85px]">
                        <span className="font-bold text-white block truncate">{player.name}</span>
                        <span className="text-[10px] text-amber-400 font-mono">
                          {'★'.repeat(player.roundWins)}
                        </span>
                      </div>
                    </div>

                    <div className="text-right">
                      <span className="font-black text-cyan-300 font-mono block">{player.score}</span>
                      <span className="text-[10px] text-slate-500">{player.kills} Kills</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Combat Log Feed */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 space-y-2 max-h-56 overflow-y-auto">
            <div className="flex items-center gap-1.5 pb-2 border-b border-slate-800">
              <Flame className="w-4 h-4 text-rose-400" />
              <h3 className="text-xs font-bold text-white uppercase tracking-wider">Combat Ticker</h3>
            </div>

            <div className="space-y-1.5 text-[11px]">
              {events.slice(-6).map((ev, i) => (
                <div
                  key={`event-${i}`}
                  className="p-1.5 rounded-lg bg-slate-950/80 border border-slate-800/80 text-slate-300 leading-tight"
                >
                  {ev.data.message ||
                    (ev.type === 'death' && `${ev.data.victimName} was eliminated!`) ||
                    (ev.type === 'powerup' && `${ev.data.playerName} picked up ${ev.data.powerupType}!`) ||
                    'Battle updated'}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
