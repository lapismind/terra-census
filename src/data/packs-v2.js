// 由 db/export-canon.mjs 生成，勿手改。一个势力一个包，名字就是「X包」。
// 数组顺序 = 分享码（ver 2）里的包下标，固定、只追加（顺序来自 db/classify.mjs 的 PACK_DEFS）。
// 势力以游戏档案势力表里有官方徽标的为准（没有「卡兹戴尔」这一项）。id 同势力表 id，干员按档案里的 国家/组织/团队 归属，可同属多个包。
// logo：势力徽标（白色剪影，相对站点根路径，192×192）。
// regions：该包抽普通居民时的地区（world.js 里有的才写，目前 12 个国家）；没有 regions 的包，居民部分回退为全境居民，只有精选卡是本势力的。
// level 按精选池大小从小到大在 Lv2–Lv30 均匀铺开，生成时重算，可调整。
export const PACKS_V2 = [
 {
  "id": "all",
  "name": "泰拉包",
  "sub": "干员、剧情人物和普通居民都可能抽到",
  "level": 1,
  "color": "#b0503a"
 },
 {
  "id": "rhodes",
  "name": "罗德岛包",
  "sub": "罗德岛的干员与人物",
  "level": 5,
  "color": "#c77575",
  "logo": "art/camp/rhodes.webp"
 },
 {
  "id": "ursus",
  "name": "乌萨斯包",
  "sub": "乌萨斯的干员与人物",
  "level": 28,
  "color": "#c7b575",
  "regions": {
   "ursus": 1
  },
  "logo": "art/camp/ursus.webp"
 },
 {
  "id": "lungmen",
  "name": "龙门包",
  "sub": "龙门的干员与人物",
  "level": 26,
  "color": "#99c775",
  "regions": {
   "longmen": 1
  },
  "logo": "art/camp/lungmen.webp"
 },
 {
  "id": "yan",
  "name": "炎包",
  "sub": "炎的干员与人物",
  "level": 27,
  "color": "#75c792",
  "regions": {
   "yan": 1
  },
  "logo": "art/camp/yan.webp"
 },
 {
  "id": "laterano",
  "name": "拉特兰包",
  "sub": "拉特兰的干员与人物",
  "level": 25,
  "color": "#75bcc7",
  "regions": {
   "laterano": 1
  },
  "logo": "art/camp/laterano.webp"
 },
 {
  "id": "iberia",
  "name": "伊比利亚包",
  "sub": "伊比利亚的干员与人物",
  "level": 23,
  "color": "#757cc7",
  "regions": {
   "iberia": 1
  },
  "logo": "art/camp/iberia.webp"
 },
 {
  "id": "columbia",
  "name": "哥伦比亚包",
  "sub": "哥伦比亚的干员与人物",
  "level": 29,
  "color": "#ae75c7",
  "regions": {
   "columbia": 1
  },
  "logo": "art/camp/columbia.webp"
 },
 {
  "id": "victoria",
  "name": "维多利亚包",
  "sub": "维多利亚的干员与人物",
  "level": 29,
  "color": "#c7759f",
  "regions": {
   "victoria": 1
  },
  "logo": "art/camp/victoria.webp"
 },
 {
  "id": "kjerag",
  "name": "谢拉格包",
  "sub": "谢拉格的干员与人物",
  "level": 21,
  "color": "#c78b75",
  "regions": {
   "kjerag": 1
  },
  "logo": "art/camp/kjerag.webp"
 },
 {
  "id": "siracusa",
  "name": "叙拉古包",
  "sub": "叙拉古的干员与人物",
  "level": 27,
  "color": "#c3c775",
  "regions": {
   "siracusa": 1
  },
  "logo": "art/camp/siracusa.webp"
 },
 {
  "id": "kazimierz",
  "name": "卡西米尔包",
  "sub": "卡西米尔的干员与人物",
  "level": 24,
  "color": "#83c775",
  "regions": {
   "kazimierz": 1
  },
  "logo": "art/camp/kazimierz.webp"
 },
 {
  "id": "sargon",
  "name": "萨尔贡包",
  "sub": "萨尔贡的干员与人物",
  "level": 26,
  "color": "#75c7a8",
  "regions": {
   "sargon": 1
  },
  "logo": "art/camp/sargon.webp"
 },
 {
  "id": "egir",
  "name": "阿戈尔包",
  "sub": "阿戈尔的干员与人物",
  "level": 22,
  "color": "#75a6c7",
  "regions": {
   "aegir": 1
  },
  "logo": "art/camp/egir.webp"
 },
 {
  "id": "rim",
  "name": "雷姆必拓包",
  "sub": "雷姆必拓的干员与人物",
  "level": 19,
  "color": "#8475c7",
  "logo": "art/camp/rim.webp"
 },
 {
  "id": "leithanien",
  "name": "莱塔尼亚包",
  "sub": "莱塔尼亚的干员与人物",
  "level": 24,
  "color": "#c475c7",
  "logo": "art/camp/leithanien.webp"
 },
 {
  "id": "minos",
  "name": "米诺斯包",
  "sub": "米诺斯的干员与人物",
  "level": 19,
  "color": "#c7758a",
  "logo": "art/camp/minos.webp"
 },
 {
  "id": "sami",
  "name": "萨米包",
  "sub": "萨米的干员与人物",
  "level": 16,
  "color": "#c7a175",
  "logo": "art/camp/sami.webp"
 },
 {
  "id": "bolivar",
  "name": "玻利瓦尔包",
  "sub": "玻利瓦尔的干员与人物",
  "level": 22,
  "color": "#adc775",
  "logo": "art/camp/bolivar.webp"
 },
 {
  "id": "higashi",
  "name": "东国包",
  "sub": "东国的干员与人物",
  "level": 20,
  "color": "#75c77e",
  "logo": "art/camp/higashi.webp"
 },
 {
  "id": "elite",
  "name": "精英干员包",
  "sub": "精英干员的干员与人物",
  "level": 12,
  "color": "#75c7bd",
  "logo": "art/camp/elite.webp"
 },
 {
  "id": "sweep",
  "name": "S.W.E.E.P.包",
  "sub": "S.W.E.E.P.的干员与人物",
  "level": 3,
  "color": "#7591c7",
  "logo": "art/camp/sweep.webp"
 },
 {
  "id": "babel",
  "name": "巴别塔包",
  "sub": "巴别塔的干员与人物",
  "level": 14,
  "color": "#9a75c7",
  "logo": "art/camp/babel.webp"
 },
 {
  "id": "abyssal",
  "name": "深海猎人包",
  "sub": "深海猎人的干员与人物",
  "level": 11,
  "color": "#c775b4",
  "logo": "art/camp/abyssal.webp"
 },
 {
  "id": "blacksteel",
  "name": "黑钢国际包",
  "sub": "黑钢国际的干员与人物",
  "level": 17,
  "color": "#c77775",
  "logo": "art/camp/blacksteel.webp"
 },
 {
  "id": "glasgow",
  "name": "格拉斯哥帮包",
  "sub": "格拉斯哥帮的干员与人物",
  "level": 10,
  "color": "#c7b775",
  "logo": "art/camp/glasgow.webp"
 },
 {
  "id": "karlan",
  "name": "喀兰贸易包",
  "sub": "喀兰贸易的干员与人物",
  "level": 5,
  "color": "#97c775",
  "logo": "art/camp/karlan.webp"
 },
 {
  "id": "lgd",
  "name": "龙门近卫局包",
  "sub": "龙门近卫局的干员与人物",
  "level": 6,
  "color": "#75c793",
  "logo": "art/camp/lgd.webp"
 },
 {
  "id": "penguin",
  "name": "企鹅物流包",
  "sub": "企鹅物流的干员与人物",
  "level": 12,
  "color": "#75bbc7",
  "logo": "art/camp/penguin.webp"
 },
 {
  "id": "pinus",
  "name": "红松骑士团包",
  "sub": "红松骑士团的干员与人物",
  "level": 8,
  "color": "#757bc7",
  "logo": "art/camp/pinus.webp"
 },
 {
  "id": "rhine",
  "name": "莱茵生命包",
  "sub": "莱茵生命的干员与人物",
  "level": 20,
  "color": "#b075c7",
  "logo": "art/camp/rhine.webp"
 },
 {
  "id": "siesta",
  "name": "汐斯塔包",
  "sub": "汐斯塔的干员与人物",
  "level": 17,
  "color": "#c7759e",
  "logo": "art/camp/siesta.webp"
 },
 {
  "id": "sui",
  "name": "岁包",
  "sub": "岁的干员与人物",
  "level": 13,
  "color": "#c78c75",
  "logo": "art/camp/sui.webp"
 },
 {
  "id": "tara",
  "name": "塔拉包",
  "sub": "塔拉的干员与人物",
  "level": 18,
  "color": "#c1c775",
  "logo": "art/camp/tara.webp"
 },
 {
  "id": "action4",
  "name": "行动组A4包",
  "sub": "行动组A4的干员与人物",
  "level": 10,
  "color": "#82c775",
  "logo": "art/camp/action4.webp"
 },
 {
  "id": "reserve1",
  "name": "行动预备组A1包",
  "sub": "行动预备组A1的干员与人物",
  "level": 8,
  "color": "#75c7a9",
  "logo": "art/camp/reserve1.webp"
 },
 {
  "id": "reserve4",
  "name": "行动预备组A4包",
  "sub": "行动预备组A4的干员与人物",
  "level": 9,
  "color": "#75a5c7",
  "logo": "art/camp/reserve4.webp"
 },
 {
  "id": "reserve6",
  "name": "行动预备组A6包",
  "sub": "行动预备组A6的干员与人物",
  "level": 13,
  "color": "#8675c7",
  "logo": "art/camp/reserve6.webp"
 },
 {
  "id": "chiave",
  "name": "贾维团伙包",
  "sub": "贾维团伙的干员与人物",
  "level": 2,
  "color": "#c575c7",
  "logo": "art/camp/chiave.webp"
 },
 {
  "id": "followers",
  "name": "使徒包",
  "sub": "使徒的干员与人物",
  "level": 3,
  "color": "#c77588",
  "logo": "art/camp/followers.webp"
 },
 {
  "id": "lee",
  "name": "鲤氏侦探事务所包",
  "sub": "鲤氏侦探事务所的干员与人物",
  "level": 6,
  "color": "#c7a275",
  "logo": "art/camp/lee.webp"
 },
 {
  "id": "rainbow",
  "name": "彩虹小队包",
  "sub": "彩虹小队的干员与人物",
  "level": 15,
  "color": "#acc775",
  "logo": "art/camp/rainbow.webp"
 },
 {
  "id": "student",
  "name": "乌萨斯学生自治团包",
  "sub": "乌萨斯学生自治团的干员与人物",
  "level": 15,
  "color": "#75c77f",
  "logo": "art/camp/student.webp"
 },
 {
  "id": "laios",
  "name": "莱欧斯小队包",
  "sub": "莱欧斯小队的干员与人物",
  "level": 5,
  "color": "#75c7bf",
  "logo": "art/camp/laios.webp"
 },
 {
  "id": "mujica",
  "name": "Ave Mujica包",
  "sub": "Ave Mujica的干员与人物",
  "level": 7,
  "color": "#758fc7",
  "logo": "art/camp/mujica.webp"
 },
 {
  "id": "sees",
  "name": "S.E.E.S.包",
  "sub": "S.E.E.S.的干员与人物",
  "level": 4,
  "color": "#9b75c7",
  "logo": "art/camp/sees.webp"
 }
]
export const packV2ById = Object.fromEntries(PACKS_V2.map((p) => [p.id, p]))
