/**
 * Desert atmosphere & environmental animations:
 * - Gentle wind gusts with translucent breeze ribbons
 * - Layered drifting sand particles with vertical wave sway
 * - Distant soaring desert birds
 * - Soft pulsing heat-shimmer sunbeams
 */

export class DesertAtmosphere {
  constructor(width = 900, height = 600) {
    this.width = width;
    this.height = height;
    this.time = 0;

    // Gentle wind strength oscillates over time
    this.windStrength = 1;

    // Drifting sand grains
    this.sand = Array.from({ length: 52 }, () => this._createSand(true));

    // Curved wind ribbons
    this.ribbons = Array.from({ length: 5 }, (_, i) => ({
      x: Math.random() * width,
      y: 140 + i * 86 + (Math.random() - 0.5) * 30,
      length: 90 + Math.random() * 85,
      speed: 70 + Math.random() * 55,
      alpha: 0.08 + Math.random() * 0.12,
      phase: Math.random() * Math.PI * 2,
    }));

    // Distant soaring birds
    this.birds = Array.from({ length: 4 }, (_, i) => ({
      x: 120 + i * 210,
      y: 95 + (i % 2) * 34 + Math.random() * 25,
      speed: 22 + Math.random() * 14,
      wingPhase: Math.random() * Math.PI * 2,
      scale: 0.75 + Math.random() * 0.35,
    }));
  }

  _createSand(randomX = false) {
    const depth = 0.35 + Math.random() * 0.85;
    return {
      x: randomX ? Math.random() * this.width : -12,
      y: Math.random() * this.height,
      r: 0.9 + depth * 1.9,
      speedX: 38 + depth * 72,
      waveAmp: 8 + depth * 14,
      waveFreq: 1.2 + Math.random() * 1.4,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.16 + depth * 0.28,
    };
  }

  update(dt) {
    this.time += dt;
    // Gentle gust cycle between 0.7x and 1.35x
    this.windStrength = 1.0 + Math.sin(this.time * 0.45) * 0.3;

    for (const s of this.sand) {
      s.x += s.speedX * this.windStrength * dt;
      s.y += Math.sin(this.time * s.waveFreq + s.phase) * s.waveAmp * dt;
      if (s.x > this.width + 14) {
        Object.assign(s, this._createSand(false));
      }
      if (s.y < -10) s.y = this.height + 6;
      if (s.y > this.height + 10) s.y = -6;
    }

    for (const r of this.ribbons) {
      r.x += r.speed * this.windStrength * dt;
      if (r.x - r.length > this.width + 40) {
        r.x = -r.length - Math.random() * 140;
        r.y = 120 + Math.random() * (this.height - 200);
      }
    }

    for (const b of this.birds) {
      b.x += b.speed * dt;
      b.wingPhase += dt * 5.2;
      if (b.x > this.width + 40) {
        b.x = -40;
        b.y = 80 + Math.random() * 90;
      }
    }
  }

  draw(ctx) {
    ctx.save();

    // 1. Subtle warm sunbeams
    const beamAlpha = 0.045 + Math.sin(this.time * 0.9) * 0.015;
    ctx.fillStyle = `rgba(255, 243, 196, ${beamAlpha})`;
    for (let i = 0; i < 2; i++) {
      const bx = 480 + i * 160;
      ctx.beginPath();
      ctx.moveTo(bx, 0);
      ctx.lineTo(bx + 70, 0);
      ctx.lineTo(bx - 130, this.height);
      ctx.lineTo(bx - 210, this.height);
      ctx.closePath();
      ctx.fill();
    }

    // 2. Distant birds
    ctx.strokeStyle = 'rgba(72, 32, 16, 0.45)';
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    for (const b of this.birds) {
      const flap = Math.sin(b.wingPhase) * 4.5 * b.scale;
      const span = 8 * b.scale;
      ctx.beginPath();
      ctx.moveTo(b.x - span, b.y + flap);
      ctx.quadraticCurveTo(b.x - span * 0.4, b.y - 3 * b.scale, b.x, b.y);
      ctx.quadraticCurveTo(b.x + span * 0.4, b.y - 3 * b.scale, b.x + span, b.y + flap);
      ctx.stroke();
    }

    // 3. Gentle wind ribbons
    ctx.lineCap = 'round';
    for (const r of this.ribbons) {
      const wave = Math.sin(this.time * 2.2 + r.phase) * 7;
      const grad = ctx.createLinearGradient(r.x - r.length, r.y, r.x, r.y);
      grad.addColorStop(0, 'rgba(255, 242, 204, 0)');
      grad.addColorStop(0.5, `rgba(255, 242, 204, ${r.alpha})`);
      grad.addColorStop(1, 'rgba(255, 242, 204, 0)');

      ctx.strokeStyle = grad;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(r.x - r.length, r.y);
      ctx.quadraticCurveTo(r.x - r.length * 0.5, r.y + wave, r.x, r.y - wave * 0.5);
      ctx.stroke();
    }

    // 4. Drifting sand particles
    for (const s of this.sand) {
      ctx.fillStyle = `rgba(255, 228, 175, ${s.alpha})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}
