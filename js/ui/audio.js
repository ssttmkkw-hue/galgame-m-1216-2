// 声音导演：BGM / 环境音 / 音效全部用 WebAudio 现场合成，仓库里没有任何音频文件，
// 也就没有版权素材。想换成正式音频，在 js/ui/assets.config.js 里给对应 ID 填文件地址即可。
// 必须在用户点击之后调用 unlock()（浏览器的自动播放策略）。
import { ASSETS } from './assets.config.js';

const midi = (n) => 440 * 2 ** ((n - 69) / 12);

// 她在河边哼的那首歌：前半段（她记得的）与后半段（主角接上的）。
// [音高, 起拍, 时值]，以拍为单位，4 小节 × 4 拍。A 小调布鲁斯。
export const MOTIF_A = [[76, 0, 1.5], [74, 1.5, 0.5], [72, 2, 1], [69, 3, 1], [72, 4, 1.5], [69, 5.5, 0.5], [67, 6, 2], [69, 8, 1], [72, 9, 1], [75, 10, 0.5], [74, 10.5, 1.5], [72, 12, 1], [69, 13, 3]];
export const MOTIF_B = [[67, 0, 1], [69, 1, 1], [72, 2, 1.5], [74, 3.5, 0.5], [75, 4, 0.5], [74, 4.5, 1], [72, 5.5, 0.5], [69, 6, 2], [67, 8, 1], [64, 9, 1], [67, 10, 1.5], [69, 11.5, 0.5], [69, 12, 4]];

export class AudioDirector {
  constructor() {
    this.ctx = null;
    this.vol = { bgm: 0.7, sfx: 0.8, mute: false };
    this.bgmId = 'none';
    this.ambId = 'none';
    this.track = null;
    this.amb = null;
    this.files = {};
  }

  // ---------- 基础设施 ----------
  unlock() {
    if (!this.ctx) {
      const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
      if (!AC) return false;
      try {
        this.ctx = new AC();
      } catch {
        return false;
      }
      const c = this.ctx;
      this.master = c.createGain();
      this.bgmBus = c.createGain();
      this.ambBus = c.createGain();
      this.sfxBus = c.createGain();
      const comp = c.createDynamicsCompressor();
      comp.threshold.value = -16;
      comp.ratio.value = 3;
      this.master.connect(comp).connect(c.destination);
      this.bgmBus.connect(this.master);
      this.ambBus.connect(this.master);
      this.sfxBus.connect(this.master);
      // 简易混响：指数衰减的噪声脉冲
      const len = Math.floor(c.sampleRate * 2.4);
      const ir = c.createBuffer(2, len, c.sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const d = ir.getChannelData(ch);
        for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 2.6;
      }
      this.reverb = c.createConvolver();
      this.reverb.buffer = ir;
      this.wet = c.createGain();
      this.wet.gain.value = 0.32;
      this.reverb.connect(this.wet).connect(this.bgmBus);
      // 噪声素材
      const nl = c.sampleRate * 2;
      this.noise = c.createBuffer(1, nl, c.sampleRate);
      const nd = this.noise.getChannelData(0);
      let last = 0;
      for (let i = 0; i < nl; i++) {
        const w = Math.random() * 2 - 1;
        last = (last + 0.04 * w) / 1.04;
        nd[i] = w * 0.5 + last * 6;
      }
      this.applyVolume();
      const want = [this.bgmId, this.ambId];
      this.bgmId = 'none';
      this.ambId = 'none';
      this.bgm(want[0]);
      this.ambience(want[1]);
    }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    return true;
  }

  setVolume(vol) {
    Object.assign(this.vol, vol);
    this.applyVolume();
  }

  applyVolume() {
    for (const el of Object.values(this.files)) el.volume = this.vol.mute ? 0 : el.dataset.kind === 'sfx' ? this.vol.sfx : this.vol.bgm;
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.master.gain.setTargetAtTime(this.vol.mute ? 0 : 1, t, 0.05);
    this.bgmBus.gain.setTargetAtTime(this.vol.bgm * 2.0, t, 0.05);
    this.ambBus.gain.setTargetAtTime(this.vol.bgm * 0.4, t, 0.05);
    this.sfxBus.gain.setTargetAtTime(this.vol.sfx, t, 0.05);
  }

  suspend(on) {
    if (!this.ctx) return;
    if (on) this.ctx.suspend().catch(() => {}); else this.ctx.resume().catch(() => {});
  }

  /** 若资源表里配置了音频文件，则用文件播放并返回 true */
  file(kind, id, loop) {
    const url = ASSETS[kind]?.[id];
    if (!url || typeof Audio === 'undefined') return false;
    const key = `${kind}:${id}`;
    if (!this.files[key]) {
      const el = new Audio(url);
      el.loop = loop;
      el.dataset.kind = kind;
      this.files[key] = el;
    }
    const el = this.files[key];
    el.volume = this.vol.mute ? 0 : kind === 'sfx' ? this.vol.sfx : this.vol.bgm;
    if (!loop) el.currentTime = 0;
    el.play().catch(() => {});
    return true;
  }

  stopFiles(kind) {
    for (const [key, el] of Object.entries(this.files)) if (key.startsWith(`${kind}:`)) el.pause();
  }

  // ---------- 发声单元 ----------
  env(g, t, a, peak, d, s = 0.0001) {
    g.gain.cancelScheduledValues(t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0002), t + a);
    g.gain.exponentialRampToValueAtTime(Math.max(s, 0.0001), t + a + d);
  }

  /** 电钢琴式的音：正弦 + 轻微泛音 */
  ep(out, f, t, dur, vel = 0.2, send = 0.5) {
    const c = this.ctx;
    const g = c.createGain();
    g.gain.value = 0.0001; // 包络开始前保持静音，避免起音处的单采样爆音
    const o1 = c.createOscillator();
    const o2 = c.createOscillator();
    const g2 = c.createGain();
    o1.type = 'sine';
    o1.frequency.value = f;
    o2.type = 'triangle';
    o2.frequency.value = f * 2.003;
    g2.gain.value = 0.18;
    o1.connect(g);
    o2.connect(g2).connect(g);
    this.env(g, t, 0.012, vel, dur);
    g.connect(out);
    if (send) { const s = c.createGain(); s.gain.value = send; g.connect(s).connect(this.reverb); }
    o1.start(t); o2.start(t);
    o1.stop(t + dur + 0.1); o2.stop(t + dur + 0.1);
  }

  /** 柔和的长音铺底 */
  pad(out, f, t, dur, vel = 0.05) {
    const c = this.ctx;
    const g = c.createGain();
    g.gain.value = 0.0001; // 包络开始前保持静音，避免起音处的单采样爆音
    const lp = c.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 700;
    for (const det of [-6, 5]) {
      const o = c.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = f;
      o.detune.value = det;
      o.connect(lp);
      o.start(t);
      o.stop(t + dur + 0.2);
    }
    lp.connect(g);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vel, t + dur * 0.35);
    g.gain.linearRampToValueAtTime(0.0001, t + dur);
    g.connect(out);
    const s = c.createGain(); s.gain.value = 0.6; g.connect(s).connect(this.reverb);
  }

  bass(out, f, t, dur, vel = 0.22) {
    const c = this.ctx;
    const g = c.createGain();
    g.gain.value = 0.0001; // 包络开始前保持静音，避免起音处的单采样爆音
    const o = c.createOscillator();
    o.type = 'sine';
    o.frequency.value = f;
    o.connect(g);
    this.env(g, t, 0.02, vel, dur);
    g.connect(out);
    o.start(t);
    o.stop(t + dur + 0.1);
  }

  burst(out, t, dur, { type = 'bandpass', freq = 2000, q = 1, vel = 0.2, attack = 0.005, sweep = 0 } = {}) {
    const c = this.ctx;
    const src = c.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    const f = c.createBiquadFilter();
    f.type = type;
    f.frequency.setValueAtTime(freq, t);
    if (sweep) f.frequency.exponentialRampToValueAtTime(Math.max(40, freq + sweep), t + dur);
    f.Q.value = q;
    const g = c.createGain();
    g.gain.value = 0.0001; // 包络开始前保持静音，避免起音处的单采样爆音
    this.env(g, t, attack, vel, dur);
    src.connect(f).connect(g).connect(out);
    src.start(t, Math.random());
    src.stop(t + dur + attack + 0.1);
  }

  /** 哼唱音色：带一点颤音的正弦 */
  hum(out, f, t, dur, vel = 0.16) {
    const c = this.ctx;
    const o = c.createOscillator();
    const o2 = c.createOscillator();
    const lfo = c.createOscillator();
    const lg = c.createGain();
    const g = c.createGain();
    g.gain.value = 0.0001; // 包络开始前保持静音，避免起音处的单采样爆音
    const g2 = c.createGain();
    o.type = 'sine'; o.frequency.value = f;
    o2.type = 'triangle'; o2.frequency.value = f; g2.gain.value = 0.25;
    lfo.frequency.value = 5; lg.gain.value = f * 0.006;
    lfo.connect(lg); lg.connect(o.frequency); lg.connect(o2.frequency);
    o.connect(g); o2.connect(g2).connect(g);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vel, t + 0.08);
    g.gain.setValueAtTime(vel, t + Math.max(0.1, dur - 0.12));
    g.gain.linearRampToValueAtTime(0.0001, t + dur);
    g.connect(out);
    const s = c.createGain(); s.gain.value = 0.5; g.connect(s).connect(this.reverb);
    for (const x of [o, o2, lfo]) { x.start(t); x.stop(t + dur + 0.1); }
  }

  motif(out, notes, t0, beat, octave = 0, vel = 0.15, voice = 'hum') {
    for (const [n, at, len] of notes) {
      const f = midi(n + octave * 12);
      if (voice === 'hum') this.hum(out, f, t0 + at * beat, len * beat * 0.96, vel);
      else this.ep(out, f, t0 + at * beat, len * beat * 1.4, vel, 0.6);
    }
  }

  // ---------- BGM ----------
  bgm(id) {
    if (id === this.bgmId) return;
    this.bgmId = id;
    this.stopFiles('bgm');
    if (this.track) { this.track.stop(); this.track = null; }
    if (id === 'none') return;
    if (this.file('bgm', id, true)) return;
    if (!this.ctx) return;
    this.track = this.makeTrack(id);
  }

  makeTrack(id) {
    const c = this.ctx;
    const out = c.createGain();
    out.gain.value = 0.0001;
    out.gain.setValueAtTime(0.0001, c.currentTime);
    out.gain.linearRampToValueAtTime(1, c.currentTime + 1.8);
    out.connect(this.bgmBus);
    const defs = {
      // 城市蓝调：慢速 A 小调十二小节，偶尔浮现「那首歌」的片段
      blues: {
        beat: 0.92, bars: 12,
        bar: (n, t, b) => {
          const prog = [57, 57, 50, 57, 50, 50, 57, 57, 52, 50, 57, 52];
          const root = prog[n % 12];
          const minor = root !== 52;
          const chord = minor ? [0, 3, 7, 10] : [0, 4, 10, 15];
          this.bass(out, midi(root - 12), t, b * 1.8, 0.2);
          this.bass(out, midi(root - 5), t + b * 2.66, b * 1.1, 0.13);
          for (const off of [1.66, 3.33]) chord.forEach((iv, i) => this.ep(out, midi(root + iv), t + b * off + i * 0.012, b * 1.6, 0.045, 0.5));
          this.burst(out, t + b * 1, 0.18, { type: 'highpass', freq: 6000, vel: 0.012 });
          this.burst(out, t + b * 3, 0.18, { type: 'highpass', freq: 6000, vel: 0.012 });
          if (n % 12 === 0) this.motif(out, MOTIF_A.slice(0, 7), t, b, 0, 0.085, 'ep');
          if (n % 12 === 4) this.motif(out, MOTIF_A.slice(7).map(([p, at, l]) => [p, at - 8, l]), t, b, 0, 0.075, 'ep');
          if (n % 12 === 8) this.motif(out, MOTIF_B.slice(0, 8), t, b, 0, 0.07, 'ep');
        },
      },
      // 公寓：暖一点的慢速分解和弦
      home: {
        beat: 0.8, bars: 8,
        bar: (n, t, b) => {
          const prog = [[60, 64, 67, 71], [57, 60, 64, 67], [53, 57, 60, 64], [55, 59, 62, 64]];
          const ch = prog[n % 4];
          this.bass(out, midi(ch[0] - 12), t, b * 3.4, 0.14);
          const order = n % 2 ? [0, 2, 1, 3, 2, 1] : [0, 1, 2, 3, 2, 1];
          order.forEach((k, i) => this.ep(out, midi(ch[k] + (i > 2 ? 12 : 0)), t + i * b * 0.66, b * 1.8, 0.06, 0.55));
          if (n % 8 === 6) this.motif(out, MOTIF_A.slice(0, 4), t, b, 1, 0.04, 'ep');
        },
      },
      // 梦 / 契约之间：缓慢漂浮的长音
      dream: {
        beat: 1.5, bars: 4,
        bar: (n, t, b) => {
          const prog = [[45, 52, 59, 60], [41, 48, 57, 64], [43, 50, 59, 62], [45, 52, 57, 64]];
          const ch = prog[n % 4];
          ch.forEach((p) => this.pad(out, midi(p), t, b * 4.4, 0.03));
          const bells = [76, 79, 81, 84, 88, 72];
          for (let i = 0; i < 3; i++) this.ep(out, midi(bells[(n * 3 + i * 2) % bells.length]), t + b * (0.5 + i * 1.3 + Math.random() * 0.2), b * 2.5, 0.035, 0.9);
        },
      },
      // 不安：低音 + 心跳
      tension: {
        beat: 1.1, bars: 4,
        bar: (n, t, b) => {
          this.pad(out, midi(33), t, b * 4.2, 0.07);
          this.pad(out, midi(40 + (n % 2)), t, b * 4.2, 0.03);
          for (let i = 0; i < 4; i++) {
            this.bass(out, 52, t + i * b, 0.16, 0.2);
            this.bass(out, 46, t + i * b + 0.2, 0.2, 0.13);
          }
          if (n % 2) this.ep(out, midi(87), t + b * 2.5, b * 3, 0.03, 1);
          else this.ep(out, midi(82), t + b * 1.5, b * 3, 0.025, 1);
        },
      },
    };
    const def = defs[id];
    if (!def) return { stop() {} };
    let bar = 0;
    let next = c.currentTime + 0.12;
    const len = def.beat * 4;
    const tick = () => {
      while (next < c.currentTime + 0.6) {
        def.bar(bar, next, def.beat);
        bar++;
        next += len;
      }
    };
    tick();
    const timer = setInterval(tick, 200);
    return {
      stop: () => {
        clearInterval(timer);
        const t = c.currentTime;
        out.gain.cancelScheduledValues(t);
        out.gain.setValueAtTime(out.gain.value, t);
        out.gain.linearRampToValueAtTime(0.0001, t + 1.2);
        setTimeout(() => out.disconnect(), 6000);
      },
    };
  }

  // ---------- 环境音 ----------
  ambience(id) {
    if (id === this.ambId) return;
    this.ambId = id;
    this.stopFiles('amb');
    if (this.amb) { this.amb.stop(); this.amb = null; }
    if (id === 'none') return;
    if (this.file('amb', id, true)) return;
    if (!this.ctx) return;
    const c = this.ctx;
    const out = c.createGain();
    out.gain.value = 0.0001;
    out.gain.setValueAtTime(0.0001, c.currentTime);
    out.gain.linearRampToValueAtTime(1, c.currentTime + 1.2);
    out.connect(this.ambBus);
    const nodes = [];
    const bed = (type, freq, q, vol) => {
      const src = c.createBufferSource();
      src.buffer = this.noise;
      src.loop = true;
      const f = c.createBiquadFilter();
      f.type = type; f.frequency.value = freq; f.Q.value = q;
      const g = c.createGain();
      g.gain.value = vol;
      src.connect(f).connect(g).connect(out);
      src.start(0, Math.random() * 1.5);
      nodes.push(src);
      return { f, g };
    };
    let timer = null;
    if (id === 'rain') {
      bed('highpass', 2400, 0.5, 0.16);
      bed('bandpass', 900, 0.6, 0.09);
      bed('lowpass', 180, 0.7, 0.2);
    } else if (id === 'city') {
      bed('lowpass', 160, 0.7, 0.26);
      bed('bandpass', 1200, 0.4, 0.012);
    } else if (id === 'room') {
      bed('lowpass', 110, 1, 0.16);
    } else if (id === 'river') {
      const w = bed('bandpass', 520, 0.5, 0.07);
      const lfo = c.createOscillator();
      const lg = c.createGain();
      lfo.frequency.value = 0.13; lg.gain.value = 0.035;
      lfo.connect(lg).connect(w.g.gain);
      lfo.start();
      nodes.push(lfo);
      bed('highpass', 5200, 0.6, 0.008);
    } else if (id === 'train') {
      bed('lowpass', 130, 0.9, 0.42);
      bed('bandpass', 420, 0.8, 0.03);
      const clack = () => {
        const t = c.currentTime + 0.05;
        this.burst(out, t, 0.07, { type: 'bandpass', freq: 260, q: 2, vel: 0.2 });
        this.burst(out, t + 0.16, 0.07, { type: 'bandpass', freq: 220, q: 2, vel: 0.16 });
      };
      timer = setInterval(clack, 1250);
    }
    this.amb = {
      stop: () => {
        if (timer) clearInterval(timer);
        const t = c.currentTime;
        out.gain.cancelScheduledValues(t);
        out.gain.setValueAtTime(out.gain.value, t);
        out.gain.linearRampToValueAtTime(0.0001, t + 0.9);
        setTimeout(() => { nodes.forEach((n) => { try { n.stop(); } catch { /* 已停止 */ } }); out.disconnect(); }, 1200);
      },
    };
  }

  // ---------- 音效 ----------
  sfx(id) {
    if (this.file('sfx', id, false)) return;
    if (!this.ctx || this.vol.mute) return;
    const fn = SFX[id];
    if (fn) fn(this, this.sfxBus, this.ctx.currentTime + 0.02);
  }
}

const glide = (a, out, t, dur, f0, f1, { type = 'sawtooth', vel = 0.15, bp = 1400, q = 3, mid = null } = {}) => {
  const c = a.ctx;
  const o = c.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  if (mid) o.frequency.linearRampToValueAtTime(mid, t + dur * 0.35);
  o.frequency.linearRampToValueAtTime(f1, t + dur);
  const f = c.createBiquadFilter();
  f.type = 'bandpass'; f.frequency.value = bp; f.Q.value = q;
  const g = c.createGain();
  g.gain.value = 0.0001;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vel, t + dur * 0.2);
  g.gain.linearRampToValueAtTime(0.0001, t + dur);
  o.connect(f).connect(g).connect(out);
  o.start(t);
  o.stop(t + dur + 0.05);
};

export const SFX = {
  tap: (a, out, t) => a.ep(out, 880, t, 0.09, 0.1, 0),
  unlock: (a, out, t) => { a.ep(out, midi(81), t, 0.5, 0.09, 0.6); a.ep(out, midi(88), t + 0.11, 0.7, 0.08, 0.7); },
  meow: (a, out, t) => { glide(a, out, t, 0.42, 620, 480, { mid: 900, vel: 0.45 }); glide(a, out, t, 0.42, 1240, 960, { mid: 1800, vel: 0.12, bp: 2600 }); },
  meow2: (a, out, t) => { glide(a, out, t, 0.7, 420, 640, { mid: 560, vel: 0.36, bp: 1100 }); glide(a, out, t + 1.3, 0.3, 480, 560, { vel: 0.26, bp: 1100 }); },
  purr: (a, out, t) => {
    const c = a.ctx;
    const o = c.createOscillator(); const lfo = c.createOscillator(); const lg = c.createGain(); const g = c.createGain();
    g.gain.value = 0.0001;
    g.gain.value = 0.0001; // 包络开始前保持静音，避免起音处的单采样爆音
    o.type = 'sawtooth'; o.frequency.value = 27;
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 220;
    lfo.frequency.value = 24; lg.gain.value = 0.09;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.1, t + 0.4);
    g.gain.linearRampToValueAtTime(0.0001, t + 2.6);
    lfo.connect(lg).connect(g.gain);
    o.connect(f).connect(g).connect(out);
    o.start(t); lfo.start(t); o.stop(t + 2.7); lfo.stop(t + 2.7);
  },
  thud: (a, out, t) => { a.bass(out, 90, t, 0.18, 0.5); a.burst(out, t, 0.12, { type: 'lowpass', freq: 500, vel: 0.25 }); a.burst(out, t + 0.02, 0.2, { type: 'highpass', freq: 3000, vel: 0.04 }); },
  horn: (a, out, t) => { for (const f of [311, 392]) glide(a, out, t, 0.9, f, f * 0.97, { type: 'square', vel: 0.09, bp: 900, q: 0.8 }); },
  brake: (a, out, t) => { glide(a, out, t, 0.8, 1900, 1300, { type: 'sawtooth', vel: 0.3, bp: 2200, q: 6 }); a.burst(out, t, 0.8, { type: 'bandpass', freq: 3200, q: 4, vel: 0.5, sweep: -1400 }); },
  crash: (a, out, t) => { a.burst(out, t, 0.9, { type: 'lowpass', freq: 1800, vel: 0.55, sweep: -1500 }); a.bass(out, 55, t, 0.6, 0.6); },
  heartbeat: (a, out, t) => { for (let i = 0; i < 3; i++) { a.bass(out, 58, t + i * 0.82, 0.16, 0.55); a.bass(out, 50, t + i * 0.82 + 0.19, 0.2, 0.36); a.bass(out, 66, t + i * 0.82 + 0.41, 0.1, 0.2); } },
  shimmer: (a, out, t) => { [76, 81, 83, 88, 93, 95].forEach((n, i) => a.ep(out, midi(n), t + i * 0.085, 1.4, 0.06, 1)); a.burst(out, t, 1.2, { type: 'highpass', freq: 7000, vel: 0.02, attack: 0.3 }); },
  page: (a, out, t) => { a.burst(out, t, 0.28, { type: 'bandpass', freq: 3800, q: 0.8, vel: 0.3, attack: 0.08, sweep: 2500 }); },
  can: (a, out, t) => { a.bass(out, 140, t + 0.25, 0.12, 0.35); a.burst(out, t + 0.25, 0.1, { type: 'bandpass', freq: 900, q: 2, vel: 0.2 }); a.ep(out, 1250, t + 0.27, 0.12, 0.05, 0.2); a.ep(out, midi(84), t, 0.1, 0.04, 0); },
  bell: (a, out, t) => { a.ep(out, midi(88), t, 0.7, 0.1, 0.5); a.ep(out, midi(84), t + 0.32, 0.9, 0.1, 0.5); },
  print: (a, out, t) => { for (let i = 0; i < 9; i++) a.burst(out, t + i * 0.07, 0.05, { type: 'bandpass', freq: 2600, q: 5, vel: 0.4 }); },
  growl: (a, out, t) => { glide(a, out, t, 0.5, 70, 52, { type: 'sawtooth', vel: 0.2, bp: 160, q: 1.5, mid: 84 }); },
  chime: (a, out, t) => { [72, 76, 79, 76].forEach((n, i) => a.ep(out, midi(n), t + i * 0.34, 0.9, 0.08, 0.5)); },
  hum_a: (a, out, t) => a.motif(out, MOTIF_A, t, 0.46, 0, 0.16),
  hum_b: (a, out, t) => a.motif(out, MOTIF_B, t, 0.46, -1, 0.15),
  hum_full: (a, out, t) => { a.motif(out, MOTIF_A, t, 0.44, 0, 0.14); a.motif(out, MOTIF_B, t + 16 * 0.44, 0.44, -1, 0.13); a.motif(out, MOTIF_B.slice(-1), t + 28 * 0.44, 0.44, 0, 0.08); },
};

export const BGM_IDS = ['none', 'blues', 'home', 'dream', 'tension'];
export const AMB_IDS = ['none', 'rain', 'city', 'river', 'train', 'room'];
