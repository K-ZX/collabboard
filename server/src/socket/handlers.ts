import { Server, Socket } from 'socket.io';
import { nanoid } from 'nanoid';
import {
  JoinBoardPayload, ElementAddPayload, ElementUpdatePayload,
  ElementDeletePayload, CursorMovePayload, HistoryActionPayload,
  CanvasElement,
} from '../../../shared/types';
import { getBoardBySlug, addElement, updateElement, deleteElement } from '../services/boardService';
import {
  addUserToRoom, removeUserFromRoom, getUsersInRoom,
  findUserBoard, assignColor,
} from './rooms';

// Per-board undo/redo stacks
const undoStacks = new Map<string, Map<string, HistoryEntry[]>>();
const redoStacks = new Map<string, Map<string, HistoryEntry[]>>();

interface HistoryEntry {
  type: 'add' | 'update' | 'delete';
  elementId: string;
  before?: CanvasElement;
  after?: CanvasElement;
}

function getStack(map: Map<string, Map<string, HistoryEntry[]>>, boardId: string, userId: string): HistoryEntry[] {
  if (!map.has(boardId)) map.set(boardId, new Map());
  const byUser = map.get(boardId)!;
  if (!byUser.has(userId)) byUser.set(userId, []);
  return byUser.get(userId)!;
}

export function registerHandlers(io: Server, socket: Socket): void {
  socket.on('board:join', async ({ slug, userId, name }: JoinBoardPayload) => {
    const board = await getBoardBySlug(slug);
    if (!board) { socket.emit('error', { message: 'Board not found' }); return; }

    const boardId = String(board._id);
    const color = assignColor();

    addUserToRoom(boardId, { userId, name, color, socketId: socket.id });
    socket.join(boardId);

    // Send full state to joining user
    socket.emit('board:state', {
      boardId,
      slug: board.slug,
      name: board.name,
      elements: board.elements,
      users: getUsersInRoom(boardId),
    });

    // Notify others
    socket.to(boardId).emit('user:joined', { userId, name, color });
    socket.to(boardId).emit('board:users', getUsersInRoom(boardId));

    // Store boardId on socket for cleanup
    (socket as any)._boardId = boardId;
    (socket as any)._userId = userId;
  });

  socket.on('board:leave', () => cleanup(io, socket));

  socket.on('element:add', async ({ element, boardId }: ElementAddPayload) => {
    element.id = element.id || nanoid();
    await addElement(boardId, element);

    // Record undo history
    const userId = (socket as any)._userId;
    getStack(undoStacks, boardId, userId).push({ type: 'add', elementId: element.id, after: element });
    getStack(redoStacks, boardId, userId).length = 0;

    socket.to(boardId).emit('element:added', { element });
  });

  socket.on('element:update', async ({ id, changes, boardId }: ElementUpdatePayload) => {
    await updateElement(boardId, id, changes);
    socket.to(boardId).emit('element:updated', { id, changes });
  });

  socket.on('element:delete', async ({ id, boardId }: ElementDeletePayload) => {
    await deleteElement(boardId, id);

    const userId = (socket as any)._userId;
    getStack(undoStacks, boardId, userId).push({ type: 'delete', elementId: id });
    getStack(redoStacks, boardId, userId).length = 0;

    socket.to(boardId).emit('element:deleted', { id });
  });

  socket.on('cursor:move', ({ position, boardId, userId }: CursorMovePayload) => {
    socket.to(boardId).emit('cursor:moved', { userId, position });
  });

  socket.on('history:undo', async ({ boardId, userId }: HistoryActionPayload) => {
    const entry = getStack(undoStacks, boardId, userId).pop();
    if (!entry) return;
    getStack(redoStacks, boardId, userId).push(entry);

    if (entry.type === 'add') {
      await deleteElement(boardId, entry.elementId);
      io.to(boardId).emit('element:deleted', { id: entry.elementId });
    } else if (entry.type === 'delete' && entry.before) {
      await addElement(boardId, entry.before);
      io.to(boardId).emit('element:added', { element: entry.before });
    } else if (entry.type === 'update' && entry.before) {
      await updateElement(boardId, entry.elementId, entry.before);
      io.to(boardId).emit('element:updated', { id: entry.elementId, changes: entry.before });
    }
  });

  socket.on('history:redo', async ({ boardId, userId }: HistoryActionPayload) => {
    const entry = getStack(redoStacks, boardId, userId).pop();
    if (!entry) return;
    getStack(undoStacks, boardId, userId).push(entry);

    if (entry.type === 'add' && entry.after) {
      await addElement(boardId, entry.after);
      io.to(boardId).emit('element:added', { element: entry.after });
    } else if (entry.type === 'delete') {
      await deleteElement(boardId, entry.elementId);
      io.to(boardId).emit('element:deleted', { id: entry.elementId });
    } else if (entry.type === 'update' && entry.after) {
      await updateElement(boardId, entry.elementId, entry.after);
      io.to(boardId).emit('element:updated', { id: entry.elementId, changes: entry.after });
    }
  });

  socket.on('disconnect', () => cleanup(io, socket));
}

function cleanup(io: Server, socket: Socket): void {
  const boardId = (socket as any)._boardId;
  const userId = (socket as any)._userId;
  if (!boardId || !userId) return;

  removeUserFromRoom(boardId, userId);
  socket.leave(boardId);
  io.to(boardId).emit('user:left', { userId });
  io.to(boardId).emit('board:users', getUsersInRoom(boardId));
}
