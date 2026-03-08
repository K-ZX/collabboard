# CLAUDE.md — CollabBoard (Real-Time Collaborative Whiteboard)

## Project Overview
Build a real-time collaborative whiteboard where multiple users can draw, add shapes, and annotate simultaneously. Combines Canvas API, advanced WebSocket patterns, and complex state management.

## Tech Stack
- **Backend:** Node.js, Express, TypeScript, Socket.io
- **Frontend:** React 18+, TypeScript, Vite, HTML5 Canvas
- **Database:** MongoDB with Mongoose (change streams)
- **State:** useReducer + Context for canvas state
- **Styling:** Tailwind CSS

## Project Structure
```
collabboard/
├── server/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── models/
│   │   │   ├── Board.ts
│   │   │   ├── Element.ts
│   │   │   └── Session.ts
│   │   ├── services/
│   │   │   ├── boardService.ts
│   │   │   ├── syncService.ts        # CRDT-lite conflict resolution
│   │   │   └── changeStreamService.ts
│   │   ├── socket/
│   │   │   ├── handlers.ts
│   │   │   └── rooms.ts
│   │   ├── types/
│   │   │   └── canvas.ts             # Shared canvas element types
│   │   └── index.ts
│   └── package.json
├── client/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Canvas/
│   │   │   │   ├── BoardCanvas.tsx
│   │   │   │   ├── CanvasRenderer.ts  # Pure canvas drawing logic
│   │   │   │   └── CursorOverlay.tsx
│   │   │   ├── Toolbar/
│   │   │   │   ├── ToolBar.tsx
│   │   │   │   ├── ColorPicker.tsx
│   │   │   │   └── StrokeWidth.tsx
│   │   │   └── Board/
│   │   │       ├── BoardHeader.tsx
│   │   │       ├── ShareModal.tsx
│   │   │       └── UserAvatars.tsx
│   │   ├── hooks/
│   │   │   ├── useCanvas.ts
│   │   │   ├── useBoardSocket.ts
│   │   │   └── useHistory.ts         # Undo/redo
│   │   ├── state/
│   │   │   ├── canvasReducer.ts
│   │   │   └── BoardContext.tsx
│   │   ├── types/
│   │   │   └── canvas.ts             # Shared with server
│   │   ├── utils/
│   │   │   ├── geometry.ts           # Hit testing, bounding boxes
│   │   │   └── serialization.ts
│   │   └── App.tsx
│   └── package.json
├── shared/
│   └── types.ts                      # Types shared between client/server
└── README.md
```

## Data Models

### CanvasElement (discriminated union)
```typescript
type CanvasElement =
  | { kind: 'freehand'; id: string; points: Point[]; color: string; strokeWidth: number; userId: string }
  | { kind: 'rectangle'; id: string; origin: Point; width: number; height: number; color: string; fill?: string; strokeWidth: number; userId: string }
  | { kind: 'ellipse'; id: string; center: Point; radiusX: number; radiusY: number; color: string; fill?: string; strokeWidth: number; userId: string }
  | { kind: 'line'; id: string; start: Point; end: Point; color: string; strokeWidth: number; userId: string }
  | { kind: 'text'; id: string; position: Point; content: string; fontSize: number; color: string; userId: string }
  | { kind: 'arrow'; id: string; start: Point; end: Point; color: string; strokeWidth: number; userId: string };

interface Point { x: number; y: number }
```

### Board (MongoDB)
```typescript
interface IBoard {
  _id: ObjectId;
  name: string;
  slug: string;                    // For shareable URLs
  elements: CanvasElement[];
  createdBy: ObjectId;
  collaborators: ObjectId[];
  isPublic: boolean;
  createdAt: Date;
  updatedAt: Date;
}
```

### Session
```typescript
interface ISession {
  boardId: ObjectId;
  userId: ObjectId;
  socketId: string;
  cursor: Point;
  color: string;                   // Assigned cursor color
  connectedAt: Date;
}
```

## WebSocket Events

### Client → Server
- `board:join` — Join a board room (by slug)
- `board:leave` — Leave board
- `element:add` — Add new element
- `element:update` — Update element (move, resize, edit)
- `element:delete` — Delete element
- `cursor:move` — Broadcast cursor position
- `history:undo` — Undo last action
- `history:redo` — Redo undone action

### Server → Client
- `board:state` — Full board state on join
- `board:users` — Current users list with cursor colors
- `element:added` — New element from another user
- `element:updated` — Element updated by another user
- `element:deleted` — Element removed
- `cursor:moved` — Other user's cursor position
- `user:joined` — Someone joined the board
- `user:left` — Someone left

## Canvas Rendering Architecture
Separate rendering from React:
1. `BoardCanvas.tsx` — React component, manages ref to canvas element
2. `CanvasRenderer.ts` — Pure class that takes a canvas context and draws elements
3. Use `requestAnimationFrame` for smooth rendering
4. Double-buffering: draw to offscreen canvas, then copy to visible canvas
5. Only re-render dirty regions when possible

## Undo/Redo System
```typescript
interface HistoryEntry {
  type: 'add' | 'update' | 'delete';
  elementId: string;
  before?: CanvasElement;    // State before the action
  after?: CanvasElement;     // State after the action
}
// useHistory hook manages history stack and provides undo/redo functions
// Ctrl+Z / Ctrl+Shift+Z keyboard shortcuts
```

## Key Implementation Details
- Use `nanoid` for element IDs (shared between client and server)
- Canvas coordinate system: track viewport offset and zoom level
- Hit testing: check if mouse click intersects any element's bounding box
- Freehand drawing: collect points on mousemove, simplify with Ramer-Douglas-Peucker
- Shape tools: mousedown sets origin, mousemove previews, mouseup finalizes
- Text tool: create an invisible textarea overlay at click position
- Cursor overlay: separate div layer above canvas, position other users' cursors
- MongoDB change streams watch for external changes and broadcast via Socket.io
- Each user gets a unique cursor color on join (from a preset palette)
- Board auto-saves to MongoDB every 5 seconds (debounced) or on each element:add

## Conflict Resolution (Simple)
- Last-write-wins for element updates
- Element IDs prevent duplicate creation
- Server is the source of truth — clients reconcile on reconnect

## Frontend State Management
```typescript
// canvasReducer handles all canvas state transitions
type CanvasAction =
  | { type: 'ADD_ELEMENT'; element: CanvasElement }
  | { type: 'UPDATE_ELEMENT'; id: string; changes: Partial<CanvasElement> }
  | { type: 'DELETE_ELEMENT'; id: string }
  | { type: 'SET_ELEMENTS'; elements: CanvasElement[] }
  | { type: 'SET_TOOL'; tool: Tool }
  | { type: 'SET_COLOR'; color: string }
  | { type: 'SET_STROKE_WIDTH'; width: number }
  | { type: 'UNDO' }
  | { type: 'REDO' };
```

## Commands
```bash
cd server && npm install && npm run dev
cd client && npm install && npm run dev
```

## Build Order
1. Shared types package for CanvasElement and Point
2. Express + Socket.io server with room management
3. MongoDB Board model and CRUD
4. Socket event handlers for element operations
5. React canvas component with basic freehand drawing
6. CanvasRenderer class for all element types
7. Toolbar with tool selection, color picker, stroke width
8. Multi-user cursors via socket events
9. Undo/redo system
10. Shape tools (rectangle, ellipse, line, arrow, text)
11. Board sharing and invite links
12. MongoDB change streams integration
