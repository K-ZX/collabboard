import 'dotenv/config';
import express from 'express';
import http from 'http';
import cors from 'cors';
import { Server } from 'socket.io';
import { connectDB } from './config/db';
import { createBoardHandler, getBoardHandler } from './controllers/boardController';
import { registerHandlers } from './socket/handlers';
import { startChangeStream } from './services/changeStreamService';

const app = express();
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173', credentials: true }));
app.use(express.json());

app.post('/api/boards', createBoardHandler);
app.get('/api/boards/:slug', getBoardHandler);
app.get('/health', (_req, res) => res.json({ ok: true }));

const httpServer = http.createServer(app);
const io = new Server(httpServer, {
  cors: { origin: process.env.CLIENT_URL || 'http://localhost:5173', credentials: true },
});

io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);
  registerHandlers(io, socket);
});

const PORT = process.env.PORT || 3001;

connectDB()
  .then(() => {
    httpServer.listen(PORT, () => console.log(`Server running on port ${PORT}`));
    try { startChangeStream(io); } catch (e) { console.warn('Change streams not available (replica set required)'); }
  })
  .catch((err) => { console.error('DB connection failed:', err); process.exit(1); });
