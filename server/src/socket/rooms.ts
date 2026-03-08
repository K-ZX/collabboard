import { BoardUser } from '../../../shared/types';

// In-memory room state: boardId -> users
const rooms = new Map<string, Map<string, BoardUser>>();

const CURSOR_COLORS = [
  '#ef4444', '#f97316', '#eab308', '#22c55e',
  '#06b6d4', '#3b82f6', '#8b5cf6', '#ec4899',
];

let colorIndex = 0;

export function assignColor(): string {
  const color = CURSOR_COLORS[colorIndex % CURSOR_COLORS.length];
  colorIndex++;
  return color;
}

export function addUserToRoom(boardId: string, user: BoardUser): void {
  if (!rooms.has(boardId)) rooms.set(boardId, new Map());
  rooms.get(boardId)!.set(user.userId, user);
}

export function removeUserFromRoom(boardId: string, userId: string): void {
  rooms.get(boardId)?.delete(userId);
  if (rooms.get(boardId)?.size === 0) rooms.delete(boardId);
}

export function getUsersInRoom(boardId: string): BoardUser[] {
  return Array.from(rooms.get(boardId)?.values() ?? []);
}

export function findUserBoard(socketId: string): { boardId: string; userId: string } | null {
  for (const [boardId, users] of rooms) {
    for (const [userId, user] of users) {
      if (user.socketId === socketId) return { boardId, userId };
    }
  }
  return null;
}
