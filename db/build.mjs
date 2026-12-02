// 从 src/data/*.js 构建 db/terra.sqlite，并做冻结校验。
//   node db/build.mjs            构建 + 校验（基线不存在时提示）
//   node db/build.mjs --freeze   把当前各数组逐条哈希写成 db/freeze/v<GEN_VERSION>.json（发布生成器版本时执行）
// 数据流向：src/data/*.js（真源，进浏览器）→ SQLite（只读分析视图）。库不反向写回 JS。
import { DatabaseSync } from 'node:sqlite'
import { readFileSync, writeFileSync, existsSync, mkdirSync, rmSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { ingest } from './ingest.mjs'
import { fileURLToPath, pathToFileURL } from 'node:url'
import path from 'node:path'

const here = path.dirname(fileURLToPath(import.meta.url))
const src = (f) => pathToFileURL(path.join(here, '../src', f)).href
const { REGIONS, RACES, REGION_RACES, AGE_BANDS } = await import(src('data/world.js'))
const { OCCUPATIONS, PACK_TAG_MODS } = await import(src('data/occupations.js'))
const { TALENTS } = await import(src('data/talents.js'))
const { WISHES } = await import(src('data/wishes.js'))
const { NAMES } = await import(src('data/names.js'))
const { PACKS } = await import(src('data/packs.js'))
const { CANON } = await import(src('data/canon.js'))
const genText = readFileSync(path.join(here, '../src/core/generate.js'), 'utf8')
const GEN_VERSION = Number(/export const GEN_VERSION = (\d+)/.exec(genText)?.[1])
// REGION_POP 在 generate.js 里没导出，从源码文本里取（改成导出后可去掉这段）
const REGION_POP = Object.fromEntries([...(/const REGION_POP = \{([^}]*)\}/.exec(genText)?.[1] ?? '').matchAll(/(\w+):\s*(\d+)/g)].map((m) => [m[1], Number(m[2])]))

const dbPath = path.join(here, 'terra.sqlite')
rmSync(dbPath, { force: true })
const db = new DatabaseSync(dbPath)
db.exec(readFileSync(path.join(here, 'schema.sql'), 'utf8'))

const J = JSON.stringify
const ins = (sql) => { const s = db.prepare(sql); return (...a) => s.run(...a) }
const tx = (fn) => { db.exec('BEGIN'); try { fn(); db.exec('COMMIT') } catch (e) { db.exec('ROLLBACK'); throw e } }

tx(() => {
  ins('INSERT INTO meta VALUES (?,?)')('gen_version', String(GEN_VERSION))

  const iRegion = ins('INSERT INTO region VALUES (?,?,?,?,?,?,?)')
  const iCity = ins('INSERT INTO region_city VALUES (?,?,?)')
  const iRTag = ins('INSERT INTO region_tag VALUES (?,?)')
  REGIONS.forEach((r, i) => {
    iRegion(r.id, i, r.name, r.infection, r.bg, r.names, REGION_POP[r.id] ?? null)
    r.city.forEach((c, k) => iCity(r.id, k, c))
    r.tags.forEach((t) => iRTag(r.id, t))
  })

  const commonerRaces = new Set(Object.values(REGION_RACES).flatMap((m) => Object.keys(m)))
  const iRace = ins('INSERT INTO race VALUES (?,?,?,?,?,?)')
  const iHair = ins('INSERT INTO race_hair VALUES (?,?,?)')
  RACES.forEach((r, i) => {
    iRace(r.id, i, r.name, r.life, J(r.features), commonerRaces.has(r.id) ? 1 : 0)
    r.hair.forEach((h, k) => iHair(r.id, k, h))
  })
  const iRR = ins('INSERT INTO region_race VALUES (?,?,?,?)')
  for (const [rid, m] of Object.entries(REGION_RACES)) Object.entries(m).forEach(([race, w], k) => iRR(rid, race, w, k))

  const iAge = ins('INSERT INTO age_band VALUES (?,?,?,?,?,?)')
  AGE_BANDS.forEach((a, i) => iAge(a.id, i, a.name, a.min, a.max, a.weight))

  const iOcc = ins('INSERT INTO occupation VALUES (?,?,?,?,?)')
  const iOA = ins('INSERT INTO occupation_age VALUES (?,?)')
  const iOR = ins('INSERT INTO occupation_region VALUES (?,?)')
  const iOT = ins('INSERT INTO occupation_tag VALUES (?,?)')
  const iOM = ins('INSERT INTO occupation_mod VALUES (?,?,?)')
  OCCUPATIONS.forEach((o, i) => {
    iOcc(o.id, i, o.name, o.infect ?? null, J(o.stat ?? {}))
    o.ages.forEach((a) => iOA(o.id, a))
    ;(o.regions ?? []).forEach((r) => iOR(o.id, r))
    ;(o.tags ?? []).forEach((t) => iOT(o.id, t))
    for (const [r, m] of Object.entries(o.mods ?? {})) iOM(o.id, r, m)
  })
  const iPTM = ins('INSERT INTO pack_tag_mod VALUES (?,?,?)')
  for (const [pt, m] of Object.entries(PACK_TAG_MODS)) for (const [jt, v] of Object.entries(m)) iPTM(pt, jt, v)

  const cond = (table, col, ord, e) => {
    const s = ins(`INSERT INTO ${table} VALUES (?,?,?)`)
    for (const k of ['req', 'any', 'no']) for (const t of e[k] ?? []) s(ord, k, t)
  }
  const iT = ins('INSERT INTO talent VALUES (?,?,?,?)')
  TALENTS.forEach((t, i) => { iT(i, t.tier, t.name, t.desc); cond('talent_cond', 'talent_ord', i, t) })
  const iW = ins('INSERT INTO wish VALUES (?,?,?)')
  WISHES.forEach((w, i) => { iW(i, w.tone, w.t); cond('wish_cond', 'wish_ord', i, w) })

  const iNS = ins('INSERT INTO name_style VALUES (?,?,?)')
  const iNP = ins('INSERT INTO name_part VALUES (?,?,?,?,?)')
  for (const [id, n] of Object.entries(NAMES)) {
    iNS(id, n.format, n.feminize ? J(n.feminize) : null)
    n.given.forEach((g, k) => iNP(id, 'given', k, g.replace(/\*$/, ''), g.endsWith('*') ? 1 : 0))
    n.family.forEach((f, k) => iNP(id, 'family', k, f, 0))
  }

  const iP = ins('INSERT INTO pack VALUES (?,?,?,?,?,?,?)')
  const iPR = ins('INSERT INTO pack_region VALUES (?,?,?)')
  PACKS.forEach((p, i) => {
    iP(p.id, i, p.name, p.sub, p.level, p.color, p.tag ?? null)
    for (const [r, w] of Object.entries(p.regions ?? {})) iPR(p.id, r, w)
  })

  const iC = ins('INSERT INTO canon VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
  const iCT = ins('INSERT INTO canon_talent VALUES (?,?,?)')
  const iCW = ins('INSERT INTO canon_wish VALUES (?,?,?)')
  const iCP = ins('INSERT INTO canon_pack VALUES (?,?)')
  CANON.forEach((c, i) => {
    const s = c.stats
    iC(c.id, i, c.name, c.rarity, c.race, c.origin, c.faction, c.bg, c.infection, c.status,
      s.phys, s.mob, s.endure, s.plan, s.skill, s.arts, J(c.look), 0, null)
    c.talents.forEach((t, k) => iCT(c.id, k, t))
    c.wishes.forEach((w, k) => iCW(c.id, k, w))
    c.packs.forEach((p) => iCP(c.id, p))
  })
})

// 外部素材（db/raw 存在时）
ingest(db)

// ——————— 冻结校验 ———————
// 顺序敏感的数组：旧条目的内容和位置不能变，只能末尾追加。这里逐条哈希，与 freeze/v<N>.json 的基线比对前缀。
const ARRAYS = {
  regions: REGIONS, races: RACES, ageBands: AGE_BANDS, occupations: OCCUPATIONS,
  talents: TALENTS, wishes: WISHES, packs: PACKS, canon: CANON,
  // 对象表：按键序固定后逐键哈希（键序也是生成顺序的一部分）
  regionRaces: Object.entries(REGION_RACES), names: Object.entries(NAMES),
}
const h = (x) => createHash('sha1').update(J(x)).digest('hex').slice(0, 12)
const current = Object.fromEntries(Object.entries(ARRAYS).map(([k, a]) => [k, a.map(h)]))
const iF = ins('INSERT INTO freeze VALUES (?,?,?)')
tx(() => { for (const [k, hs] of Object.entries(current)) hs.forEach((x, i) => iF(k, i, x)) })

const freezeDir = path.join(here, 'freeze')
const baseFile = path.join(freezeDir, `v${GEN_VERSION}.json`)
if (process.argv.includes('--freeze')) {
  mkdirSync(freezeDir, { recursive: true })
  writeFileSync(baseFile, J(current, null, 1) + '\n')
  console.log(`已写入冻结基线 ${path.relative(process.cwd(), baseFile)}`)
} else if (!existsSync(baseFile)) {
  console.log(`⚠ 无冻结基线 v${GEN_VERSION}（发布前执行 node db/build.mjs --freeze）`)
} else {
  const base = JSON.parse(readFileSync(baseFile, 'utf8'))
  const bad = []
  for (const [k, hs] of Object.entries(base)) {
    const cur = current[k] ?? []
    if (cur.length < hs.length) bad.push(`${k}：条目减少（${hs.length} → ${cur.length}）`)
    hs.forEach((x, i) => { if (cur[i] !== undefined && cur[i] !== x) bad.push(`${k}[${i}] 被改动`) })
  }
  if (bad.length) { console.error(`✗ 冻结校验失败（v${GEN_VERSION}）：\n  ` + bad.join('\n  ')); process.exitCode = 1 }
  else console.log(`✓ 冻结校验通过（v${GEN_VERSION}）`)
}

// ——————— 概览 ———————
const count = (t) => db.prepare(`SELECT COUNT(*) n FROM ${t}`).get().n
console.log('表行数：', Object.fromEntries(['region', 'race', 'occupation', 'talent', 'wish', 'name_part', 'pack', 'canon'].map((t) => [t, count(t)])))
db.close()
