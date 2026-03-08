export interface Point {
  x: number;
  y: number;
}

export type CanvasElement =
  | { kind: 'freehand'; id: string; points: Point[]; color: string; strokeWidth: number; userId: string }
  | { kind: 'rectangle'; id: string; origin: Point; width: number; height: number; color: string; fill?: string; strokeWidth: number; userId: string }
  | { kind: 'ellipse'; id: string; center: Point; radiusX: number; radiusY: number; color: string; fill?: string; strokeWidth: number; userId: string }
  | { kind: 'line'; id: string; start: Point; end: Point; color: string; strokeWidth: number; userId: string }
  | { kind: 'text'; id: string; position: Point; content: string; fontSize: number; color: string; userId: string }
  | { kind: 'arrow'; id: string; start: Point; end: Point; color: string; strokeWidth: number; userId: string };

export type Tool = 'select' | 'freehand' | 'rectangle' | 'ellipse' | 'line' | 'arrow' | 'text' | 'eraser';

export interface CursorState {
  userId: string;
  name: string;
  color: string;
  position: Point;
}

export interface BoardUser {
  userId: string;
  name: string;
  color: string;
  socketId: string;
}

// WebSocket event payloads
export interface JoinBoardPayload { slug: string; userId: string; name: string; }
export interface ElementAddPayload { element: CanvasElement; boardId: string; }
export interface ElementUpdatePayload { id: string; changes: Partial<CanvasElement>; boardId: string; }
export interface ElementDeletePayload { id: string; boardId: string; }
export interface CursorMovePayload { position: Point; boardId: string; userId: string; }
export interface HistoryActionPayload { boardId: string; userId: string; }

export interface BoardState {
  boardId: string;
  slug: string;
  name: string;
  elements: CanvasElement[];
  users: BoardUser[];
}
