// 采样验证：一次生成大量人物，统计分布、找出违和组合，并打印几张样例供人工过目。
// 包含：v1 快照回归、生成器 v2 统计（精选命中率、空池回退、台词覆盖、分享码往返）、v1 居民分布。
// 用法：npm run sample [-- 数量]
import { generateCard, canonPoolV2, canonCard, CANON_V2, P_CANON, GEN_VERSION } from '../core/generate.js'
import { randomSeed } from '../core/rng.js'
import { PACKS, RARITIES } from '../data/packs.js'
import { PACKS_V2 } from '../data/packs-v2.js'
import { WISHES } from '../data/wishes.js'
import { TALENTS } from '../data/talents.js'
import { CANON } from '../data/canon.js'
import { encodeCard, decodeCard } from '../core/sharecode.js'
import { checkV1Snapshot } from './v1-snapshot.mjs'

const N = Number(process.argv[2] ?? 20000)
const count = (m, k) => m.set(k, (m.get(k) ?? 0) + 1)
const pct = (a, b) => ((100 * a) / b).toFixed(1) + '%'
const problems = []

// ———————— v1 快照回归：旧卡必须逐字不变 ————————
const snap = checkV1Snapshot()
problems.push(...snap.bad)

// ———————— v1 居民分布（与 v0.1 相同的统计） ————————
const byRegionInfect = new Map()
const byRegion = new Map()
const wishHits = new Map()
const talentHits = new Map()
const jobHits = new Map()
const samples = []

for (let i = 0; i < N; i++) {
  const pack = PACKS[i % PACKS.length].id
  const rarity = Math.random() < 0.7 ? 'N' : 'R'
  let c
  try {
    c = generateCard({ seed: randomSeed(), rarity, pack, ver: 1 })
  } catch (e) {
    problems.push(`生成失败 pack=${pack} rarity=${rarity}: ${e.message}`)
    continue
  }
  count(byRegion, c.region.name)
  if (c.infection !== 'none') count(byRegionInfect, c.region.name)
  count(wishHits, c.wish.t.replace(/在.+?的屋顶/, '在{city}的屋顶'))
  for (const t of c.talents) count(talentHits, t.name)
  count(jobHits, c.job.name)
  if (c.talents.length === 0) problems.push(`无天赋：${c.name} ${c.job.name}`)
  if (c.ageBand === 'child' && /佣兵|征召兵|整合运动/.test(c.job.name)) problems.push(`童兵：${c.name} ${c.job.name}`)
  if (c.life.remain < 0) problems.push(`寿命为负：${c.name}`)
  if (samples.length < 8 && i % 997 === 0) samples.push(c)
}

// v1 精选卡：每张都能在每个旧包生成
for (const k of CANON) {
  for (const p of PACKS) {
    try { generateCard({ seed: randomSeed(), rarity: k.rarity, pack: p.id, ver: 1 }) } catch (e) { problems.push(`精选卡失败 ${k.id}/${p.id}: ${e.message}`) }
  }
}

// ———————— 生成器 v2 ————————
const v2 = { hit: { N: 0, R: 0 }, low: { N: 0, R: 0 }, canon: 0, withLine: 0, opNoLine: 0, byKind: new Map(), seen: new Set() }
const v2samples = []
for (let i = 0; i < N; i++) {
  const pack = PACKS_V2[i % PACKS_V2.length].id
  const rarity = RARITIES[i % 5]
  let c
  try {
    c = generateCard({ seed: randomSeed(), rarity, pack, ver: 2 })
  } catch (e) {
    problems.push(`v2 生成失败 pack=${pack} rarity=${rarity}: ${e.message}`)
    continue
  }
  if (c.ver !== 2) problems.push(`v2 卡的 ver 不是 2：${c.ver}`)
  if (rarity === 'N' || rarity === 'R') {
    v2.low[rarity]++
    if (c.kind === 'canon') v2.hit[rarity]++
  }
  if (c.kind === 'canon') {
    v2.canon++
    v2.seen.add(c.canonId)
    count(v2.byKind, c.canonKind ?? '旧精选')
    if (c.line) v2.withLine++
    if (c.wish) problems.push(`v2 精选卡带了愿望：${c.canonId}`)
    if (c.canonKind === 'operator' && !c.line) v2.opNoLine++
    if (!c.race?.name) problems.push(`v2 种族缺失：${c.canonId}`)
    if (v2samples.length < 6 && i % 1499 === 0) v2samples.push(c)
  } else {
    if (!c.wish) problems.push(`v2 居民缺愿望：${c.name}`)
    if (c.talents.length === 0) problems.push(`v2 居民无天赋：${c.name} ${c.job.name}`)
    if (c.ageBand === 'child' && /佣兵|征召兵|整合运动/.test(c.job.name)) problems.push(`v2 童兵：${c.name} ${c.job.name}`)
    if (c.life.remain < 0) problems.push(`v2 寿命为负：${c.name}`)
  }
}
// 每个条目都能构造成卡；台词不超过卡面预算（76 字）
for (const e of CANON_V2) {
  try {
    const c = canonCard(e, '1')
    if (c.line && c.line.length > 76) problems.push(`台词超过 76 字：${e.id}（${c.line.length}）`)
  } catch (err) { problems.push(`v2 条目无法成卡 ${e.id}: ${err.message}`) }
}
const ids = new Set()
for (const e of CANON_V2) { if (ids.has(e.id)) problems.push(`精选 id 重复：${e.id}`); ids.add(e.id) }
// 各包空池回退：该包在该稀有度没有本包角色，回退全池（不算问题，只统计）
const fallbacks = []
for (const p of PACKS_V2) for (const r of RARITIES) if (canonPoolV2(r, p.id).fallback) fallbacks.push(`${p.name}/${r}`)
// 分享码往返：v1 与 v2 的每个包
for (const [ver, packs] of [[1, PACKS], [2, PACKS_V2]]) {
  for (const p of packs) {
    const ref = { ver, pack: p.id, rarity: 'SR', day: 335, seed: randomSeed().toString() }
    const back = decodeCard(encodeCard(ref))
    if (!back || JSON.stringify(back) !== JSON.stringify(ref)) problems.push(`分享码往返失败 v${ver}/${p.id}`)
  }
}
if (v2.opNoLine) problems.push(`有 ${v2.opNoLine} 张干员卡没有台词`)

// ———————— 输出 ————————
console.log(`\n== v1 快照回归 ==\n  ${snap.total} 条，不一致 ${snap.bad.length} 条`)

console.log(`\n== 生成器 v${GEN_VERSION} 采样 ${N} 张（${PACKS_V2.length} 包 × 5 稀有度轮转）==`)
for (const r of ['N', 'R']) console.log(`  ${r} 精选命中 ${pct(v2.hit[r], v2.low[r])}（设定 ${P_CANON[r] * 100}%）`)
console.log(`  精选卡 ${v2.canon} 张，抽到不同角色 ${v2.seen.size}/${CANON_V2.length}；构成：${[...v2.byKind].map(([k, n]) => `${k} ${n}`).join('，')}`)
console.log(`  台词覆盖 ${pct(v2.withLine, v2.canon)}（剧情人物无台词）；干员缺台词 ${v2.opNoLine} 张`)
console.log(`  空池回退 ${fallbacks.length} 处：${fallbacks.join('、') || '无'}`)
for (const c of v2samples) console.log(`  [${c.rarity}] ${c.name}｜${c.race.name}｜${c.region.name}｜${c.faction}｜${c.line ?? '（无台词）'}`)

console.log(`\n== v1 居民采样 ${N} 人 ==\n`)
console.log('地区 / 感染率：')
for (const [r, n] of [...byRegion].sort((a, b) => b[1] - a[1])) console.log(`  ${r.padEnd(6, '　')} ${String(n).padStart(6)}  感染 ${pct(byRegionInfect.get(r) ?? 0, n)}`)

const unusedWish = WISHES.filter((w) => ![...wishHits.keys()].some((k) => k === w.t || k === w.t.replace('{city}', '{city}')))
console.log(`\n愿望命中：${wishHits.size}/${WISHES.length} 条被抽到；从未出现 ${unusedWish.length} 条`)
for (const w of unusedWish) console.log('  · 未出现：', w.t)
console.log('最常见愿望 Top 8：')
for (const [t, n] of [...wishHits].sort((a, b) => b[1] - a[1]).slice(0, 8)) console.log(`  ${pct(n, N).padStart(6)} ${t}`)

const unusedTal = TALENTS.filter((t) => !talentHits.has(t.name))
console.log(`\n天赋：从未出现 ${unusedTal.length} 条`, unusedTal.map((t) => t.name).join('、'))
console.log('最常见职业 Top 8：', [...jobHits].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([j, n]) => `${j} ${pct(n, N)}`).join('，'))

console.log('\n== 样例 ==')
for (const c of samples) {
  console.log(`\n[${c.rarity}] ${c.name}｜${c.race.name}｜${c.region.name}·${c.city}｜${c.year}年 ${c.age}岁｜${c.job.name}｜${c.infection}｜余寿 ${c.life.remain}年`)
  console.log(`  天赋：${c.talents.map((t) => `[${t.tier} ${t.name}]`).join(' ')}`)
  console.log(`  愿望：${c.wish.t}`)
}

console.log(`\n问题 ${problems.length} 条`)
for (const p of problems.slice(0, 30)) console.log('  ✗', p)
process.exit(problems.length ? 1 : 0)
