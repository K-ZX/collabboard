import { nanoid } from 'nanoid';
import slugify from 'slugify';
import { Board, IBoard } from '../models/Board';
import { CanvasElement } from '../../../shared/types';

export async function createBoard(name: string, userId: string): Promise<IBoard> {
  const base = slugify(name, { lower: true, strict: true });
  const slug = `${base}-${nanoid(6)}`;
  const board = new Board({ name, slug, elements: [], createdBy: userId, collaborators: [userId] });
  return board.save();
}

export async function getBoardBySlug(slug: string): Promise<IBoard | null> {
  return Board.findOne({ slug });
}

export async function addElement(boardId: string, element: CanvasElement): Promise<void> {
  await Board.updateOne({ _id: boardId }, { $push: { elements: element } });
}

export async function updateElement(boardId: string, id: string, changes: Partial<CanvasElement>): Promise<void> {
  const updateFields: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(changes)) {
    updateFields[`elements.$.${key}`] = val;
  }
  await Board.updateOne({ _id: boardId, 'elements.id': id }, { $set: updateFields });
}

export async function deleteElement(boardId: string, id: string): Promise<void> {
  await Board.updateOne({ _id: boardId }, { $pull: { elements: { id } } });
}

export async function getElements(boardId: string): Promise<CanvasElement[]> {
  const board = await Board.findById(boardId).lean();
  return (board?.elements as unknown as CanvasElement[]) ?? [];
}
