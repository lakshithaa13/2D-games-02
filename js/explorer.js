/**
 * Desert Explorer character with smooth procedural Canvas 2D animations:
 * - idle: gentle breathing, scarf sway, periodic blink
 * - run:  smooth stride cycle, forward lean, bouncing body, trailing scarf
 * - jump: upward launch / descending air poses, raised knee, sweeping scarf
 */
export class Explorer {
  constructor(x = 0, y = 0) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.facing = 1; // 1 = right, -1 = left

    this.state = 'idle'; // 'idle' | 'run' | 'jump'
    this.animTime = 0;
    this.grounded = true;
    this.blinkTimer = 2.4;
    this.isBlinking = false;
  }

  /**
   * Update animation state and timers.
   * Call once per frame with delta time in seconds.
   */
  update(dt, { vx = this.vx, vy = this.vy, grounded = this.grounded } = {}) {
    this.vx = vx;
    this.vy = vy;
    this.grounded = grounded;

    if (Math.abs(vx) > 8) {
      this.facing = vx > 0 ? 1 : -1;
    }

    if (!grounded) {
      this.state = 'jump';
    } else if (Math.abs(vx) > 12) {
      this.state = 'run';
    } else {
      this.state = 'idle';
    }

    const speedFactor = this.state === 'run' ? Math.max(0.85, Math.min(1.6, Math.abs(vx) / 220)) : 1;
    this.animTime += dt * speedFactor;

    // Periodic eye blink
    this.blinkTimer -= dt;
    if (this.blinkTimer <= 0) {
      if (this.isBlinking) {
        this.isBlinking = false;
        this.blinkTimer = 2.2 + Math.random() * 2.5;
      } else {
        this.isBlinking = true;
        this.blinkTimer = 0.12;
      }
    }
  }

  /**
   * Draw the explorer centered horizontally at (x, y) where y is the ground/feet line.
   */
  draw(ctx, scale = 1) {
    const t = this.animTime;
    const isIdle = this.state === 'idle';
    const isRun = this.state === 'run';
    const isJump = this.state === 'jump';
    const falling = isJump && this.vy > 20;

    // Smooth poses
    const runCycle = t * 11;
    const idleBob = Math.sin(t * 2.8) * 2.2;
    const runBob = Math.abs(Math.sin(runCycle)) * -5.5;
    const bob = isRun ? runBob : isIdle ? idleBob : 0;

    const bodyTilt = isRun ? 0.14 : isJump ? (falling ? 0.08 : -0.1) : 0;
    const stretchY = isJump ? (falling ? 1.04 : 1.08) : isRun ? 0.98 + Math.abs(Math.cos(runCycle)) * 0.04 : 1 + Math.sin(t * 2.8) * 0.015;
    const squashX = 1 / Math.sqrt(stretchY);

    // Limb angles (radians)
    let frontLegAngle = 0;
    let backLegAngle = 0;
    let frontArmAngle = 0.08;
    let backArmAngle = -0.08;

    if (isRun) {
      frontLegAngle = Math.sin(runCycle) * 0.85;
      backLegAngle = -frontLegAngle;
      frontArmAngle = -Math.sin(runCycle) * 0.8;
      backArmAngle = -frontArmAngle;
    } else if (isJump) {
      if (falling) {
        frontLegAngle = 0.45;
        backLegAngle = -0.25;
        frontArmAngle = -1.25;
        backArmAngle = -0.95;
      } else {
        frontLegAngle = -0.7;
        backLegAngle = 0.5;
        frontArmAngle = -1.0;
        backArmAngle = 0.7;
      }
    } else {
      frontArmAngle = 0.08 + Math.sin(t * 2.8) * 0.05;
      backArmAngle = -0.08 - Math.sin(t * 2.8) * 0.05;
    }

    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.scale(this.facing * scale, scale);

    // Ground shadow (only scales when jumping)
    const shadowAlpha = isJump ? 0.14 : 0.28;
    const shadowWidth = isJump ? 14 : 18 + (isRun ? Math.sin(runCycle * 2) * 2 : 0);
    ctx.fillStyle = `rgba(42, 18, 8, ${shadowAlpha})`;
    ctx.beginPath();
    ctx.ellipse(0, 2, shadowWidth, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Main body transform
    ctx.translate(0, bob);
    ctx.rotate(bodyTilt);
    ctx.scale(squashX, stretchY);

    // Back leg
    this._drawLeg(ctx, -3, -24, backLegAngle, '#5b3a29');

    // Back arm
    this._drawArm(ctx, -5, -42, backArmAngle, '#c89b6e');

    // Backpack
    ctx.fillStyle = '#7c4a26';
    ctx.strokeStyle = '#4a2a14';
    ctx.lineWidth = 1.5;
    this._roundRect(ctx, -18, -46, 12, 22, 4);
    ctx.fill();
    ctx.stroke();

    // Flowing desert scarf (behind head/torso)
    this._drawScarf(ctx, t, isRun, isJump, falling);

    // Front leg
    this._drawLeg(ctx, 4, -24, frontLegAngle, '#6f4733');

    // Torso (khaki explorer tunic)
    ctx.fillStyle = '#d9b382';
    ctx.strokeStyle = '#6e4c2b';
    ctx.lineWidth = 1.6;
    this._roundRect(ctx, -10, -47, 20, 25, 6);
    ctx.fill();
    ctx.stroke();

    // Leather belt
    ctx.fillStyle = '#5c3317';
    ctx.fillRect(-10, -29, 20, 4.5);
    ctx.fillStyle = '#f4c542';
    ctx.fillRect(1, -29.5, 4.5, 5.5);

    // Head
    ctx.fillStyle = '#f1c29b';
    ctx.strokeStyle = '#8b5e3c';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(1, -56, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Eye (with periodic blink)
    if (this.isBlinking) {
      ctx.strokeStyle = '#2c160b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(4, -56);
      ctx.lineTo(8, -56);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#2c160b';
      ctx.beginPath();
      ctx.arc(6, -56.5, 2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Explorer Hat
    ctx.fillStyle = '#8c5a32';
    ctx.strokeStyle = '#4a2c16';
    ctx.lineWidth = 1.5;
    // Brim
    ctx.beginPath();
    ctx.ellipse(0, -64, 17, 4.2, -0.06, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Crown
    ctx.beginPath();
    ctx.moveTo(-10, -64);
    ctx.quadraticCurveTo(-8, -77, 1, -76);
    ctx.quadraticCurveTo(9, -76, 10, -64);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Hatband
    ctx.fillStyle = '#c94a38';
    ctx.fillRect(-9.5, -67.5, 19, 3.2);

    // Front arm
    this._drawArm(ctx, 5, -42, frontArmAngle, '#d9b382');

    ctx.restore();
  }

  _drawLeg(ctx, hipX, hipY, angle, color) {
    ctx.save();
    ctx.translate(hipX, hipY);
    ctx.rotate(angle);

    // Pants leg
    ctx.fillStyle = color;
    this._roundRect(ctx, -4, 0, 8, 18, 3.5);
    ctx.fill();

    // Boot
    ctx.fillStyle = '#3b2314';
    this._roundRect(ctx, -4, 15, 11, 7, 3);
    ctx.fill();

    ctx.restore();
  }

  _drawArm(ctx, shoulderX, shoulderY, angle, color) {
    ctx.save();
    ctx.translate(shoulderX, shoulderY);
    ctx.rotate(angle);

    ctx.fillStyle = color;
    ctx.strokeStyle = '#6e4c2b';
    ctx.lineWidth = 1.3;
    this._roundRect(ctx, -3.5, 0, 7, 16, 3.5);
    ctx.fill();
    ctx.stroke();

    // Hand
    ctx.fillStyle = '#f1c29b';
    ctx.beginPath();
    ctx.arc(0, 17, 3.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  _drawScarf(ctx, t, isRun, isJump, falling) {
    const wave = Math.sin(t * (isRun ? 14 : 4.2)) * (isRun ? 6 : 2.5);
    const tailLen = isRun ? 24 : isJump ? 22 : 14;
    const dropY = isJump ? (falling ? -10 : 8) : 0;

    ctx.save();
    ctx.fillStyle = '#d9483b';
    ctx.strokeStyle = '#8a231b';
    ctx.lineWidth = 1.2;

    // Flowing tail
    ctx.beginPath();
    ctx.moveTo(-4, -46);
    ctx.quadraticCurveTo(-tailLen * 0.55, -44 + wave + dropY * 0.5, -tailLen, -36 + wave * 0.8 + dropY);
    ctx.lineTo(-tailLen + 3, -31 + wave * 0.8 + dropY);
    ctx.quadraticCurveTo(-tailLen * 0.5, -39 + wave + dropY * 0.5, -2, -41);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Neck wrap
    this._roundRect(ctx, -9, -48, 19, 6, 3);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  _roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }
}
