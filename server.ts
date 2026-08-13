import express from 'express';
import http from 'http';
import path from 'path';
import { WebSocketServer } from 'ws';
import { createServer as createViteServer } from 'vite';
import { lobbyManager } from './server/lobbyManager.js';
import { leaderboardStorage } from './server/storage.js';

async function startServer() {
  const app = express();
  const server = http.createServer(app);
  const PORT = 3000;

  app.use(express.json());

  // API routes
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', timestamp: Date.now() });
  });

  app.get('/api/leaderboard', (req, res) => {
    const topPlayers = leaderboardStorage.getLeaderboard(100);
    res.json({ topPlayers });
  });

  app.get('/api/lobbies', (req, res) => {
    const lobbies = lobbyManager.getLobbiesSummary();
    res.json({ lobbies });
  });

  // WebSocket Server attached directly to HTTP Server
  const wss = new WebSocketServer({ server });

  wss.on('connection', (ws) => {
    lobbyManager.registerClient(ws);

    ws.on('message', (data) => {
      lobbyManager.handleMessage(ws, data.toString());
    });

    ws.on('close', () => {
      lobbyManager.unregisterClient(ws);
    });

    ws.on('error', (err) => {
      console.warn('WebSocket connection warning:', err);
    });
  });

  // Vite integration
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`⚡ Neon Clash Arena server running on port ${PORT}`);
  });
}

startServer();
