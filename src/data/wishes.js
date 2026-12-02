// 「此时的愿望」——传播核心。
// tone：dark 刀子 / warm 温暖 / funny 冷幽默 / plain 平常
// req 全部满足；any 满足其一；no 都不能有。{city} 会替换成人物所在地。
// w：额外权重倍数（条件很宽的愿望调低，避免刷屏）
// 写作原则：具体、小、带生活细节；刀子靠克制，不卖惨；感染者相关不轻佻。

export const WISHES = [
  // —— 通用 ——
  { tone: 'plain', t: '想睡一个不被闹钟叫醒的觉。', no: ['kid'] },
  { tone: 'funny', t: '希望下个月的房租自己长腿跑掉。', w: 0.45, any: ['city', 'poor'] },
  { tone: 'warm', t: '想给家里人拍一张合照，大家都要笑。' },
  { tone: 'plain', t: '希望明天别下雨，衣服还没干。', any: ['labor', 'poor'] },
  { tone: 'funny', t: '想知道隔壁那只猫到底是谁家的。' },
  { tone: 'warm', t: '想在{city}的屋顶上看一次完整的日落。' },
  { tone: 'plain', t: '想换一双不漏水的靴子。', w: 0.45, any: ['poor', 'labor', 'cold'] },
  { tone: 'funny', t: '希望老板今天心情好。或者干脆别来。', w: 0.45, any: ['labor', 'office', 'city'] },
  { tone: 'warm', t: '想学会做妈妈那道汤的味道。', no: ['kid'] },
  { tone: 'dark', t: '想记住爸爸的脸。照片在搬家的时候丢了。', w: 0.45, any: ['displaced', 'war', 'poor'] },

  // —— 孩童 ——
  { tone: 'warm', t: '想要一把真正的木剑，不是用扫把改的那种。', req: ['kid'] },
  { tone: 'funny', t: '希望作业被源石虫吃掉。', req: ['kid'] },
  { tone: 'warm', t: '长大想当罗德岛的干员！', req: ['kid'] },
  { tone: 'plain', t: '想吃一整块蛋糕，不用分给弟弟。', req: ['kid'] },
  { tone: 'dark', t: '希望妈妈的咳嗽明天就好。', req: ['kid'], any: ['poor', 'harsh', 'mine'] },
  { tone: 'dark', t: '想知道为什么大人们不让我跟那个有石头的孩子玩。', req: ['kid'], no: ['infected'] },
  { tone: 'dark', t: '想回到以前那个家。现在这个家会漏风。', req: ['kid'], any: ['displaced', 'war', 'poor'] },
  { tone: 'warm', t: '想养一只会说话的鸟。', req: ['kid'] },
  { tone: 'funny', t: '希望能偷偷再长高五厘米，赢过隔壁那个讨厌鬼。', req: ['kid'] },
  { tone: 'dark', t: '想上学。营地里的老师上个月走了。', req: ['kid'], any: ['war', 'displaced'] },

  // —— 感染者（克制） ——
  { tone: 'dark', t: '希望结晶别长到手上。还要干活。', req: ['infect:mid'], no: ['kid'] },
  { tone: 'dark', t: '想再晒一次太阳，不用戴兜帽。', req: ['infected'] },
  { tone: 'dark', t: '希望女儿的检测报告是阴性。', any: ['infect:latent', 'infect:mid'], req: ['age:adult'] },
  { tone: 'dark', t: '想把存的钱全换成一张去龙门的通行证。', req: ['infected'], no: ['region:longmen'] },
  { tone: 'dark', t: '想在倒下之前，把那封信寄出去。', req: ['infect:late'] },
  { tone: 'warm', t: '想有人叫我名字，而不是叫我「感染者」。', req: ['infected'] },
  { tone: 'dark', t: '想知道还剩多少个冬天。', req: ['infect:late'] },
  { tone: 'warm', t: '想去传说中那艘会治病的陆行舰上看看。', req: ['infected'] },
  { tone: 'dark', t: '希望没人发现我手腕上的东西。', req: ['infect:latent'] },
  { tone: 'funny', t: '希望医生下次说话时别叹气，怪吓人的。', req: ['infected'] },
  { tone: 'dark', t: '想把结晶敲下来卖了，给弟弟交学费。', req: ['infect:mid'], any: ['poor'] },
  { tone: 'warm', t: '想死在家里，而不是矿坑里。', req: ['infect:late'], any: ['mine', 'forced'] },

  // —— 矿工 / 苦工 ——
  { tone: 'plain', t: '想吃一顿不掺土的面包。', any: ['mine', 'poor'], no: ['rich'] },
  { tone: 'dark', t: '希望今天下井的人，今天都能上来。', req: ['mine'] },
  { tone: 'funny', t: '希望工头今天被源石虫咬一口。只咬一口就行。', any: ['mine', 'labor'] },
  { tone: 'dark', t: '想要一个能挡住粉尘的口罩。真正的那种。', req: ['mine'] },
  { tone: 'dark', t: '想离开矿场。哪怕只是一天。', req: ['forced'] },

  // —— 战争 / 流离 ——
  { tone: 'dark', t: '希望这周整合运动别路过我家。', any: ['region:ursus', 'region:longmen'], era: [1096, 1100], no: ['reunion'] },
  { tone: 'dark', t: '想要一个不会被烧掉的家。', any: ['war', 'displaced', 'region:kazdel'] },
  { tone: 'dark', t: '希望下一次签合同的雇主，不会在结账前把我们卖掉。', req: ['race:sarkaz'], any: ['fighter', 'war'], no: ['kid'] },
  { tone: 'dark', t: '想把战友的角带回卡兹戴尔。', req: ['race:sarkaz'], any: ['fighter'], no: ['kid'] },
  { tone: 'warm', t: '想种一棵树，看着它长大。在一个不会被拆掉的地方。', any: ['region:kazdel', 'displaced'] },
  { tone: 'funny', t: '希望这一仗打完，薪水能按时发。上一次是三个月后。', req: ['fighter'], no: ['kid'] },
  { tone: 'dark', t: '想回到出发前的那个早上，多抱一下她。', req: ['fighter'], no: ['kid'] },
  { tone: 'plain', t: '希望靴子能撑到下个城市。', any: ['displaced', 'war'] },
  { tone: 'dark', t: '想有一天，不用向任何人证明自己不是怪物。', req: ['race:sarkaz'] },
  { tone: 'warm', t: '想让大家都能吃饱饭，就算只是一天。', req: ['reunion'] },
  { tone: 'dark', t: '希望塔露拉姐说的那个世界是真的。', req: ['reunion'] },
  { tone: 'dark', t: '想知道自己到底在为谁打仗。', any: ['soldier', 'reunion', 'job:soldier'] },
  { tone: 'funny', t: '希望征兵官记错我的名字。', any: ['region:ursus'], req: ['age:youth'], no: ['fighter'] },

  // —— 乌萨斯 / 寒冷 ——
  { tone: 'plain', t: '想喝一碗热的罗宋汤，土豆多放点。', req: ['region:ursus'] },
  { tone: 'dark', t: '希望今年冬天，邻居家的烟囱还冒烟。', req: ['cold'] },
  { tone: 'funny', t: '想要一个不会冻住的门锁。', req: ['cold'] },
  { tone: 'warm', t: '想在雪原上看一次极光，和喜欢的人。', req: ['cold'], no: ['kid'] },
  { tone: 'dark', t: '希望学校的检测名单上没有我。', req: ['region:ursus', 'age:youth'] },

  // —— 龙门 / 炎 ——
  { tone: 'plain', t: '想吃一碗加双份叉烧的面。', any: ['region:longmen', 'region:yan'] },
  { tone: 'funny', t: '希望近卫局今天别来查摊位。', any: ['region:longmen'], req: ['trade'] },
  { tone: 'dark', t: '想搬出贫民窟。或者至少，让贫民窟有路灯。', req: ['region:longmen', 'poor'] },
  { tone: 'warm', t: '想攒钱给阿嬷买一台新的收音机。', any: ['region:longmen', 'region:yan'] },
  { tone: 'funny', t: '希望麻将馆老板别再说我是「天选输家」。', any: ['region:longmen'], no: ['kid'] },
  { tone: 'warm', t: '想回老家看看，听说村口的槐树又开花了。', any: ['region:longmen', 'region:yan'], no: ['kid'] },
  { tone: 'plain', t: '希望今年的茶叶收成好一点。', req: ['region:yan', 'rural'] },

  // —— 拉特兰 / 甜品 ——
  { tone: 'funny', t: '希望新口味的苹果派不要再和铳械店的火药味混在一起。', req: ['region:laterano'] },
  { tone: 'warm', t: '想做出全拉特兰最好吃的蛋糕。至少是这条街最好吃的。', req: ['sweet'] },
  { tone: 'funny', t: '想知道为什么教宗冕下也爱吃甜甜圈。', req: ['region:laterano'] },
  { tone: 'funny', t: '希望下次练习射击的时候，靶子别再是我的午饭。', req: ['region:laterano'] },
  { tone: 'warm', t: '想去拉特兰以外的地方看看。听说外面的世界没有那么多甜的东西。', req: ['region:laterano'] },
  { tone: 'funny', t: '希望光环别在睡觉的时候那么亮。', req: ['race:sankta'] },
  { tone: 'plain', t: '想把奶油的比例调到刚刚好。', req: ['sweet'] },

  // —— 伊比利亚 / 海 ——
  { tone: 'dark', t: '希望今晚的海不要发出那种声音。', req: ['region:iberia'] },
  { tone: 'dark', t: '想让审判庭别再来村子里问东问西。', req: ['region:iberia'] },
  { tone: 'plain', t: '想要一张新渔网，旧的那张补了十几次了。', req: ['sea', 'poor'] },
  { tone: 'warm', t: '想再见一次灯塔亮起来的样子。', any: ['region:iberia'] },
  { tone: 'funny', t: '希望捕到的鱼都只有两只眼睛。', req: ['region:iberia'] },

  // —— 哥伦比亚 / 维多利亚 / 工业 ——
  { tone: 'funny', t: '希望下班前不要再有新的报表。', req: ['office'] },
  { tone: 'plain', t: '想买一辆属于自己的车，哪怕是二手的。', req: ['region:columbia'], no: ['kid'] },
  { tone: 'dark', t: '希望工厂的通风机这个月能修好。', req: ['industry'] },
  { tone: 'warm', t: '想写一本小说，主角是个快递员。', any: ['courier', 'job:courier'] },
  { tone: 'funny', t: '希望伦蒂尼姆的雾能散一天，让我看看对面住的到底是谁。', req: ['region:victoria'] },
  { tone: 'plain', t: '想喝一杯不加糖的红茶，安安静静的。', req: ['region:victoria'] },
  { tone: 'dark', t: '希望城里的大人物吵架，别再拿我们下城区的人出气。', any: ['region:victoria', 'region:columbia'], req: ['poor'] },
  { tone: 'funny', t: '希望源石引擎今天别罢工。我已经罢工了。', req: ['industry'] },

  // —— 谢拉格 / 信仰 ——
  { tone: 'warm', t: '想在雪山顶上再听一次祈祷的号角。', req: ['region:kjerag'] },
  { tone: 'plain', t: '希望羊群今年都能平安下山。', req: ['region:kjerag', 'rural'] },
  { tone: 'funny', t: '希望游客别再问我能不能骑我的羊。', req: ['region:kjerag'] },
  { tone: 'warm', t: '想为远方的人点一盏灯。', w: 0.45, req: ['faith'] },

  // —— 叙拉古 / 卡西米尔 / 萨尔贡 ——
  { tone: 'funny', t: '希望家族聚会时，别有人掏出铳来。至少吃完饭再说。', req: ['region:siracusa'] },
  { tone: 'dark', t: '想离开这个城市，在别人发现我知道太多之前。', req: ['family'] },
  { tone: 'plain', t: '想喝一杯老港口那家的咖啡。', req: ['region:siracusa'] },
  { tone: 'funny', t: '希望支持的骑士这次别在第一轮就落马。', req: ['region:kazimierz'] },
  { tone: 'warm', t: '想成为一名真正的骑士，不是广告牌上的那种。', req: ['region:kazimierz'], any: ['kid', 'age:youth', 'knight'] },
  { tone: 'dark', t: '希望商业联合会别再涨赛场的票价了。', req: ['region:kazimierz'] },
  { tone: 'plain', t: '希望商路这个季节别有沙暴。', req: ['region:sargon'] },
  { tone: 'warm', t: '想在雨林边上盖一间小屋，门口挂满铃铛。', req: ['region:sargon'] },
  { tone: 'dark', t: '希望帕夏们打仗的时候，别经过我们的绿洲。', req: ['region:sargon'] },

  // —— 阿戈尔 ——
  { tone: 'warm', t: '想去陆地上看看真正的天空。', req: ['region:aegir'] },
  { tone: 'funny', t: '希望议会别再因为一个标点符号吵三个月。', req: ['region:aegir'], no: ['kid'] },
  { tone: 'dark', t: '想知道当年去陆地上的那些猎人，后来怎么样了。', req: ['region:aegir'] },
  { tone: 'plain', t: '希望深海的灯今晚也亮着。', req: ['region:aegir'] },

  // —— 职业相关 ——
  { tone: 'funny', t: '希望下一位客人不要再问能不能便宜点。', w: 0.45, any: ['trade'] },
  { tone: 'warm', t: '想教会最后一个学生认字，再退休。', any: ['job:teacher'] },
  { tone: 'dark', t: '希望今天来诊所的病人里，没有孩子。', any: ['medic'] },
  { tone: 'funny', t: '想证明自己的论文是对的。或者，至少有人看完。', req: ['learned'] },
  { tone: 'plain', t: '想做出一把挑不出毛病的刀。', any: ['job:smith'] },
  { tone: 'warm', t: '想在大剧院里演奏一次，哪怕只有一首曲子。', any: ['art'] },
  { tone: 'funny', t: '希望自己写的头条，能比隔壁报社早五分钟。', any: ['job:reporter'] },
  { tone: 'plain', t: '想吃一顿自己没做的饭。', any: ['food'] },
  { tone: 'funny', t: '希望这一单的收件人地址不要又写「大概在那个方向」。', any: ['job:courier'] },
  { tone: 'dark', t: '想偷到足够的钱，就再也不偷了。', any: ['job:thief'] },
  { tone: 'funny', t: '希望城防队长今天别点名。', any: ['job:guard'] },
  { tone: 'plain', t: '想把账本上的数字变成黑色的。', any: ['trade'], no: ['kid'] },
  { tone: 'warm', t: '想给每个来店里的客人都多放一勺糖。', any: ['food'] },
  { tone: 'dark', t: '希望今天挖的坑，不是给认识的人。', any: ['job:gravedigger'] },
  { tone: 'funny', t: '想要一套不会被人一眼认出是「没落贵族」的体面衣服。', any: ['noble'] },
  { tone: 'funny', t: '希望继承家业之前，还能再玩几年。', any: ['rich'] },

  // —— 老年 ——
  { tone: 'warm', t: '想再见一次年轻时一起跳舞的那个人。', req: ['age:elder'] },
  { tone: 'warm', t: '希望孙子们记得回家吃饭。', req: ['age:elder'] },
  { tone: 'funny', t: '想活得比隔壁那个老头久。', req: ['age:elder'] },
  { tone: 'dark', t: '想把这辈子的事讲给谁听，可是没人想听了。', req: ['age:elder'] },
  { tone: 'plain', t: '想在院子里晒一下午太阳。', req: ['age:elder'] },
]
