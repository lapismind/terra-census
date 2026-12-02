<script setup>
// 分享链接落地页：#c=分享码 → 还原卡面，可收入自己的图鉴。
import { computed, ref } from 'vue'
import { decodeCard } from '../core/sharecode.js'
import { useGame, cardOf } from '../stores/game.js'
import { openDetail, toast } from '../stores/ui.js'
import HoloCard from '../components/HoloCard.vue'
import { quoteOf } from '../core/cardText.js'

const props = defineProps({ code: String })
const game = useGame()
const ref_ = computed(() => decodeCard(props.code))
const card = computed(() => (ref_.value ? cardOf(ref_.value) : null))
const quote = computed(() => (card.value ? quoteOf(card.value) : null))
const added = ref(false)
function take() {
  if (game.importCard(ref_.value)) { added.value = true; toast('已收进图鉴的「好友分享」') }
  else toast('这张卡已经在你的图鉴里了')
}
</script>

<template>
  <main class="share">
    <template v-if="card">
      <p class="lead">有人分享了一张卡给你</p>
      <div class="cw" @click="openDetail(ref_, card)"><HoloCard :card="card" idle /></div>
      <blockquote v-if="quote">“{{ quote.text }}”<cite>—— {{ card.name }}</cite></blockquote>
      <div class="btns">
        <button class="ghost" :disabled="added || game.has(ref_)" @click="take">{{ added || game.has(ref_) ? '已收下' : '收进我的图鉴' }}</button>
        <a class="primary" href="#">我也去寻访</a>
      </div>
    </template>
    <template v-else>
      <p class="lead">分享码读不出来</p>
      <p class="muted">可能复制时漏了几位。完整的分享码长这样：TC-XXXX-XXXX-XXXX-XXXX。</p>
      <a class="primary" href="#">去寻访</a>
    </template>
  </main>
</template>

<style scoped>
.share { max-width: 560px; margin: 0 auto; padding: 32px 16px 48px; display: flex; flex-direction: column; align-items: center; gap: 18px; text-align: center; }
.lead { font-family: var(--font-hand); font-size: 22px; margin: 0; }
.muted { color: var(--color-muted); margin: 0; }
.cw { width: min(360px, 82vw); cursor: zoom-in; }
blockquote { margin: 0; font-family: var(--font-hand); font-size: 20px; line-height: 1.6; }
cite { display: block; font-style: normal; font-size: 13px; color: var(--color-muted); font-family: var(--font-ui); margin-top: 4px; }
.btns { display: flex; flex-wrap: wrap; justify-content: center; gap: 12px; }
.primary { background: var(--color-amber); color: #18191c; padding: 10px 24px; font-weight: 700; text-decoration: none; }
.ghost { background: #fff; border: 1px solid var(--color-line); padding: 9px 20px; color: var(--color-muted); }
</style>
