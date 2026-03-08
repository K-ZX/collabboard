import { CanvasElement, Point } from '../../types/canvas';

export class CanvasRenderer {
  private ctx: CanvasRenderingContext2D;
  private offscreen: HTMLCanvasElement;
  private offCtx: CanvasRenderingContext2D;
  private rafId = 0;
  private dirty = true;

  constructor(canvas: HTMLCanvasElement) {
    this.ctx = canvas.getContext('2d')!;
    this.offscreen = document.createElement('canvas');
    this.offscreen.width = canvas.width;
    this.offscreen.height = canvas.height;
    this.offCtx = this.offscreen.getContext('2d')!;
  }

  resize(width: number, height: number) {
    this.ctx.canvas.width = width;
    this.ctx.canvas.height = height;
    this.offscreen.width = width;
    this.offscreen.height = height;
    this.markDirty();
  }

  markDirty() { this.dirty = true; }

  render(elements: CanvasElement[], preview?: CanvasElement) {
    if (!this.dirty) return;
    this.dirty = false;

    this.offCtx.clearRect(0, 0, this.offscreen.width, this.offscreen.height);
    this.offCtx.fillStyle = '#fafafa';
    this.offCtx.fillRect(0, 0, this.offscreen.width, this.offscreen.height);

    for (const el of elements) this.drawElement(this.offCtx, el);
    if (preview) this.drawElement(this.offCtx, preview);

    this.ctx.clearRect(0, 0, this.ctx.canvas.width, this.ctx.canvas.height);
    this.ctx.drawImage(this.offscreen, 0, 0);
  }

  startLoop(getElements: () => CanvasElement[], getPreview: () => CanvasElement | undefined) {
    const loop = () => {
      this.render(getElements(), getPreview());
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  stopLoop() { cancelAnimationFrame(this.rafId); }

  private drawElement(ctx: CanvasRenderingContext2D, el: CanvasElement) {
    ctx.save();
    ctx.strokeStyle = el.color;
    ctx.fillStyle = el.color;
    ctx.lineWidth = 'strokeWidth' in el ? (el.strokeWidth ?? 2) : 2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    switch (el.kind) {
      case 'freehand': this.drawFreehand(ctx, el.points); break;
      case 'rectangle': this.drawRect(ctx, el.origin, el.width, el.height, el.fill); break;
      case 'ellipse': this.drawEllipse(ctx, el.center, el.radiusX, el.radiusY, el.fill); break;
      case 'line': this.drawLine(ctx, el.start, el.end); break;
      case 'arrow': this.drawArrow(ctx, el.start, el.end); break;
      case 'text': this.drawText(ctx, el.position, el.content, el.fontSize, el.color); break;
    }
    ctx.restore();
  }

  private drawFreehand(ctx: CanvasRenderingContext2D, points: Point[]) {
    if (points.length < 2) return;
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i++) {
      const mid = { x: (points[i - 1].x + points[i].x) / 2, y: (points[i - 1].y + points[i].y) / 2 };
      ctx.quadraticCurveTo(points[i - 1].x, points[i - 1].y, mid.x, mid.y);
    }
    ctx.stroke();
  }

  private drawRect(ctx: CanvasRenderingContext2D, origin: Point, width: number, height: number, fill?: string) {
    ctx.beginPath();
    ctx.rect(origin.x, origin.y, width, height);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    ctx.stroke();
  }

  private drawEllipse(ctx: CanvasRenderingContext2D, center: Point, rx: number, ry: number, fill?: string) {
    ctx.beginPath();
    ctx.ellipse(center.x, center.y, Math.abs(rx), Math.abs(ry), 0, 0, Math.PI * 2);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    ctx.stroke();
  }

  private drawLine(ctx: CanvasRenderingContext2D, start: Point, end: Point) {
    ctx.beginPath();
    ctx.moveTo(start.x, start.y);
    ctx.lineTo(end.x, end.y);
    ctx.stroke();
  }

  private drawArrow(ctx: CanvasRenderingContext2D, start: Point, end: Point) {
    this.drawLine(ctx, start, end);
    const angle = Math.atan2(end.y - start.y, end.x - start.x);
    const headLen = 14;
    ctx.beginPath();
    ctx.moveTo(end.x, end.y);
    ctx.lineTo(end.x - headLen * Math.cos(angle - Math.PI / 6), end.y - headLen * Math.sin(angle - Math.PI / 6));
    ctx.moveTo(end.x, end.y);
    ctx.lineTo(end.x - headLen * Math.cos(angle + Math.PI / 6), end.y - headLen * Math.sin(angle + Math.PI / 6));
    ctx.stroke();
  }

  private drawText(ctx: CanvasRenderingContext2D, pos: Point, content: string, fontSize: number, color: string) {
    ctx.font = `${fontSize}px system-ui, sans-serif`;
    ctx.fillStyle = color;
    ctx.fillText(content, pos.x, pos.y);
  }
}
