/**
 * Shifting Dunes — intermediate desert temple level featuring:
 * - Moving sandstone platforms (horizontal & vertical)
 * - Directional wind challenge zones (headwinds & updrafts)
 * - Collapsing sandstone tiles (2s delay)
 * - Rotating gears with safe gaps & a timing freeze dial
 * - Obelisk checkpoints, 4 Time Shards, 3 Bonus Sun Relics, and Scarabs
 */

import { DesertBackground, drawSandstonePlatform, drawAncientTemple } from './environment.js';
import { DesertAtmosphere } from './atmosphere.js';
import {
  RotatingGear,
  TimeFreezeController,
  RotatingFreezeDial,
  CollapsingTile,
} from './mechanisms.js';
import { CollectibleManager } from './collectibles.js';
import { ScarabEnemy } from './enemies.js';
import { Checkpoint } from './courtyard.js';

export class MovingPlatform {
  constructor({ x, y, w = 110, h = 22, rangeX = 0, rangeY = 0, speed = 1.4, phase = 0 }) {
    this.startX = x;
    this.startY = y;
    this.x = x;
    this.y = y;
    this.w = w;
    this.h = h;
    this.rangeX = rangeX;
    this.rangeY = rangeY;
    this.speed = speed;
    this.phase = phase;
    this.dx = 0;
    this.dy = 0;
  }

  getPlatform() {
    return { x: this.x, y: this.y, w: this.w, h: this.h };
  }

  update(dt) {
    const prevX = this.x;
    const prevY = this.y;
    this.phase += dt * this.speed;
    this.x = this.startX + Math.sin(this.phase) * this.rangeX;
    this.y = this.startY + Math.sin(this.phase) * this.rangeY;
    this.dx = this.x - prevX;
    this.dy = this.y - prevY;
  }

  /**
   * If the explorer is standing on this platform, gently carry them with it.
   */
  carryExplorer(explorer, playerBox) {
    const onTop =
      playerBox.right > this.x + 2 &&
      playerBox.left < this.x + this.w - 2 &&
      Math.abs(playerBox.bottom - this.y) <= 6;

    if (onTop) {
      explorer.x += this.dx;
      explorer.y += this.dy;
    }
  }

  draw(ctx) {
    drawSandstonePlatform(ctx, this.getPlatform());
  }
}

export class WindZone {
  /**
   * @param {object} config
   * @param {number} config.x Left X
   * @param {number} config.y Top Y
   * @param {number} config.w Width
   * @param {number} config.h Height
   * @param {number} [config.forceX=0] Horizontal push velocity (px/s²)
   * @param {number} [config.forceY=0] Vertical push velocity (px/s², negative = updraft)
   */
  constructor({ x, y, w, h, forceX = 0, forceY = 0 }) {
    this.x = x;
    this.y = y;
    this.w = w;
    this.h = h;
    this.forceX = forceX;
    this.forceY = forceY;
    this.time = 0;

    this.streaks = Array.from({ length: 10 }, () => ({
      t: Math.random(),
      lane: Math.random(),
      len: 26 + Math.random() * 28,
    }));
  }

  update(dt) {
    this.time += dt;
    for (const s of this.streaks) {
      s.t = (s.t + dt * 0.9) % 1;
    }
  }

  applyTo(explorer, playerBox, dt) {
    const inside =
      playerBox.right > this.x &&
      playerBox.left < this.x + this.w &&
      playerBox.bottom > this.y &&
      playerBox.top < this.y + this.h;

    if (inside) {
      explorer.vx += this.forceX * dt;
      explorer.vy += this.forceY * dt;
    }
    return inside;
  }

  draw(ctx) {
    const isUpdraft = Math.abs(this.forceY) > Math.abs(this.forceX);

    ctx.save();
    // Subtle translucent wind column tint
    ctx.fillStyle = isUpdraft
      ? 'rgba(186, 230, 253, 0.12)'
      : 'rgba(255, 237, 196, 0.11)';
    ctx.fillRect(this.x, this.y, this.w, this.h);

    ctx.strokeStyle = isUpdraft
      ? 'rgba(224, 242, 254, 0.42)'
      : 'rgba(255, 243, 214, 0.42)';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';

    for (const s of this.streaks) {
      ctx.beginPath();
      if (isUpdraft) {
        const sx = this.x + s.lane * this.w;
        const dir = this.forceY < 0 ? -1 : 1;
        const sy = this.y + (dir < 0 ? 1 - s.t : s.t) * this.h;
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx, sy + dir * s.len);
      } else {
        const sy = this.y + s.lane * this.h;
        const dir = this.forceX >= 0 ? 1 : -1;
        const sx = this.x + (dir > 0 ? s.t : 1 - s.t) * this.w;
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx + dir * s.len, sy);
      }
      ctx.stroke();
    }

    ctx.restore();
  }
}

export class ShiftingDunes {
  constructor(width = 900, height = 600) {
    this.width = width;
    this.height = height;
    this.groundY = 532;

    this.background = new DesertBackground(width, height);
    this.atmosphere = new DesertAtmosphere(width, height);
    this.freeze = new TimeFreezeController({ duration: 3.0, cooldown: 2.0 });

    this.spawnPoint = { x: 75, y: this.groundY };

    this.staticPlatforms = [
      { x: 0, y: this.groundY, w: 220, h: height - this.groundY },
      { x: 690, y: this.groundY, w: 210, h: height - this.groundY },
      { x: 350, y: 400, w: 120, h: 22 },
      { x: 700, y: 310, w: 150, h: 22 },
    ];

    this.movingPlatforms = [
      new MovingPlatform({ x: 185, y: 448, w: 100, h: 22, rangeX: 52, speed: 1.4 }),
      new MovingPlatform({ x: 520, y: 360, w: 105, h: 22, rangeY: 64, speed: 1.3, phase: 1.1 }),
      new MovingPlatform({ x: 360, y: 245, w: 110, h: 22, rangeX: 68, speed: 1.5, phase: 2.2 }),
    ];

    this.collapsingTiles = [
      new CollapsingTile({ x: 260, y: this.groundY, w: 86, h: 24, collapseDelay: 2.0 }),
      new CollapsingTile({ x: 575, y: this.groundY, w: 86, h: 24, collapseDelay: 2.0 }),
    ];

    // Wind challenges: headwind across lower dunes & updraft to upper ridge
    this.windZones = [
      new WindZone({ x: 240, y: 420, w: 420, h: 112, forceX: -240, forceY: 0 }),
      new WindZone({ x: 600, y: 180, w: 82, h: 240, forceX: 0, forceY: -1250 }),
    ];

    this.checkpoints = [
      new Checkpoint({ x: 75, y: this.groundY, label: 'Dune Edge' }),
      new Checkpoint({ x: 410, y: 400, label: 'Wind Mesa' }),
      new Checkpoint({ x: 775, y: 310, label: 'High Ridge' }),
    ];
    this.checkpoints[0].activated = true;

    this.dial = new RotatingFreezeDial({
      x: 78,
      y: 112,
      radius: 34,
      speed: 2.5,
      zoneWidth: 0.88,
    });

    this.gears = [
      new RotatingGear({
        x: 470,
        y: 500,
        radius: 52,
        teeth: 10,
        safeGapIndices: [0, 1, 5, 6],
        speed: 1.25,
      }),
      new RotatingGear({
        x: 520,
        y: 220,
        radius: 48,
        teeth: 10,
        safeGapIndices: [0, 1, 5, 6],
        speed: -1.1,
      }),
    ];

    // 4 Time Shards & 3 Bonus Sun Relics
    this.collectibles = new CollectibleManager(
      [
        { x: 235, y: 398 },
        { x: 415, y: 200 },
        { x: 642, y: 230 },
        { x: 805, y: 266 },
      ],
      [
        { x: 300, y: 486 },
        { x: 572, y: 295 },
        { x: 780, y: 486 },
      ]
    );

    this.scarabs = [
      new ScarabEnemy({ x: 760, y: this.groundY, minX: 705, maxX: 860, speed: 78, direction: -1 }),
    ];
  }

  getSolidPlatforms() {
    const moving = this.movingPlatforms.map((m) => m.getPlatform());
    const collapsing = this.collapsingTiles.map((t) => t.getPlatform()).filter(Boolean);
    return [...this.staticPlatforms, ...moving, ...collapsing];
  }

  attemptDialFreeze() {
    return this.dial.attemptFreeze(this.freeze);
  }

  update(dt, explorer, playerBox, callbacks = {}) {
    this.background.update(dt);
    this.atmosphere.update(dt);
    this.freeze.update(dt);
    this.dial.update(dt, this.freeze.isFrozen);

    this.movingPlatforms.forEach((m) => {
      m.update(dt);
      m.carryExplorer(explorer, playerBox);
    });

    this.windZones.forEach((w) => {
      w.update(dt);
      w.applyTo(explorer, playerBox, dt);
    });

    this.collapsingTiles.forEach((t) => t.update(dt, playerBox));
    this.gears.forEach((g) => g.update(dt, this.freeze.isFrozen, this.freeze.freezeRatio));

    for (const cp of this.checkpoints) {
      if (cp.update(dt, playerBox)) {
        this.spawnPoint = { x: cp.x, y: cp.y };
        callbacks.onCheckpoint?.(cp);
      }
    }

    this.collectibles.update(dt, playerBox, {
      onShardCollect: callbacks.onShardCollect,
      onRelicCollect: callbacks.onRelicCollect,
    });

    this.scarabs.forEach((s) => s.update(dt));
  }

  checkHazards(playerBox) {
    for (const gear of this.gears) {
      if (gear.collidesWithAABB(playerBox)) {
        return { type: 'gear', source: gear };
      }
    }
    for (const scarab of this.scarabs) {
      if (scarab.collidesWithAABB(playerBox)) {
        return { type: 'scarab', source: scarab };
      }
    }
    return null;
  }

  draw(ctx, cameraX = 0) {
    this.background.draw(ctx, cameraX);
    drawAncientTemple(ctx, { x: 775, groundY: 310, width: 150, height: 112 });

    // Wind zones behind platforms
    this.windZones.forEach((w) => w.draw(ctx));

    // Platforms
    this.staticPlatforms.forEach((p) => drawSandstonePlatform(ctx, p));
    this.movingPlatforms.forEach((m) => m.draw(ctx));
    this.collapsingTiles.forEach((t) => t.draw(ctx));

    // Checkpoints, gears, collectibles, enemies
    this.checkpoints.forEach((cp) => cp.draw(ctx));
    this.gears.forEach((g) => g.draw(ctx));
    this.collectibles.draw(ctx);
    this.scarabs.forEach((s) => s.draw(ctx));

    // Atmosphere & timing dial
    this.atmosphere.draw(ctx);
    this.dial.draw(ctx, this.freeze.canTrigger);
  }
}
