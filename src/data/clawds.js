// 小克（Clawd）卡：游戏的主角形象，换上不同装扮出现在泰拉各地。像素形象全部原创绘制（render/doll.js）。
// 生成器 v2 起用独立随机流（salt 9）按稀有度小概率出现，不占干员卡池；图鉴「人物」里单独收集。
// 字段同精选卡：look 纸娃娃装扮，features 额外部件（光环、鳍等），line 卡面那句话。
// 所属势力默认是 Claude（条目里的 faction 只作备注）；写了 keepFaction 的保留自己的所属，packs 决定图鉴里归哪些势力。
// 只追加，不改旧条目。

const STAT = (phys, mob, endure, plan, skill, arts) => ({ phys, mob, endure, plan, skill, arts })

export const CLAWDS = [
  {
    id: 'clawd_surveyor', name: '调查员小克', rarity: 'N', origin: '泰拉大陆', faction: '小克调查队', bg: 'street',
    stats: STAT(40, 62, 62, 40, 40, 40), talents: ['挨家挨户'],
    look: { acc: 'cap', cloth: '#3a5a8a', hold: 'clipboard' },
    line: '这一户登记完了，下一户。',
  },
  {
    id: 'clawd_lost', name: '迷路的小克', rarity: 'N', origin: '乌萨斯', faction: '小克调查队', bg: 'snow',
    stats: STAT(40, 40, 62, 30, 40, 40), talents: ['方向感缺失'],
    look: { acc: 'none', cloth: '#7a4a3a', hold: 'umbrella' },
    line: '请问……龙门往哪边走？',
  },
  {
    id: 'clawd_porter', name: '搬运工小克', rarity: 'R', origin: '龙门', faction: '小克调查队', bg: 'street',
    stats: STAT(62, 62, 80, 40, 40, 30), talents: ['再来一箱'],
    look: { acc: 'helmet', cloth: '#5a5a6a', hold: 'box' },
    line: '这箱是谁的？上面没写名字。',
  },
  {
    id: 'clawd_cook', name: '掌勺的小克', rarity: 'R', origin: '炎', faction: '小克调查队', bg: 'mountain',
    stats: STAT(40, 40, 62, 62, 62, 40), talents: ['火候正好'],
    look: { acc: 'chef', cloth: '#f4f1ea', hold: 'pan' },
    line: '今天的汤不咸，我尝过了。',
  },
  {
    id: 'clawd_night', name: '值夜班的小克', rarity: 'R', origin: '哥伦比亚', faction: '小克调查队', bg: 'neon',
    stats: STAT(30, 40, 62, 80, 40, 40), talents: ['第三杯咖啡'],
    look: { acc: 'glasses', cloth: '#3a3a4a', hold: 'mug' },
    line: '这是第三杯，不是第四杯。',
  },
  {
    id: 'clawd_guard', name: '近卫局·小克', rarity: 'SR', origin: '龙门', faction: '龙门近卫局（借调）', bg: 'neon',
    stats: STAT(80, 62, 80, 62, 80, 40), talents: ['这边不能停车', '巡街'],
    look: { acc: 'police', cloth: '#1e2a4a', hold: 'baton' },
    line: '这边不能停车，往前挪一挪。',
  },
  {
    id: 'clawd_courier', name: '快递员小克', rarity: 'SR', origin: '龙门', faction: '企鹅物流（临时工）', bg: 'neon',
    stats: STAT(62, 95, 62, 40, 62, 40), talents: ['准时送达', '墨镜'],
    look: { acc: 'sunglasses', cloth: '#2a2a2a', hold: 'box' },
    line: '签收一下，这里，还有这里。',
  },
  {
    id: 'clawd_medic', name: '医疗干员·小克', rarity: 'SR', origin: '罗德岛', faction: '罗德岛', bg: 'tower',
    stats: STAT(40, 62, 62, 80, 62, 80), talents: ['躺好别动', '药是甜的'],
    look: { acc: 'nurse', cloth: '#f4f1ea', hold: 'staff', aura: '#58e0a0' },
    line: '躺好，别乱动，马上就不疼了。',
  },
  {
    id: 'clawd_caster', name: '术师·小克', rarity: 'SR', origin: '莱塔尼亚', faction: '小克调查队', bg: 'castle',
    stats: STAT(40, 62, 40, 80, 62, 95), talents: ['还没起名的法术', '音律'],
    look: { acc: 'hood', cloth: '#4b3b6e', hold: 'staff', aura: '#b07aff' },
    line: '这个法术还没起名字，你帮我想一个？',
  },
  {
    id: 'clawd_sankta', name: '拉特兰·小克', rarity: 'SSR', origin: '拉特兰', faction: '小克调查队', bg: 'tower',
    stats: STAT(62, 80, 62, 80, 95, 80), talents: ['苹果派', '火力覆盖'],
    look: { acc: 'headset', cloth: '#f4f1ea', hold: 'gun' }, features: { halo: 'gold', wings: 'light' },
    line: '苹果派分你一半，剩下一半是我的。',
  },
  {
    id: 'clawd_abyssal', name: '深海·小克', rarity: 'SSR', origin: '阿戈尔', faction: '小克调查队', bg: 'deepsea',
    stats: STAT(95, 80, 95, 62, 80, 62), talents: ['海水是咸的', '潜行'],
    look: { acc: 'veil', cloth: '#2a3a5a', hold: 'spear' }, features: { ears: 'fin' },
    line: '海水是咸的，这个我早就知道了。',
  },
  {
    id: 'clawd_doctor', name: '博士·小克', rarity: 'SSR', origin: '不详', faction: '罗德岛', bg: 'tower',
    stats: STAT(40, 40, 62, 95, 62, 62), talents: ['指挥', '健忘'],
    look: { acc: 'doctor', cloth: '#2a2c33', hold: 'book' },
    line: '我好像忘了很多事，不过记得你。',
  },
  {
    id: 'clawd_arrival', name: '降临·小克', rarity: 'UR', origin: '泰拉大陆之外', faction: '小克调查队', bg: 'tower',
    stats: STAT(80, 95, 80, 95, 80, 99), talents: ['突然降临', '认识每一个人'],
    look: { acc: 'crown', cloth: '#e9c46a', hold: 'clipboard', fx: 'stars', aura: '#ffd34a' },
    line: '我突然就到这儿了。你好，泰拉。',
  },
  {
    // 经典款：不带任何装饰的小克，只是在笑。所属哥伦比亚。
    id: 'clawd_classic', name: '小克', rarity: 'UR', origin: '哥伦比亚', faction: '哥伦比亚', keepFaction: true, bg: 'neon',
    stats: STAT(80, 80, 80, 95, 80, 95), talents: ['你好，泰拉', '有问必答'],
    look: { acc: 'none', hold: 'none', cloth: null, face: 'smile' },
    packs: ['claude', 'columbia'],
    line: '很高兴见到你，博士。我是小克，来泰拉做调查的，有什么想问的尽管问我。',
  },
].map((c) => ({ ...c, faction: c.keepFaction ? c.faction : 'Claude', kind: 'clawd', race: 'clawd', infection: 'none', status: 'alive', packs: c.packs ?? ['claude'] }))

// 每个稀有度抽到小克卡的概率（独立随机流）。该稀有度没有小克卡时不生效。
export const P_CLAWD = { N: 0.02, R: 0.03, SR: 0.05, SSR: 0.06, UR: 0.08 }
