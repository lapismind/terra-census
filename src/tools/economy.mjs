// 数值设计模拟：开包 → 经验 → 升级送包 → 包开完卡住 → 等公招。
// 用法：node src/tools/economy.mjs        （对比几套参数，打印表格）
// 只模拟「稀有度 → 经验」这条线，卡面内容无关。概率用正式的 oddsForLevel。
import { oddsForLevel, RARITIES, RARITY_XP as XP_LIVE, xpForLevel } from '../data/packs.js'
import { STARTER_PACKS } from '../stores/game.js'
import { SLOTS, SHELF_MS } from '../data/shelf.js'
import { PACKS_V2 } from '../data/packs-v2.js'

const FACTION_LEVELS = PACKS_V2.filter((p) => p.id !== 'all').map((p) => p.level)

// 一次开包要花的时间（秒）：拉拉链 + 每张掀开 + SR 以上的全屏登场
const secs = (cards) => 3 + cards.length * 2.5 + cards.filter((r) => RARITIES.indexOf(r) >= 2).length * 4

function roll(level, size, guarantee) {
  const odds = oddsForLevel(level)
  const out = []
  for (let i = 0; i < size; i++) {
    let x = Math.random(), r = 'N'
    for (const k of RARITIES) { x -= odds[k]; if (x < 0) { r = k; break } }
    out.push(r)
  }
  if (guarantee && out.every((r) => RARITIES.indexOf(r) < RARITIES.indexOf(guarantee))) out[0] = guarantee
  return out
}

function simulate(D, hours = 8) {
  let xp = 0, level = 1, t = 0, cards = 0, opened = 0
  const inv = [] // [size, guarantee]
  const push = (n, size, g) => { for (let i = 0; i < n; i++) inv.push([size, g]) }
  for (const [n, size, g] of D.starter) push(n, size, g)
  const levelOf = (x) => { let l = level; while (x >= D.xpFor(l + 1)) l++; return l }
  let stall = null
  const milestones = {}
  const open = ([size, g]) => {
    const rs = roll(level, size, g)
    t += secs(rs); cards += rs.length; opened++
    for (const r of rs) xp += (D.xp ?? XP_LIVE)[r]
    const nl = levelOf(xp)
    for (let L = level + 1; L <= nl; L++) {
      for (const [every, n, size2, g2] of D.perLevel) if (L % every === 0) push(n, size2, g2)
      if (D.factionGift) push(FACTION_LEVELS.filter((x) => x === L).length, 1, null)
      for (const m of [10, 20, 30, 50, 100, 200]) if (L >= m && milestones[m] == null) milestones[m] = t
    }
    level = nl
  }
  // 阶段一：把手上的包开完
  while (inv.length) open(inv.shift())
  stall = { min: t / 60, level, cards, opened }
  // 阶段二：等公招。每 D.recruit.every 分钟刷新一批，到点就把这一批和升级送的包都开掉
  let next = Math.ceil(t / 60 / D.recruit.every) * D.recruit.every * 60
  let waits = 0
  while (t < hours * 3600) {
    if (t < next) { waits += next - t; t = next }
    for (const [size, g] of D.recruit.slots) inv.push([size, g])
    while (inv.length) open(inv.shift())
    next += D.recruit.every * 60
  }
  return { stall, endLevel: level, milestones, idleShare: waits / (hours * 3600), cards }
}

const avg = (D, runs = 40) => {
  const rs = Array.from({ length: runs }, () => simulate(D))
  const mean = (f) => rs.reduce((a, r) => a + f(r), 0) / rs.length
  const ms = (m) => { const v = rs.map((r) => r.milestones[m]).filter((x) => x != null); return v.length === rs.length ? (v.reduce((a, b) => a + b, 0) / v.length / 60).toFixed(0) : '—' }
  return {
    卡住时分钟: mean((r) => r.stall.min).toFixed(0),
    卡住时等级: mean((r) => r.stall.level).toFixed(1),
    卡住前开包数: mean((r) => r.stall.opened).toFixed(0),
    '8小时后等级': mean((r) => r.endLevel).toFixed(0),
    'Lv30(分)': ms(30), 'Lv50(分)': ms(50), 'Lv100(分)': ms(100),
    等待占比: (mean((r) => r.idleShare) * 100).toFixed(0) + '%',
  }
}

// ———— 参数方案 ————
const curveNow = (L) => (L <= 1 ? 0 : L <= 30 ? Math.round(12 * (L - 1) ** 1.6) : Math.round(12 * 29 ** 1.6) + (L - 30) * 40)
// 每级所需经验 = a + b·L（线性增长），累计值
const linear = (a, b) => (L) => { let s = 0; for (let l = 2; l <= L; l++) s += a + b * l; return s }

// 按「升级送的包大约能给多少经验」定每级所需：cost(L) = 3 张 × 当前每张期望经验 × m(L)
// m(L) 从 m0 开始每级 +k：前期 m<1，越开越多（痛快）；过了平衡点 m>1，慢慢入不敷出，最后卡住等公招
const EXP = (L) => { const o = oddsForLevel(L); return RARITIES.reduce((a, r) => a + o[r] * XP_LIVE[r], 0) }
const ratio = (m0, k) => (L) => { let s = 0; for (let l = 2; l <= L; l++) s += 3 * EXP(l) * (m0 + k * l); return Math.round(s) }

const NOW = {
  name: '现状', xpFor: curveNow, factionGift: true,
  starter: [[10, 1, null], [1, 5, 'R']],
  perLevel: [[1, 1, 1, null], [5, 1, 5, 'R'], [10, 1, 10, 'SR']],
  recruit: { every: 15, slots: [[1, 'R'], [1, 'R'], [3, 'SR']] },
}
const RECRUIT5 = { every: 6, slots: [[1, null], [1, null], [1, 'R'], [1, 'R'], [3, 'SR']] }
// 正式参数：直接读游戏里的曲线、开局礼包、公招
const LIVE = {
  name: '★ 正式参数', xpFor: xpForLevel, factionGift: true,
  starter: Object.entries(STARTER_PACKS).map(([id, n]) => { const size = +id.split('-').pop(); return [n, size, size === 5 ? 'R' : size === 10 ? 'SR' : null] }),
  perLevel: [[1, 2, 1, null], [5, 1, 5, 'R'], [10, 1, 10, 'SR']],
  recruit: { every: SHELF_MS / 60000, slots: SLOTS.map((s) => [s.size, s.guarantee]) },
}
const plans = [
  LIVE,
  NOW,
  { ...NOW, name: '现状 + 公招5格/6分', recruit: RECRUIT5 },
  { ...NOW, name: 'B 线性 6+1.2L', xpFor: linear(6, 1.2), recruit: RECRUIT5 },
  { ...NOW, name: 'C 线性 8+1.5L', xpFor: linear(8, 1.5), recruit: RECRUIT5 },
  { ...NOW, name: 'D 线性 10+1.0L，开局30', xpFor: linear(10, 1.0), starter: [[20, 1, null], [2, 5, 'R']], recruit: RECRUIT5 },
  { ...NOW, name: 'E 线性 6+1.5L，开局30', xpFor: linear(6, 1.5), starter: [[20, 1, null], [2, 5, 'R']], recruit: RECRUIT5 },
  { ...NOW, name: 'F 比例 0.8+0.02L', xpFor: ratio(0.8, 0.02), recruit: RECRUIT5 },
  { ...NOW, name: 'G 比例 0.9+0.015L', xpFor: ratio(0.9, 0.015), recruit: RECRUIT5 },
  { ...NOW, name: 'H 比例 0.95+0.01L', xpFor: ratio(0.95, 0.01), recruit: RECRUIT5 },
  { ...NOW, name: 'I 比例 1.0+0.008L', xpFor: ratio(1.0, 0.008), recruit: RECRUIT5 },
]
if (process.argv[1]?.endsWith('economy.mjs')) {
  console.table(Object.fromEntries(plans.map((p) => [p.name, avg(p)])))
}
export { simulate, avg, linear, ratio, EXP }
