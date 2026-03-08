import { useRef, useEffect, useCallback } from 'react';
import { nanoid } from 'nanoid';
import { CanvasRenderer } from '../components/Canvas/CanvasRenderer';
import { useBoardContext } from '../state/BoardContext';
import { CanvasElement, Point } from '../types/canvas';
import { rdp, hitTestElement } from '../utils/geometry';

interface UseCanvasOptions {
  userId: string;
  onAddElement: (el: CanvasElement) => void;
  onDeleteElement: (id: string) => void;
  onCursorMove: (pos: Point) => void;
}

export function useCanvas({ userId, onAddElement, onDeleteElement, onCursorMove }: UseCanvasOptions) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<CanvasRenderer | null>(null);
  const { state, dispatch } = useBoardContext();

  const isDrawing = useRef(false);
  const startPoint = useRef<Point>({ x: 0, y: 0 });
  const currentPoints = useRef<Point[]>([]);
  const previewElement = useRef<CanvasElement | undefined>(undefined);
  // Always-current ref so the rAF loop never reads a stale closure
  const elementsRef = useRef<CanvasElement[]>(state.elements);

  // Init renderer
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const renderer = new CanvasRenderer(canvas);
    rendererRef.current = renderer;

    const resize = () => {
      renderer.resize(window.innerWidth, window.innerHeight - 56);
      renderer.markDirty();
    };
    resize();
    window.addEventListener('resize', resize);

    renderer.startLoop(
      () => elementsRef.current,
      () => previewElement.current
    );

    return () => {
      renderer.stopLoop();
      window.removeEventListener('resize', resize);
    };
  }, []);

  // Keep the ref in sync and mark dirty whenever elements change
  useEffect(() => {
    elementsRef.current = state.elements;
    rendererRef.current?.markDirty();
  }, [state.elements]);

  const getCanvasPoint = useCallback((e: MouseEvent | React.MouseEvent): Point => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }, []);

  const eraseAt = useCallback((pt: Point) => {
    const hit = elementsRef.current.filter((el) => hitTestElement(pt, el));
    for (const el of hit) {
      dispatch({ type: 'DELETE_ELEMENT', id: el.id });
      onDeleteElement(el.id);
    }
  }, [dispatch, onDeleteElement]);

  const onMouseDown = useCallback((e: React.MouseEvent) => {
    if (e.button !== 0) return;
    const pt = getCanvasPoint(e);
    isDrawing.current = true;
    startPoint.current = pt;
    currentPoints.current = [pt];

    if (state.tool === 'eraser') {
      eraseAt(pt);
      return;
    }
    if (state.tool === 'text') {
      const content = prompt('Enter text:');
      if (!content) { isDrawing.current = false; return; }
      const el: CanvasElement = { kind: 'text', id: nanoid(), userId, position: pt, content, fontSize: 18, color: state.color };
      dispatch({ type: 'ADD_ELEMENT', element: el });
      onAddElement(el);
      isDrawing.current = false;
    }
  }, [state.tool, state.color, userId, dispatch, onAddElement, eraseAt, getCanvasPoint]);

  const onMouseMove = useCallback((e: React.MouseEvent) => {
    const pt = getCanvasPoint(e);
    onCursorMove(pt);
    if (!isDrawing.current) return;
    rendererRef.current?.markDirty();

    const { tool, color, strokeWidth } = state;

    if (tool === 'eraser') {
      eraseAt(pt);
      return;
    }
    currentPoints.current.push(pt);
    const start = startPoint.current;

    if (tool === 'freehand') {
      previewElement.current = { kind: 'freehand', id: 'preview', userId, points: [...currentPoints.current], color, strokeWidth };
    } else if (tool === 'rectangle') {
      previewElement.current = {
        kind: 'rectangle', id: 'preview', userId,
        origin: { x: Math.min(start.x, pt.x), y: Math.min(start.y, pt.y) },
        width: Math.abs(pt.x - start.x), height: Math.abs(pt.y - start.y),
        color, strokeWidth,
      };
    } else if (tool === 'ellipse') {
      previewElement.current = {
        kind: 'ellipse', id: 'preview', userId,
        center: { x: (start.x + pt.x) / 2, y: (start.y + pt.y) / 2 },
        radiusX: Math.abs(pt.x - start.x) / 2, radiusY: Math.abs(pt.y - start.y) / 2,
        color, strokeWidth,
      };
    } else if (tool === 'line') {
      previewElement.current = { kind: 'line', id: 'preview', userId, start, end: pt, color, strokeWidth };
    } else if (tool === 'arrow') {
      previewElement.current = { kind: 'arrow', id: 'preview', userId, start, end: pt, color, strokeWidth };
    }
  }, [state, userId, onCursorMove, eraseAt, getCanvasPoint]);

  const onMouseUp = useCallback((e: React.MouseEvent) => {
    if (!isDrawing.current) return;
    isDrawing.current = false;
    previewElement.current = undefined;
    rendererRef.current?.markDirty();

    const pt = getCanvasPoint(e);
    const { tool, color, strokeWidth } = state;

    if (tool === 'eraser') { currentPoints.current = []; return; }
    const start = startPoint.current;
    let el: CanvasElement | null = null;

    if (tool === 'freehand') {
      const simplified = rdp(currentPoints.current, 2);
      if (simplified.length < 2) return;
      el = { kind: 'freehand', id: nanoid(), userId, points: simplified, color, strokeWidth };
    } else if (tool === 'rectangle') {
      const w = Math.abs(pt.x - start.x);
      const h = Math.abs(pt.y - start.y);
      if (w < 4 || h < 4) return;
      el = { kind: 'rectangle', id: nanoid(), userId, origin: { x: Math.min(start.x, pt.x), y: Math.min(start.y, pt.y) }, width: w, height: h, color, strokeWidth };
    } else if (tool === 'ellipse') {
      const rx = Math.abs(pt.x - start.x) / 2;
      const ry = Math.abs(pt.y - start.y) / 2;
      if (rx < 4 || ry < 4) return;
      el = { kind: 'ellipse', id: nanoid(), userId, center: { x: (start.x + pt.x) / 2, y: (start.y + pt.y) / 2 }, radiusX: rx, radiusY: ry, color, strokeWidth };
    } else if (tool === 'line') {
      const dx = pt.x - start.x, dy = pt.y - start.y;
      if (Math.sqrt(dx * dx + dy * dy) < 4) return;
      el = { kind: 'line', id: nanoid(), userId, start, end: pt, color, strokeWidth };
    } else if (tool === 'arrow') {
      const dx = pt.x - start.x, dy = pt.y - start.y;
      if (Math.sqrt(dx * dx + dy * dy) < 4) return;
      el = { kind: 'arrow', id: nanoid(), userId, start, end: pt, color, strokeWidth };
    }

    if (el) {
      dispatch({ type: 'ADD_ELEMENT', element: el });
      onAddElement(el);
    }
    currentPoints.current = [];
  }, [state, userId, dispatch, onAddElement, getCanvasPoint]);

  return { canvasRef, onMouseDown, onMouseMove, onMouseUp, tool: state.tool };
}
