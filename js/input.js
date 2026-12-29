export class InputHandler {
  constructor(canvas, onDash, onPause, onMute) {
    this.keys = new Set();
    this.canvas = canvas;
    this.onDash = onDash;
    this.onPause = onPause;
    this.onMute = onMute;

    this.pointerActive = false;
    this.pointerTarget = { x: 0, y: 0 };

    this._handleKeyDown = this._handleKeyDown.bind(this);
    this._handleKeyUp = this._handleKeyUp.bind(this);
    this._handlePointerDown = this._handlePointerDown.bind(this);
    this._handlePointerMove = this._handlePointerMove.bind(this);
    this._handlePointerUp = this._handlePointerUp.bind(this);

    window.addEventListener('keydown', this._handleKeyDown);
    window.addEventListener('keyup', this._handleKeyUp);

    canvas.addEventListener('pointerdown', this._handlePointerDown);
    canvas.addEventListener('pointermove', this._handlePointerMove);
    window.addEventListener('pointerup', this._handlePointerUp);
    window.addEventListener('pointercancel', this._handlePointerUp);
  }

  _handleKeyDown(e) {
    const code = e.code;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
      e.preventDefault();
    }

    if (!this.keys.has(code)) {
      if (code === 'Space' || code === 'ShiftLeft' || code === 'ShiftRight') {
        this.onDash?.();
      } else if (code === 'KeyP' || code === 'Escape') {
        this.onPause?.();
      } else if (code === 'KeyM') {
        this.onMute?.();
      }
    }

    this.keys.add(code);
  }

  _handleKeyUp(e) {
    this.keys.delete(e.code);
  }

  _toCanvasCoords(e) {
    const rect = this.canvas.getBoundingClientRect();
    const scaleX = this.canvas.width / rect.width;
    const scaleY = this.canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  }

  _handlePointerDown(e) {
    this.pointerActive = true;
    this.pointerTarget = this._toCanvasCoords(e);
  }

  _handlePointerMove(e) {
    if (!this.pointerActive) return;
    this.pointerTarget = this._toCanvasCoords(e);
  }

  _handlePointerUp() {
    this.pointerActive = false;
  }

  getDirection() {
    let x = 0;
    let y = 0;

    if (this.keys.has('ArrowLeft') || this.keys.has('KeyA')) x -= 1;
    if (this.keys.has('ArrowRight') || this.keys.has('KeyD')) x += 1;
    if (this.keys.has('ArrowUp') || this.keys.has('KeyW')) y -= 1;
    if (this.keys.has('ArrowDown') || this.keys.has('KeyS')) y += 1;

    if (x !== 0 || y !== 0) {
      const len = Math.hypot(x, y);
      return { x: x / len, y: y / len, usingPointer: false };
    }

    return { x: 0, y: 0, usingPointer: this.pointerActive, target: this.pointerTarget };
  }

  destroy() {
    window.removeEventListener('keydown', this._handleKeyDown);
    window.removeEventListener('keyup', this._handleKeyUp);
    this.canvas.removeEventListener('pointerdown', this._handlePointerDown);
    this.canvas.removeEventListener('pointermove', this._handlePointerMove);
    window.removeEventListener('pointerup', this._handlePointerUp);
    window.removeEventListener('pointercancel', this._handlePointerUp);
  }
}
