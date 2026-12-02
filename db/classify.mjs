// 把 canon_candidate（干员 + NPC）规整成生成器 v2 可用的精选卡条目。纯数据推导，无随机：
// 同样的输入永远得到同样的输出（所有「抖动」都来自 id 的哈希）。
//   node db/classify.mjs      打印覆盖率与缺口报告（不写文件）
// 被 export-canon.mjs 调用。依赖已构建的 db/terra.sqlite 与 db/raw。
import { DatabaseSync } from 'node:sqlite'
import { readFileSync, readdirSync } from 'node:fs'
import { createHash } from 'node:crypto'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const RAW = path.join(here, 'raw')

// ——— 势力包 ———
// 以游戏档案「势力表」（handbook_team_table）里有官方徽标的势力为准：id 就是势力表的 id，徽标文件 logo_<id>.png。
// 干员归属：取档案里的 国家 / 组织 / 团队 三项，凡是在下表里的都算（如 炎熔 → 罗德岛包 + 行动预备组A1包）。
// 官方没有「卡兹戴尔」这一项（萨卡兹人分散在罗德岛、巴别塔、哥伦比亚等势力里），所以没有卡兹戴尔包。
// 深池（dublinn）有徽标但没有可获得干员，不收。
// 顺序即分享码里的包下标，固定、只追加。[id, 包名（X包 的 X）, 背景, 官方势力名（匹配文本用，缺省同包名）]
export const PACK_DEFS = [
  ['rhodes', '罗德岛', 'tower'],
  ['ursus', '乌萨斯', 'snow'], ['lungmen', '龙门', 'neon', '炎-龙门'], ['yan', '炎', 'mountain'], ['laterano', '拉特兰', 'tower'],
  ['iberia', '伊比利亚', 'coast'], ['columbia', '哥伦比亚', 'neon'], ['victoria', '维多利亚', 'castle'], ['kjerag', '谢拉格', 'snow'],
  ['siracusa', '叙拉古', 'street'], ['kazimierz', '卡西米尔', 'castle'], ['sargon', '萨尔贡', 'desert'], ['egir', '阿戈尔', 'deepsea'],
  ['rim', '雷姆必拓', 'street'], ['leithanien', '莱塔尼亚', 'castle'], ['minos', '米诺斯', 'coast'], ['sami', '萨米', 'snow'],
  ['bolivar', '玻利瓦尔', 'mountain'], ['higashi', '东国', 'mountain', '东'],
  ['elite', '精英干员', 'tower', '罗德岛-精英干员'], ['sweep', 'S.W.E.E.P.', 'street'], ['babel', '巴别塔', 'ruins'], ['abyssal', '深海猎人', 'deepsea'],
  ['blacksteel', '黑钢国际', 'street'], ['glasgow', '格拉斯哥帮', 'street'], ['karlan', '喀兰贸易', 'snow'], ['lgd', '龙门近卫局', 'neon'],
  ['penguin', '企鹅物流', 'neon'], ['pinus', '红松骑士团', 'castle'], ['rhine', '莱茵生命', 'neon'], ['siesta', '汐斯塔', 'coast'],
  ['sui', '岁', 'mountain', '炎-岁'], ['tara', '塔拉', 'mountain'], ['action4', '行动组A4', 'tower'], ['reserve1', '行动预备组A1', 'tower'],
  ['reserve4', '行动预备组A4', 'tower'], ['reserve6', '行动预备组A6', 'tower'], ['chiave', '贾维团伙', 'street'], ['followers', '使徒', 'street'],
  ['lee', '鲤氏侦探事务所', 'neon'], ['rainbow', '彩虹小队', 'street'], ['student', '乌萨斯学生自治团', 'snow'], ['laios', '莱欧斯小队', 'castle'],
  ['mujica', 'Ave Mujica', 'neon'], ['sees', 'S.E.E.S.', 'neon'],
]
// 国家级势力（NPC 的「出身」写这些；组织不算出身地）
export const NATION_PACKS = new Set(['rhodes', 'ursus', 'lungmen', 'yan', 'laterano', 'iberia', 'columbia', 'victoria', 'kjerag', 'siracusa', 'kazimierz', 'sargon', 'egir', 'rim', 'leithanien', 'minos', 'sami', 'bolivar', 'higashi'])
const TEAMS = JSON.parse(readFileSync(path.join(RAW, 'gamedata-cn', 'handbook_team_table.json'), 'utf8'))
const PACK_IDS = new Set(PACK_DEFS.map(([id]) => id))
const idOfPower = Object.fromEntries(Object.entries(TEAMS).map(([id, v]) => [v.powerName, id])) // 官方势力名 → id
// 干员档案里的 国家/组织/团队 名 → 包 id 列表
export const officialPacks = (...names) => [...new Set(names.map((n) => idOfPower[n]).filter((id) => PACK_IDS.has(id)))]
// 匹配 NPC 文本用：官方全名 + 常见简称；1 个字的名字（炎/东/岁）不做子串匹配，只在 PACK_ALIAS 里精确命中
const PACK_ALIAS = { '东': 'higashi', '炎-龙门': 'lungmen', '炎-岁': 'sui', '龙门': 'lungmen', '东国': 'higashi', '炎国': 'yan', '炎': 'yan', '阿戈尔': 'egir', '罗德岛-精英干员': 'elite', '龙门近卫局': 'lgd', '近卫局': 'lgd' }
const PACK_NAMES = PACK_DEFS.flatMap(([id, name, , off]) => [...new Set([name, off ?? name])].map((n) => [n, id])).filter(([n]) => n.length >= 2).sort((a, b) => b[0].length - a[0].length)
export function packOf(text) {
  if (!text) return null
  if (PACK_ALIAS[text]) return PACK_ALIAS[text]
  for (const [name, id] of PACK_NAMES) if (text.includes(name)) return id
  for (const [name, id] of PLACE_ALIAS) if (text.includes(name)) return id
  return null
}
// 子地名/组织 → 势力包（只收有把握的；其余靠下面从干员数据反推的组织词典）
// 文本里最先出现的势力/地名（身份行这种长句里，先出现的才是主体：「拉特兰通缉犯……莱塔尼亚线关键人物」应归拉特兰）
export function packFirst(text) {
  if (!text) return null
  const hits = [...PACK_NAMES, ...PLACE_ALIAS].map(([name, id]) => [text.indexOf(name), id]).filter(([i]) => i >= 0).sort((a, b) => a[0] - b[0])
  return hits[0]?.[1] ?? null
}
const PLACE_ALIAS = Object.entries({ 尚蜀: 'yan', 玉门: 'yan', 大炎: 'yan', 司岁台: 'yan', 山海众: 'yan', 百灶: 'yan', 伦蒂尼姆: 'victoria', 切尔诺伯格: 'ursus', 圣骏堡: 'ursus', 整合运动: 'ursus', 蓝卡坞: 'columbia', 近卫局: 'lgd', 喀兰: 'kjerag', 审判庭: 'iberia' })
const bgOfPacks = (packs) => PACK_DEFS.find(([id]) => id === (packs.find((p) => p !== 'rhodes') ?? packs[0]))?.[2] ?? 'tower'

// ——— 稀有度基线 / 职业偏移（phys mob endure plan skill arts） ———
const BASE = { N: 40, R: 48, SR: 60, SSR: 72, UR: 84 }
const PROF = {
  WARRIOR: [12, 0, 6, -4, 8, -12], SNIPER: [-6, 4, -8, 4, 12, -2], CASTER: [-12, -2, -8, 4, -2, 18], MEDIC: [-10, 0, -2, 8, 0, 10],
  SUPPORT: [-8, 0, -6, 10, -2, 10], SPECIAL: [0, 12, -2, 0, 6, 0], PIONEER: [2, 8, 0, 10, 4, -4], TANK: [8, -8, 16, 0, -2, -4],
  NPC: [0, 0, 0, 4, 0, 0],
}
const STAT_KEYS = ['phys', 'mob', 'endure', 'plan', 'skill', 'arts']
const LOOK_BY_PROF = {
  WARRIOR: { acc: 'none', hold: 'sword', aura: '#ff8a5a' }, TANK: { acc: 'helmet', hold: 'spear', aura: '#e0b040' },
  SNIPER: { acc: 'hood', hold: 'bow', aura: '#8fdc8f' }, CASTER: { acc: 'none', hold: 'staff', aura: '#7a8cff' },
  MEDIC: { acc: 'glasses', hold: 'book', aura: '#58e0a0' }, SUPPORT: { acc: 'ribbon', hold: 'staff', aura: '#d08aff' },
  SPECIAL: { acc: 'mask', hold: 'knife', aura: '#7ad0ff' }, PIONEER: { acc: 'cap', hold: 'flag', aura: '#ffd34a' },
  NPC: { acc: 'none', hold: 'none', aura: '#d9d4c7' },
}

const hash = (s) => parseInt(createHash('sha1').update(s).digest('hex').slice(0, 8), 16)
const jit = (id, k, span) => (hash(`${id}:${k}`) % (2 * span + 1)) - span
const clamp = (v) => Math.max(5, Math.min(99, Math.round(v)))
const UNKNOWN = /^(未公开|未知|不明|未录入|因经纪公司要求不公开|)$/
const clean = (s) => (s && !UNKNOWN.test(s.replace(/（.*?）|\(.*?\)/g, '').trim()) ? s : null)

export function statsFor(id, rarity, prof) {
  const off = PROF[prof] ?? PROF.NPC
  return Object.fromEntries(STAT_KEYS.map((k, i) => [k, clamp(BASE[rarity] + off[i] + jit(id, k, 6))]))
}

// 官方体检评级 → 数值（落在 generate.js 的 ratingOf 档内，卡面评级词会和档案原文一致）
const GRADE_NUM = { 缺陷: 15, 普通: 40, 标准: 62, 优良: 80, 卓越: 95 }

function infectionOf(text) {
  if (!text || /未公开|暂缺|涂改/.test(text)) return 'classified'
  if (/非感染者/.test(text)) return 'none'
  if (/感染者/.test(text)) return 'infected'
  return 'classified'
}

export function classifyAll() {
  const db = new DatabaseSync(path.join(here, 'terra.sqlite'), { readOnly: true })
  const q = (s, ...a) => db.prepare(s).all(...a)
  const races = Object.fromEntries(q('select id,name from race').map((r) => [r.name, r.id]))
  const hairOf = Object.fromEntries(q('select id from race').map((r) => [r.id, q('select color from race_hair where race_id=? order by ord', r.id).map((x) => x.color)]))
  // 官方「综合体检测试」：有评级的项用官方值，涂黑/缺失的项（NULL）回退按职业推导的值
  const health = Object.fromEntries(q('select * from operator_health').map((h) => [h.char_id, h]))
  const statsOf = (id, rarity, prof, charId) => {
    const st = statsFor(id, rarity, prof)
    const h = health[charId]
    if (h) for (const k of STAT_KEYS) if (GRADE_NUM[h[k]]) st[k] = GRADE_NUM[h[k]]
    return st
  }
  const raceId = (s) => races[(s ?? '').split('/')[0].replace(/（.*?）/g, '').trim()] ?? 'unknown'
  const chars = JSON.parse(readFileSync(path.join(RAW, 'gamedata-cn', 'character_table.json'), 'utf8'))
  const gaps = { race: {}, origin: 0, infection: 0, talents: 0, npcDup: [] }
  const out = []

  const lookFor = (id, race, prof) => {
    const hairs = hairOf[race]?.length ? hairOf[race] : ['#3a3a40']
    return { hair: hairs[hash(id + ':hair') % hairs.length], ...(LOOK_BY_PROF[prof] ?? LOOK_BY_PROF.NPC) }
  }

  // ——— 干员 ———
  const ops = q(`select k.char_id, k.proposed_rarity r, o.* from canon_candidate k join operator_raw o on o.char_id = k.char_id where k.kind='operator' order by k.char_id`)
  // 异格/皮肤干员（浊心斯卡蒂、耀骑士临光……）档案常写「未公开」，种族继承本体：名字以另一干员名结尾，且该干员种族已知
  const knownRace = {}
  for (const r of q('select name, race from operator_raw where obtainable = 1')) if (raceId(r.race) !== 'unknown') knownRace[r.name] = raceId(r.race)
  for (const c of q("select name, race_id from canon where race_id <> 'unknown'")) knownRace[c.name] ??= c.race_id // 旧精选卡里已核定的种族
  // 反向：本体未公开、异格已知（幽灵鲨 ← 归溟幽灵鲨）
  const variantRace = (name) => { const v = Object.keys(knownRace).filter((b) => b !== name && b.endsWith(name)); return v.length && new Set(v.map((x) => knownRace[x])).size === 1 ? knownRace[v[0]] : undefined }
  const inherit = (name) => Object.keys(knownRace).filter((b) => b !== name && b.length >= 2 && name.endsWith(b)).sort((a, b) => b.length - a.length)[0]
  for (const o of ops) {
    const id = o.char_id.replace(/^char_/, '')
    let race = raceId(o.race)
    if (race === 'unknown') { const b = inherit(o.name); race = b ? knownRace[b] : variantRace(o.name) ?? 'unknown' }
    if (race === 'unknown' && clean(o.race)) gaps.race[o.race] = (gaps.race[o.race] ?? 0) + 1
    const origin = clean(o.birthplace) ?? '不详'
    if (origin === '不详') gaps.origin++
    const infection = infectionOf(o.infection_text)
    if (infection === 'classified') gaps.infection++
    const packs = officialPacks(o.nation, o.group_name, o.team) // 以档案里的官方势力为准，不看出身地
    const faction = [...new Set([o.nation, o.group_name, o.team].filter((x) => x && x !== '无团队'))].join(' · ') || '不详'
    const talents = [...new Set((chars[o.char_id]?.talents ?? []).map((t) => t.candidates?.at(-1)?.name).filter((n) => n && !/^[？?]+$/.test(n)))]
    const nTal = o.r === 'N' || o.r === 'R' ? 1 : 2
    if (!talents.length) gaps.talents++
    out.push({
      kind: 'operator', id, charId: o.char_id, name: o.name, rarity: o.r, race, origin, faction,
      bg: bgOfPacks(packs), infection, status: 'alive', stats: statsOf(id, o.r, o.profession, o.char_id),
      talents: talents.length ? talents.slice(0, nTal) : ['干员的职责'],
      look: lookFor(id, race, o.profession), packs, limited: o.limited === 1,
    })
  }

  // ——— NPC：从 lore 人物档案抽结构化字段，抽不到的一律「不详」 ———
  const opNames = new Set(q('select name from operator_raw').map((r) => r.name).filter((n) => n.length >= 2))
  const npcs = q(`select k.char_id, k.name, k.importance, l.path from canon_candidate k join lore_ref l on l.name = k.name and l.path like 'lore/%' where k.kind='npc' order by k.char_id`)
  const raceWords = Object.entries(races).filter(([n]) => n.length >= 2 && n !== '不详').map(([n]) => n)
  const deadRe = /已故|死亡|身亡|去世|牺牲|殒命|被杀|战死|已逝/
  // 组织词典：由干员数据反推「组织名 → 势力包」（该组织干员里 ≥70% 同属一个非罗德岛势力才收）
  const orgVotes = {}
  for (const o of q('select nation, group_name, team from operator_raw where obtainable = 1')) {
    const p = packOf(o.nation)
    if (!p || p === 'rhodes') continue
    for (const g of [o.group_name, o.team]) if (g && g !== '无团队' && g.length >= 2) { orgVotes[g] ??= {}; orgVotes[g][p] = (orgVotes[g][p] ?? 0) + 1 }
  }
  const orgPack = {}
  for (const [g, v] of Object.entries(orgVotes)) {
    const tot = Object.values(v).reduce((a, b) => a + b, 0)
    const [p, c] = Object.entries(v).sort((a, b) => b[1] - a[1])[0]
    if (c / tot >= 0.7) orgPack[g] = p
  }
  const orgNames = Object.keys(orgPack).sort((a, b) => b.length - a.length)
  // 势力档案按势力汇总文本，用「人名在谁的档案里出现得最多」给 NPC 投票
  const factionDir = path.join(RAW, 'lore', '势力档案')
  const factionText = {}
  for (const f of readdirSync(factionDir)) {
    if (!f.endsWith('.md') || f === 'README.md') continue
    const name = f.slice(0, -3)
    const p = packOf(name) ?? orgPack[name]
    if (p) factionText[p] = (factionText[p] ?? '') + readFileSync(path.join(factionDir, f), 'utf8')
  }
  const voteFor = (nm) => {
    const k = nm.split(/[（(]/)[0].split('·')[0]
    if (k.length < 2) return null
    const c = Object.entries(factionText).map(([p, t]) => [p, t.split(k).length - 1]).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1])
    if (!c.length || (c.length > 1 && c[0][1] < 2 * c[1][1])) return null
    return c[0][0]
  }
  // NPC 种族：只信两处——「种族：X」字段，或首条要点里括号开头的种族词（地区同名的乌萨斯/阿戈尔不走括号，避免把国籍当种族）。
  // 后面紧跟 推测/？/未明/疑似/据称/自称 的一律不取。用干员档案对照测过：约 80% 与游戏档案一致（档案本身的写法与游戏档案有出入），其余记「不详」。
  const AMBIG = new Set(['乌萨斯', '阿戈尔'])
  const raceExplicit = new RegExp(String.raw`种族[：:]\s*[？?]?\s*[（(“"]?\s*(${raceWords.join('|')})([^｜\n]{0,8})`)
  const raceParen = new RegExp(String.raw`[（(“"]\s*(${raceWords.filter((x) => !AMBIG.has(x)).join('|')})([^）)\n]{0,8})`)
  const npcRace = (text) => {
    const lines = text.split('\n')
    const m = raceExplicit.exec(lines.slice(1, 6).join('\n')) ?? raceParen.exec(lines.find((l) => /^\s*-\s/.test(l)) ?? '')
    return m && !/推测|[？?]|未明|疑似|据称|自称/.test(m[2]) ? races[m[1]] ?? 'unknown' : 'unknown'
  }
  const npcOut = []
  for (const n of npcs) {
    const text = readFileSync(path.join(RAW, n.path), 'utf8')
    const lines = text.split('\n')
    const title = lines[0]
    const esc = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const dupOp = [...opNames].find((x) => new RegExp(`(?:^|[（(“"/ ·])${esc(x)}(?:$|[）)”"/ ])`).test(title.slice(1).trim())) ?? /角色[：:]\s*([^）)\s；]+)/.exec(text.slice(0, 400))?.[1]
    if (dupOp && opNames.has(dupOp)) { gaps.npcDup.push(`${n.name}≈${dupOp}`); continue }
    const id = 'npc_' + createHash('sha1').update(n.name).digest('hex').slice(0, 6)
    const head = lines.slice(1, 6).join('\n')
    const ident = /(?:阵营|身份)[：:]\s*\**([^｜|\n]*)/.exec(head)?.[1]?.replace(/\*/g, '').trim() ?? ''
    const factionText = ident.split(/[；;，,（(。]/)[0].slice(0, 16)
    const race = npcRace(text)
    const early = PACK_NAMES.map(([name, pid]) => [text.slice(0, 260).indexOf(name), pid]).filter(([i]) => i >= 0).sort((a, b) => a[0] - b[0])
    const orgHit = orgNames.find((g) => head.includes(g))
    // 势力包优先级：身份/阵营里明说的 > 组织词典 > 开头 260 字里最先出现的地名 > 势力档案投票
    let packs = [...new Set([packFirst(ident), orgHit && orgPack[orgHit]].filter(Boolean))]
    if (!packs.length && early.length) packs = [early[0][1]]
    if (!packs.length) { const v = voteFor(n.name); if (v) packs = [v] }
    const infMatch = /非感染者/.test(head) ? 'none' : /感染者/.test(head) ? 'infected' : 'classified'
    npcOut.push({
      importance: n.importance, kind: 'npc', id, charId: null, name: n.name, rarity: null, race, origin: PACK_DEFS.find(([p]) => p === packs.find((x) => NATION_PACKS.has(x) && x !== 'rhodes'))?.[1] ?? '不详',
      faction: factionText || '不详', bg: bgOfPacks(packs), infection: infMatch,
      status: deadRe.test(lines.find((l) => /^\s*-\s/.test(l)) ?? '') ? 'sealed' : 'alive', stats: null, talents: [],
      look: lookFor(id, race, 'NPC'), packs, limited: false,
    })
  }

  // NPC 稀有度初版：去掉与干员重复的之后，按档案篇幅排名分档（60 SSR / 120 SR / 150 R / 其余 N；人工在 manifest 覆盖）
  npcOut.sort((a, b) => b.importance - a.importance || a.name.localeCompare(b.name))
  npcOut.forEach((e, i) => {
    e.rarity = i < 60 ? 'SSR' : i < 180 ? 'SR' : i < 330 ? 'R' : 'N'
    e.stats = statsFor(e.id, e.rarity, 'NPC')
    delete e.importance
  })
  npcOut.sort((a, b) => a.id.localeCompare(b.id))
  out.push(...npcOut)

  // ——— 旧 canon 在 v2 包体系下的归属（旧条目本身不动） ———
  const oldPacks = {}
  for (const c of q('select id, origin, faction from canon')) {
    const src = q(`select o.nation, o.group_name, o.team from canon_source cs join operator_raw o on o.char_id = cs.ref where cs.canon_id = ? limit 1`, c.id)[0]
    const ps = src ? officialPacks(src.nation, src.group_name, src.team) : [packOf(c.origin), c.faction.includes('罗德岛') ? 'rhodes' : null].filter(Boolean)
    oldPacks[c.id] = [...new Set(ps)]
  }
  const lines = Object.fromEntries(q('select char_id, line from operator_line').map((r) => [r.char_id, r.line]))
  const oldLines = {}
  for (const c of q(`select cs.canon_id id, cs.ref from canon_source cs join source s on s.id = cs.source_id where s.kind = 'gamedata'`)) if (lines[c.ref]) oldLines[c.id] = lines[c.ref]
  db.close()
  return { entries: out, oldPacks, oldLines, opLines: lines, gaps }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { entries, gaps, oldPacks } = classifyAll()
  const by = (f) => entries.reduce((m, e) => ((m[f(e)] = (m[f(e)] ?? 0) + 1), m), {})
  console.log('条目', entries.length, by((e) => e.kind), by((e) => e.rarity))
  console.log('种族 unknown:', by((e) => (e.race === 'unknown' ? e.kind : '已识别')))
  console.log('无势力包:', by((e) => (e.packs.length ? '有包' : `无包(${e.kind})`)))
  console.log('感染 classified:', by((e) => (e.infection === 'classified' ? e.kind : '已识别')))
  console.log('干员种族不在库:', gaps.race, '| 出身地缺:', gaps.origin, '| 无天赋:', gaps.talents)
  console.log('NPC 疑似与干员重复已排除', gaps.npcDup.length, gaps.npcDup.slice(0, 20).join('、'))
  console.log('旧 canon 包:', JSON.stringify(oldPacks).slice(0, 300))
}
