<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { useGame } from '../stores/game.js'
import { sfxClick } from '../core/audio.js'
import { oddsForLevel, RARITIES } from '../data/packs.js'
import { computed } from 'vue'
import { shelfWindow, SLOTS } from '../data/shelf.js'
import RewardModal from './RewardModal.vue'
import { toast } from '../stores/ui.js'
defineProps({ route: String })
const game = useGame()
const go = (h) => { sfxClick(); location.hash = h }
// 等级旁的小包：有待领取的升级奖励时亮红点，点开领取
const showReward = ref(false)
function openReward() {
  sfxClick()
  if (game.pendingTotal > 0) showReward.value = true
  else toast(`升到 Lv.${game.level + 1} 会送包`)
}
// 公招还剩几格没领
const recruitLeft = computed(() => SLOTS.map((_, i) => i).filter((i) => !game.shelfClaimed(shelfWindow(game.now), i)).length)

// 设置面板：点面板外关闭
const open = ref(false)
const root = ref(null)
const help = ref(false)
const helpRoot = ref(null)
const outside = (e) => {
  if (open.value && !root.value?.contains(e.target)) open.value = false
  if (help.value && !helpRoot.value?.contains(e.target)) help.value = false
}
onMounted(() => addEventListener('pointerdown', outside))
onBeforeUnmount(() => removeEventListener('pointerdown', outside))
</script>

<template>
  <header class="topbar">
    <div ref="root" class="set left">
      <button class="icon" aria-label="设置" :aria-expanded="open" @click="open = !open">⚙</button>
      <div v-if="open" class="panel" role="dialog" aria-label="设置">
        <div class="ph tag-en">SETTINGS // 设置</div>
        <label class="row">
          <span>
            <b>多张的包一次摊开</b>
            <small>默认关闭：叠成一摞，一张一张掀</small>
          </span>
          <input v-model="game.spreadAll" type="checkbox" class="sw" />
        </label>
        <label class="row">
          <span><b>音效</b></span>
          <input :checked="!game.muted" type="checkbox" class="sw" @change="game.muted = !$event.target.checked" />
        </label>
      </div>
    </div>

    <a class="brand" href="#" @click.prevent="go('')">
      <span class="t"><em>小克</em>的泰拉大陆调查</span>
      <span class="en font-num">CLAWD'S TERRA SURVEY</span>
    </a>

    <div class="lv" :title="game.nextLevelXp ? `再得 ${game.nextLevelXp} 经验升级` : '已满级'">
      <span class="lvn font-num">LV {{ game.level }}</span>
      <span class="seg"><i v-for="k in 10" :key="k" :class="{ on: k <= Math.floor(game.levelProgress * 10) }" /></span>
      <button class="gift" :class="{ has: game.pendingTotal > 0 }" :aria-label="game.pendingTotal ? `领取升级奖励（${game.pendingTotal} 个包）` : '升级奖励'" @click="openReward">
        <svg viewBox="0 0 16 14" aria-hidden="true"><rect x="5" y="0.5" width="6" height="2.5" rx="1" fill="none" stroke="currentColor" stroke-width="1.4" /><rect x="1" y="3" width="14" height="10.5" rx="1.6" fill="currentColor" /><rect x="2.5" y="5" width="11" height="1.3" fill="#ecece8" /></svg>
        <i v-if="game.pendingTotal" class="rdot font-num">{{ game.pendingTotal > 99 ? '99+' : game.pendingTotal }}</i>
      </button>
    </div>
    <Teleport to="body"><RewardModal v-if="showReward" @close="showReward = false" /></Teleport>

    <div ref="helpRoot" class="set right">
      <button class="icon q" aria-label="说明与概率" :aria-expanded="help" @click="help = !help">?</button>
      <div v-if="help" class="panel help" role="dialog" aria-label="说明与概率">
        <p class="intro">小克突然降临到了泰拉大陆，你可以带小克认识泰拉的居民吗？</p>
        <div class="ph tag-en">ODDS // Lv.{{ game.level }} 概率</div>
        <div class="odds">
          <span v-for="r in RARITIES" :key="r" class="od"><b :class="`rc-${r}`">{{ r }}</b><span class="font-num">{{ (oddsForLevel(game.level)[r] * 100).toFixed(2) }}%</span></span>
        </div>
        <ul class="rules">
          <li>等级越高，高稀有度越容易出。×3、×5 包至少一张 R，×10 包至少一张 SR。</li>
          <li>N 卡有 25%、R 卡有 35% 是干员或剧情人物，其余是随机生成的普通居民；SR 及以上都是干员或剧情人物。</li>
          <li>寻访开的是你持有的包。开局送 34 个；每升一级送 2 个泰拉包，每 5 级、10 级再送多张的包，解锁新势力时送 1 个该势力的包，每 100 级送 1 个 Claude 包。</li>
          <li>公招每 5 分钟换一批，5 格免费，每格开一次；有 1% 的概率出 Claude 包。</li>
        </ul>
        <p class="legal">明日方舟非官方同人作品，与鹰角网络无关。免费，没有内购和广告。小克是 Claude 的吉祥物 Clawd。</p>
      </div>
    </div>
  </header>

  <!-- 底部导航（参考移动端游戏的底栏；方角黑条 + 黄色选中块） -->
  <nav class="bottom" aria-label="主导航">
    <div class="tabs">
      <button :class="{ on: route === '' }" @click="go('')"><i class="font-num">01</i>寻访</button>
      <button :class="{ on: route === '#gz' }" @click="go('#gz')"><i class="font-num">02</i>公招<em v-if="recruitLeft" class="dot font-num">{{ recruitLeft }}</em></button>
      <button :class="{ on: route === '#col' }" @click="go('#col')"><i class="font-num">03</i>图鉴</button>
    </div>
    <div class="meta">
      <span>明日方舟非官方同人作品 · 与鹰角网络无关</span>
      <span class="font-num">已调查 <b>{{ game.total }}</b> 人</span>
    </div>
  </nav>
</template>

<style scoped>
/* 顶部：居中标题 + 等级条；左设置、右问号 */
.topbar {
  position: sticky; top: 0; z-index: 30; height: var(--top-h); display: grid;
  grid-template-columns: 36px minmax(0, 1fr) 36px; grid-template-rows: auto auto; align-items: center; justify-items: center;
  padding: calc(6px + env(safe-area-inset-top)) 10px 4px; background: rgba(236,236,232,0.9); backdrop-filter: blur(10px);
}
.set { grid-row: 1 / span 2; }
.set.left { grid-column: 1; justify-self: start; }
.set.right { grid-column: 3; justify-self: end; }
.brand { grid-column: 2; grid-row: 1; display: flex; flex-direction: column; align-items: center; text-decoration: none; color: var(--color-ink); line-height: 1.1; }
.t { font-size: 22px; font-weight: 900; letter-spacing: 0.1em; }
.t em { font-style: normal; background: var(--color-amber); padding: 0 4px; margin-right: 2px; }
.en { font-size: 9px; letter-spacing: 0.32em; color: var(--color-muted); margin-top: 2px; }
.lv { grid-column: 2; grid-row: 2; display: flex; align-items: center; gap: 10px; margin-top: 4px; }
.gift { position: relative; width: 24px; height: 22px; padding: 0; border: 0; background: none; color: #9a9ca3; display: grid; place-items: center; }
.gift svg { width: 18px; height: 16px; }
.gift.has { color: #18191c; animation: nudge 1.6s ease-in-out infinite; }
.rdot { position: absolute; right: -8px; top: -6px; min-width: 15px; height: 15px; padding: 0 3px; font-size: 9px; font-style: normal; line-height: 15px; text-align: center; background: #e0483a; color: #fff; border-radius: 8px; }
@keyframes nudge { 0%, 70%, 100% { transform: none; } 76% { transform: rotate(-10deg); } 84% { transform: rotate(8deg); } 92% { transform: rotate(-4deg); } }
.lvn { font-size: 13px; font-weight: 800; letter-spacing: 0.08em; }
.seg { display: flex; gap: 3px; }
.seg i { width: 14px; height: 8px; background: #d6d6d1; transform: skewX(-18deg); }
.seg i.on { background: var(--color-amber); box-shadow: inset 0 0 0 1px #18191c; }
.icon { width: 30px; height: 30px; display: grid; place-items: center; background: none; border: 0; font-size: 18px; color: var(--color-muted); padding: 0; }
.icon:hover { color: var(--color-ink); }
.q { font-family: var(--font-mono); font-weight: 800; font-size: 15px; border: 1.5px solid currentColor; width: 26px; height: 26px; }
.panel {
  position: absolute; top: calc(100% + 4px); width: min(290px, calc(100% - 20px)); z-index: 40;
  max-height: calc(100dvh - var(--top-h) - var(--bot-h) - 8px); overflow: auto; overscroll-behavior: contain;
  background: var(--color-panel); border: 1px solid var(--color-line); border-top: 3px solid #18191c; padding: 6px;
  box-shadow: 0 16px 40px rgba(0,0,0,0.12); text-align: left;
}
.left .panel { left: 10px; }
.right .panel { right: 10px; }
.ph { padding: 6px 10px 4px; }
.row { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 10px; cursor: pointer; }
.row:hover { background: var(--color-panel2); }
.row span { display: flex; flex-direction: column; gap: 3px; }
.row b { font-weight: 700; font-size: 14px; }
.row small { font-size: 12px; color: var(--color-muted); line-height: 1.5; }
.sw { appearance: none; flex-shrink: 0; width: 40px; height: 20px; background: var(--color-line); position: relative; cursor: pointer; transition: background 0.2s; }
.sw::after { content: ''; position: absolute; top: 3px; left: 3px; width: 14px; height: 14px; background: #fff; transition: transform 0.2s; }
.sw:checked { background: var(--color-amber); }
.sw:checked::after { transform: translateX(20px); background: #18191c; }
.help { width: min(330px, calc(100% - 20px)); padding: 12px 10px; }
.intro { margin: 0 10px 10px; font-size: 14px; font-weight: 700; line-height: 1.6; }
.odds { display: flex; flex-wrap: wrap; gap: 6px 14px; padding: 4px 10px 8px; }
.od { display: inline-flex; gap: 6px; font-size: 13px; }
.rules { margin: 0; padding: 4px 10px 0 26px; font-size: 12px; color: var(--color-muted); line-height: 1.6; display: flex; flex-direction: column; gap: 4px; }
.legal { margin: 10px 10px 0; padding-top: 8px; border-top: 1px solid var(--color-line); font-size: 11px; color: var(--color-dim); line-height: 1.6; }
.rc-N { color: var(--color-r-n); } .rc-R { color: var(--color-r-r); } .rc-SR { color: var(--color-r-sr); } .rc-SSR { color: var(--color-r-ssr); } .rc-UR { color: var(--color-r-ur); }

/* 底部导航 */
.bottom { position: fixed; left: 0; right: 0; bottom: 0; z-index: 30; height: var(--bot-h); display: flex; flex-direction: column; align-items: center; gap: 4px; padding: 6px max(12px, env(safe-area-inset-right)) calc(4px + env(safe-area-inset-bottom)) max(12px, env(safe-area-inset-left)); background: rgba(236,236,232,0.92); backdrop-filter: blur(10px); }
.tabs { display: flex; flex: none; width: min(480px, 100%); height: 44px; background: #18191c; clip-path: polygon(10px 0, 100% 0, 100% calc(100% - 10px), calc(100% - 10px) 100%, 0 100%, 0 10px); padding: 4px; gap: 4px; }
.tabs button { flex: 1; min-width: 0; border: 0; background: none; color: #bdbdb8; font-size: 15px; font-weight: 800; letter-spacing: 0.16em; display: flex; align-items: center; justify-content: center; gap: 8px; white-space: nowrap; }
.tabs button i { font-style: normal; font-size: 10px; letter-spacing: 0; color: #6f7076; }
.tabs button.on { background: var(--color-amber); color: #18191c; }
.tabs button.on i { color: #18191c; }
.dot { font-style: normal; font-size: 10px; min-width: 16px; height: 16px; line-height: 16px; padding: 0 4px; background: #e0483a; color: #fff; letter-spacing: 0; }
.meta { width: min(480px, 100%); display: flex; justify-content: space-between; gap: 6px; font-size: 10px; line-height: 1.2; color: var(--color-dim); }
.meta .font-num { white-space: nowrap; }
.meta b { color: var(--color-ink); }
@media (max-width: 640px) {
  .t { font-size: clamp(14px, 5vw, 18px); letter-spacing: 0.04em; }
  .lv { gap: 6px; }
  .seg { gap: 2px; }
  .seg i { width: clamp(5px, 2.5vw, 11px); }
  .tabs button { gap: 4px; letter-spacing: 0.06em; }
}
</style>
