// Claude 包：小克所属的势力。只会抽到小克卡（clawds.js），每张至少 SR。
// 不在寻访货架上卖：每升 100 级奖励 1 个；公招每批有 1% 概率出现一格。
// 包表下标固定为 63（v2 包表末位，分享码 6 位包下标的最大值），避免和数据层追加的势力包撞号。
export const CLAUDE_PACK_INDEX = 63
export const CLAUDE_PACK = {
  id: 'claude',
  name: 'Claude 包',
  sub: '只会抽到小克',
  level: 1,
  color: '#d97757',
  logo: 'art/camp/claude.svg',
}
// 打开时用的「货架条目」形状（同 OFFERS）
export const CLAUDE_OFFER = { id: 'claude-1', theme: 'claude', size: 1, guarantee: 'SR', pack: CLAUDE_PACK, owned: true }
