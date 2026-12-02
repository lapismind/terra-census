<script setup>
// 高稀有度登场：全屏压暗 → 卡背居中蓄力，光色从 SR 起逐档升格（SR 紫 → SSR 金 → UR 虹）→ 白闪翻面 → 名字横幅。
// 蓄力中点一下可快进到翻面；翻面后点一下收场。
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import gsap from 'gsap'
import HoloCard from './HoloCard.vue'
import CardBack from './CardBack.vue'
import { sfxCharge, sfxHit, sfxReveal } from '../core/audio.js'
import { burst, RARITY_COLOR } from '../render/particles.js'

const props = defineProps({
  card: { type: Object, required: true },
  from: { type: Number, default: 2 }, // 起始光色档位；UR 装金光时从 SSR 起，不经过 SR
})
const emit = defineEmits(['done'])

const RANKS = ['N', 'R', 'SR', 'SSR', 'UR']
const lvl = RANKS.indexOf(props.card.rarity)
const stageLvl = ref(props.from) // 当前光色档位
const color = computed(() => RARITY_COLOR[RANKS[stageLvl.value]])
const revealed = ref(false)
const canClose = ref(false)

const root = ref(null)
const cardEl = ref(null)
const flipEl = ref(null)
const raysEl = ref(null)
const whiteEl = ref(null)
const bannerEl = ref(null)
let tl = null

const center = () => {
  const r = cardEl.value.getBoundingClientRect()
  return [r.left + r.width / 2, r.top + r.height / 2]
}

function stageHit(k) {
  stageLvl.value = k
  sfxHit(k)
  const [x, y] = center()
  burst(x, y, { color: RARITY_COLOR[RANKS[k]], count: 20 + k * 10, speed: 5 + k, life: 0.7, ring: true, rainbow: k === 4 })
  if (navigator.vibrate && navigator.userActivation?.hasBeenActive) navigator.vibrate(30 + k * 10)
}

function doReveal() {
  revealed.value = true
  sfxReveal(props.card.rarity)
  const [x, y] = center()
  burst(x, y, { color: RARITY_COLOR[props.card.rarity], count: 90 + lvl * 50, speed: 10 + lvl * 3, life: 1.3 + lvl * 0.2, rainbow: lvl === 4, ring: true })
  if (navigator.vibrate && navigator.userActivation?.hasBeenActive) navigator.vibrate([40, 30, 60])
}

onMounted(() => {
  const CH = 0.8 // 每档蓄力时长
  tl = gsap.timeline()
  tl.fromTo(root.value, { opacity: 0 }, { opacity: 1, duration: 0.3 })
    .fromTo(cardEl.value, { y: 120, scale: 0.55, rotate: -6 }, { y: 0, scale: 1, rotate: 0, duration: 0.5, ease: 'back.out(1.4)' }, '<')
    .fromTo(raysEl.value, { opacity: 0, scale: 0.6 }, { opacity: 0.45, scale: 1, duration: 0.5 }, '<0.1')
    .call(() => stageHit(props.from))
  // 每升一档：蓄力（抖 + 光变强）→ 一击换色
  for (let k = props.from; k <= lvl; k++) {
    tl.call(() => sfxCharge(k, CH))
      .to(cardEl.value, { keyframes: { x: [0, -3, 3, -4, 4, -2, 2, 0], ease: 'none' }, duration: CH, ease: 'power1.in' })
      .to(raysEl.value, { opacity: 0.6 + (k - 2) * 0.15, scale: 1.12, duration: CH, ease: 'power2.in' }, '<')
      .to(cardEl.value, { scale: 1.06, duration: CH, ease: 'power2.in' }, '<')
    if (k < lvl) {
      tl.call(() => stageHit(k + 1))
        .to(cardEl.value, { scale: 1, duration: 0.25, ease: 'back.out(3)' })
        .to(raysEl.value, { scale: 1, duration: 0.25 }, '<')
    }
  }
  tl.addLabel('flip')
    .to(whiteEl.value, { opacity: 1, duration: 0.09, ease: 'power2.in' })
    .call(doReveal)
    .set(flipEl.value, { rotateY: 180 })
    .set(cardEl.value, { scale: 1.12, x: 0 })
    .to(whiteEl.value, { opacity: 0, duration: 0.7, ease: 'power2.out' })
    .to(cardEl.value, { scale: 1, duration: 0.8, ease: 'elastic.out(1, 0.55)' }, '<')
    .to(raysEl.value, { opacity: 0.9, scale: 1.3, duration: 0.8, ease: 'power2.out' }, '<')
    .fromTo(bannerEl.value, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.45, ease: 'power2.out' }, '<0.15')
    .call(() => (canClose.value = true))
})
onBeforeUnmount(() => tl?.kill())

function onTap() {
  if (!revealed.value) {
    // 快进：至少看到第一档光再允许跳
    if (tl.time() > 0.6) tl.seek('flip')
    return
  }
  if (!canClose.value) return
  canClose.value = false
  gsap.to(root.value, { opacity: 0, duration: 0.3, onComplete: () => emit('done') })
}
</script>

<template>
  <div ref="root" class="cine" :class="[`l${stageLvl}`, { done: revealed }]" :style="{ '--c': color }" @click="onTap">
    <div ref="raysEl" class="rays" />
    <div class="glow" />
    <div class="body">
      <div ref="cardEl" class="cardbox">
        <div ref="flipEl" class="flipper">
          <div class="side front"><HoloCard :card="card" :interactive="revealed" idle /></div>
          <div class="side backside"><CardBack :rarity="RANKS[stageLvl]" /></div>
        </div>
      </div>
      <div ref="bannerEl" class="banner">
        <div class="rk font-num">{{ card.rarity }}</div>
        <div class="nm">{{ card.name }}</div>
        <div class="sub">{{ [card.job?.name, card.region?.name].filter(Boolean).join(' · ') }}</div>
      </div>
    </div>
    <p class="tap">{{ revealed ? '点一下继续' : '点一下跳过' }}</p>
    <div ref="whiteEl" class="white" />
  </div>
</template>

<style scoped>
.cine {
  position: fixed; inset: 0; z-index: 55; overflow: hidden; cursor: pointer; user-select: none;
  background: radial-gradient(circle at 50% 42%, color-mix(in srgb, var(--c) 22%, #07080c) 0%, #05060a 62%);
  transition: background 0.3s;
  display: grid; place-items: center;
}
.rays {
  position: absolute; left: 50%; top: 42%; width: 240vmax; height: 240vmax; margin: -120vmax 0 0 -120vmax;
  background: repeating-conic-gradient(from 0deg, color-mix(in srgb, var(--c) 55%, transparent) 0deg 5deg, transparent 5deg 15deg);
  mask: radial-gradient(circle, #000 0%, rgba(0,0,0,0.6) 18%, transparent 42%);
  animation: spin 14s linear infinite;
  opacity: 0;
}
.l3 .rays { animation-duration: 9s; }
.l4 .rays { animation: spin 6s linear infinite, hue 2.4s linear infinite; }
.glow { position: absolute; left: 50%; top: 42%; width: 70vmin; height: 70vmin; margin: -35vmin 0 0 -35vmin; border-radius: 50%; background: radial-gradient(circle, color-mix(in srgb, var(--c) 45%, transparent), transparent 65%); filter: blur(10px); pointer-events: none; }
.l4 .glow { animation: hue 2.4s linear infinite; }
.body { position: relative; display: flex; flex-direction: column; align-items: center; gap: 18px; margin-top: -4vh; }
.cardbox { width: min(320px, 64vw, calc(56dvh * 5 / 7)); aspect-ratio: 5 / 7; perspective: 1400px; position: relative; }
.flipper { position: absolute; inset: 0; transform-style: preserve-3d; }
.side { position: absolute; inset: 0; backface-visibility: hidden; -webkit-backface-visibility: hidden; }
.front { transform: rotateY(180deg); } /* 翻面后 flipper 转 180°，正面露出 */
.flipper .backside :deep(.back) { box-shadow: 0 0 50px 10px color-mix(in srgb, var(--c) 70%, transparent); border-color: var(--c); }
.l4 .backside :deep(.back) { animation: hue 1.2s linear infinite; }
.banner { text-align: center; opacity: 0; }
.rk { font-size: 34px; font-weight: 800; letter-spacing: 0.12em; line-height: 1; color: var(--c); text-shadow: 0 0 18px var(--c); }
.l4 .rk { background: linear-gradient(90deg, #ff5a5a, #ffd34a, #5affb0, #5ac8ff, #b05aff, #ff5a5a); background-size: 200% 100%; -webkit-background-clip: text; background-clip: text; color: transparent; animation: slide 2s linear infinite; text-shadow: none; filter: drop-shadow(0 0 10px rgba(255,255,255,0.35)); }
.nm { margin-top: 6px; font-family: var(--font-hand); font-size: 26px; font-weight: 700; color: #f4efe2; letter-spacing: 0.06em; }
.sub { margin-top: 2px; font-size: 13px; color: #a9a59a; }
.tap { position: absolute; bottom: 4vh; left: 0; right: 0; text-align: center; font-size: 13px; color: rgba(255,255,255,0.45); animation: blink 1.6s ease-in-out infinite; }
.white { position: absolute; inset: 0; background: #fff; opacity: 0; pointer-events: none; }
@keyframes spin { to { transform: rotate(360deg); } }
@keyframes hue { to { filter: hue-rotate(360deg); } }
@keyframes slide { to { background-position: 200% 0; } }
@keyframes blink { 50% { opacity: 0.35; } }
@media (max-height: 640px) { .nm { font-size: 20px; } .rk { font-size: 26px; } }
@media (max-height: 460px) {
  .cine { grid-template-rows: minmax(0, 1fr) auto; padding: 8px 12px max(8px, env(safe-area-inset-bottom)); }
  .body { gap: 8px; margin-top: 0; }
  .cardbox { width: min(320px, 64vw, calc(50dvh * 5 / 7)); }
  .tap { position: static; }
}
</style>
