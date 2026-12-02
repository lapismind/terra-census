<script setup>
// 卡牌详情弹窗：大图（可倾斜/陀螺仪）+ 雷达图 + 分享码 + 导出长图。
import { ref, computed, nextTick, onMounted, onBeforeUnmount } from 'vue'
import { ui, closeDetail, toast } from '../stores/ui.js'
import { codeOf } from '../stores/game.js'
import { dayToDate } from '../core/sharecode.js'
import { packOf } from '../core/packsByVer.js'
import { RARITY_COLOR } from '../render/particles.js'
import { renderToBlob, deliver } from '../core/exportImage.js'
import HoloCard from './HoloCard.vue'
import RadarChart from './RadarChart.vue'
import ExportSheet from './ExportSheet.vue'

const card = computed(() => ui.detail.card)
const code = computed(() => codeOf(ui.detail.ref))
const link = computed(() => `${location.origin}${location.pathname}#c=${code.value}`)
const color = computed(() => RARITY_COLOR[card.value.rarity])

async function copy(text, msg) {
  try {
    await navigator.clipboard.writeText(text)
    toast(msg)
  } catch {
    toast('复制失败，请手动复制')
  }
}

const exporting = ref(false)
const sheetEl = ref(null)
const preview = ref('')
async function doExport() {
  if (exporting.value) return
  exporting.value = true
  try {
    await nextTick()
    const blob = await renderToBlob(sheetEl.value.firstElementChild)
    const res = await deliver(blob, `小克的泰拉大陆调查-${card.value.name}-${code.value}.png`)
    if (res.mode === 'longpress') preview.value = res.url
    else if (res.mode === 'download') toast('图片已保存')
  } catch (e) {
    console.error(e)
    toast('导出失败：' + (e?.message ?? e))
  } finally {
    exporting.value = false
  }
}

const onKey = (e) => e.key === 'Escape' && (preview.value ? (preview.value = '') : closeDetail())
onMounted(() => addEventListener('keydown', onKey))
onBeforeUnmount(() => removeEventListener('keydown', onKey))
</script>

<template>
  <div class="mask" @click.self="closeDetail">
    <div class="box" role="dialog" aria-modal="true" :aria-label="`${card.name} 的档案`">
      <button class="x" aria-label="关闭" @click="closeDetail">✕</button>
      <div class="cardcol">
        <HoloCard :card="card" gyro />
      </div>
      <div class="info">
        <h3 :style="{ color }">{{ card.name }} <small>{{ card.rarity }}</small></h3>
        <p class="sub">
          <template v-if="card.kind === 'canon'">{{ card.race.name }} · {{ card.region.name }} · {{ card.faction }}</template>
          <template v-else>{{ card.race.name }} · {{ card.region.name }}{{ card.city }} · {{ card.year }} 年 · {{ card.age }} 岁 · {{ card.job.name }}</template>
        </p>
        <RadarChart :stats="card.stats" :color="color" light />
        <ul class="tal">
          <li v-for="t in card.talents" :key="t.name" :class="`tr-${t.tier}`">{{ t.name }}</li>
        </ul>
        <dl class="kv">
          <dt>调查日</dt><dd class="font-num">{{ dayToDate(card.day) }}</dd>
          <dt>来源</dt><dd>{{ packOf(card.ver, card.pack)?.name }}</dd>
        </dl>
        <div class="code">
          <span class="font-num">{{ code }}</span>
          <button @click="copy(code, '分享码已复制')">复制分享码</button>
          <button @click="copy(link, '链接已复制，对方打开就能看到这张卡')">复制链接</button>
        </div>
        <button class="export" :disabled="exporting" @click="doExport">{{ exporting ? '生成中…' : '导出长图' }}</button>
        <slot />
      </div>
    </div>

    <!-- 离屏导出版式 -->
    <div v-if="exporting" ref="sheetEl" class="offscreen"><ExportSheet :card="card" :code="code" /></div>

    <!-- 内置浏览器：长按保存 -->
    <div v-if="preview" class="pv" @click.self="preview = ''">
      <img :src="preview" alt="分享长图" />
      <p>长按图片保存</p>
      <button @click="preview = ''">关闭</button>
    </div>
  </div>
</template>

<style scoped>
.mask { position: fixed; inset: 0; z-index: 40; background: rgba(236,236,232,0.82); backdrop-filter: blur(8px); display: grid; grid-template-columns: minmax(0, 1fr); align-items: safe center; justify-items: center; overflow: auto; overscroll-behavior: contain; padding: clamp(12px, 4vw, 20px); }
.box { position: relative; display: grid; grid-template-columns: minmax(260px, 400px) minmax(260px, 360px); gap: 32px; align-items: start; background: var(--color-panel); border: 1px solid var(--color-line); border-top: 4px solid #18191c; padding: 28px; max-width: 860px; width: 100%; box-shadow: 0 24px 60px -20px rgba(0,0,0,0.25); clip-path: polygon(0 0, 100% 0, 100% calc(100% - 18px), calc(100% - 18px) 100%, 0 100%); }
@media (max-width: 760px) { .box { grid-template-columns: minmax(0, 1fr); padding: 18px; gap: 18px; } .cardcol { max-width: 340px; margin: 0 auto; width: 100%; } }
.x { position: absolute; top: 10px; right: 12px; background: none; border: 0; font-size: 18px; color: var(--color-muted); z-index: 2; }
.info { display: flex; flex-direction: column; gap: 10px; min-width: 0; }
h3 { margin: 0; font-family: var(--font-hand); font-size: 28px; }
h3 small { font-family: var(--font-mono); font-size: 14px; opacity: 0.8; }
.sub { margin: 0; font-size: 13px; color: var(--color-muted); }
.tal { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 6px; font-size: 14px; }
.tal li { display: flex; gap: 8px; align-items: baseline; flex-wrap: wrap; }
.tal li::before { content: ''; width: 8px; height: 8px; background: var(--tc, #888); flex: none; align-self: center; }
.tal span { color: var(--color-muted); font-size: 12px; }
.tr-N { --tc: #8a7a5a; } .tr-R { --tc: #3a7ad0; } .tr-SR { --tc: #9a5ae0; } .tr-SSR { --tc: #d09a20; } .tr-UR { --tc: linear-gradient(135deg, #ff5a5a, #ffb84a, #5ad0ff, #b05aff); }
.kv { display: grid; grid-template-columns: auto 1fr; gap: 4px 12px; margin: 4px 0; font-size: 13px; }
.kv dt { color: var(--color-dim); } .kv dd { margin: 0; }
.code { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; background: var(--color-panel2); border-radius: 8px; padding: 8px 10px; }
.code span { color: var(--color-ink); font-weight: 700; font-size: 14px; margin-right: auto; }
.code button { background: none; border: 1px solid var(--color-line); background: #fff; padding: 4px 10px; font-size: 12px; color: var(--color-muted); }
.code button:hover { color: var(--color-ink); }
.export { background: var(--color-amber); color: #18191c; border: 0; padding: 11px; font-weight: 800; font-size: 15px; letter-spacing: 0.1em; clip-path: polygon(8px 0, 100% 0, 100% calc(100% - 8px), calc(100% - 8px) 100%, 0 100%, 0 8px); }
.export:disabled { opacity: 0.6; }
.offscreen { position: fixed; left: -10000px; top: 0; pointer-events: none; }
.pv { position: fixed; inset: 0; z-index: 70; background: rgba(0,0,0,0.9); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 12px; padding: 16px; }
.pv img { max-width: min(92vw, 480px); max-height: 78vh; border-radius: 8px; }
.pv p { color: #ddd; margin: 0; }
.pv button { background: none; border: 1px solid #555; color: #ddd; border-radius: 6px; padding: 6px 18px; }
</style>
