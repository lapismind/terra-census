// 存档：只存每张卡的「种子五元组」，卡面随用随生成。localStorage 单键。
import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'
import { levelFromXp, xpForLevel, RARITY_XP, MAX_LEVEL, offerById } from '../data/packs.js'
import { PACKS_V2 } from '../data/packs-v2.js'
import { packsFor } from '../core/packsByVer.js'
import { generateCard } from '../core/generate.js'
import { encodeCard } from '../core/sharecode.js'
import { setMuted } from '../core/audio.js'

const KEY = 'terra-census:v1'

// 包是持有物：有包就能开。来源只有三种——开局赠送、升级奖励、公招（公招在公招页直接开，不进库存）。
// 开发环境加 ?free：开包不扣库存。
export const STARTER_PACKS = { 'all-1': 30, 'all-5': 3, 'all-10': 1 }
const FREE = import.meta.env?.DEV && typeof location !== 'undefined' && new URLSearchParams(location.search).has('free')
const R = ['N', 'R', 'SR', 'SSR', 'UR']

// 紧凑存储：[seed, 稀有度序号, 卡包序号, day, ver, 时间戳, 是否导入]
// 包下标按卡自身的 ver 查表（旧存档里的卡都是 ver 1，照旧解释）
const pack = (c) => [c.seed, R.indexOf(c.rarity), packsFor(c.ver).findIndex((p) => p?.id === c.pack), c.day, c.ver, c.t, c.imported ? 1 : 0]
const unpack = (a) => ({ seed: a[0], rarity: R[a[1]], pack: packsFor(a[4])[a[2]]?.id ?? 'all', day: a[3], ver: a[4], t: a[5], imported: !!a[6] })

function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY))
    if (raw?.v === 1) return raw
  } catch { /* 存档损坏：当作新档 */ }
  return null
}

const cardCache = new Map()
export function cardOf(ref) {
  const k = `${ref.seed}|${ref.rarity}|${ref.pack}|${ref.ver}`
  let c = cardCache.get(k)
  if (!c) {
    c = generateCard(ref)
    cardCache.set(k, c)
  }
  return c
}
export const codeOf = (ref) => encodeCard(ref)

export const useGame = defineStore('game', () => {
  const saved = load()
  const xp = ref(saved?.xp ?? 0)
  const packsOpened = ref(saved?.packsOpened ?? 0)
  const refs = ref((saved?.cards ?? []).map(unpack))
  const selectedPack = ref(saved?.selectedPack ?? 'all') // 旧字段，仅用于迁移
  const selectedOffer = ref(offerById[saved?.selectedOffer] ? saved.selectedOffer : `${selectedPack.value}-1`)
  const spreadAll = ref(saved?.spreadAll ?? false) // 设置：多张卡包一次铺开（默认逐张）
  const muted = ref(saved?.muted ?? false)
  const seenCanon = ref(new Set(saved?.seenCanon ?? []))
  setMuted(muted.value)

  const now = ref(Date.now())
  setInterval(() => (now.value = Date.now()), 1000)

  // —— 持有的包：{ offerId: 个数 }。老存档第一次读到时补发开局礼包，并把旧的 claudePacks 并进来 ——
  const inv = ref(saved?.inv ?? { ...STARTER_PACKS, ...(saved?.claudePacks ? { 'claude-1': saved.claudePacks } : {}) })
  const packCount = (id) => inv.value[id] ?? 0
  const totalPacks = computed(() => Object.values(inv.value).reduce((a, b) => a + b, 0))
  function addPacks(id, n = 1) { inv.value = { ...inv.value, [id]: packCount(id) + n } }
  // 升级奖励先放进「待领取」，玩家点等级旁的小包领取（带动画）后才进库存
  const pending = ref(saved?.pending ?? {})
  const pendingTotal = computed(() => Object.values(pending.value).reduce((a, b) => a + b, 0))
  function claimPending() {
    for (const [id, n] of Object.entries(pending.value)) addPacks(id, n)
    pending.value = {}
    persist()
  }
  function usePack(id) {
    if (FREE) return true
    if (packCount(id) <= 0) return false
    const next = { ...inv.value, [id]: packCount(id) - 1 }
    if (!next[id]) delete next[id]
    inv.value = next
    persist()
    return true
  }

  // —— 限时补给：记录本时间段已领的格子 ——
  const shelfWin = ref(saved?.shelfWin ?? 0)
  const shelfDone = ref(saved?.shelfDone ?? [])
  const shelfClaimed = (win, slot) => shelfWin.value === win && shelfDone.value.includes(slot)
  function claimShelf(win, slot) {
    if (shelfClaimed(win, slot)) return false
    if (shelfWin.value !== win) { shelfWin.value = win; shelfDone.value = [] }
    shelfDone.value = [...shelfDone.value, slot]
    persist()
    return true
  }
  function unclaimShelf(win, slot) {
    if (shelfWin.value !== win) return
    shelfDone.value = shelfDone.value.filter((x) => x !== slot)
    persist()
  }

  const level = computed(() => levelFromXp(xp.value))
  const levelProgress = computed(() => {
    const a = xpForLevel(level.value), b = xpForLevel(level.value + 1)
    return (xp.value - a) / (b - a)
  })
  const nextLevelXp = computed(() => xpForLevel(level.value + 1) - xp.value)
  const unlockedPacks = computed(() => PACKS_V2.filter((p) => p.level <= level.value).map((p) => p.id))
  const total = computed(() => refs.value.filter((r) => !r.imported).length)
  const countBy = computed(() => {
    const m = { N: 0, R: 0, SR: 0, SSR: 0, UR: 0 }
    for (const r of refs.value) if (!r.imported) m[r.rarity]++
    return m
  })

  function persist() {
    try {
      localStorage.setItem(KEY, JSON.stringify({
        v: 1, xp: xp.value, packsOpened: packsOpened.value, selectedPack: selectedPack.value, selectedOffer: selectedOffer.value,
        spreadAll: spreadAll.value, muted: muted.value,
        inv: inv.value, pending: pending.value, shelfWin: shelfWin.value, shelfDone: shelfDone.value,
        seenCanon: [...seenCanon.value], cards: refs.value.map(pack),
      }))
    } catch (e) {
      console.warn('存档写入失败', e)
    }
  }
  watch([selectedPack, selectedOffer, spreadAll, muted], persist)
  watch(muted, (v) => setMuted(v))

  // 收下一整包，返回 { gained, levelBefore, levelAfter, newCanon[] }
  function commitPack(packRefs) {
    const levelBefore = level.value
    let gained = 0
    const newCanon = []
    const now = Date.now()
    for (const r of packRefs) {
      gained += RARITY_XP[r.rarity]
      refs.value.unshift({ ...r, t: now, imported: false })
      const c = cardOf(r)
      if (c.canonId && !seenCanon.value.has(c.canonId)) {
        seenCanon.value.add(c.canonId)
        newCanon.push(c.canonId)
      }
    }
    xp.value += gained
    packsOpened.value++
    // 升级奖励：每级 2 个泰拉包 ×1；每 5 级加 1 个泰拉包 ×5，每 10 级加 1 个泰拉包 ×10；
    // 某级解锁新势力时送 1 个该势力包；每 100 级送 1 个 Claude 包
    const rewards = {}
    const give = (id, n = 1) => { rewards[id] = (rewards[id] ?? 0) + n; pending.value = { ...pending.value, [id]: (pending.value[id] ?? 0) + n } }
    for (let L = levelBefore + 1; L <= level.value; L++) {
      give('all-1', 2)
      if (L % 5 === 0) give('all-5')
      if (L % 10 === 0) give('all-10')
      for (const pk of PACKS_V2) if (pk.id !== 'all' && pk.level === L) give(`${pk.id}-1`)
      if (L % 100 === 0) give('claude-1')
    }
    persist()
    return { gained, levelBefore, levelAfter: level.value, newCanon, rewards }
  }

  function importCard(r) {
    if (refs.value.some((x) => x.seed === r.seed && x.rarity === r.rarity)) return false
    refs.value.unshift({ ...r, t: Date.now(), imported: true })
    persist()
    return true
  }
  const has = (r) => refs.value.some((x) => x.seed === r.seed && x.rarity === r.rarity)

  function resetAll() {
    xp.value = 0; packsOpened.value = 0; refs.value = []; seenCanon.value = new Set(); selectedPack.value = 'all'
    persist()
  }

  return { inv, packCount, totalPacks, usePack, pending, pendingTotal, claimPending, now, shelfClaimed, claimShelf, unclaimShelf, xp, level, levelProgress, nextLevelXp, packsOpened, refs, selectedPack, selectedOffer, spreadAll, muted, seenCanon, unlockedPacks, total, countBy, commitPack, importCard, has, resetAll }
})
