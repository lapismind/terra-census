<script setup>
// 开发用：一次铺开大量人物，检查纸娃娃与生成结果。不在正式界面中出现。
import { generateCard, canonCard, CANON_V2, CLAWDS, clawdCard } from '../core/generate.js'
import { LINES } from '../data/lines.js'
import { randomSeed } from '../core/rng.js'
import { renderPortrait } from '../render/doll.js'
import { CANON } from '../data/canon.js'
import { PACKS } from '../data/packs.js'
import HoloCard from '../components/HoloCard.vue'

const commoners = Array.from({ length: 40 }, (_, i) => generateCard({ seed: randomSeed(), rarity: i % 3 ? 'N' : 'R', pack: PACKS[i % PACKS.length].id, ver: 1 }))
const canons = CANON.map((c) => {
  // 找一个能抽到该角色的种子
  for (let i = 0; i < 4000; i++) {
    const card = generateCard({ seed: randomSeed(), rarity: c.rarity, pack: 'all', ver: 1 })
    if (card.canonId === c.id) return card
  }
})
const showcase = ['N', 'R', 'SR', 'SSR', 'UR'].map((rarity) => generateCard({ seed: randomSeed(), rarity, pack: 'all' }))
// v2 边界情形：最长的胜利台词、无台词无天赋的剧情人物、种族不详
const asCard = (c) => ({ ...canonCard(c, '7'), seed: '7', rarity: c.rarity, pack: 'all', ver: 2, day: 335 })
const longest = CANON_V2.filter((c) => LINES[c.id]).sort((a, b) => LINES[b.id].length - LINES[a.id].length)[0]
const edge = [
  longest,
  CANON_V2.find((c) => c.kind === 'npc' && !c.talents.length && c.rarity === 'SSR'),
  CANON_V2.find((c) => c.race === 'unknown' && c.kind === 'npc'),
  CANON_V2.find((c) => c.race === 'unknown' && c.kind === 'operator'),
].filter(Boolean).map(asCard)
const clawds = CLAWDS.map((c) => ({ ...clawdCard(c, '7'), seed: '7', rarity: c.rarity, pack: 'all', ver: 2, day: 335 }))
</script>

<template>
  <div class="p-4">
    <div class="mb-8 grid grid-cols-5 gap-6">
      <HoloCard v-for="c in showcase" :key="c.seed" :card="c" />
    </div>
    <h2 class="mb-2 text-lg">小克卡</h2>
    <div id="clawds" class="mb-8 grid grid-cols-5 gap-6">
      <HoloCard v-for="c in clawds" :key="c.canonId" :card="c" />
    </div>
    <h2 class="mb-2 text-lg">v2 边界情形</h2>
    <div class="mb-8 grid grid-cols-4 gap-6">
      <HoloCard v-for="c in edge" :key="c.canonId" :card="c" />
    </div>
    <h2 class="mb-2 text-lg">精选卡（v1）</h2>
    <div class="grid grid-cols-6 gap-3">
      <figure v-for="c in canons" :key="c.seed" class="text-xs">
        <img :src="renderPortrait(c, { scale: 3 })" class="pixel w-full" />
        <figcaption>{{ c.rarity }} {{ c.name }}</figcaption>
      </figure>
    </div>
    <h2 class="mt-6 mb-2 text-lg">普通人</h2>
    <div class="grid grid-cols-8 gap-3">
      <figure v-for="c in commoners" :key="c.seed" class="text-xs">
        <img :src="renderPortrait(c, { scale: 3 })" class="pixel w-full" />
        <figcaption>{{ c.race.name }}·{{ c.job.name }}·{{ c.infection }}</figcaption>
      </figure>
    </div>
  </div>
</template>
