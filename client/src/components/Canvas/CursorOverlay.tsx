import React from 'react';
import { CursorState } from '../../types/canvas';

interface Props {
  cursors: Map<string, CursorState>;
  myUserId: string;
}

export function CursorOverlay({ cursors, myUserId }: Props) {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {Array.from(cursors.values())
        .filter((c) => c.userId !== myUserId)
        .map((c) => (
          <div
            key={c.userId}
            className="absolute flex items-start gap-1 transition-transform duration-75"
            style={{ transform: `translate(${c.position.x}px, ${c.position.y}px)` }}
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill={c.color}>
              <path d="M0 0 L0 12 L4 9 L7 15 L9 14 L6 8 L11 8 Z" />
            </svg>
            <span
              className="rounded px-1 text-xs text-white font-medium whitespace-nowrap"
              style={{ backgroundColor: c.color }}
            >
              {c.name}
            </span>
          </div>
        ))}
    </div>
  );
}
