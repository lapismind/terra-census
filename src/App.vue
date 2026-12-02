<script setup>
// hash 路由：'' 开包 / '#col' 图鉴 / '#c=分享码' 分享落地页 / '#dev' 开发画廊
import { ref, computed, onMounted, onUnmounted, defineAsyncComponent } from 'vue'
import TopBar from './components/TopBar.vue'
import HomeView from './views/HomeView.vue'
import CollectionView from './views/CollectionView.vue'
import ShareView from './views/ShareView.vue'
import CardDetail from './components/CardDetail.vue'
import { ui, closeDetail } from './stores/ui.js'
const DevGallery = defineAsyncComponent(() => import('./views/DevGallery.vue'))

const hash = ref(location.hash)
const sync = () => { hash.value = location.hash; closeDetail(); scrollTo(0, 0) }
onMounted(() => addEventListener('hashchange', sync))
onUnmounted(() => removeEventListener('hashchange', sync))

const route = computed(() => {
  const h = hash.value
  if (h.startsWith('#c=')) return 'share'
  if (h === '#col') return '#col'
  if (h === '#gz') return '#gz'
  if (h === '#dev' && import.meta.env.DEV) return '#dev'
  return ''
})
const shareCode = computed(() => decodeURIComponent(hash.value.slice(3)))
</script>

<template>
  <TopBar :route="route" />
  <DevGallery v-if="route === '#dev'" />
  <CollectionView v-else-if="route === '#col'" />
  <ShareView v-else-if="route === 'share'" :code="shareCode" />
  <HomeView v-else :key="route" :mode="route === '#gz' ? 'recruit' : 'hunt'" />



  <CardDetail v-if="ui.detail" />
  <Transition name="fade"><div v-if="ui.toast" class="toast">{{ ui.toast }}</div></Transition>
</template>

<style>
.toast { position: fixed; left: 50%; bottom: 32px; transform: translateX(-50%); z-index: 80; background: #18191c; border: 0; border-left: 4px solid var(--color-amber); color: #fff; padding: 10px 18px; font-size: 14px; box-shadow: 0 10px 30px rgba(0,0,0,0.25); }
.fade-enter-active, .fade-leave-active { transition: opacity 0.25s, transform 0.25s; }
.fade-enter-from, .fade-leave-to { opacity: 0; transform: translate(-50%, 8px); }
</style>
