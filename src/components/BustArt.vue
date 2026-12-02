<script setup>
// 有官方半身像的精选卡：画框里做成「档案证件照」。
// 半身像（浓线条、细节多）和网页的平涂风格不一致，用版式消化，而不是硬贴：
//  · 底是平涂色块（稀有度色调淡化）+ 一道斜色带，跟网页的浅色工业风一致；
//  · 人物加一圈白色「贴纸描边」和一道平涂投影，像剪下来贴在档案上的照片；
//  · full：照片框与原图同为 1:2，整张半身像完整显示、底边贴框；按原图尺寸或更小显示，不放大发糊。
// 尺寸全部相对本组件宽度（自己是 container），所以卡面、图鉴缩略图都能直接用。
import { computed } from 'vue'
import { bustUrl } from '../render/doll.js'

const props = defineProps({
  card: { type: Object, required: true },
  tone: { type: String, default: '#a8936a' }, // 主色（卡的 --frame）
  silhouette: Boolean, // 图鉴里未收集：剪影
  full: Boolean, // 卡面：照片框是 1:2，整张原图完整显示，不裁
})
const url = computed(() => bustUrl(props.card))
</script>

<template>
  <div class="ba" :class="{ sil: silhouette, full }" :style="{ '--tone': tone }">
    <div class="in">
      <div class="band" />
      <img v-if="url" :src="url" class="bust" alt="" draggable="false" />
    </div>
  </div>
</template>

<style scoped>
.ba { container-type: inline-size; position: absolute; inset: 0; overflow: hidden; }
.in {
  position: absolute; inset: 0;
  background: color-mix(in srgb, var(--tone) 22%, #f2f0ea);
}
/* 斜色带：平涂，一深一浅两层 */
.band {
  position: absolute; inset: 0;
  background:
    linear-gradient(118deg, transparent 0 46%, color-mix(in srgb, var(--tone) 42%, #f2f0ea) 46% 63%, transparent 63%),
    linear-gradient(118deg, transparent 0 66%, color-mix(in srgb, var(--tone) 30%, #f2f0ea) 66% 70%, transparent 70%);
}
/* 人物：宽 62cqw（高 124cqw），底部被画框截掉；白色贴纸描边 + 平涂投影 */
.bust {
  position: absolute; left: 22cqw; top: 2cqw; width: 62cqw; height: auto;
  filter:
    drop-shadow(0.45cqw 0 0 #fff) drop-shadow(-0.45cqw 0 0 #fff) drop-shadow(0 0.45cqw 0 #fff) drop-shadow(0 -0.45cqw 0 #fff)
    drop-shadow(1.8cqw 1.4cqw 0 color-mix(in srgb, var(--tone) 55%, #1a1a1a));
}
/* 卡面整图：照片框与原图同比例（1:2），人物完整显示、底边贴框 */
.full .bust { left: 50%; top: auto; bottom: 0; height: 92%; width: auto; transform: translateX(-50%); }
.full .band { background:
    linear-gradient(160deg, transparent 0 38%, color-mix(in srgb, var(--tone) 42%, #f2f0ea) 38% 58%, transparent 58%),
    linear-gradient(160deg, transparent 0 62%, color-mix(in srgb, var(--tone) 30%, #f2f0ea) 62% 66%, transparent 66%); }
/* 剪影：未收集 */
.sil .bust { filter: brightness(0) opacity(0.28); }
</style>
