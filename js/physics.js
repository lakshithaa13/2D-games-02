/**
 * Smooth 2D platformer physics & collision system for the Explorer character.
 * Features:
 * - Smooth horizontal acceleration, friction, and air control
 * - Gravity with terminal velocity
 * - Jump buffering & coyote time for responsive jumping
 * - Variable jump height (release jump early for a shorter hop)
 * - Proper AABB collision resolution against world boundaries & solid platforms
 */
export class ExplorerController {
  constructor(explorer, worldBounds, options = {}) {
    this.explorer = explorer;
    this.bounds = worldBounds; // { left, right, top, bottom }

    // Collider dimensions relative to explorer's feet position (x, y)
    this.width = options.width ?? 26;
    this.height = options.height ?? 68;

    // Movement & physics tunables
    this.maxSpeed = options.maxSpeed ?? 290;
    this.accel = options.accel ?? 1850;
    this.decel = options.decel ?? 1650;
    this.airAccel = options.airAccel ?? 1250;
    this.airDecel = options.airDecel ?? 420;

    this.gravity = options.gravity ?? 1550;
    this.maxFallSpeed = options.maxFallSpeed ?? 820;
    this.jumpVelocity = options.jumpVelocity ?? -590;

    // Feel helpers
    this.coyoteDuration = options.coyoteDuration ?? 0.11;
    this.jumpBufferDuration = options.jumpBufferDuration ?? 0.12;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.jumpHeld = false;
  }

  /**
   * Returns the explorer's current axis-aligned bounding box (AABB).
   */
  getAABB() {
    const halfW = this.width / 2;
    return {
      left: this.explorer.x - halfW,
      right: this.explorer.x + halfW,
      top: this.explorer.y - this.height,
      bottom: this.explorer.y,
    };
  }

  /**
   * Call when the jump key is pressed.
   */
  requestJump() {
    this.jumpBufferTimer = this.jumpBufferDuration;
    this.jumpHeld = true;
  }

  /**
   * Call when the jump key is released (enables variable jump height).
   */
  releaseJump() {
    this.jumpHeld = false;
    if (this.explorer.vy < -180) {
      this.explorer.vy *= 0.55;
    }
  }

  /**
   * Step physics, apply gravity, and resolve collisions against world bounds & platforms.
   * @param {number} dt Delta time in seconds
   * @param {number} moveInput Horizontal input in [-1, 1]
   * @param {Array<{x: number, y: number, w: number, h: number}>} platforms Solid platforms
   */
  update(dt, moveInput = 0, platforms = []) {
    const ex = this.explorer;
    const clampedInput = Math.max(-1, Math.min(1, moveInput));

    // Smooth horizontal movement with separate ground/air feel
    const targetVx = clampedInput * this.maxSpeed;
    const accelRate = ex.grounded
      ? clampedInput !== 0 ? this.accel : this.decel
      : clampedInput !== 0 ? this.airAccel : this.airDecel;

    ex.vx = this._moveToward(ex.vx, targetVx, accelRate * dt);

    // Coyote time & jump buffering
    if (ex.grounded) {
      this.coyoteTimer = this.coyoteDuration;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }

    if (this.jumpBufferTimer > 0) {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
    }

    if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0) {
      ex.vy = this.jumpVelocity;
      ex.grounded = false;
      this.coyoteTimer = 0;
      this.jumpBufferTimer = 0;
    }

    // Apply gravity
    ex.vy = Math.min(this.maxFallSpeed, ex.vy + this.gravity * dt);

    // --- Move & resolve X axis ---
    ex.x += ex.vx * dt;
    this._resolveHorizontalCollisions(platforms);

    // --- Move & resolve Y axis ---
    ex.y += ex.vy * dt;
    ex.grounded = false;
    this._resolveVerticalCollisions(platforms);

    // Update explorer animation state
    ex.update(dt, { vx: ex.vx, vy: ex.vy, grounded: ex.grounded });
  }

  _resolveHorizontalCollisions(platforms) {
    const ex = this.explorer;
    const halfW = this.width / 2;

    // World left / right boundaries
    if (ex.x - halfW < this.bounds.left) {
      ex.x = this.bounds.left + halfW;
      ex.vx = 0;
    } else if (ex.x + halfW > this.bounds.right) {
      ex.x = this.bounds.right - halfW;
      ex.vx = 0;
    }

    // Platform side collisions
    const box = this.getAABB();
    for (const p of platforms) {
      if (this._overlaps(box, p)) {
        if (ex.vx > 0) {
          ex.x = p.x - halfW;
        } else if (ex.vx < 0) {
          ex.x = p.x + p.w + halfW;
        }
        ex.vx = 0;
        box.left = ex.x - halfW;
        box.right = ex.x + halfW;
      }
    }
  }

  _resolveVerticalCollisions(platforms) {
    const ex = this.explorer;

    // World ceiling
    if (ex.y - this.height < this.bounds.top) {
      ex.y = this.bounds.top + this.height;
      if (ex.vy < 0) ex.vy = 0;
    }

    // World ground floor
    if (ex.y >= this.bounds.bottom) {
      ex.y = this.bounds.bottom;
      ex.vy = 0;
      ex.grounded = true;
    }

    // Platform top / bottom collisions
    const box = this.getAABB();
    for (const p of platforms) {
      if (this._overlaps(box, p)) {
        if (ex.vy >= 0) {
          // Landed on top of platform
          ex.y = p.y;
          ex.vy = 0;
          ex.grounded = true;
        } else if (ex.vy < 0) {
          // Hit underside of platform
          ex.y = p.y + p.h + this.height;
          ex.vy = 0;
        }
        box.top = ex.y - this.height;
        box.bottom = ex.y;
      }
    }
  }

  _overlaps(a, p) {
    return (
      a.right > p.x &&
      a.left < p.x + p.w &&
      a.bottom > p.y &&
      a.top < p.y + p.h
    );
  }

  _moveToward(current, target, maxDelta) {
    if (Math.abs(target - current) <= maxDelta) return target;
    return current + Math.sign(target - current) * maxDelta;
  }
}
