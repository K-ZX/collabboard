import React from 'react';
import { useCanvas } from '../../hooks/useCanvas';
import { CursorOverlay } from './CursorOverlay';
import { CursorState, CanvasElement, Point } from '../../types/canvas';

interface Props {
  userId: string;
  cursors: Map<string, CursorState>;
  onAddElement: (el: CanvasElement) => void;
  onDeleteElement: (id: string) => void;
  onCursorMove: (pos: Point) => void;
}

export function BoardCanvas({ userId, cursors, onAddElement, onDeleteElement, onCursorMove }: Props) {
  const { canvasRef, onMouseDown, onMouseMove, onMouseUp, tool } = useCanvas({ userId, onAddElement, onDeleteElement, onCursorMove });
  const cursor = tool === 'eraser' ? 'cursor-cell' : tool === 'select' ? 'cursor-default' : 'cursor-crosshair';

  return (
    <div className="relative flex-1 overflow-hidden">
      <canvas
        ref={canvasRef}
        className={`absolute inset-0 ${cursor}`}
        onMouseDown={onMouseDown}
        onMouseMove={onMouseMove}
        onMouseUp={onMouseUp}
        onMouseLeave={onMouseUp}
      />
      <CursorOverlay cursors={cursors} myUserId={userId} />
    </div>
  );
}
