// Web Audio 合成音效，不依赖任何音频文件。
// iOS/Safari 需要在用户手势里 resume，所以所有入口都先调 ensure()。

let ctx = null
let master = null
let noiseBuf = null
let muted = false

export function setMuted(v) { muted = v; if (master) master.gain.value = v ? 0 : 0.7 }

function ensure() {
  if (!ctx) {
    const AC = globalThis.AudioContext || globalThis.webkitAudioContext
    if (!AC) return null
    ctx = new AC()
    master = ctx.createGain()
    master.gain.value = muted ? 0 : 0.7
    const comp = ctx.createDynamicsCompressor()
    master.connect(comp).connect(ctx.destination)
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 1, ctx.sampleRate)
    const d = noiseBuf.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  }
  if (ctx.state === 'suspended') ctx.resume()
  return ctx
}
export const unlockAudio = ensure

function env(g, t, a, peak, d) {
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(peak, t + a)
  g.gain.exponentialRampToValueAtTime(0.0001, t + a + d)
}

function noise({ dur = 0.06, freq = 3000, q = 1, gain = 0.3, type = 'bandpass', delay = 0, a = 0.004 }) {
  const c = ensure(); if (!c) return
  const t = c.currentTime + delay
  const src = c.createBufferSource()
  src.buffer = noiseBuf
  src.playbackRate.value = 0.8 + Math.random() * 0.4
  const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q
  const g = c.createGain(); env(g, t, a, gain, dur)
  src.connect(f).connect(g).connect(master)
  src.start(t, Math.random() * 0.2, Math.min(0.75, a + dur + 0.05))
}

function tone({ f = 440, dur = 0.3, type = 'sine', gain = 0.2, delay = 0, slide = 0, a = 0.01 }) {
  const c = ensure(); if (!c) return
  const t = c.currentTime + delay
  const o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t)
  if (slide) o.frequency.exponentialRampToValueAtTime(f * slide, t + dur)
  const g = c.createGain(); env(g, t, a, gain, dur)
  o.connect(g).connect(master)
  o.start(t); o.stop(t + a + dur + 0.05)
}

// 撕拉链：拖得越快，齿声越密越亮
let lastTick = 0
export function sfxTear(speed) {
  const now = performance.now()
  const gap = Math.max(18, 70 - speed * 40)
  if (now - lastTick < gap) return
  lastTick = now
  noise({ dur: 0.035, freq: 2200 + speed * 2600, q: 2.5, gain: 0.18 + Math.min(0.2, speed * 0.12) })
}

export function sfxRip() {
  noise({ dur: 0.25, freq: 1800, q: 0.7, gain: 0.5, type: 'bandpass' })
  noise({ dur: 0.4, freq: 600, q: 0.5, gain: 0.3, type: 'lowpass', delay: 0.02 })
}

const SCALE = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98]
export function sfxReveal(rarity) {
  const lvl = ['N', 'R', 'SR', 'SSR', 'UR'].indexOf(rarity)
  // 低沉的「轰」
  tone({ f: 70, dur: 0.6 + lvl * 0.15, type: 'sine', gain: 0.25 + lvl * 0.08, slide: 0.5 })
  if (lvl >= 2) noise({ dur: 0.8 + lvl * 0.2, freq: 5000, q: 0.3, gain: 0.08 + lvl * 0.03, type: 'highpass', delay: 0.05 })
  // 琶音：稀有度越高越长
  const n = 2 + lvl
  for (let i = 0; i < n; i++) {
    tone({ f: SCALE[i % SCALE.length] * (lvl >= 4 ? 1.0 : 1), dur: 0.5 + lvl * 0.1, type: 'triangle', gain: 0.07 + lvl * 0.015, delay: 0.06 + i * 0.07 })
  }
  if (lvl >= 3) tone({ f: 1046.5 * 2, dur: 1.4, type: 'sine', gain: 0.05, delay: 0.4 })
}

export function sfxFlip(rarity) {
  noise({ dur: 0.05, freq: 4000, q: 1.2, gain: 0.15 })
  const lvl = ['N', 'R', 'SR', 'SSR', 'UR'].indexOf(rarity)
  if (lvl >= 1) tone({ f: SCALE[lvl], dur: 0.25 + lvl * 0.1, type: 'triangle', gain: 0.08 + lvl * 0.02, delay: 0.03 })
  if (lvl >= 2) sfxReveal(rarity)
}

export function sfxClick() { noise({ dur: 0.02, freq: 3500, q: 3, gain: 0.1 }) }
export function sfxLevelUp() {
  ;[0, 2, 4, 5].forEach((i, k) => tone({ f: SCALE[i % 6] * (i > 3 ? 1 : 1), dur: 0.35, type: 'square', gain: 0.04, delay: k * 0.09 }))
}

// 高稀有度登场：蓄力（越来越亮的嗡鸣 + 气流声），每升一档来一下「咚」
export function sfxCharge(lvl, dur = 0.75) {
  const base = [0, 0, 98, 131, 175][lvl] || 98
  tone({ f: base, dur: 0.12, type: 'sawtooth', gain: 0.05, slide: 1.9, a: dur })
  tone({ f: base * 2, dur: 0.12, type: 'triangle', gain: 0.05, slide: 2, a: dur })
  noise({ dur: 0.1, freq: 1200 + lvl * 900, q: 0.7, gain: 0.16, a: Math.min(0.6, dur) })
}
export function sfxHit(lvl) {
  tone({ f: 60, dur: 0.5, type: 'sine', gain: 0.35, slide: 0.45 })
  noise({ dur: 0.18, freq: 900 + lvl * 500, q: 0.6, gain: 0.35, type: 'lowpass' })
  tone({ f: SCALE[lvl] * 2, dur: 0.6, type: 'triangle', gain: 0.06, delay: 0.02 })
}
