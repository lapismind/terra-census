// 外部素材导入：db/raw/ 下的干员表与知识库 → source / operator_raw / lore_ref / canon_source / canon_candidate。
//   由 build.mjs 在灌完内置数据后自动调用；也可单独 `node db/ingest.mjs`（会重建整个库）。
// raw 目录（均 gitignore，来源见 docs/数据库设计.md）：
//   raw/gamedata-cn/{charword_table,character_table,handbook_info_table,handbook_team_table,gacha_table}.json + COMMIT.txt   ← ArknightsAssets/ArknightsGamedata (cn)
//   raw/llm-wiki-md/zh_CN/characters/*.md                                      ← MrCarlsama/arknights-llm-wiki-md
//   raw/lore/人物档案/*.md                                                     ← jsf322432/arknights-lore（CC BY-NC 4.0 自撰内容）
import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const RAW = path.join(here, 'raw')

const git = (dir) => { try { return execFileSync('git', ['-C', dir, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim() } catch { return null } }
const field = (text, key) => new RegExp(`【${key}】\\s*([^\\n]*)`).exec(text)?.[1].trim() || null
// 「矿石病感染情况」后面跟的是下一行正文
const infectionOf = (text) => /【矿石病感染情况】\s*\n?([^\n【]*)/.exec(text)?.[1].trim() || null

export function ingest(db) {
  const gd = path.join(RAW, 'gamedata-cn')
  if (!existsSync(path.join(gd, 'character_table.json'))) { console.log('（无 db/raw，跳过外部素材导入）'); return }
  const run = (sql, ...a) => db.prepare(sql).run(...a)
  const addSource = (kind, repo, sha, license, note) =>
    Number(run('INSERT INTO source (kind, repo, commit_sha, license, fetched_at, note) VALUES (?,?,?,?,?,?)', kind, repo, sha, license, new Date().toISOString().slice(0, 10), note).lastInsertRowid)

  db.exec('BEGIN')
  try {
    // ——— 干员表 ———
    const sGd = addSource('gamedata', 'ArknightsAssets/ArknightsGamedata (cn)', readFileSync(path.join(gd, 'COMMIT.txt'), 'utf8').trim(), '未声明（游戏数据，版权属鹰角）', 'character_table + handbook_info_table')
    const chars = JSON.parse(readFileSync(path.join(gd, 'character_table.json'), 'utf8'))
    const hb = JSON.parse(readFileSync(path.join(gd, 'handbook_info_table.json'), 'utf8')).handbookDict
    const teams = JSON.parse(readFileSync(path.join(gd, 'handbook_team_table.json'), 'utf8'))
    const powerName = (id) => (id && teams[id]?.powerName) || null
    const insOp = db.prepare('INSERT INTO operator_raw VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)')
    // 限定干员：寻访池 LIMITED 的 limitedCharId；联动池单独标 2
    const limited = new Map()
    const gacha = JSON.parse(readFileSync(path.join(gd, 'gacha_table.json'), 'utf8')).gachaPoolClient
    for (const p of gacha) {
      if (p.gachaRuleType === 'LIMITED' && p.limitParam?.limitedCharId) limited.set(p.limitParam.limitedCharId, 1)
      if (p.gachaRuleType === 'LINKAGE') for (const id of JSON.stringify(p.linkageParam ?? {}).match(/char_\w+/g) ?? []) if (!limited.has(id)) limited.set(id, 2)
    }
    let nOp = 0
    for (const [id, c] of Object.entries(chars)) {
      if (!id.startsWith('char_')) continue // 排除 token_ / trap_
      const story = hb[id]?.storyTextAudio?.[0]?.stories?.[0]?.storyText ?? ''
      insOp.run(sGd, id, c.name, Number(c.rarity.slice(5)), c.profession, field(story, '种族'), field(story, '出身地'),
        powerName(c.nationId), powerName(c.groupId), powerName(c.teamId), infectionOf(story), c.isNotObtainable ? 0 : 1, limited.get(id) ?? 0)
      nOp++
    }

    // ——— 体检评级：综合体检测试 + 临床诊断分析 ———
    const insHealth = db.prepare('INSERT INTO operator_health VALUES (?,?,?,?,?,?,?,?,?,?)')
    const RATE = /缺陷|普通|标准|优良|卓越|优秀/
    const grade = (t, name) => { const m = t.match(new RegExp(String.raw`【${name}】\s*([^\n]*)`)); const w = m?.[1].match(RATE)?.[0]; return w === '优秀' ? '优良' : w ?? null }
    const first = (id, title) => hb[id]?.storyTextAudio?.find((s) => s.storyTitle === title)?.stories?.[0]?.storyText ?? ''
    let nHealth = 0
    for (const id of Object.keys(chars)) {
      if (!id.startsWith('char_')) continue
      const t = first(id, '综合体检测试'), d = first(id, '临床诊断分析')
      if (!t) continue
      const num = (re) => { const m = d.match(re); return m ? Number(m[1]) : null }
      insHealth.run(sGd, id, ...['物理强度', '战场机动', '生理耐受', '战术规划', '战斗技巧', '源石技艺适应性'].map((k) => grade(t, k)),
        num(/【体细胞与源石融合率】\s*([\d.]+)\s*%/), num(/【血液源石结晶密度】\s*([\d.]+)/))
      nHealth++
    }
    console.log(`  operator_health ${nHealth} 条`)

    // ——— 胜利台词：charword_table 的「3星结束行动」文字 ———
    const cw = path.join(gd, 'charword_table.json')
    let nLine = 0
    if (existsSync(cw)) {
      const insLine = db.prepare('INSERT OR IGNORE INTO operator_line VALUES (?,?,?)')
      for (const w of Object.values(JSON.parse(readFileSync(cw, 'utf8')).charWords))
        if (w.voiceTitle === '3星结束行动' && w.voiceText?.trim() && chars[w.charId]) { insLine.run(sGd, w.charId, w.voiceText.trim().replace(/\s+/g, ' ')); nLine++ }
    }

    // ——— 知识库 Markdown：按人物名建索引 ———
    const insRef = db.prepare('INSERT OR IGNORE INTO lore_ref VALUES (?,?,?,?)')
    let nRef = 0
    const wiki = path.join(RAW, 'llm-wiki-md')
    if (existsSync(wiki)) {
      const sW = addSource('lore-md', 'MrCarlsama/arknights-llm-wiki-md', git(wiki), '无许可声明（NOTICE：不授予第三方内容许可）', 'zh_CN/characters + npcs')
      for (const dir of ['characters', 'npcs']) {
        const d = path.join(wiki, 'zh_CN', dir)
        if (!existsSync(d)) continue
        for (const f of readdirSync(d)) {
          if (!f.endsWith('.md') || f === 'INDEX.md') continue
          const head = readFileSync(path.join(d, f), 'utf8').slice(0, 400)
          const name = /^name:\s*"([^"]+)"/m.exec(head)?.[1]
          if (name) { insRef.run(sW, name, `llm-wiki-md/zh_CN/${dir}/${f}`, null); nRef++ }
        }
      }
    }
    const lore = path.join(RAW, 'lore', '人物档案')
    if (existsSync(lore)) {
      const sL = addSource('lore-md', 'jsf322432/arknights-lore', git(path.join(RAW, 'lore')), 'CC BY-NC 4.0（自撰内容；署名、非商业）', '人物档案')
      for (const f of readdirSync(lore)) if (f.endsWith('.md')) { insRef.run(sL, f.slice(0, -3), `lore/人物档案/${f}`, readFileSync(path.join(lore, f)).length); nRef++ }
    }

    // ——— canon 出处对应（按名字） ———
    db.exec(`
      INSERT OR IGNORE INTO canon_source
        SELECT c.id, o.source_id, o.char_id FROM canon c JOIN operator_raw o ON o.name = c.name AND o.obtainable = 1;
      INSERT OR IGNORE INTO canon_source
        SELECT c.id, l.source_id, l.path FROM canon c JOIN lore_ref l ON l.name = c.name;
    `)

    // ——— 候选池：可获得、尚未进 canon 的干员。稀有度规则（用户 2026-12-02 定）：
    //     限定池干员 UR；其余 6★ SSR、5★ SR、4★ R、3★及以下 N
    db.exec(`
      INSERT INTO canon_candidate (char_id, name, stars, race, proposed_rarity)
      SELECT o.char_id, o.name, o.rarity, o.race,
        CASE WHEN o.limited = 1 THEN 'UR' WHEN o.rarity = 6 THEN 'SSR' WHEN o.rarity = 5 THEN 'SR' WHEN o.rarity = 4 THEN 'R' ELSE 'N' END
      FROM operator_raw o
      WHERE o.obtainable = 1 AND o.name NOT IN (SELECT name FROM canon);
    `)
    // ——— NPC 候选：lore 人物档案里不是干员、也不在 canon 的人物 ———
    // 排除名单见 db/npc-exclude.json（团体/玩家/索引文件）。稀有度按「档案篇幅」排名分档（篇幅=剧情分量的粗略代理，人工可改）：
    //   前 60 SSR / 次 120 SR / 次 150 R / 其余 N；UR 不自动给
    const excl = new Set(JSON.parse(readFileSync(path.join(here, 'npc-exclude.json'), 'utf8')))
    const npcs = db.prepare(`SELECT l.name, l.size FROM lore_ref l WHERE l.path LIKE 'lore/%'
        AND l.name NOT IN (SELECT name FROM operator_raw) AND l.name NOT IN (SELECT name FROM canon) ORDER BY l.size DESC, l.name`).all()
      .filter((r) => !excl.has(r.name))
    const insNpc = db.prepare("INSERT INTO canon_candidate (char_id, kind, importance, name, proposed_rarity) VALUES (?,?,?,?,?)")
    npcs.forEach((r, i) => insNpc.run('npc:' + r.name, 'npc', r.size, r.name, i < 60 ? 'SSR' : i < 180 ? 'SR' : i < 330 ? 'R' : 'N'))
    console.log(`外部素材：干员 ${nOp} · 胜利台词 ${nLine} · 知识库条目 ${nRef}`)
  } catch (e) { db.exec('ROLLBACK'); throw e }
  db.exec('COMMIT')
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await import('./build.mjs') // build.mjs 末尾会调用 ingest
}
