import mongoose, { Schema, Document, Types } from 'mongoose';
import { CanvasElement } from '../../../shared/types';

export interface IBoard extends Document {
  name: string;
  slug: string;
  elements: CanvasElement[];
  createdBy: string;
  collaborators: string[];
  isPublic: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const PointSchema = new Schema({ x: Number, y: Number }, { _id: false });

const CanvasElementSchema = new Schema(
  {
    kind: { type: String, required: true, enum: ['freehand', 'rectangle', 'ellipse', 'line', 'text', 'arrow'] },
    id: { type: String, required: true },
    userId: { type: String, required: true },
    color: String,
    strokeWidth: Number,
    // freehand
    points: [PointSchema],
    // rectangle
    origin: PointSchema,
    width: Number,
    height: Number,
    fill: String,
    // ellipse
    center: PointSchema,
    radiusX: Number,
    radiusY: Number,
    // line / arrow
    start: PointSchema,
    end: PointSchema,
    // text
    position: PointSchema,
    content: String,
    fontSize: Number,
  },
  { _id: false }
);

const BoardSchema = new Schema<IBoard>(
  {
    name: { type: String, required: true },
    slug: { type: String, required: true, unique: true },
    elements: [CanvasElementSchema],
    createdBy: { type: String, required: true },
    collaborators: [String],
    isPublic: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const Board = mongoose.model<IBoard>('Board', BoardSchema);
