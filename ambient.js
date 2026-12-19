(() => {
  'use strict';

  /**
   * 100% offline procedural Web Audio ambient soundscape synthesizer.
   * Free: single-track modes 'off' | 'rain' | 'ocean' | 'fire' | 'cafe'.
   * Pro:  multi-track mixer (setMix) + gradual sleep fade-out timer (setSleepTimer).
   */
  const TRACKS = ['rain', 'ocean', 'fire', 'cafe'];

  class AmbientSoundEngine {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.tracks = {};       // mode -> { gain, nodes, crackleTimer }
      this.currentMode = 'off';
      this.mixWeights = { rain: 0, ocean: 0, fire: 0, cafe: 0 };
      this.mixing = false;
      this.volume = 0.55;
      this.sleepEndAt = 0;
      this.sleepInterval = null;
      this.sleepCallback = null;
    }

    ensureContext() {
      if (!this.ctx) {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx) return false;
        this.ctx = new Ctx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = 0.0001;
        this.masterGain.connect(this.ctx.destination);
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return true;
    }

    createNoiseBuffer(type = 'pink', seconds = 4) {
      const sampleRate = this.ctx.sampleRate;
      const length = sampleRate * seconds;
      const buffer = this.ctx.createBuffer(2, length, sampleRate);

      for (let ch = 0; ch < 2; ch++) {
        const out = buffer.getChannelData(ch);
        if (type === 'brown') {
          let last = 0;
          for (let i = 0; i < length; i++) {
            const white = Math.random() * 2 - 1;
            last = (last + 0.025 * white) / 1.025;
            out[i] = Math.max(-1, Math.min(1, last * 3.4));
          }
        } else {
          // Paul Kellet pink noise
          let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
          for (let i = 0; i < length; i++) {
            const white = Math.random() * 2 - 1;
            b0 = 0.99886 * b0 + white * 0.0555179;
            b1 = 0.99332 * b1 + white * 0.0750759;
            b2 = 0.96900 * b2 + white * 0.1538520;
            b3 = 0.86650 * b3 + white * 0.3104856;
            b4 = 0.55000 * b4 + white * 0.5329522;
            b5 = -0.7616 * b5 - white * 0.0168980;
            out[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.085;
            b6 = white * 0.115926;
          }
        }
      }
      return buffer;
    }

    stopTrack(mode) {
      const t = this.tracks[mode];
      if (!t) return;
      delete this.tracks[mode];
      if (t.crackleTimer) clearInterval(t.crackleTimer);
      t.nodes.forEach((n) => {
        try { if (n.stop) n.stop(); } catch {}
        try { n.disconnect(); } catch {}
      });
    }

    stopNodes() {
      Object.keys(this.tracks).forEach((m) => this.stopTrack(m));
    }

    ensureTrack(mode, initialWeight = 1) {
      if (this.tracks[mode]) {
        const now = this.ctx.currentTime;
        this.tracks[mode].gain.gain.cancelScheduledValues(now);
        this.tracks[mode].gain.gain.setTargetAtTime(Math.max(0.0001, initialWeight), now, 0.08);
        return this.tracks[mode];
      }

      const ctx = this.ctx;
      const groupGain = ctx.createGain();
      groupGain.gain.value = Math.max(0.0001, initialWeight);
      groupGain.connect(this.masterGain);
      const nodes = [groupGain];
      let crackleTimer = null;

      if (mode === 'rain') {
        const src = ctx.createBufferSource();
        src.buffer = this.createNoiseBuffer('pink', 5);
        src.loop = true;

        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 1900;

        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = 260;

        src.connect(hp);
        hp.connect(lp);
        lp.connect(groupGain);
        src.start();
        nodes.push(src, hp, lp);

        const lowSrc = ctx.createBufferSource();
        lowSrc.buffer = this.createNoiseBuffer('brown', 4);
        lowSrc.loop = true;
        const lowF = ctx.createBiquadFilter();
        lowF.type = 'lowpass';
        lowF.frequency.value = 320;
        const lowG = ctx.createGain();
        lowG.gain.value = 0.25;
        lowSrc.connect(lowF);
        lowF.connect(lowG);
        lowG.connect(groupGain);
        lowSrc.start();
        nodes.push(lowSrc, lowF, lowG);

      } else if (mode === 'ocean') {
        const src = ctx.createBufferSource();
        src.buffer = this.createNoiseBuffer('brown', 6);
        src.loop = true;

        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 460;
        filter.Q.value = 0.6;

        const waveGain = ctx.createGain();
        waveGain.gain.value = 0.55;

        const lfo = ctx.createOscillator();
        lfo.type = 'sine';
        lfo.frequency.value = 0.13;

        const lfoGainAmp = ctx.createGain();
        lfoGainAmp.gain.value = 0.34;
        lfo.connect(lfoGainAmp);
        lfoGainAmp.connect(waveGain.gain);

        const lfoFilterAmp = ctx.createGain();
        lfoFilterAmp.gain.value = 260;
        lfo.connect(lfoFilterAmp);
        lfoFilterAmp.connect(filter.frequency);

        src.connect(filter);
        filter.connect(waveGain);
        waveGain.connect(groupGain);
        src.start();
        lfo.start();
        nodes.push(src, filter, waveGain, lfo, lfoGainAmp, lfoFilterAmp);

      } else if (mode === 'fire') {
        const src = ctx.createBufferSource();
        src.buffer = this.createNoiseBuffer('brown', 5);
        src.loop = true;

        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 220;

        const g = ctx.createGain();
        g.gain.value = 0.9;
        src.connect(lp);
        lp.connect(g);
        g.connect(groupGain);
        src.start();
        nodes.push(src, lp, g);

        crackleTimer = setInterval(() => {
          if (!this.tracks.fire || !this.ctx) return;
          if (Math.random() > 0.45) return;
          try {
            const dur = 0.015 + Math.random() * 0.025;
            const buf = this.ctx.createBuffer(1, Math.floor(this.ctx.sampleRate * dur), this.ctx.sampleRate);
            const ch = buf.getChannelData(0);
            for (let i = 0; i < ch.length; i++) {
              ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ch.length * 0.25));
            }
            const cSrc = this.ctx.createBufferSource();
            cSrc.buffer = buf;
            const bp = this.ctx.createBiquadFilter();
            bp.type = 'bandpass';
            bp.frequency.value = 1600 + Math.random() * 2400;
            bp.Q.value = 2.0;
            const cg = this.ctx.createGain();
            cg.gain.value = 0.12 + Math.random() * 0.22;
            cSrc.connect(bp);
            bp.connect(cg);
            cg.connect(groupGain);
            cSrc.start();
          } catch {}
        }, 160);

      } else if (mode === 'cafe') {
        const src = ctx.createBufferSource();
        src.buffer = this.createNoiseBuffer('pink', 6);
        src.loop = true;

        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 520;
        bp.Q.value = 0.55;

        const driftGain = ctx.createGain();
        driftGain.gain.value = 0.72;

        const lfo = ctx.createOscillator();
        lfo.type = 'sine';
        lfo.frequency.value = 0.22;
        const lfoAmp = ctx.createGain();
        lfoAmp.gain.value = 0.14;
        lfo.connect(lfoAmp);
        lfoAmp.connect(driftGain.gain);

        src.connect(bp);
        bp.connect(driftGain);
        driftGain.connect(groupGain);
        src.start();
        lfo.start();
        nodes.push(src, bp, driftGain, lfo, lfoAmp);
      }

      this.tracks[mode] = { gain: groupGain, nodes, crackleTimer };
      return this.tracks[mode];
    }

    isActive() {
      return this.currentMode !== 'off' || Object.keys(this.tracks).length > 0;
    }

    getEffectiveMasterGain() {
      let fadeFactor = 1;
      if (this.sleepEndAt > 0) {
        const remainSec = Math.max(0, (this.sleepEndAt - Date.now()) / 1000);
        if (remainSec <= 30) fadeFactor = remainSec / 30;
      }
      return Math.max(0.0001, this.volume * 0.45 * fadeFactor);
    }

    setVolume(vol) {
      this.volume = Math.max(0, Math.min(1, Number(vol) || 0));
      if (this.ctx && this.masterGain && this.isActive()) {
        const now = this.ctx.currentTime;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setTargetAtTime(this.getEffectiveMasterGain(), now, 0.08);
      }
    }

    play(mode) {
      if (!mode || mode === 'off') {
        this.stop();
        return;
      }
      if (!this.ensureContext()) return;
      this.mixing = false;
      this.stopNodes();
      this.currentMode = mode;
      this.ensureTrack(mode, 1);

      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
      this.masterGain.gain.exponentialRampToValueAtTime(Math.max(0.001, this.getEffectiveMasterGain()), now + 0.35);
    }

    /** Pro: Play multiple tracks simultaneously with independent weights (0..1). */
    setMix(weights) {
      const next = {};
      let activeCount = 0;
      for (const m of TRACKS) {
        const v = Math.max(0, Math.min(1, Number((weights && weights[m]) || 0)));
        next[m] = v;
        if (v > 0.01) activeCount++;
      }
      this.mixWeights = next;

      if (activeCount === 0) {
        this.stop();
        return;
      }
      if (!this.ensureContext()) return;

      this.mixing = true;
      this.currentMode = 'mix';
      for (const m of TRACKS) {
        if (next[m] > 0.01) this.ensureTrack(m, next[m]);
        else this.stopTrack(m);
      }

      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(this.getEffectiveMasterGain(), now, 0.12);
    }

    getMix() {
      return { ...this.mixWeights };
    }

    /** Pro: Gradually fade out and stop ambient sound after N minutes (0 = cancel). */
    setSleepTimer(minutes, onChange) {
      this.cancelSleepTimer();
      const mins = Number(minutes) || 0;
      if (mins <= 0) return;
      this.sleepEndAt = Date.now() + mins * 60000;
      this.sleepCallback = typeof onChange === 'function' ? onChange : null;

      this.sleepInterval = setInterval(() => {
        const remainSec = Math.max(0, Math.ceil((this.sleepEndAt - Date.now()) / 1000));
        if (remainSec <= 30 && this.ctx && this.masterGain && this.isActive()) {
          this.masterGain.gain.setTargetAtTime(this.getEffectiveMasterGain(), this.ctx.currentTime, 0.2);
        }
        if (remainSec <= 0) {
          const cb = this.sleepCallback;
          this.cancelSleepTimer();
          this.stop();
          if (cb) cb(0, true);
        } else if (this.sleepCallback) {
          this.sleepCallback(remainSec, false);
        }
      }, 1000);
    }

    cancelSleepTimer() {
      this.sleepEndAt = 0;
      if (this.sleepInterval) {
        clearInterval(this.sleepInterval);
        this.sleepInterval = null;
      }
      this.sleepCallback = null;
      if (this.ctx && this.masterGain && this.isActive()) {
        this.masterGain.gain.setTargetAtTime(this.getEffectiveMasterGain(), this.ctx.currentTime, 0.1);
      }
    }

    getSleepRemainingSec() {
      if (!this.sleepEndAt) return 0;
      return Math.max(0, Math.ceil((this.sleepEndAt - Date.now()) / 1000));
    }

    stop() {
      this.currentMode = 'off';
      this.mixing = false;
      this.cancelSleepTimer();
      if (this.ctx && this.masterGain) {
        const now = this.ctx.currentTime;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setTargetAtTime(0.0001, now, 0.08);
      }
      setTimeout(() => {
        if (this.currentMode === 'off') this.stopNodes();
      }, 260);
    }
  }

  window.DayPulseAmbient = new AmbientSoundEngine();
})();
