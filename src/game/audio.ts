class RetroAudioEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private bgmInterval: number | null = null;
  private bgmStep = 0;
  private bgmActive = false;

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (muted) {
      this.stopMusic();
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private tone(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType = 'square',
    gainVal = 0.08,
    delay = 0
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playJump() {
    this.tone(240, 560, 0.11, 'square', 0.06);
  }

  public playLand() {
    this.tone(130, 65, 0.06, 'triangle', 0.05);
  }

  public playOrasi() {
    this.tone(330, 660, 0.09, 'sawtooth', 0.065);
    this.tone(440, 880, 0.12, 'square', 0.045, 0.04);
  }

  public playToss() {
    this.tone(520, 260, 0.08, 'triangle', 0.06);
  }

  public playConvert() {
    this.tone(523.25, 523.25, 0.06, 'square', 0.055);
    this.tone(659.25, 659.25, 0.07, 'square', 0.055, 0.05);
    this.tone(783.99, 783.99, 0.1, 'square', 0.055, 0.1);
  }

  public playPickup() {
    this.tone(587.33, 880, 0.08, 'triangle', 0.07);
    this.tone(1174.66, 1174.66, 0.1, 'square', 0.05, 0.06);
  }

  public playHit() {
    this.tone(180, 60, 0.14, 'sawtooth', 0.09);
  }

  public playEnemyDown() {
    this.tone(300, 120, 0.09, 'square', 0.07);
    this.tone(480, 720, 0.08, 'triangle', 0.05, 0.05);
  }

  public playRallyBurst() {
    const notes = [392, 523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.tone(n, n * 1.03, 0.16, 'square', 0.06, idx * 0.045);
    });
  }

  public playBossWarn() {
    this.tone(220, 180, 0.18, 'sawtooth', 0.08);
    this.tone(220, 180, 0.18, 'sawtooth', 0.08, 0.24);
  }

  public playVictory() {
    const melody = [
      { f: 523.25, d: 0.12, t: 0 },
      { f: 587.33, d: 0.12, t: 0.12 },
      { f: 659.25, d: 0.14, t: 0.24 },
      { f: 783.99, d: 0.18, t: 0.4 },
      { f: 659.25, d: 0.12, t: 0.6 },
      { f: 1046.5, d: 0.35, t: 0.74 },
    ];
    melody.forEach((m) => this.tone(m.f, m.f, m.d, 'square', 0.065, m.t));
  }

  public playGameOver() {
    const melody = [
      { f: 392, d: 0.15, t: 0 },
      { f: 349.23, d: 0.15, t: 0.16 },
      { f: 329.63, d: 0.15, t: 0.32 },
      { f: 261.63, d: 0.36, t: 0.48 },
    ];
    melody.forEach((m) => this.tone(m.f, m.f * 0.96, m.d, 'triangle', 0.075, m.t));
  }

  public startMusic() {
    if (this.muted || this.bgmActive) return;
    this.bgmActive = true;
    this.bgmStep = 0;
    const bassPattern = [130.81, 130.81, 164.81, 196.0, 146.83, 146.83, 196.0, 164.81];
    const leadPattern = [523.25, 0, 659.25, 587.33, 523.25, 659.25, 783.99, 0];

    this.bgmInterval = window.setInterval(() => {
      if (this.muted || !this.bgmActive) return;
      const step = this.bgmStep % bassPattern.length;
      this.tone(bassPattern[step], bassPattern[step], 0.12, 'triangle', 0.025);
      const lead = leadPattern[step];
      if (lead > 0) {
        this.tone(lead, lead, 0.09, 'square', 0.014, 0.02);
      }
      this.bgmStep += 1;
    }, 185);
  }

  public stopMusic() {
    this.bgmActive = false;
    if (this.bgmInterval !== null) {
      window.clearInterval(this.bgmInterval);
      this.bgmInterval = null;
    }
  }
}

export const retroAudio = new RetroAudioEngine();
