import React from 'react';
import { BoardUser } from '../../types/canvas';

interface Props { users: BoardUser[]; myUserId: string; }

export function UserAvatars({ users, myUserId }: Props) {
  return (
    <div className="flex -space-x-2">
      {users.map((u) => (
        <div
          key={u.userId}
          title={u.name + (u.userId === myUserId ? ' (you)' : '')}
          className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold ring-2 ring-white"
          style={{ backgroundColor: u.color }}
        >
          {u.name.charAt(0).toUpperCase()}
        </div>
      ))}
    </div>
  );
}
