// v1 快照回归：固定一批 {seed, rarity, pack, ver:1}，把 generateCard 的输出哈希存进 v1-snapshot.json。
// 生成器 v1 已上线，旧卡与旧分享码必须永远还原成同一个人，所以每次改生成器都要跑这个比对。
// 用法：node src/tools/v1-snapshot.mjs --write   （只在 v1 输出确定无误时拍一次）
//       node src/tools/v1-snapshot.mjs           （比对；sample.mjs 也会调用 checkV1Snapshot）
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { generateCard } from '../core/generate.js'

const FILE = fileURLToPath(new URL('./v1-snapshot.json', import.meta.url))
// v1 的 7 个包与稀有度——写死，不从 packs.js 读，防止以后那边变了快照跟着变
const V1_PACKS = ['all', 'slum', 'scorched', 'sweets', 'tundra', 'knight', 'deep']
const RARITIES = ['N', 'R', 'SR', 'SSR', 'UR']
const SEEDS_PER = 40

// 确定性的 40 位种子序列（splitmix 风格），不依赖 Math.random
function seedList(n) {
  const out = []
  let x = 0x1234567n
  for (let i = 0; i < n; i++) {
    x = (x + 0x9e3779b97f4a7c15n) & 0xffffffffffffffffn
    let z = x
    z = ((z ^ (z >> 30n)) * 0xbf58476d1ce4e5b9n) & 0xffffffffffffffffn
    z = ((z ^ (z >> 27n)) * 0x94d049bb133111ebn) & 0xffffffffffffffffn
    out.push(((z ^ (z >> 31n)) & 0xffffffffffn).toString())
  }
  return out
}

const hash = (s) => createHash('sha1').update(s).digest('hex').slice(0, 16)

function snapshot() {
  const seeds = seedList(SEEDS_PER * RARITIES.length * V1_PACKS.length)
  const cases = []
  let i = 0
  for (const rarity of RARITIES) {
    for (const pack of V1_PACKS) {
      for (let k = 0; k < SEEDS_PER; k++) {
        const seed = seeds[i++]
        const card = generateCard({ seed, rarity, pack, ver: 1, day: 300 })
        cases.push([seed, rarity, pack, hash(JSON.stringify(card))])
      }
    }
  }
  return cases
}

// 返回不一致的条目（空数组 = 逐字一致）
export function checkV1Snapshot() {
  const saved = JSON.parse(readFileSync(FILE, 'utf8'))
  const now = snapshot()
  const bad = []
  saved.cases.forEach((c, i) => {
    if (!now[i] || now[i].join() !== c.join()) bad.push(`v1 快照不一致 seed=${c[0]} ${c[1]}/${c[2]}`)
  })
  return { total: saved.cases.length, bad }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  if (process.argv.includes('--write')) {
    const cases = snapshot()
    writeFileSync(FILE, JSON.stringify({ note: '生成器 v1 输出快照，勿手改；见 v1-snapshot.mjs', cases }) + '\n')
    console.log(`已写入 ${cases.length} 条 v1 快照`)
  } else {
    const { total, bad } = checkV1Snapshot()
    console.log(bad.length ? bad.slice(0, 20).join('\n') : `v1 快照 ${total} 条逐字一致`)
    process.exit(bad.length ? 1 : 0)
  }
}
