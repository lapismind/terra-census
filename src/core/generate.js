// 人物生成引擎：(版本, 种子, 稀有度, 卡包) → 一张完整的卡。纯函数，浏览器与 Node 通用。
//
// 生成顺序（后一步以前面为条件，避免违和组合）：
//   纪年 → 地区 → 种族 → 年龄 → 职业 → 矿石病 → 寿命 → 六维 → 天赋 → 愿望 → 外观
//
// 标签词表（天赋/愿望的 req/any/no 用）：
//   region:<地区id>  地区自带标签（cold/harsh/city/trade/faith/sea/war/old/rich/industry/knight/family）
//   race:<种族id>    age:<child|youth|adult|elder>   kid（孩童）  elder（老年）
//   job:<职业id>     职业自带标签（poor/labor/mine/forced/fighter/reunion/learned/medic/...）
//   infected（任意感染）  infect:<latent|mid|late>

import { createRng } from './rng.js'
import { REGIONS, REGION_RACES, AGE_BANDS, ERA, regionById, raceById } from '../data/world.js'
import { OCCUPATIONS, PACK_TAG_MODS } from '../data/occupations.js'
import { TALENTS } from '../data/talents.js'
import { WISHES } from '../data/wishes.js'
import { REMARKS } from '../data/remarks.js'
import { CLAWDS, P_CLAWD } from '../data/clawds.js'
import { NAMES } from '../data/names.js'
import { CANON } from '../data/canon.js'
import { packById } from '../data/packs.js'
import { OPERATORS, CANON_PACKS_V2 } from '../data/operators.js'
import { LINES } from '../data/lines.js'
import { packV2ById } from '../data/packs-v2.js'

// 版本：v1 已上线冻结（旧 7 包、37 张精选、精选卡抽愿望）；v2 = 21 个势力包、约 868 张精选、精选卡带胜利台词、N/R 混入精选。
// 两条路径共用 genCommoner，v1 的代码与数据一字不改，靠 src/tools/v1-snapshot.json 回归。
export const GEN_VERSION = 2

const REGION_POP = { ursus: 14, longmen: 8, yan: 14, kazdel: 6, laterano: 5, iberia: 6, columbia: 12, victoria: 12, kjerag: 3, siracusa: 6, kazimierz: 7, sargon: 8, aegir: 1 }
const REGION_CODE = { ursus: 'URS', longmen: 'LGM', yan: 'YAN', kazdel: 'KZD', laterano: 'LTR', iberia: 'IBR', columbia: 'COL', victoria: 'VIC', kjerag: 'KJR', siracusa: 'SRC', kazimierz: 'KZM', sargon: 'SRG', aegir: 'AEG' }
export const STAT_KEYS = ['phys', 'mob', 'endure', 'plan', 'skill', 'arts']
export const STAT_NAMES = { phys: '物理强度', mob: '战场机动', endure: '生理耐受', plan: '战术规划', skill: '战斗技巧', arts: '源石技艺适应性' }

const B32 = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'
function seedTail(seed, n = 6) {
  let s = BigInt(seed)
  let out = ''
  for (let i = 0; i < n; i++) { out = B32[Number(s & 31n)] + out; s >>= 5n }
  return out
}

function matches(entry, tags) {
  if (entry.req && !entry.req.every((t) => tags.has(t))) return false
  if (entry.any && !entry.any.some((t) => tags.has(t))) return false
  if (entry.no && entry.no.some((t) => tags.has(t))) return false
  return true
}
const specificity = (e) => (e.req?.length ?? 0) + (e.any ? 1 : 0)

export function ratingOf(v) {
  if (v >= 90) return '卓越'
  if (v >= 72) return '优良'
  if (v >= 52) return '标准'
  if (v >= 30) return '普通'
  return '缺陷'
}

// v2：N/R 里有这么大概率是精选卡（居民仍占多数，保住「人口普查」的感觉）
export const P_CANON = { N: 0.25, R: 0.35 }

export function generateCard({ seed, rarity, pack = 'all', ver = GEN_VERSION, day = 0 }) {
  const base = { seed: String(seed), rarity, pack, ver, day }
  const low = rarity === 'N' || rarity === 'R'
  if (ver <= 1) {
    if (low) return { ...base, ...genCommoner(seed, rarity, packById[pack] ?? packById.all) }
    return { ...base, ...genCanonV1(seed, rarity, pack) }
  }
  // Claude 包：只出小克卡
  if (pack === 'claude' && CLAWD_POOL[rarity]) {
    const rng = createRng(seed, 10)
    return { ...base, ...clawdCard(rng.pick(CLAWD_POOL[rarity]), seed, rarity, rng) }
  }
  const p = packV2ById[pack] ?? packV2ById.all
  // 小克卡：独立随机流（salt 9），先于其他判定；该稀有度没有小克卡就跳过
  const cl = CLAWD_POOL[rarity]
  if (cl && createRng(seed, 9).chance(P_CLAWD[rarity])) {
    const rng = createRng(seed, 10)
    return { ...base, ...clawdCard(rng.pick(cl), seed, rarity, rng) }
  }
  // 「精选 or 居民」用独立随机流（salt 3），不影响居民本身的生成顺序
  if (low && !createRng(seed, 3).chance(P_CANON[rarity])) return { ...base, ...commonerV2(seed, rarity, genCommoner(seed, rarity, p)) }
  return { ...base, ...genCanonV2(seed, rarity, p.id) }
}

// v2 居民：在 v1 结果上做两处改动，都用独立随机流（salt 7），不动原来的生成顺序：
//  · 卡面那句话从「心愿」换成「一句话」（REMARKS），不再是「希望……」句式；
//  · 天赋少一点：只留第一个，偶尔留两个。
function commonerV2(seed, rarity, c) {
  const rng = createRng(seed, 7)
  const tags = new Set(c.tags)
  const pool = REMARKS.filter((r) => matches(r, tags))
  const entry = rng.weighted(pool, (r) => (specificity(r) ? 1 + specificity(r) * 3 : 0.6) * (r.w ?? 1))
  const keep = rng.chance(rarity === 'R' ? 0.4 : 0.2) ? 2 : 1
  return { ...c, remark: entry.t.replaceAll('{city}', c.city), talents: c.talents.slice(0, keep) }
}

// ———————————————————— 普通人 ————————————————————
// pack：对应版本包表里的条目（regions 决定地区，tag 决定职业加权；都没有就按全境人口）
function genCommoner(seed, rarity, pack) {
  const rng = createRng(seed, 1)
  const year = rng.int(ERA.min, ERA.max)

  // 地区：卡包有指定就按卡包，否则按人口
  const regionPool = pack.regions ? REGIONS.filter((r) => pack.regions[r.id]) : REGIONS
  const region = rng.weighted(regionPool, (r) => (pack.regions ? pack.regions[r.id] : REGION_POP[r.id]))
  const city = rng.pick(region.city)

  const raceId = rng.weighted(Object.entries(REGION_RACES[region.id]), ([, w]) => w)[0]
  const race = raceById[raceId]

  const band = rng.weighted(AGE_BANDS)
  const age = rng.int(band.min, band.max)

  const tags = new Set([`region:${region.id}`, ...region.tags, `race:${race.id}`, `age:${band.id}`])
  if (band.id === 'child') tags.add('kid')
  if (band.id === 'elder') tags.add('elder')

  // 职业
  const tagMods = PACK_TAG_MODS[pack.tag] ?? {}
  const jobs = OCCUPATIONS.filter(
    (o) => o.ages.includes(band.id) && (!o.regions || o.regions.includes(region.id)) && (!o.era || (year >= o.era[0] && year <= o.era[1])),
  )
  const job = rng.weighted(jobs, (o) => {
    let w = (o.weight ?? 1) * (o.mods?.[region.id] ?? 1)
    for (const t of o.tags) if (tagMods[t]) w *= tagMods[t]
    return w
  })
  tags.add(`job:${job.id}`)
  for (const t of job.tags) tags.add(t)

  // 矿石病
  let p = region.infection * (job.infect ?? 1) * ({ child: 0.6, youth: 0.9, adult: 1, elder: 1.3 }[band.id])
  if (race.id === 'aegir') p *= 0.1
  if (race.id === 'sankta') p *= 0.3
  p = Math.min(0.95, p)
  let infection = 'none'
  if (rng.chance(p)) {
    const harsh = job.tags.includes('forced') || job.tags.includes('reunion')
    infection = rng.weighted(
      [{ s: 'latent', w: harsh ? 25 : 50 }, { s: 'mid', w: 32 }, { s: 'late', w: harsh ? 30 : 16 }],
      (x) => x.w,
    ).s
    tags.add('infected')
    tags.add(`infect:${infection}`)
  }

  // 寿命
  const expect = Math.round(race.life + rng.gauss(0, 7))
  let remain = Math.max(1, expect - age)
  if (infection === 'latent') remain = Math.min(remain, rng.int(6, 25))
  if (infection === 'mid') remain = Math.min(remain, rng.int(2, 10))
  if (infection === 'late') remain = Math.min(remain, rng.int(0, 3))

  // 六维
  const ageMod = {
    child: { phys: -18, skill: -18, plan: -12, mob: 6, endure: -6 },
    youth: { mob: 6 },
    adult: {},
    elder: { phys: -12, mob: -14, endure: -6, plan: 8 },
  }[band.id]
  const infMod = { none: {}, latent: { arts: 10 }, mid: { arts: 16, endure: -10 }, late: { arts: 24, endure: -22, phys: -8 } }[infection]
  const stats = {}
  for (const k of STAT_KEYS) {
    let v = 38 + (job.stat?.[k] ?? 0) + (ageMod[k] ?? 0) + (infMod[k] ?? 0) + rng.gauss(0, 10)
    if (rarity === 'R') v += 7
    if (race.id === 'sarkaz' && k === 'arts') v += 6
    stats[k] = Math.round(Math.max(4, Math.min(96, v)))
  }

  // 天赋
  const pickTalent = (tier, taken) => {
    const pool = TALENTS.filter((t) => t.tier === tier && !taken.includes(t.name) && matches(t, tags))
    return rng.weighted(pool, (t) => 1 + specificity(t) * 2.5)
  }
  const talents = []
  if (rarity === 'R') talents.push(pickTalent('R', []))
  const t1 = pickTalent('N', talents.map((t) => t?.name))
  if (t1) talents.push(t1)
  if (rarity === 'N' ? rng.chance(0.3) : rng.chance(0.5)) {
    const t2 = pickTalent('N', talents.map((t) => t?.name))
    if (t2) talents.push(t2)
  }

  // 愿望
  const wishPool = WISHES.filter((w) => matches(w, tags) && (!w.era || (year >= w.era[0] && year <= w.era[1])))
  const toneW = { dark: 1, warm: 1, funny: 1.15, plain: 0.8 }
  // 通用愿望（无条件）权重压低，让有条件的、更贴合这个人的愿望优先
  const wishEntry = rng.weighted(wishPool, (w) => (specificity(w) ? 1 + specificity(w) * 3 : 0.45) * toneW[w.tone] * (w.w ?? 1))
  const wish = { t: wishEntry.t.replaceAll('{city}', city), tone: wishEntry.tone }

  // 名字
  const style = race.id === 'sarkaz' && region.id === 'kazdel' ? 'sarkaz' : region.names
  const nm = NAMES[style]
  let g = rng.pick(nm.given)
  let f = rng.pick(nm.family)
  if (g.endsWith('*')) {
    g = g.slice(0, -1)
    for (const [from, to] of nm.feminize ?? []) if (f.endsWith(from)) f = f.slice(0, -from.length) + to
  }
  const name = nm.format.replace('given', g).replace('family', f)

  // 外观
  const look = {
    hair: rng.pick(race.hair),
    cloth: rng.pick(CLOTH[region.id] ?? CLOTH.default),
    body: rng.pick(BODY),
    ...JOB_LOOK[job.id],
    crystals: { none: 0, latent: 1, mid: 3, late: 6 }[infection],
    crystalSeed: rng.int(0, 9999),
  }

  return {
    kind: 'commoner',
    name,
    race: { id: race.id, name: race.name },
    region: { id: region.id, name: region.name },
    city,
    year,
    age,
    ageBand: band.id,
    job: { id: job.id, name: job.name },
    infection,
    life: { remain, total: age + remain },
    stats,
    talents: talents.filter(Boolean).map((t) => ({ tier: t.tier, name: t.name, desc: t.desc })),
    wish,
    look,
    features: race.features,
    bg: region.bg,
    serial: `${year}·${REGION_CODE[region.id]}·${seedTail(seed)}`,
    tags: [...tags],
  }
}

const BODY = ['#d97757', '#d4704f', '#dd7d5c', '#cf6a48']
const CLOTH = {
  ursus: ['#5a5f6e', '#7a4a3a', '#3e4a5a'],
  longmen: ['#3a6a7a', '#7a3a4a', '#5a5a6a'],
  yan: ['#7a3a3a', '#3a5a4a', '#6a5a3a'],
  kazdel: ['#4a3a3a', '#5a4a3a', '#3a3a3a'],
  laterano: ['#e8e0d0', '#c8b48a', '#8a9ac8'],
  iberia: ['#3a4a5a', '#5a4a3a', '#2a3a4a'],
  columbia: ['#3a5a8a', '#8a6a3a', '#5a5a5a'],
  victoria: ['#3a3a5a', '#5a3a3a', '#4a4a3a'],
  kjerag: ['#a83a3a', '#e8d8b0', '#3a5a8a'],
  siracusa: ['#2a2a2a', '#5a2a2a', '#3a3a4a'],
  kazimierz: ['#8a8a9a', '#c8a85a', '#3a4a6a'],
  sargon: ['#c8a86a', '#8a5a3a', '#3a6a5a'],
  aegir: ['#2a3a5a', '#4a6a8a', '#e8e8f0'],
  default: ['#5a5a6a'],
}
const JOB_LOOK = {
  miner: { acc: 'helmet', hold: 'pick' },
  forced_miner: { acc: 'none', hold: 'pick' },
  fisher: { acc: 'hat', hold: 'rod' },
  farmer: { acc: 'straw', hold: 'none' },
  herder: { acc: 'straw', hold: 'staff' },
  soldier: { acc: 'helmet', hold: 'gun' },
  guard: { acc: 'helmet', hold: 'spear' },
  mercenary: { acc: 'hood', hold: 'knife' },
  reunion: { acc: 'mask', hold: 'knife' },
  deserter: { acc: 'hood', hold: 'none' },
  hunter: { acc: 'hood', hold: 'bow' },
  nun: { acc: 'veil', hold: 'book' },
  monk: { acc: 'none', hold: 'staff' },
  choir_kid: { acc: 'none', hold: 'book' },
  doctor: { acc: 'glasses', hold: 'none' },
  scholar: { acc: 'glasses', hold: 'book' },
  teacher: { acc: 'glasses', hold: 'book' },
  clerk: { acc: 'glasses', hold: 'none' },
  cook: { acc: 'chef', hold: 'pan' },
  baker: { acc: 'chef', hold: 'none' },
  dessert: { acc: 'chef', hold: 'cake' },
  courier: { acc: 'cap', hold: 'box' },
  porter: { acc: 'cap', hold: 'box' },
  smith: { acc: 'none', hold: 'hammer' },
  engineer: { acc: 'goggles', hold: 'wrench' },
  deep_engineer: { acc: 'goggles', hold: 'wrench' },
  driver: { acc: 'goggles', hold: 'none' },
  gunsmith: { acc: 'goggles', hold: 'gun' },
  musician: { acc: 'hat', hold: 'lute' },
  reporter: { acc: 'cap', hold: 'none' },
  mafia: { acc: 'fedora', hold: 'gun' },
  bartender: { acc: 'none', hold: 'none' },
  knight_squire: { acc: 'helmet', hold: 'spear' },
  caravan: { acc: 'hood', hold: 'sword' },
  noble_heir: { acc: 'tophat', hold: 'none' },
  merchant_heir: { acc: 'tophat', hold: 'none' },
  trader: { acc: 'hat', hold: 'none' },
  smuggler: { acc: 'hood', hold: 'box' },
  retired: { acc: 'none', hold: 'cane' },
  gravedigger: { acc: 'hat', hold: 'shovel' },
  scavenger: { acc: 'hood', hold: 'none' },
  refugee: { acc: 'hood', hold: 'none' },
  camp_kid: { acc: 'none', hold: 'none' },
  street_kid: { acc: 'cap', hold: 'none' },
  thief: { acc: 'hood', hold: 'none' },
  arena_fan: { acc: 'none', hold: 'flag' },
}

// ———————————————————— 精选卡 ————————————————————
export function canonPool(rarity, packId) {
  const all = CANON.filter((c) => c.rarity === rarity)
  if (packId === 'all') return all
  const inPack = all.filter((c) => c.packs.includes(packId))
  return inPack.length ? inPack : all
}

// v1 精选卡：已冻结，一字不改（含 rng.pick(c.wishes)，它影响后面的 crystalSeed）
function genCanonV1(seed, rarity, packId) {
  const rng = createRng(seed, 2)
  const pool = canonPool(rarity, packId)
  // 地区包：本包角色权重 ×4，其他角色仍可能出现
  const c = rng.weighted(pool, (x) => (packId !== 'all' && x.packs.includes(packId) ? 4 : 1))
  const race = raceById[c.race]
  return {
    kind: 'canon',
    canonId: c.id,
    name: c.name,
    race: { id: race.id, name: race.name },
    region: { id: null, name: c.origin },
    faction: c.faction,
    status: c.status,
    infection: c.infection,
    stats: c.stats,
    talents: c.talents.map((name) => ({ tier: rarity, name, desc: '' })),
    wish: { t: rng.pick(c.wishes), tone: 'canon' },
    look: { body: BODY[0], cloth: '#2a2a32', crystals: c.infection === 'late' ? 4 : c.infection === 'infected' ? 2 : 0, crystalSeed: rng.int(0, 9999), ...c.look },
    features: c.look.fallen ? { ...race.features, halo: 'broken', wings: 'dark' } : race.features,
    bg: c.bg,
    serial: `${rarity}·${c.id.toUpperCase()}·${seedTail(seed, 4)}`,
  }
}

// ———————————————————— 精选卡 v2 ————————————————————
// 卡池 = 旧 CANON（包归属改读 CANON_PACKS_V2）+ OPERATORS（干员与剧情人物）。顺序固定、只追加。
export const CANON_V2 = [
  ...CANON.map((c) => ({ ...c, packs: CANON_PACKS_V2[c.id] ?? [] })),
  ...OPERATORS,
]
const POOL_V2 = {}
for (const c of CANON_V2) (POOL_V2[c.rarity] ??= []).push(c)

// 返回 { pool, fallback }：本包在该稀有度没人时回退到全池（fallback=true，供采样统计）
export function canonPoolV2(rarity, packId) {
  const all = POOL_V2[rarity] ?? []
  if (packId === 'all') return { pool: all, fallback: false }
  const inPack = all.filter((c) => c.packs.includes(packId))
  return inPack.length ? { pool: inPack, fallback: false } : { pool: all, fallback: true }
}

function genCanonV2(seed, rarity, packId) {
  const rng = createRng(seed, 4)
  const { pool } = canonPoolV2(rarity, packId)
  const c = rng.weighted(pool, (x) => (packId !== 'all' && x.packs.includes(packId) ? 4 : 1))
  return canonCard(c, seed, rarity, rng)
}

// 由精选条目构造卡面（v2）。图鉴的剪影展示卡也用它，免得循环试种子。
export function canonCard(c, seed, rarity = c.rarity, rng = createRng(seed, 4)) {
  const race = raceById[c.race] ?? raceById.unknown
  return {
    kind: 'canon',
    canonId: c.id,
    canonKind: c.kind ?? null, // operator 干员 / npc 剧情人物；旧 37 条无此字段
    charId: c.charId ?? null,
    name: c.name,
    race: { id: race.id, name: race.name },
    region: { id: null, name: c.origin },
    faction: c.faction,
    status: c.status,
    infection: c.infection,
    stats: c.stats,
    talents: c.talents.map((name) => ({ tier: rarity, name, desc: '' })),
    line: LINES[c.id] ?? null,
    look: { body: BODY[0], cloth: '#2a2a32', crystals: c.infection === 'late' ? 4 : c.infection === 'infected' ? 2 : 0, crystalSeed: rng.int(0, 9999), ...c.look },
    features: c.look.fallen ? { ...race.features, halo: 'broken', wings: 'dark' } : race.features,
    bg: c.bg,
    serial: `${rarity}·${c.id.toUpperCase()}·${seedTail(seed, 4)}`,
  }
}

// ———————————————————— 小克卡 ————————————————————
const CLAWD_POOL = {}
for (const c of CLAWDS) (CLAWD_POOL[c.rarity] ??= []).push(c)
export { CLAWDS }

// 小克卡：沿用精选卡结构，种族写「小克」，台词与额外部件来自条目本身
export function clawdCard(c, seed, rarity = c.rarity, rng = createRng(seed, 10)) {
  const card = canonCard(c, seed, rarity, rng)
  return {
    ...card,
    canonKind: 'clawd',
    race: { id: 'clawd', name: '小克' },
    line: c.line,
    features: c.features ?? {},
    look: { ...card.look, crystals: 0 },
  }
}

export { regionById }
