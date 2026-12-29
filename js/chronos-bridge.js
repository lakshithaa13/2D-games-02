/**
 * Chronos Bridge — challenging ancient bridge level featuring:
 * - Interlocking rotating gears with safe gaps
 * - Unstable collapsing sandstone platforms (2-second delay)
 * - Pressure plate & rotating freeze dial to halt gears temporarily
 * - Moving sandstone ferry platform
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
import { MovingPlatform } from './shifting-dunes.js';

export class ChronosBridge {
  constructor(width = 900, height = 600) {
    this.width = width;
    this.height = height;
    this.groundY = 528;

    this.background = new DesertBackground(width, height);
    this.atmosphere = new DesertAtmosphere(width, height);
    this.freeze = new TimeFreezeController({ duration: 2.8, cooldown: 2.2 });

    this.spawnPoint = { x: 68, y: this.groundY };

    // Bridge piers & safe anchor ledges
    this.staticPlatforms = [
      { x: 0, y: this.groundY, w: 150, h: height - this.groundY },
      { x: 410, y: 420, w: 100, h: 24 }, // central anchor
      { x: 750, y: 390, w: 150, h: height - 390 }, // chronos gate pier
      { x: 165, y: 330, w: 110, h: 22 }, // upper switch ledge
    ];

    // Unstable collapsing bridge spanning the chasms
    this.collapsingTiles = [
      new CollapsingTile({ x: 165, y: 468, w: 76, h: 22, collapseDelay: 2.0 }),
      new CollapsingTile({ x: 255, y: 452, w: 76, h: 22, collapseDelay: 2.0 }),
      new CollapsingTile({ x: 338, y: 436, w: 66, h: 22, collapseDelay: 2.0 }),
      new CollapsingTile({ x: 525, y: 412, w: 74, h: 22, collapseDelay: 2.0 }),
      new CollapsingTile({ x: 612, y: 400, w: 74, h: 22, collapseDelay: 2.0 }),
    ];

    // Moving ferry platform back toward upper relics
    this.movingPlatforms = [
      new MovingPlatform({ x: 560, y: 270, w: 104, h: 22, rangeX: 70, speed: 1.55 }),
    ];

    // Checkpoints
    this.checkpoints = [
      new Checkpoint({ x: 68, y: this.groundY, label: 'Bridge West' }),
      new Checkpoint({ x: 460, y: 420, label: 'Central Anchor' }),
      new Checkpoint({ x: 825, y: 390, label: 'Chronos Gate' }),
    ];
    this.checkpoints[0].activated = true;

    // Interactive freeze mechanisms
    this.pressurePlate = new PressurePlate({ x: 220, y: 330 });
    this.dial = new RotatingFreezeDial({
      x: 78,
      y: 112,
      radius: 34,
      speed: 2.8,
      zoneWidth: 0.78,
    });

    // Rotating gears guarding the bridge
    this.gears = [
      new RotatingGear({
        x: 300,
        y: 350,
        radius: 56,
        teeth: 12,
        safeGapIndices: [0, 1, 6, 7],
        speed: 1.35,
      }),
      new RotatingGear({
        x: 460,
        y: 290,
        radius: 52,
        teeth: 10,
        safeGapIndices: [0, 1, 5, 6],
        speed: -1.45,
      }),
      new RotatingGear({
        x: 680,
        y: 345,
        radius: 50,
        teeth: 10,
        safeGapIndices: [0, 1, 5, 6],
        speed: 1.3,
      }),
    ];

    // 4 Time Shards & 3 Bonus Sun Relics
    this.collectibles = new CollectibleManager(
      [
        { x: 205, y: 424 },
        { x: 460, y: 376 },
        { x: 562, y: 368 },
        { x: 785, y: 346 },
      ],
      [
        { x: 185, y: 286 },
        { x: 630, y: 220 },
        { x: 860, y: 340 },
      ]
    );

    // Patrolling Scarabs
    this.scarabs = [
      new ScarabEnemy({ x: 440, y: 420, minX: 420, maxX: 495, speed: 65 }),
      new ScarabEnemy({ x: 800, y: 390, minX: 760, maxX: 875, speed: 76, direction: -1 }),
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

    this.pressurePlate.update(dt, playerBox, this.freeze);

    this.movingPlatforms.forEach((m) => {
      m.update(dt);
      m.carryExplorer(explorer, playerBox);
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
    drawAncientTemple(ctx, { x: 825, groundY: 390, width: 145, height: 118 });

    // Platforms
    this.staticPlatforms.forEach((p) => drawSandstonePlatform(ctx, p));
    this.movingPlatforms.forEach((m) => m.draw(ctx));
    this.collapsingTiles.forEach((t) => t.draw(ctx));

    // Checkpoints, mechanisms & hazards
    this.checkpoints.forEach((cp) => cp.draw(ctx));
    this.pressurePlate.draw(ctx, this.freeze.canTrigger);
    this.gears.forEach((g) => g.draw(ctx));
    this.collectibles.draw(ctx);
    this.scarabs.forEach((s) => s.draw(ctx));

    // Atmosphere & timing dial
    this.atmosphere.draw(ctx);
    this.dial.draw(ctx, this.freeze.canTrigger);
  }
}
