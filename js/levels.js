/**
 * Connects all five desert temple levels into a single ordered campaign:
 * 1. Forgotten Courtyard
 * 2. Shifting Dunes
 * 3. Chronos Bridge
 * 4. Sunken Sanctuary
 * 5. The Last Obelisk
 */

import { ForgottenCourtyard } from './courtyard.js';
import { ShiftingDunes } from './shifting-dunes.js';
import { ChronosBridge } from './chronos-bridge.js';
import { SunkenSanctuary } from './sunken-sanctuary.js';
import { LastObelisk } from './last-obelisk.js';

export const LEVEL_MANIFEST = [
  { id: 1, name: 'Forgotten Courtyard', create: (w, h) => new ForgottenCourtyard(w, h) },
  { id: 2, name: 'Shifting Dunes', create: (w, h) => new ShiftingDunes(w, h) },
  { id: 3, name: 'Chronos Bridge', create: (w, h) => new ChronosBridge(w, h) },
  { id: 4, name: 'Sunken Sanctuary', create: (w, h) => new SunkenSanctuary(w, h) },
  { id: 5, name: 'The Last Obelisk', create: (w, h) => new LastObelisk(w, h) },
];

export class LevelManager {
  constructor(width = 900, height = 600) {
    this.width = width;
    this.height = height;
    this.currentIndex = 0;
    this.currentLevel = null;
    this.totalShards = 0;
    this.totalRelics = 0;
    this.completed = false;
  }

  get currentNumber() {
    return this.currentIndex + 1;
  }

  get currentName() {
    return LEVEL_MANIFEST[this.currentIndex]?.name ?? '';
  }

  get totalLevels() {
    return LEVEL_MANIFEST.length;
  }

  startLevel(levelNumber = 1) {
    const idx = Math.max(0, Math.min(LEVEL_MANIFEST.length - 1, levelNumber - 1));
    this.currentIndex = idx;
    this.completed = false;
    this.currentLevel = LEVEL_MANIFEST[idx].create(this.width, this.height);
    return this.currentLevel;
  }

  /**
   * Advances to the next level. Returns the new level instance,
   * or null if all 5 levels have been completed (victory!).
   */
  advance() {
    if (this.currentLevel?.collectibles) {
      this.totalShards += this.currentLevel.collectibles.shardsCollected;
      this.totalRelics += this.currentLevel.collectibles.relicsCollected;
    }

    if (this.currentIndex + 1 < LEVEL_MANIFEST.length) {
      this.currentIndex += 1;
      this.currentLevel = LEVEL_MANIFEST[this.currentIndex].create(this.width, this.height);
      return this.currentLevel;
    }

    this.completed = true;
    return null;
  }

  resetCampaign(startingLevel = 1) {
    this.totalShards = 0;
    this.totalRelics = 0;
    this.completed = false;
    return this.startLevel(startingLevel);
  }
}
