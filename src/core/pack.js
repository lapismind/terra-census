// 开包：决定这一包每张卡的稀有度与种子。稀有度在这里用真随机抽，之后写进分享码，
// 卡面再由 (种子, 稀有度, 卡包主题) 确定性还原。张数与保底只影响这里，不影响卡面。
import { randomSeed } from './rng.js'
import { oddsForLevel, RARITIES } from '../data/packs.js'
import { GEN_VERSION } from './generate.js'
import { todayDay } from './sharecode.js'

function rollRarity(odds) {
  let r = Math.random()
  for (const k of RARITIES) {
    r -= odds[k]
    if (r < 0) return k
  }
  return 'N'
}

export const rarityRank = (r) => RARITIES.indexOf(r)

export function rollPack(offer, level) {
  const odds = oddsForLevel(level)
  const rarities = Array.from({ length: offer.size }, () => rollRarity(odds))
  // 保底：没有达到保底稀有度时，随机挑一张抬上去
  if (offer.guarantee && rarities.every((r) => rarityRank(r) < rarityRank(offer.guarantee))) {
    rarities[Math.floor(Math.random() * offer.size)] = offer.guarantee
  }
  const day = todayDay()
  return rarities.map((rarity) => ({ ver: GEN_VERSION, pack: offer.theme, rarity, day, seed: randomSeed().toString() }))
}

export const topRarity = (refs) => refs.reduce((m, c) => (rarityRank(c.rarity) > rarityRank(m) ? c.rarity : m), 'N')
