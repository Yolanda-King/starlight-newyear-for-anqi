/**
 * 纯 Web Audio API 合成的轻奢星夜音效 & 真实四尺玉烟花声学引擎
 * 无需外部音频文件，兼容桌面与移动端浏览器
 */
(function (global) {
  const SoundFX = {
    enabled: true,
    ctx: null,
    noiseBuffer: null,

    ensureContext() {
      if (!this.enabled) return null;
      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return null;
      if (!this.ctx) {
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      if (!this.noiseBuffer && this.ctx) {
        const len = Math.floor(this.ctx.sampleRate * 1.8);
        const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const data = buf.getChannelData(0);
        // 粉红/棕化柔噪声，比白噪更自然厚重
        let last = 0;
        for (let i = 0; i < len; i++) {
          const white = Math.random() * 2 - 1;
          last = (last + 0.08 * white) / 1.08;
          data[i] = last * 2.8;
        }
        this.noiseBuffer = buf;
      }
      return this.ctx;
    },

    setEnabled(val) {
      this.enabled = Boolean(val);
    },

    tone(freq, duration, options = {}) {
      const ctx = this.ensureContext();
      if (!ctx) return;

      const {
        type = 'sine',
        gain = 0.08,
        delay = 0,
        endFreq = null
      } = options;

      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const amp = ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq) {
        osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
      }

      amp.gain.setValueAtTime(0.0001, now);
      amp.gain.exponentialRampToValueAtTime(gain, now + 0.018);
      amp.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(amp);
      amp.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + duration + 0.02);
    },

    // 开窗星尘风铃
    playBoxOpen() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((f, i) => {
        this.tone(f, 0.45, { type: 'sine', gain: 0.065, delay: i * 0.065 });
      });
    },

    // 未到时间轻敲
    playLocked() {
      this.tone(240, 0.11, { type: 'triangle', gain: 0.07, endFreq: 180 });
      this.tone(200, 0.12, { type: 'triangle', gain: 0.06, delay: 0.11, endFreq: 150 });
    },

    // 惊喜触发 / 翻卡 / 揭晓
    playSparkle() {
      this.tone(659.25, 0.24, { type: 'sine', gain: 0.058 });
      this.tone(880.0, 0.3, { type: 'sine', gain: 0.06, delay: 0.065 });
      this.tone(1318.5, 0.42, { type: 'triangle', gain: 0.048, delay: 0.13 });
    },

    // 小游戏接住物品 / 蛋糕摆配料
    playCatch(type) {
      if (type === 'bonus') {
        this.tone(783.99, 0.18, { type: 'sine', gain: 0.065 });
        this.tone(1174.66, 0.25, { type: 'triangle', gain: 0.055, delay: 0.055 });
      } else if (type === 'star') {
        this.tone(698.46, 0.17, { type: 'sine', gain: 0.052, endFreq: 987.77 });
      } else {
        this.tone(190, 0.2, { type: 'sawtooth', gain: 0.032, endFreq: 110 });
      }
    },

    // 仙女棒点燃瞬间“滋啦”细碎火星声
    playSparklerFizz() {
      const ctx = this.ensureContext();
      if (!ctx || !this.noiseBuffer) return;
      const now = ctx.currentTime;

      for (let i = 0; i < 8; i++) {
        const t = now + i * 0.045 + Math.random() * 0.025;
        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuffer;

        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(3600 + Math.random() * 2400, t);
        bp.Q.setValueAtTime(2.6, t);

        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.055, t + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.075);

        src.connect(bp);
        bp.connect(g);
        g.connect(ctx.destination);
        src.start(t, Math.random() * 0.8, 0.09);
      }
    },

    // 礼花弹“嗖——”呼啸升空声
    playRocketLaunch() {
      const ctx = this.ensureContext();
      if (!ctx || !this.noiseBuffer) return;
      const now = ctx.currentTime;

      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(520, now);
      bp.frequency.exponentialRampToValueAtTime(1750, now + 0.42);
      bp.Q.setValueAtTime(3.2, now);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.06, now + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.48);

      src.connect(bp);
      bp.connect(gain);
      gain.connect(ctx.destination);
      src.start(now, Math.random() * 0.4, 0.5);
    },

    // 日本「四尺玉」级多层次真实礼花炸裂声：
    // 1. 低频浑厚次声炮击 (Sub-bass thump)
    // 2. 夜空空气冲击波回响 (Low-pass boom rumble)
    // 3. 延迟千点锦冠脆裂噼啪余韵 (Delayed Kamuro crackle)
    playFirework(isYonshakudama = false) {
      const ctx = this.ensureContext();
      if (!ctx || !this.noiseBuffer) return;
      const now = ctx.currentTime;

      const boomDur = isYonshakudama ? 1.45 : 0.92;
      const thumpGain = isYonshakudama ? 0.34 : 0.21;
      const rumbleGain = isYonshakudama ? 0.32 : 0.2;

      // 层 1：浑厚低频礼炮重击（咚——）
      const sub = ctx.createOscillator();
      const subGain = ctx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(isYonshakudama ? 112 : 128, now);
      sub.frequency.exponentialRampToValueAtTime(isYonshakudama ? 28 : 38, now + (isYonshakudama ? 0.55 : 0.34));

      subGain.gain.setValueAtTime(0.0001, now);
      subGain.gain.linearRampToValueAtTime(thumpGain, now + 0.015);
      subGain.gain.exponentialRampToValueAtTime(0.0001, now + (isYonshakudama ? 0.72 : 0.42));

      sub.connect(subGain);
      subGain.connect(ctx.destination);
      sub.start(now);
      sub.stop(now + 0.76);

      // 层 2：夜空远距低通轰鸣回响
      const rumble = ctx.createBufferSource();
      rumble.buffer = this.noiseBuffer;

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(isYonshakudama ? 760 : 640, now);
      lp.frequency.exponentialRampToValueAtTime(115, now + boomDur);

      const rGain = ctx.createGain();
      rGain.gain.setValueAtTime(0.0001, now);
      rGain.gain.linearRampToValueAtTime(rumbleGain, now + 0.025);
      rGain.gain.exponentialRampToValueAtTime(0.0001, now + boomDur);

      rumble.connect(lp);
      lp.connect(rGain);
      rGain.connect(ctx.destination);
      rumble.start(now, Math.random() * 0.2, boomDur + 0.05);

      // 层 3：延迟千点星火噼啪散落声（锦冠余韵）
      const crackleCount = isYonshakudama ? 16 : 8;
      for (let i = 0; i < crackleCount; i++) {
        const delay = 0.24 + Math.random() * (isYonshakudama ? 1.05 : 0.55);
        const t = now + delay;
        const cSrc = ctx.createBufferSource();
        cSrc.buffer = this.noiseBuffer;

        const cFilter = ctx.createBiquadFilter();
        cFilter.type = 'bandpass';
        cFilter.frequency.setValueAtTime(2200 + Math.random() * 2600, t);
        cFilter.Q.setValueAtTime(2.2, t);

        const cGain = ctx.createGain();
        cGain.gain.setValueAtTime(0.0001, t);
        cGain.gain.linearRampToValueAtTime(isYonshakudama ? 0.065 : 0.04, t + 0.006);
        cGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.055 + Math.random() * 0.04);

        cSrc.connect(cFilter);
        cFilter.connect(cGain);
        cGain.connect(ctx.destination);
        cSrc.start(t, Math.random() * 0.9, 0.11);
      }
    }
  };

  global.SoundFX = SoundFX;
})(window);
