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
} from '../types';

type EventCallback = (data: any) => void;

class SocketClient {
  private ws: WebSocket | null = null;
  private listeners: Map<string, Set<EventCallback>> = new Map();
  private isConnecting: boolean = false;
  private reconnectTimer: any = null;
  private pingInterval: any = null;
  private lastPingSent: number = 0;
  public ping: number = 20;
  public isConnected: boolean = false;

  constructor() {
    this.connect();
  }

  public connect() {
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }

    this.isConnecting = true;
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}`;

    try {
      this.ws = new WebSocket(wsUrl);

      this.ws.onopen = () => {
        this.isConnected = true;
        this.isConnecting = false;
        this.emit('connection_change', { isConnected: true });

        // Start ping loop
        this.startPingLoop();

        // Restore saved profile if any
        const savedProfile = this.getSavedProfile();
        if (savedProfile) {
          this.send('auth:update_profile', savedProfile);
        }
      };

      this.ws.onmessage = (event) => {
        try {
          const parsed = JSON.parse(event.data);
          const { type, data } = parsed;

          if (type === 'pong') {
            this.ping = Math.max(5, Date.now() - this.lastPingSent);
            this.emit('ping', this.ping);
            return;
          }

          this.emit(type, data);
        } catch (e) {
          console.error('Error parsing ws packet:', e);
        }
      };

      this.ws.onclose = () => {
        this.isConnected = false;
        this.isConnecting = false;
        this.stopPingLoop();
        this.emit('connection_change', { isConnected: false });

        if (!this.reconnectTimer) {
          this.reconnectTimer = setTimeout(() => {
            this.reconnectTimer = null;
            this.connect();
          }, 2000);
        }
      };

      this.ws.onerror = (err) => {
        console.warn('WebSocket connection error:', err);
      };
    } catch (e) {
      this.isConnecting = false;
    }
  }

  private startPingLoop() {
    this.stopPingLoop();
    this.pingInterval = setInterval(() => {
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        this.lastPingSent = Date.now();
        this.send('ping', {});
      }
    }, 4000);
  }

  private stopPingLoop() {
    if (this.pingInterval) {
      clearInterval(this.pingInterval);
      this.pingInterval = null;
    }
  }

  public getSavedProfile(): Partial<GuestProfile> | null {
    try {
      const item = localStorage.getItem('neon_clash_profile');
      return item ? JSON.parse(item) : null;
    } catch (e) {
      return null;
    }
  }

  public saveProfile(profile: GuestProfile) {
    try {
      localStorage.setItem('neon_clash_profile', JSON.stringify(profile));
    } catch (e) {}
  }

  public on(event: string, callback: EventCallback) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event)!.add(callback);
    return () => this.off(event, callback);
  }

  public off(event: string, callback: EventCallback) {
    const set = this.listeners.get(event);
    if (set) {
      set.delete(callback);
    }
  }

  private emit(event: string, data: any) {
    const set = this.listeners.get(event);
    if (set) {
      set.forEach((cb) => cb(data));
    }
  }

  public send(type: string, data: any) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type, data }));
    }
  }

  // Helper actions
  public updateProfile(profile: Partial<GuestProfile>) {
    this.send('auth:update_profile', profile);
  }

  public fetchLobbyList() {
    this.send('lobby:list', {});
  }

  public createLobby(options: {
    name: string;
    mode: GameMode;
    isPrivate?: boolean;
    password?: string;
    maxPlayers?: number;
    botFill?: boolean;
    totalRounds?: number;
  }) {
    this.send('lobby:create', options);
  }

  public joinLobby(lobbyId: string, password?: string) {
    this.send('lobby:join', { lobbyId, password });
  }

  public quickMatch(mode?: GameMode) {
    this.send('lobby:quick_match', { mode });
  }

  public leaveLobby() {
    this.send('lobby:leave', {});
  }

  public toggleReady() {
    this.send('lobby:toggle_ready', {});
  }

  public updateLobbySettings(settings: Partial<LobbyRoom>) {
    this.send('lobby:update_settings', settings);
  }

  public addBot() {
    this.send('lobby:add_bot', {});
  }

  public removeBot(botId?: string) {
    this.send('lobby:remove_bot', { botId });
  }

  public sendChatMessage(text: string, emote?: string) {
    this.send('lobby:chat', { text, emote });
  }

  public startGame() {
    this.send('lobby:start', {});
  }

  public sendInput(input: ClientInputMessage) {
    this.send('game:input', input);
  }

  public requestRematch() {
    this.send('game:rematch', {});
  }

  public fetchLeaderboard() {
    this.send('leaderboard:get', {});
  }
}

export const socket = new SocketClient();
