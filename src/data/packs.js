// 卡包与等级。regions：该包抽普通人时的地区权重（不写=全境按人口）；tag：职业加权键（见 occupations.js PACK_TAG_MODS）
import { PACKS_V2, packV2ById } from './packs-v2.js'

// 生成器 v1 的卡包表（已冻结）：v1 旧卡的 pack 下标按它解释，只追加不改。
export const PACKS = [
  { id: 'all', name: '泰拉包', sub: '从泰拉任意角落随机普查居民', level: 1, color: '#b0503a' },
  { id: 'slum', name: '龙门贫民窟包', sub: '下城区的霓虹灯照不到的地方', level: 3, color: '#e05a6a', regions: { longmen: 1 }, tag: 'slum' },
  { id: 'scorched', name: '卡兹戴尔焦土包', sub: '萨卡兹的故乡，永不熄灭的战火', level: 5, color: '#b04a3a', regions: { kazdel: 1 }, tag: 'scorched' },
  { id: 'sweets', name: '拉特兰甜品包', sub: '甜点、铳械与光环', level: 8, color: '#f2b84a', regions: { laterano: 1 }, tag: 'sweets' },
  { id: 'tundra', name: '乌萨斯冻原包', sub: '寒风、矿场与燃烧的城市', level: 11, color: '#8fb8d8', regions: { ursus: 1 }, tag: 'tundra' },
  { id: 'knight', name: '骑士竞技包', sub: '卡西米尔与维多利亚的旗帜之下', level: 14, color: '#c9a86a', regions: { kazimierz: 3, victoria: 2 }, tag: 'knight' },
  { id: 'deep', name: '阿戈尔深海包', sub: '海面之下，以及海岸之上', level: 18, color: '#4a7ab0', regions: { aegir: 2, iberia: 3 }, tag: 'deep' },
]
export const packById = Object.fromEntries(PACKS.map((p) => [p.id, p]))

// 货架：主题 × 张数。张数只决定这一包抽几张，不写进卡的数据，可以随时调整。
// 主题取生成器 v2 的包表 PACKS_V2（新开的包都是 v2）。PACKS 只留给 v1 旧卡还原用。
// 大多数是单张；多张包有保底（guarantee：至少一张该稀有度）。货架按解锁等级排。
const MULTI = { longmen: 3, laterano: 3, victoria: 3 } // 少数热门势力另上 ×3
export const OFFERS = [
  { theme: 'all', size: 1 },
  { theme: 'all', size: 5, guarantee: 'R' },
  { theme: 'all', size: 10, guarantee: 'SR' },
  ...PACKS_V2.filter((p) => p.id !== 'all')
    .sort((a, b) => a.level - b.level)
    .flatMap((p) => [{ theme: p.id, size: 1 }, ...(MULTI[p.id] ? [{ theme: p.id, size: MULTI[p.id], guarantee: 'R' }] : [])]),
].map((o) => ({ ...o, id: `${o.theme}-${o.size}`, pack: packV2ById[o.theme] }))
export const offerById = Object.fromEntries(OFFERS.map((o) => [o.id, o]))

export const RARITIES = ['N', 'R', 'SR', 'SSR', 'UR']
export const RARITY_XP = { N: 1, R: 3, SR: 12, SSR: 40, UR: 120 }
export const MAX_LEVEL = 30 // 概率曲线与卡包解锁到 30 级为止；等级本身不封顶

// 升到 lv+1 所需的累计经验
// 经验曲线（数值模拟见 src/tools/economy.mjs）：
// 升到第 L 级要的经验 = 4 张卡 × 该等级每张卡的期望经验 × (0.6 + 0.045·L)。
// 「4 张」约等于每级送的包（2 个 ×1 + 平摊的 ×5、×10）。系数 <1 时越开包越多，约 9 级后 >1、慢慢入不敷出，
// 新号一口气大约开 170 个包、20 分钟到 40 级上下，然后靠公招续上。
const XP_CURVE = { cards: 4, m0: 0.6, k: 0.045 }
const expPerCard = (lv) => { const o = oddsForLevel(lv); return RARITIES.reduce((a, r) => a + o[r] * RARITY_XP[r], 0) }
const XP_CUM = [0, 0] // XP_CUM[L] = 升到 L 级的累计经验
export function xpForLevel(lv) {
  if (lv <= 1) return 0
  while (XP_CUM.length <= lv) {
    const L = XP_CUM.length
    XP_CUM.push(XP_CUM[L - 1] + Math.round(XP_CURVE.cards * expPerCard(L) * (XP_CURVE.m0 + XP_CURVE.k * L)))
  }
  return XP_CUM[lv]
}
export function levelFromXp(xp) {
  let lv = 1
  while (xp >= xpForLevel(lv + 1)) lv++
  return lv
}

// 每级的稀有度权重：Lv1 → Lv30 线性插值
const ODDS_LO = { N: 70, R: 25, SR: 4.2, SSR: 0.75, UR: 0.05 }
const ODDS_HI = { N: 46, R: 36, SR: 13, SSR: 4.2, UR: 0.8 }
export function oddsForLevel(lv) {
  const t = (Math.min(lv, MAX_LEVEL) - 1) / (MAX_LEVEL - 1)
  const o = {}
  let sum = 0
  for (const r of RARITIES) { o[r] = ODDS_LO[r] + (ODDS_HI[r] - ODDS_LO[r]) * t; sum += o[r] }
  for (const r of RARITIES) o[r] /= sum
  return o
}
