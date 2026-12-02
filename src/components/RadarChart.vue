<script setup>
// 六维雷达图（SVG）。数值 0–100，旁注评级词。
import { computed } from 'vue'
import { STAT_KEYS, STAT_NAMES, ratingOf } from '../core/generate.js'

const props = defineProps({ stats: Object, color: { type: String, default: '#f2b84a' }, light: Boolean })
const R = 70
const C = 100
const pt = (i, v) => {
  const a = -Math.PI / 2 + (i * Math.PI * 2) / 6
  return [C + Math.cos(a) * R * v, C + Math.sin(a) * R * v]
}
const ring = (v) => STAT_KEYS.map((_, i) => pt(i, v).join(',')).join(' ')
const shape = computed(() => STAT_KEYS.map((k, i) => pt(i, Math.max(0.04, props.stats[k] / 100)).join(',')).join(' '))
const labels = computed(() => STAT_KEYS.map((k, i) => {
  const [x, y] = pt(i, 1.32)
  return { x, y, name: STAT_NAMES[k], rate: ratingOf(props.stats[k]) }
}))
</script>

<template>
  <svg viewBox="-20 0 240 200" class="radar" :class="{ light }">
    <polygon v-for="v in [1, 0.75, 0.5, 0.25]" :key="v" :points="ring(v)" class="grid" />
    <line v-for="(_, i) in 6" :key="i" :x1="C" :y1="C" :x2="pt(i, 1)[0]" :y2="pt(i, 1)[1]" class="grid" />
    <polygon :points="shape" :fill="color" fill-opacity="0.28" :stroke="color" stroke-width="2" stroke-linejoin="round" />
    <g v-for="l in labels" :key="l.name">
      <text :x="l.x" :y="l.y - 3" text-anchor="middle" class="nm">{{ l.name }}</text>
      <text :x="l.x" :y="l.y + 10" text-anchor="middle" class="rt" :fill="color">{{ l.rate }}</text>
    </g>
  </svg>
</template>

<style scoped>
.radar { width: 100%; height: auto; overflow: visible; }
.grid { fill: none; stroke: rgba(255,255,255,0.12); stroke-width: 1; }
.light .grid { stroke: rgba(0,0,0,0.15); }
.nm { font-size: 9.5px; fill: #a8aab2; }
.light .nm { fill: #5a5a62; }
.light .rt { fill: #18191c; }
.rt { font-size: 10.5px; font-weight: 700; }
</style>
