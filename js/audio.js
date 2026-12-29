export class SoundManager {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  playTone({ freq = 440, endFreq = null, duration = 0.12, type = 'sine', volume = 0.12 }) {
    if (this.muted || !this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }

    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + duration);
  }

  playStar() {
    this.playTone({ freq: 660, endFreq: 1040, duration: 0.14, type: 'triangle', volume: 0.12 });
  }

  playPowerUp() {
    this.playTone({ freq: 440, endFreq: 880, duration: 0.22, type: 'sine', volume: 0.14 });
    setTimeout(() => {
      this.playTone({ freq: 660, endFreq: 1320, duration: 0.2, type: 'triangle', volume: 0.1 });
    }, 60);
  }

  playDash() {
    this.playTone({ freq: 260, endFreq: 90, duration: 0.15, type: 'sawtooth', volume: 0.08 });
  }

  playHit() {
    this.playTone({ freq: 180, endFreq: 55, duration: 0.28, type: 'sawtooth', volume: 0.16 });
  }

  playLevelUp() {
    this.playTone({ freq: 523, endFreq: 784, duration: 0.18, type: 'triangle', volume: 0.12 });
    setTimeout(() => {
      this.playTone({ freq: 784, endFreq: 1046, duration: 0.22, type: 'triangle', volume: 0.12 });
    }, 100);
  }
}
