<script setup>
// 升级奖励领取：袋子一个个弹出来，点「收下」后飞向底部「寻访」，寻访标签跳一下。
import { computed, ref, onMounted, nextTick } from 'vue'
import gsap from 'gsap'
import { useGame } from '../stores/game.js'
import { offerById } from '../data/packs.js'
import { CLAUDE_OFFER } from '../data/claude-pack.js'
import { sfxReveal, sfxClick, sfxFlip } from '../core/audio.js'
import { burst } from '../render/particles.js'
import ZipBag from './ZipBag.vue'

const emit = defineEmits(['close'])
const game = useGame()
const offerOf = (id) => (id === CLAUDE_OFFER.id ? CLAUDE_OFFER : offerById[id])
// 打开时拍一份快照，领完后列表不跟着清空，动画能放完
const items = ref(Object.entries(game.pending).map(([id, n]) => ({ id, n, o: offerOf(id) })).filter((x) => x.o))
const total = computed(() => items.value.reduce((a, x) => a + x.n, 0))
const root = ref(null)
const dialog = ref(null)
const grid = ref(null)
const taking = ref(false)

onMounted(async () => {
  await nextTick()
  dialog.value.focus({ preventScroll: true })
  sfxFlip('R')
  gsap.from(root.value.querySelectorAll('.it'), { y: 40, scale: 0.4, rotate: () => gsap.utils.random(-14, 14), opacity: 0, duration: 0.5, stagger: 0.07, ease: 'back.out(1.8)' })
  gsap.from(root.value.querySelector('.box'), { y: 20, opacity: 0, duration: 0.25 })
})

function close() {
  if (!taking.value) emit('close')
}

async function take() {
  if (taking.value) return
  taking.value = true
  sfxClick()
  const tab = document.querySelector('.bottom .tabs button')
  const tr = tab?.getBoundingClientRect()
  const viewport = grid.value.getBoundingClientRect()
  const tiles = [...grid.value.children].map((el) => ({ el, r: el.getBoundingClientRect() }))
    .filter(({ r }) => r.bottom > viewport.top && r.top < viewport.bottom)
  game.claimPending()
  await Promise.all(tiles.map(({ el, r }, i) => {
    // 用浮在列表外的副本飞向底栏，列表滚动位置和裁剪范围始终保留。
    const tile = el.cloneNode(true)
    tile.setAttribute('aria-hidden', 'true')
    Object.assign(tile.style, {
      position: 'absolute', pointerEvents: 'none', transform: 'none', opacity: 1,
      left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px`,
    })
    root.value.append(tile)
    el.style.visibility = 'hidden'
    const dx = tr ? tr.left + tr.width / 2 - (r.left + r.width / 2) : 0
    const dy = tr ? tr.top + tr.height / 2 - (r.top + r.height / 2) : 300
    return gsap.to(tile, { x: dx, y: dy, scale: 0.2, rotate: gsap.utils.random(-40, 40), opacity: 0.2, duration: 0.55, delay: i * 0.06, ease: 'power2.in', onComplete: () => tile.remove() })
  }))
  if (tab) {
    const r = tab.getBoundingClientRect()
    burst(r.left + r.width / 2, r.top + r.height / 2, { color: '#ffd426', count: 26 + total.value * 2, speed: 5, life: 0.7, ring: true })
    gsap.fromTo(tab, { scale: 1.25 }, { scale: 1, duration: 0.5, ease: 'elastic.out(1, 0.4)' })
  }
  sfxReveal('SR')
  gsap.to(root.value, { opacity: 0, duration: 0.2, onComplete: () => emit('close') })
}
</script>

<template>
  <div ref="root" class="mask" @click.self="close" @keydown.esc.stop="close">
    <div ref="dialog" class="box" role="dialog" aria-modal="true" aria-label="升级奖励" tabindex="-1">
      <div class="h">
        <b>升级奖励</b><span class="font-num">LV {{ game.level }}</span>
        <button class="x" aria-label="关闭" :disabled="taking" @click="close">✕</button>
      </div>
      <div ref="grid" class="grid">
        <div v-for="x in items" :key="x.id" class="it" :style="{ '--pc': x.o.pack.color }">
          <ZipBag :pack="x.o.pack" :size="x.o.size" mini />
          <span class="nm">{{ x.o.pack.name.replace(/包$/, '') }}<template v-if="x.o.size > 1"> ×{{ x.o.size }}</template></span>
          <span class="n font-num">×{{ x.n }}</span>
        </div>
      </div>
      <button class="btn pri cut take" :disabled="taking" @click="take">收下 <span class="font-num">{{ total }}</span> 个包</button>
    </div>
  </div>
</template>

<style scoped>
.mask {
  position: fixed; inset: 0; z-index: 45; background: rgba(236,236,232,0.82); backdrop-filter: blur(8px);
  display: grid; grid-template: minmax(0, 1fr) / minmax(0, 1fr); place-items: center;
  padding: max(12px, env(safe-area-inset-top)) max(12px, env(safe-area-inset-right)) max(12px, env(safe-area-inset-bottom)) max(12px, env(safe-area-inset-left));
}
.box { width: min(620px, 100%); max-height: 100%; background: #fff; border-top: 4px solid #18191c; box-shadow: 0 24px 60px -20px rgba(0,0,0,0.3); padding: clamp(12px, 3dvh, 24px) clamp(14px, 4vw, 28px); display: flex; flex-direction: column; gap: clamp(8px, 2dvh, 18px); }
.box:focus { outline: none; }
.h { display: flex; flex: none; align-items: center; gap: 12px; }
.h b { margin-right: auto; font-size: 20px; font-weight: 900; letter-spacing: 0.12em; }
.h span { font-size: 12px; color: var(--color-muted); }
.x { width: 36px; height: 36px; border: 0; background: var(--color-panel2); color: var(--color-muted); }
.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 90px), 1fr)); grid-auto-rows: max-content; gap: 12px; min-height: 0; overflow: auto; overscroll-behavior: contain; padding: 4px; }
.it { position: relative; display: flex; flex-direction: column; align-items: center; gap: 4px; padding: 8px 6px 6px; background: var(--color-panel2); }
.it::after { content: ''; position: absolute; left: 0; right: 0; bottom: 0; height: 3px; background: var(--pc); }
.it :deep(.bagwrap) { width: 100%; }
.nm { font-size: 11px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%; }
.n { position: absolute; right: 4px; top: 2px; font-size: 13px; font-weight: 800; background: #e0483a; color: #fff; padding: 0 5px; }
.take { flex: none; align-self: center; padding: 12px min(8vw, 34px); font-size: 16px; }
</style>
