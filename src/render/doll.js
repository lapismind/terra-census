// Clawd 像素纸娃娃：64×48 像素场景 = 地区背景 + Clawd 本体 + 种族部件 + 职业装扮 + 结晶。
// 全部用代码画（平涂、无描边、少细节），离屏渲染后缓存成 dataURL。
// Clawd 是 Anthropic 的吉祥物，这里只是角色素材占位，后续可整体替换为正式立绘。

import { ref } from 'vue'
import { createRng } from '../core/rng.js'
import { BUST } from '../data/art.js'

export const W = 64
export const H = 48
const cache = new Map()

// ———————— 半身像（官方美术，仅精选卡、仅有图的才用；其余仍是 Clawd 纸娃娃）————————
const busts = new Map() // 文件名 → { img, state: 'loading' | 'ok' | 'fail' }
const artTick = ref(0) // 图片加载完成后 +1，让读过它的 computed/渲染重算
export const hasBust = (card) => !!(card.canonId && BUST[card.canonId])
function bustOf(card) {
  const f = hasBust(card) ? BUST[card.canonId] : null
  if (!f) return null
  void artTick.value
  let e = busts.get(f)
  if (!e) {
    const img = new Image()
    e = { img, state: 'loading' }
    busts.set(f, e)
    img.onload = () => { e.state = 'ok'; artTick.value++ }
    img.onerror = () => { e.state = 'fail'; artTick.value++ }
    img.src = `${import.meta.env.BASE_URL}art/bust/${f}.webp`
  }
  return e
}

// 半身像已加载完成时返回图片地址，否则 null。
// 目前卡面不使用半身像（叠图方案被否决，等卡面重做，见 .planning/2026-12-02-terra-census/交接-半身像与卡面重做.md），
// renderPortrait 仍只画 Clawd 纸娃娃；这里只保留素材接口。
export function bustUrl(card) {
  const f = hasBust(card) ? BUST[card.canonId] : null
  return f && bustOf(card)?.state === 'ok' ? `${import.meta.env.BASE_URL}art/bust/${f}.webp` : null
}

export function renderPortrait(card, { scale = 1, silhouette = false } = {}) {
  const key = `${card.ver}|${card.seed}|${card.rarity}|${card.pack}|${card.canonId ?? ''}|${scale}|${silhouette}`
  if (cache.has(key)) return cache.get(key)
  const cv = document.createElement('canvas')
  cv.width = W * scale
  cv.height = H * scale
  const ctx = cv.getContext('2d')
  ctx.imageSmoothingEnabled = false
  ctx.scale(scale, scale)
  drawScene(ctx, card, silhouette)
  const url = cv.toDataURL('image/png')
  if (cache.size > 600) cache.delete(cache.keys().next().value)
  cache.set(key, url)
  return url
}

// ———————— 工具 ————————
function painter(ctx) {
  const r = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h) }
  const p = (list, c) => { ctx.fillStyle = c; for (const [x, y] of list) ctx.fillRect(x, y, 1, 1) }
  return { r, p }
}
function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16)
  const f = (v) => Math.max(0, Math.min(255, Math.round(v + amt * 255)))
  const rr = f(n >> 16), gg = f((n >> 8) & 255), bb = f(n & 255)
  return `#${((1 << 24) | (rr << 16) | (gg << 8) | bb).toString(16).slice(1)}`
}

// 背景按 1 倍像素画，角色画在独立图层上再放大 2 倍贴到前景——角色是画面主体。
export function drawScene(ctx, card, silhouette = false) {
  const rng = createRng(card.seed, 7)
  drawBackground(ctx, card.bg, rng)
  const layer = document.createElement('canvas')
  layer.width = W
  layer.height = H
  const lctx = layer.getContext('2d')
  drawClawd(lctx, card, rng)
  if (silhouette) {
    // 未收集：角色剪影
    lctx.globalCompositeOperation = 'source-in'
    lctx.fillStyle = '#0c0d10'
    lctx.fillRect(0, 0, W, H)
  }
  ctx.imageSmoothingEnabled = false
  ctx.drawImage(layer, 0, 0, W, H, -36, -31, W * 2, H * 2)
}

// ———————— 背景 ————————
const GROUND = 40
function drawBackground(ctx, bg, rng) {
  const { r } = painter(ctx)
  const sky = (a, b) => { r(0, 0, W, 20, a); r(0, 20, W, GROUND - 20, b) }
  switch (bg) {
    case 'snow': {
      sky('#9fb3c8', '#b9c8d6')
      r(0, 26, 18, 14, '#d8e2ec'); r(12, 22, 14, 18, '#e4ecf3'); r(40, 24, 24, 16, '#d0dbe6')
      r(0, GROUND, W, H - GROUND, '#eef3f8'); r(0, GROUND, W, 1, '#c9d6e2')
      for (let i = 0; i < 26; i++) r(rng.int(0, W - 1), rng.int(0, GROUND - 2), 1, 1, '#ffffff')
      break
    }
    case 'neon': {
      sky('#1c1830', '#2a2440')
      for (let x = 0; x < W; x += rng.int(7, 11)) {
        const h = rng.int(12, 30)
        r(x, GROUND - h, rng.int(5, 9), h, '#14121f')
        for (let k = 0; k < 4; k++) r(x + rng.int(1, 4), GROUND - h + rng.int(2, h - 2), 1, 1, rng.pick(['#ff4a7a', '#4ae0ff', '#ffd34a']))
      }
      r(3, 10, 8, 3, '#ff4a7a'); r(50, 8, 9, 3, '#4ae0ff')
      r(0, GROUND, W, H - GROUND, '#3a3450'); r(0, GROUND, W, 1, '#ff4a7a')
      break
    }
    case 'mountain': {
      sky('#c9d8c0', '#dfe6c8')
      for (let i = 0; i < 18; i++) r(i * 2, 30 - Math.min(i, 18 - i), 2, 10 + Math.min(i, 18 - i), '#8aa08a')
      for (let i = 0; i < 16; i++) r(36 + i * 2, 32 - Math.min(i, 16 - i), 2, 8 + Math.min(i, 16 - i), '#9fb39a')
      r(0, GROUND, W, H - GROUND, '#a89a70'); r(0, GROUND, W, 1, '#8a7a52')
      break
    }
    case 'ruins': {
      sky('#7a5a4a', '#9a6a4a')
      r(4, 22, 6, 18, '#4a3a34'); r(10, 28, 4, 12, '#4a3a34'); r(48, 18, 7, 22, '#43342f'); r(55, 26, 5, 14, '#43342f')
      for (let i = 0; i < 6; i++) r(rng.int(0, W - 2), rng.int(2, 18), 2, 1, '#c08060')
      r(0, GROUND, W, H - GROUND, '#5a4038'); r(0, GROUND, W, 1, '#3a2a26')
      break
    }
    case 'tower': {
      sky('#e8e0f0', '#f4eee6')
      r(6, 10, 6, 30, '#ffffff'); r(7, 7, 4, 3, '#ffffff'); r(8, 5, 2, 2, '#e9c46a')
      r(50, 14, 7, 26, '#fbf8f2'); r(51, 11, 5, 3, '#fbf8f2'); r(52, 9, 3, 2, '#e9c46a')
      r(16, 26, 5, 14, '#f0ece6'); r(42, 24, 5, 16, '#f0ece6')
      r(0, GROUND, W, H - GROUND, '#d9cfc0'); r(0, GROUND, W, 1, '#c0b4a0')
      break
    }
    case 'coast': {
      sky('#9fb6c4', '#b8c6cc')
      r(0, 30, W, 10, '#4a6a80'); for (let i = 0; i < 8; i++) r(rng.int(0, W - 4), rng.int(31, 38), 3, 1, '#7a9ab0')
      r(52, 14, 4, 16, '#e8e0d0'); r(51, 12, 6, 2, '#a83a3a'); r(53, 10, 2, 2, '#ffd34a')
      r(0, GROUND, W, H - GROUND, '#c8b890'); r(0, GROUND, W, 1, '#a89870')
      break
    }
    case 'castle': {
      sky('#a8b0c0', '#c0c4cc')
      r(2, 18, 14, 22, '#7a7a8a'); for (let x = 2; x < 16; x += 3) r(x, 16, 2, 2, '#7a7a8a')
      r(46, 20, 16, 20, '#6a6a7a'); for (let x = 46; x < 62; x += 3) r(x, 18, 2, 2, '#6a6a7a')
      r(8, 10, 1, 6, '#3a3a3a'); r(9, 10, 4, 3, '#c83a3a')
      r(0, GROUND, W, H - GROUND, '#7a8a5a'); r(0, GROUND, W, 1, '#5a6a3a')
      break
    }
    case 'street': {
      sky('#3a3040', '#4a3a48')
      r(0, 14, 16, 26, '#2a2430'); r(48, 12, 16, 28, '#2a2430')
      for (let i = 0; i < 6; i++) r(rng.int(1, 14), rng.int(16, 36), 2, 2, '#e8b04a'); for (let i = 0; i < 6; i++) r(rng.int(49, 62), rng.int(14, 36), 2, 2, '#e8b04a')
      r(20, 20, 1, 20, '#1a1a1a'); r(18, 18, 5, 2, '#ffd34a')
      r(0, GROUND, W, H - GROUND, '#4a4450'); r(0, GROUND, W, 1, '#2a2430')
      break
    }
    case 'desert': {
      sky('#f0c890', '#f4d8a8')
      r(48, 6, 6, 6, '#fff2c0')
      r(0, 32, 30, 8, '#e0b070'); r(26, 34, 38, 6, '#d8a060')
      r(8, 26, 1, 8, '#5a7a3a'); r(6, 24, 5, 2, '#5a7a3a')
      r(0, GROUND, W, H - GROUND, '#e8c080'); r(0, GROUND, W, 1, '#c89a5a')
      break
    }
    case 'deepsea': {
      sky('#0e2238', '#123050')
      for (let i = 0; i < 4; i++) r(rng.int(4, 58), 0, 1, rng.int(8, 20), '#2a5a80')
      r(4, 26, 3, 14, '#2a6a6a'); r(56, 22, 3, 18, '#2a6a6a'); r(54, 28, 2, 4, '#3a8a7a')
      for (let i = 0; i < 10; i++) r(rng.int(0, W - 1), rng.int(2, GROUND - 4), 1, 1, '#7ac0e0')
      r(0, GROUND, W, H - GROUND, '#1a3a4a'); r(0, GROUND, W, 1, '#2a5a6a')
      break
    }
    default:
      sky('#c8c0b0', '#d8d0c0'); r(0, GROUND, W, H - GROUND, '#a89a80')
  }
}

// ———————— Clawd 本体与部件 ————————
// 身体占 x 24..39、y 26..35；腿 y 36..39；头顶 y < 26 留给耳朵、角、帽子
const BX = 24, BY = 26, BW = 16, BH = 10

function drawClawd(ctx, card, rng) {
  const { r, p } = painter(ctx)
  const look = card.look ?? {}
  const f = card.features ?? {}
  const body = look.body ?? '#d97757'
  const fur = look.hair ?? '#3a3a40'
  const dark = shade(body, -0.12)
  const light = shade(body, 0.08)

  // 影子
  r(BX - 1, GROUND - 1, BW + 2, 2, 'rgba(0,0,0,0.18)')

  // 身后：光环/翅膀/尾巴
  if (f.wings) wings(r, f.wings === 'dark' ? '#3a3a50' : '#f4f1ea')
  if (f.tail) tail(r, p, f.tail, fur)

  // 宠物（Mon3tr）
  if (look.pet === 'mon3tr') { r(45, 30, 7, 7, '#1a1a1a'); r(46, 31, 5, 1, '#58e0a0'); r(47, 33, 1, 1, '#58e0a0'); r(50, 33, 1, 1, '#58e0a0'); r(45, 37, 2, 3, '#1a1a1a'); r(50, 37, 2, 3, '#1a1a1a') }

  // 腿
  for (const lx of [BX + 1, BX + 4, BX + 10, BX + 13]) r(lx, BY + BH, 2, 4, dark)
  // 手臂
  r(BX - 3, BY + 3, 3, 3, body); r(BX + BW, BY + 3, 3, 3, body)
  // 身体
  r(BX, BY, BW, BH, body)
  r(BX, BY, BW, 1, light)
  r(BX, BY + BH - 1, BW, 1, dark)
  // 衣服色带
  if (look.cloth) { r(BX, BY + 6, BW, 3, look.cloth); r(BX, BY + 6, BW, 1, shade(look.cloth, 0.08)) }

  // 眼睛
  const eye = '#1a1414'
  if (look.face === 'smile') {
    // 笑眼（^ ^）+ 两条直线拼成的尖角 V（单像素尖端，不做圆弧）
    for (const x of [BX + 3, BX + 9]) p([[x, BY + 3], [x + 1, BY + 2], [x + 2, BY + 2], [x + 3, BY + 3]], eye)
    p([[BX + 6, BY + 5], [BX + 7, BY + 6], [BX + 8, BY + 7], [BX + 9, BY + 6], [BX + 10, BY + 5]], eye)
  } else {
    r(BX + 4, BY + 2, 2, 3, eye); r(BX + 10, BY + 2, 2, 3, eye)
  }

  // 结晶（感染）
  if (look.crystals) {
    const cr = createRng(BigInt(look.crystalSeed ?? 1), 9)
    for (let i = 0; i < look.crystals; i++) {
      const spots = [[BX + 1, BY + 1], [BX + 14, BY + 2], [BX + 2, BY + 7], [BX + 13, BY + 7], [BX - 3, BY + 2], [BX + BW + 2, BY + 2], [BX + 7, BY]]
      const [x, y] = spots[cr.int(0, spots.length - 1)]
      r(x, y - 1, 2, 2, '#2a2a3a'); p([[x, y - 2]], '#2a2a3a'); p([[x + 1, y - 1]], '#ffb84a')
    }
  }

  // 头顶：种族
  if (f.ears) ears(r, p, f.ears, fur)
  if (f.horns) horns(r, p, f.horns)

  // 装扮
  accessory(r, p, look.acc, look, rng)
  if (look.fx === 'stars') stars(p)
  if (f.halo) halo(r, p, f.halo)
  held(r, p, look.hold, look)
}

// 小克·降临：身边几颗四角星
function stars(p) {
  const gold = '#ffd34a', white = '#fff6c0'
  for (const [x, y] of [[BX - 6, BY - 4], [BX + BW + 5, BY - 7], [BX + BW + 7, BY + 4], [BX - 8, BY + 6], [BX + 3, BY - 10]]) {
    p([[x, y]], white); p([[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]], gold)
  }
}

function wings(r, c) {
  r(BX - 6, BY - 1, 5, 6, c); r(BX - 7, BY, 1, 4, c)
  r(BX + BW + 1, BY - 1, 5, 6, c); r(BX + BW + 6, BY, 1, 4, c)
}

function tail(r, p, type, fur) {
  const x = BX + BW + 1, y = BY + 6
  switch (type) {
    case 'cat': r(x, y, 4, 1, fur); r(x + 3, y - 5, 1, 5, fur); break
    case 'dog': r(x, y - 1, 3, 2, fur); r(x + 2, y - 3, 2, 2, fur); break
    case 'wolf': r(x, y - 1, 5, 3, fur); r(x + 5, y, 1, 1, fur); break
    case 'fox': r(x, y - 2, 6, 4, fur); r(x + 5, y - 2, 2, 3, '#f4f1ea'); break
    case 'horse': r(x, y - 1, 2, 2, fur); r(x + 1, y + 1, 2, 4, fur); break
    case 'lion': r(x, y, 5, 1, fur); r(x + 5, y - 1, 2, 2, shade(fur, -0.2)); break
    case 'thin': r(x, y + 1, 5, 1, '#2a2430'); p([[x + 5, y], [x + 6, y - 1], [x + 6, y + 1]], '#2a2430'); break
    case 'lizard': r(x, y, 4, 2, '#5a6b4a'); r(x + 4, y + 1, 3, 1, '#5a6b4a'); break
    case 'dragon': r(x, y - 1, 5, 3, '#3a3a50'); r(x + 5, y, 3, 2, '#3a3a50'); p([[x + 8, y]], '#3a3a50'); break
  }
}

function ears(r, p, type, fur) {
  const inner = '#f2b8b0'
  const L = BX + 1, R = BX + BW - 5, T = BY
  switch (type) {
    case 'cat':
      for (const x of [L, R + 1]) { r(x, T - 2, 4, 2, fur); r(x + 1, T - 4, 2, 2, fur); p([[x + 1, T - 2], [x + 2, T - 2]], inner) }
      break
    case 'fox':
      for (const x of [L, R]) { r(x, T - 3, 5, 3, fur); r(x + 1, T - 5, 3, 2, fur); r(x + 2, T - 6, 1, 1, fur); p([[x + 2, T - 2]], '#f4f1ea') }
      break
    case 'wolf':
      for (const x of [L, R + 1]) { r(x, T - 3, 4, 3, fur); r(x + 1, T - 5, 2, 2, fur); r(x + 1, T - 6, 1, 1, fur) }
      break
    case 'dog':
      r(BX - 2, T, 3, 6, fur); r(BX + BW - 1, T, 3, 6, fur)
      break
    case 'rabbit':
      for (const x of [L + 1, R + 2]) { r(x, T - 9, 3, 9, fur); r(x + 1, T - 8, 1, 6, inner) }
      break
    case 'bear': case 'round':
      for (const x of [L, R + 2]) { r(x, T - 2, 3, 2, fur); r(x + 1, T - 3, 1, 1, fur) }
      break
    case 'lion':
      r(BX - 1, T - 2, BW + 2, 2, fur); r(BX - 1, T, 1, 5, fur); r(BX + BW, T, 1, 5, fur)
      for (const x of [L, R + 2]) r(x, T - 4, 3, 2, fur)
      break
    case 'horse':
      for (const x of [L + 1, R + 1]) { r(x, T - 3, 3, 3, fur); r(x + 1, T - 5, 1, 2, fur) }
      break
    case 'feather':
      p([[BX - 1, T + 1], [BX - 2, T], [BX - 3, T - 1], [BX - 2, T + 2], [BX - 3, T + 1]], fur)
      p([[BX + BW, T + 1], [BX + BW + 1, T], [BX + BW + 2, T - 1], [BX + BW + 1, T + 2], [BX + BW + 2, T + 1]], fur)
      break
    case 'fin':
      r(BX - 3, T + 1, 3, 4, '#7ab0c8'); r(BX + BW, T + 1, 3, 4, '#7ab0c8'); p([[BX - 4, T + 1], [BX + BW + 3, T + 1]], '#7ab0c8')
      break
  }
}

function horns(r, p, type) {
  const bone = '#e8dcc8', dk = '#3a3040'
  const T = BY
  switch (type) {
    case 'sarkaz':
      p([[BX + 2, T - 1], [BX + 1, T - 2], [BX + 1, T - 3], [BX, T - 4], [BX + 2, T - 2]], dk)
      p([[BX + BW - 3, T - 1], [BX + BW - 2, T - 2], [BX + BW - 2, T - 3], [BX + BW - 1, T - 4], [BX + BW - 3, T - 2]], dk)
      break
    case 'small':
      r(BX + 3, T - 2, 1, 2, dk); r(BX + BW - 4, T - 2, 1, 2, dk)
      break
    case 'curl':
      r(BX - 2, T, 3, 3, bone); r(BX - 2, T + 3, 1, 1, bone); r(BX + BW - 1, T, 3, 3, bone); r(BX + BW + 1, T + 3, 1, 1, bone)
      p([[BX - 1, T + 1], [BX + BW, T + 1]], shade(bone, -0.2))
      break
    case 'oni':
      r(BX + 7, T - 4, 2, 4, '#c84a3a'); r(BX + 7, T - 5, 1, 1, '#c84a3a')
      break
    case 'antler':
      for (const x of [BX + 2, BX + BW - 3]) { r(x, T - 5, 1, 5, '#a07850'); r(x - 1, T - 4, 1, 1, '#a07850'); r(x + 1, T - 3, 1, 1, '#a07850'); r(x - 2, T - 6, 1, 2, '#a07850'); r(x + 2, T - 6, 1, 2, '#a07850') }
      break
    case 'dragon':
      for (const [x, d] of [[BX + 2, -1], [BX + BW - 3, 1]]) { r(x, T - 3, 1, 3, '#d8c8a0'); r(x + d, T - 5, 1, 2, '#d8c8a0'); r(x + d * 2, T - 6, 1, 1, '#d8c8a0') }
      break
    case 'drakon':
      for (const [x, d] of [[BX + 1, -1], [BX + BW - 2, 1]]) { r(x, T - 2, 2, 2, '#2a2a30'); r(x + d, T - 4, 2, 2, '#2a2a30'); r(x + d * 2, T - 6, 1, 2, '#2a2a30') }
      break
  }
}

function halo(r, p, type) {
  const c = type === 'broken' ? '#6a7aff' : '#ffd34a'
  const y = BY - 6
  if (type === 'broken') {
    // 堕天使：断开的光环
    r(BX + 4, y, 3, 1, c); r(BX + 9, y, 3, 1, c); r(BX + 3, y + 1, 1, 1, c); r(BX + 12, y + 1, 1, 1, c); r(BX + 4, y + 2, 8, 1, c)
    return
  }
  r(BX + 4, y, 8, 1, c); r(BX + 3, y + 1, 1, 1, c); r(BX + 12, y + 1, 1, 1, c); r(BX + 4, y + 2, 8, 1, c)
}

function accessory(r, p, acc, look) {
  const T = BY
  switch (acc) {
    case 'helmet': r(BX - 1, T - 3, BW + 2, 3, '#e0b040'); r(BX - 2, T - 1, BW + 4, 1, '#c09030'); r(BX + 7, T - 3, 2, 2, '#fff6c0'); break
    case 'hat': r(BX - 2, T - 1, BW + 4, 1, '#5a4030'); r(BX + 2, T - 4, BW - 4, 3, '#5a4030'); break
    case 'straw': r(BX - 3, T - 1, BW + 6, 1, '#e8c870'); r(BX + 3, T - 3, BW - 6, 2, '#e8c870'); r(BX + 3, T - 2, BW - 6, 1, '#c84a3a'); break
    case 'hood': r(BX - 1, T - 2, BW + 2, 3, look.cloth ?? '#4a4a5a'); r(BX - 1, T, 1, 6, look.cloth ?? '#4a4a5a'); r(BX + BW, T, 1, 6, look.cloth ?? '#4a4a5a'); break
    case 'mask': r(BX + 2, T + 1, 12, 5, '#f4f1ea'); r(BX + 4, T + 2, 2, 2, '#1a1414'); r(BX + 10, T + 2, 2, 2, '#1a1414'); r(BX + 7, T + 4, 2, 1, '#c8c0b0'); break
    case 'veil': r(BX - 1, T - 2, BW + 2, 2, '#2a2a3a'); r(BX - 1, T, 2, 8, '#2a2a3a'); r(BX + BW - 1, T, 2, 8, '#2a2a3a'); r(BX + 1, T - 1, BW - 2, 1, '#f4f1ea'); break
    case 'glasses': r(BX + 3, T + 2, 4, 3, 'rgba(255,255,255,0.35)'); r(BX + 9, T + 2, 4, 3, 'rgba(255,255,255,0.35)'); r(BX + 3, T + 1, 10, 1, '#2a2a2a'); break
    case 'chef': r(BX + 3, T - 5, 10, 5, '#ffffff'); r(BX + 2, T - 7, 12, 3, '#ffffff'); r(BX + 3, T - 1, 10, 1, '#e0e0e0'); break
    case 'cap': r(BX + 1, T - 2, BW - 2, 2, look.cloth ?? '#3a5a8a'); r(BX + BW - 3, T - 1, 6, 1, shade(look.cloth ?? '#3a5a8a', -0.1)); break
    case 'goggles': r(BX, T, BW, 1, '#3a3a3a'); r(BX + 3, T - 1, 3, 2, '#7ad0ff'); r(BX + 10, T - 1, 3, 2, '#7ad0ff'); break
    case 'fedora': r(BX - 2, T - 1, BW + 4, 1, '#1a1a1a'); r(BX + 2, T - 4, BW - 4, 3, '#1a1a1a'); r(BX + 2, T - 2, BW - 4, 1, '#8a2a2a'); break
    case 'tophat': r(BX - 1, T - 1, BW + 2, 1, '#1a1a1a'); r(BX + 3, T - 7, BW - 6, 6, '#1a1a1a'); r(BX + 3, T - 3, BW - 6, 1, '#7a5a9a'); break
    case 'crown': r(BX + 3, T - 2, 10, 2, '#e9c46a'); p([[BX + 3, T - 3], [BX + 6, T - 4], [BX + 9, T - 4], [BX + 12, T - 3]], '#e9c46a'); p([[BX + 7, T - 1]], '#ff6fae'); break
    case 'ribbon': r(BX + BW - 4, T - 2, 2, 2, '#ff6f9a'); r(BX + BW - 1, T - 2, 2, 2, '#ff6f9a'); r(BX + BW - 2, T - 1, 1, 1, '#d04a7a'); break
    case 'ring': p([[BX - 3, BY + 5]], '#ffd34a'); break
    // —— 小克卡的装扮 ——
    case 'police': r(BX, T - 3, BW, 3, '#1e2a4a'); r(BX - 1, T - 1, BW + 2, 1, '#121a30'); r(BX + 7, T - 3, 2, 2, '#e9c46a'); break
    case 'sunglasses': r(BX + 3, T + 2, 4, 2, '#111114'); r(BX + 9, T + 2, 4, 2, '#111114'); r(BX + 7, T + 2, 2, 1, '#111114'); p([[BX + 4, T + 2], [BX + 10, T + 2]], '#5a5a66'); break
    case 'nurse': r(BX + 3, T - 3, 10, 3, '#ffffff'); r(BX + 7, T - 3, 2, 3, '#e04a4a'); r(BX + 6, T - 2, 4, 1, '#e04a4a'); break
    case 'doctor':
      // 博士的兜帽 + 遮住眼睛的面罩
      r(BX - 1, T - 2, BW + 2, 3, '#2a2c33'); r(BX - 1, T, 1, 7, '#2a2c33'); r(BX + BW, T, 1, 7, '#2a2c33')
      r(BX + 2, T + 1, 12, 4, '#1a1b20'); r(BX + 3, T + 2, 10, 1, '#4ab0e0'); break
    case 'headset': r(BX - 1, T - 1, BW + 2, 1, '#2a2a2a'); r(BX - 1, T, 1, 4, '#2a2a2a'); r(BX + BW, T, 1, 4, '#2a2a2a'); r(BX - 2, T + 1, 1, 3, '#e04a4a'); p([[BX, T + 4], [BX + 1, T + 5]], '#2a2a2a'); break
  }
}

function held(r, p, hold, look) {
  const hx = BX + BW + 3, hy = BY + 3 // 右手位置
  const lx = BX - 4 // 左手
  const metal = '#c8ccd4', wood = '#8a5a3a'
  switch (hold) {
    case 'pick': r(hx, hy - 6, 1, 10, wood); r(hx - 2, hy - 7, 5, 1, metal); p([[hx - 3, hy - 6], [hx + 3, hy - 6]], metal); break
    case 'rod': r(hx, hy - 10, 1, 13, wood); r(hx + 1, hy - 10, 4, 1, '#e8e8e8'); r(hx + 5, hy - 10, 1, 6, '#e8e8e8'); break
    case 'gun': r(hx - 1, hy, 7, 2, '#2a2a30'); r(hx, hy + 2, 2, 2, '#2a2a30'); r(hx + 5, hy - 1, 1, 1, '#2a2a30'); break
    case 'spear': r(hx, hy - 12, 1, 18, wood); r(hx - 1, hy - 14, 3, 2, metal); p([[hx, hy - 15]], metal); break
    case 'knife': r(hx, hy - 3, 1, 4, metal); r(hx - 1, hy + 1, 3, 1, '#2a2a2a'); break
    case 'sword': r(hx, hy - 9, 2, 10, metal); r(hx - 1, hy + 1, 4, 1, '#c8a040'); r(hx, hy + 2, 2, 2, '#3a2a20'); break
    case 'staff': r(hx, hy - 9, 1, 14, wood); r(hx - 1, hy - 11, 3, 3, look.aura ?? '#7ad0ff'); break
    case 'book': r(hx - 1, hy, 5, 4, '#7a3a3a'); r(hx, hy + 1, 3, 2, '#f4f1ea'); break
    case 'pan': r(hx, hy + 1, 4, 1, '#2a2a2a'); r(hx + 3, hy - 1, 5, 4, '#3a3a3a'); break
    case 'cake': r(hx - 1, hy - 1, 6, 4, '#f4e0c8'); r(hx - 1, hy - 1, 6, 1, '#ff9ac8'); r(hx + 2, hy - 3, 1, 2, '#e04a4a'); break
    case 'box': r(hx - 1, hy - 1, 6, 5, '#c8a070'); r(hx + 1, hy - 1, 2, 5, '#a88050'); break
    case 'hammer': r(hx, hy - 6, 1, 10, wood); r(hx - 2, hy - 8, 5, 3, '#5a5a62'); break
    case 'wrench': r(hx, hy - 4, 1, 7, metal); r(hx - 1, hy - 6, 1, 2, metal); r(hx + 1, hy - 6, 1, 2, metal); break
    case 'lute': r(hx - 1, hy, 4, 4, '#c8884a'); r(hx + 1, hy - 6, 1, 6, wood); break
    case 'bow': r(hx + 2, hy - 6, 1, 12, wood); p([[hx + 1, hy - 7], [hx + 1, hy + 6]], wood); r(hx, hy - 6, 1, 12, '#e8e8e8'); break
    case 'cane': r(hx, hy - 1, 1, 10, wood); r(hx - 2, hy - 1, 2, 1, wood); break
    case 'shovel': r(hx, hy - 6, 1, 11, wood); r(hx - 1, hy + 5, 3, 3, metal); break
    case 'flag': r(hx, hy - 10, 1, 14, wood); r(hx + 1, hy - 10, 6, 4, '#c83a3a'); r(hx + 1, hy - 8, 6, 1, '#e9c46a'); break
    case 'shield': r(lx - 3, BY, 6, 9, look.aura ? shade(look.aura, -0.25) : '#5a6a8a'); r(lx - 2, BY + 1, 4, 7, look.aura ?? '#8a9ac8'); r(lx - 1, BY + 3, 2, 3, '#f4f1ea'); break
    case 'bomb': r(hx, hy, 4, 4, '#2a2a30'); r(hx + 2, hy - 2, 1, 2, '#8a6a4a'); p([[hx + 3, hy - 3]], '#ffd34a'); break
    case 'whip': r(hx, hy - 1, 1, 3, wood); p([[hx + 1, hy - 2], [hx + 2, hy - 3], [hx + 3, hy - 3], [hx + 4, hy - 2], [hx + 5, hy - 1], [hx + 5, hy]], '#3a2a20'); break
    // —— 小克卡的手持物 ——
    case 'clipboard': r(hx - 1, hy - 2, 5, 6, '#8a5a3a'); r(hx, hy - 1, 3, 4, '#f4f1ea'); p([[hx, hy], [hx + 2, hy], [hx, hy + 2], [hx + 1, hy + 2]], '#8a8a8a'); r(hx + 1, hy - 3, 1, 1, '#c8ccd4'); break
    case 'umbrella': r(hx, hy - 8, 1, 11, '#3a3a40'); r(hx - 4, hy - 10, 9, 2, '#4a7ab0'); r(hx - 3, hy - 11, 7, 1, '#4a7ab0'); p([[hx - 4, hy - 8], [hx + 4, hy - 8]], '#4a7ab0'); p([[hx - 1, hy + 3]], '#3a3a40'); break
    case 'mug': r(hx, hy, 3, 3, '#f4f1ea'); r(hx + 3, hy + 1, 1, 1, '#f4f1ea'); r(hx, hy, 3, 1, '#6a4a2a'); p([[hx + 1, hy - 2], [hx + 2, hy - 3]], 'rgba(255,255,255,0.6)'); break
    case 'baton': r(hx, hy - 5, 1, 7, '#1a1a1a'); r(hx - 1, hy + 1, 3, 1, '#c8ccd4'); break
    case 'saw': r(hx - 1, hy - 1, 3, 4, '#e04a2a'); r(hx + 2, hy - 1, 7, 3, metal); for (let i = 0; i < 7; i += 2) p([[hx + 2 + i, hy - 2]], metal); break
  }
}
