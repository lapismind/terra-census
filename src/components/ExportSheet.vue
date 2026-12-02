<script setup>
// 导出长图的版式（固定 720px 宽）。全息效果烘焙成静态渐变——导出走 SVG foreignObject，
// mix-blend-mode 等效果在部分浏览器里不可靠，所以这里只用普通叠加。
import { computed } from 'vue'
import CardFace from './CardFace.vue'
import RadarChart from './RadarChart.vue'
import { dayToDate } from '../core/sharecode.js'
import { RARITY_COLOR } from '../render/particles.js'
import { quoteOf } from '../core/cardText.js'

const props = defineProps({ card: Object, code: String })
const color = computed(() => RARITY_COLOR[props.card.rarity])
const quote = computed(() => quoteOf(props.card))
const url = computed(() => `${location.host}/#c=${props.code}`)
</script>

<template>
  <div class="sheet" :class="`x-${card.rarity}`">
    <div class="head">
      <div>
        <div class="t1">小克的泰拉大陆调查</div>
        <div class="t2 font-num">CLAWD'S TERRA SURVEY</div>
      </div>
      <div class="date font-num">调查日 {{ dayToDate(card.day) }}</div>
    </div>

    <div class="cardwrap">
      <div class="card"><CardFace :card="card" /><div class="bake" /></div>
    </div>

    <div class="panel" :class="{ solo: !quote }">
      <div class="radar"><RadarChart :stats="card.stats" :color="color" /></div>
      <div v-if="quote" class="wish">
        <div class="wt">“{{ quote.text }}”</div>
      </div>
    </div>

    <div class="foot">
      <div>
        <div class="code font-num">{{ code }}</div>
        <div class="url font-num">{{ url }}</div>
      </div>
      <div class="note">明日方舟非官方同人作品，与鹰角网络无关，非商用<br />小克是 Claude 的吉祥物 Clawd</div>
    </div>
  </div>
</template>

<style scoped>
.sheet { width: 720px; padding: 36px 40px 30px; background: #121317; color: #ebe7dc; font-family: var(--font-ui); display: flex; flex-direction: column; gap: 26px;
  background-image: linear-gradient(rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px);
  background-size: 24px 24px; }
.head { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 1px solid #2e313a; padding-bottom: 14px; }
.t1 { font-family: var(--font-hand); font-size: 30px; font-weight: 700; letter-spacing: 0.06em; }
.t2 { font-size: 11px; letter-spacing: 0.3em; color: #f2b84a; }
.date { font-size: 13px; color: #8d8f98; }
.cardwrap { display: flex; justify-content: center; }
.card { width: 420px; aspect-ratio: 5 / 7; position: relative; border-radius: 19px; overflow: hidden; box-shadow: 0 20px 50px -16px rgba(0,0,0,0.9); }
.bake { position: absolute; inset: 0; pointer-events: none; }
.x-SR .bake { background: linear-gradient(125deg, transparent 30%, rgba(200,150,255,0.18) 45%, rgba(120,220,255,0.15) 55%, transparent 70%); }
.x-SSR .bake { background: linear-gradient(125deg, transparent 25%, rgba(255,230,150,0.25) 45%, rgba(255,255,255,0.2) 50%, transparent 70%); box-shadow: inset 0 0 0 3px rgba(255,204,74,0.6); }
.x-UR .bake { background: linear-gradient(125deg, rgba(255,90,90,0.16), rgba(255,211,74,0.16), rgba(90,255,176,0.16), rgba(90,200,255,0.16), rgba(176,90,255,0.16)); box-shadow: inset 0 0 0 3px rgba(255,106,90,0.7); }
.panel.solo { grid-template-columns: 260px; justify-content: center; }
.panel { display: grid; grid-template-columns: 260px 1fr; gap: 24px; align-items: center; background: #1a1c22; border: 1px solid #2e313a; border-radius: 14px; padding: 18px 22px; }
.wl { font-size: 12px; color: #8d8f98; margin-bottom: 6px; }
.wt { font-family: var(--font-hand); font-size: 24px; line-height: 1.5; }
.who { margin-top: 10px; font-size: 13px; color: #8d8f98; }
.foot { display: flex; justify-content: space-between; align-items: flex-end; gap: 16px; }
.code { font-size: 20px; color: #f2b84a; letter-spacing: 0.06em; }
.url { font-size: 12px; color: #8d8f98; margin-top: 2px; }
.note { font-size: 11px; color: #5c5f69; text-align: right; line-height: 1.6; }
</style>
