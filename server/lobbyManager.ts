import { WebSocket } from 'ws';
import {
  ChatMessage,
  ClientInputMessage,
  GameEvent,
  GameMode,
  GameSnapshot,
  GuestProfile,
  LobbyPlayer,
  LobbyRoom,
  LobbySummary,
  PlayerColor,
} from '../src/types.js';
import { GameInstance } from './gameEngine.js';
import { leaderboardStorage } from './storage.js';

interface ConnectedClient {
  ws: WebSocket;
  profile: GuestProfile;
  lobbyId: string | null;
  pingStart?: number;
  lastPing: number;
}

const BOT_NAMES = ['AeroByte', 'ViperBot', 'CyberWolf', 'PulseGhost', 'NexusCore', 'QuantumDrift'];
const BOT_AVATARS = ['🤖', '👾', '⚡', '🛸', '🛰️', '🔥'];
const BOT_COLORS: PlayerColor[] = ['#00F0FF', '#FF0055', '#00FF66', '#FFE600', '#BD00FF', '#FF8800'];

export class LobbyManager {
  private clients: Map<WebSocket, ConnectedClient> = new Map();
  private lobbies: Map<string, LobbyRoom> = new Map();
  private activeGames: Map<string, GameInstance> = new Map();
  private lobbyChats: Map<string, ChatMessage[]> = new Map();

  constructor() {
    // Create initial public lobby for instant action
    this.createPrebuiltLobbies();
  }

  private createPrebuiltLobbies() {
    const defaultRoom: LobbyRoom = {
      id: 'neon-prime',
      name: '⚡ Neon Prime Arena',
      mode: 'grid_royale',
      isPrivate: false,
      maxPlayers: 6,
      players: [
        {
          id: 'bot_hyper_valkyrie',
          name: 'Valkyrie_99',
          avatar: '⚡',
          color: '#00F0FF',
          isHost: false,
          isReady: true,
          isBot: true,
          ping: 12,
          score: 0,
          roundWins: 0,
        },
        {
          id: 'bot_neon_phantom',
          name: 'NeonPhantom',
          avatar: '👻',
          color: '#BD00FF',
          isHost: false,
          isReady: true,
          isBot: true,
          ping: 15,
          score: 0,
          roundWins: 0,
        },
      ],
      status: 'waiting',
      hostId: 'bot_hyper_valkyrie',
      botFill: true,
      totalRounds: 3,
      currentRound: 1,
      createdAt: Date.now(),
    };
    this.lobbies.set(defaultRoom.id, defaultRoom);
    this.lobbyChats.set(defaultRoom.id, [
      {
        id: 'msg_welcome',
        senderId: 'system',
        senderName: 'Arena System',
        senderColor: '#00F0FF',
        senderAvatar: '🛡️',
        text: 'Welcome to Neon Clash Arena! Select a slot and press Ready to battle.',
        timestamp: Date.now(),
        isSystem: true,
      },
    ]);

    const reflexRoom: LobbyRoom = {
      id: 'reflex-blitz',
      name: '🎯 Target Blitz Arena',
      mode: 'neon_reflex',
      isPrivate: false,
      maxPlayers: 4,
      players: [
        {
          id: 'bot_cyber_samurai',
          name: 'CyberKage',
          avatar: '⚔️',
          color: '#FF0055',
          isHost: false,
          isReady: true,
          isBot: true,
          ping: 18,
          score: 0,
          roundWins: 0,
        },
      ],
      status: 'waiting',
      hostId: 'bot_cyber_samurai',
      botFill: true,
      totalRounds: 2,
      currentRound: 1,
      createdAt: Date.now(),
    };
    this.lobbies.set(reflexRoom.id, reflexRoom);
  }

  public registerClient(ws: WebSocket) {
    const defaultProfile: GuestProfile = {
      id: `guest_${Math.random().toString(36).substring(2, 9)}`,
      name: `Rider_${Math.floor(100 + Math.random() * 900)}`,
      avatar: '⚡',
      color: '#00F0FF',
      createdAt: Date.now(),
    };

    this.clients.set(ws, {
      ws,
      profile: defaultProfile,
      lobbyId: null,
      lastPing: Date.now(),
    });

    this.send(ws, 'auth:ack', { guestId: defaultProfile.id, profile: defaultProfile });
    this.sendLobbyList(ws);
    this.sendLeaderboard(ws);
  }

  public unregisterClient(ws: WebSocket) {
    const client = this.clients.get(ws);
    if (!client) return;

    if (client.lobbyId) {
      this.leaveLobby(ws, client.lobbyId);
    }
    this.clients.delete(ws);
  }

  public handleMessage(ws: WebSocket, messageStr: string) {
    const client = this.clients.get(ws);
    if (!client) return;

    try {
      const parsed = JSON.parse(messageStr);
      const { type, data } = parsed;

      switch (type) {
        case 'auth:update_profile':
          this.updateProfile(ws, data);
          break;

        case 'lobby:list':
          this.sendLobbyList(ws);
          break;

        case 'lobby:create':
          this.createLobby(ws, data);
          break;

        case 'lobby:join':
          this.joinLobby(ws, data.lobbyId, data.password);
          break;

        case 'lobby:quick_match':
          this.quickMatch(ws, data?.mode);
          break;

        case 'lobby:leave':
          if (client.lobbyId) this.leaveLobby(ws, client.lobbyId);
          break;

        case 'lobby:toggle_ready':
          this.toggleReady(ws);
          break;

        case 'lobby:update_settings':
          this.updateLobbySettings(ws, data);
          break;

        case 'lobby:add_bot':
          this.addBot(ws);
          break;

        case 'lobby:remove_bot':
          this.removeBot(ws, data?.botId);
          break;

        case 'lobby:chat':
          this.sendChatMessage(ws, data.text, data.emote);
          break;

        case 'lobby:start':
          this.startGame(ws);
          break;

        case 'game:input':
          this.handleGameInput(ws, data);
          break;

        case 'game:rematch':
          this.handleRematch(ws);
          break;

        case 'leaderboard:get':
          this.sendLeaderboard(ws);
          break;

        case 'ping':
          this.send(ws, 'pong', { time: Date.now() });
          break;
      }
    } catch (err) {
      console.error('Failed to parse WebSocket message:', err);
    }
  }

  private updateProfile(ws: WebSocket, data: Partial<GuestProfile>) {
    const client = this.clients.get(ws);
    if (!client) return;

    if (data.name) client.profile.name = data.name.trim().substring(0, 18);
    if (data.avatar) client.profile.avatar = data.avatar;
    if (data.color) client.profile.color = data.color;

    this.send(ws, 'auth:ack', { guestId: client.profile.id, profile: client.profile });

    // Update in lobby if present
    if (client.lobbyId) {
      const lobby = this.lobbies.get(client.lobbyId);
      if (lobby) {
        const p = lobby.players.find((x) => x.id === client.profile.id);
        if (p) {
          p.name = client.profile.name;
          p.avatar = client.profile.avatar;
          p.color = client.profile.color;
          this.broadcastLobbyState(lobby.id);
        }
      }
    }
  }

  public getLobbiesSummary(): LobbySummary[] {
    const list: LobbySummary[] = [];
    this.lobbies.forEach((l) => {
      const host = l.players.find((p) => p.id === l.hostId);
      list.push({
        id: l.id,
        name: l.name,
        mode: l.mode,
        isPrivate: l.isPrivate,
        playerCount: l.players.length,
        maxPlayers: l.maxPlayers,
        status: l.status,
        hasBots: l.players.some((p) => p.isBot),
        hostName: host ? host.name : 'Unknown',
      });
    });
    return list;
  }

  private sendLobbyList(ws: WebSocket) {
    this.send(ws, 'lobby:list_update', { lobbies: this.getLobbiesSummary() });
  }

  private broadcastAllLobbiesSummary() {
    const summary = this.getLobbiesSummary();
    this.clients.forEach((c) => {
      this.send(c.ws, 'lobby:list_update', { lobbies: summary });
    });
  }

  private createLobby(
    ws: WebSocket,
    data: {
      name: string;
      mode: GameMode;
      isPrivate?: boolean;
      password?: string;
      maxPlayers?: number;
      botFill?: boolean;
      totalRounds?: number;
    }
  ) {
    const client = this.clients.get(ws);
    if (!client) return;

    const lobbyId = `room_${Math.random().toString(36).substring(2, 8)}`;
    const newLobby: LobbyRoom = {
      id: lobbyId,
      name: data.name ? data.name.trim().substring(0, 24) : `Arena #${Math.floor(100 + Math.random() * 900)}`,
      mode: data.mode || 'grid_royale',
      isPrivate: !!data.isPrivate,
      password: data.password ? data.password.trim() : undefined,
      maxPlayers: Math.max(2, Math.min(8, data.maxPlayers || 6)),
      players: [
        {
          id: client.profile.id,
          name: client.profile.name,
          avatar: client.profile.avatar,
          color: client.profile.color,
          isHost: true,
          isReady: true,
          isBot: false,
          ping: 20,
          score: 0,
          roundWins: 0,
        },
      ],
      status: 'waiting',
      hostId: client.profile.id,
      botFill: data.botFill !== false,
      totalRounds: data.totalRounds || 3,
      currentRound: 1,
      createdAt: Date.now(),
    };

    this.lobbies.set(lobbyId, newLobby);
    this.lobbyChats.set(lobbyId, [
      {
        id: `msg_${Date.now()}`,
        senderId: 'system',
        senderName: 'System',
        senderColor: '#00F0FF',
        senderAvatar: '⚡',
        text: `Lobby created by ${client.profile.name}. Invite friends or play with bots!`,
        timestamp: Date.now(),
        isSystem: true,
      },
    ]);

    client.lobbyId = lobbyId;
    this.send(ws, 'lobby:state', { lobby: newLobby, chat: this.lobbyChats.get(lobbyId) || [] });
    this.broadcastAllLobbiesSummary();
  }

  private joinLobby(ws: WebSocket, lobbyId: string, password?: string) {
    const client = this.clients.get(ws);
    if (!client) return;

    const lobby = this.lobbies.get(lobbyId);
    if (!lobby) {
      this.send(ws, 'lobby:error', { message: 'Lobby not found or has expired.' });
      return;
    }

    if (lobby.isPrivate && lobby.password && lobby.password !== password) {
      this.send(ws, 'lobby:error', { message: 'Incorrect password for this private lobby.' });
      return;
    }

    if (lobby.players.length >= lobby.maxPlayers) {
      // If full of bots, kick one bot to make space for the real player!
      const botIdx = lobby.players.findIndex((p) => p.isBot);
      if (botIdx !== -1) {
        lobby.players.splice(botIdx, 1);
      } else {
        this.send(ws, 'lobby:error', { message: 'Lobby is already at maximum capacity.' });
        return;
      }
    }

    // Check if player already in
    const existing = lobby.players.find((p) => p.id === client.profile.id);
    if (!existing) {
      // Assign unique color if possible
      const usedColors = new Set(lobby.players.map((p) => p.color));
      let chosenColor = client.profile.color;
      if (usedColors.has(chosenColor)) {
        const available = BOT_COLORS.find((c) => !usedColors.has(c));
        if (available) chosenColor = available;
      }

      lobby.players.push({
        id: client.profile.id,
        name: client.profile.name,
        avatar: client.profile.avatar,
        color: chosenColor,
        isHost: lobby.players.length === 0,
        isReady: false,
        isBot: false,
        ping: 25,
        score: 0,
        roundWins: 0,
      });

      if (!lobby.hostId || lobby.players.length === 1) {
        lobby.hostId = client.profile.id;
      }
    }

    client.lobbyId = lobbyId;

    this.send(ws, 'lobby:state', { lobby, chat: this.lobbyChats.get(lobbyId) || [] });
    this.broadcastLobbyState(lobbyId);
    this.broadcastAllLobbiesSummary();

    this.sendSystemChat(lobbyId, `${client.profile.name} entered the lobby.`);
  }

  private quickMatch(ws: WebSocket, preferredMode?: GameMode) {
    // Find available public lobby with space
    let foundLobby: LobbyRoom | null = null;
    for (const lobby of this.lobbies.values()) {
      if (!lobby.isPrivate && lobby.players.length < lobby.maxPlayers) {
        if (!preferredMode || lobby.mode === preferredMode) {
          foundLobby = lobby;
          break;
        }
      }
    }

    if (foundLobby) {
      this.joinLobby(ws, foundLobby.id);
    } else {
      // Auto create
      this.createLobby(ws, {
        name: `Quick Match Arena`,
        mode: preferredMode || 'grid_royale',
        maxPlayers: 6,
        botFill: true,
        totalRounds: 3,
      });
    }
  }

  private leaveLobby(ws: WebSocket, lobbyId: string) {
    const client = this.clients.get(ws);
    if (!client) return;

    const lobby = this.lobbies.get(lobbyId);
    if (!lobby) return;

    client.lobbyId = null;
    lobby.players = lobby.players.filter((p) => p.id !== client.profile.id);

    this.sendSystemChat(lobbyId, `${client.profile.name} left the lobby.`);

    // If host left, pass host to next human or destroy if empty
    if (lobby.players.length === 0) {
      const game = this.activeGames.get(lobbyId);
      if (game) {
        game.stop();
        this.activeGames.delete(lobbyId);
      }
      this.lobbies.delete(lobbyId);
      this.lobbyChats.delete(lobbyId);
    } else {
      if (lobby.hostId === client.profile.id) {
        const nextHuman = lobby.players.find((p) => !p.isBot);
        if (nextHuman) {
          lobby.hostId = nextHuman.id;
          nextHuman.isHost = true;
        } else {
          lobby.hostId = lobby.players[0].id;
          lobby.players[0].isHost = true;
        }
      }
      this.broadcastLobbyState(lobbyId);
    }

    this.broadcastAllLobbiesSummary();
  }

  private toggleReady(ws: WebSocket) {
    const client = this.clients.get(ws);
    if (!client || !client.lobbyId) return;

    const lobby = this.lobbies.get(client.lobbyId);
    if (!lobby) return;

    const player = lobby.players.find((p) => p.id === client.profile.id);
    if (!player) return;

    player.isReady = !player.isReady;
    this.broadcastLobbyState(lobby.id);

    // Auto-start if all ready and >= 2 players
    if (lobby.players.length >= 2 && lobby.players.every((p) => p.isReady)) {
      this.startGame(ws);
    }
  }

  private updateLobbySettings(ws: WebSocket, settings: Partial<LobbyRoom>) {
    const client = this.clients.get(ws);
    if (!client || !client.lobbyId) return;

    const lobby = this.lobbies.get(client.lobbyId);
    if (!lobby || lobby.hostId !== client.profile.id) return;

    if (settings.name) lobby.name = settings.name.trim().substring(0, 24);
    if (settings.mode) lobby.mode = settings.mode;
    if (settings.maxPlayers) lobby.maxPlayers = Math.max(2, Math.min(8, settings.maxPlayers));
    if (settings.botFill !== undefined) lobby.botFill = settings.botFill;
    if (settings.totalRounds) lobby.totalRounds = Math.max(1, Math.min(5, settings.totalRounds));
    if (settings.isPrivate !== undefined) lobby.isPrivate = settings.isPrivate;
    if (settings.password !== undefined) lobby.password = settings.password;

    this.broadcastLobbyState(lobby.id);
    this.broadcastAllLobbiesSummary();
  }

  private addBot(ws: WebSocket) {
    const client = this.clients.get(ws);
    if (!client || !client.lobbyId) return;

    const lobby = this.lobbies.get(client.lobbyId);
    if (!lobby || lobby.players.length >= lobby.maxPlayers) return;

    const usedColors = new Set(lobby.players.map((p) => p.color));
    const availableColor = BOT_COLORS.find((c) => !usedColors.has(c)) || '#00F0FF';
    const botIdx = Math.floor(Math.random() * BOT_NAMES.length);

    lobby.players.push({
      id: `bot_${Math.random().toString(36).substring(2, 7)}`,
      name: `${BOT_NAMES[botIdx]}_AI`,
      avatar: BOT_AVATARS[botIdx % BOT_AVATARS.length],
      color: availableColor,
      isHost: false,
      isReady: true,
      isBot: true,
      ping: Math.floor(10 + Math.random() * 20),
      score: 0,
      roundWins: 0,
    });

    this.broadcastLobbyState(lobby.id);
    this.broadcastAllLobbiesSummary();
  }

  private removeBot(ws: WebSocket, botId?: string) {
    const client = this.clients.get(ws);
    if (!client || !client.lobbyId) return;

    const lobby = this.lobbies.get(client.lobbyId);
    if (!lobby) return;

    if (botId) {
      lobby.players = lobby.players.filter((p) => p.id !== botId);
    } else {
      const idx = lobby.players.findIndex((p) => p.isBot);
      if (idx !== -1) lobby.players.splice(idx, 1);
    }

    this.broadcastLobbyState(lobby.id);
    this.broadcastAllLobbiesSummary();
  }

  private sendChatMessage(ws: WebSocket, text: string, emote?: string) {
    const client = this.clients.get(ws);
    if (!client || !client.lobbyId) return;

    const lobbyId = client.lobbyId;
    const msg: ChatMessage = {
      id: `msg_${Date.now()}_${Math.random()}`,
      senderId: client.profile.id,
      senderName: client.profile.name,
      senderColor: client.profile.color,
      senderAvatar: client.profile.avatar,
      text: (text || '').trim().substring(0, 100),
      emote,
      timestamp: Date.now(),
    };

    let chatList = this.lobbyChats.get(lobbyId);
    if (!chatList) {
      chatList = [];
      this.lobbyChats.set(lobbyId, chatList);
    }
    chatList.push(msg);
    if (chatList.length > 50) chatList.shift();

    this.broadcastToLobby(lobbyId, 'lobby:chat_msg', msg);
  }

  private sendSystemChat(lobbyId: string, text: string) {
    const msg: ChatMessage = {
      id: `sys_${Date.now()}`,
      senderId: 'system',
      senderName: 'System',
      senderColor: '#00F0FF',
      senderAvatar: '🛡️',
      text,
      timestamp: Date.now(),
      isSystem: true,
    };

    const chatList = this.lobbyChats.get(lobbyId);
    if (chatList) {
      chatList.push(msg);
      if (chatList.length > 50) chatList.shift();
    }
    this.broadcastToLobby(lobbyId, 'lobby:chat_msg', msg);
  }

  private startGame(ws: WebSocket) {
    const client = this.clients.get(ws);
    if (!client || !client.lobbyId) return;

    const lobby = this.lobbies.get(client.lobbyId);
    if (!lobby || lobby.status === 'playing') return;

    // Fill bots if botFill enabled and players < 2
    if (lobby.botFill && lobby.players.length < 2) {
      this.addBot(ws);
    }

    if (lobby.players.length < 1) return;

    lobby.status = 'playing';
    this.broadcastLobbyState(lobby.id);
    this.broadcastAllLobbiesSummary();

    // Create game engine instance
    const existingGame = this.activeGames.get(lobby.id);
    if (existingGame) {
      existingGame.stop();
    }

    const game = new GameInstance(
      lobby,
      (snapshot: GameSnapshot) => {
        this.broadcastToLobby(lobby.id, 'game:tick', snapshot);
      },
      (event: GameEvent) => {
        this.broadcastToLobby(lobby.id, 'game:event', event);
      },
      (lobbyId: string) => {
        this.onMatchFinished(lobbyId);
      }
    );

    this.activeGames.set(lobby.id, game);
    game.start();
  }

  private handleGameInput(ws: WebSocket, input: ClientInputMessage) {
    const client = this.clients.get(ws);
    if (!client || !client.lobbyId) return;

    const game = this.activeGames.get(client.lobbyId);
    if (game) {
      game.handleInput(client.profile.id, input);
    }
  }

  private handleRematch(ws: WebSocket) {
    const client = this.clients.get(ws);
    if (!client || !client.lobbyId) return;

    const lobby = this.lobbies.get(client.lobbyId);
    if (!lobby) return;

    lobby.status = 'waiting';
    lobby.players.forEach((p) => {
      p.isReady = p.isBot;
      p.score = 0;
      p.roundWins = 0;
    });

    this.broadcastLobbyState(lobby.id);
    this.sendSystemChat(lobby.id, `${client.profile.name} requested a rematch!`);
  }

  private onMatchFinished(lobbyId: string) {
    const lobby = this.lobbies.get(lobbyId);
    if (lobby) {
      lobby.status = 'game_over';
      this.broadcastLobbyState(lobby.id);
      this.broadcastAllLobbiesSummary();
      this.broadcastLeaderboardToAll();
    }
  }

  private broadcastLobbyState(lobbyId: string) {
    const lobby = this.lobbies.get(lobbyId);
    if (!lobby) return;

    this.broadcastToLobby(lobbyId, 'lobby:state', {
      lobby,
      chat: this.lobbyChats.get(lobbyId) || [],
    });
  }

  private broadcastToLobby(lobbyId: string, type: string, data: any) {
    this.clients.forEach((c) => {
      if (c.lobbyId === lobbyId && c.ws.readyState === WebSocket.OPEN) {
        this.send(c.ws, type, data);
      }
    });
  }

  private sendLeaderboard(ws: WebSocket) {
    const topPlayers = leaderboardStorage.getLeaderboard(50);
    this.send(ws, 'leaderboard:data', { topPlayers });
  }

  public broadcastLeaderboardToAll() {
    const topPlayers = leaderboardStorage.getLeaderboard(50);
    this.clients.forEach((c) => {
      if (c.ws.readyState === WebSocket.OPEN) {
        this.send(c.ws, 'leaderboard:data', { topPlayers });
      }
    });
  }

  private send(ws: WebSocket, type: string, data: any) {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type, data }));
    }
  }
}

export const lobbyManager = new LobbyManager();
