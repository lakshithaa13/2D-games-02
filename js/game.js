import { CONFIG } from './config.js';
import { SoundManager } from './audio.js';
import { InputHandler } from './input.js';
import {
  Asteroid,
  FloatingText,
  Particle,
  Player,
  ShieldPickup,
  StarPickup,
  Starfield,
} from './entities.js';

export class Game {
  constructor(canvas, ui) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.ui = ui;

    this.sound = new SoundManager();
    this.input = new InputHandler(
      canvas,
      () => this.handleDash(),
      () => this.togglePause(),
      () => this.toggleMute()
    );

    this.starfield = new Starfield(110);
    this.player = new Player();

    this.state = 'start'; // start | playing | paused | gameover
    this.score = 0;
    this.bestScore = Number(localStorage.getItem(CONFIG.storageKey)) || 0;
    this.starsCollected = 0;
    this.selectedLevel = 1;
    this.level = 1;
    this.combo = 1;
    this.comboTimer = 0;

    this.asteroids = [];
    this.stars = [];
    this.powerUps = [];
    this.particles = [];
    this.texts = [];

    this.asteroidTimer = 0;
    this.starTimer = 0;
    this.powerUpTimer = 0;

    this.elapsedTime = 0;
    this.shakeTime = 0;
    this.shakeMagnitude = 0;
    this.lastFrameTime = 0;
    this.rafId = null;

    this._syncBestScoreUI();
  }

  startLoop() {
    this.lastFrameTime = performance.now();
    const tick = (now) => {
      const dt = Math.min(0.05, Math.max(0, (now - this.lastFrameTime) / 1000));
      this.lastFrameTime = now;

      this.update(dt);
      this.render();

      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  setStartingLevel(level) {
    this.selectedLevel = Math.max(1, Math.min(5, Number(level) || 1));
    this.level = this.selectedLevel;
  }

  startNewGame() {
    this.sound.unlock();
    this.player.reset();

    this.state = 'playing';
    this.score = 0;
    this.starsCollected = 0;
    this.level = this.selectedLevel;
    this.combo = 1;
    this.comboTimer = 0;

    this.asteroids = [];
    this.stars = [];
    this.powerUps = [];
    this.particles = [];
    this.texts = [];

    this.asteroidTimer = 0.5;
    this.starTimer = 1.0;
    this.powerUpTimer = 8.0;
    this.shakeTime = 0;

    this.ui.showHud();
    this.ui.hideOverlays();
    this._updateHud();
  }

  togglePause() {
    if (this.state === 'playing') {
      this.state = 'paused';
      this.ui.showPause();
    } else if (this.state === 'paused') {
      this.state = 'playing';
      this.ui.hideOverlays();
    }
  }

  toggleMute() {
    const muted = this.sound.toggleMute();
    this.ui.setMuted(muted);
  }

  handleDash() {
    if (this.state !== 'playing') return;
    const dir = this.input.getDirection();
    const dashDir = dir.usingPointer
      ? {
          x: (dir.target?.x ?? this.player.x) - this.player.x,
          y: (dir.target?.y ?? this.player.y - 1) - this.player.y,
        }
      : { x: dir.x, y: dir.y };

    if (this.player.startDash(dashDir)) {
      this.sound.playDash();
      this._spawnBurst(this.player.x, this.player.y, CONFIG.colors.playerGlow, 14, 140);
    }
  }

  update(dt) {
    this.elapsedTime += dt;
    this.starfield.update(dt, this.state === 'playing' ? 1 + (this.level - 1) * 0.14 : 0.45);

    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - dt);
    }

    if (this.state !== 'playing') return;

    // Score & level progression
    this.score += CONFIG.scoring.survivalPerSecond * dt;
    const nextLevel = 1 + Math.floor(this.score / CONFIG.scoring.levelStep);
    if (nextLevel > this.level) {
      this.level = nextLevel;
      this.sound.playLevelUp();
      this.texts.push(
        new FloatingText(CONFIG.width / 2, 110, `LEVEL ${this.level}`, CONFIG.colors.playerGlow)
      );
    }

    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 1;
    }

    // Player movement
    const inputDir = this.input.getDirection();
    this.player.update(dt, inputDir);

    // Spawners
    this.asteroidTimer -= dt;
    if (this.asteroidTimer <= 0) {
      this.asteroids.push(new Asteroid(this.level));
      const interval = Math.max(
        CONFIG.spawning.asteroidMinInterval,
        CONFIG.spawning.asteroidBaseInterval - (this.level - 1) * 0.09
      );
      this.asteroidTimer = interval * (0.8 + Math.random() * 0.4);
    }

    this.starTimer -= dt;
    if (this.starTimer <= 0) {
      this.stars.push(new StarPickup(this.level));
      this.starTimer = CONFIG.spawning.starInterval * (0.75 + Math.random() * 0.5);
    }

    this.powerUpTimer -= dt;
    if (this.powerUpTimer <= 0) {
      if (!this.player.hasShield) {
        this.powerUps.push(new ShieldPickup());
      }
      this.powerUpTimer = CONFIG.spawning.powerUpInterval;
    }

    // Update entities
    this.asteroids.forEach((a) => a.update(dt));
    this.stars.forEach((s) => s.update(dt));
    this.powerUps.forEach((p) => p.update(dt));
    this.particles.forEach((pt) => pt.update(dt));
    this.texts.forEach((t) => t.update(dt));

    // Collisions: Asteroids
    for (let i = this.asteroids.length - 1; i >= 0; i--) {
      const a = this.asteroids[i];
      if (this._circleHit(this.player, a, 0.78)) {
        this.asteroids.splice(i, 1);
        if (this.player.invulnTimer <= 0 && this.player.dashTimer <= 0) {
          this._handlePlayerHit(a);
        } else {
          this._spawnBurst(a.x, a.y, CONFIG.colors.asteroidStroke, 10, 120);
        }
        continue;
      }
      if (a.y > CONFIG.height + a.radius + 30) {
        this.asteroids.splice(i, 1);
      }
    }

    // Collisions: Stars
    for (let i = this.stars.length - 1; i >= 0; i--) {
      const s = this.stars[i];
      if (this._circleHit(this.player, s, 1.05)) {
        this.stars.splice(i, 1);
        this.starsCollected += 1;
        this.comboTimer = 3.2;
        const gained = CONFIG.scoring.starBase * this.combo;
        this.score += gained;
        this.combo = Math.min(5, this.combo + 1);

        this.sound.playStar();
        this._spawnBurst(s.x, s.y, CONFIG.colors.star, 14, 150);
        this.texts.push(new FloatingText(s.x, s.y - 10, `+${gained}`, CONFIG.colors.star));
        continue;
      }
      if (s.y > CONFIG.height + 30) {
        this.stars.splice(i, 1);
      }
    }

    // Collisions: Shield Power-ups
    for (let i = this.powerUps.length - 1; i >= 0; i--) {
      const p = this.powerUps[i];
      if (this._circleHit(this.player, p, 1.1)) {
        this.powerUps.splice(i, 1);
        this.player.hasShield = true;
        this.sound.playPowerUp();
        this._spawnBurst(p.x, p.y, CONFIG.colors.shield, 18, 170);
        this.texts.push(new FloatingText(p.x, p.y - 10, 'SHIELD', CONFIG.colors.shield));
        continue;
      }
      if (p.y > CONFIG.height + 30) {
        this.powerUps.splice(i, 1);
      }
    }

    // Cleanup particles & texts
    this.particles = this.particles.filter((pt) => pt.life > 0);
    this.texts = this.texts.filter((t) => t.life > 0);

    // Best score tracking
    const intScore = Math.floor(this.score);
    if (intScore > this.bestScore) {
      this.bestScore = intScore;
      localStorage.setItem(CONFIG.storageKey, String(this.bestScore));
    }

    this._updateHud();
  }

  _handlePlayerHit(asteroid) {
    if (this.player.hasShield) {
      this.player.hasShield = false;
      this.player.invulnTimer = 0.8;
      this.sound.playPowerUp();
      this._triggerShake(0.18, 6);
      this._spawnBurst(asteroid.x, asteroid.y, CONFIG.colors.shield, 20, 190);
      this.texts.push(new FloatingText(this.player.x, this.player.y - 20, 'SAVED!', CONFIG.colors.shield));
      return;
    }

    this.player.lives -= 1;
    this.player.invulnTimer = CONFIG.player.invulnDuration;
    this.combo = 1;
    this.sound.playHit();
    this._triggerShake(0.28, 9);
    this._spawnBurst(this.player.x, this.player.y, CONFIG.colors.danger, 26, 220);

    if (this.player.lives <= 0) {
      this.state = 'gameover';
      this._syncBestScoreUI();
      this.ui.showGameOver({
        score: Math.floor(this.score),
        best: this.bestScore,
        stars: this.starsCollected,
        level: this.level,
      });
    }
  }

  _triggerShake(duration, magnitude) {
    this.shakeTime = duration;
    this.shakeMagnitude = magnitude;
  }

  _circleHit(a, b, forgiveness = 0.85) {
    const dx = a.x - b.x;
    const dy = a.y - b.y;
    const minDist = (a.radius + b.radius) * forgiveness;
    return dx * dx + dy * dy <= minDist * minDist;
  }

  _spawnBurst(x, y, color, count, speed) {
    for (let i = 0; i < count; i++) {
      this.particles.push(new Particle(x, y, color, speed));
    }
  }

  _syncBestScoreUI() {
    this.ui.updateBest(this.bestScore);
  }

  _updateHud() {
    const dashReady = 1 - this.player.dashCooldown / CONFIG.player.dashCooldown;
    this.ui.updateHud({
      score: Math.floor(this.score),
      best: this.bestScore,
      level: this.level,
      lives: this.player.lives,
      dashRatio: Math.max(0, Math.min(1, dashReady)),
    });
  }

  render() {
    const ctx = this.ctx;
    ctx.save();

    // Screen shake
    if (this.shakeTime > 0) {
      const mag = this.shakeMagnitude * (this.shakeTime / 0.28);
      ctx.translate((Math.random() - 0.5) * mag * 2, (Math.random() - 0.5) * mag * 2);
    }

    // Background gradient
    const bg = ctx.createLinearGradient(0, 0, 0, CONFIG.height);
    bg.addColorStop(0, '#070c1c');
    bg.addColorStop(1, '#0d1630');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);

    this.starfield.draw(ctx);

    this.stars.forEach((s) => s.draw(ctx));
    this.powerUps.forEach((p) => p.draw(ctx));
    this.asteroids.forEach((a) => a.draw(ctx));
    if (this.state !== 'start') {
      this.player.draw(ctx, this.elapsedTime);
    }
    this.particles.forEach((pt) => pt.draw(ctx));
    this.texts.forEach((t) => t.draw(ctx));

    ctx.restore();
  }
}
