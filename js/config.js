export const CONFIG = {
  width: 900,
  height: 600,
  storageKey: 'starfall_high_score_v1',

  player: {
    width: 34,
    height: 40,
    speed: 360,
    dashSpeed: 760,
    dashDuration: 0.16,
    dashCooldown: 1.4,
    invulnDuration: 1.5,
    maxLives: 3,
  },

  spawning: {
    asteroidBaseInterval: 0.95,
    asteroidMinInterval: 0.28,
    starInterval: 1.45,
    powerUpInterval: 11.5,
  },

  scoring: {
    survivalPerSecond: 10,
    starBase: 100,
    levelStep: 1200,
  },

  colors: {
    player: '#38bdf8',
    playerGlow: '#7dd3fc',
    shield: '#34d399',
    star: '#facc15',
    asteroidFill: '#334155',
    asteroidStroke: '#94a3b8',
    danger: '#fb7185',
  },
};
