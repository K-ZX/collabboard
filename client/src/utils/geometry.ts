import { Point } from '../types/canvas';

function perpendicularDist(pt: Point, start: Point, end: Point): number {
  const dx = end.x - start.x, dy = end.y - start.y;
  const len = Math.sqrt(dx * dx + dy * dy);
  if (len === 0) return Math.sqrt((pt.x - start.x) ** 2 + (pt.y - start.y) ** 2);
  return Math.abs(dy * pt.x - dx * pt.y + end.x * start.y - end.y * start.x) / len;
}

/** Ramer-Douglas-Peucker path simplification */
export function rdp(points: Point[], epsilon: number): Point[] {
  if (points.length <= 2) return points;
  let maxDist = 0, index = 0;
  for (let i = 1; i < points.length - 1; i++) {
    const d = perpendicularDist(points[i], points[0], points[points.length - 1]);
    if (d > maxDist) { maxDist = d; index = i; }
  }
  if (maxDist > epsilon) {
    return [...rdp(points.slice(0, index + 1), epsilon).slice(0, -1), ...rdp(points.slice(index), epsilon)];
  }
  return [points[0], points[points.length - 1]];
}

export function hitTestElement(pt: Point, el: { kind: string; [k: string]: unknown }): boolean {
  const pad = 8;
  switch (el.kind) {
    case 'rectangle': {
      const { origin, width, height } = el as any;
      return pt.x >= origin.x - pad && pt.x <= origin.x + width + pad && pt.y >= origin.y - pad && pt.y <= origin.y + height + pad;
    }
    case 'ellipse': {
      const { center, radiusX, radiusY } = el as any;
      return ((pt.x - center.x) / (radiusX + pad)) ** 2 + ((pt.y - center.y) / (radiusY + pad)) ** 2 <= 1;
    }
    case 'line':
    case 'arrow': {
      const { start, end } = el as any;
      const dx = end.x - start.x, dy = end.y - start.y;
      const len = Math.sqrt(dx * dx + dy * dy);
      if (len === 0) return false;
      const t = Math.max(0, Math.min(1, ((pt.x - start.x) * dx + (pt.y - start.y) * dy) / (len * len)));
      const nearX = start.x + t * dx, nearY = start.y + t * dy;
      return Math.sqrt((pt.x - nearX) ** 2 + (pt.y - nearY) ** 2) <= pad;
    }
    case 'freehand': {
      const { points } = el as any;
      if (!points || points.length === 0) return false;
      for (let i = 1; i < points.length; i++) {
        const a = points[i - 1], b = points[i];
        const dx = b.x - a.x, dy = b.y - a.y;
        const len = Math.sqrt(dx * dx + dy * dy);
        if (len === 0) {
          if (Math.sqrt((pt.x - a.x) ** 2 + (pt.y - a.y) ** 2) <= pad) return true;
          continue;
        }
        const t = Math.max(0, Math.min(1, ((pt.x - a.x) * dx + (pt.y - a.y) * dy) / (len * len)));
        const nearX = a.x + t * dx, nearY = a.y + t * dy;
        if (Math.sqrt((pt.x - nearX) ** 2 + (pt.y - nearY) ** 2) <= pad) return true;
      }
      return false;
    }
    case 'text': {
      const { position, content, fontSize } = el as any;
      const approxWidth = (content?.length ?? 0) * fontSize * 0.6;
      const approxHeight = fontSize;
      return pt.x >= position.x - pad && pt.x <= position.x + approxWidth + pad &&
             pt.y >= position.y - approxHeight - pad && pt.y <= position.y + pad;
    }
    default: return false;
  }
}
