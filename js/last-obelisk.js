/**
 * The Last Obelisk — grand finale temple stage featuring:
 * - Final puzzles combining dual seal pressure plates, moving platforms,
 *   2-second collapsing tiles, wind currents, and fast rotating gears
 * - Precision timing dial to freeze rotating gears
 * - Exit Obelisk Portal that unlocks once all 4 Time Shards & both seals are active
 * - Obelisk checkpoints, 4 Time Shards, 3 Bonus Sun Relics, and Scarabs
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
import { Checkpoint } from './courtyard.js';
import { MovingPlatform, WindZone } from './shifting-dunes.js';

export class ExitObelisk {
  constructor({ x, y }) {
    this.x = x; // center X
    this.y = y; // ground/altar Y
    this.unlocked = false;
    this.pulse = 0;
  }

  getAABB() {
    return {
      left: this.x - 28,
      right: this.x + 28,
      top: this.y - 110,
      bottom: this.y,
    };
  }

  update(dt, unlocked = false, playerBox = null) {
    this.unlocked = unlocked;
    this.pulse += dt * 4.2;

    if (!this.unlocked || !playerBox) return false;
    const box = this.getAABB();
    return (
      playerBox.right > box.left &&
      playerBox.left < box.right &&
      playerBox.bottom > box.top &&
      playerBox.top < box.bottom
    );
  }

  draw(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);

    // Portal glow when unlocked
    if (this.unlocked) {
      const r = 56 + Math.sin(this.pulse) * 6;
      const halo = ctx.createRadialGradient(0, -56, 8, 0, -56, r);
      halo.addColorStop(0, 'rgba(165, 243, 252, 0.92)');
      halo.addColorStop(0.5, 'rgba(56, 189, 248, 0.42)');
      halo.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, -56, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Stepped altar base
    ctx.fillStyle = '#8f5226';
    ctx.strokeStyle = '#4a260c';
    ctx.lineWidth = 2;
    ctx.fillRect(-34, -14, 68, 14);
    ctx.strokeRect(-34, -14, 68, 14);

    // Grand obelisk monolith
    ctx.fillStyle = this.unlocked ? '#e5aa62' : '#9c6644';
    ctx.beginPath();
    ctx.moveTo(-20, -14);
    ctx.lineTo(-14, -92);
    ctx.lineTo(0, -118);
    ctx.lineTo(14, -92);
    ctx.lineTo(20, -14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Central carved sun-eye portal
    ctx.fillStyle = this.unlocked ? '#67e8f9' : '#334155';
    if (this.unlocked) {
      ctx.shadowColor = '#38bdf8';
      ctx.shadowBlur = 18;
    }
    ctx.beginPath();
    ctx.moveTo(0, -82);
    ctx.lineTo(10, -56);
    ctx.lineTo(0, -30);
    ctx.lineTo(-10, -56);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }
}

export class LastObelisk {
  constructor(width = 900, height = 600) {
    this.width = width;
    this.height = height;
    this.groundY = 536;

    this.background = new DesertBackground(width, height);
    this.atmosphere = new DesertAtmosphere(width, height);
    this.freeze = new TimeFreezeController({ duration: 2.6, cooldown: 2.2 });

    this.spawnPoint = { x: 64, y: this.groundY };

    // Tiered temple platforms leading to the Exit Obelisk summit
    this.staticPlatforms = [
      { x: 0, y: this.groundY, w: 200, h: height - this.groundY },
      { x: 350, y: 455, w: 120, h: 22 },
      { x: 690, y: 455, w: 210, h: height - 455 },
      { x: 140, y: 310, w: 125, h: 22 },
      { x: 560, y: 310, w: 115, h: 22 },
      { x: 365, y: 200, w: 185, h: 24 }, // summit altar
    ];

    // Moving platforms
    this.movingPlatforms = [
      new MovingPlatform({ x: 210, y: 390, w: 96, h: 22, rangeY: 60, speed: 1.55 }),
      new MovingPlatform({ x: 510, y: 380, w: 96, h: 22, rangeX: 54, speed: 1.5, phase: 1.4 }),
    ];

    // Unstable collapsing sandstone tiles
    this.collapsingTiles = [
      new CollapsingTile({ x: 482, y: 455, w: 80, h: 22, collapseDelay: 2.0 }),
      new CollapsingTile({ x: 576, y: 455, w: 80, h: 22, collapseDelay: 2.0 }),
      new CollapsingTile({ x: 280, y: 260, w: 72, h: 22, collapseDelay: 2.0 }),
    ];

    // Updraft shaft on the east side lifting to the summit
    this.windZones = [
      new WindZone({ x: 735, y: 215, w: 80, h: 235, forceX: 0, forceY: -1380 }),
      new WindZone({ x: 345, y: 385, w: 280, h: 68, forceX: -220, forceY: 0 }),
    ];

    // Final puzzle: dual seal plates + all 4 Time Shards unlock the Exit Obelisk
    this.plateA = new PressurePlate({ x: 202, y: 310 });
    this.plateB = new PressurePlate({ x: 830, y: 455 });
    this.sealA = false;
    this.sealB = false;

    this.exitObelisk = new ExitObelisk({ x: 458, y: 200 });
    this.levelComplete = false;

    // Precision timing freeze dial
    this.dial = new RotatingFreezeDial({
      x: 78,
      y: 112,
      radius: 34,
      speed: 3.2,
      zoneWidth: 0.68,
    });

    // Fast rotating gears guarding the summit
    this.gears = [
      new RotatingGear({
        x: 330,
        y: 350,
        radius: 48,
        teeth: 12,
        safeGapIndices: [0, 1, 6, 7],
        speed: 1.6,
      }),
      new RotatingGear({
        x: 615,
        y: 230,
        radius: 48,
        teeth: 12,
        safeGapIndices: [0, 1, 6, 7],
        speed: -1.55,
      }),
      new RotatingGear({
        x: 410,
        y: 320,
        radius: 42,
        teeth: 10,
        safeGapIndices: [0, 1, 5, 6],
        speed: 1.45,
      }),
    ];

    // Checkpoints
    this.checkpoints = [
      new Checkpoint({ x: 64, y: this.groundY, label: 'Obelisk Base' }),
      new Checkpoint({ x: 410, y: 455, label: 'Seal Terrace' }),
      new Checkpoint({ x: 618, y: 310, label: 'Summit Approach' }),
    ];
    this.checkpoints[0].activated = true;

    // 4 Time Shards & 3 Bonus Sun Relics
    this.collectibles = new CollectibleManager(
      [
        { x: 202, y: 266 },
        { x: 410, y: 410 },
        { x: 618, y: 266 },
        { x: 775, y: 365 },
      ],
      [
        { x: 145, y: 490 },
        { x: 316, y: 214 },
        { x: 865, y: 405 },
      ]
    );

    // Patrolling Scarabs
    this.scarabs = [
      new ScarabEnemy({ x: 760, y: 455, minX: 700, maxX: 870, speed: 88, direction: -1 }),
      new ScarabEnemy({ x: 405, y: 200, minX: 375, maxX: 525, speed: 74 }),
    ];
  }

  get exitUnlocked() {
    return this.sealA && this.sealB && this.collectibles.allShardsCollected;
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

    // Seal plates also trigger a brief gear freeze
    if (this.plateA.update(dt, playerBox, this.freeze)) {
      this.sealA = true;
      callbacks.onSealBreak?.('A');
    }
    if (this.plateB.update(dt, playerBox, this.freeze)) {
      this.sealB = true;
      callbacks.onSealBreak?.('B');
    }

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

    // Check Exit Obelisk completion
    if (!this.levelComplete && this.exitObelisk.update(dt, this.exitUnlocked, playerBox)) {
      this.levelComplete = true;
      callbacks.onLevelComplete?.();
    }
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
    drawAncientTemple(ctx, { x: 458, groundY: 200, width: 175, height: 132 });

    // Wind zones behind platforms
    this.windZones.forEach((w) => w.draw(ctx));

    // Platforms
    this.staticPlatforms.forEach((p) => drawSandstonePlatform(ctx, p));
    this.movingPlatforms.forEach((m) => m.draw(ctx));
    this.collapsingTiles.forEach((t) => t.draw(ctx));

    // Exit Obelisk, checkpoints, plates, gears, collectibles, enemies
    this.exitObelisk.draw(ctx);
    this.checkpoints.forEach((cp) => cp.draw(ctx));
    this.plateA.draw(ctx, !this.sealA);
    this.plateB.draw(ctx, !this.sealB);
    this.gears.forEach((g) => g.draw(ctx));
    this.collectibles.draw(ctx);
    this.scarabs.forEach((s) => s.draw(ctx));

    // Atmosphere & timing dial
    this.atmosphere.draw(ctx);
    this.dial.draw(ctx, this.freeze.canTrigger);
  }
}
