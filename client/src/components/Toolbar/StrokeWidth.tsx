import React from 'react';

interface Props {
  value: number;
  onChange: (w: number) => void;
}

export function StrokeWidth({ value, onChange }: Props) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-xs text-gray-500">Width</span>
      <input
        type="range"
        min={1}
        max={20}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-20 accent-blue-500"
      />
      <span className="text-xs w-4 text-center">{value}</span>
    </div>
  );
}
