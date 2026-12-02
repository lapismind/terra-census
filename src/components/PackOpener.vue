<script setup>
// 开包全流程：拉开拉链 → 爆光 → 档案出袋 →（默认）叠成一摞逐张掀开 /（设置）一次铺开 → 结算。
// 拉链手感：向左拖动累加进度（从包上任意位置开始拖都行），缝里透光颜色随进度逐级升格到本包最高稀有度。
import { ref, computed, nextTick, onMounted, onBeforeUnmount, watch } from 'vue'
import gsap from 'gsap'
import { useGame, cardOf } from '../stores/game.js'
import { RARITIES } from '../data/packs.js'
import { PACKS_V2 } from '../data/packs-v2.js'
import { rollPack, topRarity, rarityRank } from '../core/pack.js'
import { sfxTear, sfxRip, sfxReveal, sfxFlip, sfxLevelUp, unlockAudio, sfxClick, sfxHit } from '../core/audio.js'
import { burst, RARITY_COLOR } from '../render/particles.js'
import { openDetail } from '../stores/ui.js'
import { setShafts, fadeShafts } from '../render/lightShafts.js'
import HoloCard from './HoloCard.vue'
import CardBack from './CardBack.vue'
import CardFace from './CardFace.vue'
import ZipBag from './ZipBag.vue'
import RevealCinematic from './RevealCinematic.vue'

const props = defineProps({
  offer: { type: Object, required: true }, // OFFERS 条目（寻访）或公招格
  // 首页直接放这个组件：拉之前问一声能不能开（是否持有 / 公招是否已领），真正拉开时再扣
  canBegin: { type: Function, default: null },
  onOpen: { type: Function, default: null },
})
const emit = defineEmits(['close', 'again', 'stage'])
const game = useGame()
const offer = computed(() => props.offer)
const pack = computed(() => offer.value.pack)

const refs = ref(rollPack(offer.value, game.level))
// 仅开发环境：?force=UR 强制最后一张为指定稀有度，用来检查高稀有度演出
if (import.meta.env.DEV) {
  const f = new URLSearchParams(location.search).get('force')
  if (f && RARITIES.includes(f)) refs.value[refs.value.length - 1].rarity = f
}
// 仅开发环境：?fake=1 让 UR 包必定先装成 SSR 金光
const FORCE_FAKE = import.meta.env.DEV && new URLSearchParams(location.search).has('fake')
const N = refs.value.length
const cards = computed(() => refs.value.map(cardOf))
const top = computed(() => topRarity(refs.value))
const topIdx = computed(() => rarityRank(top.value))
const mode = N > 1 && game.spreadAll ? 'spread' : 'stack'

const stage = ref('zip') // zip | stack | spread | summary
watch(stage, (v) => emit('stage', v), { immediate: true })
// 开拉前检查一次；不通过就不让拉
function tryBegin() {
  if (props.canBegin && !props.canBegin()) return false
  return true
}
const progress = ref(0)
const result = ref(null)
const bagEl = ref(null)
const flashEl = ref(null)
const COMPLETE = 0.86
// 震动只在用户已经点按过页面后调用，否则浏览器会拦截并报错
const buzz = (pattern) => { if (navigator.vibrate && navigator.userActivation?.hasBeenActive !== false) navigator.vibrate(pattern) }

// 拉链缝里的光照实透露本包最高稀有度（还原原作）；
// 但 UR 包有 10% 先装成 SSR 金光，拉到底才突然转成彩光。
const fakeUR = top.value === 'UR' && (FORCE_FAKE || Math.random() < 0.1)
const unmasked = ref(!fakeUR)
const zipTop = computed(() => (unmasked.value ? topIdx.value : 3))
const glowIdx = computed(() => {
  // 装金光时一上来就是金色，不经过低档颜色
  if (!unmasked.value) return progress.value > 0.03 ? 3 : 0
  return Math.min(zipTop.value, Math.floor((progress.value / COMPLETE) * (topIdx.value + 1)))
})
// 卡堆里的卡背只透露到 SR 档，具体哪张是 SSR / UR 留到全屏登场再揭晓
const teaseRarity = (r) => (rarityRank(r) >= 2 ? (fakeUR && r === 'UR' ? 'SSR' : 'SR') : r)
const glow = computed(() => RARITY_COLOR[RARITIES[glowIdx.value]])
let lastGlow = 0

// ———————— 缝里的体积光柱：每帧按缝两端的屏幕坐标更新 ————————
let shaftRaf = 0
let shaftBoost = 0
function shaftTick() {
  const root = bagEl.value
  if (stage.value === 'zip' && root) {
    const a = root.querySelector('.seam-a')?.getBoundingClientRect()
    const b = root.querySelector('.slider')?.getBoundingClientRect()
    if (a && b) {
      const p = progress.value
      const power = p > 0.02 ? Math.min(1, p / COMPLETE) * (0.55 + glowIdx.value * 0.18) + shaftBoost : 0
      setShafts({ a: { x: a.left, y: a.top }, b: { x: b.left + b.width / 2, y: b.top + b.height / 2 }, power, color: glow.value, rainbow: glowIdx.value >= 4 })
    }
    shaftRaf = requestAnimationFrame(shaftTick)
  }
}
onMounted(() => { shaftRaf = requestAnimationFrame(shaftTick) })
onBeforeUnmount(() => { cancelAnimationFrame(shaftRaf); fadeShafts(0.2) })

// ———————— 拉拉链 ————————
let pointerId = null
let lastX = 0
let lastT = 0
function down(e) {
  if (stage.value !== 'zip' || finishing || autoTween || pointerId !== null || !e.isPrimary || e.button !== 0) return
  if (!tryBegin()) return
  unlockAudio()
  pointerId = e.pointerId
  lastX = e.clientX
  lastT = performance.now()
  e.currentTarget.setPointerCapture?.(e.pointerId)
}
function move(e) {
  if (e.pointerId !== pointerId) return
  const w = bagEl.value.getBoundingClientRect().width * 0.86
  const dx = e.clientX - lastX
  const now = performance.now()
  const speed = Math.abs(dx) / Math.max(1, now - lastT)
  lastX = e.clientX
  lastT = now
  if (dx >= 0) return
  setProgress(Math.min(1, progress.value - dx / w), speed, true)
}
function up(e) {
  // 快速划动可能只在抬手事件里拿到终点。
  move(e)
  cancelDrag(e)
}
function cancelDrag(e) {
  if (e.pointerId === pointerId) pointerId = null
}

function setProgress(p, speed = 0.5, byHand = false) {
  progress.value = p
  sfxTear(speed)
  if (byHand && speed > 0.3) buzz(3)
  if (glowIdx.value > lastGlow) {
    lastGlow = glowIdx.value
    const r = bagEl.value.getBoundingClientRect()
    burst(r.left + r.width * (0.93 - 0.86 * p), r.top + r.height * 0.26, { color: glow.value, count: 14 + lastGlow * 8, speed: 4, life: 0.6, ring: false })
    sfxFlip(RARITIES[Math.min(lastGlow, 1)])
  }
  if (p >= COMPLETE) finish()
}

let autoTween = null
function autoZip() {
  if (stage.value !== 'zip' || finishing || autoTween || pointerId !== null) return
  if (!tryBegin()) return
  unlockAudio()
  const o = { p: progress.value }
  autoTween = gsap.to(o, {
    p: COMPLETE, duration: 1, ease: 'power1.in',
    onUpdate: () => setProgress(o.p, 0.9),
    onComplete: () => (autoTween = null),
  })
}

// ———————— 拉开 ————————
let finishing = false
let unmounted = false
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
async function finish() {
  if (finishing) return
  finishing = true
  pointerId = null
  if (props.onOpen?.(offer.value) === false) {
    progress.value = 0
    lastGlow = 0
    finishing = false
    return
  }
  result.value = game.commitPack(refs.value)
  const o = { p: progress.value }
  gsap.to(o, { p: 1, duration: 0.15, onUpdate: () => (progress.value = o.p) })
  sfxRip()
  buzz([20, 40, 30])
  const r = bagEl.value.getBoundingClientRect()
  const cx = r.left + r.width / 2, cy = r.top + r.height * 0.26
  const pop = (lvl, spill = 1) => {
    setTimeout(() => sfxReveal(RARITIES[lvl]), 120)
    burst(cx, cy, { color: glow.value, count: (50 + lvl * 40) * spill, speed: 8 + lvl * 3 * spill, life: (1 + lvl * 0.2) * spill, rainbow: lvl === 4 })
    gsap.timeline()
      .to(flashEl.value, { opacity: 0.5 + lvl * 0.1, duration: 0.08, background: glow.value })
      .to(flashEl.value, { opacity: 0, duration: 0.7 + lvl * 0.15, ease: 'power2.out' })
  }
  if (!unmasked.value) {
    // 先当成 SSR，纯金光大量溢出；停半拍，金光一阵乱闪后突变彩光
    pop(3, 1.8)
    await wait(750)
    for (let k = 0; k < 4 && !unmounted; k++) { unmasked.value = !unmasked.value; await wait(60 + k * 15) }
    if (unmounted) return
    unmasked.value = true
    sfxHit(4)
    buzz([30, 30, 80])
    gsap.fromTo(bagEl.value, { x: -6 }, { x: 0, duration: 0.4, ease: 'elastic.out(1, 0.3)' })
    pop(4)
    await wait(800) // 让彩光多亮一会儿再收包
    if (unmounted) return
  } else pop(topIdx.value)
  shaftBoost = 1
  // 包先鼓一下，再沉下去淡出
  await gsap.timeline()
    .to(bagEl.value, { scale: 1.05, duration: 0.12, ease: 'power2.out' })
    .to(bagEl.value, { scale: 0.92, y: 60, opacity: 0, duration: 0.45, delay: 0.15, ease: 'power2.in' })
  if (unmounted) return
  cancelAnimationFrame(shaftRaf)
  fadeShafts(0.5)
  stage.value = mode
  await nextTick()
  if (mode === 'stack') {
    gsap.from('.pile .pc', { y: 140, scale: 0.6, opacity: 0, duration: 0.55, stagger: 0.04, ease: 'back.out(1.3)' })
    if (N === 1) singleRevealTimer = setTimeout(advance, 600) // 单张包出袋后直接掀开，不用再点
  }
  else gsap.from('.slot', { y: 160, scale: 0.4, opacity: 0, rotate: (i) => (i - N / 2) * 6, duration: 0.6, stagger: 0.06, ease: 'back.out(1.4)' })
}

// ———————— 翻开时的特效 ————————
function revealFx(i, el) {
  const rarity = refs.value[i].rarity
  sfxFlip(rarity)
  const lvl = rarityRank(rarity)
  if (!el) return
  const r = el.getBoundingClientRect()
  if (lvl >= 1) burst(r.left + r.width / 2, r.top + r.height / 2, { color: RARITY_COLOR[rarity], count: 12 + lvl * 26, speed: 3 + lvl * 2, life: 0.6 + lvl * 0.2, rainbow: lvl === 4, ring: lvl >= 2 })
  if (lvl >= 3) {
    gsap.timeline().to(flashEl.value, { opacity: 0.35, background: RARITY_COLOR[rarity], duration: 0.06 }).to(flashEl.value, { opacity: 0, duration: 0.6 })
    gsap.fromTo(el, { scale: 1.1 }, { scale: 1, duration: 0.6, ease: 'elastic.out(1, 0.5)' })
  }
}

// ———————— 高稀有度全屏登场 ————————
const isBig = (i) => rarityRank(refs.value[i].rarity) >= 2
const cine = ref(-1)
let cineResolve = null
const playCine = (i) => new Promise((r) => { cineResolve = r; cine.value = i })
function cineDone() { cine.value = -1; cineResolve?.(); cineResolve = null }
// 登场演出里已经放过声音和大爆光，回到卡堆只补一点余光
function afterglow(i, el) {
  if (!el) return
  const r = el.getBoundingClientRect()
  burst(r.left + r.width / 2, r.top + r.height / 2, { color: RARITY_COLOR[refs.value[i].rarity], count: 24, speed: 4, life: 0.7, ring: false, rainbow: refs.value[i].rarity === 'UR' })
}

// ———————— 逐张：一摞档案，点一次掀开一张 ————————
const shown = ref(0) // 已掀开张数；最上面那张（shown-1）正面朝上
const seen = ref(0) // 已收进下方的张数
const jitter = refs.value.map(() => (Math.random() - 0.5) * 5)
let singleRevealTimer = 0
const busy = ref(false)
async function advance() {
  if (busy.value || stage.value !== 'stack') return
  if (shown.value === N) return toSummary()
  busy.value = true
  sfxClick()
  const curEl = document.querySelector(`.pc[data-i="${shown.value - 1}"]`)
  if (curEl) {
    // 上一张掀走，收进下方
    await gsap.to(curEl, { x: -60, y: 40, rotate: -14, scale: 0.6, opacity: 0, duration: 0.32, ease: 'power2.in' })
    seen.value = shown.value
  }
  const next = shown.value
  const big = isBig(next)
  if (big) await playCine(next)
  shown.value++
  await nextTick()
  const el = document.querySelector(`.pc[data-i="${next}"]`)
  if (big) afterglow(next, el)
  else setTimeout(() => revealFx(next, el), 180)
  setTimeout(() => (busy.value = false), 420)
}
const pileStyle = (i) => {
  const d = i - shown.value // 0 = 下一张
  if (i === shown.value - 1) return { zIndex: 100, transform: 'none' }
  return { zIndex: 50 - d, transform: `translate(${d * 4}px, ${d * 4}px) rotate(${jitter[i]}deg)` }
}
function pileClick() {
  if (shown.value === 0) advance()
  else curDetail()
}
function curDetail() {
  const i = shown.value - 1
  if (i >= 0) openDetail(refs.value[i], cards.value[i])
}

// ———————— 铺开：卡背朝上，点哪张翻哪张 ————————
const flipped = ref(refs.value.map(() => false))
let flipping = false
async function flip(i, ev) {
  if (flipped.value[i]) return openDetail(refs.value[i], cards.value[i])
  if (flipping) return
  const el = ev?.currentTarget ?? document.querySelectorAll('.slot')[i]
  if (isBig(i)) {
    flipping = true
    await playCine(i)
    flipping = false
    flipped.value[i] = true
    afterglow(i, el)
  } else {
    flipped.value[i] = true
    revealFx(i, el)
  }
  if (flipped.value.every(Boolean)) setTimeout(toSummary, 700)
}
let flipTimer = 0
let flippingAll = false
async function flipAll() {
  if (flippingAll || flipping) return
  flippingAll = true
  sfxClick()
  const order = flipped.value.map((f, i) => (f ? -1 : i)).filter((i) => i >= 0)
  order.sort((a, b) => rarityRank(refs.value[a].rarity) - rarityRank(refs.value[b].rarity))
  // 普通卡按节奏连翻，高稀有度排在最后、逐张走全屏登场
  for (const i of order) {
    if (stage.value !== 'spread') return
    if (isBig(i)) await flip(i)
    else { flip(i); await new Promise((r) => { flipTimer = setTimeout(r, 240) }) }
  }
  flippingAll = false
}

// ———————— 结算 ————————
async function toSummary() {
  stage.value = 'summary'
  if (result.value?.levelAfter > result.value?.levelBefore) setTimeout(sfxLevelUp, 300)
  await nextTick()
  gsap.from('.sum-grid .sc', { y: 30, opacity: 0, duration: 0.35, stagger: 0.04 })
}
function skipAll() {
  if (busy.value) return
  sfxClick()
  toSummary()
}
const newUnlock = computed(() => {
  if (!result.value) return []
  const { levelBefore, levelAfter } = result.value
  return PACKS_V2.filter((p) => p.level > levelBefore && p.level <= levelAfter)
})

const onKey = (e) => {
  if (e.key !== ' ' && e.key !== 'Enter') return
  if (e.defaultPrevented || e.target?.closest?.('button, a, input, select, textarea, [role="dialog"], [contenteditable]')) return
  if (cine.value >= 0) return
  if (stage.value !== 'zip' && stage.value !== 'stack') return
  e.preventDefault()
  if (e.repeat) return
  if (stage.value === 'zip') autoZip()
  else advance()
}
onMounted(() => addEventListener('keydown', onKey))
onBeforeUnmount(() => {
  unmounted = true
  autoTween?.kill()
  clearTimeout(singleRevealTimer)
  clearTimeout(flipTimer)
  removeEventListener('keydown', onKey)
})
</script>

<template>
  <div class="opener" :class="{ zipping: stage === 'zip' }">
    <div ref="flashEl" class="flash" />

    <!-- 拉拉链 -->
    <div v-if="stage === 'zip'" class="zip-stage">
      <div
        ref="bagEl"
        class="bigbag"
        role="button"
        tabindex="0"
        :aria-label="`拉开${pack.name}`"
        @pointerdown="down"
        @pointermove="move"
        @pointerup="up"
        @pointercancel="cancelDrag"
        @lostpointercapture="cancelDrag"
      >
        <ZipBag :pack="pack" :size="N" :progress="progress" :glow="glow" :gi="glowIdx" />
      </div>
    </div>

    <!-- 逐张：一摞档案 -->
    <div v-else-if="stage === 'stack'" class="stack-stage">
      <div v-if="N > 1" class="count font-num">{{ shown === 0 ? `共 ${N} 份档案` : `第 ${shown} / ${N} 份` }}</div>
      <div class="pile" @click="pileClick">
        <div v-for="(c, i) in cards" v-show="i >= seen" :key="refs[i].seed" class="pc" :data-i="i" :style="pileStyle(i)">
          <div class="flipper" :class="{ on: i < shown }">
            <div class="side front"><HoloCard :card="c" :interactive="i === shown - 1" /></div>
            <div class="side backside"><CardBack :rarity="teaseRarity(refs[i].rarity)" :hint="i === shown" /></div>
          </div>
        </div>
      </div>
      <div class="stack-acts" :class="{ one: N === 1 }">
        <button v-if="N > 1" class="ghost" :class="{ hide: shown === N }" :disabled="busy" @click="skipAll">全部</button>
        <button class="primary" :disabled="busy" @click="advance">{{ shown === 0 ? '掀开' : shown < N ? `下一份 (${shown + 1}/${N})` : '查看结果' }}</button>
      </div>
      <div v-if="seen > 0" class="seenrow">
        <button v-for="i in seen" :key="i" class="sm" @click="openDetail(refs[i - 1], cards[i - 1])"><CardFace :card="cards[i - 1]" /></button>
      </div>
    </div>

    <!-- 铺开 -->
    <div v-else-if="stage === 'spread'" class="reveal">
      <div class="slots">
        <div v-for="(c, i) in cards" :key="refs[i].seed" class="slot" :class="{ on: flipped[i] }" @click="flip(i, $event)">
          <div class="flipper" :class="{ on: flipped[i] }">
            <div class="side front"><HoloCard :card="c" :interactive="flipped[i]" /></div>
            <div class="side backside"><CardBack :rarity="teaseRarity(refs[i].rarity)" /></div>
          </div>
        </div>
      </div>
      <button class="primary" @click="flipAll">全部翻开</button>
    </div>

    <!-- 结算 -->
    <div v-else class="summary">
      <div class="sum-grid" :class="{ one: N === 1 }">
        <button v-for="(c, i) in cards" :key="refs[i].seed" class="sc" @click="openDetail(refs[i], c)"><HoloCard :card="c" /></button>
      </div>
      <div class="sum">
        <span class="font-num">+{{ result.gained }} EXP</span>
        <span v-if="result.levelAfter > result.levelBefore" class="lvup">升到 Lv.{{ result.levelAfter }}</span>
        <span v-if="newUnlock.length" class="unlock">新卡包：{{ newUnlock.map((p) => p.name).join('、') }}</span>
        <span v-if="result.newCanon.length" class="unlock">图鉴新增 {{ result.newCanon.length }} 人</span>
      </div>
      <div class="sum-acts">
        <button class="ghost" @click="emit('close', !!result)">返回</button>
        <button class="primary" @click="emit('again')">再寻访一次</button>
      </div>
    </div>

    <RevealCinematic v-if="cine >= 0" :key="cine" :card="cards[cine]" :from="fakeUR && refs[cine].rarity === 'UR' ? 3 : 2" @done="cineDone" />
  </div>
</template>

<style scoped>
.opener { display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: calc(100dvh - var(--top-h) - var(--bot-h)); padding: 16px; }
.opener.zipping { flex: 1; min-height: 0; padding: 18px 16px 10px; }
.flash { position: fixed; inset: 0; pointer-events: none; opacity: 0; z-index: 50; mix-blend-mode: multiply; }

.zip-stage { display: flex; flex-direction: column; align-items: center; gap: 18px; }
.bigbag { width: min(400px, 76vw, 46dvh); touch-action: none; user-select: none; cursor: grab; animation: float 3.4s ease-in-out infinite; }
.bigbag:active { cursor: grabbing; }
@keyframes float { 50% { transform: translateY(-6px); } }
@media (max-width: 640px) { .bigbag { margin-right: 4vw; } }

/* —— 逐张 —— */
.stack-stage { display: flex; flex-direction: column; align-items: center; gap: 14px; width: 100%; }
.count { color: var(--color-ink); font-family: var(--font-mono); font-size: 12px; letter-spacing: 0.2em; padding: 2px 10px; background: #fff; border: 1px solid var(--color-line); }
.pile { position: relative; isolation: isolate; width: min(300px, 66vw); aspect-ratio: 5 / 7; cursor: pointer; margin-bottom: 18px; }
.pc { position: absolute; inset: 0; transition: transform 0.3s ease; perspective: 1200px; }
.stack-acts, .sum-acts { display: flex; flex-wrap: wrap; justify-content: center; gap: 12px; }
.stack-acts .hide { display: none; }
/* 单张包只有一个按钮：居中 */
.stack-acts.one { justify-content: center; }
.seenrow { display: flex; gap: 8px; flex-wrap: wrap; justify-content: center; max-width: 640px; }
.sm { position: relative; width: 52px; aspect-ratio: 5 / 7; border: 0; padding: 0; background: none; border-radius: 4px; overflow: hidden; box-shadow: 0 4px 10px rgba(0,0,0,0.5); }

/* —— 翻面（逐张与铺开共用） —— */
.flipper { position: relative; width: 100%; aspect-ratio: 5 / 7; transform-style: preserve-3d; transition: transform 0.55s cubic-bezier(.3,1.3,.5,1); transform: rotateY(180deg); }
.flipper.on { transform: rotateY(0deg); }
.side { position: absolute; inset: 0; backface-visibility: hidden; -webkit-backface-visibility: hidden; }
.backside { transform: rotateY(180deg); }

/* —— 铺开 —— */
.reveal { width: 100%; display: flex; flex-direction: column; align-items: center; gap: 18px; }
.slots { display: flex; flex-wrap: wrap; justify-content: center; gap: clamp(8px, 1.6vw, 18px); max-width: 1200px; }
.slot { width: clamp(120px, 15vw, 200px); perspective: 1200px; cursor: pointer; }
.slot:not(.on):hover .flipper { transform: rotateY(180deg) translateY(-6px); }
@media (max-width: 640px) { .slot { width: 29vw; } .slots { gap: 8px; } }

/* —— 结算 —— */
.summary { width: 100%; display: flex; flex-direction: column; align-items: center; gap: 16px; }
.sum-grid { display: flex; flex-wrap: wrap; justify-content: center; gap: clamp(8px, 1.4vw, 16px); max-width: 1200px; }
.sc { width: clamp(110px, 14vw, 190px); border: 0; padding: 0; background: none; cursor: zoom-in; }
.sum-grid.one .sc { width: min(300px, 66vw); }
@media (max-width: 640px) { .sc { width: 29vw; } }
.sum { display: flex; gap: 12px; flex-wrap: wrap; justify-content: center; align-items: center; }
.sum > span { padding: 4px 12px; background: var(--color-panel2); border: 1px solid var(--color-line); font-size: 14px; }
.lvup { color: #18191c; background: var(--color-amber) !important; border-color: #18191c !important; }
.unlock { color: var(--color-teal); }

button.primary { background: var(--color-amber); color: #18191c; border: 0; padding: 11px 28px; font-weight: 800; font-size: 15px; letter-spacing: 0.08em; clip-path: polygon(8px 0, 100% 0, 100% calc(100% - 8px), calc(100% - 8px) 100%, 0 100%, 0 8px); }
button.primary:hover { filter: brightness(1.08); }
button.ghost { background: #fff; border: 1px solid var(--color-line); padding: 10px 20px; color: var(--color-muted); font-size: 14px; font-weight: 600; letter-spacing: 0.06em; }
button.ghost:hover { color: var(--color-ink); border-color: var(--color-dim); }
@media (max-height: 620px) {
  .bigbag { width: min(400px, 76vw, max(110px, calc(100dvh - var(--top-h) - var(--bot-h) - 150px))); }
  .pile, .sum-grid.one .sc {
    width: min(300px, 66vw, max(110px, calc((100dvh - var(--top-h) - var(--bot-h) - 140px) * 5 / 7)));
  }
  .stack-stage { gap: 10px; }
  .pile { margin-bottom: 8px; }
}
</style>
