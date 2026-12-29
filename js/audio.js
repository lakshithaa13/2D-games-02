export class SoundManager {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.musicTimer = null;
    this.musicStep = 0;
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
    this.startMusic();
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.muted) {
      this.stopMusic();
    } else {
      this.startMusic();
    }
    return this.muted;
  }

  startMusic() {
    if (this.muted || !this.ctx || this.musicTimer) return;
    // Desert Hijaz-inspired melody (Hz)
    const melody = [293.66, 311.13, 369.99, 392.0, 440.0, 392.0, 369.99, 311.13];
    const bass = [146.83, 146.83, 164.81, 146.83];

    this.musicTimer = setInterval(() => {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      const note = melody[this.musicStep % melody.length];
      this.playTone({ freq: note, duration: 0.42, type: 'triangle', volume: 0.032 });

      if (this.musicStep % 2 === 0) {
        const bNote = bass[Math.floor(this.musicStep / 2) % bass.length];
        this.playTone({ freq: bNote, duration: 0.78, type: 'sine', volume: 0.04 });
      }
      this.musicStep += 1;
    }, 460);
  }

  stopMusic() {
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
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

  playJump() {
    this.playTone({ freq: 240, endFreq: 520, duration: 0.14, type: 'sine', volume: 0.09 });
  }

  playFreeze() {
    this.playTone({ freq: 880, endFreq: 320, duration: 0.28, type: 'triangle', volume: 0.12 });
  }

  playCollapse() {
    this.playTone({ freq: 140, endFreq: 60, duration: 0.22, type: 'sawtooth', volume: 0.09 });
  }

  playCheckpoint() {
    this.playTone({ freq: 523, endFreq: 659, duration: 0.16, type: 'sine', volume: 0.1 });
    setTimeout(() => {
      this.playTone({ freq: 659, endFreq: 988, duration: 0.22, type: 'triangle', volume: 0.1 });
    }, 90);
  }

  playWin() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      setTimeout(() => {
        this.playTone({ freq, duration: 0.26, type: 'triangle', volume: 0.12 });
      }, i * 110);
    });
  }
}
