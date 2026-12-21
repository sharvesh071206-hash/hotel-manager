/**
 * Canvas renderer for Hotel Manager.
 * Handles responsive DPR scaling and layered scene drawing.
 */
export class HotelRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.width = 800;
    this.height = 500;
  }

  resize() {
    const rect = this.canvas.parentElement.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = Math.max(320, Math.floor(rect.width));
    this.height = Math.max(240, Math.floor(rect.height));
    this.canvas.width = Math.floor(this.width * dpr);
    this.canvas.height = Math.floor(this.height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  render(state) {
    const { ctx, width, height } = this;
    ctx.clearRect(0, 0, width, height);

    // Base floor background
    ctx.fillStyle = '#132238';
    ctx.fillRect(0, 0, width, height);

    // Placeholder hotel blueprint frame until detailed interior drawing is added
    ctx.strokeStyle = 'rgba(212, 168, 83, 0.4)';
    ctx.lineWidth = 2;
    ctx.strokeRect(20, 20, width - 40, height - 40);

    ctx.fillStyle = '#f6f1e7';
    ctx.font = '600 16px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      `Hotel Manager — Level ${state.currentLevel} (${state.status.toUpperCase()})`,
      width / 2,
      height / 2
    );
  }
}
