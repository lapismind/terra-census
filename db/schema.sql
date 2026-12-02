-- 泰拉人口普查 · 数据层 schema（SQLite）
-- 定位：构建期/分析期的「设定库」，不进浏览器、不上 Worker。
--   运行时仍是 src/data/*.js（确定性生成要求数组顺序冻结）；本库负责：
--   1) 把现有数据表规整化，便于查覆盖率、找缺口、做统计；
--   2) 为外部素材（干员数据 / 世界观 Markdown）提供暂存与溯源，筛选后再进 canon；
--   3) 冻结校验（见 freeze 表与 db/freeze/）。
-- 约定：ord 保留源数组下标——生成器按顺序取值，ord 不可改、只能追加。

PRAGMA foreign_keys = ON;

CREATE TABLE meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);

-- ——————————— 世界观基础 ———————————
CREATE TABLE region (
  id TEXT PRIMARY KEY, ord INTEGER NOT NULL UNIQUE, name TEXT NOT NULL,
  infection REAL NOT NULL, bg TEXT NOT NULL, name_style TEXT NOT NULL,
  pop_weight REAL                      -- generate.js 的 REGION_POP；未登记为 NULL
);
CREATE TABLE region_city (region_id TEXT NOT NULL REFERENCES region(id), ord INTEGER NOT NULL, name TEXT NOT NULL, PRIMARY KEY (region_id, ord));
CREATE TABLE region_tag  (region_id TEXT NOT NULL REFERENCES region(id), tag TEXT NOT NULL, PRIMARY KEY (region_id, tag));

CREATE TABLE race (
  id TEXT PRIMARY KEY, ord INTEGER NOT NULL UNIQUE, name TEXT NOT NULL, life INTEGER NOT NULL,
  features TEXT NOT NULL,              -- JSON：纸娃娃部件
  commoner INTEGER NOT NULL            -- 1=出现在普通人口表；0=仅精选卡
);
CREATE TABLE race_hair (race_id TEXT NOT NULL REFERENCES race(id), ord INTEGER NOT NULL, color TEXT NOT NULL, PRIMARY KEY (race_id, ord));
CREATE TABLE region_race (region_id TEXT NOT NULL REFERENCES region(id), race_id TEXT NOT NULL REFERENCES race(id), weight REAL NOT NULL, ord INTEGER NOT NULL, PRIMARY KEY (region_id, race_id));

CREATE TABLE age_band (id TEXT PRIMARY KEY, ord INTEGER NOT NULL UNIQUE, name TEXT NOT NULL, min_age INTEGER NOT NULL, max_age INTEGER NOT NULL, weight REAL NOT NULL);

-- ——————————— 职业 / 天赋 / 愿望 / 名字 ———————————
CREATE TABLE occupation (
  id TEXT PRIMARY KEY, ord INTEGER NOT NULL UNIQUE, name TEXT NOT NULL,
  infect REAL, stat TEXT NOT NULL      -- stat：JSON 六维修正
);
CREATE TABLE occupation_age    (occupation_id TEXT NOT NULL REFERENCES occupation(id), age_band TEXT NOT NULL REFERENCES age_band(id), PRIMARY KEY (occupation_id, age_band));
CREATE TABLE occupation_region (occupation_id TEXT NOT NULL REFERENCES occupation(id), region_id TEXT NOT NULL REFERENCES region(id), PRIMARY KEY (occupation_id, region_id)); -- 无行=全境
CREATE TABLE occupation_tag    (occupation_id TEXT NOT NULL REFERENCES occupation(id), tag TEXT NOT NULL, PRIMARY KEY (occupation_id, tag));
CREATE TABLE occupation_mod    (occupation_id TEXT NOT NULL REFERENCES occupation(id), region_id TEXT NOT NULL REFERENCES region(id), mult REAL NOT NULL, PRIMARY KEY (occupation_id, region_id));
CREATE TABLE pack_tag_mod      (pack_tag TEXT NOT NULL, job_tag TEXT NOT NULL, mult REAL NOT NULL, PRIMARY KEY (pack_tag, job_tag));

-- 天赋 / 愿望的条件统一进一张表：kind = req（全满足）/ any（满足其一）/ no（都不能有）
CREATE TABLE talent (ord INTEGER PRIMARY KEY, tier TEXT NOT NULL, name TEXT NOT NULL, desc TEXT NOT NULL);
CREATE TABLE talent_cond (talent_ord INTEGER NOT NULL REFERENCES talent(ord), kind TEXT NOT NULL CHECK (kind IN ('req','any','no')), tag TEXT NOT NULL, PRIMARY KEY (talent_ord, kind, tag));
CREATE TABLE wish (ord INTEGER PRIMARY KEY, tone TEXT NOT NULL, text TEXT NOT NULL);
CREATE TABLE wish_cond (wish_ord INTEGER NOT NULL REFERENCES wish(ord), kind TEXT NOT NULL CHECK (kind IN ('req','any','no')), tag TEXT NOT NULL, PRIMARY KEY (wish_ord, kind, tag));

CREATE TABLE name_style (id TEXT PRIMARY KEY, format TEXT NOT NULL, feminize TEXT);          -- feminize：JSON [[from,to],…]
CREATE TABLE name_part  (style_id TEXT NOT NULL REFERENCES name_style(id), kind TEXT NOT NULL CHECK (kind IN ('given','family')), ord INTEGER NOT NULL, value TEXT NOT NULL, female INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (style_id, kind, ord));

-- ——————————— 卡包 ———————————
CREATE TABLE pack (id TEXT PRIMARY KEY, ord INTEGER NOT NULL UNIQUE, name TEXT NOT NULL, sub TEXT NOT NULL, unlock_level INTEGER NOT NULL, color TEXT NOT NULL, tag TEXT);
CREATE TABLE pack_region (pack_id TEXT NOT NULL REFERENCES pack(id), region_id TEXT NOT NULL REFERENCES region(id), weight REAL NOT NULL, PRIMARY KEY (pack_id, region_id)); -- 无行=按人口

-- ——————————— 精选卡（干员 / 剧情人物） ———————————
CREATE TABLE canon (
  id TEXT PRIMARY KEY, ord INTEGER NOT NULL UNIQUE, name TEXT NOT NULL,
  rarity TEXT NOT NULL CHECK (rarity IN ('N','R','SR','SSR','UR')),
  race_id TEXT NOT NULL REFERENCES race(id), origin TEXT NOT NULL, faction TEXT NOT NULL, bg TEXT NOT NULL,
  infection TEXT NOT NULL, status TEXT NOT NULL CHECK (status IN ('alive','sealed')),
  phys INTEGER NOT NULL, mob INTEGER NOT NULL, endure INTEGER NOT NULL, plan INTEGER NOT NULL, skill INTEGER NOT NULL, arts INTEGER NOT NULL,
  look TEXT NOT NULL,                  -- JSON：纸娃娃外观
  verified INTEGER NOT NULL DEFAULT 0, -- 1=已对照档案复核；0=待核（canon.js 顶部的 ⚠）
  note TEXT
);
CREATE TABLE canon_talent (canon_id TEXT NOT NULL REFERENCES canon(id), ord INTEGER NOT NULL, name TEXT NOT NULL, PRIMARY KEY (canon_id, ord));
CREATE TABLE canon_wish   (canon_id TEXT NOT NULL REFERENCES canon(id), ord INTEGER NOT NULL, text TEXT NOT NULL, PRIMARY KEY (canon_id, ord));
CREATE TABLE canon_pack   (canon_id TEXT NOT NULL REFERENCES canon(id), pack_id TEXT NOT NULL REFERENCES pack(id), PRIMARY KEY (canon_id, pack_id));

-- ——————————— 外部素材：溯源与暂存（待授权下载后才会有数据） ———————————
-- source：一次抓取 = 一行；记录仓库、提交、许可，保证每条设定都能追到出处
CREATE TABLE source (
  id INTEGER PRIMARY KEY, kind TEXT NOT NULL,       -- gamedata / lore-md / persona / manual
  repo TEXT NOT NULL, commit_sha TEXT, license TEXT, fetched_at TEXT, note TEXT
);
-- operator_raw：原始干员表的最小投影（只留选卡与核对要用的字段；原文仍留在本地 raw 目录，不入库）
CREATE TABLE operator_raw (
  source_id INTEGER NOT NULL REFERENCES source(id), char_id TEXT NOT NULL,   -- 如 char_002_amiya
  name TEXT NOT NULL, rarity INTEGER,  -- 星级 1~6
  profession TEXT, race TEXT, birthplace TEXT, nation TEXT, group_name TEXT, team TEXT,
  infection_text TEXT,                 -- 档案「矿石病感染情况」原文，用来核对 canon.infection
  obtainable INTEGER NOT NULL DEFAULT 1,
  limited INTEGER NOT NULL DEFAULT 0,  -- 0 常驻 / 1 限定池（gacha_table LIMITED）/ 2 联动池（LINKAGE，不算 UR）
  PRIMARY KEY (source_id, char_id)
);
-- operator_health：档案「综合体检测试」「临床诊断分析」的官方评级（取该干员档案里第一份）。评级是原文词（缺陷/普通/标准/优良/卓越），
-- 解析不出来（档案里写「■■」「——」之类的涂黑）为 NULL；fusion_rate 体细胞与源石融合率（%），crystal_density 血液源石结晶密度（u/L）
CREATE TABLE operator_health (
  source_id INTEGER NOT NULL REFERENCES source(id), char_id TEXT NOT NULL,
  phys TEXT, mob TEXT, endure TEXT, plan TEXT, skill TEXT, arts TEXT,
  fusion_rate REAL, crystal_density REAL,
  PRIMARY KEY (source_id, char_id)
);
-- operator_line：官方「3星结束行动」文案（胜利台词，仅文字），每个干员一句
CREATE TABLE operator_line (source_id INTEGER NOT NULL REFERENCES source(id), char_id TEXT NOT NULL, line TEXT NOT NULL, PRIMARY KEY (source_id, char_id));
-- lore_ref：知识库 Markdown 里提到的人物（按名字对应），canon 核对与写设定时的出处
CREATE TABLE lore_ref (source_id INTEGER NOT NULL REFERENCES source(id), name TEXT NOT NULL, path TEXT NOT NULL, size INTEGER, PRIMARY KEY (source_id, path));
-- canon_source：canon 条目 ↔ 出处；ref 为 char_id 或 Markdown 路径
CREATE TABLE canon_source (canon_id TEXT NOT NULL REFERENCES canon(id), source_id INTEGER NOT NULL REFERENCES source(id), ref TEXT NOT NULL, PRIMARY KEY (canon_id, source_id, ref));
-- canon_candidate：候选池（还没进 canon 的干员与 NPC；NPC 的 char_id 取 'npc:'||名字），人工/Agent 审后转正
CREATE TABLE canon_candidate (char_id TEXT PRIMARY KEY, kind TEXT NOT NULL DEFAULT 'operator' CHECK (kind IN ('operator','npc')), importance INTEGER, name TEXT NOT NULL, stars INTEGER, race TEXT, proposed_rarity TEXT, status TEXT NOT NULL DEFAULT 'todo' CHECK (status IN ('todo','accepted','rejected')), note TEXT);

-- ——————————— 冻结校验 ———————————
-- 每个「顺序敏感」数组的逐条哈希；freeze/v<N>.json 是提交进仓库的基线，库内这张表是本次构建的对照
CREATE TABLE freeze (array_name TEXT NOT NULL, ord INTEGER NOT NULL, hash TEXT NOT NULL, PRIMARY KEY (array_name, ord));

-- ——————————— 常用视图 ———————————
CREATE VIEW v_region_race_share AS
  SELECT region_id, race_id, weight * 1.0 / SUM(weight) OVER (PARTITION BY region_id) AS share FROM region_race;
-- 每个卡包×稀有度的精选池大小（0 时 generate.js 会回退到全池）
CREATE VIEW v_canon_pool AS
  SELECT p.id AS pack_id, c.rarity, COUNT(DISTINCT c.id) AS n
  FROM pack p CROSS JOIN canon c LEFT JOIN canon_pack cp ON cp.canon_id = c.id AND cp.pack_id = p.id
  WHERE p.id = 'all' OR cp.pack_id IS NOT NULL GROUP BY p.id, c.rarity;
-- 职业 × 年龄段覆盖：找出某地区某年龄段没有可用职业的缺口
CREATE VIEW v_job_coverage AS
  SELECT r.id AS region_id, a.id AS age_band, COUNT(DISTINCT o.id) AS jobs
  FROM region r CROSS JOIN age_band a
  LEFT JOIN occupation_age oa ON oa.age_band = a.id
  LEFT JOIN occupation o ON o.id = oa.occupation_id
       AND (NOT EXISTS (SELECT 1 FROM occupation_region x WHERE x.occupation_id = o.id)
            OR EXISTS (SELECT 1 FROM occupation_region x WHERE x.occupation_id = o.id AND x.region_id = r.id))
  GROUP BY r.id, a.id;
