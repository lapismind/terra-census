// 拉链缝里冒出的体积光柱（Canvas 2D，叠加混合）。
// 思路借自 arknights-1b-cards 的 VolumetricLightEngine：光从「已拉开的那段缝」a→b 往上射出，
// 十几道粗细、长短、摆动速度各不相同的光束 + 缝口一团辉光。彩光（UR）每道光束各自循环色相。
let cv = null
let ctx = null
let dpr = 1
let raf = 0
let time = 0
const state = { active: false, ax: 0, ay: 0, bx: 0, by: 0, power: 0, color: '#ffffff', rainbow: false }

const SHAFTS = Array.from({ length: 14 }, (_, i) => ({
  at: (i + 0.5) / 14, // 在缝上的位置
  angle: ((i - 6.5) / 6.5) * 0.85, // 相对竖直向上的偏角（弧度）
  width: 0.5 + ((i * 7) % 5) * 0.22,
  len: 0.7 + ((i * 37) % 10) * 0.05,
  speed: 0.7 + (i % 5) * 0.32,
  phase: i * 1.21,
}))

function ensure() {
  if (cv) return
  cv = document.createElement('canvas')
  cv.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:6'
  document.body.appendChild(cv)
  ctx = cv.getContext('2d')
  const size = () => {
    dpr = Math.min(1.5, devicePixelRatio || 1)
    cv.width = innerWidth * dpr
    cv.height = innerHeight * dpr
  }
  size()
  addEventListener('resize', size)
}

function rgba(hex, a) {
  const n = parseInt(hex.slice(1), 16)
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`
}

function draw() {
  time += 1 / 60
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.clearRect(0, 0, innerWidth, innerHeight)
  const { ax, ay, bx, by, power, color, rainbow } = state
  if (power <= 0.01) return false
  ctx.globalCompositeOperation = 'source-over' // 白底上叠加混合会看不见
  const segLen = Math.hypot(bx - ax, by - ay)
  const base = Math.min(innerHeight * 0.5, 120 + segLen * 0.9) * Math.min(1.4, power)

  for (const [i, s] of SHAFTS.entries()) {
    const x = ax + (bx - ax) * s.at
    const y = ay + (by - ay) * s.at
    const sway = Math.sin(time * s.speed + s.phase) * 0.06
    const ang = -Math.PI / 2 + s.angle + sway
    const len = base * s.len * (0.85 + 0.15 * Math.sin(time * s.speed * 1.7 + s.phase))
    const w0 = (3 + segLen * 0.02) * s.width
    const w1 = w0 * 4 + len * 0.12
    const ex = x + Math.cos(ang) * len, ey = y + Math.sin(ang) * len
    const nx = -Math.sin(ang), ny = Math.cos(ang)
    const c = rainbow ? `hsl(${(i * 26 + time * 140) % 360} 100% 62%)` : color
    const g = ctx.createLinearGradient(x, y, ex, ey)
    const flick = 0.75 + 0.25 * Math.sin(time * s.speed * 2.3 + s.phase * 2)
    const a = Math.min(0.55, 0.22 * power) * flick
    if (rainbow) { g.addColorStop(0, c.replace(')', ` / ${a})`)); g.addColorStop(1, c.replace(')', ' / 0)')) }
    else { g.addColorStop(0, rgba(c, a)); g.addColorStop(0.5, rgba(c, a * 0.35)); g.addColorStop(1, rgba(c, 0)) }
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.moveTo(x + nx * w0, y + ny * w0)
    ctx.lineTo(ex + nx * w1, ey + ny * w1)
    ctx.lineTo(ex - nx * w1, ey - ny * w1)
    ctx.lineTo(x - nx * w0, y - ny * w0)
    ctx.fill()
  }

  // 缝口辉光
  const mx = (ax + bx) / 2, my = (ay + by) / 2
  const r = 40 + segLen * 0.45 * Math.min(1.3, power)
  const glow = ctx.createRadialGradient(mx, my, 0, mx, my, r)
  const gc = rainbow ? `hsl(${(time * 140) % 360} 100% 65%)` : color
  const ga = Math.min(0.6, 0.3 * power)
  if (rainbow) { glow.addColorStop(0, gc.replace(')', ` / ${ga})`)); glow.addColorStop(1, gc.replace(')', ' / 0)')) }
  else { glow.addColorStop(0, rgba(gc, ga)); glow.addColorStop(1, rgba(gc, 0)) }
  ctx.fillStyle = glow
  ctx.beginPath()
  ctx.ellipse(mx, my, r, r * 0.55, Math.atan2(by - ay, bx - ax), 0, Math.PI * 2)
  ctx.fill()
  ctx.globalCompositeOperation = 'source-over'
  return true
}

function loop() {
  const busy = draw()
  raf = busy || state.active ? requestAnimationFrame(loop) : 0
}

/** 更新光柱：a、b 是缝两端的屏幕坐标；power 0 起，1 左右是满拉开 */
export function setShafts({ a, b, power, color, rainbow }) {
  ensure()
  if (a) { state.ax = a.x; state.ay = a.y }
  if (b) { state.bx = b.x; state.by = b.y }
  if (power != null) state.power = power
  if (color) state.color = color
  if (rainbow != null) state.rainbow = rainbow
  state.active = state.power > 0.01
  if (state.active && !raf) raf = requestAnimationFrame(loop)
}

/** 收起光柱（淡出） */
export function fadeShafts(duration = 0.6) {
  const p0 = state.power
  const t0 = performance.now()
  const step = (now) => {
    const k = Math.min(1, (now - t0) / (duration * 1000))
    state.power = p0 * (1 - k)
    state.active = state.power > 0.01
    if (k < 1) requestAnimationFrame(step)
    else { state.power = 0; state.active = false }
  }
  requestAnimationFrame(step)
  if (!raf) raf = requestAnimationFrame(loop)
}
