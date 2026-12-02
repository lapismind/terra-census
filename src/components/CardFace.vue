<script setup>
// 卡面排版。尺寸全部用 cqw（相对卡片宽度），同一组件既做缩略图也做大图。
import { computed } from 'vue'
import { renderPortrait, hasBust } from '../render/doll.js'
import BustArt from './BustArt.vue'
import { INFECTION } from '../data/world.js'
import { quoteOf } from '../core/cardText.js'
import { STAT_KEYS, STAT_NAMES, ratingOf } from '../core/generate.js'

const props = defineProps({ card: { type: Object, required: true }, static: Boolean })
const c = computed(() => props.card)
const bust = computed(() => hasBust(c.value))
const portrait = computed(() => (bust.value ? null : renderPortrait(c.value, { scale: 4 })))
// 画框主色，和样式里的 --frame 一致
const FRAME = { N: '#a8936a', R: '#5a8ac0', SR: '#a070e0', SSR: '#e0b040', UR: '#ff6a5a' }
const isCanon = computed(() => c.value.kind === 'canon')
const quote = computed(() => quoteOf(c.value))

const infectLabel = computed(() => {
  const s = c.value.infection
  if (INFECTION[s]) return INFECTION[s].name
  return { infected: '感染者', classified: '档案保密' }[s] ?? '—'
})
const infectTone = computed(() => ({ none: 'ok', latent: 'warn', mid: 'bad', late: 'dire', infected: 'bad', classified: 'mute' })[c.value.infection])
const lifePct = computed(() => (c.value.life ? Math.round((100 * c.value.age) / c.value.life.total) : 0))
const remainText = computed(() => {
  const r = c.value.life?.remain
  if (r == null) return ''
  return r <= 0 ? '不足一年' : `约 ${r} 年`
})
</script>

<template>
  <div class="cq">
  <!-- 有半身像的精选卡：整张原图放在左上，右边是档案栏，下面是台词 -->
  <div v-if="bust" class="face bustface" :class="`r-${c.rarity}`">
    <div class="photo">
      <BustArt :card="c" :tone="FRAME[c.rarity]" full />
      <div class="art-holo" />
    </div>
    <aside class="side">
      <span class="rk font-num">{{ c.rarity }}</span>
      <div class="sname" :class="{ l5: c.name.length >= 5, l7: c.name.length >= 7 }">{{ c.name }}</div>
      <div class="smeta">{{ c.race.name }} · {{ c.region.name }}</div>
      <div class="sfac">{{ c.faction }}</div>
      <ul class="six">
        <li><i>矿石病</i><b :class="`t-${infectTone}`">{{ infectLabel }}</b></li>
        <li v-for="k in STAT_KEYS" :key="k"><i>{{ STAT_NAMES[k] }}</i><b :class="`g-${ratingOf(c.stats[k])}`">{{ ratingOf(c.stats[k]) }}</b></li>
      </ul>
      <ul v-if="c.talents.length" class="stal">
        <li v-for="t in c.talents" :key="t.name" :class="`tr-${t.tier}`">{{ t.name }}</li>
      </ul>
      <span v-if="c.status === 'sealed'" class="stag">档案封存</span>
    </aside>
    <blockquote v-if="quote" class="wish" :class="{ long: quote.text.length > 34, xlong: quote.text.length > 56 }">
      <p>{{ quote.text }}</p>
    </blockquote>
  </div>

  <div v-else class="face" :class="[`r-${c.rarity}`, { canon: isCanon }]">
    <header class="top">
      <span class="rk font-num">{{ c.rarity }}</span>
      <span class="name">{{ c.name }}</span>
      <span class="meta">{{ c.race.name }} · {{ c.region.name }}</span>
    </header>

    <div class="art">
      <img :src="portrait" class="pixel" alt="" draggable="false" />
      <div class="art-holo" />
      <span v-if="!isCanon || c.status === 'sealed'" class="tag font-num">{{ isCanon ? '档案封存' : `${c.year} 年` }}</span>
    </div>

    <div class="rows">
      <div class="row">
        <template v-if="!isCanon">
          <span><i>职业</i>{{ c.job.name }}</span>
          <span><i>年龄</i>{{ c.age }} 岁</span>
          <span class="grow"><i>所在</i>{{ c.city }}</span>
        </template>
        <template v-else>
          <span class="grow"><i>所属</i>{{ c.faction }}</span>
        </template>
      </div>

      <div class="row">
        <span class="chip" :class="`t-${infectTone}`"><i>矿石病</i>{{ infectLabel }}</span>
        <span v-if="!isCanon" class="life">
          <i>余寿</i>
          <span class="bar"><b :style="{ width: lifePct + '%' }" /><em :class="`t-${infectTone}`" :style="{ width: 100 - lifePct + '%' }" /></span>
          <span class="font-num">{{ remainText }}</span>
        </span>
      </div>

      <div v-if="c.talents.length" class="talents">
        <span v-for="t in c.talents" :key="t.name" class="talent" :class="`tr-${t.tier}`">{{ t.name }}</span>
      </div>
    </div>

    <blockquote v-if="quote" class="wish" :class="{ long: quote.text.length > 34, xlong: quote.text.length > 56 }">
      <p>{{ quote.text }}</p>
    </blockquote>

  </div>
  </div>
</template>

<style scoped>
/* 卡面：档案纸。规则——方角、细线、平涂；不用胶囊徽章、半透明圆角框、左侧色边这类套路。 */
.cq { container-type: inline-size; position: absolute; inset: 0; }
.face {
  position: absolute; inset: 0;
  display: flex; flex-direction: column;
  padding: 4cqw 4.4cqw 4cqw;
  gap: 2.2cqw;
  border-radius: 4.5cqw;
  overflow: hidden;
  color: #2a241c;
  font-size: 3.4cqw;
  line-height: 1.35;
  text-align: left;
  background: var(--paper-bg);
  user-select: none;
}
/* 普通人：牛皮纸 / 档案蓝灰 */
.r-N { --paper-bg: var(--tex-kraft, #d8c8a4); --frame: #8f7a52; --accent: #6a5a3a; --rule: rgba(60,45,20,0.28); }
.r-R { --paper-bg: var(--tex-file, #cfd6dc); --frame: #3f6fa6; --accent: #2a5a90; --rule: rgba(20,40,70,0.25); }
/* 精选卡：平涂深色，稀有度只体现在细框和字标的颜色上 */
.r-SR, .r-SSR, .r-UR { color: #ece8de; --rule: rgba(236,232,222,0.2); }
.r-SR { --paper-bg: #211c2b; --frame: #a888e8; --accent: #c8b0ff; }
.r-SSR { --paper-bg: #221d14; --frame: #e0b850; --accent: #f2d27a; }
.r-UR { --paper-bg: #25161c; --frame: #ff7a68; --accent: #ffb4a6; }

/* 内框：方角细线 */
.face::before { content: ''; position: absolute; inset: 2cqw; border: 0.25cqw solid var(--frame); opacity: 0.6; pointer-events: none; }

/* 稀有度字标：等宽字 + 一段细线 */
.rk { font-weight: 700; font-size: 3.2cqw; letter-spacing: 0.18em; color: var(--frame); display: inline-flex; align-items: center; gap: 1.6cqw; }
.rk::after { content: ''; width: 6cqw; height: 0.25cqw; background: currentColor; opacity: 0.7; }

.top { display: flex; align-items: baseline; gap: 2.4cqw; position: relative; }
.top .rk::after { display: none; }
.name { font-family: var(--font-hand); font-size: 6.6cqw; font-weight: 700; letter-spacing: 0.02em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.meta { margin-left: auto; font-size: 3cqw; opacity: 0.7; white-space: nowrap; }

.art { position: relative; aspect-ratio: 4 / 3; overflow: hidden; box-shadow: 0 0 0 0.25cqw var(--frame); background: #000; }
.art img { width: 100%; height: 100%; display: block; }
.art .tag { position: absolute; left: 0; bottom: 0; font-size: 2.8cqw; padding: 0.4cqw 1.6cqw; background: #18191c; color: #f2f0ea; letter-spacing: 0.08em; }
.art-holo { position: absolute; inset: 0; pointer-events: none; }

.rows { display: flex; flex-direction: column; gap: 1.4cqw; position: relative; }
.row { display: flex; gap: 3cqw; align-items: center; white-space: nowrap; min-width: 0; }
.row > span { display: inline-flex; align-items: baseline; gap: 1.2cqw; min-width: 0; }
.row .grow { flex: 1; overflow: hidden; }
i { font-style: normal; font-size: 2.6cqw; opacity: 0.6; }
.chip { }
.t-ok { color: #3a7a44; } .t-warn { color: #a06e10; } .t-bad { color: #b84a34; } .t-dire { color: #c42a2a; font-weight: 700; } .t-mute { opacity: 0.7; }
.r-SR .t-ok, .r-SSR .t-ok, .r-UR .t-ok { color: #8ad49a; }
.r-SR .t-bad, .r-SSR .t-bad, .r-UR .t-bad { color: #f08a70; }
.life { flex: 1; align-items: center !important; }
.bar { flex: 1; display: flex; height: 1.4cqw; overflow: hidden; background: var(--rule); min-width: 10cqw; }
.bar b { background: currentColor; opacity: 0.35; }
.bar em { background: currentColor; }
em.t-ok { background: #5aa86a; } em.t-warn { background: #d0a030; } em.t-bad { background: #d0603a; } em.t-dire { background: #d02a2a; } em.t-mute { background: #888; }

/* 天赋：名字前一个方点，方点颜色是天赋稀有度 */
.talents { display: flex; flex-wrap: wrap; gap: 0.8cqw 3cqw; }
.talent { font-size: 3.1cqw; display: inline-flex; align-items: center; gap: 1.2cqw; }
.talent::before, .stal li::before { content: ''; width: 1.6cqw; height: 1.6cqw; background: var(--tc, currentColor); flex: none; }
.tr-N { --tc: #8a7a5a; } .tr-R { --tc: #3a7ad0; } .tr-SR { --tc: #9a5ae0; } .tr-SSR { --tc: #d09a20; }
.tr-UR { --tc: linear-gradient(135deg, #ff5a5a, #ffb84a, #5ad0ff, #b05aff); }

/* 引语：不加框。上方一条细线，正文用直角引号 */
.wish { margin: 0; flex: 1; position: relative; padding-top: 2cqw; border-top: 0.25cqw solid var(--rule); min-height: 0; overflow: hidden; }
.wish p { margin: 0; font-family: var(--font-hand); font-size: 4.4cqw; line-height: 1.5; text-indent: -1em; padding-left: 1em; }
.wish p::before { content: '「'; }
.wish p::after { content: '」'; }
/* 胜利台词最长 76 字：超过 34 字缩小字号，排 3 行内 */
.wish.long p { font-size: 3.6cqw; line-height: 1.45; }
.wish.xlong p { font-size: 3.3cqw; line-height: 1.4; }

/* —— 半身像版式 —— 左 54cqw 照片（1:2，整张原图），右档案栏，下方引语 —— */
.bustface { display: grid; grid-template-columns: 54cqw 1fr; grid-template-rows: 108cqw 1fr; column-gap: 3.4cqw; row-gap: 3cqw; }
.photo { position: relative; grid-row: 1; grid-column: 1; overflow: hidden; box-shadow: 0 0 0 0.25cqw var(--frame); }
.side { grid-row: 1; grid-column: 2; display: flex; flex-direction: column; gap: 1.4cqw; min-width: 0; position: relative; }
.sname { font-family: var(--font-hand); font-size: 7.2cqw; font-weight: 700; line-height: 1.12; letter-spacing: 0.02em; word-break: break-all; margin-top: 0.6cqw; }
.sname.l5 { font-size: 5.8cqw; } .sname.l7 { font-size: 4.8cqw; }
.smeta { font-size: 3cqw; opacity: 0.65; }
.sfac { font-size: 3.3cqw; line-height: 1.25; }
/* 评级表：矿石病 + 官方六维（干员档案「综合体检测试」）。表头一条细线，行间不加线 */
.six, .stal { list-style: none; margin: 0; padding: 1.4cqw 0 0; border-top: 0.25cqw solid var(--rule); display: flex; flex-direction: column; gap: 0.7cqw; }
.six { margin-top: 1cqw; }
.six li { display: flex; justify-content: space-between; align-items: baseline; gap: 1cqw; }
.six i { font-size: 2.5cqw; }
.six b { font-size: 3cqw; font-weight: 700; }
.g-卓越 { color: #b8860b; } .g-优良 { color: #3a7a44; } .g-标准 { opacity: 0.9; } .g-普通 { opacity: 0.5; } .g-缺陷 { color: #b84a34; }
.r-SR .g-卓越, .r-SSR .g-卓越, .r-UR .g-卓越 { color: #f2d27a; } .r-SR .g-优良, .r-SSR .g-优良, .r-UR .g-优良 { color: #8ad49a; }
.stal li { display: flex; align-items: center; gap: 1.4cqw; font-size: 3.1cqw; line-height: 1.25; }
.stag { margin-top: auto; align-self: flex-start; font-size: 2.8cqw; padding: 0.4cqw 1.6cqw; background: #18191c; color: #f2f0ea; letter-spacing: 0.08em; }
.bustface .wish { grid-column: 1 / -1; }
</style>
