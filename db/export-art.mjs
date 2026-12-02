// 生成 src/data/art.js：精选卡 id → 半身像文件名（public/art/bust/<charId>.webp）。勿手改。
// 只收 public/art/bust 里实际存在的图；没图的卡（NPC、部分干员）不在表里，卡面回退纸娃娃。
//   python db/art-pack.py && node db/export-art.mjs
import { writeFileSync, readdirSync, existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { OPERATORS } from '../src/data/operators.js'

const here = path.dirname(fileURLToPath(import.meta.url))
const have = new Set(readdirSync(path.join(here, '../public/art/bust')).map((f) => f.replace(/\.webp$/, '')))

const map = {}
for (const c of OPERATORS) if (c.charId && have.has(c.charId)) map[c.id] = c.charId
// 旧 canon（canon.js 已冻结，没有 charId）：来自 db/raw/art/old-canon.json（由库里的 canon_source 导出）
const oldFile = path.join(here, 'raw/art/old-canon.json')
if (existsSync(oldFile)) {
  for (const [id, cid] of Object.entries(JSON.parse(readFileSync(oldFile, 'utf8')))) if (have.has(cid)) map[id] = cid
}
const body = Object.entries(map).sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)},`).join('\n')
writeFileSync(path.join(here, '../src/data/art.js'), `// 由 db/export-art.mjs 生成，勿手改。精选卡 id → 半身像文件名（public/art/bust/<名>.webp，180×360）。
// 图为鹰角官方美术，仅限本项目非商业使用。不在表里的卡没有半身像。
export const BUST = {
${body}
}
`)
console.log(`✓ BUST ${Object.keys(map).length} 张（图库 ${have.size}）`)
