<script setup>
// 寻访页 / 公招页共用：一屏放下，不用上下滚。
// 中间是当前选中的大袋子（直接拉开），下面一行信息，最底下一列可横向滑动的袋子。
// mode='hunt' 寻访：只列你持有的包（开局赠送、升级奖励），开一个少一个；没包了就引到公招。
// mode='recruit' 公招：当前这批 3 格，免费、每格一次，在这里直接开。
// 拉之前检查（canBegin），真正拉开时才扣（onOpen），中途换袋子不损失。
import { ref, computed } from 'vue'
import { useGame } from '../stores/game.js'
import { OFFERS } from '../data/packs.js'
import { sfxClick, unlockAudio } from '../core/audio.js'
import PackOpener from '../components/PackOpener.vue'
import ZipBag from '../components/ZipBag.vue'
import { toast } from '../stores/ui.js'
import { shelfFor, shelfWindow, SHELF_MS } from '../data/shelf.js'
import { CLAUDE_OFFER } from '../data/claude-pack.js'

const props = defineProps({ mode: { type: String, default: 'hunt' } })
const recruit = props.mode === 'recruit'
const game = useGame()
const runId = ref(0)
const stage = ref('zip')
const openingOffer = ref(null)
const mmss = (ms) => { const t = Math.ceil(ms / 1000); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}` }

// —— 公招 ——
const win = computed(() => shelfWindow(game.now))
const shelf = computed(() => shelfFor(win.value, game.level))
const shelfLeft = computed(() => (win.value + 1) * SHELF_MS - game.now)
const claimed = (s) => game.shelfClaimed(win.value, s.slot)
const firstOpen = () => shelf.value.find((s) => !claimed(s))?.slot ?? 0
const slot = ref(recruit ? firstOpen() : 0)

// —— 寻访：持有的包 ——
const owned = computed(() => [CLAUDE_OFFER, ...OFFERS].filter((o) => game.packCount(o.id) > 0 || o.id === openingOffer.value?.id))
const sel = ref(game.selectedOffer)

const current = computed(() => {
  if (openingOffer.value) return openingOffer.value
  if (recruit) return shelf.value[slot.value]
  return owned.value.find((o) => o.id === sel.value) ?? owned.value[0] ?? null
})
const isOn = (o) => current.value && (o.free ? slot.value === o.slot : current.value.id === o.id)

function choose(o) {
  if (stage.value !== 'zip' || openingOffer.value) return
  sfxClick()
  if (o.free) slot.value = o.slot
  else { sel.value = o.id; game.selectedOffer = o.id }
  runId.value++
}

function canBegin() {
  unlockAudio()
  const o = current.value
  if (o.free) {
    if (claimed(o)) { toast(`这格公招领过了，${mmss(shelfLeft.value)} 后换一批`); return false }
    return true
  }
  return game.packCount(o.id) > 0
}
function onOpen(o) {
  if (openingOffer.value || o.id !== current.value?.id) return false
  const used = o.free ? game.claimShelf(win.value, o.slot) : game.usePack(o.id)
  // 扣完最后一袋或公招换批后，仍保留这次寻访的组件，直到玩家看完结果。
  if (used) openingOffer.value = o
  return used
}
function again() {
  openingOffer.value = null
  stage.value = 'zip'
  runId.value++
}
function back() {
  if (recruit) slot.value = firstOpen()
  again()
}

const sub = computed(() => {
  const o = current.value
  return `${o.size} 张${o.guarantee ? `，至少一张 ${o.guarantee}` : ''}`
})
const goRecruit = () => { sfxClick(); location.hash = '#gz' }
</script>

<template>
  <main class="home" :class="{ playing: stage !== 'zip', recruit }">
    <!-- 没有包了 -->
    <div v-if="!current" class="empty">
      <p class="e1">包都开完了</p>
      <p class="e2">升级会送包；公招 <b class="font-num">{{ mmss(shelfLeft) }}</b> 后刷新，现在也可能还有没领的。</p>
      <button class="btn pri cut" @click="goRecruit">去公招</button>
    </div>

    <template v-else>
      <div class="stagebox">
        <PackOpener
          :key="`${current.id}-${runId}`"
          :offer="current"
          :can-begin="canBegin"
          :on-open="onOpen"
          @stage="stage = $event"
          @again="again"
          @close="back"
        />
      </div>

      <template v-if="stage === 'zip'">
        <div class="info">
          <span class="i-name">{{ current.pack.name }}<b class="font-num"> ×{{ current.size }}</b></span>
          <span class="i-sub">{{ sub }}</span>
          <span v-if="current.free" class="i-free">
            <b>{{ claimed(current) ? '已领' : '公招 · 免费' }}</b>
            <span class="font-num">{{ mmss(shelfLeft) }} 后换一批</span>
          </span>
          <span v-else class="i-free"><b class="font-num">持有 {{ game.packCount(current.id) }}</b></span>
        </div>

        <nav class="strip" aria-label="选择袋子" :inert="!!openingOffer">
          <template v-if="recruit">
            <button
              v-for="s in shelf"
              :key="`s${s.slot}`"
              class="bag free"
              :class="{ on: isOn(s), done: claimed(s), fine: s.label !== '公招' }"
              :style="{ '--pc': s.pack.color }"
              :aria-label="`${s.label}：${s.pack.name} ×${s.size}`"
              @click="choose(s)"
            >
              <span class="b-art"><ZipBag :pack="s.pack" :size="s.size" mini /></span>
              <span class="b-name">{{ s.pack.name.replace(/包$/, '') }}</span>
              <span class="b-tag">{{ claimed(s) ? '已领' : s.label }}</span>
            </button>
          </template>
          <template v-else>
            <button
              v-for="o in owned"
              :key="o.id"
              class="bag"
              :class="{ on: isOn(o), fine: o.owned }"
              :style="{ '--pc': o.pack.color }"
              :aria-label="`${o.pack.name} ×${o.size}，持有 ${game.packCount(o.id)}`"
              @click="choose(o)"
            >
              <span class="b-art"><ZipBag :pack="o.pack" :size="o.size" mini /></span>
              <span class="b-name">{{ o.pack.name.replace(/包$/, '') }}<template v-if="o.size > 1"> ×{{ o.size }}</template></span>
              <span class="b-tag font-num">{{ game.packCount(o.id) }}</span>
            </button>
          </template>
        </nav>
      </template>
    </template>
  </main>
</template>

<style scoped>
/* 高度足够时铺满一屏，短窗口可以滚到袋子列。 */
.home { min-height: calc(100dvh - var(--top-h) - var(--bot-h)); display: flex; flex-direction: column; max-width: 1100px; margin: 0 auto; width: 100%; }
.stagebox { flex: 1; display: flex; flex-direction: column; }
.empty { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px; text-align: center; padding: 0 24px; }
.e1 { margin: 0; font-size: 22px; font-weight: 900; letter-spacing: 0.1em; }
.e2 { margin: 0 0 8px; font-size: 13px; color: var(--color-muted); }
.playing .stagebox { flex: none; }

.info { flex: none; display: flex; align-items: baseline; justify-content: center; gap: 14px; flex-wrap: wrap; padding: 6px 16px 10px; }
.i-name { font-size: 20px; font-weight: 900; letter-spacing: 0.06em; }
.i-name b { font-size: 15px; color: var(--color-muted); }
.i-sub { font-size: 13px; color: var(--color-muted); }
.i-free { display: inline-flex; gap: 8px; align-items: baseline; font-size: 12px; color: var(--color-muted); }
.i-free b { font-size: 13px; color: #18191c; background: var(--color-amber); padding: 1px 8px; }
.quota { display: inline-flex; align-items: center; gap: 8px; }
.q-bar { display: flex; gap: 3px; }
.q-bar i { width: 10px; height: 13px; background: #d6d6d1; transform: skewX(-18deg); }
.q-bar i.on { background: #18191c; }
.q-bar i.need { background: var(--color-amber); box-shadow: inset 0 0 0 1px #18191c; }
.q-n { font-weight: 800; font-size: 13px; }
.q-next { color: var(--color-dim); font-size: 11px; }

/* 底部袋子列：横向滑动 */
.strip {
  flex: none; display: flex; align-items: stretch; gap: 8px; overflow-x: auto; overscroll-behavior-x: contain;
  scroll-snap-type: x proximity; padding: 8px 16px 10px; scrollbar-width: thin;
  border-top: 1px solid var(--color-line); background: rgba(255,255,255,0.55); backdrop-filter: blur(6px);
}
.bag {
  position: relative; flex: 0 0 auto; width: 84px; padding: 8px 6px 6px; border: 0; background: #fff;
  box-shadow: inset 0 0 0 1px var(--color-line); scroll-snap-align: start; transition: transform 0.15s;
  clip-path: polygon(0 0, calc(100% - 10px) 0, 100% 10px, 100% 100%, 0 100%);
}
.bag::after { content: ''; position: absolute; left: 0; right: 0; bottom: 0; height: 3px; background: var(--pc); opacity: 0.75; }
.bag:hover:not(.locked) { transform: translateY(-2px); }
.bag.on { background: #fffbe3; box-shadow: inset 0 0 0 2px #18191c; }
.b-art { display: block; pointer-events: none; }
.b-name { display: block; margin-top: 3px; font-size: 11px; font-weight: 700; text-align: center; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.bag.locked .b-name { color: var(--color-dim); }
.b-tag { position: absolute; left: 0; top: 0; font-size: 11px; font-weight: 800; padding: 1px 7px 1px 5px; background: #18191c; color: #fff; clip-path: polygon(0 0, 100% 0, calc(100% - 5px) 100%, 0 100%); }
.bag.fine .b-tag { background: var(--color-amber); color: #18191c; }
.bag.done { opacity: 0.45; }
.bag.locked { background: var(--color-panel2); cursor: not-allowed; }
.bag.locked .b-art { filter: grayscale(1) opacity(0.35); }
.b-lock { position: absolute; right: 6px; top: 4px; font-size: 10px; font-weight: 700; color: var(--color-muted); }
/* 袋子少时居中 */
.strip { justify-content: safe center; }

@media (max-width: 640px) {
  .info { gap: 8px 12px; padding: 4px 12px 8px; }
  .i-name { font-size: 17px; }
  .bag { width: 72px; }
}
</style>
