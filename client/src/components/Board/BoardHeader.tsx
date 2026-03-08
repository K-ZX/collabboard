import React, { useState } from 'react';
import { BoardUser } from '../../types/canvas';
import { UserAvatars } from './UserAvatars';
import { ShareModal } from './ShareModal';

interface Props {
  name: string;
  slug: string;
  users: BoardUser[];
  myUserId: string;
}

export function BoardHeader({ name, slug, users, myUserId }: Props) {
  const [showShare, setShowShare] = useState(false);

  return (
    <>
      <div className="flex items-center justify-between px-4 h-14 bg-white border-b border-gray-200 shadow-sm z-10">
        <div className="flex items-center gap-3">
          <span className="text-xl font-bold text-blue-600">CollabBoard</span>
          <span className="text-gray-400">|</span>
          <span className="font-medium text-gray-800 truncate max-w-xs">{name}</span>
        </div>
        <div className="flex items-center gap-4">
          <UserAvatars users={users} myUserId={myUserId} />
          <button
            onClick={() => setShowShare(true)}
            className="px-4 py-1.5 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700 transition-colors"
          >
            Share
          </button>
        </div>
      </div>
      {showShare && <ShareModal slug={slug} onClose={() => setShowShare(false)} />}
    </>
  );
}
