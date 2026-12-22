(function (F) {
  let ctx = null;
  let noiseBuf = null;

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      // Create reusable white noise buffer
      const sr = ctx.sampleRate;
      noiseBuf = ctx.createBuffer(1, sr * 0.6, sr);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function playNoise(duration, freq, q, gainVal, type = 'bandpass', startFreqEnd = null) {
    const c = ensure();
    if (!c || !noiseBuf) return;
    const now = c.currentTime;
    const src = c.createBufferSource();
    src.buffer = noiseBuf;
    const filter = c.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(freq, now);
    if (startFreqEnd) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(40, startFreqEnd), now + duration);
    }
    filter.Q.value = q;
    const g = c.createGain();
    g.gain.setValueAtTime(gainVal, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + duration);
    src.connect(filter).connect(g).connect(c.destination);
    src.start(now);
    src.stop(now + duration);
  }

  function playTone(freq, freqEnd, duration, gainVal, type = 'sine', delay = 0) {
    const c = ensure();
    if (!c) return;
    const now = c.currentTime + delay;
    const osc = c.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (freqEnd !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), now + duration);
    }
    const g = c.createGain();
    g.gain.setValueAtTime(gainVal, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(g).connect(c.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  F.audio = {
    unlock: ensure,

    shoot(weaponId, vol = 1) {
      const v = F.clamp(vol, 0, 1);
      if (v < 0.04) return;
      if (weaponId === 'ar') {
        playNoise(0.09, 1300, 1.2, 0.22 * v, 'bandpass', 420);
        playTone(190, 65, 0.07, 0.14 * v, 'triangle');
      } else if (weaponId === 'shotgun') {
        playNoise(0.24, 650, 0.7, 0.36 * v, 'lowpass', 140);
        playTone(130, 38, 0.18, 0.26 * v, 'sawtooth');
      } else if (weaponId === 'sniper') {
        playNoise(0.32, 1600, 0.9, 0.38 * v, 'bandpass', 220);
        playTone(260, 42, 0.25, 0.24 * v, 'sawtooth');
      }
    },

    hit(headshot = false, shield = false) {
      if (headshot) {
        playTone(1250, 1650, 0.09, 0.18, 'triangle');
        playTone(1850, 2200, 0.08, 0.12, 'sine', 0.03);
      } else if (shield) {
        playTone(620, 480, 0.07, 0.12, 'sine');
      } else {
        playTone(880, 520, 0.055, 0.11, 'square');
      }
    },

    elim() {
      playTone(520, 780, 0.1, 0.16, 'triangle');
      playTone(780, 1040, 0.16, 0.18, 'triangle', 0.08);
    },

    build() {
      playNoise(0.08, 420, 1.5, 0.18, 'bandpass', 200);
      playTone(220, 95, 0.09, 0.16, 'triangle');
    },

    chestOpen() {
      playTone(440, 440, 0.1, 0.14, 'triangle', 0.0);
      playTone(554, 554, 0.1, 0.14, 'triangle', 0.07);
      playTone(659, 659, 0.12, 0.16, 'triangle', 0.14);
      playTone(880, 880, 0.28, 0.18, 'triangle', 0.22);
    },

    heal(isShield) {
      if (isShield) {
        playTone(360, 740, 0.25, 0.14, 'sine');
        playTone(540, 960, 0.22, 0.12, 'sine', 0.12);
      } else {
        playTone(420, 630, 0.2, 0.14, 'triangle');
        playTone(630, 840, 0.24, 0.14, 'triangle', 0.14);
      }
    },

    reload() {
      playTone(380, 260, 0.06, 0.1, 'square');
      playTone(520, 680, 0.07, 0.1, 'square', 0.14);
    },

    jump() {
      playTone(160, 320, 0.1, 0.09, 'sine');
    },

    hurt() {
      playNoise(0.14, 500, 1.0, 0.2, 'lowpass', 150);
      playTone(150, 70, 0.12, 0.18, 'sawtooth');
    },

    victory() {
      const notes = [523, 659, 784, 1046];
      notes.forEach((n, i) => playTone(n, n, 0.32, 0.18, 'triangle', i * 0.12));
    }
  };
})(window.FORTITE);
