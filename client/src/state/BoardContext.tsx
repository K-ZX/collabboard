import React, { createContext, useContext, useReducer, ReactNode } from 'react';
import { canvasReducer, CanvasState, CanvasAction, initialState } from './canvasReducer';

interface BoardContextValue {
  state: CanvasState;
  dispatch: React.Dispatch<CanvasAction>;
}

const BoardContext = createContext<BoardContextValue | null>(null);

export function BoardProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(canvasReducer, initialState);
  return <BoardContext.Provider value={{ state, dispatch }}>{children}</BoardContext.Provider>;
}

export function useBoardContext(): BoardContextValue {
  const ctx = useContext(BoardContext);
  if (!ctx) throw new Error('useBoardContext must be used inside BoardProvider');
  return ctx;
}
