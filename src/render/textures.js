// 程序生成的纸张噪点纹理，写进 :root 的 CSS 变量，供卡面使用。只生成一次。
import { createRng } from '../core/rng.js'

function noise(size, seed, { alpha = 26, fibers = 0 } = {}) {
  const cv = document.createElement('canvas')
  cv.width = cv.height = size
  const ctx = cv.getContext('2d')
  const img = ctx.createImageData(size, size)
  const rng = createRng(seed)
  for (let i = 0; i < size * size; i++) {
    const v = rng.next() < 0.5 ? 0 : 255
    img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v
    img.data[i * 4 + 3] = rng.int(0, alpha)
  }
  ctx.putImageData(img, 0, 0)
  // 纸纤维
  ctx.strokeStyle = 'rgba(90,60,20,0.08)'
  for (let i = 0; i < fibers; i++) {
    ctx.beginPath()
    const x = rng.float(0, size), y = rng.float(0, size)
    ctx.moveTo(x, y)
    ctx.lineTo(x + rng.float(-14, 14), y + rng.float(-3, 3))
    ctx.stroke()
  }
  return cv.toDataURL('image/png')
}

export function installTextures() {
  const root = document.documentElement.style
  const kraft = noise(160, 11, { alpha: 30, fibers: 60 })
  const file = noise(160, 23, { alpha: 18, fibers: 10 })
  root.setProperty('--tex-kraft', `url(${kraft}) 0 0 / 160px repeat, linear-gradient(170deg, #e0d0ac, #cbb68a)`)
  root.setProperty('--tex-file', `url(${file}) 0 0 / 160px repeat, linear-gradient(170deg, #dfe5ea, #c3ccd4)`)
  root.setProperty('--tex-noise', `url(${noise(128, 37, { alpha: 40 })})`)
}
