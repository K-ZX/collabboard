import React from 'react';

const PRESET_COLORS = [
  '#1e1e1e', '#ef4444', '#f97316', '#eab308',
  '#22c55e', '#3b82f6', '#8b5cf6', '#ec4899',
  '#ffffff',
];

interface Props {
  color: string;
  onChange: (color: string) => void;
}

export function ColorPicker({ color, onChange }: Props) {
  return (
    <div className="flex items-center gap-1 flex-wrap max-w-[120px]">
      {PRESET_COLORS.map((c) => (
        <button
          key={c}
          title={c}
          onClick={() => onChange(c)}
          className="w-6 h-6 rounded-full border-2 transition-transform hover:scale-110"
          style={{
            backgroundColor: c,
            borderColor: c === color ? '#2563eb' : 'transparent',
            outline: c === color ? '2px solid #2563eb' : 'none',
          }}
        />
      ))}
      <input
        type="color"
        value={color}
        onChange={(e) => onChange(e.target.value)}
        className="w-6 h-6 cursor-pointer rounded border border-gray-300"
        title="Custom color"
      />
    </div>
  );
}
