<script setup>
// 黑色拉链大包（原创绘制）。progress 0→1 时拉头从右向左走，已拉开的齿呈 V 形张开、缝里透光。
// 拉链内部按「从左往右」写，整体用 scaleX(-1) 镜像成从右往左。
// 所有尺寸用 cqw（相对包宽），同一组件既做开包大图也做货架小图标（mini）。
// 包体上不印任何文字（用户 2026-12-02 定）：包名由页面写在包的下方；包面只放图形（徽记 / 势力标志）。
// 立体感：CSS 3D。包体后面叠 SLABS 层同形的「厚度片」形成鼓起的侧面，提手立在包体中间深度；
// 缝里往上冒的体积光柱由 render/lightShafts.js 画在全屏 Canvas 上（PackOpener 驱动）。
// 大图跟随指针倾斜（弹簧插值），没有指针时缓慢摆动；拉得越开，越朝拉头那边侧过来。
import { computed, ref, onMounted, onBeforeUnmount } from 'vue'
const base = import.meta.env.BASE_URL

const props = defineProps({
  pack: { type: Object, required: true }, // 主题（PACKS 条目）
  size: { type: Number, default: 1 },
  progress: { type: Number, default: 0 },
  glow: { type: String, default: '#ffffff' },
  gi: { type: Number, default: 0 }, // 透光档位 0–4
  mini: Boolean,
})

const SLABS = 9
const DEPTH = 15 // 厚度，cqw
const wrapEl = ref(null)
const tilt = ref({ x: 0, y: 0 }) // 当前倾斜（度）
let target = { x: 0, y: 0 }
let hover = false
let raf = 0
let t0 = 0
function tick(now) {
  if (!t0) t0 = now
  const t = (now - t0) / 1000
  const tx = hover ? target.x : Math.sin(t * 0.7) * 3
  const ty = hover ? target.y : Math.sin(t * 0.45) * 7
  const c = tilt.value
  tilt.value = { x: c.x + (tx - c.x) * 0.08, y: c.y + (ty - c.y) * 0.08 }
  raf = requestAnimationFrame(tick)
}
function onMove(e) {
  const r = wrapEl.value.getBoundingClientRect()
  const px = (e.clientX - r.left) / r.width - 0.5
  const py = (e.clientY - r.top) / r.height - 0.5
  hover = true
  target = { x: -py * 14, y: px * 22 }
}
const onLeave = () => { hover = false }
onMounted(() => {
  if (props.mini || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  raf = requestAnimationFrame(tick)
})
onBeforeUnmount(() => cancelAnimationFrame(raf))

const vars = computed(() => {
  const p = props.progress
  const tx = props.mini ? 0 : tilt.value.x
  // 拉开时朝拉头（右→左走）一侧转过来一点
  const ty = props.mini ? 0 : tilt.value.y - p * 10
  return {
    '--rx': `${(10 + tx).toFixed(2)}deg`,
    '--ry': `${(-16 + ty).toFixed(2)}deg`,
    '--sx': `${(50 + ty * 2.2).toFixed(1)}%`, // 高光随倾斜移动
    '--sy': `${(20 - tx * 2).toFixed(1)}%`,
    '--p': p.toFixed(4),
    '--G': `${(4.2 * Math.min(1, p * 3)).toFixed(3)}cqw`, // 拉开处的最大半开口
    '--glow': props.glow,
    '--gi': props.gi,
    '--pc': props.pack.color,
  }
})
</script>

<template>
  <div ref="wrapEl" class="bagwrap" :class="{ mini }" @pointermove="onMove" @pointerleave="onLeave">
    <div class="floor" :style="vars" />
    <div class="bag" :class="{ rainbow: gi >= 4 }" :style="vars">
      <div class="handle"><i /><i /></div>
      <div v-for="k in SLABS" :key="k" class="slab" :style="{ '--k': k, '--z': `${(-k * DEPTH) / SLABS}cqw` }" />
      <div class="body">
        <div class="sheen" />
        <div class="stitch" />
        <div class="emblem" :class="{ printed: !!pack.logo }">
          <i v-if="pack.logo" class="print" :style="{ '--logo': `url(${base}${pack.logo})` }" />
          <svg v-else viewBox="0 0 16 12" shape-rendering="crispEdges" aria-hidden="true">
            <rect x="3" y="3" width="10" height="6" /><rect x="1" y="5" width="2" height="2" /><rect x="13" y="5" width="2" height="2" />
            <rect x="4" y="9" width="1" height="2" /><rect x="6" y="9" width="1" height="2" /><rect x="9" y="9" width="1" height="2" /><rect x="11" y="9" width="1" height="2" />
          </svg>
        </div>
      </div>

      <!-- 拉链 -->
      <div class="zip">
        <div class="tape" />
        <div class="rays" />
        <i class="seam-a" />
        <div class="glowwrap"><div class="gap" /></div>
        <div class="teeth top closed" /><div class="teeth bot closed" />
        <div class="teeth top open" /><div class="teeth bot open" />
        <div class="slider"><div class="pull"><i /></div></div>
      </div>

      <!-- 行李牌：×张数 -->
      <div class="tag"><span class="font-num">×{{ size }}</span></div>
    </div>
  </div>
</template>

<style scoped>
.bagwrap { container-type: inline-size; width: 100%; aspect-ratio: 1 / 1.02; position: relative; perspective: 1000px; perspective-origin: 50% 30%; }
.bagwrap.mini { perspective: 420px; }
.bag {
  position: absolute; inset: 9cqw 0 0 0; transform-style: preserve-3d;
  transform: translateZ(-7cqw) rotateX(var(--rx)) rotateY(var(--ry)) translateZ(7cqw);
}
.mini .bag { transform: rotateX(8deg) rotateY(-14deg); }
/* 地面投影 */
.floor {
  position: absolute; left: 8cqw; right: 8cqw; bottom: -5cqw; height: 12cqw; border-radius: 50%;
  background: radial-gradient(closest-side, rgba(0,0,0,0.75), transparent);
  transform: translateX(calc((var(--ry) + 16deg) / 1deg * 0.25cqw)); filter: blur(1.2cqw);
}
.mini .floor { bottom: -3cqw; opacity: 0.7; }

/* —— 厚度片：同形圆角板一层层往后叠，转过去就是鼓起的侧面 —— */
.slab {
  position: absolute; inset: 0; border-radius: 6cqw 6cqw 8cqw 8cqw;
  transform: translateZ(var(--z)) scale(calc(1 - var(--k) * 0.004));
  background: linear-gradient(180deg, #2a2c33, #15161a 60%, #0e0f12);
  filter: brightness(calc(1.05 - var(--k) * 0.06));
  box-shadow: inset 0 0 0 0.5cqw rgba(255,255,255,0.06), 0 0 0 0.25cqw rgba(0,0,0,0.6);
}

/* —— 提手 —— */
.handle {
  position: absolute; left: 30cqw; right: 30cqw; top: -8.5cqw; height: 12cqw; transform: translateZ(-7.5cqw);
  border: 3.4cqw solid #26282e; border-bottom: 0; border-radius: 9cqw 9cqw 0 0;
  box-shadow: inset 0 0.6cqw 0 rgba(255,255,255,0.1), 0 -0.5cqw 0 rgba(255,255,255,0.08);
}
.handle i { position: absolute; bottom: -1.6cqw; width: 4.4cqw; height: 3cqw; border-radius: 0.8cqw; background: linear-gradient(#a8abb3, #5a5d66); }
.handle i:first-child { left: -4cqw; } .handle i:last-child { right: -4cqw; }

/* —— 包体 —— */
.body {
  position: absolute; inset: 0; border-radius: 6cqw 6cqw 8cqw 8cqw;
  background:
    repeating-linear-gradient(45deg, rgba(255,255,255,0.018) 0 0.5cqw, transparent 0.5cqw 1cqw),
    radial-gradient(120% 80% at 30% 15%, #30323a 0%, #1a1b20 45%, #0c0d10 100%);
  box-shadow:
    0 6cqw 12cqw -4cqw rgba(0,0,0,0.85),
    0 0 0 0.35cqw rgba(255,255,255,0.07),
    inset 0 0.5cqw 0 rgba(255,255,255,0.07),
    inset 0 -6cqw 10cqw rgba(0,0,0,0.55),
    inset 1.5cqw 0 3cqw rgba(255,255,255,0.03);
  overflow: hidden;
  transform: translateZ(0);
}
/* 鼓起的高光：随倾斜在包面上滑动 */
.sheen {
  position: absolute; inset: 0; pointer-events: none;
  background:
    radial-gradient(60% 45% at var(--sx) var(--sy), rgba(255,255,255,0.11), transparent 70%),
    radial-gradient(90% 70% at 50% 55%, transparent 55%, rgba(0,0,0,0.45) 100%);
}
.stitch { position: absolute; inset: 3cqw; border: 0.45cqw dashed rgba(255,255,255,0.13); border-radius: 4.5cqw 4.5cqw 6cqw 6cqw; }
.emblem { position: absolute; left: 0; right: 0; top: 44cqw; display: flex; flex-direction: column; align-items: center; gap: 1.6cqw; }
.emblem.printed { top: 32cqw; }
/* 势力徽标：像丝印一样印在包面上，用包色着色（徽标本身是白色剪影，当蒙版用） */
.print {
  width: 38cqw; aspect-ratio: 1; display: block; background: var(--pc); opacity: 0.88;
  -webkit-mask: var(--logo) center / contain no-repeat; mask: var(--logo) center / contain no-repeat;
  filter: drop-shadow(0 0.35cqw 0 rgba(0,0,0,0.55));
}
.emblem svg { width: 22cqw; fill: #22242a; filter: drop-shadow(0 0.35cqw 0 rgba(255,255,255,0.07)) drop-shadow(0 -0.3cqw 0 rgba(0,0,0,0.6)); }

/* —— 拉链 —— 横跨包口，宽 86cqw */
.zip { position: absolute; left: 7cqw; right: 7cqw; top: 13cqw; height: 9cqw; transform: translateZ(0.6cqw) scaleX(-1); transform-style: preserve-3d; }
/* 缝的起点（视觉上的右端），给体积光柱取屏幕坐标用 */
.seam-a { position: absolute; left: 0; top: 50%; width: 0; height: 0; }
.tape {
  position: absolute; left: -2cqw; right: -2cqw; top: 50%; height: 7cqw; transform: translateY(-50%); border-radius: 1cqw;
  background: linear-gradient(#0a0a0c, #141519 30%, #0a0a0c 50%, #141519 70%, #0a0a0c);
  box-shadow: 0 0.4cqw 0 rgba(255,255,255,0.05), inset 0 0 0 0.3cqw rgba(0,0,0,0.6);
}
.glowwrap { position: absolute; inset: -6cqw 0; filter: drop-shadow(0 0 1.5cqw var(--glow)) drop-shadow(0 0 calc(3cqw + var(--gi) * 1.6cqw) var(--glow)); }
.rainbow .glowwrap { animation: zhue-glow 1s linear infinite; }
.rainbow .rays { animation: zhue-rays 1s linear infinite; }
@keyframes zhue-glow {
  from { filter: drop-shadow(0 0 1.5cqw var(--glow)) drop-shadow(0 0 calc(3cqw + var(--gi) * 1.6cqw) var(--glow)) hue-rotate(0deg); }
  to { filter: drop-shadow(0 0 1.5cqw var(--glow)) drop-shadow(0 0 calc(3cqw + var(--gi) * 1.6cqw) var(--glow)) hue-rotate(360deg); }
}
@keyframes zhue-rays { from { filter: blur(2cqw) hue-rotate(0deg); } to { filter: blur(2cqw) hue-rotate(360deg); } }
.gap {
  position: absolute; left: 0; right: 0; top: 6cqw; bottom: 6cqw; background: #fff;
  clip-path: polygon(0 calc(50% - var(--G)), calc(var(--p) * 100%) 50%, 0 calc(50% + var(--G)));
}
.rays {
  position: absolute; left: 0; top: 50%; height: 70cqw; width: calc(var(--p) * 100% + 6cqw); transform: translateY(-50%);
  background: radial-gradient(ellipse 55% 45% at 45% 50%, var(--glow), transparent 70%);
  opacity: calc(var(--p) * (0.5 + var(--gi) * 0.12)); mix-blend-mode: screen; filter: blur(2cqw); pointer-events: none;
}
.teeth {
  position: absolute; height: 2cqw;
  background: linear-gradient(#eef0f4, #9a9da6 55%, #5c5f68);
  -webkit-mask: repeating-linear-gradient(90deg, #000 0 1.6cqw, transparent 1.6cqw 2.6cqw);
          mask: repeating-linear-gradient(90deg, #000 0 1.6cqw, transparent 1.6cqw 2.6cqw);
}
.teeth.top { top: calc(50% - 2cqw); }
.teeth.bot { top: 50%; -webkit-mask-position: 1.3cqw 0; mask-position: 1.3cqw 0; }
/* 未拉开：从拉头到右端，齿纹与世界坐标对齐 */
.teeth.closed { left: calc(var(--p) * 100%); right: 0; -webkit-mask-position: calc(var(--p) * -86cqw) 0; mask-position: calc(var(--p) * -86cqw) 0; }
.teeth.bot.closed { -webkit-mask-position: calc(var(--p) * -86cqw + 1.3cqw) 0; mask-position: calc(var(--p) * -86cqw + 1.3cqw) 0; }
/* 已拉开：以拉头为支点向上/下张开 */
.teeth.open { left: 0; width: calc(var(--p) * 100%); transform-origin: right center; }
.teeth.top.open { transform: translateY(-0.6cqw) rotate(calc(-1 * atan2(var(--G), calc(var(--p) * 86cqw + 0.5cqw)))); }
.teeth.bot.open { transform: translateY(0.6cqw) rotate(atan2(var(--G), calc(var(--p) * 86cqw + 0.5cqw))); }

.slider {
  position: absolute; top: 50%; left: calc(var(--p) * 100%); width: 8cqw; height: 6cqw; transform: translate(-50%, -50%);
  border-radius: 1.4cqw 1.4cqw 2cqw 2cqw; background: linear-gradient(160deg, #f4f5f8, #a3a6ae 45%, #60636c);
  box-shadow: 0 0.8cqw 1.4cqw rgba(0,0,0,0.6), inset 0 0.3cqw 0 rgba(255,255,255,0.8);
  z-index: 2;
}
.pull {
  position: absolute; left: 50%; top: 3.5cqw; width: 4.4cqw; height: 12cqw; margin-left: -2.2cqw; border-radius: 1cqw 1cqw 2.2cqw 2.2cqw;
  background: linear-gradient(90deg, #6a6d76, #e4e6ea 40%, #8a8d96);
  box-shadow: 0 1cqw 1.6cqw rgba(0,0,0,0.6);
  transform-origin: 50% 0; animation: swing 2.6s ease-in-out infinite;
}
.pull i { position: absolute; left: 50%; bottom: 2cqw; width: 1.8cqw; height: 3.6cqw; margin-left: -0.9cqw; border-radius: 1cqw; background: #1a1b1f; }
@keyframes swing { 0%, 100% { transform: rotate(-6deg); } 50% { transform: rotate(6deg); } }

/* —— 行李牌 —— */
.tag {
  position: absolute; right: -4cqw; top: 40cqw; translate: 0 0 2cqw; width: 17cqw; height: 22cqw; border-radius: 2cqw 2cqw 2.4cqw 2.4cqw;
  background: var(--tex-kraft, #d8c8a4); transform: rotate(9deg); transform-origin: 50% 0;
  box-shadow: 0 1.2cqw 2.4cqw rgba(0,0,0,0.6); display: grid; place-items: center; padding-top: 5cqw;
  animation: tagswing 3.4s ease-in-out infinite;
}
.tag::before { content: ''; position: absolute; top: 2.4cqw; left: 50%; width: 3.2cqw; height: 3.2cqw; margin-left: -1.6cqw; border-radius: 50%; background: #121317; box-shadow: 0 0 0 0.6cqw var(--pc); }
.tag::after { content: ''; position: absolute; top: -6cqw; left: 50%; width: 0.5cqw; height: 9cqw; background: var(--pc); transform: rotate(-30deg); transform-origin: 50% 100%; }
.tag span { font-size: 7.6cqw; font-weight: 800; color: #2a2016; letter-spacing: -0.02em; }
@keyframes tagswing { 0%, 100% { transform: rotate(7deg); } 50% { transform: rotate(11deg); } }

.mini .pull, .mini .tag { animation: none; }
.mini .slab:nth-child(odd of .slab) { display: none; }
@media (prefers-reduced-motion: reduce) { .pull, .tag { animation: none; } }
</style>
