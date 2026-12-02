// 公招：每 5 分钟换一批，5 格免费档案包，每格每批只能领一次。
// 同一时间段所有人看到的一样（按时间段编号做种子）；可选主题按当前等级已解锁的包。
// 思路借自 arknights-1b-cards 的限时货架。
import { createRng } from '../core/rng.js'
import { PACKS_V2 } from './packs-v2.js'
import { CLAUDE_PACK } from './claude-pack.js'

export const SHELF_MS = 5 * 60 * 1000
export const shelfWindow = (now = Date.now()) => Math.floor(now / SHELF_MS)

// 每格：张数与保底。最后一格是「加急」，×3 保底 SR。
export const SLOTS = [
  { size: 1, guarantee: null, label: '公招' },
  { size: 1, guarantee: null, label: '公招' },
  { size: 1, guarantee: 'R', label: '公招' },
  { size: 1, guarantee: 'R', label: '公招' },
  { size: 3, guarantee: 'SR', label: '加急' },
]
const LAST = SLOTS.length - 1

export function shelfFor(win, level) {
  const rng = createRng(BigInt(win), 0x5e1f)
  const pool = PACKS_V2.filter((p) => p.level <= level)
  return SLOTS.map((s, i) => {
    const pack = rng.pick(pool)
    return { ...s, theme: pack.id, pack, id: `shelf-${win}-${i}`, free: true, slot: i }
  })
  .map((s) => (s.slot === LAST && claudeWin(win) ? { ...s, size: 1, guarantee: 'SR', label: 'Claude', theme: 'claude', pack: CLAUDE_PACK } : s))
}
// 这一批公招有没有 Claude 包（1%）
export const claudeWin = (win) => createRng(BigInt(win), 0xc1a0).chance(0.01)
