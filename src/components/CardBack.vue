<script setup>
// 卡背：普查局档案封皮。边缘光暗示稀有度（翻开前的悬念）。
defineProps({ rarity: String, hint: { type: Boolean, default: true } })
</script>

<template>
  <div class="back" :class="hint && `g-${rarity}`">
    <div class="inner">
      <div class="emblem">
        <svg viewBox="0 0 16 12" class="pixel" shape-rendering="crispEdges">
          <rect x="3" y="3" width="10" height="6" fill="currentColor" /><rect x="1" y="5" width="2" height="2" fill="currentColor" /><rect x="13" y="5" width="2" height="2" fill="currentColor" />
          <rect x="5" y="4" width="1" height="2" fill="#141519" /><rect x="10" y="4" width="1" height="2" fill="#141519" />
          <rect x="4" y="9" width="1" height="2" fill="currentColor" /><rect x="6" y="9" width="1" height="2" fill="currentColor" /><rect x="9" y="9" width="1" height="2" fill="currentColor" /><rect x="11" y="9" width="1" height="2" fill="currentColor" />
        </svg>
      </div>
      <div class="t1">小克的泰拉大陆调查</div>
      <div class="t2 font-num">CLAWD'S TERRA SURVEY</div>
      <div class="t3">档案 · 机密</div>
    </div>
  </div>
</template>

<style scoped>
.back {
  position: absolute; inset: 0; border-radius: 4.5%/3.2%; overflow: hidden;
  background: repeating-linear-gradient(45deg, #1d1f26 0 10px, #191b21 10px 20px);
  border: 2px solid #34373f;
  box-shadow: 0 10px 30px -8px rgba(0,0,0,0.6);
  container-type: inline-size;
}
.inner { position: absolute; inset: 6%; border: 1px solid #3a3d46; border-radius: 3%; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3cqw; color: #8d8f98; }
.emblem { width: 34cqw; color: #d97757; }
.emblem svg { width: 100%; display: block; }
.t1 { font-size: 8cqw; color: #d8d4c8; letter-spacing: 0.12em; font-family: var(--font-hand); }
.t2 { font-size: 4.4cqw; letter-spacing: 0.2em; }
.t3 { font-size: 4.6cqw; border: 1px solid currentColor; padding: 0.5cqw 3cqw; border-radius: 1cqw; color: #c0503a; transform: rotate(-4deg); }
.g-R { box-shadow: 0 0 18px 2px rgba(90,168,255,0.55); border-color: #5aa8ff; }
.g-SR { box-shadow: 0 0 22px 4px rgba(192,138,255,0.65); border-color: #c08aff; }
.g-SSR { box-shadow: 0 0 28px 6px rgba(255,204,74,0.75); border-color: #ffcc4a; animation: pulse 1.4s ease-in-out infinite; }
.g-UR { box-shadow: 0 0 34px 8px rgba(255,106,90,0.8); border-color: #ff6a5a; animation: pulse 0.9s ease-in-out infinite, hue 3s linear infinite; }
@keyframes pulse { 50% { filter: brightness(1.25); } }
@keyframes hue { to { filter: hue-rotate(360deg); } }
</style>
