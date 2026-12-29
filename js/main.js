import { CONFIG } from './config.js';
import { Game } from './game.js';

const canvas = document.getElementById('gameCanvas');
canvas.width = CONFIG.width;
canvas.height = CONFIG.height;

const elements = {
  hud: document.getElementById('hud'),
  scoreValue: document.getElementById('scoreValue'),
  bestValue: document.getElementById('bestValue'),
  levelValue: document.getElementById('levelValue'),
  livesValue: document.getElementById('livesValue'),
  dashFill: document.getElementById('dashFill'),
  muteBtn: document.getElementById('muteBtn'),
  pauseBtn: document.getElementById('pauseBtn'),
  startScreen: document.getElementById('startScreen'),
  startBest: document.getElementById('startBest'),
  pauseScreen: document.getElementById('pauseScreen'),
  gameOverScreen: document.getElementById('gameOverScreen'),
  finalScore: document.getElementById('finalScore'),
  finalBest: document.getElementById('finalBest'),
  finalStars: document.getElementById('finalStars'),
  finalLevel: document.getElementById('finalLevel'),
};

const ui = {
  showHud() {
    elements.hud.classList.remove('hidden');
  },
  hideOverlays() {
    elements.startScreen.classList.add('hidden');
    elements.pauseScreen.classList.add('hidden');
    elements.gameOverScreen.classList.add('hidden');
  },
  showPause() {
    elements.pauseScreen.classList.remove('hidden');
  },
  showGameOver({ score, best, stars, level }) {
    elements.finalScore.textContent = score.toLocaleString();
    elements.finalBest.textContent = best.toLocaleString();
    elements.finalStars.textContent = stars.toLocaleString();
    elements.finalLevel.textContent = String(level);
    elements.gameOverScreen.classList.remove('hidden');
  },
  updateBest(best) {
    const formatted = best.toLocaleString();
    elements.startBest.textContent = formatted;
    elements.bestValue.textContent = formatted;
  },
  updateHud({ score, best, level, lives, dashRatio }) {
    elements.scoreValue.textContent = score.toLocaleString();
    elements.bestValue.textContent = best.toLocaleString();
    elements.levelValue.textContent = String(level);
    elements.livesValue.textContent = '♥'.repeat(Math.max(0, lives)) + '♡'.repeat(Math.max(0, CONFIG.player.maxLives - lives));
    elements.dashFill.style.width = `${Math.round(dashRatio * 100)}%`;
  },
  setMuted(muted) {
    elements.muteBtn.textContent = muted ? '🔇' : '🔊';
  },
};

const game = new Game(canvas, ui);
game.startLoop();

document.getElementById('startBtn').addEventListener('click', () => game.startNewGame());
document.getElementById('resumeBtn').addEventListener('click', () => game.togglePause());
document.getElementById('restartPauseBtn').addEventListener('click', () => game.startNewGame());
document.getElementById('playAgainBtn').addEventListener('click', () => game.startNewGame());
elements.pauseBtn.addEventListener('click', () => game.togglePause());
elements.muteBtn.addEventListener('click', () => game.toggleMute());
