// Synthetic sound effects using Web Audio API

class SoundSystem {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  init() {
    if (this.ctx) return;
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch (e) {
      console.warn("Web Audio API not supported", e);
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    // Persist mute state
    localStorage.setItem('brain_trainer_muted', this.muted ? 'true' : 'false');
    return this.muted;
  }

  setMute(state) {
    this.muted = state;
    localStorage.setItem('brain_trainer_muted', state ? 'true' : 'false');
  }

  isMuted() {
    if (this.muted === null) {
      const saved = localStorage.getItem('brain_trainer_muted');
      this.muted = saved === 'true';
    }
    return this.muted;
  }

  playTone(frequency, type, duration, volume = 0.1, delay = 0) {
    this.init();
    if (this.muted || !this.ctx) return;

    // Resume context if suspended (browser security policy)
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }

    setTimeout(() => {
      try {
        const osc = this.ctx.createOscillator();
        const gainNode = this.ctx.createGain();

        osc.type = type;
        osc.frequency.setValueAtTime(frequency, this.ctx.currentTime);
        
        gainNode.gain.setValueAtTime(volume, this.ctx.currentTime);
        // Exponential decay
        gainNode.gain.exponentialRampToValueAtTime(0.00001, this.ctx.currentTime + duration);

        osc.connect(gainNode);
        gainNode.connect(this.ctx.destination);

        osc.start();
        osc.stop(this.ctx.currentTime + duration);
      } catch (e) {
        console.error("Error playing tone", e);
      }
    }, delay * 1000);
  }

  playClick() {
    this.playTone(600, 'sine', 0.08, 0.15);
  }

  playFlip() {
    this.playTone(350, 'triangle', 0.12, 0.15);
    this.playTone(450, 'triangle', 0.12, 0.15, 0.04);
  }

  playSuccess() {
    this.playTone(523.25, 'sine', 0.15, 0.15); // C5
    this.playTone(659.25, 'sine', 0.15, 0.15, 0.08); // E5
    this.playTone(783.99, 'sine', 0.25, 0.15, 0.16); // G5
  }

  playFailure() {
    this.playTone(220, 'sawtooth', 0.3, 0.1); // A3
    this.playTone(180, 'sawtooth', 0.3, 0.1, 0.1); // F3
  }

  playLevelUp() {
    const tones = [261.63, 329.63, 392.00, 523.25, 659.25, 783.99, 1046.50]; // C Major scale arpeggio
    tones.forEach((tone, index) => {
      this.playTone(tone, 'triangle', 0.2, 0.12, index * 0.06);
    });
  }

  playGameOver() {
    const tones = [392.00, 349.23, 311.13, 261.63]; // G4, F4, Eb4, C4
    tones.forEach((tone, index) => {
      this.playTone(tone, 'sine', 0.3, 0.15, index * 0.15);
    });
  }

  playTick() {
    this.playTone(800, 'sine', 0.02, 0.08);
  }

  playMatch() {
    this.playTone(523.25, 'triangle', 0.1, 0.15); // C5
    this.playTone(659.25, 'triangle', 0.15, 0.15, 0.05); // E5
    this.playTone(880.00, 'triangle', 0.2, 0.15, 0.1); // A5
  }

  playCombo(multiplier) {
    const baseFreq = 440 + (multiplier * 50);
    this.playTone(baseFreq, 'sine', 0.15, 0.15);
    this.playTone(baseFreq * 1.25, 'sine', 0.2, 0.15, 0.05);
  }

  playSimonTone(index) {
    // Standard Simon Says frequencies: 415Hz, 310Hz, 252Hz, 209Hz
    const frequencies = [415.30, 311.13, 246.94, 209.30];
    const freq = frequencies[index % 4] || 300;
    this.playTone(freq, 'sine', 0.4, 0.2);
  }
}

const sound = new SoundSystem();

// Auto load mute state from localstorage
if (typeof window !== 'undefined') {
  const saved = localStorage.getItem('brain_trainer_muted');
  sound.setMute(saved === 'true');
}

export default sound;
