import React, { useState, useEffect, useCallback } from 'react';
import { nanoid } from 'nanoid';
import { BoardProvider, useBoardContext } from './state/BoardContext';
import { BoardCanvas } from './components/Canvas/BoardCanvas';
import { ToolBar } from './components/Toolbar/ToolBar';
import { BoardHeader } from './components/Board/BoardHeader';
import { useBoardSocket } from './hooks/useBoardSocket';
import { CanvasElement, Point } from './types/canvas';

// Persist user identity
function getUserId() {
  let id = localStorage.getItem('collabboard-userId');
  if (!id) { id = nanoid(); localStorage.setItem('collabboard-userId', id); }
  return id;
}
function getUserName() {
  let name = localStorage.getItem('collabboard-userName');
  if (!name) { name = `User${Math.floor(Math.random() * 9000) + 1000}`; localStorage.setItem('collabboard-userName', name); }
  return name;
}

function parseSlug(): string | null {
  const match = window.location.pathname.match(/^\/board\/([^/]+)/);
  return match ? match[1] : null;
}

const USER_ID = getUserId();
const USER_NAME = getUserName();

function BoardView({ slug }: { slug: string }) {
  const { state, dispatch } = useBoardContext();
  const { users, cursors, boardId, emitCursorMove, emitAddElement, emitDeleteElement, emitUndo, emitRedo } = useBoardSocket(slug, USER_ID, USER_NAME);

  const handleAddElement = useCallback((el: CanvasElement) => emitAddElement(el), [emitAddElement]);
  const handleDeleteElement = useCallback((id: string) => emitDeleteElement(id), [emitDeleteElement]);
  const handleCursorMove = useCallback((pos: Point) => emitCursorMove(pos), [emitCursorMove]);

  const undo = useCallback(() => {
    dispatch({ type: 'UNDO' });
    emitUndo();
  }, [dispatch, emitUndo]);

  const redo = useCallback(() => {
    dispatch({ type: 'REDO' });
    emitRedo();
  }, [dispatch, emitRedo]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey) { e.preventDefault(); undo(); }
      if ((e.ctrlKey || e.metaKey) && (e.key === 'y' || (e.key === 'z' && e.shiftKey))) { e.preventDefault(); redo(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [undo, redo]);

  return (
    <div className="flex flex-col h-screen">
      {state.boardName && (
        <BoardHeader name={state.boardName} slug={slug} users={users} myUserId={USER_ID} />
      )}
      <ToolBar
        onUndo={undo}
        onRedo={redo}
        canUndo={state.undoStack.length > 0}
        canRedo={state.redoStack.length > 0}
      />
      <BoardCanvas
        userId={USER_ID}
        cursors={cursors}
        onAddElement={handleAddElement}
        onDeleteElement={handleDeleteElement}
        onCursorMove={handleCursorMove}
      />
    </div>
  );
}

function Home() {
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const create = async () => {
    if (!name.trim()) return;
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/boards', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-user-id': USER_ID },
        body: JSON.stringify({ name }),
      });
      if (!res.ok) throw new Error('Failed');
      const { slug } = await res.json();
      window.location.href = `/board/${slug}`;
    } catch {
      setError('Could not create board. Is the server running?');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
      <div className="bg-white rounded-2xl shadow-xl p-10 w-[400px] max-w-full text-center">
        <h1 className="text-3xl font-bold text-blue-600 mb-2">CollabBoard</h1>
        <p className="text-gray-500 mb-8">Real-time collaborative whiteboard</p>
        <input
          type="text"
          placeholder="Board name..."
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && create()}
          className="w-full border border-gray-300 rounded-lg px-4 py-3 mb-4 text-sm outline-none focus:ring-2 focus:ring-blue-400"
          autoFocus
        />
        {error && <p className="text-red-500 text-sm mb-3">{error}</p>}
        <button
          onClick={create}
          disabled={loading || !name.trim()}
          className="w-full py-3 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors disabled:opacity-50"
        >
          {loading ? 'Creating…' : 'Create Board'}
        </button>
      </div>
    </div>
  );
}

export default function App() {
  const slug = parseSlug();

  return (
    <BoardProvider>
      {slug ? <BoardView slug={slug} /> : <Home />}
    </BoardProvider>
  );
}
