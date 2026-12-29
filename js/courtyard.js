/**
 * Forgotten Courtyard — beginner-friendly desert temple level with:
 * - Sandstone platforms & ancient temple backdrop
 * - 2 approachable puzzles:
 *   1. Pressure plate + rotating gear with wide safe gaps
 *   2. Collapsing sandstone tile bridge (2-second warning)
 * - Igniting obelisk checkpoints that save respawn positions
 * - 4 Time Shards & 3 Bonus Sun Relics
 * - Predictable patrolling Scarab enemies
 */

import { DesertBackground, drawSandstonePlatform, drawAncientTemple } from './environment.js';
import { DesertAtmosphere } from './atmosphere.js';
import {
  RotatingGear,
  TimeFreezeController,
  PressurePlate,
  RotatingFreezeDial,
  CollapsingTile,
} from './mechanisms.js';
import { CollectibleManager } from './collectibles.js';
import { ScarabEnemy } from './enemies.js';

export class Checkpoint {
  constructor({ x, y, label = 'Checkpoint' }) {
    this.x = x; // center X
    this.y = y; // ground/platform Y
    this.label = label;
    this.activated = false;
    this.pulse = 0;
  }

  getAABB() {
    return {
      left: this.x - 18,
      right: this.x + 18,
      top: this.y - 68,
      bottom: this.y,
    };
  }

  update(dt, playerBox) {
    this.pulse += dt * 4.5;
    if (!this.activated && playerBox) {
      const box = this.getAABB();
      const overlapping =
        playerBox.right > box.left &&
        playerBox.left < box.right &&
        playerBox.bottom > box.top &&
        playerBox.top < box.bottom;

      if (overlapping) {
        this.activated = true;
        return true;
      }
    }
    return false;
  }

  draw(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);

    // Base stone pedestal
    ctx.fillStyle = '#8f5226';
    ctx.strokeStyle = '#4a260c';
    ctx.lineWidth = 1.6;
    ctx.fillRect(-14, -10, 28, 10);
    ctx.strokeRect(-14, -10, 28, 10);

    // Obelisk pillar
    ctx.fillStyle = '#c98a4a';
    ctx.beginPath();
    ctx.moveTo(-8, -10);
    ctx.lineTo(-5, -52);
    ctx.lineTo(0, -64);
    ctx.lineTo(5, -52);
    ctx.lineTo(8, -10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glowing rune diamond
    const glowColor = this.activated ? '#67e8f9' : '#64748b';
    ctx.fillStyle = glowColor;
    if (this.activated) {
      ctx.shadowColor = '#38bdf8';
      ctx.shadowBlur = 14 + Math.sin(this.pulse) * 4;
    }
    ctx.beginPath();
    ctx.moveTo(0, -44);
    ctx.lineTo(4.5, -36);
    ctx.lineTo(0, -28);
    ctx.lineTo(-4.5, -36);
    ctx.closePath();
    ctx.fill();

    // Lit flame cap when activated
    if (this.activated) {
      const flick = Math.sin(this.pulse * 2.2) * 2.5;
      ctx.fillStyle = '#fde047';
      ctx.shadowColor = '#facc15';
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.moveTo(-5, -60);
      ctx.quadraticCurveTo(0, -78 + flick, 5, -60);
      ctx.closePath();
      ctx.fill();
    }

    ctx.restore();
  }
}

export class ForgottenCourtyard {
  constructor(width = 900, height = 600) {
    this.width = width;
    this.height = height;
    this.groundY = 528;

    this.background = new DesertBackground(width, height);
    this.atmosphere = new DesertAtmosphere(width, height);
    this.freeze = new TimeFreezeController({ duration: 3.8, cooldown: 1.5 });

    // Spawn & active checkpoint
    this.spawnPoint = { x: 85, y: this.groundY };

    // Static sandstone platforms forming an approachable left-to-right path
    this.staticPlatforms = [
      { x: 0, y: this.groundY, w: width, h: height - this.groundY },
      { x: 150, y: 446, w: 130, h: 24 },
      { x: 340, y: 376, w: 120, h: 24 },
      { x: 650, y: 376, w: 170, h: 24 },
      { x: 430, y: 274, w: 140, h: 24 },
    ];

    // Beginner-friendly collapsing bridge (2-second warning)
    this.collapsingTiles = [
      new CollapsingTile({ x: 472, y: 376, w: 80, h: 22, collapseDelay: 2.0 }),
      new CollapsingTile({ x: 560, y: 376, w: 80, h: 22, collapseDelay: 2.0 }),
    ];

    // Checkpoints
    this.checkpoints = [
      new Checkpoint({ x: 90, y: this.groundY, label: 'Entrance' }),
      new Checkpoint({ x: 398, y: 376, label: 'Courtyard Arch' }),
      new Checkpoint({ x: 740, y: 376, label: 'Inner Sanctum' }),
    ];
    this.checkpoints[0].activated = true;

    // Puzzle 1: Pressure plate freezes the rotating courtyard gear
    this.pressurePlate = new PressurePlate({ x: 215, y: 446 });
    this.dial = new RotatingFreezeDial({
      x: 78,
      y: 112,
      radius: 34,
      speed: 2.1, // gentle beginner speed
      zoneWidth: 1.05, // generous sweet spot
    });

    this.gears = [
      new RotatingGear({
        x: 310,
        y: 440,
        radius: 56,
        teeth: 10,
        safeGapIndices: [0, 1, 5, 6],
        speed: 0.95,
      }),
      new RotatingGear({
        x: 610,
        y: 265,
        radius: 52,
        teeth: 10,
        safeGapIndices: [0, 1, 2, 5, 6, 7],
        speed: -0.85,
      }),
    ];

    // 4 Time Shards & 3 Bonus Sun Relics
    this.collectibles = new CollectibleManager(
      [
        { x: 215, y: 404 },
        { x: 500, y: 230 },
        { x: 555, y: 334 },
        { x: 775, y: 332 },
      ],
      [
        { x: 185, y: 340 },
        { x: 500, y: 176 },
        { x: 700, y: 486 },
      ]
    );

    // Simple, predictable patrolling scarabs
    this.scarabs = [
      new ScarabEnemy({ x: 360, y: this.groundY, minX: 250, maxX: 520, speed: 62 }),
      new ScarabEnemy({ x: 720, y: this.groundY, minX: 580, maxX: 830, speed: 68, direction: -1 }),
    ];
  }

  /** All currently solid platforms (static + intact collapsing tiles). */
  getSolidPlatforms() {
    const activeCollapsing = this.collapsingTiles
      .map((t) => t.getPlatform())
      .filter(Boolean);
    return [...this.staticPlatforms, ...activeCollapsing];
  }

  attemptDialFreeze() {
    return this.dial.attemptFreeze(this.freeze);
  }

  update(dt, playerBox, callbacks = {}) {
    this.background.update(dt);
    this.atmosphere.update(dt);
    this.freeze.update(dt);
    this.dial.update(dt, this.freeze.isFrozen);

    // Interactive pressure plate
    this.pressurePlate.update(dt, playerBox, this.freeze);

    // Collapsing floor tiles
    this.collapsingTiles.forEach((tile) => tile.update(dt, playerBox));

    // Gears
    this.gears.forEach((g) => g.update(dt, this.freeze.isFrozen, this.freeze.freezeRatio));

    // Checkpoints
    for (const cp of this.checkpoints) {
      if (cp.update(dt, playerBox)) {
        this.spawnPoint = { x: cp.x, y: cp.y };
        callbacks.onCheckpoint?.(cp);
      }
    }

    // Collectibles
    this.collectibles.update(dt, playerBox, {
      onShardCollect: callbacks.onShardCollect,
      onRelicCollect: callbacks.onRelicCollect,
    });

    // Scarabs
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
    drawAncientTemple(ctx, { x: 740, groundY: 376, width: 170, height: 128 });
    drawAncientTemple(ctx, { x: 480, groundY: this.groundY, width: 220, height: 165 });

    // Platforms & collapsing bridge
    this.staticPlatforms.forEach((p) => drawSandstonePlatform(ctx, p));
    this.collapsingTiles.forEach((t) => t.draw(ctx));

    // Checkpoints & interactive mechanisms
    this.checkpoints.forEach((cp) => cp.draw(ctx));
    this.pressurePlate.draw(ctx, this.freeze.canTrigger);
    this.gears.forEach((g) => g.draw(ctx));

    // Collectibles & enemies
    this.collectibles.draw(ctx);
    this.scarabs.forEach((s) => s.draw(ctx));

    // Atmosphere & timing dial
    this.atmosphere.draw(ctx);
    this.dial.draw(ctx, this.freeze.canTrigger);
  }
}
