/**
 * Rotating temple gears with safe gaps, interactive mechanisms (pressure plates / rune levers),
 * and a timing-based TimeFreezeController that lets players freeze gears temporarily.
 */

export class RotatingGear {
  /**
   * @param {object} config
   * @param {number} config.x Center X
   * @param {number} config.y Center Y
   * @param {number} config.radius Outer radius (including teeth)
   * @param {number} [config.teeth=10] Total tooth slots around the circumference
   * @param {number[]} [config.safeGapIndices=[]] Tooth slot indices omitted to create safe gaps
   * @param {number} [config.speed=1.2] Angular speed in radians/second (negative = counter-clockwise)
   * @param {number} [config.angle=0] Initial angle in radians
   */
  constructor({
    x,
    y,
    radius = 64,
    teeth = 10,
    safeGapIndices = [0, 1, 5, 6],
    speed = 1.25,
    angle = 0,
  }) {
    this.x = x;
    this.y = y;
    this.radius = radius;
    this.innerRadius = radius * 0.72;
    this.teeth = teeth;
    this.safeGapIndices = new Set(safeGapIndices);
    this.speed = speed;
    this.angle = angle;
    this.frozen = false;
    this.freezeProgress = 0; // 0 = unfrozen, 1 = just frozen
  }

  update(dt, freezeActive = false, freezeRatio = 0) {
    this.frozen = freezeActive;
    this.freezeProgress = freezeActive ? Math.max(0, Math.min(1, freezeRatio)) : 0;

    if (!this.frozen) {
      this.angle += this.speed * dt;
    }
  }

  /**
   * Returns true if the given AABB ({ left, right, top, bottom }) collides
   * with a solid gear tooth or the solid inner hub (ignoring safe gaps).
   */
  collidesWithAABB(box) {
    const cx = Math.max(box.left, Math.min(this.x, box.right));
    const cy = Math.max(box.top, Math.min(this.y, box.bottom));
    const dx = cx - this.x;
    const dy = cy - this.y;
    const dist = Math.hypot(dx, dy);

    // Inside central hub
    if (dist < this.innerRadius * 0.88) {
      return true;
    }

    // Outside outer teeth
    if (dist > this.radius) {
      return false;
    }

    // Within tooth ring — check if angle falls inside a safe gap
    let relAngle = Math.atan2(dy, dx) - this.angle;
    relAngle = ((relAngle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    const slotSize = (Math.PI * 2) / this.teeth;
    const slotIndex = Math.floor(relAngle / slotSize);

    return !this.safeGapIndices.has(slotIndex);
  }

  draw(ctx) {
    const slotSize = (Math.PI * 2) / this.teeth;
    const toothHalfArc = slotSize * 0.34;

    ctx.save();
    ctx.translate(this.x, this.y);

    // Frozen aura ring & remaining-time arc
    if (this.frozen) {
      ctx.strokeStyle = 'rgba(103, 232, 249, 0.35)';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(0, 0, this.radius + 10, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#67e8f9';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, this.radius + 10, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * this.freezeProgress);
      ctx.stroke();
    }

    ctx.rotate(this.angle);

    // Safe gap arc indicators (subtle dashed gold/green arcs)
    ctx.strokeStyle = this.frozen ? 'rgba(165, 243, 252, 0.45)' : 'rgba(52, 211, 153, 0.45)';
    ctx.lineWidth = 3;
    ctx.setLineDash([5, 5]);
    for (const idx of this.safeGapIndices) {
      const start = idx * slotSize + 0.04;
      const end = (idx + 1) * slotSize - 0.04;
      ctx.beginPath();
      ctx.arc(0, 0, this.radius - 4, start, end);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // Solid gear teeth
    const toothFill = this.frozen ? '#67b8d6' : '#c98a3b';
    const toothStroke = this.frozen ? '#0e4f66' : '#5e3512';
    ctx.fillStyle = toothFill;
    ctx.strokeStyle = toothStroke;
    ctx.lineWidth = 2;

    for (let i = 0; i < this.teeth; i++) {
      if (this.safeGapIndices.has(i)) continue;
      const mid = (i + 0.5) * slotSize;
      ctx.beginPath();
      ctx.arc(0, 0, this.innerRadius * 0.9, mid - toothHalfArc, mid + toothHalfArc);
      ctx.arc(0, 0, this.radius, mid + toothHalfArc * 0.78, mid - toothHalfArc * 0.78, true);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Inner ring body
    const bodyGrad = ctx.createRadialGradient(0, 0, 8, 0, 0, this.innerRadius);
    if (this.frozen) {
      bodyGrad.addColorStop(0, '#a5f3fc');
      bodyGrad.addColorStop(0.65, '#38bdf8');
      bodyGrad.addColorStop(1, '#0284c7');
    } else {
      bodyGrad.addColorStop(0, '#f6c86e');
      bodyGrad.addColorStop(0.65, '#b8732a');
      bodyGrad.addColorStop(1, '#7a4518');
    }
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.arc(0, 0, this.innerRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Inner carved spokes
    ctx.strokeStyle = this.frozen ? '#0c4a6e' : '#4a260c';
    ctx.lineWidth = 4;
    for (let s = 0; s < 4; s++) {
      const a = (s * Math.PI) / 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 14, Math.sin(a) * 14);
      ctx.lineTo(Math.cos(a) * (this.innerRadius - 8), Math.sin(a) * (this.innerRadius - 8));
      ctx.stroke();
    }

    // Center axle gem
    ctx.fillStyle = this.frozen ? '#e0f2fe' : '#fde68a';
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }
}

/**
 * Timing mechanism that freezes rotating gears for `duration` seconds
 * with a `cooldown` before it can be triggered again.
 */
export class TimeFreezeController {
  constructor({ duration = 3.2, cooldown = 2.0 } = {}) {
    this.duration = duration;
    this.cooldown = cooldown;
    this.freezeTimer = 0;
    this.cooldownTimer = 0;
  }

  get isFrozen() {
    return this.freezeTimer > 0;
  }

  get canTrigger() {
    return this.freezeTimer <= 0 && this.cooldownTimer <= 0;
  }

  /** Normalized remaining freeze time in [0, 1]. */
  get freezeRatio() {
    return this.duration > 0 ? Math.max(0, this.freezeTimer / this.duration) : 0;
  }

  /** Normalized cooldown readiness in [0, 1] (1 = ready). */
  get readyRatio() {
    if (this.canTrigger) return 1;
    if (this.isFrozen) return 0;
    return this.cooldown > 0 ? Math.max(0, 1 - this.cooldownTimer / this.cooldown) : 1;
  }

  /**
   * Attempt to activate the freeze. Returns true if triggered.
   */
  trigger() {
    if (!this.canTrigger) return false;
    this.freezeTimer = this.duration;
    return true;
  }

  update(dt) {
    if (this.freezeTimer > 0) {
      this.freezeTimer = Math.max(0, this.freezeTimer - dt);
      if (this.freezeTimer === 0) {
        this.cooldownTimer = this.cooldown;
      }
    } else if (this.cooldownTimer > 0) {
      this.cooldownTimer = Math.max(0, this.cooldownTimer - dt);
    }
  }
}

/**
 * Interactive temple mechanism (pressure plate / rune switch) resting on a platform.
 * Stepping on it triggers the linked TimeFreezeController.
 */
export class PressurePlate {
  constructor({ x, y, width = 54, height = 14 }) {
    this.x = x; // center X
    this.y = y; // ground/platform Y
    this.width = width;
    this.height = height;
    this.pressed = false;
    this.pulse = 0;
  }

  getAABB() {
    return {
      left: this.x - this.width / 2,
      right: this.x + this.width / 2,
      top: this.y - this.height,
      bottom: this.y,
    };
  }

  update(dt, playerBox, freezeController) {
    this.pulse += dt * 4;
    const plateBox = this.getAABB();
    const overlapping =
      playerBox.right > plateBox.left &&
      playerBox.left < plateBox.right &&
      playerBox.bottom >= plateBox.top - 2 &&
      playerBox.bottom <= plateBox.bottom + 8;

    if (overlapping && !this.pressed) {
      this.pressed = true;
      freezeController?.trigger();
      return true;
    }

    if (!overlapping) {
      this.pressed = false;
    }
    return false;
  }

  draw(ctx, ready = true) {
    const h = this.pressed ? 6 : this.height;
    const left = this.x - this.width / 2;
    const top = this.y - h;

    ctx.save();
    // Base stone socket
    ctx.fillStyle = '#5c3317';
    ctx.fillRect(left - 4, this.y - 4, this.width + 8, 5);

    // Top glowing rune plate
    const glow = ready ? 0.55 + Math.sin(this.pulse) * 0.25 : 0.25;
    ctx.fillStyle = ready ? '#38bdf8' : '#64748b';
    ctx.shadowColor = ready ? '#38bdf8' : 'transparent';
    ctx.shadowBlur = ready ? 12 * glow : 0;
    ctx.beginPath();
    ctx.roundRect(left, top, this.width, h, [6, 6, 2, 2]);
    ctx.fill();

    ctx.shadowBlur = 0;
    ctx.strokeStyle = ready ? '#e0f2fe' : '#334155';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  }
}

/**
 * Rotating timing mechanism (sun-dial / clockwork valve) with a sweet-spot arc.
 * Pressing the interact key when the rotating needle enters the glowing target
 * zone triggers the linked TimeFreezeController to freeze all rotating gears.
 */
export class RotatingFreezeDial {
  constructor({
    x,
    y,
    radius = 36,
    speed = 2.6,
    zoneCenter = -Math.PI / 2,
    zoneWidth = 0.85,
  }) {
    this.x = x;
    this.y = y;
    this.radius = radius;
    this.speed = speed;
    this.needleAngle = 0;
    this.zoneCenter = zoneCenter;
    this.zoneWidth = zoneWidth;
    this.lastResult = null; // 'hit' | 'miss' | null
    this.feedbackTimer = 0;
  }

  get inSweetSpot() {
    let diff = Math.abs(this._normalizeAngle(this.needleAngle - this.zoneCenter));
    return diff <= this.zoneWidth / 2;
  }

  update(dt, frozen = false) {
    if (!frozen) {
      this.needleAngle = this._normalizeAngle(this.needleAngle + this.speed * dt);
    }
    if (this.feedbackTimer > 0) {
      this.feedbackTimer = Math.max(0, this.feedbackTimer - dt);
      if (this.feedbackTimer === 0) this.lastResult = null;
    }
  }

  /**
   * Attempt to lock the rotating mechanism on the sweet-spot zone.
   * Returns true if the player timed it correctly and froze the gears.
   */
  attemptFreeze(freezeController) {
    if (freezeController?.isFrozen || !freezeController?.canTrigger) return false;

    if (this.inSweetSpot) {
      const triggered = freezeController.trigger();
      if (triggered) {
        this.lastResult = 'hit';
        this.feedbackTimer = 0.6;
        return true;
      }
    }

    this.lastResult = 'miss';
    this.feedbackTimer = 0.35;
    return false;
  }

  draw(ctx, ready = true) {
    ctx.save();
    ctx.translate(this.x, this.y);

    // Outer bronze dial face
    ctx.fillStyle = this.lastResult === 'miss' ? '#5c1d1d' : '#3a1f10';
    ctx.strokeStyle = this.lastResult === 'hit' ? '#67e8f9' : ready ? '#f6c86e' : '#64748b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Sweet-spot timing arc
    const start = this.zoneCenter - this.zoneWidth / 2;
    const end = this.zoneCenter + this.zoneWidth / 2;
    ctx.strokeStyle = this.inSweetSpot && ready ? '#67e8f9' : '#34d399';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(0, 0, this.radius - 7, start, end);
    ctx.stroke();

    // Rotating needle
    ctx.rotate(this.needleAngle);
    ctx.strokeStyle = this.inSweetSpot && ready ? '#e0f2fe' : '#fde68a';
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-6, 0);
    ctx.lineTo(this.radius - 6, 0);
    ctx.stroke();

    // Center pivot
    ctx.fillStyle = ready ? '#38bdf8' : '#64748b';
    ctx.beginPath();
    ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  _normalizeAngle(a) {
    let angle = a % (Math.PI * 2);
    if (angle > Math.PI) angle -= Math.PI * 2;
    if (angle < -Math.PI) angle += Math.PI * 2;
    return angle;
  }
}

/**
 * Sandstone floor tile that collapses 2 seconds after the player steps on it.
 * States: 'solid' -> 'shaking' (2s countdown) -> 'falling' -> 'respawning'
 */
export class CollapsingTile {
  constructor({
    x,
    y,
    w = 96,
    h = 24,
    collapseDelay = 2.0,
    respawnDelay = 4.0,
  }) {
    this.x = x;
    this.y = y;
    this.originY = y;
    this.w = w;
    this.h = h;
    this.collapseDelay = collapseDelay;
    this.respawnDelay = respawnDelay;

    this.state = 'solid'; // 'solid' | 'shaking' | 'falling' | 'respawning'
    this.timer = 0;
    this.vy = 0;
    this.shakeOffset = 0;
    this.alpha = 1;
  }

  /** Whether the tile is currently solid and can be stood on. */
  get isSolid() {
    return this.state === 'solid' || this.state === 'shaking';
  }

  /** Returns the platform AABB when solid, or null after collapsing. */
  getPlatform() {
    if (!this.isSolid) return null;
    return { x: this.x, y: this.y, w: this.w, h: this.h };
  }

  /**
   * Update tile state, shake countdown, fall physics, and respawn timer.
   * @param {number} dt Delta time in seconds
   * @param {{left:number,right:number,top:number,bottom:number}} playerBox Explorer AABB
   */
  update(dt, playerBox) {
    if (this.state === 'solid') {
      const standingOnTop =
        playerBox &&
        playerBox.right > this.x + 2 &&
        playerBox.left < this.x + this.w - 2 &&
        playerBox.bottom >= this.y - 2 &&
        playerBox.bottom <= this.y + 8;

      if (standingOnTop) {
        this.state = 'shaking';
        this.timer = this.collapseDelay;
      }
      this.shakeOffset = 0;
      return;
    }

    if (this.state === 'shaking') {
      this.timer -= dt;
      const progress = 1 - Math.max(0, this.timer / this.collapseDelay);
      const amp = 1.5 + progress * 4.5;
      this.shakeOffset = Math.sin(this.timer * 48) * amp;

      if (this.timer <= 0) {
        this.state = 'falling';
        this.vy = 60;
        this.shakeOffset = 0;
      }
      return;
    }

    if (this.state === 'falling') {
      this.vy += 980 * dt;
      this.y += this.vy * dt;
      this.alpha = Math.max(0, this.alpha - dt * 1.4);

      if (this.alpha <= 0) {
        this.state = 'respawning';
        this.timer = this.respawnDelay;
      }
      return;
    }

    if (this.state === 'respawning') {
      this.timer -= dt;
      if (this.timer <= 0) {
        this.state = 'solid';
        this.y = this.originY;
        this.vy = 0;
        this.alpha = 1;
        this.shakeOffset = 0;
      }
    }
  }

  draw(ctx) {
    if (this.state === 'respawning' || this.alpha <= 0) return;

    const drawX = this.x + this.shakeOffset;
    const drawY = this.y;
    const progress =
      this.state === 'shaking' ? 1 - Math.max(0, this.timer / this.collapseDelay) : 0;

    ctx.save();
    ctx.globalAlpha = this.alpha;

    // Main sandstone body (warms toward red-brown as it nears collapse)
    ctx.fillStyle = this.state === 'shaking' ? '#b85c38' : '#c9823f';
    ctx.strokeStyle = '#5e2c14';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(drawX, drawY, this.w, this.h, 5);
    ctx.fill();
    ctx.stroke();

    // Sunlit top cap
    ctx.fillStyle = this.state === 'shaking' ? '#f5a97f' : '#f2c179';
    ctx.beginPath();
    ctx.roundRect(drawX, drawY, this.w, 6, [5, 5, 2, 2]);
    ctx.fill();

    // Cracks (always faintly visible, intensify while shaking)
    ctx.strokeStyle = `rgba(62, 24, 10, ${0.35 + progress * 0.65})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(drawX + this.w * 0.28, drawY + 2);
    ctx.lineTo(drawX + this.w * 0.36, drawY + this.h * 0.55);
    ctx.lineTo(drawX + this.w * 0.25, drawY + this.h - 2);
    ctx.moveTo(drawX + this.w * 0.68, drawY + 2);
    ctx.lineTo(drawX + this.w * 0.62, drawY + this.h * 0.6);
    ctx.lineTo(drawX + this.w * 0.74, drawY + this.h - 2);
    ctx.stroke();

    // Countdown bar along bottom while shaking
    if (this.state === 'shaking') {
      const remain = Math.max(0, 1 - progress);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
      ctx.fillRect(drawX + 4, drawY + this.h - 5, this.w - 8, 3);
      ctx.fillStyle = remain < 0.35 ? '#fb7185' : '#fde047';
      ctx.fillRect(drawX + 4, drawY + this.h - 5, (this.w - 8) * remain, 3);
    }

    ctx.restore();
  }
}
