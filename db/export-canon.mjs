// 生成给生成器 v2 用的三份数据文件（勿手改）：
//   src/data/operators.js   新增精选卡（干员 + NPC）+ 旧 canon 在 v2 包体系下的归属
//   src/data/lines.js       胜利台词（仅干员；NPC 暂无）
//   src/data/packs-v2.js    势力包（一个势力一个「X包」）
// 顺序约定：db/canon-manifest.json 的 order 就是 OPERATORS 的数组顺序。首次运行按 id 排序写入；
// 之后新增的条目只会追加在末尾，已有条目的位置永不改变（生成器按顺序取卡，顺序变了旧码就变）。
// 人工调整：manifest.overrides[id] = { rarity: 'UR', faction: '…', look: { acc: 'crown' }, … }（浅合并，look/stats 也是浅合并）。
//   node db/build.mjs && node db/export-canon.mjs
import { writeFileSync, readFileSync, existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { classifyAll, PACK_DEFS } from './classify.mjs'

const here = path.dirname(fileURLToPath(import.meta.url))
const out = (f) => path.join(here, '../src/data', f)
const manifestPath = path.join(here, 'canon-manifest.json')

const { entries, oldPacks, oldLines, opLines } = classifyAll()
const byId = new Map(entries.map((e) => [e.id, e]))

// ——— manifest：顺序只追加 ———
const manifest = existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath, 'utf8')) : { order: [], overrides: {} }
const missing = manifest.order.filter((id) => !byId.has(id))
if (missing.length) { console.error(`✗ manifest 中的条目已不在候选池（不能删除，会改变顺序）：${missing.join('、')}`); process.exit(1) }
const known = new Set(manifest.order)
const fresh = entries.filter((e) => !known.has(e.id)) // entries 已是稳定顺序：干员按 char_id、NPC 按 id
manifest.order.push(...fresh.map((e) => e.id))
writeFileSync(manifestPath, JSON.stringify(manifest, null, 1) + '\n')

const merged = manifest.order.map((id) => {
  const e = { ...byId.get(id) }
  const ov = manifest.overrides[id] ?? {}
  for (const [k, v] of Object.entries(ov)) e[k] = v && typeof v === 'object' && !Array.isArray(v) ? { ...e[k], ...v } : v
  return e
})

// ——— operators.js ———
const J = JSON.stringify
const rowOf = (e) => J({ id: e.id, charId: e.charId, kind: e.kind, name: e.name, rarity: e.rarity, race: e.race, origin: e.origin, faction: e.faction, bg: e.bg, infection: e.infection, status: e.status, stats: e.stats, talents: e.talents, look: e.look, packs: e.packs, limited: e.limited })
writeFileSync(out('operators.js'), `// 由 db/export-canon.mjs 生成，勿手改。只追加：顺序见 db/canon-manifest.json。
// kind: operator 干员 / npc 剧情人物。外观、天赋名为推导（初版）。
// 六维：干员取档案「综合体检测试」官方评级（涂黑的项回退按职业/稀有度推导）；NPC 的六维是推导值。
// 稀有度初版规则：限定池 UR；6★ SSR / 5★ SR / 4★ R / ≤3★ N；NPC 按档案篇幅排名分档。人工调整写 manifest.overrides。
// talents 为空（NPC）时卡面不显示天赋区。charId 对应游戏数据里的干员 id，NPC 为 null。
export const OPERATORS = [
${merged.map((e) => '  ' + rowOf(e) + ',').join('\n')}
]
export const operatorById = Object.fromEntries(OPERATORS.map((c) => [c.id, c]))

// 旧 canon（canon.js，已冻结）在 v2 势力包下的归属：生成器 v2 取旧卡的 packs 时用这张表，不要读 canon.js 里的 packs
export const CANON_PACKS_V2 = ${J(oldPacks)}
`)

// ——— lines.js：官方「3星结束行动」文字，仅干员 ———
const lines = { ...oldLines }
for (const e of merged) if (e.charId && opLines[e.charId]) lines[e.id] = opLines[e.charId]
writeFileSync(out('lines.js'), `// 胜利台词：干员官方「3星结束行动」文字原文，由 db/export-canon.mjs 生成，勿手改。
// 键是精选卡 id（旧 canon 与 OPERATORS 共用）。NPC 暂无台词，没有键 → 生成器输出 line: null，卡面不渲染该块。
// 台词版权属鹰角，仅限本项目非商业使用。
export const LINES = ${J(lines, null, 1)}
`)

// ——— packs-v2.js ———
const count = Object.fromEntries(PACK_DEFS.map(([id]) => [id, 0]))
for (const e of merged) for (const p of e.packs) count[p]++
for (const ps of Object.values(oldPacks)) for (const p of ps) count[p]++
// 势力 id → world.js 的地区 id（只有这 12 个国家在 world.js 里有对应地区，其余势力包的居民回退为全境居民）
const REGION_OF = { ursus: 'ursus', lungmen: 'longmen', yan: 'yan', laterano: 'laterano', iberia: 'iberia', columbia: 'columbia', victoria: 'victoria', kjerag: 'kjerag', siracusa: 'siracusa', kazimierz: 'kazimierz', sargon: 'sargon', egir: 'aegir' }
const order = PACK_DEFS.map(([id]) => id).sort((a, b) => count[a] - count[b] || a.localeCompare(b))
// 解锁等级：按精选池从小到大在 Lv2–Lv30 之间均匀铺开
const level = Object.fromEntries(order.map((id, i) => [id, 2 + Math.round((i * 28) / (order.length - 1))]))
level.rhodes = 5 // 罗德岛包是大包也是主线，提前解锁（用户 2026-12-02 定）
const hsl = (h, s, l) => { s /= 100; l /= 100; const k = (n) => (n + h / 30) % 12, a = s * Math.min(l, 1 - l); const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1)); return '#' + [f(0), f(8), f(4)].map((x) => Math.round(x * 255).toString(16).padStart(2, '0')).join('') }
const packs = [{ id: 'all', name: '泰拉包', sub: '干员、剧情人物和普通居民都可能抽到', level: 1, color: '#b0503a' }]
PACK_DEFS.forEach(([id, name], i) => packs.push({
  id, name: `${name}包`, sub: `${name}的干员与人物`, level: level[id], color: hsl((i * 47) % 360, 42, 62),
  ...(REGION_OF[id] ? { regions: { [REGION_OF[id]]: 1 } } : {}),
  ...(existsSync(path.join(here, `../public/art/camp/${id}.webp`)) ? { logo: `art/camp/${id}.webp` } : {}), // 势力徽标：db/camp-pack.py 生成，白色带透明，192×192
}))
writeFileSync(out('packs-v2.js'), `// 由 db/export-canon.mjs 生成，勿手改。一个势力一个包，名字就是「X包」。
// 数组顺序 = 分享码（ver 2）里的包下标，固定、只追加（顺序来自 db/classify.mjs 的 PACK_DEFS）。
// 势力以游戏档案势力表里有官方徽标的为准（没有「卡兹戴尔」这一项）。id 同势力表 id，干员按档案里的 国家/组织/团队 归属，可同属多个包。
// logo：势力徽标（白色剪影，相对站点根路径，192×192）。
// regions：该包抽普通居民时的地区（world.js 里有的才写，目前 12 个国家）；没有 regions 的包，居民部分回退为全境居民，只有精选卡是本势力的。
// level 按精选池大小从小到大在 Lv2–Lv30 均匀铺开，生成时重算，可调整。
export const PACKS_V2 = ${J(packs, null, 1)}
export const packV2ById = Object.fromEntries(PACKS_V2.map((p) => [p.id, p]))
`)

const by = (f) => merged.reduce((m, e) => ((m[f(e)] = (m[f(e)] ?? 0) + 1), m), {})
console.log(`✓ OPERATORS ${merged.length}（新增 ${fresh.length}）`, by((e) => e.rarity), '| LINES', Object.keys(lines).length)
console.log('各包人数（含旧 canon）:', J(count))
