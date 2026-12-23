(function (F) {
  let ctx = null;
  let master = null;
  let shaper = null;
  let noiseBuf = null;
  let engine = null; // real combustion engine graph

  function makeDistortionCurve(amount) {
    const samples = 1024;
    const curve = new Float32Array(samples);
    const deg = Math.PI / 180;
    for (let i = 0; i < samples; i++) {
      const x = (i * 2) / samples - 1;
      curve[i] = ((3 + amount) * x * 20 * deg) / (Math.PI + amount * Math.abs(x));
    }
    return curve;
  }

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();

      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.knee.value = 12;
      comp.ratio.value = 8;
      comp.attack.value = 0.001;
      comp.release.value = 0.1;

      shaper = ctx.createWaveShaper();
      shaper.curve = makeDistortionCurve(18);
      shaper.oversample = '2x';

      master = ctx.createGain();
      master.gain.value = 0.9;
      master.connect(comp).connect(ctx.destination);

      // 1.5s white noise buffer for realistic ballistic cracks & tails
      const sr = ctx.sampleRate;
      noiseBuf = ctx.createBuffer(1, Math.floor(sr * 1.5), sr);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) {
        d[i] = Math.random() * 2 - 1;
      }
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function noiseBurst(duration, hpFreq, lpFreq, gainVal, delay = 0, drive = false, attack = 0.001) {
    const c = ensure();
    if (!c || !noiseBuf) return;
    const now = c.currentTime + delay;
    const src = c.createBufferSource();
    src.buffer = noiseBuf;

    let node = src;
    if (hpFreq) {
      const hp = c.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(hpFreq, now);
      node.connect(hp);
      node = hp;
    }
    if (lpFreq) {
      const lp = c.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(lpFreq, now);
      lp.frequency.exponentialRampToValueAtTime(Math.max(120, lpFreq * 0.22), now + duration);
      node.connect(lp);
      node = lp;
    }

    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(gainVal, now + attack);
    g.gain.exponentialRampToValueAtTime(0.0008, now + duration);
    node.connect(g);
    if (drive && shaper) {
      g.connect(shaper).connect(master);
    } else {
      g.connect(master);
    }
    src.start(now, Math.random() * 0.25);
    src.stop(now + duration + 0.03);
  }

  function punchSub(freqStart, freqEnd, duration, gainVal, delay = 0) {
    const c = ensure();
    if (!c) return;
    const now = c.currentTime + delay;
    const osc = c.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(22, freqEnd), now + duration);
    const g = c.createGain();
    g.gain.setValueAtTime(gainVal, now);
    g.gain.exponentialRampToValueAtTime(0.0008, now + duration);
    osc.connect(g).connect(master);
    osc.start(now);
    osc.stop(now + duration + 0.02);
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

    // Ballistic noise-driven gunshots (sharp crack + body boom + realistic tail)
    shoot(weaponId, vol = 1) {
      const v = F.clamp(vol, 0, 1);
      if (v < 0.04) return;
      if (weaponId === 'ar') {
        // Crisp rifle crack + driven muzzle bark + short outdoor echo
        noiseBurst(0.04, 1400, 9500, 0.72 * v, 0, true, 0.0005);
        noiseBurst(0.14, 220, 2600, 0.45 * v, 0.002, true, 0.001);
        punchSub(115, 36, 0.075, 0.42 * v);
        noiseBurst(0.24, 260, 1100, 0.14 * v, 0.025, false, 0.01);
      } else if (weaponId === 'shotgun') {
        // Heavy wide 12-gauge blast + deep boom + crisp pump rack
        noiseBurst(0.06, 900, 8000, 0.85 * v, 0, true, 0.0005);
        noiseBurst(0.32, 80, 1800, 0.68 * v, 0.001, true, 0.002);
        punchSub(105, 26, 0.24, 0.7 * v);
        noiseBurst(0.42, 120, 900, 0.22 * v, 0.04, false, 0.01);
        // Pump-action rack (chck-clck)
        noiseBurst(0.055, 1100, 3400, 0.16 * v, 0.28, false, 0.002);
        noiseBurst(0.055, 1400, 4200, 0.18 * v, 0.4, false, 0.002);
      } else if (weaponId === 'sniper') {
        // Thunderous supersonic crack + cannon boom + rolling canyon reverb tail
        noiseBurst(0.05, 1800, 11000, 0.9 * v, 0, true, 0.0005);
        noiseBurst(0.38, 120, 3200, 0.66 * v, 0.001, true, 0.002);
        punchSub(135, 24, 0.36, 0.78 * v);
        noiseBurst(0.95, 180, 1150, 0.28 * v, 0.06, false, 0.02);
      }
    },

    // Realistic combustion car engine (gritty cylinder chug + exhaust rumble + road noise)
    updateEngine(active, speedRatio = 0, boosting = false) {
      if (!active) {
        if (engine) {
          engine.gain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.08);
          engine.roadGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.08);
        }
        return;
      }
      const c = ensure();
      if (!c) return;
      if (!engine) {
        // Cylinder firing oscillators (sawtooth + sub square)
        const osc1 = c.createOscillator();
        osc1.type = 'sawtooth';
        const osc2 = c.createOscillator();
        osc2.type = 'square';

        // Low-frequency combustion chug LFO (makes it rumble like real pistons!)
        const lfo = c.createOscillator();
        lfo.type = 'sine';
        const lfoDepth = c.createGain();
        lfoDepth.gain.value = 0.28;

        const chugGain = c.createGain();
        chugGain.gain.value = 0.72;
        lfo.connect(lfoDepth).connect(chugGain.gain);

        const filter = c.createBiquadFilter();
        filter.type = 'lowpass';
        filter.Q.value = 3.2;

        const dist = c.createWaveShaper();
        dist.curve = makeDistortionCurve(32);

        const g = c.createGain();
        g.gain.value = 0.0001;

        osc1.connect(chugGain);
        osc2.connect(chugGain);
        chugGain.connect(dist).connect(filter).connect(g).connect(master);

        // Tire/road rolling noise loop
        const roadSrc = c.createBufferSource();
        roadSrc.buffer = noiseBuf;
        roadSrc.loop = true;
        const roadFilter = c.createBiquadFilter();
        roadFilter.type = 'bandpass';
        roadFilter.frequency.value = 260;
        roadFilter.Q.value = 0.9;
        const roadGain = c.createGain();
        roadGain.gain.value = 0.0001;
        roadSrc.connect(roadFilter).connect(roadGain).connect(master);

        osc1.start();
        osc2.start();
        lfo.start();
        roadSrc.start();

        engine = { osc1, osc2, lfo, filter, gain: g, roadGain, roadFilter };
      }

      const now = c.currentTime;
      const r = F.clamp(Math.abs(speedRatio), 0, 1.45);
      // Realistic RPM curve (idle ~28Hz chug -> high rev ~96Hz roar)
      const rpm = 28 + r * 54 + (boosting ? 22 : 0);
      engine.osc1.frequency.setTargetAtTime(rpm, now, 0.05);
      engine.osc2.frequency.setTargetAtTime(rpm * 0.5, now, 0.05);
      engine.lfo.frequency.setTargetAtTime(9 + r * 18 + (boosting ? 6 : 0), now, 0.05);
      engine.filter.frequency.setTargetAtTime(160 + r * 520 + (boosting ? 240 : 0), now, 0.06);
      engine.gain.gain.setTargetAtTime(0.14 + r * 0.14 + (boosting ? 0.06 : 0), now, 0.05);
      engine.roadGain.gain.setTargetAtTime(r > 0.08 ? 0.04 + r * 0.12 : 0.0001, now, 0.06);
      engine.roadFilter.frequency.setTargetAtTime(180 + r * 360, now, 0.06);
    },

    crash(intensity = 0.6) {
      const v = F.clamp(intensity, 0.15, 1);
      punchSub(95, 28, 0.2, 0.45 * v);
      noiseBurst(0.28, 120, 1400, 0.45 * v, 0, true, 0.001);
    },

    hit(headshot = false, shield = false) {
      if (headshot) {
        playTone(1380, 1520, 0.12, 0.16, 'triangle');
        playTone(2070, 2240, 0.15, 0.12, 'sine', 0.02);
      } else if (shield) {
        playTone(720, 420, 0.08, 0.14, 'sine');
        noiseBurst(0.04, 1800, 5000, 0.12);
      } else {
        noiseBurst(0.035, 1600, 4800, 0.16);
      }
    },

    elim() {
      playTone(523, 523, 0.11, 0.14, 'triangle');
      playTone(659, 659, 0.13, 0.16, 'triangle', 0.07);
      playTone(1046, 1046, 0.24, 0.16, 'sine', 0.14);
    },

    build() {
      punchSub(145, 58, 0.1, 0.28);
      noiseBurst(0.09, 250, 1200, 0.24);
    },

    chestOpen() {
      const notes = [523, 659, 784, 1046];
      notes.forEach((n, i) => {
        playTone(n, n * 1.01, 0.34, 0.13, 'triangle', i * 0.065);
      });
    },

    heal(isShield) {
      if (isShield) {
        playTone(340, 680, 0.26, 0.12, 'sine');
        playTone(520, 920, 0.24, 0.1, 'triangle', 0.1);
      } else {
        playTone(440, 660, 0.22, 0.12, 'triangle');
        playTone(660, 880, 0.26, 0.1, 'sine', 0.12);
      }
    },

    reload() {
      noiseBurst(0.045, 1200, 3800, 0.16, 0);
      noiseBurst(0.055, 1400, 4200, 0.18, 0.18);
    },

    jump() {
      noiseBurst(0.08, 300, 1400, 0.1);
      punchSub(110, 180, 0.09, 0.09);
    },

    hurt() {
      punchSub(120, 42, 0.14, 0.32);
      noiseBurst(0.12, 160, 950, 0.25, 0, true);
    },

    victory() {
      const notes = [523, 659, 784, 1046, 1318];
      notes.forEach((n, i) => {
        playTone(n, n, 0.42, 0.15, 'triangle', i * 0.11);
      });
    },

    bonk() {
      // Funny comic cartoon "BONK!" knockout sound
      playTone(460, 145, 0.16, 0.34, 'triangle');
      playTone(230, 95, 0.2, 0.24, 'sine', 0.03);
      noiseBurst(0.06, 900, 3200, 0.16);
    },

    bounce() {
      // Turbo launch pad spring whoosh!
      playTone(190, 760, 0.26, 0.28, 'sine');
      noiseBurst(0.28, 300, 2400, 0.22);
    }
  };
})(window.FORTITE);
