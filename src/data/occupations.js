// 职业表。ages：允许的年龄段；regions：只在这些地区出现（不写=全境）；
// mods：地区/卡包加权；infect：感染率倍数；stat：六维基线修正
// 六维顺序：phys 物理强度 / mob 战场机动 / endure 生理耐受 / plan 战术规划 / skill 战斗技巧 / arts 源石技艺适应性
// tags 会进入人物标签，供天赋和愿望筛选。

const A = ['youth', 'adult', 'elder']
const WORK = ['youth', 'adult']

export const OCCUPATIONS = [
  // —— 孩童 ——
  { id: 'pupil', name: '学徒', ages: ['child'], tags: ['kid'], stat: { mob: 8 } },
  { id: 'street_kid', name: '街头孩子', ages: ['child'], tags: ['kid', 'poor'], infect: 1.6, mods: { longmen: 2, columbia: 1.5, ursus: 1.5 }, stat: { mob: 14, endure: 6 } },
  { id: 'shepherd_kid', name: '放羊娃', ages: ['child'], tags: ['kid', 'rural'], mods: { kjerag: 4, sargon: 2, kazimierz: 1.5 }, stat: { endure: 8 } },
  { id: 'choir_kid', name: '唱诗班孩子', ages: ['child'], regions: ['laterano', 'iberia', 'kjerag'], tags: ['kid', 'faith'], stat: { arts: 6 } },
  { id: 'camp_kid', name: '营地里的孩子', ages: ['child'], regions: ['kazdel', 'ursus', 'sargon'], tags: ['kid', 'poor', 'war'], infect: 2, stat: { endure: 10 } },
  { id: 'shell_kid', name: '拾贝壳的孩子', ages: ['child'], regions: ['iberia', 'aegir'], tags: ['kid', 'sea'], stat: { mob: 6 } },

  // —— 底层劳作 ——
  { id: 'miner', name: '源石矿工', ages: WORK, tags: ['poor', 'labor', 'mine'], infect: 3.2, mods: { ursus: 3, kazdel: 2, sargon: 2, victoria: 1.5 }, stat: { phys: 18, endure: 10, plan: -10 } },
  { id: 'forced_miner', name: '矿场苦工（感染者）', ages: WORK, regions: ['ursus', 'victoria', 'sargon'], tags: ['poor', 'labor', 'mine', 'forced'], infect: 30, stat: { phys: 14, endure: 6, plan: -12 } },
  { id: 'fisher', name: '渔民', ages: A, regions: ['iberia', 'longmen', 'victoria', 'columbia', 'siracusa'], tags: ['sea', 'labor', 'poor'], mods: { iberia: 4 }, stat: { phys: 10, endure: 8 } },
  { id: 'farmer', name: '农夫', ages: A, tags: ['rural', 'labor'], mods: { yan: 3, kazimierz: 2, ursus: 2, columbia: 2, victoria: 2 }, stat: { phys: 10, endure: 10 } },
  { id: 'herder', name: '牧民', ages: A, regions: ['kjerag', 'sargon', 'ursus', 'kazimierz'], tags: ['rural'], mods: { kjerag: 4 }, stat: { endure: 14, mob: 6 } },
  { id: 'porter', name: '码头搬运工', ages: WORK, regions: ['longmen', 'columbia', 'siracusa', 'victoria', 'iberia'], tags: ['labor', 'poor', 'city'], stat: { phys: 16, endure: 6, plan: -6 } },
  { id: 'factory', name: '工厂工人', ages: WORK, regions: ['columbia', 'victoria', 'ursus', 'longmen'], tags: ['labor', 'city', 'industry'], infect: 1.5, stat: { endure: 8, phys: 6 } },
  { id: 'scavenger', name: '拾荒者', ages: A, tags: ['poor', 'city'], infect: 2.2, mods: { kazdel: 3, longmen: 2, ursus: 2 }, stat: { mob: 8, endure: 8 } },
  { id: 'peddler', name: '流动小贩', ages: A, tags: ['trade', 'poor'], mods: { longmen: 3, yan: 2, sargon: 2 }, stat: { plan: 6, mob: 4 } },
  { id: 'cook', name: '路边摊厨子', ages: A, tags: ['food', 'city'], mods: { longmen: 3, yan: 3 }, stat: { skill: 6 } },
  { id: 'baker', name: '面包师', ages: A, tags: ['food'], mods: { victoria: 2, kazimierz: 2, ursus: 2 }, stat: { endure: 4 } },
  { id: 'dessert', name: '甜品师', ages: A, tags: ['food', 'sweet'], mods: { laterano: 6, siracusa: 2 }, stat: { skill: 4, plan: 4 } },
  { id: 'courier', name: '快递员', ages: WORK, tags: ['city', 'trade'], mods: { longmen: 2, columbia: 2 }, stat: { mob: 16 } },
  { id: 'driver', name: '移动城市燃料工', ages: WORK, tags: ['labor', 'industry'], infect: 1.8, mods: { ursus: 2, columbia: 2, victoria: 2 }, stat: { endure: 12, phys: 8 } },
  { id: 'caravan', name: '商队护卫', ages: WORK, regions: ['sargon', 'kazimierz', 'yan', 'kjerag'], tags: ['trade', 'fighter'], stat: { skill: 14, phys: 8, mob: 6 } },
  { id: 'washer', name: '洗衣工', ages: A, tags: ['labor', 'poor'], stat: { endure: 6 } },
  { id: 'gravedigger', name: '掘墓人', ages: A, tags: ['poor'], mods: { kazdel: 3, ursus: 2 }, stat: { phys: 8, endure: 10 } },

  // —— 城市与手艺 ——
  { id: 'clerk', name: '公司文员', ages: WORK, regions: ['longmen', 'columbia', 'victoria', 'siracusa', 'laterano', 'kazimierz'], tags: ['city', 'office'], stat: { plan: 10, phys: -8 } },
  { id: 'teacher', name: '教师', ages: ['adult', 'elder'], tags: ['learned'], stat: { plan: 12, phys: -4 } },
  { id: 'doctor', name: '诊所医生', ages: ['adult', 'elder'], tags: ['learned', 'medic'], infect: 1.3, stat: { plan: 10, arts: 6 } },
  { id: 'smith', name: '铁匠', ages: A, tags: ['craft'], mods: { kazimierz: 2, kjerag: 2, ursus: 2 }, stat: { phys: 14, skill: 6 } },
  { id: 'engineer', name: '源石引擎技工', ages: WORK, tags: ['craft', 'industry'], infect: 1.6, mods: { columbia: 3, victoria: 2 }, stat: { plan: 8, arts: 10 } },
  { id: 'tailor', name: '裁缝', ages: A, tags: ['craft'], stat: { skill: 4, plan: 4 } },
  { id: 'musician', name: '街头乐手', ages: A, tags: ['art', 'city'], stat: { mob: 4 } },
  { id: 'reporter', name: '小报记者', ages: WORK, regions: ['columbia', 'longmen', 'victoria', 'siracusa'], tags: ['city', 'learned'], stat: { mob: 8, plan: 6 } },
  { id: 'gunsmith', name: '铳械学徒', ages: WORK, regions: ['laterano'], tags: ['craft', 'faith'], stat: { skill: 10, plan: 6 } },
  { id: 'nun', name: '修女 / 修士', ages: A, regions: ['laterano', 'iberia', 'kjerag'], tags: ['faith'], stat: { arts: 8, endure: 4 } },
  { id: 'scholar', name: '源石技艺研究员', ages: ['adult', 'elder'], regions: ['columbia', 'victoria', 'aegir', 'laterano', 'yan'], tags: ['learned', 'arts'], infect: 1.4, stat: { plan: 12, arts: 16, phys: -10 } },
  { id: 'reef_keeper', name: '海底农场看护员', ages: A, regions: ['aegir'], tags: ['sea'], stat: { endure: 10 } },
  { id: 'deep_engineer', name: '深海城市维护工', ages: WORK, regions: ['aegir'], tags: ['sea', 'craft', 'industry'], stat: { plan: 10, endure: 8 } },
  { id: 'bartender', name: '酒保', ages: WORK, tags: ['city'], mods: { siracusa: 3, columbia: 2 }, stat: { plan: 4 } },
  { id: 'mafia', name: '家族底层打手', ages: WORK, regions: ['siracusa'], tags: ['fighter', 'family'], mods: { siracusa: 5 }, stat: { skill: 12, phys: 8 } },
  { id: 'knight_squire', name: '无胄盟边缘骑士', ages: WORK, regions: ['kazimierz'], tags: ['fighter', 'knight'], stat: { skill: 14, mob: 10 } },
  { id: 'arena_fan', name: '骑士竞技迷', ages: A, regions: ['kazimierz'], tags: ['city', 'fan'], stat: { mob: 4 } },
  { id: 'monk', name: '寺院僧侣', ages: A, regions: ['kjerag'], tags: ['faith'], stat: { endure: 10, arts: 6 } },
  { id: 'trader', name: '小商人', ages: ['adult', 'elder'], tags: ['trade'], mods: { longmen: 2, sargon: 2, kazimierz: 2 }, stat: { plan: 10 } },

  // —— 刀口舔血 ——
  { id: 'mercenary', name: '萨卡兹佣兵', ages: WORK, regions: ['kazdel', 'victoria', 'columbia', 'sargon'], tags: ['fighter', 'war'], infect: 2.2, mods: { kazdel: 6 }, stat: { skill: 18, phys: 12, endure: 8, plan: -4 } },
  { id: 'soldier', name: '征召兵', ages: WORK, regions: ['ursus', 'victoria', 'columbia', 'kazdel'], tags: ['fighter', 'war'], infect: 1.5, mods: { ursus: 2 }, stat: { phys: 12, skill: 10 } },
  { id: 'guard', name: '城防卫兵', ages: WORK, tags: ['fighter', 'city'], stat: { phys: 10, skill: 8 } },
  { id: 'reunion', name: '整合运动成员', ages: WORK, regions: ['ursus', 'longmen'], tags: ['fighter', 'reunion', 'war'], infect: 40, era: [1096, 1100], stat: { skill: 8, endure: 6, arts: 8 } },
  { id: 'smuggler', name: '走私贩', ages: WORK, tags: ['trade', 'outlaw'], mods: { longmen: 2, sargon: 2, siracusa: 2 }, stat: { mob: 10, plan: 6 } },
  { id: 'thief', name: '扒手', ages: ['child', 'youth'], tags: ['outlaw', 'poor', 'city'], infect: 1.4, stat: { mob: 14, skill: 4 } },
  { id: 'hunter', name: '猎人', ages: A, regions: ['ursus', 'kjerag', 'sargon', 'yan', 'columbia'], tags: ['rural', 'fighter'], stat: { skill: 10, mob: 8 } },
  { id: 'deserter', name: '逃兵', ages: WORK, regions: ['ursus', 'kazdel', 'victoria'], tags: ['war', 'outlaw', 'poor'], infect: 1.8, stat: { skill: 8, mob: 10 } },
  { id: 'refugee', name: '难民', ages: A, tags: ['poor', 'war', 'displaced'], infect: 2.5, mods: { kazdel: 4, ursus: 2 }, stat: { endure: 8, phys: -4 } },

  // —— 体面与上层（少） ——
  { id: 'noble_heir', name: '没落贵族', ages: A, regions: ['ursus', 'victoria', 'kazimierz', 'iberia'], tags: ['noble'], weight: 0.4, infect: 0.3, stat: { plan: 8, arts: 6, phys: -6 } },
  { id: 'merchant_heir', name: '商会少爷 / 小姐', ages: ['youth'], tags: ['rich', 'trade'], weight: 0.4, infect: 0.3, stat: { plan: 8, phys: -6 } },
  { id: 'retired', name: '退休老人', ages: ['elder'], tags: ['retired'], weight: 3, stat: { phys: -14, mob: -10, plan: 6 } },
]

// 卡包对职业的额外加权（按 tag）
export const PACK_TAG_MODS = {
  sweets: { sweet: 30, food: 4 },
  slum: { poor: 3, outlaw: 3 },
  scorched: { war: 3, fighter: 2 },
  tundra: { mine: 2, war: 1.5, reunion: 2 },
  deep: { sea: 4 },
  knight: { knight: 6, fan: 4, fighter: 1.5 },
}

export const occupationById = Object.fromEntries(OCCUPATIONS.map((o) => [o.id, o]))
