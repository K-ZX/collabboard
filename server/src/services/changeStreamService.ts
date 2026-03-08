import { Server } from 'socket.io';
import { Board } from '../models/Board';

export function startChangeStream(io: Server): void {
  const changeStream = Board.watch([], { fullDocument: 'updateLookup' });

  changeStream.on('change', (change) => {
    if (change.operationType === 'update' && change.fullDocument) {
      const boardId = String(change.fullDocument._id);
      // Broadcast updated elements to all clients in the room
      io.to(boardId).emit('board:synced', {
        elements: change.fullDocument.elements,
      });
    }
  });

  changeStream.on('error', (err) => {
    console.error('Change stream error:', err);
  });
}
