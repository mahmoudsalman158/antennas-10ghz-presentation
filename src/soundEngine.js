/**
 * ============================================================================
 * SUBTLE REAL ACOUSTIC FOLEY ENGINE (ZERO SYNTHETIC AI BEEPS)
 * Uses short real recorded acoustic samples (2–5 KB MP3s) at restrained volumes
 * with natural subtle playback-rate variation and rate-limited slider ticks.
 * ============================================================================
 */

const SFX_MAP = {
  paper: { url: './sfx/slide_paper.mp3', vol: 0.22 },
  air:   { url: './sfx/slide_air.mp3',   vol: 0.16 },
  click: { url: './sfx/ui_click.mp3',    vol: 0.24 },
  tick:  { url: './sfx/ui_tick.mp3',     vol: 0.14 },
  lock:  { url: './sfx/snap_lock.mp3',   vol: 0.30 },
  pop:   { url: './sfx/soft_pop.mp3',    vol: 0.26 },
};

class AcousticSoundEngine {
  constructor() {
    this.enabled = true;
    this.unlocked = false;
    this.ctx = null;
    this.rawBytes = new Map();
    this.buffers = new Map();
    this.lastTickMs = 0;
    this.decoding = false;

    // Pre-fetch tiny 2-5 KB MP3 clips quietly in background so first gesture decodes instantly
    this._prefetchBytes();

    const unlockOnce = () => {
      this.unlock();
      window.removeEventListener('pointerdown', unlockOnce);
      window.removeEventListener('keydown', unlockOnce);
    };
    window.addEventListener('pointerdown', unlockOnce, { passive: true });
    window.addEventListener('keydown', unlockOnce, { passive: true });
  }

  async _prefetchBytes() {
    await Promise.all(
      Object.entries(SFX_MAP).map(async ([key, cfg]) => {
        try {
          const res = await fetch(cfg.url);
          if (!res.ok) return;
          this.rawBytes.set(key, await res.arrayBuffer());
        } catch {
          // Silent safety
        }
      })
    );
  }

  unlock() {
    if (this.unlocked) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = this.ctx || new AC();
      if (this.ctx.state === 'suspended') this.ctx.resume();
      this.unlocked = true;
      this._decodeAll();
    } catch {
      // Ignore if audio device unavailable (e.g. headless CI)
    }
  }

  async _decodeAll() {
    if (this.decoding || !this.ctx) return;
    this.decoding = true;
    await Promise.all(
      Object.entries(SFX_MAP).map(async ([key, cfg]) => {
        try {
          let ab = this.rawBytes.get(key);
          if (!ab) {
            const res = await fetch(cfg.url);
            if (!res.ok) return;
            ab = await res.arrayBuffer();
          }
          const buf = await this.ctx.decodeAudioData(ab.slice(0));
          this.buffers.set(key, buf);
        } catch {
          // Quiet fallback
        }
      })
    );
  }

  play(name, volumeScale = 1.0) {
    if (!this.enabled) return;
    if (!this.unlocked) this.unlock();
    if (!this.ctx || this.ctx.state !== 'running') return;

    const buf = this.buffers.get(name);
    if (!buf) return;

    if (name === 'tick') {
      const now = performance.now();
      if (now - this.lastTickMs < 95) return;
      this.lastTickMs = now;
    }

    try {
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      // Subtle +/-3% organic pitch variation so repeated tactile sounds feel natural
      src.playbackRate.value = 0.97 + Math.random() * 0.06;
      const gain = this.ctx.createGain();
      const baseVol = SFX_MAP[name]?.vol ?? 0.2;
      gain.gain.value = Math.min(0.65, baseVol * volumeScale);
      src.connect(gain);
      gain.connect(this.ctx.destination);
      src.start(0);
    } catch {
      // Silent safety
    }
  }

  toggle() {
    this.enabled = !this.enabled;
    if (this.enabled) this.play('click', 0.9);
    return this.enabled;
  }
}

export const soundFX = new AcousticSoundEngine();
