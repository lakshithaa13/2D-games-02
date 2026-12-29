/**
 * Sunken Sanctuary — advanced temple stage featuring:
 * - Vertical moving lifts connecting lower and upper chambers
 * - Multi-step pressure plate + Sanctuary Gate puzzle
 * - Rotating gears with safe gaps & precision timing freeze dial
 * - 2-second collapsing sandstone tiles & an updraft wind shaft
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

export class SunkenSanctuary {
  constructor(width = 900, height = 600) {
    this.width = width;
    this.height = height;
    this.groundY = 536;

    this.background = new DesertBackground(width, height);
    this.atmosphere = new DesertAtmosphere(width, height);
    this.freeze = new TimeFreezeController({ duration: 2.5, cooldown: 2.4 });

    this.spawnPoint = { x: 64, y: this.groundY };

    // Static sanctuary ledges & vault floor
    this.staticPlatforms = [
      { x: 0, y: this.groundY, w: 190, h: height - this.groundY },
      { x: 320, y: this.groundY, w: 220, h: height - this.groundY },
      { x: 690, y: this.groundY, w: 210, h: height - this.groundY },
      { x: 185, y: 340, w: 130, h: 22 },
      { x: 430, y: 260, w: 140, h: 22 },
      { x: 700, y: 220, w: 160, h: 22 }, // upper vault
    ];

    // Vertical moving lifts connecting tiers
    this.lifts = [
      new MovingPlatform({ x: 70, y: 420, w: 96, h: 22, rangeY: 85, speed: 1.35 }),
      new MovingPlatform({ x: 565, y: 390, w: 96, h: 22, rangeY: 110, speed: 1.45, phase: 1.2 }),
    ];

    // Unstable collapsing tiles bridging lower & upper shafts
    this.collapsingTiles = [
      new CollapsingTile({ x: 206, y: this.groundY, w: 94, h: 24, collapseDelay: 2.0 }),
      new CollapsingTile({ x: 332, y: 300, w: 82, h: 22, collapseDelay: 2.0 }),
    ];

    // Updraft shaft leading toward the upper relic vault
    this.windZones = [
      new WindZone({ x: 692, y: 230, w: 72, h: 290, forceX: 0, forceY: -1350 }),
    ];

    // Advanced puzzle: two rune plates must both be triggered to open the Sanctuary Gate
    this.plateA = new PressurePlate({ x: 250, y: 340 });
    this.plateB = new PressurePlate({ x: 430, y: this.groundY });
    this.plateAActive = false;
    this.plateBActive = false;
    this.gateOpen = false;
    this.gateRect = { x: 760, y: 120, w: 22, h: 100 };

    // Precision rotating timing dial
    this.dial = new RotatingFreezeDial({
      x: 78,
      y: 112,
      radius: 34,
      speed: 3.1,
      zoneWidth: 0.72,
    });

    // Rotating gears guarding lift corridors
    this.gears = [
      new RotatingGear({
        x: 345,
        y: 435,
        radius: 50,
        teeth: 12,
        safeGapIndices: [0, 1, 6, 7],
        speed: 1.5,
      }),
      new RotatingGear({
        x: 500,
        y: 350,
        radius: 52,
        teeth: 12,
        safeGapIndices: [0, 1, 6, 7],
        speed: -1.4,
      }),
      new RotatingGear({
        x: 640,
        y: 195,
        radius: 46,
        teeth: 10,
        safeGapIndices: [0, 1, 5, 6],
        speed: 1.55,
      }),
    ];

    // Checkpoints
    this.checkpoints = [
      new Checkpoint({ x: 64, y: this.groundY, label: 'Sanctuary Descent' }),
      new Checkpoint({ x: 500, y: 260, label: 'Lift Chamber' }),
      new Checkpoint({ x: 725, y: 220, label: 'Vault Threshold' }),
    ];
    this.checkpoints[0].activated = true;

    // 4 Time Shards & 3 Bonus Sun Relics
    this.collectibles = new CollectibleManager(
      [
        { x: 250, y: 298 },
        { x: 430, y: 492 },
        { x: 500, y: 214 },
        { x: 825, y: 174 },
      ],
      [
        { x: 118, y: 280 },
        { x: 615, y: 310 },
        { x: 845, y: 490 },
      ]
    );

    // Scarabs patrolling lower chambers
    this.scarabs = [
      new ScarabEnemy({ x: 380, y: this.groundY, minX: 335, maxX: 520, speed: 84 }),
      new ScarabEnemy({ x: 790, y: this.groundY, minX: 710, maxX: 870, speed: 88, direction: -1 }),
    ];
  }

  getSolidPlatforms() {
    const lifts = this.lifts.map((l) => l.getPlatform());
    const collapsing = this.collapsingTiles.map((t) => t.getPlatform()).filter(Boolean);
    const gate = this.gateOpen ? [] : [this.gateRect];
    return [...this.staticPlatforms, ...lifts, ...collapsing, ...gate];
  }

  attemptDialFreeze() {
    return this.dial.attemptFreeze(this.freeze);
  }

  update(dt, explorer, playerBox, callbacks = {}) {
    this.background.update(dt);
    this.atmosphere.update(dt);
    this.freeze.update(dt);
    this.dial.update(dt, this.freeze.isFrozen);

    // Lifts carry the explorer smoothly
    this.lifts.forEach((lift) => {
      lift.update(dt);
      lift.carryExplorer(explorer, playerBox);
    });

    // Updraft wind shaft
    this.windZones.forEach((w) => {
      w.update(dt);
      w.applyTo(explorer, playerBox, dt);
    });

    // Dual-plate gate puzzle (also triggers gear freeze on press)
    if (this.plateA.update(dt, playerBox, this.freeze)) this.plateAActive = true;
    if (this.plateB.update(dt, playerBox, this.freeze)) this.plateBActive = true;
    if (this.plateAActive && this.plateBActive && !this.gateOpen) {
      this.gateOpen = true;
      callbacks.onGateOpen?.();
    }

    // Collapsing tiles & rotating gears
    this.collapsingTiles.forEach((t) => t.update(dt, playerBox));
    this.gears.forEach((g) => g.update(dt, this.freeze.isFrozen, this.freeze.freezeRatio));

    // Checkpoints
    for (const cp of this.checkpoints) {
      if (cp.update(dt, playerBox)) {
        this.spawnPoint = { x: cp.x, y: cp.y };
        callbacks.onCheckpoint?.(cp);
      }
    }

    // Collectibles & enemies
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
    drawAncientTemple(ctx, { x: 785, groundY: 220, width: 150, height: 112 });

    // Updraft shaft behind platforms
    this.windZones.forEach((w) => w.draw(ctx));

    // Platforms & lifts
    this.staticPlatforms.forEach((p) => drawSandstonePlatform(ctx, p));
    this.lifts.forEach((l) => l.draw(ctx));
    this.collapsingTiles.forEach((t) => t.draw(ctx));

    // Sanctuary Gate (closed until both rune plates are activated)
    if (!this.gateOpen) {
      ctx.save();
      ctx.fillStyle = '#334155';
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.fillRect(this.gateRect.x, this.gateRect.y, this.gateRect.w, this.gateRect.h);
      ctx.strokeRect(this.gateRect.x, this.gateRect.y, this.gateRect.w, this.gateRect.h);
      ctx.restore();
    }

    // Checkpoints, plates, gears, collectibles, enemies
    this.checkpoints.forEach((cp) => cp.draw(ctx));
    this.plateA.draw(ctx, !this.plateAActive);
    this.plateB.draw(ctx, !this.plateBActive);
    this.gears.forEach((g) => g.draw(ctx));
    this.collectibles.draw(ctx);
    this.scarabs.forEach((s) => s.draw(ctx));

    // Atmosphere & timing dial
    this.atmosphere.draw(ctx);
    this.dial.draw(ctx, this.freeze.canTrigger);
  }
}
