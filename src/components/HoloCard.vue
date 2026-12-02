<script setup>
// 3D 倾斜 + 全息反光外壳。指针位置写进 CSS 变量，弹簧插值，松手回正。
// 思路参考 simeydotme/pokemon-cards-css（GPL-3.0），代码为本项目自写。
// 分级：N/R 只有倾斜与淡高光；SR 卡图区镭射；SSR 全卡金箔；UR 全卡彩虹 + 流动边框。
import { ref, onMounted, onBeforeUnmount, watch } from 'vue'
import CardFace from './CardFace.vue'

const props = defineProps({
  card: { type: Object, required: true },
  interactive: { type: Boolean, default: true },
  gyro: Boolean, // 大图模式：允许陀螺仪
  idle: Boolean, // 无交互时缓慢自动摆动（展示用）
})

const el = ref(null)
let raf = 0
const target = { x: 0.5, y: 0.5, o: 0 }
const cur = { x: 0.5, y: 0.5, o: 0 }
let lastFrame = 0
let idleT = 0

function apply() {
  const e = el.value
  if (!e) return
  const rx = (cur.y - 0.5) * -22
  const ry = (cur.x - 0.5) * 26
  const hyp = Math.min(1, Math.hypot(cur.x - 0.5, cur.y - 0.5) * 2)
  e.style.setProperty('--px', `${cur.x * 100}%`)
  e.style.setProperty('--py', `${cur.y * 100}%`)
  e.style.setProperty('--rx', `${rx}deg`)
  e.style.setProperty('--ry', `${ry}deg`)
  e.style.setProperty('--hyp', hyp.toFixed(3))
  e.style.setProperty('--o', cur.o.toFixed(3))
  e.style.setProperty('--bgx', `${40 + cur.x * 20}%`)
  e.style.setProperty('--bgy', `${40 + cur.y * 20}%`)
}

function tick(t) {
  const dt = Math.min(0.05, (t - lastFrame) / 1000 || 0.016)
  lastFrame = t
  if (props.idle && target.o === 0) {
    idleT += dt
    target.x = 0.5 + Math.sin(idleT * 0.9) * 0.28
    target.y = 0.5 + Math.cos(idleT * 0.7) * 0.2
    target.o = 0
    cur.o += (0.55 - cur.o) * dt * 3
  }
  const k = 1 - Math.exp(-dt * 10)
  cur.x += (target.x - cur.x) * k
  cur.y += (target.y - cur.y) * k
  if (!props.idle || target.o > 0) cur.o += (target.o - cur.o) * k
  apply()
  const settled = Math.abs(target.x - cur.x) < 0.001 && Math.abs(target.y - cur.y) < 0.001 && Math.abs(target.o - cur.o) < 0.002
  raf = settled && !props.idle ? 0 : requestAnimationFrame(tick)
}
function kick() {
  if (!raf) { lastFrame = performance.now(); raf = requestAnimationFrame(tick) }
}

function onMove(e) {
  if (!props.interactive) return
  const r = el.value.getBoundingClientRect()
  target.x = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width))
  target.y = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height))
  target.o = 1
  kick()
}
function onLeave() {
  target.x = 0.5
  target.y = 0.5
  target.o = 0
  kick()
}

// 陀螺仪（手机大图）
let gyroOn = false
function onOrient(e) {
  if (e.gamma == null) return
  target.x = Math.min(1, Math.max(0, 0.5 + e.gamma / 50))
  target.y = Math.min(1, Math.max(0, 0.5 + (e.beta - 40) / 60))
  target.o = 1
  kick()
}
async function enableGyro() {
  if (gyroOn || !props.gyro || typeof DeviceOrientationEvent === 'undefined') return
  try {
    if (typeof DeviceOrientationEvent.requestPermission === 'function') {
      const res = await DeviceOrientationEvent.requestPermission()
      if (res !== 'granted') return
    }
    addEventListener('deviceorientation', onOrient)
    gyroOn = true
  } catch { /* 用户拒绝：退回触摸拖动 */ }
}

onMounted(() => { apply(); if (props.idle) kick() })
watch(() => props.idle, (v) => v && kick())
onBeforeUnmount(() => { cancelAnimationFrame(raf); if (gyroOn) removeEventListener('deviceorientation', onOrient) })
defineExpose({ enableGyro })
</script>

<template>
  <div
    ref="el"
    class="holo"
    :class="`h-${card.rarity}`"
    @pointermove="onMove"
    @pointerdown="onMove($event); enableGyro()"
    @pointerleave="onLeave"
    @pointercancel="onLeave"
  >
    <div class="rot">
      <CardFace :card="card" />
      <div class="shine" />
      <div class="glare" />
    </div>
  </div>
</template>

<style scoped>
.holo {
  --px: 50%; --py: 50%; --rx: 0deg; --ry: 0deg; --hyp: 0; --o: 0; --bgx: 50%; --bgy: 50%;
  aspect-ratio: 5 / 7;
  perspective: 900px;
  position: relative;
  touch-action: pan-y;
}
.rot {
  position: absolute; inset: 0;
  transform: rotateX(var(--rx)) rotateY(var(--ry));
  transform-style: preserve-3d;
  border-radius: 4.5%/3.2%;
  box-shadow: 0 10px 30px -8px rgba(0,0,0,0.6), 0 2px 6px rgba(0,0,0,0.4);
  will-change: transform;
}
.shine, .glare { position: absolute; inset: 0; border-radius: inherit; pointer-events: none; }

/* 高光：所有稀有度都有，随指针移动 */
.glare {
  background: radial-gradient(farthest-corner circle at var(--px) var(--py), rgba(255,255,255,0.55) 0%, rgba(255,255,255,0.12) 25%, transparent 60%);
  mix-blend-mode: overlay;
  opacity: calc(var(--o) * 0.9);
}

/* SR：只在卡图区（CardFace 里预留的 .art-holo 层） */
.h-SR :deep(.art-holo), .h-SSR :deep(.art-holo) {
  background:
    repeating-linear-gradient(115deg, #ff7ac8 0%, #7ad0ff 6%, #b07aff 12%, #7affc8 18%, #ff7ac8 24%) var(--bgx) var(--bgy) / 300% 300%,
    var(--tex-noise);
  mix-blend-mode: color-dodge;
  opacity: calc(0.12 + var(--o) * 0.45);
  filter: brightness(0.7) contrast(1.4) saturate(1.2);
}
.h-SSR :deep(.art-holo) { opacity: calc(0.08 + var(--o) * 0.3); }

/* SSR：全卡金箔 + 星屑 */
.h-SSR .shine {
  background:
    radial-gradient(circle at 20% 30%, #fff 0 0.6px, transparent 1.4px) 0 0 / 18px 18px,
    radial-gradient(circle at 70% 60%, #fff 0 0.5px, transparent 1.2px) 0 0 / 23px 23px,
    repeating-linear-gradient(105deg, #7a5a10 0%, #ffe08a 4%, #fff6d0 6%, #c8901a 10%, #7a5a10 14%) var(--bgx) var(--bgy) / 400% 400%;
  mix-blend-mode: color-dodge;
  opacity: calc(0.12 + var(--o) * 0.5);
  filter: brightness(0.75) contrast(1.3);
}

/* UR：全卡彩虹，跟随角度变色 */
.h-UR .shine {
  background:
    var(--tex-noise),
    repeating-linear-gradient(120deg,
      hsl(0 90% 65%) 0%, hsl(45 95% 65%) 4%, hsl(120 80% 60%) 8%, hsl(190 90% 65%) 12%, hsl(260 85% 70%) 16%, hsl(330 90% 65%) 20%, hsl(360 90% 65%) 24%)
      var(--bgx) var(--bgy) / 280% 280%,
    radial-gradient(farthest-corner circle at var(--px) var(--py), rgba(255,255,255,0.6), transparent 55%);
  mix-blend-mode: color-dodge;
  opacity: calc(0.22 + var(--o) * 0.5);
  filter: brightness(0.72) contrast(1.5) saturate(1.4);
}
.h-UR .rot::after {
  /* 流动彩色描边 */
  content: ''; position: absolute; inset: -2px; border-radius: inherit; padding: 2px; pointer-events: none;
  background: conic-gradient(from var(--ang, 0deg), #ff5a5a, #ffd34a, #5affb0, #5ac8ff, #b05aff, #ff5a5a);
  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  -webkit-mask-composite: xor; mask-composite: exclude;
  animation: spin 4s linear infinite;
  filter: blur(0.5px);
}
.h-SSR .rot { box-shadow: 0 10px 30px -8px rgba(0,0,0,0.6), 0 0 18px -4px rgba(255,200,74,0.55); }
.h-UR .rot { box-shadow: 0 10px 30px -8px rgba(0,0,0,0.6), 0 0 26px -4px rgba(255,106,90,0.6); }

@property --ang { syntax: '<angle>'; inherits: false; initial-value: 0deg; }
@keyframes spin { to { --ang: 360deg; } }
</style>
