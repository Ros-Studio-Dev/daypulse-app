(() => {
  'use strict';

  /**
   * 100% offline procedural Web Audio ambient soundscape synthesizer.
   * Modes: 'off' | 'rain' | 'ocean' | 'fire' | 'cafe'
   */
  class AmbientSoundEngine {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.activeNodes = [];
      this.currentMode = 'off';
      this.volume = 0.55;
      this.crackleTimer = null;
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

    stopNodes() {
      if (this.crackleTimer) {
        clearInterval(this.crackleTimer);
        this.crackleTimer = null;
      }
      const nodes = this.activeNodes;
      this.activeNodes = [];
      nodes.forEach((n) => {
        try { if (n.stop) n.stop(); } catch {}
        try { n.disconnect(); } catch {}
      });
    }

    setVolume(vol) {
      this.volume = Math.max(0, Math.min(1, Number(vol) || 0));
      if (this.ctx && this.masterGain && this.currentMode !== 'off') {
        const now = this.ctx.currentTime;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setTargetAtTime(Math.max(0.0001, this.volume * 0.45), now, 0.08);
      }
    }

    play(mode) {
      if (!mode || mode === 'off') {
        this.stop();
        return;
      }
      if (!this.ensureContext()) return;

      this.stopNodes();
      this.currentMode = mode;

      const ctx = this.ctx;
      const now = ctx.currentTime;
      const groupGain = ctx.createGain();
      groupGain.gain.value = 1;
      groupGain.connect(this.masterGain);
      this.activeNodes.push(groupGain);

      if (mode === 'rain') {
        // Steady rain body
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
        this.activeNodes.push(src, hp, lp);

        // Soft distant rain rumble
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
        this.activeNodes.push(lowSrc, lowF, lowG);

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

        // Slow 7.5s wave swell LFO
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
        this.activeNodes.push(src, filter, waveGain, lfo, lfoGainAmp, lfoFilterAmp);

      } else if (mode === 'fire') {
        // Warm low hearth rumble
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
        this.activeNodes.push(src, lp, g);

        // Organic wood crackle impulses
        this.crackleTimer = setInterval(() => {
          if (this.currentMode !== 'fire' || !this.ctx) return;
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
        // Warm muffled cafe room hum + gentle drift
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
        this.activeNodes.push(src, bp, driftGain, lfo, lfoAmp);
      }

      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
      this.masterGain.gain.exponentialRampToValueAtTime(Math.max(0.001, this.volume * 0.45), now + 0.35);
    }

    stop() {
      this.currentMode = 'off';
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
