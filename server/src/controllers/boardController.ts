import { Request, Response } from 'express';
import { nanoid } from 'nanoid';
import { createBoard, getBoardBySlug } from '../services/boardService';

export async function createBoardHandler(req: Request, res: Response): Promise<void> {
  const { name } = req.body;
  if (!name) { res.status(400).json({ error: 'name required' }); return; }
  const userId = (req.headers['x-user-id'] as string) || nanoid();
  const board = await createBoard(name, userId);
  res.status(201).json({ boardId: board._id, slug: board.slug, name: board.name });
}

export async function getBoardHandler(req: Request, res: Response): Promise<void> {
  const board = await getBoardBySlug(req.params.slug);
  if (!board) { res.status(404).json({ error: 'Not found' }); return; }
  res.json({ boardId: board._id, slug: board.slug, name: board.name, elements: board.elements, isPublic: board.isPublic });
}
