// 确定性随机数：同一个种子永远生成同一张卡。
// 种子是 40 位整数（BigInt 存储，拆成高 8 位 + 低 32 位喂给 sfc32）。

function sfc32(a, b, c, d) {
  return function () {
    a |= 0; b |= 0; c |= 0; d |= 0
    const t = (((a + b) | 0) + d) | 0
    d = (d + 1) | 0
    a = b ^ (b >>> 9)
    b = (c + (c << 3)) | 0
    c = (c << 21) | (c >>> 11)
    c = (c + t) | 0
    return (t >>> 0) / 4294967296
  }
}

export function createRng(seed, salt = 0) {
  const s = BigInt(seed)
  const lo = Number(s & 0xffffffffn)
  const hi = Number((s >> 32n) & 0xffn)
  const next = sfc32(lo, hi ^ 0x9e3779b9, 0x243f6a88 ^ salt, 0xb7e15162)
  for (let i = 0; i < 16; i++) next() // 预热，打散相近种子

  const rng = {
    next,
    float: (min, max) => min + next() * (max - min),
    int: (min, max) => min + Math.floor(next() * (max - min + 1)),
    chance: (p) => next() < p,
    pick: (arr) => arr[Math.floor(next() * arr.length)],
    // 按权重抽取；weightOf(item) 返回非负权重
    weighted(items, weightOf = (x) => x.weight ?? 1) {
      let total = 0
      const ws = items.map((it) => {
        const w = Math.max(0, weightOf(it))
        total += w
        return w
      })
      if (total <= 0) return undefined
      let r = next() * total
      for (let i = 0; i < items.length; i++) {
        r -= ws[i]
        if (r < 0) return items[i]
      }
      return items[items.length - 1]
    },
    // 近似正态（三次均匀和），用于属性浮动
    gauss(mean, sd) {
      return mean + ((next() + next() + next()) / 3 - 0.5) * 2 * sd * 1.7
    },
    shuffle(arr) {
      const a = arr.slice()
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1))
        ;[a[i], a[j]] = [a[j], a[i]]
      }
      return a
    },
  }
  return rng
}

// 浏览器与 Node 通用的 40 位随机种子
export function randomSeed() {
  const buf = new Uint32Array(2)
  globalThis.crypto.getRandomValues(buf)
  return (BigInt(buf[0] & 0xff) << 32n) | BigInt(buf[1])
}
