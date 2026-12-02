// DOM → PNG。拿到图片后按环境分流：
//   微信/QQ/微博内置浏览器：不能下载，返回图片让页面显示「长按保存」
//   支持 Web Share（带文件）的手机：调系统分享
//   其他：直接下载
import { domToBlob } from 'modern-screenshot'

export const inAppBrowser = () => /MicroMessenger|QQ\/|Weibo|DingTalk|AlipayClient/i.test(navigator.userAgent)
const isMobile = () => /Android|iPhone|iPad|iPod/i.test(navigator.userAgent)

export async function renderToBlob(el) {
  await document.fonts?.ready
  await Promise.all([...el.querySelectorAll('img')].map((img) => img.decode?.().catch(() => {})))
  return domToBlob(el, { scale: 2, backgroundColor: '#121317', type: 'image/png' })
}

export async function deliver(blob, filename) {
  const url = URL.createObjectURL(blob)
  if (inAppBrowser()) return { mode: 'longpress', url }
  const file = new File([blob], filename, { type: 'image/png' })
  if (isMobile() && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: '小克的泰拉大陆调查' })
      return { mode: 'shared', url }
    } catch {
      /* 用户取消分享：退回预览 */
      return { mode: 'longpress', url }
    }
  }
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  return { mode: 'download', url }
}
