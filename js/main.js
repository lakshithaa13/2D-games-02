import { CONFIG } from './config.js';
import { Game } from './game.js';

const canvas = document.getElementById('gameCanvas');
canvas.width = CONFIG.width;
canvas.height = CONFIG.height;

const elements = {
  hud: document.getElementById('hud'),
  scoreValue: document.getElementById('scoreValue'),
  shardsValue: document.getElementById('shardsValue'),
  relicsValue: document.getElementById('relicsValue'),
  bestValue: document.getElementById('bestValue'),
  levelValue: document.getElementById('levelValue'),
  livesValue: document.getElementById('livesValue'),
  dashFill: document.getElementById('dashFill'),
  muteBtn: document.getElementById('muteBtn'),
  pauseBtn: document.getElementById('pauseBtn'),
  restartHudBtn: document.getElementById('restartHudBtn'),
  startScreen: document.getElementById('startScreen'),
  startBest: document.getElementById('startBest'),
  startLevelBadge: document.getElementById('startLevelBadge'),
  homeSoundBtn: document.getElementById('homeSoundBtn'),
  instructionsScreen: document.getElementById('instructionsScreen'),
  levelsScreen: document.getElementById('levelsScreen'),
  pauseScreen: document.getElementById('pauseScreen'),
  gameOverScreen: document.getElementById('gameOverScreen'),
  finalScore: document.getElementById('finalScore'),
  finalBest: document.getElementById('finalBest'),
  finalStars: document.getElementById('finalStars'),
  finalLevel: document.getElementById('finalLevel'),
  victoryScreen: document.getElementById('victoryScreen'),
  victoryScore: document.getElementById('victoryScore'),
  victoryBest: document.getElementById('victoryBest'),
  victoryShards: document.getElementById('victoryShards'),
  victoryRelics: document.getElementById('victoryRelics'),
};

const ui = {
  showHud() {
    elements.hud.classList.remove('hidden');
  },
  hideOverlays() {
    elements.startScreen.classList.add('hidden');
    elements.instructionsScreen.classList.add('hidden');
    elements.levelsScreen.classList.add('hidden');
    elements.pauseScreen.classList.add('hidden');
    elements.gameOverScreen.classList.add('hidden');
    elements.victoryScreen?.classList.add('hidden');
  },
  showVictory({ score, best, shards = 0, totalShards = 20, relics = 0, totalRelics = 15 }) {
    if (elements.victoryScore) elements.victoryScore.textContent = score.toLocaleString();
    if (elements.victoryBest) elements.victoryBest.textContent = best.toLocaleString();
    if (elements.victoryShards) elements.victoryShards.textContent = `${shards}/${totalShards}`;
    if (elements.victoryRelics) elements.victoryRelics.textContent = `${relics}/${totalRelics}`;
    elements.victoryScreen?.classList.remove('hidden');
    game.sound.playWin();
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
    if (elements.bestValue) elements.bestValue.textContent = formatted;
  },
  updateHud({ score, best, level, lives, dashRatio, shards = 0, totalShards = 4, relics = 0, totalRelics = 3 }) {
    elements.scoreValue.textContent = score.toLocaleString();
    if (elements.bestValue) elements.bestValue.textContent = best.toLocaleString();
    if (elements.shardsValue) elements.shardsValue.textContent = `${shards}/${totalShards}`;
    if (elements.relicsValue) elements.relicsValue.textContent = `${relics}/${totalRelics}`;
    elements.levelValue.textContent = String(level);
    elements.livesValue.textContent = '♥'.repeat(Math.max(0, lives)) + '♡'.repeat(Math.max(0, CONFIG.player.maxLives - lives));
    elements.dashFill.style.width = `${Math.round(dashRatio * 100)}%`;
  },
  setMuted(muted) {
    elements.muteBtn.textContent = muted ? '🔇' : '🔊';
    if (elements.homeSoundBtn) {
      elements.homeSoundBtn.textContent = muted ? '🔇 Sound: Off' : '🔊 Sound: On';
      elements.homeSoundBtn.setAttribute('aria-pressed', String(muted));
    }
  },
};

const game = new Game(canvas, ui);
game.startLoop();

document.getElementById('startBtn').addEventListener('click', () => game.startNewGame());
document.getElementById('instructionsBtn').addEventListener('click', () => {
  window.location.href = 'how-to-play.html';
});
document.getElementById('instructionsBackBtn').addEventListener('click', () => {
  elements.instructionsScreen.classList.add('hidden');
});
document.getElementById('levelsBtn').addEventListener('click', () => {
  elements.levelsScreen.classList.remove('hidden');
});
document.getElementById('levelsBackBtn').addEventListener('click', () => {
  elements.levelsScreen.classList.add('hidden');
});
elements.homeSoundBtn.addEventListener('click', () => game.toggleMute());

document.querySelectorAll('.level-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const level = Number(btn.dataset.level);
    game.setStartingLevel(level);
    elements.startLevelBadge.textContent = String(level);
    document.querySelectorAll('.level-btn').forEach((b) => b.classList.remove('selected'));
    btn.classList.add('selected');
  });
});

document.getElementById('resumeBtn').addEventListener('click', () => game.togglePause());
document.getElementById('restartPauseBtn').addEventListener('click', () => game.startNewGame());
document.getElementById('playAgainBtn').addEventListener('click', () => game.startNewGame());
document.getElementById('victoryPlayAgainBtn')?.addEventListener('click', () => game.startNewGame());
document.getElementById('victoryHomeBtn')?.addEventListener('click', () => {
  ui.hideOverlays();
  elements.startScreen.classList.remove('hidden');
  elements.hud.classList.add('hidden');
});
elements.pauseBtn.addEventListener('click', () => game.togglePause());
elements.restartHudBtn?.addEventListener('click', () => game.startNewGame());
elements.muteBtn.addEventListener('click', () => game.toggleMute());
