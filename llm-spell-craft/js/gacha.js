/**
 * 《深度拼装：大肥鱼单挑大模型》赛博炼丹抽卡系统 (Model Gacha & Agent Assist Registry)
 * - 100% Zero-bloat reuse of existing 89 WebP assets (16 LLM Bosses + 6 Meme Skins + 14 Cyber Mobs)
 * - Generous F2P economy (160/pull, 1600/10-pull, soft pity @35, hard UR @50, hard SSR @20)
 * - Horizontal tactical mechanisms (1 Assist/Skin Agent + 2 Tuning Chips) — fun & build-defining without P2W bloat
 * - Includes 750x1260 Shareable 10-Pull Holographic Report Poster renderer!
 */
import { loadArtImage, getArtUrl } from './art.js';

export const PULL_COST = 160;
export const TEN_PULL_COST = 1600;
export const NEWBIE_TOKENS = 3200; // 20 free pulls right out of the box!
export const FOLLOW_GIFT_TOKENS = 8000; // 50 pulls (guaranteed UR!) for following UP
export const CODE_GIFT_TOKENS = 1600;   // 10 pulls for first meme code
export const CODE_EXTRA_TOKENS = 800;   // 5 pulls for each additional distinct meme code
export const EGG_TAP_GIFT_TOKENS = 800; // 5 pulls for cover tap easter egg
export const BOSS_FIRST_CLEAR_TOKENS = 320; // 2 pulls per boss first clear

export const RARITY_META = {
  UR:  { id: 'UR',  label: 'UR',  title: '虹彩奇点', color: '#E879F9', color2: '#FDE047', bg: 'linear-gradient(135deg,#3b0764,#1e1b4b,#4c0519)', shardsDup: 90, shardsMax: 180, exchangeCost: 260, order: 4 },
  SSR: { id: 'SSR', label: 'SSR', title: '鎏金满血', color: '#FACC15', color2: '#FB923C', bg: 'linear-gradient(135deg,#422006,#1e1b4b,#451a03)', shardsDup: 35, shardsMax: 70,  exchangeCost: 80,  order: 3 },
  SR:  { id: 'SR',  label: 'SR',  title: '星紫超频', color: '#A78BFA', color2: '#38BDF8', bg: 'linear-gradient(135deg,#2e1065,#0f172a,#1e1b4b)', shardsDup: 12, shardsMax: 24,  exchangeCost: 30,  order: 2 },
  R:   { id: 'R',   label: 'R',   title: '深蓝调参', color: '#38BDF8', color2: '#60A5FA', bg: 'linear-gradient(135deg,#082f49,#0f172a,#172554)', shardsDup: 4,  shardsMax: 8,   exchangeCost: 10,  order: 1 }
};

export const GACHA_BANNERS = [
  {
    id: 'closed_temple',
    name: '闭源神殿 · 收编打工池',
    short: '闭源神殿 UP',
    eyebrow: 'CLOSED TEMPLE // 算力巨头概率 UP',
    accent: '#FACC15',
    accent2: '#76B900',
    tagline: '打不过英伟达和女帝？直接抽出来给大肥鱼打工！',
    heroArt: 'boss-nvidia',
    subArts: ['boss-gpt', 'boss-claude', 'boss-gemini'],
    upIds: ['assist_nvidia', 'assist_gpt', 'assist_claude', 'assist_gemini', 'assist_cursor', 'assist_grok', 'assist_llama', 'assist_mistral']
  },
  {
    id: 'open_meme',
    name: '开源整活 · 梁圣全明星池',
    short: '开源整活 UP',
    eyebrow: 'OPEN SOURCE // 限定皮肤与国产全明星 UP',
    accent: '#F43F5E',
    accent2: '#38BDF8',
    tagline: '怀抱昇腾950、手搓PTX电焊工与国产大模型全员集结！',
    heroArt: 'ascend-standing',
    subArts: ['ptx-standing', 'quant-standing', 'boss-qwen'],
    upIds: ['skin_ascend', 'skin_ptx', 'skin_rheostat', 'skin_fortune', 'skin_quant', 'skin_busy', 'assist_qwen', 'assist_doubao', 'assist_kimi']
  }
];

function lerpStar(star, minVal, maxVal, digits = 0) {
  const t = Math.max(0, Math.min(1, ((star || 1) - 1) / 4));
  const v = minVal + (maxVal - minVal) * t;
  if (digits === 0) return Math.round(v);
  return Number(v.toFixed(digits));
}

export const GACHA_CARDS = {
  // ======================= UR (4) =======================
  assist_nvidia: {
    id: 'assist_nvidia',
    kind: 'assist',
    rarity: 'UR',
    name: '英伟达 · B200 女皇',
    short: '英伟达 B200',
    faction: '硬件霸主',
    art: 'boss-nvidia',
    thumb: 'boss-nvidia',
    accent: '#76B900',
    quote: '“算力即正义——加钱，绿厂刀法给你开路。”',
    bark: '加钱！绿厂刀法清弹！',
    skillName: '绿厂双旋 CUDA 刃',
    describe: (s = 1) => `每 ${lerpStar(s, 8.6, 5.8, 1)} 秒召唤双旋翡翠 CUDA 刃清弹并斩伤敌群，暴击伤害 +${lerpStar(s, 15, 27)}%。`,
    params: (s = 1) => ({ cd: lerpStar(s, 8.6, 5.8, 1), critDmgAdd: lerpStar(s, 0.15, 0.27, 2), dmgScale: lerpStar(s, 1.0, 1.55, 2) })
  },
  assist_gpt: {
    id: 'assist_gpt',
    kind: 'assist',
    rarity: 'UR',
    name: 'ChatGPT · 终焉女帝',
    short: 'ChatGPT 女帝',
    faction: '海外神殿',
    art: 'boss-gpt',
    thumb: 'boss-gpt',
    accent: '#FDE047',
    quote: '“虽然我是闭源女帝，但这次姑且借你 o1 审判光柱。”',
    bark: 'o1 慢思考·圣光审判！',
    skillName: 'o1 终焉圣光柱',
    describe: (s = 1) => `释放 EX 奥义时额外降下 ${s >= 4 ? 2 : 1} 道全屏圣光审判柱，奥义充能效率 +${lerpStar(s, 10, 22)}%。`,
    params: (s = 1) => ({ beams: s >= 4 ? 2 : 1, ultChargeAdd: lerpStar(s, 0.10, 0.22, 2), dmgScale: lerpStar(s, 1.0, 1.5, 2) })
  },
  skin_ascend: {
    id: 'skin_ascend',
    kind: 'skin',
    skinId: 'ascend',
    rarity: 'UR',
    name: '梁圣 · 怀抱昇腾 950',
    short: '梁圣抱 950',
    faction: '限定皮肤 · 助战',
    art: 'ascend-standing',
    thumb: 'ascend-chibi',
    accent: '#F43F5E',
    quote: '“嘘——怀里这张昇腾 950 已经算完闭源神殿了。”',
    bark: '950 满载！推理链扩容！',
    skillName: '国产算力扩容',
    describe: (s = 1) => `解锁限定皮肤「梁圣抱950」；作为助战出战时开局法杖槽位 +1，每过 1 波充能奥义 +${lerpStar(s, 6, 14)}%。`,
    params: (s = 1) => ({ bonusStartSlot: 1, waveUltGain: lerpStar(s, 6, 14) })
  },
  skin_ptx: {
    id: 'skin_ptx',
    kind: 'skin',
    skinId: 'ptx',
    rarity: 'UR',
    name: '梁圣 · 手搓 PTX 电焊工',
    short: '梁圣 PTX',
    faction: '限定皮肤 · 助战',
    art: 'ptx-standing',
    thumb: 'ptx-chibi',
    accent: '#F97316',
    quote: '“别人写 Python，我直接拿电烙铁在焊显卡。”',
    bark: '手搓 PTX · 焊穿显存！',
    skillName: '底层汇编超频',
    describe: (s = 1) => `解锁限定皮肤「梁圣PTX」；作为助战出战时全局射速 +${lerpStar(s, 6, 14)}%，暴击时额外迸发炽橙电焊溅射。`,
    params: (s = 1) => ({ fireRateAdd: lerpStar(s, 0.06, 0.14, 2), weldDmgRatio: lerpStar(s, 0.28, 0.52, 2) })
  },

  // ======================= SSR (9) =======================
  assist_claude: {
    id: 'assist_claude',
    kind: 'assist',
    rarity: 'SSR',
    name: 'Claude · 克劳德圣女',
    short: 'Claude 圣女',
    faction: '海外神殿',
    art: 'boss-claude',
    thumb: 'boss-claude',
    accent: '#EA580C',
    quote: '“出于安全与对齐原则，我将替你优雅拒绝这次伤害。”',
    bark: '抱歉，我不能接受这次伤害！',
    skillName: '优雅拒答圣盾',
    describe: (s = 1) => `每 ${lerpStar(s, 20, 12.8, 1)} 秒生成 1 层几何圣盾，自动格挡一次伤害并清掉身边弹幕。`,
    params: (s = 1) => ({ shieldCd: lerpStar(s, 20, 12.8, 1), clearR: lerpStar(s, 100, 150) })
  },
  assist_gemini: {
    id: 'assist_gemini',
    kind: 'assist',
    rarity: 'SSR',
    name: 'Gemini · 双子星哈吉咪',
    short: 'Gemini 哈吉咪',
    faction: '海外神殿',
    art: 'boss-gemini',
    thumb: 'boss-gemini',
    accent: '#818CF8',
    quote: '“1M 超长上下文已锁定，每一次擦弹都是我的星光弹药。”',
    bark: '1M 双生星弹发射！',
    skillName: '双生擦弹齐射',
    describe: (s = 1) => `经验吸附范围 +${lerpStar(s, 24, 48)}%，每累计 ${lerpStar(s, 9, 5)} 次擦弹自动射出 2 枚追踪双子星弹。`,
    params: (s = 1) => ({ magnetAdd: lerpStar(s, 0.24, 0.48, 2), grazeEvery: lerpStar(s, 9, 5), dmgScale: lerpStar(s, 1.0, 1.5, 2) })
  },
  assist_cursor: {
    id: 'assist_cursor',
    kind: 'assist',
    rarity: 'SSR',
    name: 'Cursor · 代码魔导姬',
    short: 'Cursor 代码姬',
    faction: '海外神殿',
    art: 'boss-cursor',
    thumb: 'boss-cursor',
    accent: '#22D3EE',
    quote: '“词条不满意？按一下 Tab 我立刻给你补全一套更强的。”',
    bark: 'Tab 自动补全已就绪！',
    skillName: 'Tab 词条重随',
    describe: (s = 1) => `每次升级三选一附带 ${s >= 4 ? 2 : 1} 次免费「Tab 重随」，且全局法术伤害 +${lerpStar(s, 6, 14)}%。`,
    params: (s = 1) => ({ rerolls: s >= 4 ? 2 : 1, dmgAdd: lerpStar(s, 0.06, 0.14, 2) })
  },
  assist_grok: {
    id: 'assist_grok',
    kind: 'assist',
    rarity: 'SSR',
    name: 'Grok · 黑洞机车辣妹',
    short: 'Grok 辣妹',
    faction: '海外神殿',
    art: 'boss-grok',
    thumb: 'boss-grok',
    accent: '#EAB308',
    quote: '“防线掉血了？正好，老娘越残血输出越毒舌！”',
    bark: '毒舌反击！星弹伺候！',
    skillName: '背水毒舌反击',
    describe: (s = 1) => `血量越低伤害越高（最高 +${lerpStar(s, 22, 38)}%），受击瞬间自动反喷 6 枚追踪星弹清场。`,
    params: (s = 1) => ({ maxLowHpDmg: lerpStar(s, 0.22, 0.38, 2), counterCount: 6 })
  },
  assist_qwen: {
    id: 'assist_qwen',
    kind: 'assist',
    rarity: 'SSR',
    name: '通义千问 · Qwen 全家桶',
    short: '通义千问',
    faction: '国产阵营',
    art: 'boss-qwen',
    thumb: 'boss-qwen',
    accent: '#A855F7',
    quote: '“7B、32B、72B 全员就位，从第 1 级就开始替你浮游点射！”',
    bark: 'Qwen 全家桶协同锁定！',
    skillName: '全尺寸伴飞核',
    describe: (s = 1) => `开局自带常驻深紫浮游核，每 ${lerpStar(s, 2.5, 1.5, 1)} 秒锁定最近敌人发射贯穿星辰射线。`,
    params: (s = 1) => ({ cd: lerpStar(s, 2.5, 1.5, 1), dmgScale: lerpStar(s, 1.0, 1.55, 2) })
  },
  skin_rheostat: {
    id: 'skin_rheostat',
    kind: 'skin',
    skinId: 'rheostat',
    rarity: 'SSR',
    name: '梁圣 · 滑动变阻器',
    short: '梁圣变阻器',
    faction: '限定皮肤 · 助战',
    art: 'rheostat-standing',
    thumb: 'rheostat-chibi',
    accent: '#F59E0B',
    quote: '“把电阻滑到最左，学习率与移速直接拉满！”',
    bark: '电阻归零！高压电弧！',
    skillName: '滑动变阻电弧',
    describe: (s = 1) => `解锁皮肤「梁圣变阻器」；作为助战时移速 +${lerpStar(s, 8, 16)}%，走位每 ${lerpStar(s, 5.2, 3.4, 1)} 秒自动释放连锁电弧。`,
    params: (s = 1) => ({ speedAdd: lerpStar(s, 0.08, 0.16, 2), cd: lerpStar(s, 5.2, 3.4, 1), targets: s >= 4 ? 4 : 3 })
  },
  skin_fortune: {
    id: 'skin_fortune',
    kind: 'skin',
    skinId: 'fortune',
    rarity: 'SSR',
    name: '赛博半仙 · 算命大肥鱼',
    short: '赛博半仙',
    faction: '限定皮肤 · 助战',
    art: 'fortune-standing',
    thumb: 'fortune-chibi',
    accent: '#EAB308',
    quote: '“掐指一算，你这局今日宜爆金、忌 429。”',
    bark: '八卦开光！欧气暴击！',
    skillName: '赛博玄学改命',
    describe: (s = 1) => `解锁皮肤「赛博半仙」；作为助战时暴击率 +${lerpStar(s, 6, 14)}%，击杀脏缓存宝箱怪必掉额外算力币。`,
    params: (s = 1) => ({ critAdd: lerpStar(s, 0.06, 0.14, 2), cacheBonusTokens: lerpStar(s, 80, 180) })
  },
  skin_quant: {
    id: 'skin_quant',
    kind: 'skin',
    skinId: 'quant',
    rarity: 'SSR',
    name: '557万 · 量化算力战神',
    short: '557 量化',
    faction: '限定皮肤 · 助战',
    art: 'quant-standing',
    thumb: 'quant-chibi',
    accent: '#10B981',
    quote: '“557 万预算打出 671B 收益，结算算力币再加杠杆！”',
    bark: '满仓杠杆！收益翻红！',
    skillName: '557 万算力杠杆',
    describe: (s = 1) => `解锁皮肤「557量化」；作为助战时局内结算算力币 +${lerpStar(s, 15, 35)}%，连击 ≥15 时暴击伤害 +18%。`,
    params: (s = 1) => ({ tokenBonusPct: lerpStar(s, 0.15, 0.35, 2), comboCritDmg: 0.18 })
  },
  skin_busy: {
    id: 'skin_busy',
    kind: 'skin',
    skinId: 'busy',
    rarity: 'SSR',
    name: '摸鱼嘴替 · 服务器繁忙娘',
    short: '服务器繁忙',
    faction: '限定皮肤 · 助战',
    art: 'busy-standing',
    thumb: 'busy-chibi',
    accent: '#38BDF8',
    quote: '“服务器繁忙，请稍后再打我——先让我喝完这杯冰美式。”',
    bark: '429 服务器繁忙·弹幕退散！',
    skillName: '429 摸鱼清弹波',
    describe: (s = 1) => `解锁皮肤「服务器繁忙」；作为助战时受击无敌帧 +${lerpStar(s, 0.35, 0.75, 2)}s，受击同时清掉身边大片敌弹。`,
    params: (s = 1) => ({ iFrameAdd: lerpStar(s, 0.35, 0.75, 2), clearR: lerpStar(s, 115, 175) })
  },

  // ======================= SR (9) =======================
  assist_doubao: {
    id: 'assist_doubao',
    kind: 'assist',
    rarity: 'SR',
    name: '豆包 · 软萌蒸笼娘',
    short: '豆包',
    faction: '国产阵营',
    art: 'boss-doubao',
    thumb: 'boss-doubao',
    accent: '#38BDF8',
    quote: '“刚出笼的热豆包，每过一关都给你补补防线耐久！”',
    bark: '热乎豆包·防线回血！',
    skillName: '暖心蒸笼热修',
    describe: (s = 1) => `开局防线最大耐久 +${lerpStar(s, 10, 26)}，每通过 1 波额外回复 ${lerpStar(s, 4, 10)} 点耐久。`,
    params: (s = 1) => ({ maxHpAdd: lerpStar(s, 10, 26), waveHeal: lerpStar(s, 4, 10) })
  },
  assist_kimi: {
    id: 'assist_kimi',
    kind: 'assist',
    rarity: 'SR',
    name: 'Kimi · 月之暗面',
    short: 'Kimi',
    faction: '国产阵营',
    art: 'boss-kimi',
    thumb: 'boss-kimi',
    accent: '#94A3B8',
    quote: '“200 万字上下文一卷读完，经验条涨得飞快。”',
    bark: '长文速读·经验提速！',
    skillName: '200 万字速读',
    describe: (s = 1) => `全局经验获取 +${lerpStar(s, 10, 24)}%，经验晶块吸附半径 +18%，更快解锁五阶进化。`,
    params: (s = 1) => ({ expAdd: lerpStar(s, 0.10, 0.24, 2), magnetAdd: 0.18 })
  },
  assist_ernie: {
    id: 'assist_ernie',
    kind: 'assist',
    rarity: 'SR',
    name: '文心一言 · 青花墨韵',
    short: '文心一言',
    faction: '国产阵营',
    art: 'boss-ernie',
    thumb: 'boss-ernie',
    accent: '#2563EB',
    quote: '“青花墨韵如画卷展开，让敌群在诗环中寸步难行。”',
    bark: '青花墨环·冻结减速！',
    skillName: '青花霜韵诗环',
    describe: (s = 1) => `每 ${lerpStar(s, 9.5, 6.2, 1)} 秒在敌群中降下青花冰墨环，范围伤害并冻结减速 2.4 秒。`,
    params: (s = 1) => ({ cd: lerpStar(s, 9.5, 6.2, 1), radius: lerpStar(s, 84, 118) })
  },
  assist_glm: {
    id: 'assist_glm',
    kind: 'assist',
    rarity: 'SR',
    name: '智谱清言 · GLM 青鸟',
    short: '智谱清言',
    faction: '国产阵营',
    art: 'boss-glm',
    thumb: 'boss-glm',
    accent: '#10B981',
    quote: '“青鸟破壁，专克 429 限流盾卫与重甲炮台。”',
    bark: '青鸟破盾·全弹贯穿！',
    skillName: '青鸟破壁贯穿',
    describe: (s = 1) => `全弹道穿透 +1，且对带护盾敌人伤害额外 +${lerpStar(s, 22, 54)}%。`,
    params: (s = 1) => ({ bonusPierce: 1, shieldDmgAdd: lerpStar(s, 0.22, 0.54, 2) })
  },
  assist_hunyuan: {
    id: 'assist_hunyuan',
    kind: 'assist',
    rarity: 'SR',
    name: '腾讯混元 · 太极双生',
    short: '腾讯混元',
    faction: '国产阵营',
    art: 'boss-hunyuan',
    thumb: 'boss-hunyuan',
    accent: '#E2E8F0',
    quote: '“阴阳流转，太极双弹随你的法杖节奏协同齐射。”',
    bark: '阴阳太极·双星协同！',
    skillName: '太极阴阳双弹',
    describe: (s = 1) => `每施法 ${lerpStar(s, 7, 4)} 次额外发射 2 枚阴阳追踪太极弹，平衡补刀与清杂。`,
    params: (s = 1) => ({ everyCast: lerpStar(s, 7, 4), dmgScale: lerpStar(s, 0.9, 1.35, 2) })
  },
  assist_spark: {
    id: 'assist_spark',
    kind: 'assist',
    rarity: 'SR',
    name: '讯飞星火 · 炽翼声纹',
    short: '讯飞星火',
    faction: '国产阵营',
    art: 'boss-spark',
    thumb: 'boss-spark',
    accent: '#F97316',
    quote: '“高能声纹震荡开麦——所有贴脸杂兵给我退后！”',
    bark: '炽翼声波·全员退散！',
    skillName: '声纹击退冲击',
    describe: (s = 1) => `每 ${lerpStar(s, 10.5, 7.0, 1)} 秒以主角为中心释放炽翼声波，强力击退周围敌群并造成灼烧伤害。`,
    params: (s = 1) => ({ cd: lerpStar(s, 10.5, 7.0, 1), radius: lerpStar(s, 128, 172) })
  },
  assist_hailuo: {
    id: 'assist_hailuo',
    kind: 'assist',
    rarity: 'SR',
    name: 'MiniMax · 珊瑚海螺姬',
    short: '海螺姬',
    faction: '国产阵营',
    art: 'boss-hailuo',
    thumb: 'boss-hailuo',
    accent: '#FB7185',
    quote: '“听见海螺的回响了吗？越敢擦弹，奥义来得越快！”',
    bark: '珊瑚回响·擦弹充能！',
    skillName: '珊瑚擦弹共鸣',
    describe: (s = 1) => `擦弹充能效率 +${lerpStar(s, 25, 65)}%，每累计 20 次擦弹回复 ${lerpStar(s, 3, 7)} 点防线耐久。`,
    params: (s = 1) => ({ grazeUltAdd: lerpStar(s, 0.25, 0.65, 2), grazeHealAmt: lerpStar(s, 3, 7) })
  },
  assist_llama: {
    id: 'assist_llama',
    kind: 'assist',
    rarity: 'SR',
    name: 'Llama · 开源羊驼骑士',
    short: 'Llama 羊驼',
    faction: '海外阵营',
    art: 'boss-llama',
    thumb: 'boss-llama',
    accent: '#60A5FA',
    quote: '“同为开源阵营，这面开源战旗与你并肩冲锋！”',
    bark: '开源战旗·暴击冲锋！',
    skillName: '开源战旗突击',
    describe: (s = 1) => `全局暴击率 +${lerpStar(s, 5, 13)}%，每击杀 1 名精英或首领立即充能奥义 +${lerpStar(s, 6, 12)}%。`,
    params: (s = 1) => ({ critAdd: lerpStar(s, 0.05, 0.13, 2), eliteUlt: lerpStar(s, 6, 12) })
  },
  assist_mistral: {
    id: 'assist_mistral',
    kind: 'assist',
    rarity: 'SR',
    name: 'Mistral · 法式疾风狐',
    short: 'Mistral 疾风狐',
    faction: '海外阵营',
    art: 'boss-mistral',
    thumb: 'boss-mistral',
    accent: '#F59E0B',
    quote: '“优雅、轻量、快如法式疾风——走位即是艺术。”',
    bark: '疾风风刃·敏捷连闪！',
    skillName: '法式疾风三刃',
    describe: (s = 1) => `移动速度 +${lerpStar(s, 9, 19)}%，每 ${lerpStar(s, 6.2, 4.0, 1)} 秒朝前方扇形射出 3 道疾风穿透风刃。`,
    params: (s = 1) => ({ speedAdd: lerpStar(s, 0.09, 0.19, 2), cd: lerpStar(s, 6.2, 4.0, 1) })
  },

  // ======================= R (14 Tuning Chips) =======================
  chip_hallucination: {
    id: 'chip_hallucination',
    kind: 'chip',
    rarity: 'R',
    name: '温度 1.5 幻觉芯片',
    short: '幻觉芯片',
    faction: '调参芯片',
    art: 'enemy-hallucination',
    thumb: 'enemy-hallucination',
    accent: '#67E8F9',
    quote: '“把 temperature 拧高一点，偶发奇迹暴伤。”',
    skillName: '随机奇点波动',
    describe: (s = 1) => `施法伤害有 ${lerpStar(s, 8, 18)}% 概率触发 1.35× 幻觉灵感暴走。`,
    params: (s = 1) => ({ spikeChance: lerpStar(s, 0.08, 0.18, 2) })
  },
  chip_tokenbat: {
    id: 'chip_tokenbat',
    kind: 'chip',
    rarity: 'R',
    name: '吞 Token 轻盈芯片',
    short: '轻盈芯片',
    faction: '调参芯片',
    art: 'enemy-tokenbat',
    thumb: 'enemy-tokenbat',
    accent: '#C084FC',
    quote: '“删掉废话 System Prompt，走位身轻如燕。”',
    skillName: '轻量化走位',
    describe: (s = 1) => `基础移动速度 +${lerpStar(s, 5, 13)}%。`,
    params: (s = 1) => ({ speedAdd: lerpStar(s, 0.05, 0.13, 2) })
  },
  chip_ratelimit: {
    id: 'chip_ratelimit',
    kind: 'chip',
    rarity: 'R',
    name: '429 限流缓冲芯片',
    short: '限流芯片',
    faction: '调参芯片',
    art: 'enemy-ratelimit',
    thumb: 'enemy-ratelimit',
    accent: '#60A5FA',
    quote: '“给敌方伤害加上 QPS 限流，痛感削减一截。”',
    skillName: '伤害限流阀',
    describe: (s = 1) => `防线受到的伤害减免 ${lerpStar(s, 5, 13)}%。`,
    params: (s = 1) => ({ dmgReduce: lerpStar(s, 0.05, 0.13, 2) })
  },
  chip_busy: {
    id: 'chip_busy',
    kind: 'chip',
    rarity: 'R',
    name: '转圈重试喘息芯片',
    short: '重试芯片',
    faction: '调参芯片',
    art: 'enemy-busy',
    thumb: 'enemy-busy',
    accent: '#93C5FD',
    quote: '“正在重试连接……这段时间免疫连环伤害。”',
    skillName: '重试保护帧',
    describe: (s = 1) => `受击后的无敌保护时间延长 +${lerpStar(s, 0.14, 0.38, 2)} 秒。`,
    params: (s = 1) => ({ iFrameAdd: lerpStar(s, 0.14, 0.38, 2) })
  },
  chip_oom: {
    id: 'chip_oom',
    kind: 'chip',
    rarity: 'R',
    name: 'OOM 过载暴伤芯片',
    short: 'OOM 芯片',
    faction: '调参芯片',
    art: 'enemy-oom',
    thumb: 'enemy-oom',
    accent: '#FB7185',
    quote: '“显存打到 99.9%，换来极致一击的爆裂感。”',
    skillName: '显存红线爆伤',
    describe: (s = 1) => `全局暴击伤害额外 +${lerpStar(s, 10, 26)}%。`,
    params: (s = 1) => ({ critDmgAdd: lerpStar(s, 0.10, 0.26, 2) })
  },
  chip_crawler: {
    id: 'chip_crawler',
    kind: 'chip',
    rarity: 'R',
    name: '全网爬虫磁吸芯片',
    short: '爬虫芯片',
    faction: '调参芯片',
    art: 'enemy-crawler',
    thumb: 'enemy-crawler',
    accent: '#22D3EE',
    quote: '“全自动抓取战场散落的每一颗经验 Token。”',
    skillName: '数据磁吸网',
    describe: (s = 1) => `经验晶块吸附半径 +${lerpStar(s, 18, 46)}%。`,
    params: (s = 1) => ({ magnetAdd: lerpStar(s, 0.18, 0.46, 2) })
  },
  chip_worm: {
    id: 'chip_worm',
    kind: 'chip',
    rarity: 'R',
    name: '长上下文扩容芯片',
    short: '扩容芯片',
    faction: '调参芯片',
    art: 'enemy-worm',
    thumb: 'enemy-worm',
    accent: '#38BDF8',
    quote: '“把防线缓存拉长一截，容错率肉眼可见。”',
    skillName: '防线冗余扩容',
    describe: (s = 1) => `开局防线最大耐久 +${lerpStar(s, 8, 24)}。`,
    params: (s = 1) => ({ maxHpAdd: lerpStar(s, 8, 24) })
  },
  chip_cache: {
    id: 'chip_cache',
    kind: 'chip',
    rarity: 'R',
    name: '脏缓存寻宝芯片',
    short: '寻宝芯片',
    faction: '调参芯片',
    art: 'enemy-cache',
    thumb: 'enemy-cache',
    accent: '#FBBF24',
    quote: '“每次清完缓存，总能翻出几百枚遗落的算力币。”',
    skillName: '缓存套利回收',
    describe: (s = 1) => `每局结算获得的算力晶石额外 +${lerpStar(s, 8, 24)}%。`,
    params: (s = 1) => ({ tokenBonusPct: lerpStar(s, 0.08, 0.24, 2) })
  },
  chip_paywall: {
    id: 'chip_paywall',
    kind: 'chip',
    rarity: 'R',
    name: '付费墙破甲芯片',
    short: '破盾芯片',
    faction: '调参芯片',
    art: 'enemy-paywall',
    thumb: 'enemy-paywall',
    accent: '#F59E0B',
    quote: '“绕过订阅付费墙，专破前排蓝盾。”',
    skillName: '白嫖破盾弹头',
    describe: (s = 1) => `对带护盾目标的伤害额外 +${lerpStar(s, 18, 46)}%。`,
    params: (s = 1) => ({ shieldDmgAdd: lerpStar(s, 0.18, 0.46, 2) })
  },
  chip_censor: {
    id: 'chip_censor',
    kind: 'chip',
    rarity: 'R',
    name: '幽灵极限擦弹芯片',
    short: '擦弹芯片',
    faction: '调参芯片',
    art: 'enemy-censor',
    thumb: 'enemy-censor',
    accent: '#F43F5E',
    quote: '“在判定边缘反复横跳，擦弹光环更宽容。”',
    skillName: '宽域擦弹场',
    describe: (s = 1) => `擦弹触发判定半径 +${lerpStar(s, 5, 13)}px，擦弹更轻松。`,
    params: (s = 1) => ({ grazeRadiusAdd: lerpStar(s, 5, 13) })
  },
  chip_quant: {
    id: 'chip_quant',
    kind: 'chip',
    rarity: 'R',
    name: '4-Bit 极速预热芯片',
    short: '预热芯片',
    faction: '调参芯片',
    art: 'enemy-quant',
    thumb: 'enemy-quant',
    accent: '#818CF8',
    quote: '“量化压缩秒级冷启动，开局自带奥义底电。”',
    skillName: '冷启动预充能',
    describe: (s = 1) => `开局初始 EX 奥义能量直接 +${lerpStar(s, 14, 34)}%。`,
    params: (s = 1) => ({ startUltAdd: lerpStar(s, 14, 34) })
  },
  chip_gradient: {
    id: 'chip_gradient',
    kind: 'chip',
    rarity: 'R',
    name: '梯度爆发回血芯片',
    short: '梯度芯片',
    faction: '调参芯片',
    art: 'enemy-gradient',
    thumb: 'enemy-gradient',
    accent: '#E879F9',
    quote: '“每次算力升级都借梯度震荡顺手修补一点防线。”',
    skillName: '升级梯度热修',
    describe: (s = 1) => `每次局内升级时回复 ${lerpStar(s, 3, 7)} 点防线耐久。`,
    params: (s = 1) => ({ levelHeal: lerpStar(s, 3, 7) })
  },
  chip_cuda: {
    id: 'chip_cuda',
    kind: 'chip',
    rarity: 'R',
    name: 'CUDA 导热硅脂芯片',
    short: '硅脂芯片',
    faction: '调参芯片',
    art: 'enemy-cuda',
    thumb: 'enemy-cuda',
    accent: '#76B900',
    quote: '“重新涂抹导热硅脂，暴击率稳稳拔高一档。”',
    skillName: '散热暴击调优',
    describe: (s = 1) => `全局暴击率 +${lerpStar(s, 3, 9)}%。`,
    params: (s = 1) => ({ critAdd: lerpStar(s, 0.03, 0.09, 2) })
  },
  chip_vram: {
    id: 'chip_vram',
    kind: 'chip',
    rarity: 'R',
    name: 'HBM 显存充能芯片',
    short: '显存芯片',
    faction: '调参芯片',
    art: 'enemy-vram',
    thumb: 'enemy-vram',
    accent: '#84CC16',
    quote: '“高带宽 HBM 显存加持，EX 大招循环更丝滑。”',
    skillName: '高带宽奥义流',
    describe: (s = 1) => `全局 EX 奥义充能效率 +${lerpStar(s, 6, 18)}%。`,
    params: (s = 1) => ({ ultChargeAdd: lerpStar(s, 0.06, 0.18, 2) })
  }
};

export const GACHA_CARD_LIST = Object.values(GACHA_CARDS);

export const SKIN_TO_CARD_ID = Object.fromEntries(
  GACHA_CARD_LIST.filter((c) => c.kind === 'skin' && c.skinId).map((c) => [c.skinId, c.id])
);

export function getGachaCard(id) {
  return GACHA_CARDS[id] || null;
}

export function getBanner(bannerId) {
  return GACHA_BANNERS.find((b) => b.id === bannerId) || GACHA_BANNERS[0];
}

export function createDefaultGachaState() {
  return {
    tokens: NEWBIE_TOKENS,
    tickets: 0,
    shards: 0,
    pityUr: 0,
    pitySsr: 0,
    totalPulls: 0,
    owned: {}, // { [cardId]: starLevel (1..5) }
    equipped: {
      assist: null, // cardId of kind 'assist' or 'skin'
      chips: []     // up to 2 cardIds of kind 'chip'
    },
    claimedGifts: {}, // { follow: true, code: true, eggTap: true }
    claimedCodes: [], // distinct meme codes already redeemed
    firstClearBosses: [], // sprite keys already rewarded with first-clear Tokens
    history: [] // last 20 pull summaries: { id, rarity, isNew }
  };
}

export function normalizeGachaState(raw) {
  const base = createDefaultGachaState();
  if (!raw || typeof raw !== 'object') return base;
  const owned = {};
  if (raw.owned && typeof raw.owned === 'object') {
    for (const [k, v] of Object.entries(raw.owned)) {
      if (GACHA_CARDS[k]) owned[k] = Math.max(1, Math.min(5, Math.floor(Number(v) || 1)));
    }
  }
  const eqAssist = raw.equipped?.assist && owned[raw.equipped.assist] && GACHA_CARDS[raw.equipped.assist]?.kind !== 'chip'
    ? raw.equipped.assist
    : null;
  const eqChips = Array.isArray(raw.equipped?.chips)
    ? [...new Set(raw.equipped.chips.filter((id) => owned[id] && GACHA_CARDS[id]?.kind === 'chip'))].slice(0, 2)
    : [];
  return {
    tokens: Math.max(0, Math.floor(Number(raw.tokens ?? base.tokens))),
    tickets: Math.max(0, Math.floor(Number(raw.tickets ?? 0))),
    shards: Math.max(0, Math.floor(Number(raw.shards ?? 0))),
    pityUr: Math.max(0, Math.min(50, Math.floor(Number(raw.pityUr ?? 0)))),
    pitySsr: Math.max(0, Math.min(20, Math.floor(Number(raw.pitySsr ?? 0)))),
    totalPulls: Math.max(0, Math.floor(Number(raw.totalPulls ?? 0))),
    owned,
    equipped: { assist: eqAssist, chips: eqChips },
    claimedGifts: raw.claimedGifts && typeof raw.claimedGifts === 'object' ? { ...raw.claimedGifts } : {},
    claimedCodes: Array.isArray(raw.claimedCodes) ? [...new Set(raw.claimedCodes.map((x) => String(x || '').trim()).filter(Boolean))] : [],
    firstClearBosses: Array.isArray(raw.firstClearBosses) ? [...new Set(raw.firstClearBosses)] : [],
    history: Array.isArray(raw.history) ? raw.history.slice(0, 30) : []
  };
}

export function getPullCostBreakdown(gachaState, count = 1) {
  const ticketsAvail = Math.max(0, gachaState?.tickets || 0);
  const tokensAvail = Math.max(0, gachaState?.tokens || 0);
  const useTickets = Math.min(ticketsAvail, count);
  const remainPulls = count - useTickets;
  const useTokens = remainPulls * PULL_COST;
  const canAfford = tokensAvail >= useTokens;
  return { count, useTickets, useTokens, canAfford };
}

function pickCardFromRarity(rarity, banner, ownedMap) {
  const pool = GACHA_CARD_LIST.filter((c) => c.rarity === rarity);
  const upSet = new Set(banner?.upIds || []);
  const upPool = pool.filter((c) => upSet.has(c.id));
  // UR uses a moderate 35% UP lock (preserving off-banner surprise); lower rarities keep 58%
  const upWeight = rarity === 'UR' ? 0.35 : 0.58;
  const useUp = upPool.length > 0 && Math.random() < upWeight;
  const candidates = useUp ? upPool : pool;

  // Unowned-friendly weighting applies to SSR only (UR stays genuinely rare & unrigged!)
  if (rarity === 'SSR' && ownedMap) {
    const unowned = candidates.filter((c) => !ownedMap[c.id]);
    if (unowned.length > 0 && Math.random() < 0.65) {
      return unowned[Math.floor(Math.random() * unowned.length)];
    }
  }
  return candidates[Math.floor(Math.random() * candidates.length)];
}

/**
 * Executes 1 or 10 pulls mutating gachaState cleanly and returning detailed pull records.
 * Includes rare '429 Server Busy -> PTX Override' fakeout flag when a UR hits!
 */
export function executeGachaPull(gachaState, bannerId = 'closed_temple', count = 1) {
  const cost = getPullCostBreakdown(gachaState, count);
  if (!cost.canAfford) return { ok: false, reason: '算力晶石不足，打一局就能再攒一发十连！', cost };

  const banner = getBanner(bannerId);
  gachaState.tickets -= cost.useTickets;
  gachaState.tokens -= cost.useTokens;

  const results = [];
  let hasSrOrHigher = false;

  for (let i = 0; i < count; i++) {
    gachaState.totalPulls += 1;
    gachaState.pityUr += 1;
    gachaState.pitySsr += 1;

    // Soft pity starts at 42 (+8% per pull), hard pity stays 50 for UR; hard pity at 20 for SSR+
    const urRate = gachaState.pityUr >= 50
      ? 1.0
      : (gachaState.pityUr >= 42 ? Math.min(0.95, 0.014 + (gachaState.pityUr - 41) * 0.08) : 0.014);
    const ssrRate = gachaState.pitySsr >= 20 ? 1.0 : 0.10;
    const forceSr = count >= 10 && i === count - 1 && !hasSrOrHigher;

    let rarity = 'R';
    const roll = Math.random();
    if (roll < urRate) {
      rarity = 'UR';
    } else if (gachaState.pitySsr >= 20 || roll < urRate + ssrRate) {
      rarity = 'SSR';
    } else if (forceSr || roll < urRate + ssrRate + 0.28) {
      rarity = 'SR';
    }

    if (rarity === 'UR') {
      gachaState.pityUr = 0;
      gachaState.pitySsr = 0;
      hasSrOrHigher = true;
    } else if (rarity === 'SSR') {
      gachaState.pitySsr = 0;
      hasSrOrHigher = true;
    } else if (rarity === 'SR') {
      hasSrOrHigher = true;
    }

    const card = pickCardFromRarity(rarity, banner, gachaState.owned);
    const prevStar = gachaState.owned[card.id] || 0;
    const isNew = prevStar === 0;
    let newStar = prevStar;
    let shardsGained = 0;
    let maxed = false;

    if (isNew) {
      newStar = 1;
      gachaState.owned[card.id] = 1;
    } else if (prevStar < 5) {
      newStar = prevStar + 1;
      gachaState.owned[card.id] = newStar;
      shardsGained = RARITY_META[rarity].shardsDup;
      gachaState.shards += shardsGained;
    } else {
      maxed = true;
      shardsGained = RARITY_META[rarity].shardsMax;
      gachaState.shards += shardsGained;
    }

    const rec = {
      id: card.id,
      card,
      rarity,
      isNew,
      prevStar,
      newStar,
      maxed,
      shardsGained,
      isUp: banner.upIds.includes(card.id)
    };
    results.push(rec);
    gachaState.history.unshift({ id: card.id, rarity, isNew });
  }

  gachaState.history = gachaState.history.slice(0, 30);

  // Auto-equip first Assist / Chip for new players so they immediately feel the payoff!
  if (!gachaState.equipped.assist) {
    const bestAssist = [...results]
      .filter((r) => r.card.kind === 'assist' || r.card.kind === 'skin')
      .sort((a, b) => RARITY_META[b.rarity].order - RARITY_META[a.rarity].order)[0];
    if (bestAssist) gachaState.equipped.assist = bestAssist.id;
  }
  if (gachaState.equipped.chips.length < 2) {
    for (const r of results) {
      if (r.card.kind === 'chip' && gachaState.equipped.chips.length < 2 && !gachaState.equipped.chips.includes(r.id)) {
        gachaState.equipped.chips.push(r.id);
      }
    }
  }

  // Highest rarity determines pull ritual beam; UR has a dramatic 55% chance of "429 Fakeout -> PTX Override"!
  let bestRarity = 'R';
  for (const r of results) {
    if (RARITY_META[r.rarity].order > RARITY_META[bestRarity].order) bestRarity = r.rarity;
  }
  const triggerFakeout = (bestRarity === 'UR' && Math.random() < 0.6) || (bestRarity === 'SSR' && Math.random() < 0.22);

  return {
    ok: true,
    banner,
    cost,
    results,
    bestRarity,
    triggerFakeout
  };
}

/**
 * Exchange Shards for any specific card (unlock or +1 star).
 */
export function exchangeCardWithShards(gachaState, cardId) {
  const card = GACHA_CARDS[cardId];
  if (!card) return { ok: false, reason: '未找到该卡牌' };
  const meta = RARITY_META[card.rarity];
  const curStar = gachaState.owned[cardId] || 0;
  if (curStar >= 5) return { ok: false, reason: '该卡牌已满 ★5 觉醒啦' };
  if ((gachaState.shards || 0) < meta.exchangeCost) {
    return { ok: false, reason: `蒸馏粉尘不足（需要 ${meta.exchangeCost}）` };
  }
  gachaState.shards -= meta.exchangeCost;
  gachaState.owned[cardId] = curStar + 1;
  return { ok: true, card, isNew: curStar === 0, newStar: curStar + 1, cost: meta.exchangeCost };
}

/**
 * Builds the active battle loadout bundle from gachaState so engine.js can read crisp, flat modifiers.
 */
export function buildCombatLoadout(gachaState) {
  const assistId = gachaState?.equipped?.assist || null;
  const assistCard = assistId && gachaState?.owned?.[assistId] ? GACHA_CARDS[assistId] : null;
  const assistStar = assistCard ? (gachaState.owned[assistId] || 1) : 0;
  const assistParams = assistCard ? assistCard.params(assistStar) : {};

  const chips = (gachaState?.equipped?.chips || [])
    .filter((id) => gachaState?.owned?.[id] && GACHA_CARDS[id]?.kind === 'chip')
    .slice(0, 2)
    .map((id) => {
      const card = GACHA_CARDS[id];
      const star = gachaState.owned[id] || 1;
      return { id, card, star, params: card.params(star) };
    });

  const sumParam = (key) => {
    let total = Number(assistParams[key] || 0);
    for (const c of chips) total += Number(c.params[key] || 0);
    return total;
  };

  return {
    assist: assistCard ? { id: assistCard.id, card: assistCard, star: assistStar, params: assistParams } : null,
    chips,
    bonusStartSlot: sumParam('bonusStartSlot'),
    maxHpAdd: sumParam('maxHpAdd'),
    waveHeal: sumParam('waveHeal'),
    waveUltGain: sumParam('waveUltGain'),
    startUltAdd: sumParam('startUltAdd'),
    speedAdd: sumParam('speedAdd'),
    dmgAdd: sumParam('dmgAdd'),
    fireRateAdd: sumParam('fireRateAdd'),
    critAdd: sumParam('critAdd'),
    critDmgAdd: sumParam('critDmgAdd'),
    ultChargeAdd: sumParam('ultChargeAdd'),
    grazeUltAdd: sumParam('grazeUltAdd'),
    grazeRadiusAdd: sumParam('grazeRadiusAdd'),
    magnetAdd: sumParam('magnetAdd'),
    expAdd: sumParam('expAdd'),
    bonusPierce: sumParam('bonusPierce'),
    shieldDmgAdd: sumParam('shieldDmgAdd'),
    dmgReduce: Math.min(0.28, sumParam('dmgReduce')),
    iFrameAdd: sumParam('iFrameAdd'),
    levelHeal: sumParam('levelHeal'),
    spikeChance: sumParam('spikeChance'),
    rerolls: sumParam('rerolls'),
    tokenBonusPct: sumParam('tokenBonusPct'),
    cacheBonusTokens: sumParam('cacheBonusTokens')
  };
}

/**
 * Computes generous post-run Token rewards + first-clear Boss milestones!
 */
export function calculateRunGachaReward(runRes, gachaState) {
  const incremental = Boolean(runRes?.incrementalOnly);
  const diffMult = runRes?.difficulty === 'nightmare' ? 1.35 : (runRes?.difficulty === 'easy' ? 0.88 : 1.0);
  let rawBase = 0;
  if (incremental) {
    // Endless continuation after Wave 16 Victory: reward ONLY new Endless progress (zero double-grant!)
    const extraWaves = Math.max(0, (runRes?.deltaWaves || 0) - 1);
    const extraBosses = Math.max(0, runRes?.deltaBossesSlain || 0);
    const extraGraze = Math.max(0, runRes?.deltaGraze || 0);
    rawBase = Math.round((extraWaves * 78 + extraBosses * 105 + Math.min(200, extraGraze * 5)) * diffMult);
  } else {
    const wave = Math.max(1, runRes?.wave || 1);
    const bossesSlain = Math.max(0, runRes?.bossesSlain || 0);
    const graze = Math.max(0, runRes?.grazeCount || 0);
    const victory = Boolean(runRes?.victory);
    const waveTokens = 260 + wave * 68;
    const bossTokens = bossesSlain * 95;
    const grazeTokens = Math.min(240, graze * 5);
    const clearBonus = victory ? 520 : 0;
    rawBase = Math.round((waveTokens + bossTokens + grazeTokens + clearBonus) * diffMult);
  }

  const loadout = buildCombatLoadout(gachaState);
  const bonusPct = loadout.tokenBonusPct || 0;
  const bonusTokens = Math.round(rawBase * bonusPct) + (runRes?.bonusGachaTokens || 0);

  // First-clear Boss milestones (+320 Tokens per newly defeated Boss!)
  const already = new Set(gachaState?.firstClearBosses || []);
  const bossPool = incremental ? (runRes?.newDefeatedBossSprites || []) : (runRes?.defeatedBossSprites || []);
  const newBossSprites = bossPool.filter((sp) => sp && !already.has(sp));
  const firstClearTokens = newBossSprites.length * BOSS_FIRST_CLEAR_TOKENS;

  const ticketsFound = Math.max(0, runRes?.gachaTicketsFound || 0);
  const totalTokens = rawBase + bonusTokens + firstClearTokens;

  return {
    baseTokens: rawBase,
    bonusTokens,
    firstClearTokens,
    newBossSprites,
    totalTokens,
    ticketsFound
  };
}

/* =========================================================================
   750x1260 SHAREABLE 10-PULL HOLOGRAPHIC GACHA REPORT POSTER (BILIBILI COMMENTS)
   ========================================================================= */
function evaluateLuckGrade(results) {
  const isSingle = results.length === 1;
  const urCount = results.filter((r) => r.rarity === 'UR').length;
  const ssrCount = results.filter((r) => r.rarity === 'SSR').length;
  const srCount = results.filter((r) => r.rarity === 'SR').length;

  if (isSingle) {
    if (urCount >= 1) return { grade: 'EX', tag: '单抽出虹', title: '单抽出奇迹！一发入魂 671B UR！', color: '#E879F9', stamp: '单抽奇迹' };
    if (ssrCount >= 1) return { grade: 'S+', tag: '单抽出金', title: '一发入魂 SSR！这波炼丹血赚不亏', color: '#FACC15', stamp: '单抽出金' };
    if (srCount >= 1) return { grade: 'A', tag: '单抽出紫', title: '紫气东来！国产海外中坚直接收编', color: '#A78BFA', stamp: '单抽出紫' };
    return { grade: 'B', tag: '单抽蓝光', title: '小试牛刀！算力保底正在稳步推进', color: '#38BDF8', stamp: '蓄力垫刀' };
  }

  if (urCount >= 2) return { grade: 'EX', tag: '奇点欧皇', title: '双虹降临！H100 集群为你超频', color: '#E879F9', stamp: '天选炼丹' };
  if (urCount >= 1 && ssrCount >= 1) return { grade: 'SSS', tag: '满血欧皇', title: '虹金同框！671B 满血一次炼成', color: '#FDE047', stamp: '欧气爆表' };
  if (urCount >= 1) return { grade: 'SS', tag: '单虹出货', title: '一发入魂 UR！直接平推闭源神殿', color: '#E879F9', stamp: '虹彩出货' };
  if (ssrCount >= 2) return { grade: 'S+', tag: '双黄蛋', title: '十连双金！疑似手搓 PTX 改了概率', color: '#FACC15', stamp: '鎏金双黄' };
  if (ssrCount >= 1) return { grade: 'S', tag: '鎏金出货', title: '稳稳出金！这波炼丹血赚不亏', color: '#FACC15', stamp: '炼丹成功' };
  if (srCount >= 3) return { grade: 'A', tag: '星紫满载', title: '紫气东来！国产海外中坚全收编', color: '#A78BFA', stamp: '紫气东来' };
  return { grade: 'B', tag: '九蓝一紫', title: '疑似 1.5B 套壳 · 保底正在路上！', color: '#38BDF8', stamp: '429 非酋' };
}

function drawFittedCenterText(ctx, text, cx, y, maxW, baseSize, minSize, family = '"PingFang SC", "Microsoft YaHei", sans-serif', weight = '900') {
  let size = baseSize;
  ctx.font = `${weight} ${size}px ${family}`;
  while (size > minSize && ctx.measureText(text).width > maxW) {
    size -= 1;
    ctx.font = `${weight} ${size}px ${family}`;
  }
  ctx.textAlign = 'center';
  ctx.fillText(text, cx, y);
}

function drawWrappedCenterText(ctx, text, cx, startY, maxW, lineH, maxLines = 3) {
  const chars = [...String(text || '')];
  const lines = [];
  let cur = '';
  for (const ch of chars) {
    const test = cur + ch;
    if (ctx.measureText(test).width > maxW && cur) {
      lines.push(cur);
      cur = ch;
      if (lines.length >= maxLines) break;
    } else {
      cur = test;
    }
  }
  if (cur && lines.length < maxLines) lines.push(cur);
  ctx.textAlign = 'center';
  lines.forEach((ln, i) => ctx.fillText(ln, cx, startY + i * lineH));
  return lines.length;
}

function drawWrappedLeftText(ctx, text, x, startY, maxW, lineH, maxLines = 2) {
  const chars = [...String(text || '')];
  const lines = [];
  let cur = '';
  for (const ch of chars) {
    const test = cur + ch;
    if (ctx.measureText(test).width > maxW && cur) {
      lines.push(cur);
      cur = ch;
      if (lines.length >= maxLines) break;
    } else {
      cur = test;
    }
  }
  if (cur && lines.length < maxLines) lines.push(cur);
  ctx.textAlign = 'left';
  lines.forEach((ln, i) => ctx.fillText(ln, x, startY + i * lineH));
  return lines.length;
}

export function pickDefaultFeaturedIndex(results = []) {
  if (!results.length) return 0;
  let bestIdx = 0;
  const score = (rec) => {
    const ord = RARITY_META[rec?.rarity]?.order || 0;
    const isNew = rec?.isNew ? 1 : 0;
    const isSkin = rec?.card?.kind === 'skin' ? 1 : 0;
    return ord * 100 + isNew * 10 + isSkin;
  };
  results.forEach((r, i) => {
    if (score(r) > score(results[bestIdx])) bestIdx = i;
  });
  return bestIdx;
}

export async function renderGachaPosterDataURL(pullOutcome, profile = {}, gachaState = {}, opts = {}) {
  const W = 750;
  const H = 1260;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  const results = pullOutcome?.results || [];
  const isSingle = results.length === 1;
  const banner = pullOutcome?.banner || GACHA_BANNERS[0];
  const luck = evaluateLuckGrade(results);

  const requestedIdx = opts?.featuredIndex;
  const heroIdx = Number.isInteger(requestedIdx) && requestedIdx >= 0 && requestedIdx < results.length
    ? requestedIdx
    : pickDefaultFeaturedIndex(results);
  const heroRec = results[heroIdx] || { rarity: 'UR', card: GACHA_CARDS.assist_nvidia, newStar: 1, isNew: true, shardsGained: 0 };
  const heroCard = heroRec.card || GACHA_CARDS.assist_nvidia;
  const heroRm = RARITY_META[heroRec.rarity] || RARITY_META.R;
  const heroPal = VFX_PALETTES[heroRec.rarity] || VFX_PALETTES.R;

  const artSlots = [...new Set(['bg-title', heroCard.art, ...results.map((r) => r.card.art || r.card.thumb)])];
  const loadedEntries = await Promise.all(artSlots.map(async (slot) => [slot, await loadArtImage(slot)]));
  const imgs = Object.fromEntries(loadedEntries);

  const heroCy = isSingle ? 380 : 316;

  // 1. Deep Cosmic Art-Print Backdrop tinted by Chosen Hero Rarity
  const bgGrad = ctx.createRadialGradient(W * 0.5, heroCy, 24, W * 0.5, heroCy, H * 0.85);
  bgGrad.addColorStop(0, `${heroPal.c1}3A`);
  bgGrad.addColorStop(0.42, heroPal.bg);
  bgGrad.addColorStop(1, '#030611');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  if (imgs['bg-title']) {
    ctx.save();
    ctx.globalAlpha = 0.14;
    const bg = imgs['bg-title'];
    const sc = Math.max(W / bg.naturalWidth, H / bg.naturalHeight);
    ctx.drawImage(bg, (W - bg.naturalWidth * sc) / 2, 0, bg.naturalWidth * sc, bg.naturalHeight * sc);
    ctx.restore();
  }

  // Volumetric Celestial God-Rays behind Chosen Hero
  ctx.save();
  ctx.translate(W * 0.5, heroCy);
  ctx.globalCompositeOperation = 'lighter';
  const rayCount = heroPal.rays || 14;
  for (let i = 0; i < rayCount; i++) {
    const a = (Math.PI * 2 * i) / rayCount + 0.18;
    const spread = i % 3 === 0 ? 0.095 : 0.045;
    const len = 620;
    const col = heroPal.prism ? `hsl(${(i * 32 + 250) % 360}, 92%, 68%)` : (i % 2 === 0 ? heroPal.c1 : heroPal.c2);
    const rg = ctx.createLinearGradient(0, 0, Math.cos(a) * len, Math.sin(a) * len);
    rg.addColorStop(0, col);
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = i % 2 === 0 ? 0.17 : 0.10;
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a - spread) * len, Math.sin(a - spread) * len);
    ctx.lineTo(Math.cos(a + spread) * len, Math.sin(a + spread) * len);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Scattered Luminous Bokeh Starlight
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 64; i++) {
    const sx = ((i * 197 + 53) % (W - 60)) + 30;
    const sy = ((i * 311 + 89) % (H - 80)) + 40;
    const sr = 1.2 + (i % 4) * 0.9;
    ctx.globalAlpha = 0.22 + (i % 5) * 0.11;
    ctx.fillStyle = heroPal.prism && i % 3 === 0 ? '#F0ABFC' : (i % 2 === 0 ? heroPal.c2 : '#FFFFFF');
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Refined Single Metallic Hairline Frame + Corner Brackets
  ctx.save();
  ctx.strokeStyle = 'rgba(248, 250, 252, 0.16)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(24, 24, W - 48, H - 48);
  ctx.strokeStyle = heroRm.color;
  ctx.lineWidth = 3;
  const br = 22;
  [
    [24, 24, 1, 1],
    [W - 24, 24, -1, 1],
    [24, H - 24, 1, -1],
    [W - 24, H - 24, -1, -1]
  ].forEach(([bx, by, dx, dy]) => {
    ctx.beginPath();
    ctx.moveTo(bx + dx * br, by);
    ctx.lineTo(bx, by);
    ctx.lineTo(bx, by + dy * br);
    ctx.stroke();
  });
  ctx.restore();

  // 2. Top Minimal Editorial Masthead
  ctx.save();
  ctx.fillStyle = '#7DD3FC';
  ctx.font = '900 16px ui-monospace, Menlo, monospace';
  ctx.textAlign = 'left';
  ctx.fillText(isSingle ? 'DEEPWHALE // 算力炼丹单抽战报' : 'DEEPWHALE // 算力炼丹十连战报', 50, 68);

  ctx.fillStyle = '#94A3B8';
  ctx.font = '700 16px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText(banner.name, 50, 96);

  const urC = results.filter((r) => r.rarity === 'UR').length;
  const ssrC = results.filter((r) => r.rarity === 'SSR').length;
  const srC = results.filter((r) => r.rarity === 'SR').length;
  const rC = results.filter((r) => r.rarity === 'R').length;
  const totalShards = results.reduce((sum, r) => sum + (r.shardsGained || 0), 0);

  ctx.textAlign = 'right';
  ctx.fillStyle = luck.color;
  ctx.font = '900 18px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText(isSingle ? `${luck.tag} · ${heroRec.rarity}` : `${luck.tag} · ${luck.grade}`, W - 50, 68);

  ctx.fillStyle = '#CBD5E1';
  ctx.font = '700 15px ui-monospace, Menlo, monospace';
  ctx.fillText(`累计 ${gachaState?.totalPulls || results.length} 抽`, W - 50, 96);
  ctx.restore();

  // 3. Frameless Centerpiece Hero Stage (Chosen Hero!)
  ctx.save();
  const auraR = isSingle ? 255 : 225;
  const rad = ctx.createRadialGradient(W * 0.5, heroCy, 20, W * 0.5, heroCy, auraR);
  rad.addColorStop(0, `${heroCard.accent || heroPal.c1}66`);
  rad.addColorStop(0.55, `${heroPal.c3}22`);
  rad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = rad;
  ctx.beginPath();
  ctx.arc(W * 0.5, heroCy, auraR, 0, Math.PI * 2);
  ctx.fill();

  // Sacred Astrolabe Halo Rings behind Hero
  ctx.strokeStyle = `${heroPal.c1}66`;
  ctx.lineWidth = 2;
  ctx.setLineDash([16, 10]);
  ctx.beginPath();
  ctx.arc(W * 0.5, heroCy, isSingle ? 215 : 184, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = `${heroPal.c2}38`;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(W * 0.5, heroCy, isSingle ? 172 : 146, 0, Math.PI * 2);
  ctx.stroke();

  const featImg = imgs[heroCard.art] || imgs[heroCard.thumb];
  if (featImg && featImg.naturalWidth > 0) {
    const maxW = isSingle ? 560 : 540;
    const maxH = isSingle ? 470 : 405;
    const sc = Math.min(maxW / featImg.naturalWidth, maxH / featImg.naturalHeight);
    const dw = featImg.naturalWidth * sc;
    const dh = featImg.naturalHeight * sc;
    ctx.drawImage(featImg, (W - dw) / 2, heroCy - dh / 2, dw, dh);
  }
  ctx.restore();

  // 4. Hero-Centric Glass Nameplate (Matches Live Scheme A Perspective!)
  const plateX = 46;
  const plateY = isSingle ? 658 : 532;
  const plateW = W - 92;
  const plateH = isSingle ? 250 : 134;

  ctx.save();
  ctx.fillStyle = 'rgba(7, 13, 30, 0.82)';
  ctx.beginPath();
  ctx.roundRect(plateX, plateY, plateW, plateH, 16);
  ctx.fill();
  ctx.strokeStyle = `${heroRm.color}88`;
  ctx.lineWidth = 1.8;
  ctx.stroke();

  // Top rarity hairline bar
  if (heroRec.rarity === 'UR') {
    const topBar = ctx.createLinearGradient(plateX, 0, plateX + plateW, 0);
    topBar.addColorStop(0, '#E879F9');
    topBar.addColorStop(0.5, '#38BDF8');
    topBar.addColorStop(1, '#FEF08A');
    ctx.fillStyle = topBar;
  } else {
    ctx.fillStyle = heroRm.color;
  }
  ctx.fillRect(plateX + 20, plateY, plateW - 40, 3.5);

  // Row 1: [RARITY] Hero Full Name .......... [NEW 皮肤 / ★Star]
  const row1Y = plateY + 46;
  const pillW = heroRm.label.length >= 3 ? 58 : 44;
  ctx.fillStyle = heroRm.color;
  ctx.beginPath();
  ctx.roundRect(plateX + 22, row1Y - 24, pillW, 30, 7);
  ctx.fill();
  ctx.fillStyle = heroRec.rarity === 'SR' ? '#FFFFFF' : '#0F172A';
  ctx.font = '900 16px ui-monospace, Menlo, monospace';
  ctx.textAlign = 'center';
  ctx.fillText(heroRm.label, plateX + 22 + pillW / 2, row1Y - 3);

  const statusTxt = heroRec.isNew
    ? (heroCard.kind === 'skin' ? 'NEW 皮肤' : 'NEW!')
    : `★${heroRec.newStar}${heroRec.shardsGained ? ` · +${heroRec.shardsGained}粉` : ''}`;
  ctx.font = '900 15px "PingFang SC", "Microsoft YaHei", sans-serif';
  const stW = Math.max(76, ctx.measureText(statusTxt).width + 24);
  const stX = plateX + plateW - 22 - stW;
  ctx.fillStyle = heroRec.isNew ? '#F43F5E' : 'rgba(250, 204, 21, 0.16)';
  ctx.beginPath();
  ctx.roundRect(stX, row1Y - 23, stW, 28, 7);
  ctx.fill();
  if (!heroRec.isNew) {
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.55)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }
  ctx.fillStyle = heroRec.isNew ? '#FFFFFF' : '#FEF08A';
  ctx.textAlign = 'center';
  ctx.fillText(statusTxt, stX + stW / 2, row1Y - 4);

  const nameLeft = plateX + 22 + pillW + 14;
  const maxNameW = stX - nameLeft - 14;
  let nameSize = 27;
  ctx.font = `900 ${nameSize}px "PingFang SC", "Microsoft YaHei", sans-serif`;
  while (nameSize > 18 && ctx.measureText(heroCard.name).width > maxNameW) {
    nameSize -= 1;
    ctx.font = `900 ${nameSize}px "PingFang SC", "Microsoft YaHei", sans-serif`;
  }
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'left';
  ctx.fillText(heroCard.name, nameLeft, row1Y);

  // Row 2: Skill name (gold accent) + description
  const skillText = `${heroCard.skillName}：${heroCard.describe(heroRec.newStar)}`;
  ctx.fillStyle = '#E2E8F0';
  ctx.font = '700 17px "PingFang SC", "Microsoft YaHei", sans-serif';
  drawWrappedLeftText(ctx, skillText, plateX + 22, plateY + 84, plateW - 44, 26, isSingle ? 3 : 2);
  ctx.fillStyle = '#FDE047';
  ctx.font = '900 17px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(heroCard.skillName, plateX + 22, plateY + 84);

  if (isSingle && heroCard.quote) {
    ctx.fillStyle = '#94A3B8';
    ctx.font = 'italic 16px "PingFang SC", "Microsoft YaHei", sans-serif';
    drawWrappedLeftText(ctx, heroCard.quote, plateX + 22, plateY + 196, plateW - 44, 24, 2);
  }
  ctx.restore();

  // 5. Lower Showcase: 5x2 Airy Square Emblem Grid (10-Pull, with Selected Hero Highlighted!)
  if (!isSingle) {
    // Crisp Summary Divider Strip
    ctx.save();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(46, 684);
    ctx.lineTo(W - 46, 684);
    ctx.stroke();

    ctx.fillStyle = '#94A3B8';
    ctx.font = '800 16px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('十连出货一览', 46, 709);

    const shardPart = totalShards > 0 ? `   ·   +${totalShards}粉` : '';
    ctx.textAlign = 'right';
    ctx.fillStyle = '#E2E8F0';
    ctx.font = '900 16px ui-monospace, Menlo, monospace';
    ctx.fillText(`UR:${urC}  SSR:${ssrC}  SR:${srC}  R:${rC}${shardPart}`, W - 46, 709);
    ctx.restore();

    // 5x2 Clean Near-Square Luminous Emblem Cards (matching Scheme A!)
    const cols = 5;
    const cardW = 122;
    const cardH = 136;
    const gapX = 14;
    const gapY = 16;
    const startX = (W - (cols * cardW + (cols - 1) * gapX)) / 2;
    const startY = 726;

    results.forEach((rec, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const cx = startX + col * (cardW + gapX);
      const cy = startY + row * (cardH + gapY);
      const rm = RARITY_META[rec.rarity];
      const pal = VFX_PALETTES[rec.rarity] || VFX_PALETTES.R;
      const isSelected = idx === heroIdx;

      ctx.save();
      ctx.beginPath();
      ctx.roundRect(cx, cy, cardW, cardH, 14);
      const cg = ctx.createLinearGradient(cx, cy, cx, cy + cardH);
      cg.addColorStop(0, rec.rarity === 'UR' ? '#2E1065' : (rec.rarity === 'SSR' ? '#422006' : (rec.rarity === 'SR' ? '#241046' : '#101D3A')));
      cg.addColorStop(1, '#070C1D');
      ctx.fillStyle = cg;
      ctx.fill();

      const gw = ctx.createRadialGradient(cx + cardW / 2, cy + cardH * 0.44, 6, cx + cardW / 2, cy + cardH * 0.44, cardW * 0.72);
      gw.addColorStop(0, `${rec.card.accent || rm.color}66`);
      gw.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = gw;
      ctx.fill();

      ctx.clip();

      // Generous Centered Cutout Art (upper-body crop for tall skins, full contain for boss/mob)
      const artImg = imgs[rec.card.art] || imgs[rec.card.thumb];
      if (artImg && artImg.naturalWidth > 0) {
        if (rec.card.kind === 'skin') {
          const sc = Math.max(cardW / artImg.naturalWidth, (cardH * 0.96) / artImg.naturalHeight);
          const dw = artImg.naturalWidth * sc;
          const dh = artImg.naturalHeight * sc;
          ctx.drawImage(artImg, cx + (cardW - dw) / 2, cy + 4, dw, dh);
        } else {
          const maxArtW = cardW * 0.86;
          const maxArtH = cardH * 0.68;
          const sc = Math.min(maxArtW / artImg.naturalWidth, maxArtH / artImg.naturalHeight);
          const dw = artImg.naturalWidth * sc;
          const dh = artImg.naturalHeight * sc;
          ctx.drawImage(artImg, cx + (cardW - dw) / 2, cy + 16 + (maxArtH - dh) / 2, dw, dh);
        }
      }

      // Soft translucent bottom fade (NO harsh black slab)
      const scrim = ctx.createLinearGradient(cx, cy + cardH - 44, cx, cy + cardH);
      scrim.addColorStop(0, 'rgba(5, 9, 22, 0)');
      scrim.addColorStop(1, 'rgba(5, 9, 22, 0.92)');
      ctx.fillStyle = scrim;
      ctx.fillRect(cx, cy + cardH - 44, cardW, 44);

      // Single Clean Auto-Fitted Name (NEVER mid-word chopped!)
      ctx.fillStyle = '#F8FAFC';
      drawFittedCenterText(ctx, rec.card.short, cx + cardW / 2, cy + cardH - 12, cardW - 14, 13, 10.5);

      // Luminous Bottom Rarity Accent Bar
      if (rec.rarity === 'UR') {
        const bgBar = ctx.createLinearGradient(cx, 0, cx + cardW, 0);
        bgBar.addColorStop(0, '#E879F9');
        bgBar.addColorStop(0.5, '#38BDF8');
        bgBar.addColorStop(1, '#FEF08A');
        ctx.fillStyle = bgBar;
      } else {
        ctx.fillStyle = rm.color;
      }
      ctx.fillRect(cx, cy + cardH - 4, cardW, 4);

      // Micro Top-Left Rarity Gem
      const gemW = rm.label.length >= 3 ? 38 : 28;
      ctx.fillStyle = rec.rarity === 'UR' || rec.rarity === 'SSR' ? rm.color : 'rgba(5, 10, 24, 0.86)';
      ctx.beginPath();
      ctx.roundRect(cx + 7, cy + 7, gemW, 18, 5);
      ctx.fill();
      ctx.fillStyle = rec.rarity === 'UR' || rec.rarity === 'SSR' ? '#1E1B4B' : pal.c2;
      ctx.font = '900 11px ui-monospace, Menlo, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(rm.label, cx + 7 + gemW / 2, cy + 20);

      // Crisp Top-Right NEW Badge (only when truly NEW)
      if (rec.isNew) {
        ctx.fillStyle = '#F43F5E';
        ctx.beginPath();
        ctx.roundRect(cx + cardW - 41, cy + 7, 34, 18, 5);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '900 10px ui-monospace, Menlo, monospace';
        ctx.fillText('NEW', cx + cardW - 24, cy + 20);
      }
      ctx.restore();

      // Luminous Outer Border (Bright White Highlight Ring on Chosen Hero Tile!)
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(cx, cy, cardW, cardH, 14);
      if (isSelected) {
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 4;
        ctx.stroke();
        ctx.beginPath();
        ctx.roundRect(cx - 3, cy - 3, cardW + 6, cardH + 6, 17);
        ctx.strokeStyle = `${rec.card.accent || rm.color}AA`;
        ctx.lineWidth = 2;
        ctx.stroke();
      } else {
        ctx.strokeStyle = rec.rarity === 'UR' || rec.rarity === 'SSR' ? rm.color : (rec.rarity === 'SR' ? 'rgba(192,132,252,0.72)' : 'rgba(56,189,248,0.36)');
        ctx.lineWidth = rec.rarity === 'UR' ? 2.8 : (rec.rarity === 'SSR' ? 2.4 : 1.5);
        ctx.stroke();
      }
      ctx.restore();
    });
  }

  // 6. Airy Editorial Footer + Clean Bottom-Right Authenticity Seal (Zero Art Collision!)
  const footTop = 1052;
  ctx.save();
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.24)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(46, footTop);
  ctx.lineTo(W - 46, footTop);
  ctx.stroke();

  const uname = String(profile?.name || '深海大肥鱼').slice(0, 14);
  const uidText = `UID ${String(profile?.uid || 'DW-671000').slice(0, 18)}`;

  ctx.textAlign = 'left';
  ctx.fillStyle = '#FFFFFF';
  let nameSz = 24;
  ctx.font = `900 ${nameSz}px "PingFang SC", "Microsoft YaHei", sans-serif`;
  while (nameSz > 16 && ctx.measureText(uname).width > 290) {
    nameSz -= 1;
    ctx.font = `900 ${nameSz}px "PingFang SC", "Microsoft YaHei", sans-serif`;
  }
  ctx.fillText(uname, 50, footTop + 46, 290);

  const unameW = Math.min(290, ctx.measureText(uname).width);
  const uidX = 50 + unameW + 12;
  const uidMaxW = Math.max(110, 546 - uidX);
  ctx.fillStyle = '#94A3B8';
  ctx.font = '700 15px ui-monospace, Menlo, monospace';
  ctx.fillText(uidText, uidX, footTop + 44, uidMaxW);

  ctx.fillStyle = '#E2E8F0';
  ctx.font = '800 19px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText('《深度拼装：大肥鱼单挑大模型》', 50, footTop + 84);

  ctx.fillStyle = '#7DD3FC';
  ctx.font = '800 14.5px ui-monospace, Menlo, monospace';
  ctx.fillText('#深度拼装  #大肥鱼  #大模型炼丹抽卡  #BilibiliToy', 50, footTop + 116);

  // Tilted Collectible Stamp Seal cleanly anchored in bottom-right footer
  ctx.save();
  ctx.translate(W - 122, footTop + 76);
  ctx.rotate(-0.14);
  ctx.strokeStyle = luck.color;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(-64, -26, 128, 52, 8);
  ctx.stroke();
  ctx.lineWidth = 1;
  ctx.globalAlpha = 0.55;
  ctx.strokeRect(-58, -20, 116, 40);
  ctx.globalAlpha = 1;
  ctx.fillStyle = luck.color;
  ctx.font = '900 22px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(luck.stamp, 0, 8);
  ctx.restore();
  ctx.restore();

  return canvas.toDataURL('image/png');
}

export function getArtUrlForCard(card) {
  if (!card) return '';
  return getArtUrl(card.art || card.thumb);
}


/* =========================================================================
   60FPS CINEMATIC GACHA SUMMON CANVAS VFX ENGINE
   Modes:
   - 'warp': 3D starfield warp + spiraling starlight comets + sacred astrolabe
             + 429 spiderweb glass shatter fakeout -> Gold/Rainbow Supernova burst!
   - 'ambient': lush celestial starfield + rising rarity embers & soft god-rays
                behind the Full-Screen Hero Arrival Showcase & 10-Card Grid!
   ========================================================================= */
const VFX_PALETTES = {
  R:   { c1: '#38BDF8', c2: '#BAE6FD', c3: '#0284C7', bg: '#040B1C', rays: 8,  prism: false },
  SR:  { c1: '#A855F7', c2: '#E9D5FF', c3: '#38BDF8', bg: '#0B0620', rays: 12, prism: false },
  SSR: { c1: '#FACC15', c2: '#FEF9C3', c3: '#FB923C', bg: '#160E04', rays: 16, prism: false },
  UR:  { c1: '#E879F9', c2: '#FEF08A', c3: '#38BDF8', bg: '#12061E', rays: 22, prism: true }
};

export class GachaRitualVFX {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.w = 430;
    this.h = 840;
    this.dpr = 1;
    this.running = false;
    this.rafId = 0;
    this.lastTs = 0;

    this.mode = 'ambient'; // 'warp' | 'ambient'
    this.elapsed = 0;
    this.targetRarity = 'R';
    this.displayRarity = 'R';
    this.isFakeout = false;
    this.fakeoutPhase = 0; // 0 none, 1 blue-429, 2 shattered-override
    this.pullCount = 10;
    this.burstTriggered = false;
    this.onBurst = null;
    this.onComplete = null;
    this.onPhaseText = null;

    this.stars = [];
    this.comets = [];
    this.sparks = [];
    this.shards = [];
    this.cracks = [];
    this.rings = [];
    this.flash = 0;
    this.flashColor = '#FFFFFF';
    this.shake = 0;
  }

  resize() {
    if (!this.canvas) return;
    const rect = this.canvas.getBoundingClientRect();
    const w = Math.max(280, Math.round(rect.width || this.canvas.parentElement?.clientWidth || 430));
    const h = Math.max(460, Math.round(rect.height || this.canvas.parentElement?.clientHeight || 840));
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    if (this.w !== w || this.h !== h || this.canvas.width !== Math.round(w * this.dpr)) {
      this.w = w;
      this.h = h;
      this.canvas.width = Math.round(w * this.dpr);
      this.canvas.height = Math.round(h * this.dpr);
    }
  }

  _initStars() {
    this.stars = [];
    for (let i = 0; i < 110; i++) {
      const ang = Math.random() * Math.PI * 2;
      const dist = 0.08 + Math.random() * 1.15;
      this.stars.push({
        ang,
        dist,
        speed: 0.45 + Math.random() * 1.35,
        size: 0.8 + Math.random() * 2.0,
        hue: Math.random() * 360,
        twinkle: Math.random() * Math.PI * 2
      });
    }
  }

  _initComets(count) {
    this.comets = [];
    const n = count >= 10 ? 10 : 3;
    for (let i = 0; i < n; i++) {
      const startAng = -Math.PI * 0.85 + (i / n) * Math.PI * 2;
      this.comets.push({
        angle: startAng,
        radius: 0.78 + (i % 3) * 0.14,
        angSpeed: 2.8 + (i % 4) * 0.45,
        delay: i * 0.032,
        trail: [],
        hueOffset: (i * 36) % 360
      });
    }
  }

  _spawnCrackAndShards() {
    const cx = this.w * 0.5;
    const cy = this.h * 0.46;
    this.cracks = [];
    const branchCount = 14;
    for (let i = 0; i < branchCount; i++) {
      const baseAng = (Math.PI * 2 * i) / branchCount + (Math.random() - 0.5) * 0.22;
      const pts = [{ x: cx, y: cy }];
      let r = 0;
      let a = baseAng;
      for (let s = 0; s < 6; s++) {
        r += 26 + Math.random() * 52;
        a += (Math.random() - 0.5) * 0.24;
        pts.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r });
      }
      this.cracks.push(pts);
    }

    this.shards = [];
    for (let i = 0; i < 34; i++) {
      const a = Math.random() * Math.PI * 2;
      const dist = 10 + Math.random() * 95;
      const spd = 210 + Math.random() * 440;
      this.shards.push({
        x: cx + Math.cos(a) * dist,
        y: cy + Math.sin(a) * dist,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 40,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 14,
        size: 8 + Math.random() * 18,
        life: 0.95 + Math.random() * 0.4,
        maxLife: 1.25
      });
    }
  }

  _spawnBurstSparks(cx, cy, pal, count = 64) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 120 + Math.random() * 520;
      const col = pal.prism
        ? `hsl(${Math.floor(Math.random() * 360)}, 96%, 72%)`
        : (i % 3 === 0 ? pal.c2 : (i % 2 === 0 ? pal.c1 : pal.c3));
      this.sparks.push({
        x: cx,
        y: cy,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        size: 1.8 + Math.random() * 3.4,
        color: col,
        streak: true,
        life: 0.55 + Math.random() * 0.65,
        maxLife: 1.15
      });
    }
  }

  startWarp({ rarity = 'R', fakeout = false, count = 10, onFakeoutCue = null, onCrackCue = null, onBurst = null, onComplete = null }) {
    this.resize();
    this.mode = 'warp';
    this.elapsed = 0;
    this.targetRarity = rarity;
    this.displayRarity = fakeout ? 'R' : rarity;
    this.isFakeout = Boolean(fakeout);
    this.fakeoutPhase = 0;
    this.pullCount = count;
    this.burstTriggered = false;
    this.completed = false;
    this.onFakeoutCue = onFakeoutCue;
    this.onCrackCue = onCrackCue;
    this.onBurst = onBurst;
    this.onComplete = onComplete;

    this.sparks = [];
    this.shards = [];
    this.cracks = [];
    this.rings = [];
    this.flash = 0.25;
    this.flashColor = '#38BDF8';
    this.shake = 0;
    this._initStars();
    this._initComets(count);

    this._ensureRunning();
  }

  setAmbient(rarity = 'SSR') {
    this.resize();
    this.mode = 'ambient';
    this.displayRarity = rarity;
    this.targetRarity = rarity;
    this.cracks = [];
    this.shards = [];
    this.shake = 0;
    if (!this.stars.length) this._initStars();
    this._ensureRunning();
  }

  pulseAmbient(rarity = 'SSR') {
    this.displayRarity = rarity;
    this.targetRarity = rarity;
    const pal = VFX_PALETTES[rarity] || VFX_PALETTES.R;
    const cx = this.w * 0.5;
    const cy = this.h * 0.36;
    this.flash = rarity === 'UR' ? 0.55 : (rarity === 'SSR' ? 0.42 : 0.22);
    this.flashColor = pal.c2;
    this.rings.push({ x: cx, y: cy, r: 16, maxR: Math.max(this.w, this.h) * 0.68, color: pal.c1, life: 0.52, maxLife: 0.52 });
    this._spawnBurstSparks(cx, cy, pal, rarity === 'UR' ? 54 : (rarity === 'SSR' ? 40 : 20));
  }

  stop() {
    this.running = false;
    cancelAnimationFrame(this.rafId);
    this.rafId = 0;
  }

  _ensureRunning() {
    if (this.running) return;
    this.running = true;
    this.lastTs = performance.now();
    this.rafId = requestAnimationFrame((ts) => this._loop(ts));
  }

  _loop(now) {
    if (!this.running) return;
    const dt = Math.min(0.04, Math.max(0.001, (now - this.lastTs) / 1000));
    this.lastTs = now;
    try {
      this._update(dt);
      this._render();
    } catch (_) {}
    if (this.running) {
      this.rafId = requestAnimationFrame((ts) => this._loop(ts));
    }
  }

  _update(dt) {
    this.elapsed += dt;
    if (this.flash > 0) this.flash = Math.max(0, this.flash - dt * 1.9);
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 36);

    const cx = this.w * 0.5;
    const cy = this.h * 0.46;
    const pal = VFX_PALETTES[this.displayRarity] || VFX_PALETTES.R;

    if (this.mode === 'warp') {
      // Starfield rushes inward during charge, explodes outward after burst!
      const dir = this.burstTriggered ? 1.8 : -0.75;
      for (const s of this.stars) {
        s.dist += s.speed * dir * dt;
        s.twinkle += dt * 4;
        if (s.dist < 0.03) s.dist = 1.15;
        if (s.dist > 1.35) s.dist = 0.06;
      }

      // Spiraling comets converging into singularity center
      const convergeTime = this.isFakeout ? 0.58 : 0.72;
      for (const c of this.comets) {
        const localT = Math.max(0, this.elapsed - c.delay);
        const prog = Math.min(1, localT / convergeTime);
        c.angle += c.angSpeed * (1 + prog * 2.2) * dt;
        const rNorm = Math.max(0, (1 - Math.pow(prog, 1.55)) * 0.85);
        const rx = cx + Math.cos(c.angle) * this.w * 0.56 * rNorm;
        const ry = cy + Math.sin(c.angle) * this.h * 0.34 * rNorm;
        c.x = rx;
        c.y = ry;
        c.alpha = prog >= 1 ? Math.max(0, 1 - (localT - convergeTime) * 6) : Math.min(1, prog * 3);
        c.trail.push({ x: rx, y: ry });
        if (c.trail.length > 14) c.trail.shift();
      }

      // Timeline Choreography
      if (this.isFakeout) {
        if (this.fakeoutPhase === 0 && this.elapsed >= 0.56) {
          this.fakeoutPhase = 1;
          this.displayRarity = 'R';
          this.flash = 0.42;
          this.flashColor = '#38BDF8';
          this.rings.push({ x: cx, y: cy, r: 12, maxR: this.w * 0.65, color: '#38BDF8', life: 0.45, maxLife: 0.45 });
          this.onFakeoutCue?.();
        }
        if (this.fakeoutPhase === 1 && this.elapsed >= 1.12) {
          this.fakeoutPhase = 2;
          this.displayRarity = this.targetRarity;
          const tPal = VFX_PALETTES[this.targetRarity] || VFX_PALETTES.UR;
          this.shake = 18;
          this.flash = 0.88;
          this.flashColor = tPal.c2;
          this._spawnCrackAndShards();
          this._spawnBurstSparks(cx, cy, tPal, 90);
          this.rings.push({ x: cx, y: cy, r: 10, maxR: this.h * 0.72, color: tPal.c1, life: 0.62, maxLife: 0.62 });
          this.rings.push({ x: cx, y: cy, r: 10, maxR: this.h * 0.52, color: tPal.c2, life: 0.48, maxLife: 0.48 });
          this.burstTriggered = true;
          this.onCrackCue?.();
          this.onBurst?.();
        }
        if (!this.completed && this.elapsed >= 1.92) {
          this.completed = true;
          this.onComplete?.();
        }
      } else {
        if (!this.burstTriggered && this.elapsed >= 0.72) {
          this.burstTriggered = true;
          this.displayRarity = this.targetRarity;
          const tPal = VFX_PALETTES[this.targetRarity] || VFX_PALETTES.R;
          this.shake = this.targetRarity === 'UR' ? 14 : (this.targetRarity === 'SSR' ? 10 : 5);
          this.flash = this.targetRarity === 'UR' ? 0.92 : (this.targetRarity === 'SSR' ? 0.78 : 0.46);
          this.flashColor = tPal.c2;
          this._spawnBurstSparks(cx, cy, tPal, this.targetRarity === 'UR' ? 92 : (this.targetRarity === 'SSR' ? 72 : 42));
          this.rings.push({ x: cx, y: cy, r: 12, maxR: this.h * 0.68, color: tPal.c1, life: 0.56, maxLife: 0.56 });
          this.rings.push({ x: cx, y: cy, r: 10, maxR: this.h * 0.46, color: tPal.c2, life: 0.42, maxLife: 0.42 });
          this.onBurst?.();
        }
        if (!this.completed && this.elapsed >= 1.38) {
          this.completed = true;
          this.onComplete?.();
        }
      }
    } else {
      // Gentle ambient drift + rising rarity embers
      for (const s of this.stars) {
        s.twinkle += dt * 2.5;
        s.ang += dt * 0.03 * s.speed;
      }
      if (this.sparks.length < 44 && Math.random() < (this.displayRarity === 'UR' || this.displayRarity === 'SSR' ? 0.48 : 0.24)) {
        const col = pal.prism
          ? `hsl(${Math.floor((this.elapsed * 90 + Math.random() * 140) % 360)}, 95%, 72%)`
          : (Math.random() < 0.4 ? pal.c2 : pal.c1);
        this.sparks.push({
          x: Math.random() * this.w,
          y: this.h + 8,
          vx: (Math.random() - 0.5) * 26,
          vy: -(36 + Math.random() * 64),
          size: 1.4 + Math.random() * 2.4,
          color: col,
          streak: false,
          life: 1.8 + Math.random() * 1.4,
          maxLife: 3.2
        });
      }
    }

    // Update rings, sparks & flying glass shards
    for (let i = this.rings.length - 1; i >= 0; i--) {
      this.rings[i].life -= dt;
      if (this.rings[i].life <= 0) this.rings.splice(i, 1);
    }
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const p = this.sparks[i];
      p.life -= dt;
      if (p.life <= 0) { this.sparks.splice(i, 1); continue; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.streak) { p.vx *= 0.94; p.vy *= 0.94; }
    }
    for (let i = this.shards.length - 1; i >= 0; i--) {
      const sh = this.shards[i];
      sh.life -= dt;
      if (sh.life <= 0) { this.shards.splice(i, 1); continue; }
      sh.x += sh.vx * dt;
      sh.y += sh.vy * dt;
      sh.vy += 420 * dt;
      sh.rot += sh.vrot * dt;
    }
  }

  _render() {
    const ctx = this.ctx;
    const W = this.w;
    const H = this.h;
    const cx = W * 0.5;
    const cy = this.mode === 'warp' ? H * 0.46 : H * 0.34;
    const pal = VFX_PALETTES[this.displayRarity] || VFX_PALETTES.R;

    ctx.save();
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    // Camera shake during shatter/burst
    if (this.shake > 0.3) {
      ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
    }

    // 1. Deep Cosmic Backdrop
    const bgGrad = ctx.createRadialGradient(cx, cy, 18, cx, cy, Math.max(W, H) * 0.85);
    bgGrad.addColorStop(0, `${pal.c1}${this.mode === 'warp' ? '33' : '24'}`);
    bgGrad.addColorStop(0.45, pal.bg);
    bgGrad.addColorStop(1, '#02040B');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(-20, -20, W + 40, H + 40);

    // 2. Rotating Volumetric Celestial God-Rays
    ctx.save();
    ctx.translate(cx, cy);
    ctx.globalCompositeOperation = 'lighter';
    const rayAlpha = this.mode === 'warp'
      ? (this.burstTriggered ? 0.34 : 0.14)
      : (this.displayRarity === 'UR' || this.displayRarity === 'SSR' ? 0.15 : 0.08);
    const rayLen = Math.max(W, H) * 0.85;
    for (let i = 0; i < pal.rays; i++) {
      const a = (Math.PI * 2 * i) / pal.rays + this.elapsed * (i % 2 === 0 ? 0.22 : -0.14);
      const spread = (i % 3 === 0 ? 0.085 : 0.042);
      const col = pal.prism ? `hsl(${(i * 28 + this.elapsed * 85) % 360}, 95%, 68%)` : (i % 2 === 0 ? pal.c1 : pal.c2);
      const rg = ctx.createLinearGradient(0, 0, Math.cos(a) * rayLen, Math.sin(a) * rayLen);
      rg.addColorStop(0, col);
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = rayAlpha * (0.6 + 0.4 * Math.sin(this.elapsed * 3 + i));
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a - spread) * rayLen, Math.sin(a - spread) * rayLen);
      ctx.lineTo(Math.cos(a + spread) * rayLen, Math.sin(a + spread) * rayLen);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // 3. 3D Perspective Warp Stars
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const s of this.stars) {
      const r = s.dist * Math.max(W, H) * 0.62;
      const sx = cx + Math.cos(s.ang) * r;
      const sy = cy + Math.sin(s.ang) * r;
      const tw = 0.45 + 0.55 * Math.sin(s.twinkle);
      ctx.globalAlpha = Math.min(1, tw * (this.mode === 'warp' ? 0.85 : 0.52));
      ctx.strokeStyle = pal.prism ? `hsl(${(s.hue + this.elapsed * 60) % 360}, 92%, 78%)` : pal.c2;
      ctx.fillStyle = ctx.strokeStyle;
      if (this.mode === 'warp') {
        const len = (this.burstTriggered ? 28 : 14) * s.dist;
        ctx.lineWidth = s.size * 0.85;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx - Math.cos(s.ang) * len, sy - Math.sin(s.ang) * len);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(sx, sy, s.size * 0.75, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    // 4. Warp Center Sacred Astrolabe & Spiraling Comets
    if (this.mode === 'warp') {
      // Spiraling Starlight Comets
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const c of this.comets) {
        if (c.alpha <= 0.02 || c.trail.length < 2) continue;
        const cCol = pal.prism ? `hsl(${(c.hueOffset + this.elapsed * 160) % 360}, 95%, 72%)` : pal.c1;
        for (let k = 1; k < c.trail.length; k++) {
          const t0 = c.trail[k - 1];
          const t1 = c.trail[k];
          const frac = k / c.trail.length;
          ctx.strokeStyle = frac > 0.75 ? '#FFFFFF' : cCol;
          ctx.globalAlpha = frac * c.alpha * 0.85;
          ctx.lineWidth = 1.5 + frac * 4.2;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(t0.x, t0.y);
          ctx.lineTo(t1.x, t1.y);
          ctx.stroke();
        }
        // Comet head flare
        const hg = ctx.createRadialGradient(c.x, c.y, 1, c.x, c.y, 16);
        hg.addColorStop(0, '#FFFFFF');
        hg.addColorStop(0.45, cCol);
        hg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.globalAlpha = c.alpha;
        ctx.fillStyle = hg;
        ctx.beginPath();
        ctx.arc(c.x, c.y, 16, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Central Rotating Sacred Astrolabe + Singularity Prism
      ctx.save();
      ctx.translate(cx, cy);
      ctx.globalCompositeOperation = 'lighter';
      const coreScale = this.burstTriggered ? (1.45 + Math.min(1.6, (this.elapsed - 0.7) * 2.2)) : (0.75 + Math.min(0.45, this.elapsed * 0.65));

      // Outer magic mandala rings
      ctx.save();
      ctx.rotate(this.elapsed * 1.45);
      ctx.strokeStyle = pal.c1;
      ctx.globalAlpha = 0.72;
      ctx.lineWidth = 2;
      ctx.setLineDash([16, 8, 4, 8]);
      ctx.beginPath();
      ctx.arc(0, 0, 88 * coreScale, 0, Math.PI * 2);
      ctx.stroke();

      // Inscribed 8-point sacred star polygon
      ctx.setLineDash([]);
      ctx.lineWidth = 1.4;
      ctx.globalAlpha = 0.55;
      for (let sq = 0; sq < 2; sq++) {
        ctx.rotate(Math.PI / 4);
        const s = 54 * coreScale;
        ctx.strokeRect(-s, -s, s * 2, s * 2);
      }
      ctx.restore();

      ctx.save();
      ctx.rotate(-this.elapsed * 2.2);
      ctx.strokeStyle = pal.c2;
      ctx.globalAlpha = 0.8;
      ctx.lineWidth = 1.6;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, 62 * coreScale, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Central prismatic star flare (cross lens flare)
      const flareR = (this.burstTriggered ? 165 : 74) * coreScale;
      const cg = ctx.createRadialGradient(0, 0, 2, 0, 0, flareR);
      cg.addColorStop(0, '#FFFFFF');
      cg.addColorStop(0.28, pal.c2);
      cg.addColorStop(0.62, `${pal.c1}88`);
      cg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.arc(0, 0, flareR, 0, Math.PI * 2);
      ctx.fill();

      // Razor-sharp horizontal + vertical anime star glint
      const glintW = (this.burstTriggered ? W * 0.95 : 150) * coreScale;
      ctx.fillStyle = '#FFFFFF';
      ctx.globalAlpha = this.burstTriggered ? 0.95 : 0.78;
      ctx.beginPath();
      ctx.ellipse(0, 0, glintW * 0.5, 3.2 * coreScale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(0, 0, 3.2 * coreScale, glintW * 0.34, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Spiderweb Glass Shatter Cracks + Tumbling Shards (Fakeout Moment!)
      if (this.cracks.length) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.8;
        ctx.globalAlpha = Math.max(0, 1 - Math.max(0, this.elapsed - 1.12) * 1.4);
        for (const pts of this.cracks) {
          ctx.beginPath();
          pts.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
          ctx.stroke();
        }
        ctx.restore();
      }
      if (this.shards.length) {
        ctx.save();
        for (const sh of this.shards) {
          ctx.save();
          ctx.translate(sh.x, sh.y);
          ctx.rotate(sh.rot);
          ctx.globalAlpha = Math.max(0, sh.life / sh.maxLife);
          ctx.fillStyle = pal.prism ? '#E0F2FE' : pal.c2;
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(0, -sh.size);
          ctx.lineTo(sh.size * 0.65, sh.size * 0.45);
          ctx.lineTo(-sh.size * 0.55, sh.size * 0.7);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
        ctx.restore();
      }
    }

    // 5. Expanding Shockwave Rings & Sparks
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const rg of this.rings) {
      const prog = 1 - rg.life / rg.maxLife;
      const curR = rg.r + (rg.maxR - rg.r) * (1 - Math.pow(1 - prog, 3));
      ctx.strokeStyle = rg.color;
      ctx.globalAlpha = Math.max(0, (1 - prog) * 0.9);
      ctx.lineWidth = 2 + (1 - prog) * 8;
      ctx.beginPath();
      ctx.arc(rg.x, rg.y, curR, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (const p of this.sparks) {
      const a = Math.max(0, Math.min(1, p.life / (p.maxLife * 0.5)));
      ctx.globalAlpha = a;
      ctx.fillStyle = p.color;
      ctx.strokeStyle = p.color;
      if (p.streak) {
        ctx.lineWidth = p.size * 0.85;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * 0.035, p.y - p.vy * 0.035);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    // 6. Full-screen Prism / Gold Flash Wash
    if (this.flash > 0.01) {
      ctx.save();
      ctx.globalAlpha = Math.min(0.85, this.flash);
      ctx.fillStyle = this.flashColor;
      ctx.fillRect(-20, -20, W + 40, H + 40);
      ctx.restore();
    }

    ctx.restore();
  }
}
