export class DrawingBoard {
  constructor(canvas, { onStart, onChange }) {
    this.canvas = canvas; this.context = canvas.getContext('2d', { willReadFrequently: true });
    this.onStart = onStart; this.onChange = onChange;
    this.strokes = []; this.redoStack = []; this.brushSize = 26; this.activePointer = null;
    this.paintBackground();
    canvas.addEventListener('pointerdown', event => this.start(event));
    canvas.addEventListener('pointermove', event => this.move(event));
    canvas.addEventListener('pointerup', event => this.end(event));
    canvas.addEventListener('pointercancel', event => this.end(event));
    canvas.addEventListener('lostpointercapture', event => this.end(event));
  }
  point(event) {
    const rect = this.canvas.getBoundingClientRect();
    return { x: (event.clientX - rect.left) * this.canvas.width / rect.width, y: (event.clientY - rect.top) * this.canvas.height / rect.height };
  }
  paintBackground() {
    this.context.fillStyle = '#000'; this.context.fillRect(0, 0, this.canvas.width, this.canvas.height);
  }
  dot(point, size) {
    const c = this.context; c.fillStyle = '#fff'; c.beginPath(); c.arc(point.x, point.y, size / 2, 0, Math.PI * 2); c.fill();
  }
  line(a, b, size) {
    const c = this.context; c.strokeStyle = '#fff'; c.lineWidth = size; c.lineCap = c.lineJoin = 'round';
    c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke();
  }
  start(event) {
    if (this.activePointer !== null || event.button !== 0 || !event.isPrimary) return;
    event.preventDefault(); this.activePointer = event.pointerId;
    this.canvas.setPointerCapture(event.pointerId);
    this.current = { size: this.brushSize, points: [this.point(event)] };
    this.redoStack = []; this.onStart(); this.dot(this.current.points[0], this.current.size);
  }
  move(event) {
    if (event.pointerId !== this.activePointer) return;
    event.preventDefault();
    const events = event.getCoalescedEvents?.() || [event];
    for (const sample of (events.length ? events : [event])) {
      const next = this.point(sample), previous = this.current.points.at(-1);
      this.line(previous, next, this.current.size); this.current.points.push(next);
    }
  }
  end(event) {
    if (event.pointerId !== this.activePointer) return;
    const pointer = this.activePointer;
    if (event.type === 'pointerup') this.move(event);
    this.activePointer = null; this.strokes.push(this.current); this.current = null;
    if (this.canvas.hasPointerCapture(pointer)) this.canvas.releasePointerCapture(pointer);
    this.onChange();
  }
  redraw() {
    this.paintBackground();
    for (const stroke of this.strokes) {
      this.dot(stroke.points[0], stroke.size);
      for (let i = 1; i < stroke.points.length; i++) this.line(stroke.points[i - 1], stroke.points[i], stroke.size);
    }
    this.onStart(); this.onChange();
  }
  undo() { if (this.activePointer === null && this.strokes.length) { this.redoStack.push(this.strokes.pop()); this.redraw(); } }
  redo() { if (this.activePointer === null && this.redoStack.length) { this.strokes.push(this.redoStack.pop()); this.redraw(); } }
  clear() {
    if (this.activePointer !== null) { const pointer = this.activePointer; this.activePointer = null; this.current = null; if (this.canvas.hasPointerCapture(pointer)) this.canvas.releasePointerCapture(pointer); }
    this.strokes = []; this.redoStack = []; this.redraw();
  }
}
