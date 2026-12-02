// 卡面引语块：v2 精选卡是胜利台词，v2 居民是「一句话」（remark），v1 的卡仍是心愿。卡面只显示正文，不加标签和署名。
// v2 里没有台词的角色（剧情人物 NPC）返回 null，卡面整块不渲染，不回退成愿望。
export function quoteOf(card) {
  if (card.line) return { text: card.line }
  if (card.remark) return { text: card.remark }
  if (card.wish) return { text: card.wish.t }
  return null
}
