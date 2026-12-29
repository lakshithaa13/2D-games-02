/**
 * Collectibles system:
 * - 4 Time Shards (cyan crystals that power temple time mechanisms)
 * - 3 Bonus Sun Relics (golden solar medallions for bonus points)
 * - Collection effects: expanding glow ring, sparkle burst, and floating popup text
 */

export class TimeShard {
  constructor({ x, y, value = 250 }) {
    this.x = x;
    this.baseY = y;
    this.y = y;
    this.radius = 15;
    this.value = value;
    this.collected = false;
    this.phase = Math.random() * Math.PI * 2;
  }

  update(dt) {
    if (this.collected) return;
    this.phase += dt * 3.2;
    this.y = this.baseY + Math.sin(this.phase) * 6;
  }

  collidesWithAABB(box) {
    if (this.collected) return false;
    const cx = Math.max(box.left, Math.min(this.x, box.right));
    const cy = Math.max(box.top, Math.min(this.y, box.bottom));
    const dx = cx - this.x;
    const dy = cy - this.y;
    return dx * dx + dy * dy <= this.radius * this.radius;
  }

  draw(ctx) {
    if (this.collected) return;

    ctx.save();
    ctx.translate(this.x, this.y);

    // Outer cyan aura
    const pulse = 1 + Math.sin(this.phase * 1.5) * 0.14;
    const halo = ctx.createRadialGradient(0, 0, 2, 0, 0, 24 * pulse);
    halo.addColorStop(0, 'rgba(165, 243, 252, 0.85)');
    halo.addColorStop(0.5, 'rgba(56, 189, 248, 0.32)');
    halo.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, 24 * pulse, 0, Math.PI * 2);
    ctx.fill();

    // Diamond crystal shard
    ctx.fillStyle = '#38bdf8';
    ctx.strokeStyle = '#e0f2fe';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(0, -15);
    ctx.lineTo(10, 0);
    ctx.lineTo(0, 15);
    ctx.lineTo(-10, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner bright facet
    ctx.fillStyle = '#bae6fd';
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(5, 0);
    ctx.lineTo(0, 8);
    ctx.lineTo(-5, 0);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }
}

export class SunRelic {
  constructor({ x, y, value = 500 }) {
    this.x = x;
    this.baseY = y;
    this.y = y;
    this.radius = 17;
    this.value = value;
    this.collected = false;
    this.phase = Math.random() * Math.PI * 2;
    this.angle = 0;
  }

  update(dt) {
    if (this.collected) return;
    this.phase += dt * 2.6;
    this.angle += dt * 1.4;
    this.y = this.baseY + Math.sin(this.phase) * 5;
  }

  collidesWithAABB(box) {
    if (this.collected) return false;
    const cx = Math.max(box.left, Math.min(this.x, box.right));
    const cy = Math.max(box.top, Math.min(this.y, box.bottom));
    const dx = cx - this.x;
    const dy = cy - this.y;
    return dx * dx + dy * dy <= this.radius * this.radius;
  }

  draw(ctx) {
    if (this.collected) return;

    ctx.save();
    ctx.translate(this.x, this.y);

    // Warm golden halo
    const pulse = 1 + Math.sin(this.phase * 1.4) * 0.12;
    const halo = ctx.createRadialGradient(0, 0, 3, 0, 0, 28 * pulse);
    halo.addColorStop(0, 'rgba(254, 240, 138, 0.9)');
    halo.addColorStop(0.5, 'rgba(250, 204, 21, 0.35)');
    halo.addColorStop(1, 'rgba(245, 158, 11, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, 28 * pulse, 0, Math.PI * 2);
    ctx.fill();

    // Rotating sun rays
    ctx.save();
    ctx.rotate(this.angle);
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 8; i++) {
      ctx.rotate(Math.PI / 4);
      ctx.beginPath();
      ctx.moveTo(10, -3.5);
      ctx.lineTo(18, 0);
      ctx.lineTo(10, 3.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();

    // Central golden medallion
    ctx.fillStyle = '#f59e0b';
    ctx.strokeStyle = '#fef3c7';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}

class CollectionBurst {
  constructor(x, y, color, label) {
    this.x = x;
    this.y = y;
    this.color = color;
    this.label = label;
    this.life = 0.85;
    this.maxLife = this.life;
    this.particles = Array.from({ length: 16 }, () => {
      const a = Math.random() * Math.PI * 2;
      const spd = 60 + Math.random() * 140;
      return {
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 20,
        size: 2.5 + Math.random() * 3,
      };
    });
  }

  update(dt) {
    this.life -= dt;
    for (const p of this.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.94;
      p.vy *= 0.94;
    }
  }

  draw(ctx) {
    const t = Math.max(0, this.life / this.maxLife);
    const inv = 1 - t;

    ctx.save();
    ctx.globalAlpha = t;

    // Expanding shockwave ring
    ctx.strokeStyle = this.color;
    ctx.lineWidth = 3 * t;
    ctx.beginPath();
    ctx.arc(this.x, this.y, 12 + inv * 42, 0, Math.PI * 2);
    ctx.stroke();

    // Sparkle particles
    ctx.fillStyle = this.color;
    for (const p of this.particles) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * t, 0, Math.PI * 2);
      ctx.fill();
    }

    // Floating label
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(this.label, this.x, this.y - 16 - inv * 34);

    ctx.restore();
  }
}

/**
 * Manages the 4 Time Shards, 3 Bonus Sun Relics, and their collection effects.
 */
export class CollectibleManager {
  constructor(shardPositions = null, relicPositions = null) {
    const defaultShards = shardPositions ?? [
      { x: 180, y: 420 },
      { x: 370, y: 310 },
      { x: 560, y: 360 },
      { x: 750, y: 260 },
    ];
    const defaultRelics = relicPositions ?? [
      { x: 260, y: 230 },
      { x: 470, y: 180 },
      { x: 690, y: 420 },
    ];

    this.timeShards = defaultShards.slice(0, 4).map((p) => new TimeShard(p));
    this.sunRelics = defaultRelics.slice(0, 3).map((p) => new SunRelic(p));
    this.effects = [];
  }

  get shardsCollected() {
    return this.timeShards.filter((s) => s.collected).length;
  }

  get totalShards() {
    return this.timeShards.length;
  }

  get relicsCollected() {
    return this.sunRelics.filter((r) => r.collected).length;
  }

  get totalRelics() {
    return this.sunRelics.length;
  }

  get allShardsCollected() {
    return this.shardsCollected === this.totalShards;
  }

  update(dt, playerBox, { onShardCollect, onRelicCollect } = {}) {
    for (const shard of this.timeShards) {
      shard.update(dt);
      if (shard.collidesWithAABB(playerBox)) {
        shard.collected = true;
        this.effects.push(
          new CollectionBurst(shard.x, shard.y, '#67e8f9', `TIME SHARD ${this.shardsCollected}/${this.totalShards}`)
        );
        onShardCollect?.(shard, this.shardsCollected, this.totalShards);
      }
    }

    for (const relic of this.sunRelics) {
      relic.update(dt);
      if (relic.collidesWithAABB(playerBox)) {
        relic.collected = true;
        this.effects.push(
          new CollectionBurst(relic.x, relic.y, '#fde047', `SUN RELIC +${relic.value}`)
        );
        onRelicCollect?.(relic, this.relicsCollected, this.totalRelics);
      }
    }

    for (const fx of this.effects) {
      fx.update(dt);
    }
    this.effects = this.effects.filter((fx) => fx.life > 0);
  }

  draw(ctx) {
    this.timeShards.forEach((s) => s.draw(ctx));
    this.sunRelics.forEach((r) => r.draw(ctx));
    this.effects.forEach((fx) => fx.draw(ctx));
  }
}
