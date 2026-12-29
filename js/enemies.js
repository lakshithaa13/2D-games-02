/**
 * Desert Scarab enemies with simple, predictable back-and-forth patrol movement.
 */

export class ScarabEnemy {
  /**
   * @param {object} config
   * @param {number} config.x Starting X position (center)
   * @param {number} config.y Ground/platform Y position (feet)
   * @param {number} config.minX Left patrol boundary
   * @param {number} config.maxX Right patrol boundary
   * @param {number} [config.speed=75] Horizontal patrol speed (px/s)
   * @param {number} [config.direction=1] Initial direction (1 = right, -1 = left)
   */
  constructor({ x, y, minX, maxX, speed = 75, direction = 1 }) {
    this.x = x;
    this.y = y;
    this.minX = minX;
    this.maxX = maxX;
    this.speed = speed;
    this.direction = direction >= 0 ? 1 : -1;

    this.width = 34;
    this.height = 20;
    this.animTime = Math.random() * 10;
    this.turnPause = 0;
  }

  getAABB() {
    return {
      left: this.x - this.width / 2 + 3,
      right: this.x + this.width / 2 - 3,
      top: this.y - this.height + 2,
      bottom: this.y,
    };
  }

  collidesWithAABB(box) {
    const a = this.getAABB();
    return (
      box.right > a.left &&
      box.left < a.right &&
      box.bottom > a.top &&
      box.top < a.bottom
    );
  }

  update(dt) {
    this.animTime += dt * (this.speed / 12);

    if (this.turnPause > 0) {
      this.turnPause = Math.max(0, this.turnPause - dt);
      return;
    }

    this.x += this.direction * this.speed * dt;

    if (this.x <= this.minX) {
      this.x = this.minX;
      this.direction = 1;
      this.turnPause = 0.28;
    } else if (this.x >= this.maxX) {
      this.x = this.maxX;
      this.direction = -1;
      this.turnPause = 0.28;
    }
  }

  draw(ctx) {
    const scuttle = this.turnPause > 0 ? 0 : Math.sin(this.animTime * 2.2) * 3.5;

    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.scale(this.direction, 1);

    // Ground shadow
    ctx.fillStyle = 'rgba(30, 12, 6, 0.28)';
    ctx.beginPath();
    ctx.ellipse(0, 1, 17, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    // Scuttling legs
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    for (let i = -1; i <= 1; i++) {
      const offset = i * 7;
      const lift = i % 2 === 0 ? scuttle : -scuttle;
      ctx.beginPath();
      ctx.moveTo(offset, -6);
      ctx.lineTo(offset + 3, -1 + lift * 0.4);
      ctx.stroke();
    }

    // Iridescent teal & gold shell
    const shell = ctx.createLinearGradient(-14, -20, 14, -4);
    shell.addColorStop(0, '#0f766e');
    shell.addColorStop(0.55, '#14b8a6');
    shell.addColorStop(1, '#0d9488');
    ctx.fillStyle = shell;
    ctx.strokeStyle = '#042f2e';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(-2, -10, 15, 10, 0, Math.PI, 0, false);
    ctx.lineTo(13, -6);
    ctx.lineTo(-17, -6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Gold wing trim
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-12, -12);
    ctx.quadraticCurveTo(-2, -18, 8, -11);
    ctx.stroke();

    // Head & mandibles
    ctx.fillStyle = '#134e4a';
    ctx.beginPath();
    ctx.arc(13, -9, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#042f2e';
    ctx.lineWidth = 1.3;
    ctx.stroke();

    // Glowing amber eye
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(15, -10, 1.8, 0, Math.PI * 2);
    ctx.fill();

    // Curved antennae / horn
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(16, -12);
    ctx.quadraticCurveTo(22, -18, 20, -21);
    ctx.stroke();

    ctx.restore();
  }
}

/**
 * Helper that returns a few default patrolling scarabs across the level.
 */
export function createDefaultScarabs() {
  return [
    new ScarabEnemy({ x: 260, y: 520, minX: 180, maxX: 420, speed: 68, direction: 1 }),
    new ScarabEnemy({ x: 560, y: 400, minX: 470, maxX: 670, speed: 82, direction: -1 }),
    new ScarabEnemy({ x: 700, y: 520, minX: 560, maxX: 820, speed: 74, direction: 1 }),
  ];
}
