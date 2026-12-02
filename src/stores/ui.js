// 轻量 UI 状态：卡牌详情弹窗、提示条。
import { reactive } from 'vue'

export const ui = reactive({
  detail: null, // { ref, card }
  toast: '',
})

let toastTimer = 0
export function toast(msg, ms = 2200) {
  ui.toast = msg
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => (ui.toast = ''), ms)
}
export function openDetail(ref, card) { ui.detail = { ref, card } }
export function closeDetail() { ui.detail = null }
