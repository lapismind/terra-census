<script setup>
// 图鉴：我普查过的所有人（按稀有度筛选、分页）+ 精选档案收集进度。
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import { useGame, cardOf } from '../stores/game.js'
import { openDetail, toast } from '../stores/ui.js'
import { decodeCard } from '../core/sharecode.js'
import { CANON_V2, canonCard, CLAWDS, clawdCard } from '../core/generate.js'
const PEOPLE = [...CANON_V2, ...CLAWDS]
import { renderPortrait, hasBust } from '../render/doll.js'
import BustArt from '../components/BustArt.vue'
const TONE = { N: '#a8936a', R: '#5a8ac0', SR: '#a070e0', SSR: '#e0b040', UR: '#ff6a5a' }
import CardFace from '../components/CardFace.vue'
import { PACKS_V2 } from '../data/packs-v2.js'
import { CLAUDE_PACK } from '../data/claude-pack.js'

// —— 势力：卡属于哪些势力 ——
// 小克卡 → Claude；精选卡 → 条目的势力包；普通居民 → 所在地区（按名字对上势力包，如「龙门」↔「龙门包」）
const FACTIONS = [...PACKS_V2.filter((p) => p.id !== 'all'), CLAUDE_PACK]
const packsOfPerson = Object.fromEntries(PEOPLE.map((c) => [c.id, c.packs ?? []]))
const packByPlace = Object.fromEntries(FACTIONS.map((p) => [p.name.replace(/包$/, ''), p.id]))
function factionsOf(card) {
  if (card.canonId) return packsOfPerson[card.canonId] ?? []
  const id = packByPlace[card.region?.name]
  return id ? [id] : []
}

const game = useGame()
const base = import.meta.env.BASE_URL
const tab = ref('all')
const faction = ref('all')
const page = ref(1)
const PER = 48
const TABS = [
  { id: 'all', name: '全部' }, { id: 'UR', name: 'UR' }, { id: 'SSR', name: 'SSR' }, { id: 'SR', name: 'SR' },
  { id: 'R', name: 'R' }, { id: 'N', name: 'N' }, { id: 'infected', name: '感染者' }, { id: 'imported', name: '好友分享' }, { id: 'canon', name: '人物图鉴' },
]
watch([tab, faction], () => (page.value = 1))

const byTab = computed(() => {
  const rs = game.refs
  if (tab.value === 'all') return rs.filter((r) => !r.imported)
  if (tab.value === 'imported') return rs.filter((r) => r.imported)
  if (tab.value === 'infected') return rs.filter((r) => !r.imported && !['none', 'classified'].includes(cardOf(r).infection))
  return rs.filter((r) => !r.imported && r.rarity === tab.value)
})
// 势力筛选：只列出当前稀有度下有卡的势力，带张数
const factionCounts = computed(() => {
  const m = {}
  for (const r of byTab.value) for (const f of factionsOf(cardOf(r))) m[f] = (m[f] ?? 0) + 1
  return FACTIONS.filter((f) => m[f.id]).map((f) => ({ ...f, n: m[f.id] }))
})
const facOpen = ref(false)
const facRoot = ref(null)
const curFac = computed(() => FACTIONS.find((f) => f.id === faction.value))
function setFaction(id) { faction.value = id; facOpen.value = false }
const closeFac = (e) => { if (facOpen.value && !facRoot.value?.contains(e.target)) facOpen.value = false }
onMounted(() => addEventListener('pointerdown', closeFac))
onBeforeUnmount(() => removeEventListener('pointerdown', closeFac))
const list = computed(() => (faction.value === 'all' ? byTab.value : byTab.value.filter((r) => factionsOf(cardOf(r)).includes(faction.value))))
const shown = computed(() => list.value.slice(0, page.value * PER))

// 精选档案：v2 全池（旧 37 + 干员与剧情人物），按稀有度分组折叠，组内分页。
// v1 独有的精选卡也都在 v2 池里（同 id），seenCanon 以 canonId 计。
const CANON_PER = 60
const canonGroups = computed(() => ['UR', 'SSR', 'SR', 'R', 'N'].map((r) => {
  const items = PEOPLE.filter((c) => c.rarity === r).map((c) => ({ c, owned: game.seenCanon.has(c.id) }))
  // 已收集的排前面，其余保持池内顺序
  items.sort((a, b) => b.owned - a.owned)
  return { r, items, owned: items.filter((i) => i.owned).length }
}))
const openGroups = ref(new Set(['UR']))
const groupPage = ref({})
function toggleGroup(r) {
  const s = new Set(openGroups.value)
  s.has(r) ? s.delete(r) : s.add(r)
  openGroups.value = s
}
const groupShown = (g) => g.items.slice(0, (groupPage.value[g.r] ?? 1) * CANON_PER)
const moreGroup = (r) => { groupPage.value = { ...groupPage.value, [r]: (groupPage.value[r] ?? 1) + 1 } }
// 示意卡：直接由条目构造（固定种子），只用来画剪影/头像
const samples = new Map()
function sampleFor(c) {
  if (!samples.has(c.id)) samples.set(c.id, { ...(c.kind === 'clawd' ? clawdCard(c, '1') : canonCard(c, '1')), seed: '1', rarity: c.rarity, pack: 'all', ver: 2 })
  return samples.get(c.id)
}
const ownedRef = (id) => game.refs.find((r) => !r.imported && cardOf(r).canonId === id)
function openCanon(item) {
  if (!item.owned) return
  const r = ownedRef(item.c.id)
  if (r) openDetail(r, cardOf(r))
}

// 导入分享码
const codeInput = ref('')
function importCode() {
  const ref = decodeCard(codeInput.value)
  if (!ref) return toast('分享码不对，检查一下有没有抄错')
  if (game.has(ref)) return toast('这张卡已经在图鉴里了')
  game.importCard(ref)
  codeInput.value = ''
  tab.value = 'imported'
  toast(`已收下：${cardOf(ref).name}`)
}
</script>

<template>
  <main class="col">
    <section class="stats">
      <div class="big"><span class="font-num">{{ game.total }}</span><small>已调查</small></div>
      <div v-for="r in ['UR', 'SSR', 'SR', 'R', 'N']" :key="r" class="st">
        <span :class="`rc-${r}`">{{ r }}</span><b class="font-num">{{ game.countBy[r] }}</b>
      </div>
      <div class="st"><span>人物</span><b class="font-num">{{ game.seenCanon.size }}/{{ PEOPLE.length }}</b></div>
    </section>

    <nav class="tabs">
      <button v-for="t in TABS" :key="t.id" :class="{ on: tab === t.id }" @click="tab = t.id">{{ t.name }}</button>
    </nav>
    <div v-if="tab !== 'canon' && factionCounts.length" ref="facRoot" class="facbox">
      <button class="facbtn" :aria-expanded="facOpen" @click="facOpen = !facOpen">
        <i v-if="curFac?.logo" class="flogo" :style="{ '--pc': curFac.color, '--logo': `url(${base}${curFac.logo})` }" />
        势力：{{ curFac ? curFac.name.replace(/包$/, '') : '全部' }}<span class="caret">{{ facOpen ? '▲' : '▼' }}</span>
      </button>
      <div v-if="facOpen" class="facpanel" role="dialog" aria-label="选择势力">
        <button :class="{ on: faction === 'all' }" @click="setFaction('all')">全部势力</button>
        <button v-for="f in factionCounts" :key="f.id" :class="{ on: faction === f.id }" :style="{ '--pc': f.color }" @click="setFaction(f.id)">
          <i v-if="f.logo" class="flogo" :style="{ '--logo': `url(${base}${f.logo})` }" />
          <span class="fn">{{ f.name.replace(/包$/, '') }}</span><b class="font-num">{{ f.n }}</b>
        </button>
      </div>
    </div>

    <!-- 精选档案 -->
    <section v-if="tab === 'canon'" class="canon-groups">
      <div v-for="g in canonGroups" :key="g.r" class="cg">
        <button class="cg-h" :class="`rc-${g.r}`" :aria-expanded="openGroups.has(g.r)" @click="toggleGroup(g.r)">
          <span class="font-num">{{ g.r }}</span>
          <b class="font-num">{{ g.owned }}/{{ g.items.length }}</b>
          <i>{{ openGroups.has(g.r) ? '收起 ▲' : '展开 ▼' }}</i>
        </button>
        <template v-if="openGroups.has(g.r)">
          <div class="canon">
            <button v-for="item in groupShown(g)" :key="item.c.id" class="cn" :class="[{ owned: item.owned }, `rc-${item.c.rarity}`]" @click="openCanon(item)">
              <span v-if="hasBust(sampleFor(item.c))" class="cn-art"><BustArt :card="sampleFor(item.c)" :tone="TONE[item.c.rarity]" :silhouette="!item.owned" full /></span>
              <img v-else :src="renderPortrait(sampleFor(item.c), { scale: 2, silhouette: !item.owned })" class="pixel" alt="" loading="lazy" />
              <span class="cn-r font-num">{{ item.c.rarity }}</span>
              <span class="cn-n">{{ item.owned ? item.c.name : '？？？' }}</span>
            </button>
          </div>
          <button v-if="groupShown(g).length < g.items.length" class="more" @click="moreGroup(g.r)">再显示 {{ Math.min(CANON_PER, g.items.length - groupShown(g).length) }} 位（共 {{ g.items.length }}）</button>
        </template>
      </div>
    </section>

    <!-- 卡片网格 -->
    <template v-else>
      <section v-if="tab === 'imported'" class="imp">
        <input v-model="codeInput" placeholder="粘贴分享码，形如 TC-XXXX-XXXX-XXXX-XXXX" @keydown.enter="importCode" />
        <button @click="importCode">收下</button>
      </section>
      <p v-if="!list.length" class="empty">{{ tab === 'imported' ? '还没有别人分享的卡。' : '还没有卡，先去寻访一次。' }}</p>
      <section class="grid">
        <button v-for="r in shown" :key="r.seed + r.rarity" class="mini" @click="openDetail(r, cardOf(r))">
          <CardFace :card="cardOf(r)" />
        </button>
      </section>
      <button v-if="shown.length < list.length" class="more" @click="page++">再显示 {{ Math.min(PER, list.length - shown.length) }} 张（共 {{ list.length }}）</button>
    </template>
  </main>
</template>

<style scoped>
.col { max-width: 1180px; margin: 0 auto; padding: 24px 16px 48px; display: flex; flex-direction: column; gap: 18px; }
.stats { display: flex; flex-wrap: wrap; gap: 10px 22px; align-items: flex-end; }
.big { display: flex; align-items: baseline; gap: 6px; margin-right: 10px; }
.big span { font-size: 34px; font-weight: 800; color: var(--color-ink); box-shadow: inset 0 -10px 0 var(--color-amber); }
.big small { color: var(--color-muted); }
.st { display: flex; gap: 6px; font-size: 14px; align-items: baseline; }
.st span { color: var(--color-muted); }
.rc-N { color: var(--color-r-n) !important; } .rc-R { color: var(--color-r-r) !important; } .rc-SR { color: var(--color-r-sr) !important; } .rc-SSR { color: var(--color-r-ssr) !important; } .rc-UR { color: var(--color-r-ur) !important; }
.tabs { display: flex; gap: 6px; flex-wrap: wrap; border-bottom: 1px solid var(--color-line); padding-bottom: 10px; }
.tabs button { position: relative; background: none; border: 0; padding: 6px 12px; color: var(--color-muted); font-size: 14px; font-weight: 700; letter-spacing: 0.06em; }
/* 势力：点开的选择面板 */
.facbox { position: relative; align-self: flex-start; }
.facbtn { display: inline-flex; align-items: center; gap: 6px; padding: 6px 12px; background: #fff; border: 1px solid var(--color-line); font-size: 13px; font-weight: 700; color: var(--color-ink); }
.caret { font-size: 10px; color: var(--color-dim); margin-left: 2px; }
.facpanel {
  position: absolute; left: 0; top: calc(100% + 6px); z-index: 20; width: min(560px, calc(100vw - 32px));
  display: grid; grid-template-columns: repeat(auto-fill, minmax(120px, 1fr)); gap: 6px; padding: 10px;
  background: #fff; border: 1px solid var(--color-line); border-top: 3px solid #18191c; box-shadow: 0 16px 40px rgba(0,0,0,0.12);
  max-height: 50dvh; overflow-y: auto;
}
.facpanel button { display: flex; align-items: center; gap: 6px; padding: 6px 8px; background: none; border: 1px solid transparent; font-size: 12px; font-weight: 700; color: var(--color-muted); text-align: left; min-width: 0; }
.facpanel button:hover { background: var(--color-panel2); color: var(--color-ink); }
.facpanel button.on { border-color: #18191c; color: #18191c; box-shadow: inset 0 -3px 0 var(--pc, var(--color-amber)); }
.facpanel .fn { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.facpanel b { font-size: 11px; color: var(--color-dim); }
.flogo { flex: none;  width: 14px; height: 14px; background: var(--pc, #18191c); -webkit-mask: var(--logo) center / contain no-repeat; mask: var(--logo) center / contain no-repeat; }
.tabs button.on { color: #fff; background: #18191c; clip-path: polygon(0 0, calc(100% - 8px) 0, 100% 8px, 100% 100%, 0 100%); }
.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 14px; }
@media (max-width: 520px) { .grid { grid-template-columns: repeat(2, 1fr); gap: 10px; } }
.mini { position: relative; aspect-ratio: 5 / 7; border: 0; padding: 0; background: none; border-radius: 4.5%/3.2%; transition: transform 0.15s; box-shadow: 0 8px 20px -10px rgba(0,0,0,0.8); }
.mini:hover { transform: translateY(-4px) scale(1.02); }
.more { align-self: center; background: #fff; border: 1px solid var(--color-line); padding: 8px 22px; color: var(--color-muted); }
.empty { color: var(--color-muted); text-align: center; padding: 40px 0; }
.imp { display: flex; gap: 8px; }
.imp input { flex: 1; min-width: 0; background: var(--color-panel); border: 1px solid var(--color-line); padding: 9px 12px; color: var(--color-ink); font-family: var(--font-mono); font-size: 14px; }
.imp button { background: var(--color-amber); color: #18191c; border: 0; padding: 0 18px; font-weight: 800; }
.canon-groups { display: flex; flex-direction: column; gap: 14px; }
.cg { display: flex; flex-direction: column; gap: 12px; }
.cg-h { display: flex; align-items: baseline; gap: 12px; padding: 10px 14px; background: var(--color-panel); border: 1px solid var(--color-line); border-left: 4px solid currentColor; text-align: left; }
.cg-h span { font-size: 18px; font-weight: 800; }
.cg-h b { color: var(--color-ink); font-size: 14px; }
.cg-h i { margin-left: auto; font-style: normal; font-size: 12px; color: var(--color-dim); }
.canon { display: grid; grid-template-columns: repeat(auto-fill, minmax(130px, 1fr)); gap: 12px; }
.cn { position: relative; display: flex; flex-direction: column; gap: 6px; padding: 8px; background: var(--color-panel); border: 1px solid var(--color-line); cursor: default; }
.cn.owned { cursor: pointer; border-color: currentColor; }
.cn img { width: 100%; display: block; aspect-ratio: 2 / 3; object-fit: cover; }
.cn-art { position: relative; display: block; width: 100%; aspect-ratio: 2 / 3; overflow: hidden; }
.cn:not(.owned) img { filter: saturate(0.3) brightness(0.6); }
.cn-r { position: absolute; top: 12px; left: 12px; font-size: 11px; background: rgba(0,0,0,0.7); padding: 1px 6px; border-radius: 4px; }
.cn-n { font-size: 14px; color: var(--color-ink); text-align: center; }
</style>
