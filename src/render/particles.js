// 全屏粒子层：开包爆光、翻卡时的碎屑与光点。Canvas 2D，几百个粒子足够。
let cv = null
let ctx = null
let parts = []
let raf = 0
let dpr = 1

function ensure() {
  if (cv) return
  cv = document.createElement('canvas')
  cv.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:60'
  document.body.appendChild(cv)
  ctx = cv.getContext('2d')
  const size = () => {
    dpr = Math.min(2, devicePixelRatio || 1)
    cv.width = innerWidth * dpr
    cv.height = innerHeight * dpr
  }
  size()
  addEventListener('resize', size)
}

const RAINBOW = ['#ff5a5a', '#ffd34a', '#5affb0', '#5ac8ff', '#b05aff']

// kind: 'spark'（光点，带拖尾）| 'shard'（方块碎屑，像素感）| 'ring'（扩散光环）
export function burst(x, y, { color = '#fff', count = 60, speed = 9, life = 1, rainbow = false, kinds = ['spark', 'shard'], ring = true } = {}) {
  ensure()
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2
    const v = speed * (0.3 + Math.random() * 0.9)
    parts.push({
      x, y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v - 2,
      life: life * (0.6 + Math.random() * 0.6),
      age: 0,
      size: 2 + Math.random() * 4,
      color: rainbow ? RAINBOW[i % RAINBOW.length] : color,
      kind: kinds[i % kinds.length],
      rot: Math.random() * 6,
    })
  }
  if (ring) parts.push({ x, y, kind: 'ring', age: 0, life: 0.6 * life, color, r0: 10, r1: 160 + speed * 20 })
  if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop) }
}

let last = 0
function loop(t) {
  const dt = Math.min(0.05, (t - last) / 1000)
  last = t
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.clearRect(0, 0, cv.width, cv.height)
  ctx.globalCompositeOperation = 'source-over' // 白底上叠加混合会看不见
  parts = parts.filter((p) => (p.age += dt) < p.life)
  for (const p of parts) {
    const k = 1 - p.age / p.life
    if (p.kind === 'ring') {
      const r = p.r0 + (p.r1 - p.r0) * (1 - k * k)
      ctx.strokeStyle = p.color
      ctx.globalAlpha = k * 0.7
      ctx.lineWidth = 6 * k + 1
      ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.stroke()
      continue
    }
    p.vy += 18 * dt
    p.vx *= 0.985; p.vy *= 0.985
    p.x += p.vx * dt * 60; p.y += p.vy * dt * 60
    ctx.globalAlpha = Math.min(1, k * 1.4)
    ctx.fillStyle = p.color
    if (p.kind === 'shard') {
      const s = Math.round(p.size)
      ctx.fillRect(Math.round(p.x), Math.round(p.y), s, s)
    } else {
      ctx.strokeStyle = p.color
      ctx.lineWidth = p.size * 0.6
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 2.2, p.y - p.vy * 2.2); ctx.stroke()
    }
  }
  ctx.globalAlpha = 1
  raf = parts.length ? requestAnimationFrame(loop) : 0
  if (!raf) ctx.clearRect(0, 0, cv.width, cv.height)
}

export const RARITY_COLOR = { N: '#e8e4d8', R: '#5aa8ff', SR: '#c08aff', SSR: '#ffcc4a', UR: '#ff6a5a' }
