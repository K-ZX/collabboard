import React, { useState } from 'react';

interface Props {
  slug: string;
  onClose: () => void;
}

export function ShareModal({ slug, onClose }: Props) {
  const url = `${window.location.origin}/board/${slug}`;
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50" onClick={onClose}>
      <div
        className="bg-white rounded-xl shadow-xl p-6 w-[420px] max-w-full"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="text-lg font-semibold mb-4">Share Board</h2>
        <p className="text-sm text-gray-600 mb-3">Anyone with this link can view and collaborate on this board.</p>
        <div className="flex gap-2">
          <input
            readOnly
            value={url}
            className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm bg-gray-50 select-all"
            onFocus={(e) => e.target.select()}
          />
          <button
            onClick={copy}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700 transition-colors"
          >
            {copied ? 'Copied!' : 'Copy'}
          </button>
        </div>
        <button onClick={onClose} className="mt-4 text-sm text-gray-500 hover:text-gray-700">Close</button>
      </div>
    </div>
  );
}
