import { useEffect, useRef, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { useBoardContext } from '../state/BoardContext';
import { BoardUser, CursorState, Point, CanvasElement } from '../types/canvas';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:3001';

let socketInstance: Socket | null = null;

export function getSocket(): Socket {
  if (!socketInstance) {
    socketInstance = io(SOCKET_URL, { autoConnect: false });
  }
  return socketInstance;
}

export function useBoardSocket(slug: string | null, userId: string, userName: string) {
  const { dispatch } = useBoardContext();
  const [users, setUsers] = useState<BoardUser[]>([]);
  const [cursors, setCursors] = useState<Map<string, CursorState>>(new Map());
  const [boardId, setBoardId] = useState<string | null>(null);
  const socketRef = useRef<Socket>(getSocket());

  useEffect(() => {
    if (!slug) return;
    const socket = socketRef.current;
    if (!socket.connected) socket.connect();

    socket.emit('board:join', { slug, userId, name: userName });

    socket.on('board:state', (data) => {
      dispatch({ type: 'SET_BOARD', boardId: data.boardId, slug: data.slug, name: data.name, elements: data.elements });
      setUsers(data.users);
      setBoardId(data.boardId);
    });

    socket.on('board:users', (users: BoardUser[]) => setUsers(users));

    socket.on('user:joined', (user: BoardUser) => {
      setUsers((prev) => [...prev.filter((u) => u.userId !== user.userId), user]);
    });

    socket.on('user:left', ({ userId: uid }: { userId: string }) => {
      setUsers((prev) => prev.filter((u) => u.userId !== uid));
      setCursors((prev) => { const m = new Map(prev); m.delete(uid); return m; });
    });

    socket.on('element:added', ({ element }: { element: CanvasElement }) => {
      dispatch({ type: 'REMOTE_ADD', element });
    });

    socket.on('element:updated', ({ id, changes }: { id: string; changes: Partial<CanvasElement> }) => {
      dispatch({ type: 'REMOTE_UPDATE', id, changes });
    });

    socket.on('element:deleted', ({ id }: { id: string }) => {
      dispatch({ type: 'REMOTE_DELETE', id });
    });

    socket.on('cursor:moved', ({ userId: uid, position }: { userId: string; position: Point }) => {
      setCursors((prev) => {
        const m = new Map(prev);
        const user = users.find((u) => u.userId === uid);
        if (user) m.set(uid, { userId: uid, name: user.name, color: user.color, position });
        return m;
      });
    });

    socket.on('board:synced', ({ elements }: { elements: CanvasElement[] }) => {
      dispatch({ type: 'SET_ELEMENTS', elements });
    });

    return () => {
      socket.off('board:state');
      socket.off('board:users');
      socket.off('user:joined');
      socket.off('user:left');
      socket.off('element:added');
      socket.off('element:updated');
      socket.off('element:deleted');
      socket.off('cursor:moved');
      socket.off('board:synced');
      if (boardId) socket.emit('board:leave');
    };
  }, [slug]);

  function emitCursorMove(position: Point) {
    if (boardId) socketRef.current.emit('cursor:move', { position, boardId, userId });
  }

  function emitAddElement(element: CanvasElement) {
    if (boardId) socketRef.current.emit('element:add', { element, boardId });
  }

  function emitUpdateElement(id: string, changes: Partial<CanvasElement>) {
    if (boardId) socketRef.current.emit('element:update', { id, changes, boardId });
  }

  function emitDeleteElement(id: string) {
    if (boardId) socketRef.current.emit('element:delete', { id, boardId });
  }

  function emitUndo() {
    if (boardId) socketRef.current.emit('history:undo', { boardId, userId });
  }

  function emitRedo() {
    if (boardId) socketRef.current.emit('history:redo', { boardId, userId });
  }

  return { users, cursors, boardId, emitCursorMove, emitAddElement, emitUpdateElement, emitDeleteElement, emitUndo, emitRedo };
}
