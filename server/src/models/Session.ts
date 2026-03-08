import mongoose, { Schema, Document } from 'mongoose';
import { Point } from '../../../shared/types';

export interface ISession extends Document {
  boardId: string;
  userId: string;
  name: string;
  socketId: string;
  cursor: Point;
  color: string;
  connectedAt: Date;
}

const SessionSchema = new Schema<ISession>({
  boardId: { type: String, required: true },
  userId: { type: String, required: true },
  name: { type: String, required: true },
  socketId: { type: String, required: true },
  cursor: { x: Number, y: Number },
  color: { type: String, required: true },
  connectedAt: { type: Date, default: Date.now },
});

export const Session = mongoose.model<ISession>('Session', SessionSchema);
