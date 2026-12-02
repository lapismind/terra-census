// 卡牌分享码：无后端，把「能还原这张卡的全部信息」打包成 16 位 Crockford Base32。
// 位布局（共 80 位，种子在最前，让码面看起来各不相同）：seed 40 | day 16 | rarity 3 | pack 5 | ver 4 | crc8 8 | 保留 4（最低位 = 包下标第 6 位，包数 >32 时用，不在 crc 内）
// 例：TC-7K3M-QX9A-2BFW-H0N1
// 包下标按卡自身的 ver 解释：v1 = PACKS（7 个旧包），v2 = PACKS_V2（见 packsByVer.js）。
import { RARITIES } from '../data/packs.js'
import { packsFor } from './packsByVer.js'
import { GEN_VERSION } from './generate.js'

const B32 = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'
export const EPOCH = Date.UTC(2026, 0, 1) // 调查日 = 距 2026-01-01 的天数

// 按玩家本地日期计算（不是 UTC），避免东八区凌晨显示成前一天
export function todayDay() {
  const d = new Date()
  return Math.max(0, Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - EPOCH) / 86400000))
}
export function dayToDate(day) {
  const d = new Date(EPOCH + day * 86400000)
  return `${d.getUTCFullYear()}.${String(d.getUTCMonth() + 1).padStart(2, '0')}.${String(d.getUTCDate()).padStart(2, '0')}`
}

function crc8(n) {
  // 对 68 位载荷按字节做 CRC-8（多项式 0x07）
  let crc = 0
  for (let i = 0; i < 9; i++) {
    crc ^= Number((n >> BigInt(i * 8)) & 0xffn)
    for (let b = 0; b < 8; b++) crc = crc & 0x80 ? ((crc << 1) ^ 0x07) & 0xff : (crc << 1) & 0xff
  }
  return crc
}

export function encodeCard({ ver, pack, rarity, day, seed }) {
  const p = packsFor(ver).findIndex((x) => x?.id === pack)
  const r = RARITIES.indexOf(rarity)
  let n = BigInt(seed) & 0xffffffffffn
  n = (n << 16n) | BigInt(day & 0xffff)
  n = (n << 3n) | BigInt(r & 7)
  n = (n << 5n) | BigInt(p & 31)
  n = (n << 4n) | BigInt(ver & 15)
  const full = (((n << 8n) | BigInt(crc8(n))) << 4n) | BigInt((p >> 5) & 1)
  let s = ''
  for (let i = 15; i >= 0; i--) s += B32[Number((full >> BigInt(i * 5)) & 31n)]
  return `TC-${s.slice(0, 4)}-${s.slice(4, 8)}-${s.slice(8, 12)}-${s.slice(12)}`
}

export function decodeCard(code) {
  const clean = String(code).toUpperCase().replace(/^TC-?/, '').replace(/[^0-9A-Z]/g, '')
    .replace(/O/g, '0').replace(/[IL]/g, '1')
  if (clean.length !== 16) return null
  let full = 0n
  for (const ch of clean) {
    const v = B32.indexOf(ch)
    if (v < 0) return null
    full = (full << 5n) | BigInt(v)
  }
  const pHigh = Number(full & 1n) // 包下标第 6 位
  full >>= 4n
  const crc = Number(full & 0xffn)
  const n = full >> 8n
  if (crc8(n) !== crc) return null
  const ver = Number(n & 15n)
  const p = Number((n >> 4n) & 31n) | (pHigh << 5)
  const r = Number((n >> 9n) & 7n)
  const day = Number((n >> 12n) & 0xffffn)
  const seed = (n >> 28n) & 0xffffffffffn
  if (ver < 1 || ver > GEN_VERSION) return null
  const packs = packsFor(ver)
  if (!RARITIES[r] || !packs[p]) return null
  return { ver, pack: packs[p].id, rarity: RARITIES[r], day, seed: seed.toString() }
}
