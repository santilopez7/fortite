(function (F) {
  let ctx = null;
  let master = null;
  let noiseBuf = null;
  let engine = null; // { osc1, osc2, filter, gain }

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();

      // Master compressor for punchy, balanced, non-clipping game audio
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -16;
      comp.knee.value = 18;
      comp.ratio.value = 6;
      comp.attack.value = 0.003;
      comp.release.value = 0.14;

      master = ctx.createGain();
      master.gain.value = 0.85;
      master.connect(comp).connect(ctx.destination);

      // Longer smooth noise buffer for gun tails & booms
      const sr = ctx.sampleRate;
      noiseBuf = ctx.createBuffer(1, sr * 1.2, sr);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function playNoise(duration, freqStart, freqEnd, q, gainVal, type = 'lowpass', delay = 0) {
    const c = ensure();
    if (!c || !noiseBuf) return;
    const now = c.currentTime + delay;
    const src = c.createBufferSource();
    src.buffer = noiseBuf;
    const filter = c.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(Math.max(40, freqStart), now);
    if (freqEnd !== null) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
    }
    filter.Q.value = q;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(gainVal, now + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0008, now + duration);
    src.connect(filter).connect(g).connect(master);
    src.start(now);
    src.stop(now + duration + 0.02);
  }

  function playTone(freqStart, freqEnd, duration, gainVal, type = 'triangle', delay = 0) {
    const c = ensure();
    if (!c) return;
    const now = c.currentTime + delay;
    const osc = c.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(25, freqStart), now);
    if (freqEnd !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(25, freqEnd), now + duration);
    }
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(gainVal, now + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0008, now + duration);
    osc.connect(g).connect(master);
    osc.start(now);
    osc.stop(now + duration + 0.03);
  }

  F.audio = {
    unlock: ensure,

    shoot(weaponId, vol = 1) {
      const v = F.clamp(vol, 0, 1);
      if (v < 0.04) return;
      if (weaponId === 'ar') {
        // Layered AR: punchy low thump + crisp crack + metallic bolt snap
        playTone(165, 48, 0.09, 0.34 * v, 'triangle');
        playNoise(0.11, 2400, 380, 0.9, 0.28 * v, 'bandpass');
        playNoise(0.045, 4800, 1600, 1.4, 0.14 * v, 'highpass');
        playNoise(0.035, 1800, 900, 2.0, 0.08 * v, 'bandpass', 0.032);
      } else if (weaponId === 'shotgun') {
        // Heavy pump shotgun: deep sub boom + wide blast + rack click
        playTone(125, 30, 0.26, 0.52 * v, 'sine');
        playTone(90, 34, 0.22, 0.28 * v, 'triangle');
        playNoise(0.32, 1600, 160, 0.6, 0.44 * v, 'lowpass');
        playNoise(0.09, 3200, 700, 1.1, 0.2 * v, 'bandpass');
        // Subtle pump-rack clack
        playNoise(0.06, 1400, 650, 2.4, 0.1 * v, 'bandpass', 0.24);
        playNoise(0.06, 950, 1700, 2.2, 0.1 * v, 'bandpass', 0.34);
      } else if (weaponId === 'sniper') {
        // Thunderous bolt sniper: supersonic crack + sub punch + canyon echo tail
        playTone(190, 34, 0.36, 0.48 * v, 'sawtooth');
        playTone(110, 28, 0.42, 0.4 * v, 'sine');
        playNoise(0.08, 5200, 1200, 0.8, 0.32 * v, 'highpass');
        playNoise(0.45, 2200, 220, 0.7, 0.4 * v, 'lowpass');
        playNoise(0.75, 950, 140, 0.5, 0.18 * v, 'lowpass', 0.08);
      }
    },

    // Smooth continuous car engine sound that revs with speed!
    updateEngine(active, speedRatio = 0, boosting = false) {
      if (!active) {
        if (engine) {
          const now = ctx.currentTime;
          engine.gain.gain.setTargetAtTime(0.0001, now, 0.08);
        }
        return;
      }
      const c = ensure();
      if (!c) return;
      if (!engine) {
        const osc1 = c.createOscillator();
        osc1.type = 'sawtooth';
        const osc2 = c.createOscillator();
        osc2.type = 'triangle';
        const filter = c.createBiquadFilter();
        filter.type = 'lowpass';
        filter.Q.value = 2.6;
        const g = c.createGain();
        g.gain.value = 0.0001;
        osc1.connect(filter);
        osc2.connect(filter);
        filter.connect(g).connect(master);
        osc1.start();
        osc2.start();
        engine = { osc1, osc2, filter, gain: g };
      }
      const now = c.currentTime;
      const r = F.clamp(Math.abs(speedRatio), 0, 1.4);
      const baseFreq = 46 + r * 68 + (boosting ? 22 : 0);
      engine.osc1.frequency.setTargetAtTime(baseFreq, now, 0.05);
      engine.osc2.frequency.setTargetAtTime(baseFreq * 1.98, now, 0.05);
      engine.filter.frequency.setTargetAtTime(190 + r * 520 + (boosting ? 220 : 0), now, 0.06);
      engine.gain.gain.setTargetAtTime(0.11 + r * 0.1 + (boosting ? 0.05 : 0), now, 0.05);
    },

    crash(intensity = 0.6) {
      const v = F.clamp(intensity, 0.15, 1);
      playTone(115, 32, 0.18, 0.35 * v, 'triangle');
      playNoise(0.22, 650, 120, 0.8, 0.3 * v, 'lowpass');
    },

    hit(headshot = false, shield = false) {
      if (headshot) {
        // Satisfying crisp metallic bell ding
        playTone(1380, 1520, 0.12, 0.18, 'triangle');
        playTone(2070, 2240, 0.15, 0.14, 'sine', 0.02);
      } else if (shield) {
        playTone(720, 420, 0.08, 0.16, 'sine');
        playNoise(0.05, 3200, 1200, 1.8, 0.08, 'bandpass');
      } else {
        playNoise(0.035, 2800, 1000, 2.0, 0.12, 'bandpass');
        playTone(620, 280, 0.05, 0.11, 'triangle');
      }
    },

    elim() {
      playTone(523, 523, 0.11, 0.16, 'triangle');
      playTone(659, 659, 0.13, 0.18, 'triangle', 0.07);
      playTone(1046, 1046, 0.24, 0.18, 'sine', 0.14);
    },

    build() {
      // Solid wooden plank thud + knock
      playTone(180, 68, 0.11, 0.24, 'triangle');
      playNoise(0.09, 520, 180, 1.4, 0.22, 'bandpass');
    },

    chestOpen() {
      // Shimmering warm golden chord
      const notes = [523, 659, 784, 1046];
      notes.forEach((n, i) => {
        playTone(n, n * 1.01, 0.36, 0.14, 'triangle', i * 0.065);
        playTone(n * 2, n * 2, 0.25, 0.05, 'sine', i * 0.065);
      });
    },

    heal(isShield) {
      if (isShield) {
        playTone(340, 680, 0.28, 0.14, 'sine');
        playTone(520, 920, 0.26, 0.12, 'triangle', 0.1);
      } else {
        playTone(440, 660, 0.24, 0.14, 'triangle');
        playTone(660, 880, 0.28, 0.12, 'sine', 0.12);
      }
    },

    reload() {
      playNoise(0.05, 1800, 900, 2.2, 0.11, 'bandpass', 0);
      playTone(320, 210, 0.06, 0.08, 'triangle', 0.01);
      playNoise(0.055, 1100, 2200, 2.2, 0.12, 'bandpass', 0.18);
      playTone(480, 720, 0.07, 0.08, 'triangle', 0.19);
    },

    jump() {
      playNoise(0.08, 420, 900, 1.2, 0.08, 'bandpass');
      playTone(140, 280, 0.1, 0.09, 'sine');
    },

    hurt() {
      playTone(135, 52, 0.16, 0.26, 'sawtooth');
      playNoise(0.14, 520, 130, 0.9, 0.24, 'lowpass');
    },

    victory() {
      const notes = [523, 659, 784, 1046, 1318];
      notes.forEach((n, i) => {
        playTone(n, n, 0.42, 0.17, 'triangle', i * 0.11);
        playTone(n / 2, n / 2, 0.45, 0.09, 'sine', i * 0.11);
      });
    }
  };
})(window.FORTITE);
