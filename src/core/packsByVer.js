// 按生成器版本取卡包表。卡的 pack 字段在存档与分享码里存的是「该版本包表的下标」，
// 所以凡是 pack ↔ 下标的换算、显示卡包名，都要按卡自己的 ver 查表：v1 用 PACKS（7 个旧包），v2 起用 PACKS_V2。
import { PACKS, packById } from '../data/packs.js'
import { PACKS_V2, packV2ById } from '../data/packs-v2.js'
import { CLAUDE_PACK, CLAUDE_PACK_INDEX } from '../data/claude-pack.js'

// v2 包表：数据层生成的势力包在前，Claude 包固定在下标 63（中间空位为 undefined）
const V2_TABLE = [...PACKS_V2]
V2_TABLE[CLAUDE_PACK_INDEX] = CLAUDE_PACK
const V2_MAP = { ...packV2ById, [CLAUDE_PACK.id]: CLAUDE_PACK }

export const packsFor = (ver) => (ver <= 1 ? PACKS : V2_TABLE)
export const packMapFor = (ver) => (ver <= 1 ? packById : V2_MAP)
export const packOf = (ver, id) => packMapFor(ver)[id]
