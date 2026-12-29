import { CONFIG } from './config.js';

export class Starfield {
  constructor(count = 110) {
    this.stars = Array.from({ length: count }, () => this._createStar(true));
  }

  _createStar(randomY = false) {
    const depth = 0.25 + Math.random() * 0.9;
    return {
      x: Math.random() * CONFIG.width,
      y: randomY ? Math.random() * CONFIG.height : -6,
      size: 0.9 + depth * 1.9,
      speed: 24 + depth * 90,
      alpha: 0.25 + depth * 0.65,
    };
  }

  update(dt, speedBoost = 1) {
    for (const s of this.stars) {
      s.y += s.speed * speedBoost * dt;
      if (s.y > CONFIG.height + 8) {
        Object.assign(s, this._createStar(false));
      }
    }
  }

  draw(ctx) {
    for (const s of this.stars) {
      ctx.fillStyle = `rgba(226, 238, 255, ${s.alpha})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

export class Player {
  constructor() {
    this.reset();
  }

  reset() {
    this.x = CONFIG.width / 2;
    this.y = CONFIG.height - 96;
    this.vx = 0;
    this.vy = 0;
    this.radius = 16;
    this.lives = CONFIG.player.maxLives;
    this.invulnTimer = 0;
    this.dashTimer = 0;
    this.dashCooldown = 0;
    this.dashDir = { x: 0, y: -1 };
    this.hasShield = false;
    this.tilt = 0;
  }

  startDash(dir) {
    if (this.dashCooldown > 0 || this.dashTimer > 0) return false;
    const len = Math.hypot(dir.x, dir.y);
    this.dashDir = len > 0.01 ? { x: dir.x / len, y: dir.y / len } : { x: 0, y: -1 };
    this.dashTimer = CONFIG.player.dashDuration;
    this.dashCooldown = CONFIG.player.dashCooldown;
    return true;
  }

  update(dt, inputDir) {
    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.dashCooldown > 0) this.dashCooldown = Math.max(0, this.dashCooldown - dt);

    if (this.dashTimer > 0) {
      this.dashTimer = Math.max(0, this.dashTimer - dt);
      this.vx = this.dashDir.x * CONFIG.player.dashSpeed;
      this.vy = this.dashDir.y * CONFIG.player.dashSpeed;
    } else if (inputDir.usingPointer && inputDir.target) {
      const dx = inputDir.target.x - this.x;
      const dy = inputDir.target.y - this.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 6) {
        const speed = Math.min(CONFIG.player.speed * 1.15, dist * 8);
        this.vx = (dx / dist) * speed;
        this.vy = (dy / dist) * speed;
      } else {
        this.vx = 0;
        this.vy = 0;
      }
    } else {
      this.vx = inputDir.x * CONFIG.player.speed;
      this.vy = inputDir.y * CONFIG.player.speed;
    }

    this.x += this.vx * dt;
    this.y += this.vy * dt;

    const pad = 26;
    this.x = Math.max(pad, Math.min(CONFIG.width - pad, this.x));
    this.y = Math.max(pad + 44, Math.min(CONFIG.height - pad, this.y));

    const targetTilt = (this.vx / CONFIG.player.speed) * 0.35;
    this.tilt += (targetTilt - this.tilt) * Math.min(1, dt * 14);
  }

  draw(ctx, time) {
    const blink = this.invulnTimer > 0 && Math.floor(time * 16) % 2 === 0;
    if (blink) return;

    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.tilt);

    // Thruster flame
    const flameLen = this.dashTimer > 0 ? 30 : 12 + Math.sin(time * 36) * 4;
    const grad = ctx.createLinearGradient(0, 14, 0, 14 + flameLen);
    grad.addColorStop(0, this.dashTimer > 0 ? '#e0f2fe' : '#facc15');
    grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(-7, 14);
    ctx.lineTo(0, 14 + flameLen);
    ctx.lineTo(7, 14);
    ctx.closePath();
    ctx.fill();

    // Ship glow
    ctx.shadowColor = this.dashTimer > 0 ? '#ffffff' : CONFIG.colors.playerGlow;
    ctx.shadowBlur = this.dashTimer > 0 ? 22 : 12;

    // Ship body
    ctx.fillStyle = CONFIG.colors.player;
    ctx.beginPath();
    ctx.moveTo(0, -22);
    ctx.lineTo(17, 15);
    ctx.lineTo(6, 10);
    ctx.lineTo(0, 16);
    ctx.lineTo(-6, 10);
    ctx.lineTo(-17, 15);
    ctx.closePath();
    ctx.fill();

    // Cockpit
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#e0f2fe';
    ctx.beginPath();
    ctx.ellipse(0, -3, 4.5, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Shield ring
    if (this.hasShield) {
      ctx.strokeStyle = CONFIG.colors.shield;
      ctx.lineWidth = 2.5;
      ctx.shadowColor = CONFIG.colors.shield;
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(0, 0, 27 + Math.sin(time * 6) * 1.5, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();
  }
}

export class Asteroid {
  constructor(level) {
    this.radius = 16 + Math.random() * 24;
    this.x = this.radius + Math.random() * (CONFIG.width - this.radius * 2);
    this.y = -this.radius - 10;
    const baseSpeed = 135 + level * 22;
    this.vy = baseSpeed + Math.random() * 90;
    this.vx = (Math.random() - 0.5) * 48;
    this.angle = Math.random() * Math.PI * 2;
    this.spin = (Math.random() - 0.5) * 2.4;

    const sides = 7 + Math.floor(Math.random() * 4);
    this.points = Array.from({ length: sides }, (_, i) => {
      const a = (i / sides) * Math.PI * 2;
      const r = this.radius * (0.76 + Math.random() * 0.34);
      return { x: Math.cos(a) * r, y: Math.sin(a) * r };
    });
  }

  update(dt) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.angle += this.spin * dt;
  }

  draw(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);

    ctx.fillStyle = CONFIG.colors.asteroidFill;
    ctx.strokeStyle = CONFIG.colors.asteroidStroke;
    ctx.lineWidth = 2;

    ctx.beginPath();
    this.points.forEach((p, idx) => {
      if (idx === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }
}

export class StarPickup {
  constructor(level) {
    this.radius = 13;
    this.x = 36 + Math.random() * (CONFIG.width - 72);
    this.y = -20;
    this.vy = 115 + level * 12;
    this.angle = Math.random() * Math.PI * 2;
    this.spin = 2.6;
  }

  update(dt) {
    this.y += this.vy * dt;
    this.angle += this.spin * dt;
  }

  draw(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);
    ctx.shadowColor = CONFIG.colors.star;
    ctx.shadowBlur = 14;
    ctx.fillStyle = CONFIG.colors.star;

    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? this.radius : this.radius * 0.45;
      const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

export class ShieldPickup {
  constructor() {
    this.radius = 15;
    this.x = 40 + Math.random() * (CONFIG.width - 80);
    this.y = -24;
    this.vy = 105;
    this.pulse = 0;
  }

  update(dt) {
    this.y += this.vy * dt;
    this.pulse += dt * 5;
  }

  draw(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);
    const scale = 1 + Math.sin(this.pulse) * 0.08;
    ctx.scale(scale, scale);

    ctx.shadowColor = CONFIG.colors.shield;
    ctx.shadowBlur = 14;
    ctx.strokeStyle = CONFIG.colors.shield;
    ctx.fillStyle = 'rgba(52, 211, 153, 0.22)';
    ctx.lineWidth = 2.5;

    ctx.beginPath();
    ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#d1fae5';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('S', 0, 1);

    ctx.restore();
  }
}

export class Particle {
  constructor(x, y, color, speed = 160, size = 3.5) {
    const angle = Math.random() * Math.PI * 2;
    const mag = 30 + Math.random() * speed;
    this.x = x;
    this.y = y;
    this.vx = Math.cos(angle) * mag;
    this.vy = Math.sin(angle) * mag;
    this.life = 0.35 + Math.random() * 0.35;
    this.maxLife = this.life;
    this.color = color;
    this.size = 1.5 + Math.random() * size;
  }

  update(dt) {
    this.life -= dt;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.vx *= 0.96;
    this.vy *= 0.96;
  }

  draw(ctx) {
    const alpha = Math.max(0, this.life / this.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = this.color;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

export class FloatingText {
  constructor(x, y, text, color = '#ffffff') {
    this.x = x;
    this.y = y;
    this.text = text;
    this.color = color;
    this.life = 0.85;
    this.maxLife = this.life;
  }

  update(dt) {
    this.life -= dt;
    this.y -= 42 * dt;
  }

  draw(ctx) {
    const alpha = Math.max(0, this.life / this.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = this.color;
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(this.text, this.x, this.y);
    ctx.restore();
  }
}
