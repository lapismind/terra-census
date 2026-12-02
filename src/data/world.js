// 世界观基础表：地区、种族、纪年。
// 数据冻结约定：生成器 v1 发布后，只能在数组末尾追加条目、不能改已有条目的权重或顺序，
// 否则旧分享码会生成出不同的人。要大改就升生成器版本（见 docs/生成器版本.md）。

export const ERA = { min: 1088, max: 1100 }

// infection: 该地区普通人的基础感染率；bg: 背景场景；names: 起名风格
export const REGIONS = [
  { id: 'ursus', name: '乌萨斯', city: ['切尔诺伯格', '龙门边境哨站', '圣骏堡', '某座移动城市', '北原冻土'], infection: 0.2, bg: 'snow', names: 'ursus', tags: ['cold', 'harsh'] },
  { id: 'longmen', name: '龙门', city: ['龙门下城区', '龙门贫民窟', '龙门商业区', '龙门码头'], infection: 0.07, bg: 'neon', names: 'yan', tags: ['city', 'trade'] },
  { id: 'yan', name: '炎', city: ['尚蜀', '玉门', '某座炎国小镇', '大炎京城郊外'], infection: 0.04, bg: 'mountain', names: 'yan', tags: ['old'] },
  { id: 'kazdel', name: '卡兹戴尔', city: ['卡兹戴尔废墟', '萨卡兹营地', '荒野流民点'], infection: 0.34, bg: 'ruins', names: 'sarkaz', tags: ['war', 'harsh'] },
  { id: 'laterano', name: '拉特兰', city: ['拉特兰城', '拉特兰外环区', '某座教堂附近'], infection: 0.01, bg: 'tower', names: 'laterano', tags: ['faith', 'rich'] },
  { id: 'iberia', name: '伊比利亚', city: ['盐风城', '某座海边渔村', '审判庭辖区'], infection: 0.05, bg: 'coast', names: 'iberia', tags: ['sea', 'faith'] },
  { id: 'columbia', name: '哥伦比亚', city: ['特里蒙', '某座开拓镇', '工业区'], infection: 0.07, bg: 'neon', names: 'columbia', tags: ['city', 'industry'] },
  { id: 'victoria', name: '维多利亚', city: ['伦蒂尼姆', '维多利亚乡间', '某座工厂城'], infection: 0.11, bg: 'castle', names: 'victoria', tags: ['old', 'industry'] },
  { id: 'kjerag', name: '谢拉格', city: ['谢拉格雪山', '喀兰圣城脚下', '高山村落'], infection: 0.03, bg: 'snow', names: 'kjerag', tags: ['cold', 'faith'] },
  { id: 'siracusa', name: '叙拉古', city: ['叙拉古某城', '家族街区', '老港口'], infection: 0.06, bg: 'street', names: 'siracusa', tags: ['city', 'family'] },
  { id: 'kazimierz', name: '卡西米尔', city: ['大骑士领', '卡西米尔乡间', '竞技场外围'], infection: 0.07, bg: 'castle', names: 'kazimierz', tags: ['knight', 'trade'] },
  { id: 'sargon', name: '萨尔贡', city: ['萨尔贡雨林边缘', '沙漠商路', '某位帕夏的领地'], infection: 0.12, bg: 'desert', names: 'sargon', tags: ['harsh', 'trade'] },
  { id: 'aegir', name: '阿戈尔', city: ['阿戈尔某座海底城市', '深海研究站'], infection: 0.0, bg: 'deepsea', names: 'aegir', tags: ['sea', 'rich'] },
]

// features：纸娃娃部件；life：大致预期寿命（游戏化处理，非官方设定）
export const RACES = [
  { id: 'sarkaz', name: '萨卡兹', features: { horns: 'sarkaz', tail: 'thin' }, life: 72, hair: ['#2b2530', '#7a2e3a', '#cfc9d6', '#4b3b5e'] },
  { id: 'feline', name: '菲林', features: { ears: 'cat', tail: 'cat' }, life: 76, hair: ['#3a2a22', '#d9b27c', '#f2efe9', '#8a5a3c'] },
  { id: 'perro', name: '佩洛', features: { ears: 'dog', tail: 'dog' }, life: 74, hair: ['#5b3a24', '#c98f55', '#2a2a2a', '#e8d6b8'] },
  { id: 'lupo', name: '鲁珀', features: { ears: 'wolf', tail: 'wolf' }, life: 74, hair: ['#3b3f48', '#c9ccd3', '#1f1f24', '#8c6d4f'] },
  { id: 'vulpo', name: '沃尔珀', features: { ears: 'fox', tail: 'fox' }, life: 75, hair: ['#d97c3a', '#f0d9a8', '#7a3f22', '#f4f1ea'] },
  { id: 'liberi', name: '黎博利', features: { ears: 'feather' }, life: 78, hair: ['#3b4a6b', '#e6e1d4', '#6b4a2b', '#202833'] },
  { id: 'sankta', name: '萨科塔', features: { halo: true, wings: 'small' }, life: 80, hair: ['#e9c46a', '#f2a7a7', '#f4ecd8', '#c8553d'] },
  { id: 'aegir', name: '阿戈尔', features: { ears: 'fin' }, life: 90, hair: ['#e8e8ef', '#9fb7c9', '#3a4b63', '#b04a5a'] },
  { id: 'ursus', name: '乌萨斯', features: { ears: 'bear' }, life: 74, hair: ['#6b4a2b', '#2e2420', '#b38b6d', '#d8c3a5'] },
  { id: 'cautus', name: '卡特斯', features: { ears: 'rabbit' }, life: 74, hair: ['#e8e4dc', '#8a6a52', '#3a2f2a', '#c9b7a1'] },
  { id: 'kuranta', name: '库兰塔', features: { ears: 'horse', tail: 'horse' }, life: 76, hair: ['#8a5a3c', '#e8dcc0', '#2b2b2b', '#c47c3a'] },
  { id: 'vouivre', name: '瓦伊凡', features: { horns: 'small', tail: 'lizard' }, life: 78, hair: ['#5a6b4a', '#d6d0c0', '#3a3a46', '#a35a3a'] },
  { id: 'zalak', name: '札拉克', features: { ears: 'round' }, life: 70, hair: ['#8f8a80', '#5b4a3a', '#d8cfc0', '#3a3530'] },
  { id: 'caprinae', name: '卡普里尼', features: { horns: 'curl' }, life: 76, hair: ['#efe6d6', '#8a6a52', '#c0a080', '#4a3a30'] },
  { id: 'oni', name: '鬼', features: { horns: 'oni' }, life: 80, hair: ['#2a2a30', '#c9c9d1', '#8a2a2a', '#e0d0b0'] },
  { id: 'elafia', name: '埃拉菲亚', features: { horns: 'antler' }, life: 76, hair: ['#a07850', '#e8d8c0', '#5a4030', '#d0a070'] },
  { id: 'aslan', name: '阿斯兰', features: { ears: 'lion', tail: 'lion' }, life: 78, hair: ['#d9a441', '#f0d9a0', '#8a5a2a', '#f4f1ea'] },
  // 以下只用于精选卡，不出现在普通人口表中
  { id: 'lung', name: '龙', features: { horns: 'dragon', tail: 'dragon' }, life: 90, hair: ['#2a3a5a'] },
  { id: 'drakon', name: '德拉克', features: { horns: 'drakon', tail: 'dragon' }, life: 90, hair: ['#e8e4dc'] },
  { id: 'unknown', name: '不详', features: {}, life: 80, hair: ['#3a3a40'] },
  // —— 2026-12-02 追加（来自档案种族统计，db/docs/数据库设计.md §7）。仅精选卡使用，不进普通人口表。
  // features 只复用 doll.js 已支持的部件作占位，等新部件画好后再换；life 为游戏化估值，非官方设定。
  { id: 'fengti', name: '丰蹄', features: { ears: 'round', horns: 'small' }, life: 76, hair: ['#8a6a52', '#e8dcc0', '#3a3530', '#c9b7a1'] },
  { id: 'feidia', name: '斐迪亚', features: { ears: 'feather' }, life: 76, hair: ['#6b8a8a', '#e8e4dc', '#3a4b63', '#c9b7a1'] },
  { id: 'savra', name: '萨弗拉', features: { ears: 'feather' }, life: 74, hair: ['#3a4a6b', '#c9ccd3', '#8a5a3c', '#e8e4dc'] },
  { id: 'anati', name: '阿纳缇', features: { ears: 'round' }, life: 76, hair: ['#e8e4dc', '#8a6a52', '#3a2f2a'] },
  { id: 'durin', name: '杜林', features: { ears: 'round' }, life: 72, hair: ['#8a6a52', '#d9b27c', '#3a2f2a', '#e8d6b8'] },
  { id: 'adaklis', name: '阿达克利斯', features: { horns: 'small' }, life: 80, hair: ['#d9a441', '#8a5a2a', '#e8e4dc'] },
  { id: 'ribaba', name: '瑞柏巴', features: { ears: 'round' }, life: 74, hair: ['#8a6a52', '#3a2f2a', '#c9b7a1'] },
  { id: 'qilin', name: '麒麟', features: { horns: 'antler' }, life: 90, hair: ['#e8e4dc', '#c9a86a'] },
  { id: 'elf', name: '精灵', features: { ears: 'feather' }, life: 90, hair: ['#e8e4dc', '#9fb7c9', '#c8b48a'] },
  { id: 'anasa', name: '阿纳萨', features: {}, life: 76, hair: ['#3a3a40', '#8a6a52'] },
  { id: 'pilosa', name: '皮洛萨', features: {}, life: 76, hair: ['#8a6a52', '#3a2f2a'] },
  { id: 'manticore', name: '曼提柯', features: { ears: 'lion', tail: 'lion' }, life: 76, hair: ['#d9a441', '#8a5a2a'] },
  { id: 'anura', name: '安努拉', features: {}, life: 74, hair: ['#5a6b4a', '#3a3a46'] },
  { id: 'cerato', name: '塞拉托', features: {}, life: 76, hair: ['#8f8a80', '#5b4a3a'] },
  { id: 'petram', name: '匹特拉姆', features: {}, life: 76, hair: ['#8f8a80', '#d8cfc0'] },
  { id: 'itra', name: '依特拉', features: {}, life: 76, hair: ['#3a3a40', '#c9b7a1'] },
]

// 各地区普通人口的种族构成（相对权重）
export const REGION_RACES = {
  ursus: { ursus: 30, feline: 12, cautus: 10, perro: 8, lupo: 8, sarkaz: 6, zalak: 6, elafia: 4, vulpo: 3 },
  longmen: { feline: 16, perro: 16, lupo: 10, vulpo: 12, zalak: 14, liberi: 6, ursus: 4, oni: 3, sarkaz: 2, cautus: 4 },
  yan: { vulpo: 16, feline: 14, perro: 14, zalak: 12, liberi: 8, oni: 3, lupo: 6 },
  kazdel: { sarkaz: 92, feline: 2, perro: 2, zalak: 2 },
  laterano: { sankta: 85, feline: 3, perro: 3, liberi: 3, lupo: 2 },
  iberia: { perro: 16, feline: 14, liberi: 12, zalak: 10, lupo: 8, vulpo: 6, cautus: 4 },
  columbia: { perro: 14, feline: 14, lupo: 10, vulpo: 10, liberi: 10, zalak: 10, cautus: 6, kuranta: 4, sarkaz: 4, elafia: 4 },
  victoria: { feline: 16, liberi: 12, perro: 12, aslan: 3, sarkaz: 8, vouivre: 6, cautus: 6, zalak: 8, kuranta: 4 },
  kjerag: { caprinae: 30, feline: 26, ursus: 8, elafia: 6, perro: 4 },
  siracusa: { lupo: 70, feline: 6, perro: 6, vulpo: 4, zalak: 4 },
  kazimierz: { kuranta: 60, feline: 8, perro: 8, liberi: 6, vouivre: 4, zalak: 6 },
  sargon: { feline: 20, vulpo: 14, liberi: 12, zalak: 14, perro: 8, sarkaz: 6, elafia: 6 },
  aegir: { aegir: 100 },
}

export const AGE_BANDS = [
  { id: 'child', name: '孩童', min: 6, max: 13, weight: 12 },
  { id: 'youth', name: '青年', min: 14, max: 24, weight: 26 },
  { id: 'adult', name: '壮年', min: 25, max: 54, weight: 44 },
  { id: 'elder', name: '老年', min: 55, max: 82, weight: 18 },
]

export const INFECTION = {
  none: { name: '未感染', short: '阴性', tone: 'ok' },
  latent: { name: '潜伏期', short: '潜伏', tone: 'warn' },
  mid: { name: '体表结晶', short: '中期', tone: 'bad' },
  late: { name: '晚期结晶化', short: '晚期', tone: 'dire' },
}

export const regionById = Object.fromEntries(REGIONS.map((r) => [r.id, r]))
export const raceById = Object.fromEntries(RACES.map((r) => [r.id, r]))
