import { CanvasElement, Tool } from '../types/canvas';

export interface HistoryEntry {
  type: 'add' | 'update' | 'delete';
  elementId: string;
  before?: CanvasElement;
  after?: CanvasElement;
}

export interface CanvasState {
  elements: CanvasElement[];
  tool: Tool;
  color: string;
  strokeWidth: number;
  undoStack: HistoryEntry[];
  redoStack: HistoryEntry[];
  boardId: string | null;
  boardSlug: string | null;
  boardName: string | null;
}

export type CanvasAction =
  | { type: 'ADD_ELEMENT'; element: CanvasElement }
  | { type: 'UPDATE_ELEMENT'; id: string; changes: Partial<CanvasElement> }
  | { type: 'DELETE_ELEMENT'; id: string }
  | { type: 'SET_ELEMENTS'; elements: CanvasElement[] }
  | { type: 'SET_TOOL'; tool: Tool }
  | { type: 'SET_COLOR'; color: string }
  | { type: 'SET_STROKE_WIDTH'; width: number }
  | { type: 'SET_BOARD'; boardId: string; slug: string; name: string; elements: CanvasElement[] }
  | { type: 'UNDO' }
  | { type: 'REDO' }
  // Remote events — no history
  | { type: 'REMOTE_ADD'; element: CanvasElement }
  | { type: 'REMOTE_UPDATE'; id: string; changes: Partial<CanvasElement> }
  | { type: 'REMOTE_DELETE'; id: string };

export const initialState: CanvasState = {
  elements: [],
  tool: 'freehand',
  color: '#1e1e1e',
  strokeWidth: 3,
  undoStack: [],
  redoStack: [],
  boardId: null,
  boardSlug: null,
  boardName: null,
};

export function canvasReducer(state: CanvasState, action: CanvasAction): CanvasState {
  switch (action.type) {
    case 'SET_BOARD':
      return {
        ...state,
        boardId: action.boardId,
        boardSlug: action.slug,
        boardName: action.name,
        elements: action.elements,
        undoStack: [],
        redoStack: [],
      };

    case 'ADD_ELEMENT': {
      const entry: HistoryEntry = { type: 'add', elementId: action.element.id, after: action.element };
      return {
        ...state,
        elements: [...state.elements, action.element],
        undoStack: [...state.undoStack, entry],
        redoStack: [],
      };
    }

    case 'UPDATE_ELEMENT': {
      const before = state.elements.find((e) => e.id === action.id);
      const entry: HistoryEntry = { type: 'update', elementId: action.id, before, after: { ...before, ...action.changes } as CanvasElement };
      return {
        ...state,
        elements: state.elements.map((el) =>
          el.id === action.id ? ({ ...el, ...action.changes } as CanvasElement) : el
        ),
        undoStack: [...state.undoStack, entry],
        redoStack: [],
      };
    }

    case 'DELETE_ELEMENT': {
      const before = state.elements.find((e) => e.id === action.id);
      const entry: HistoryEntry = { type: 'delete', elementId: action.id, before };
      return {
        ...state,
        elements: state.elements.filter((el) => el.id !== action.id),
        undoStack: [...state.undoStack, entry],
        redoStack: [],
      };
    }

    case 'SET_ELEMENTS':
      return { ...state, elements: action.elements };

    case 'SET_TOOL':
      return { ...state, tool: action.tool };

    case 'SET_COLOR':
      return { ...state, color: action.color };

    case 'SET_STROKE_WIDTH':
      return { ...state, strokeWidth: action.width };

    case 'UNDO': {
      if (state.undoStack.length === 0) return state;
      const stack = [...state.undoStack];
      const entry = stack.pop()!;
      let elements = [...state.elements];
      if (entry.type === 'add') elements = elements.filter((e) => e.id !== entry.elementId);
      else if (entry.type === 'delete' && entry.before) elements = [...elements, entry.before];
      else if (entry.type === 'update' && entry.before)
        elements = elements.map((e) => (e.id === entry.elementId ? entry.before! : e));
      return { ...state, elements, undoStack: stack, redoStack: [...state.redoStack, entry] };
    }

    case 'REDO': {
      if (state.redoStack.length === 0) return state;
      const rstack = [...state.redoStack];
      const entry = rstack.pop()!;
      let elements = [...state.elements];
      if (entry.type === 'add' && entry.after) elements = [...elements, entry.after];
      else if (entry.type === 'delete') elements = elements.filter((e) => e.id !== entry.elementId);
      else if (entry.type === 'update' && entry.after)
        elements = elements.map((e) => (e.id === entry.elementId ? entry.after! : e));
      return { ...state, elements, undoStack: [...state.undoStack, entry], redoStack: rstack };
    }

    // Remote mutations — no history tracking
    case 'REMOTE_ADD':
      return { ...state, elements: [...state.elements, action.element] };

    case 'REMOTE_UPDATE':
      return {
        ...state,
        elements: state.elements.map((el) =>
          el.id === action.id ? ({ ...el, ...action.changes } as CanvasElement) : el
        ),
      };

    case 'REMOTE_DELETE':
      return { ...state, elements: state.elements.filter((el) => el.id !== action.id) };

    default:
      return state;
  }
}
