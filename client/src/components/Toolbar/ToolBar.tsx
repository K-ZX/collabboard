import React from 'react';
import { useBoardContext } from '../../state/BoardContext';
import { ColorPicker } from './ColorPicker';
import { StrokeWidth } from './StrokeWidth';
import { Tool } from '../../types/canvas';

const TOOLS: { id: Tool; label: string; icon: string }[] = [
  { id: 'select', label: 'Select', icon: '↖' },
  { id: 'freehand', label: 'Draw', icon: '✏️' },
  { id: 'rectangle', label: 'Rectangle', icon: '▭' },
  { id: 'ellipse', label: 'Ellipse', icon: '⬭' },
  { id: 'line', label: 'Line', icon: '╱' },
  { id: 'arrow', label: 'Arrow', icon: '→' },
  { id: 'text', label: 'Text', icon: 'T' },
  { id: 'eraser', label: 'Eraser', icon: '⌫' },
];

interface Props {
  onUndo: () => void;
  onRedo: () => void;
  canUndo: boolean;
  canRedo: boolean;
}

export function ToolBar({ onUndo, onRedo, canUndo, canRedo }: Props) {
  const { state, dispatch } = useBoardContext();

  return (
    <div className="flex items-center gap-3 px-4 h-14 bg-white border-b border-gray-200 shadow-sm z-10">
      {/* Tool buttons */}
      <div className="flex gap-1">
        {TOOLS.map(({ id, label, icon }) => (
          <button
            key={id}
            title={label}
            onClick={() => dispatch({ type: 'SET_TOOL', tool: id })}
            className={`w-9 h-9 rounded flex items-center justify-center text-lg transition-colors ${
              state.tool === id ? 'bg-blue-100 text-blue-600 ring-2 ring-blue-400' : 'hover:bg-gray-100 text-gray-700'
            }`}
          >
            {icon}
          </button>
        ))}
      </div>

      <div className="w-px h-8 bg-gray-200" />

      {/* Color */}
      <ColorPicker color={state.color} onChange={(c) => dispatch({ type: 'SET_COLOR', color: c })} />

      <div className="w-px h-8 bg-gray-200" />

      {/* Stroke width */}
      <StrokeWidth value={state.strokeWidth} onChange={(w) => dispatch({ type: 'SET_STROKE_WIDTH', width: w })} />

      <div className="w-px h-8 bg-gray-200" />

      {/* Undo / Redo */}
      <button
        onClick={onUndo}
        disabled={!canUndo}
        className="px-3 py-1.5 text-sm rounded hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed"
        title="Undo (Ctrl+Z)"
      >
        ↩ Undo
      </button>
      <button
        onClick={onRedo}
        disabled={!canRedo}
        className="px-3 py-1.5 text-sm rounded hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed"
        title="Redo (Ctrl+Shift+Z)"
      >
        ↪ Redo
      </button>
    </div>
  );
}
