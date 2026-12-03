/**
 * 60fps Canvas Action Roguelike & Bullet-Heaven Engine for 《深度拼装：大肥鱼单挑大模型》
 * Features:
 * - 15 Domestic & International LLM Anime Bosses + 12 Mechanically Distinct Cyber-Meme Mobs
 * - 2 Selectable DeepWhale Protagonist Skins (Academy Whale-Rider & Pajama Whale-Cannon)
 * - Dual Trigger Spell Pipeline (<think> Hit-Trigger + MCP Crit-Trigger) + 5 Synergies
 * - STG Core Hitbox Indicator + GRAZE (擦弹) Ult-Charge & Spark System
 * - Clean Editorial Canvas HUD (zero garish screen-border slop) + Dynamic Boss/Battle BGM
 */
import { IMG_CACHE, getSkinDef, normalizeSkinId } from './art.js';
import { audio } from './audio.js';
import { compileWand, detectSynergies } from './spells.js';

const MAX_PROJECTILES = 110;
const MAX_PARTICLES = 180;
const MAX_EFFECTS = 88;
const MAX_FLOATS = 18;

export const EVOLUTION_FORMS = [
  {
    tier: 1,
    minLevel: 1,
    roman: 'I',
    code: 'STAGE I',
    name: '初醒态 · 7B',
    title: 'I阶 · 算力初醒',
    short: 'I阶初醒',
    color: '#38BDF8',
    color2: '#BAE6FD',
    scale: 1.0,
    funnels: 0,
    dmgMult: 1.0,
    fireRateMult: 1.0,
    speedMult: 1.0,
    critAdd: 0,
    bonusPierce: 0,
    ultChargeMult: 1.0,
    ultDmgMult: 1.0,
    ultVfxScale: 1.0,
    ultBeats: 3,
    ultSuffix: '',
    ultUpgradeDesc: '三段标准奥义解放',
    perkSummary: '基础形态 · 标准推理回路'
  },
  {
    tier: 2,
    minLevel: 3,
    roman: 'II',
    code: 'STAGE II',
    name: '超频态 · 32B',
    title: 'II阶 · 思维双翼浮游',
    short: 'II阶浮游',
    color: '#22D3EE',
    color2: '#FDE047',
    scale: 1.04,
    funnels: 2,
    dmgMult: 1.18,
    fireRateMult: 1.0,
    speedMult: 1.05,
    critAdd: 0.06,
    bonusPierce: 0,
    ultChargeMult: 1.08,
    ultDmgMult: 1.15,
    ultVfxScale: 1.12,
    ultBeats: 3,
    ultSuffix: ' · 超频II阶',
    ultUpgradeDesc: '奥义升级：范围 +12% + 首段追加 6 枚追踪浮游星弹',
    perkSummary: '2 枚<think>浮游晶核聚焦激光点射 · 法伤 +18% · 暴击 +6%'
  },
  {
    tier: 3,
    minLevel: 6,
    roman: 'III',
    code: 'STAGE III',
    name: '羽翼态 · 236B',
    title: 'III阶 · MoE 光翼展开',
    short: 'III阶光翼',
    color: '#818CF8',
    color2: '#38BDF8',
    scale: 1.08,
    funnels: 3,
    dmgMult: 1.38,
    fireRateMult: 1.0,
    speedMult: 1.1,
    critAdd: 0.12,
    bonusPierce: 0,
    ultChargeMult: 1.16,
    ultDmgMult: 1.28,
    ultVfxScale: 1.22,
    ultBeats: 3,
    ultSuffix: ' · 翼展III阶',
    ultUpgradeDesc: '奥义升级：范围 +22% + 追加全屏十字裂空光翼斩',
    perkSummary: '展开 MoE 全息光翼 · 3 浮游激光核 + 周期贯穿月牙斩 · 法伤 +38%'
  },
  {
    tier: 4,
    minLevel: 9,
    roman: 'IV',
    code: 'STAGE IV',
    name: '圣环态 · 671B',
    title: 'IV阶 · 满血炽天使圣环',
    short: 'IV阶圣环',
    color: '#F59E0B',
    color2: '#FDE047',
    scale: 1.11,
    funnels: 4,
    dmgMult: 1.62,
    fireRateMult: 1.0,
    speedMult: 1.14,
    critAdd: 0.18,
    bonusPierce: 1,
    ultChargeMult: 1.24,
    ultDmgMult: 1.42,
    ultVfxScale: 1.32,
    ultBeats: 4,
    ultSuffix: ' · 满血IV阶',
    ultUpgradeDesc: '奥义升阶 4 段连击：追加苍穹雷陨天降轰炸 + 觉醒延长至 5.6s',
    perkSummary: '四翼圣环 + 残影 · 4 浮游激光核 · 全弹道穿透 +1 · 擦弹圣雷反击'
  },
  {
    tier: 5,
    minLevel: 12,
    roman: 'V',
    code: 'STAGE V · MAX',
    name: '奇点神格 · R1',
    title: 'V阶 · 终焉开源神格',
    short: 'V阶神格',
    color: '#E879F9',
    color2: '#FDE047',
    scale: 1.14,
    funnels: 5,
    dmgMult: 1.92,
    fireRateMult: 1.0,
    speedMult: 1.18,
    critAdd: 0.24,
    bonusPierce: 1,
    ultChargeMult: 1.34,
    ultDmgMult: 1.62,
    ultVfxScale: 1.44,
    ultBeats: 4,
    ultSuffix: ' · 终焉V阶神格',
    ultUpgradeDesc: '终焉奥义 4 段满血解放：虹光奇点坍缩 + 12向星爆 + 轨道主炮 + 回血',
    perkSummary: '六翼星盘神格 · 5 虹光浮游激光核 · 周期奇点天罚光柱 · 法伤 +92%'
  }
];

export function getEvolutionForm(level = 1) {
  const lv = Math.max(1, Math.floor(level));
  let active = EVOLUTION_FORMS[0];
  for (const f of EVOLUTION_FORMS) {
    if (lv >= f.minLevel) active = f;
  }
  return active;
}

export function getNextEvolutionForm(level = 1) {
  const lv = Math.max(1, Math.floor(level));
  return EVOLUTION_FORMS.find((f) => f.minLevel > lv) || null;
}

const SKIN_ATK_FX = {
  ascend:   { primary: '#FB7185', accent: '#FACC15', aura: 'rgba(251, 113, 133, 0.24)', ringDash: [10, 6], ringSpeed: 2.4 },
  rheostat: { primary: '#22D3EE', accent: '#FDE047', aura: 'rgba(34, 211, 238, 0.24)',  ringDash: [6, 5],  ringSpeed: 3.1 },
  fortune:  { primary: '#FACC15', accent: '#2DD4BF', aura: 'rgba(250, 204, 21, 0.24)',  ringDash: [8, 4],  ringSpeed: 1.8 },
  ptx:      { primary: '#F97316', accent: '#38BDF8', aura: 'rgba(249, 115, 22, 0.24)',  ringDash: [5, 5],  ringSpeed: 3.4 },
  quant:    { primary: '#10B981', accent: '#FACC15', aura: 'rgba(16, 185, 129, 0.24)',  ringDash: [12, 4], ringSpeed: 2.2 },
  busy:     { primary: '#FDE047', accent: '#38BDF8', aura: 'rgba(253, 224, 71, 0.24)',  ringDash: [14, 6], ringSpeed: 3.8 }
};

export const DIFF_PROFILES = {
  easy:      { label: '学院见习', hpMult: 0.72, rateMult: 1.18, spdMult: 0.90, dmgMult: 0.75, scoreMult: 0.8, expMult: 1.0,  waveHeal: 12 },
  normal:    { label: '魔导实战', hpMult: 1.0,  rateMult: 1.0,  spdMult: 1.0,  dmgMult: 1.0,  scoreMult: 1.0, expMult: 1.0,  waveHeal: 0  },
  nightmare: { label: '深渊噩梦', hpMult: 1.48, rateMult: 0.84, spdMult: 1.08, dmgMult: 1.35, scoreMult: 1.5, expMult: 1.18, waveHeal: 0  }
};

export const WAVE_CONFIGS = [
  {
    name: '第 01 关 · 豆包',
    duration: 8.5, rate: 0.76,
    types: ['hallucination', 'hallucination', 'tokenbat', 'tokenbat'],
    boss: { name: '豆包 · 软萌蒸笼娘', short: '豆包', faction: '国产', tag: '软糯连环蒸笼弹', sprite: 'boss-doubao', hp: 5100, style: 'doubao', aura: '#38BDF8', major: false }
  },
  {
    name: '第 02 关 · Kimi',
    duration: 8.8, rate: 0.72,
    types: ['hallucination', 'tokenbat', 'busy', 'oom'],
    boss: { name: 'Kimi · 月之暗面', short: 'Kimi', faction: '国产', tag: '200万字超长卷轴幕墙', sprite: 'boss-kimi', hp: 9200, style: 'kimi', aura: '#94A3B8', major: false }
  },
  {
    name: '第 03 关 · 通义千问',
    duration: 9.0, rate: 0.69,
    types: ['tokenbat', 'ratelimit', 'busy', 'crawler'],
    boss: { name: '通义千问 · Qwen', short: '千问', faction: '国产', tag: '7B/32B/72B 全家桶齐射', sprite: 'boss-qwen', hp: 16000, style: 'qwen', aura: '#A855F7', major: true }
  },
  {
    name: '第 04 关 · 文心一言',
    duration: 9.0, rate: 0.66, cacheRaid: true,
    types: ['hallucination', 'ratelimit', 'oom', 'crawler'],
    boss: { name: '文心一言 · 青花墨韵', short: '文心', faction: '国产', tag: '青花墨韵旋转诗环', sprite: 'boss-ernie', hp: 23500, style: 'ernie', aura: '#2563EB', major: false }
  },
  {
    name: '第 05 关 · 智谱清言',
    duration: 9.2, rate: 0.64,
    types: ['ratelimit', 'busy', 'crawler', 'worm'],
    boss: { name: '智谱清言 · GLM 青鸟', short: '智谱', faction: '国产', tag: '多模态双轨交叉激光', sprite: 'boss-glm', hp: 34000, style: 'glm', aura: '#10B981', major: false }
  },
  {
    name: '第 06 关 · 腾讯混元',
    duration: 9.5, rate: 0.62,
    types: ['ratelimit', 'oom', 'worm', 'busy', 'paywall'],
    boss: { name: '腾讯混元 · 太极双生', short: '混元', faction: '国产', tag: '企鹅浮游炮 × 阴阳太极环', sprite: 'boss-hunyuan', hp: 50000, style: 'hunyuan', aura: '#E2E8F0', major: true }
  },
  {
    name: '第 07 关 · 讯飞星火',
    duration: 9.2, rate: 0.60,
    types: ['tokenbat', 'oom', 'crawler', 'worm', 'paywall'],
    boss: { name: '讯飞星火 · 炽翼声纹', short: '星火', faction: '国产', tag: '高频语音转写声波圈', sprite: 'boss-spark', hp: 70000, style: 'spark', aura: '#F97316', major: false }
  },
  {
    name: '第 08 关 · MiniMax 海螺',
    duration: 9.2, rate: 0.58, cacheRaid: true,
    types: ['busy', 'crawler', 'paywall', 'censor'],
    boss: { name: 'MiniMax · 珊瑚海螺姬', short: '海螺', faction: '国产', tag: '音画气泡陷阱 × 镜像瞬移', sprite: 'boss-hailuo', hp: 96000, style: 'hailuo', aura: '#FB7185', major: false }
  },
  {
    name: '第 09 关 · Llama 羊驼',
    duration: 9.5, rate: 0.57,
    types: ['ratelimit', 'oom', 'paywall', 'quant', 'censor'],
    boss: { name: 'Llama · 开源羊驼骑士', short: 'Llama', faction: '海外', tag: '开源战旗冲锋 × 羊驼突击', sprite: 'boss-llama', hp: 126000, style: 'llama', aura: '#60A5FA', major: true }
  },
  {
    name: '第 10 关 · Mistral 疾风狐',
    duration: 9.0, rate: 0.58,
    types: ['tokenbat', 'crawler', 'censor', 'gradient'],
    boss: { name: 'Mistral · 法式疾风狐', short: 'Mistral', faction: '海外', tag: '极速闪现 × 敏捷风刃连射', sprite: 'boss-mistral', hp: 152000, style: 'mistral', aura: '#F59E0B', major: false }
  },
  {
    name: '第 11 关 · Grok 黑洞辣妹',
    duration: 9.0, rate: 0.60,
    types: ['oom', 'paywall', 'quant', 'gradient'],
    boss: { name: 'Grok · 黑洞机车辣妹', short: 'Grok', faction: '海外', tag: '火箭暴躁冲撞 × 毒舌弹幕雨', sprite: 'boss-grok', hp: 198000, style: 'grok', aura: '#EAB308', major: false }
  },
  {
    name: '第 12 关 · Cursor 代码姬',
    duration: 9.5, rate: 0.58, cacheRaid: true,
    types: ['busy', 'crawler', 'censor', 'paywall', 'quant'],
    boss: { name: 'Cursor · 代码魔导姬', short: 'Cursor', faction: '海外', tag: 'Tab 瞬移 × 全屏 Diff 激光网', sprite: 'boss-cursor', hp: 255000, style: 'cursor', aura: '#22D3EE', major: true }
  },
  {
    name: '第 13 关 · Claude 圣女',
    duration: 9.0, rate: 0.56,
    types: ['ratelimit', 'censor', 'paywall', 'quant', 'gradient'],
    boss: { name: 'Claude · 克劳德圣女', short: 'Claude', faction: '海外', tag: '几何星芒阵 × 优雅拒答护盾', sprite: 'boss-claude', hp: 330000, style: 'claude', aura: '#EA580C', major: false }
  },
  {
    name: '第 14 关 · Gemini 哈吉咪',
    duration: 9.5, rate: 0.54,
    types: ['tokenbat', 'censor', 'paywall', 'quant', 'gradient'],
    boss: { name: 'Gemini · 双子星哈吉咪', short: '哈吉咪', faction: '海外', tag: '1M 星环双生螺旋 × 全屏扫描线', sprite: 'boss-gemini', hp: 425000, style: 'gemini', aura: '#818CF8', major: true }
  },
  {
    name: '第 15 关 · ChatGPT 终焉女帝',
    duration: 10.0, rate: 0.52,
    types: ['ratelimit', 'oom', 'paywall', 'censor', 'quant', 'gradient', 'cuda'],
    boss: { name: 'ChatGPT · 终焉闭源女帝', short: 'ChatGPT', faction: '海外', tag: '4o 魅惑环 → o1 慢思考审判光柱', sprite: 'boss-gpt', hp: 560000, style: 'gpt', aura: '#FDE047', major: true }
  },
  {
    name: '第 16 关 · 英伟达 B200',
    duration: 10.5, rate: 0.50, cacheRaid: true,
    types: ['cuda', 'vram', 'cuda', 'vram', 'paywall', 'censor', 'gradient'],
    boss: { name: '英伟达 · B200 皮衣算力女皇', short: '英伟达', faction: '硬件霸主', tag: '绿厂刀法双旋刃 × NVLink 十字激光网', sprite: 'boss-nvidia', hp: 720000, style: 'nvidia', aura: '#76B900', major: true }
  }
];

export const BOSS_CODEX = WAVE_CONFIGS.map((w, i) => ({
  wave: i + 1,
  ...w.boss
}));

// 12 Mechanically Distinct Cyber-Meme Mobs (tuned to match spell-craft-academy's crisp TTK & EXP flow!)
const MOB_DEFS = {
  hallucination: { label: '幻觉史莱姆', sprite: 'enemy-hallucination', r: 19, hp: 86,  spd: 62,  exp: 6,  score: 48,  barrierDmg: 9,  color: '#67E8F9' },
  tokenbat:      { label: '吞Token蝙蝠', sprite: 'enemy-tokenbat',      r: 17, hp: 66,  spd: 94,  exp: 7,  score: 64,  barrierDmg: 8,  color: '#C084FC' },
  ratelimit:     { label: '429限流盾卫', sprite: 'enemy-ratelimit',     r: 23, hp: 260, spd: 46,  exp: 13, score: 110, barrierDmg: 16, color: '#60A5FA', shieldFront: true },
  busy:          { label: '繁忙加载法师', sprite: 'enemy-busy',          r: 20, hp: 155, spd: 50,  exp: 11, score: 95,  barrierDmg: 11, color: '#93C5FD', ranged: 'telegraph' },
  oom:           { label: 'OOM爆显存小鬼', sprite: 'enemy-oom',          r: 18, hp: 112, spd: 102, exp: 9,  score: 88,  barrierDmg: 15, color: '#FB7185', deathBurst: 4 },
  crawler:       { label: '爬虫机械蛛',   sprite: 'enemy-crawler',       r: 19, hp: 145, spd: 64,  exp: 10, score: 92,  barrierDmg: 10, color: '#22D3EE', wallRunner: true },
  worm:          { label: '上下文截断虫', sprite: 'enemy-worm',          r: 22, hp: 240, spd: 46,  exp: 13, score: 115, barrierDmg: 14, color: '#38BDF8', kbResist: 0.25, dropMine: true },
  cache:         { label: '脏缓存宝箱怪', sprite: 'enemy-cache',         r: 23, hp: 240, spd: 88,  exp: 22, score: 260, barrierDmg: 0,  color: '#FBBF24', treasureRun: true },
  paywall:       { label: '付费墙浮游炮', sprite: 'enemy-paywall',       r: 22, hp: 210, spd: 42,  exp: 14, score: 140, barrierDmg: 13, color: '#F59E0B', turret: true },
  censor:        { label: '审查灯笼幽灵', sprite: 'enemy-censor',        r: 20, hp: 165, spd: 58,  exp: 12, score: 120, barrierDmg: 12, color: '#F43F5E', blinker: true },
  quant:         { label: '4-Bit量化魔像', sprite: 'enemy-quant',        r: 25, hp: 310, spd: 42,  exp: 15, score: 155, barrierDmg: 18, color: '#818CF8', splitHalf: true },
  gradient:      { label: '梯度爆炸飞蛾', sprite: 'enemy-gradient',      r: 21, hp: 185, spd: 54,  exp: 13, score: 135, barrierDmg: 12, color: '#E879F9', deathRing: 8 },
  cuda:          { label: 'CUDA显卡小鬼', sprite: 'enemy-cuda',          r: 20, hp: 235, spd: 86,  exp: 16, score: 170, barrierDmg: 15, color: '#76B900' },
  vram:          { label: 'HBM显存炮台',  sprite: 'enemy-vram',          r: 24, hp: 365, spd: 44,  exp: 18, score: 195, barrierDmg: 17, color: '#84CC16', shieldFront: true }
};

const MOB_LORE = {
  hallucination: { tag: '分裂史莱姆', desc: '看似软萌但极易胡说八道，被击杀时有概率（精英必发）分裂成 2 只迷你幻觉体继续突进。' },
  tokenbat:      { tag: '高速俯冲', desc: '成群高速蛇形俯冲的小型妖精，血量较薄但移动极快，适合用并发/追踪弹幕清场。' },
  ratelimit:     { tag: '可破防前盾', desc: '自带正面「429 限流」蓝色护盾吸收 72% 伤害；打破护盾可触发 BREAK!! 眩晕 1.25 秒，穿透矛与弹射可绕后无视护盾。' },
  busy:          { tag: '延迟轰炸', desc: '停留在中上场吟唱「服务器繁忙」，在主角脚下生成红色预警圆环，1.05 秒后引爆。' },
  oom:           { tag: '亡语四向弹', desc: '高速冲锋自爆怪；被击杀若未处于冰冻减速状态，会向四周溅射 4 枚高危余烬弹幕。' },
  crawler:       { tag: '贴边封路', desc: '沿左右墙壁高速爬行并朝主角斜向发射青色封路激光弹，走位时注意两侧边界。' },
  worm:          { tag: '高抗击退', desc: '身躯沉重拥有 75% 击退抗性，会持续向下钻行并在身后留下定时引爆的算力地雷。' },
  cache:         { tag: '黄金补给怪', desc: '不伤害防线，只会横向快速逃窜；击破必掉全图吸附/超频核/防线热修或黄金词条箱！' },
  paywall:       { tag: '光环炮台', desc: '悬停后场发射三向金扇弹幕，并给周围 120px 内的友军附加 +28% 移速光环，建议优先点杀。' },
  censor:        { tag: '隐身瞬移狙', desc: '周期性进入半透明隐身态躲避直飞弹道，随后横向瞬移并发射高速红色自机狙（RAG 追踪可克制）。' },
  quant:         { tag: '半血一分二', desc: '高血量重装魔像；血量降至 50% 以下时会触发「量化压缩」，分裂出 2 只高速迷你魔像。' },
  gradient:      { tag: '8向环形亡语', desc: '振翅发射高危魔物，被击杀瞬间会向八个方向爆发 8 枚环形弹幕，注意拉开距离或趁奥义消弹。' },
  cuda:          { tag: '绿厂超频突击', desc: '怀抱 RTX 显卡高速折线突进，周期向主角发射双发绿光 CUDA 飞刃，击杀可获得高额经验。' },
  vram:          { tag: '双扇重甲炮台', desc: '自带正面液冷护盾，悬停中上场发射 4 向翡翠显存扇形弹幕，建议用贯穿矛或弹射绕后破盾。' }
};

export const MOB_CODEX = Object.entries(MOB_DEFS).map(([id, def]) => ({
  id,
  ...def,
  ...(MOB_LORE[id] || { tag: '异常魔物', desc: '来自闭源算力深渊的异常实体。' })
}));

export class DeepWhaleBattleEngine {
  constructor(canvas, callbacks) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.cb = callbacks;

    this.w = 420;
    this.h = 760;
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.skin = 'academy';

    this.running = false;
    this.paused = false;
    this.clarityMode = false;
    this.rafId = 0;
    this.lastTs = 0;

    this.keys = new Set();
    this.pointer = { active: false, id: null, lastX: 0, lastY: 0 };

    this._bindInputs();
    this.resize();
  }

  setSkin(skin) {
    this.skin = normalizeSkinId(skin);
  }

  resize() {
    const parent = this.canvas.parentElement;
    const shell = parent?.parentElement;
    // IMPORTANT: read untransformed layout size (clientWidth/clientHeight), NEVER getBoundingClientRect(),
    // because .cabinet-shell applies CSS transform: scale(...) on wide-dp / desktop-mode mobile portrait views!
    const layoutW = (parent && parent.clientWidth > 0)
      ? parent.clientWidth
      : ((shell && shell.clientWidth > 0) ? shell.clientWidth : window.innerWidth);
    const layoutH = (parent && parent.clientHeight > 0)
      ? parent.clientHeight
      : ((shell && shell.clientHeight > 0) ? shell.clientHeight : window.innerHeight);

    this.w = Math.max(320, Math.round(layoutW));
    this.h = Math.max(540, Math.round(layoutH));

    // Keep backing buffer razor-sharp even when ancestor .cabinet-shell is CSS-scaled up
    const visualRect = parent && parent.clientWidth > 0 ? parent.getBoundingClientRect() : null;
    const cssScale = visualRect && visualRect.width > 0 ? (visualRect.width / this.w) : 1;
    this.dpr = Math.min(2.5, Math.max(1, (window.devicePixelRatio || 1) * cssScale));

    this.canvas.width = Math.round(this.w * this.dpr);
    this.canvas.height = Math.round(this.h * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.barrierY = this.h - 106;
    if (this.player) {
      this.player.x = this._clampX(this.player.x);
      this.player.y = this._clampY(this.player.y);
    }
    if (this.activeBoss && !this.activeBoss.dead) {
      this.activeBoss.targetY = this._bossSafeTargetY();
    }
  }

  _hudBottomY() {
    const hudEl = this.canvas.parentElement?.querySelector('.battle-hud');
    return hudEl && hudEl.offsetHeight > 0 ? (hudEl.offsetTop + hudEl.offsetHeight) : 112;
  }

  _bossSafeTargetY() {
    // Measure untransformed top HUD height if visible so Boss clears notches + Boss HP bar cleanly
    const minSafe = Math.max(218, this._hudBottomY() + 100);
    return Math.max(minSafe, Math.min(Math.round(this.h * 0.275), Math.round(this.h * 0.34)));
  }

  _getCastRange() {
    const base = Math.max(540, Math.round(this.h * 0.8));
    return this.feverTimer > 0 ? Math.round(base * 1.15) : base;
  }

  _clearActiveInputs() {
    if (this.pointer?.active && this.pointer.id != null && this.canvas?.releasePointerCapture) {
      try {
        if (this.canvas.hasPointerCapture?.(this.pointer.id)) {
          this.canvas.releasePointerCapture(this.pointer.id);
        }
      } catch (_) {}
    }
    if (this.pointer) {
      this.pointer.active = false;
      this.pointer.id = null;
    }
    this.keys?.clear();
  }

  _bindInputs() {
    this._onResize = () => this.resize();
    window.addEventListener('resize', this._onResize);

    this._onBlur = () => this._clearActiveInputs();
    this._onVisibility = () => {
      if (document.hidden) {
        this._clearActiveInputs();
        if (this.running && !this.paused && !this.defeatSeq && !this.victorySeq) {
          this.cb.onAutoPause?.();
        }
      }
    };
    window.addEventListener('blur', this._onBlur);
    document.addEventListener('visibilitychange', this._onVisibility);

    this._onKeyDown = (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(e.code)) {
        this.keys.add(e.code);
      }
      if (e.code === 'Space' && this.running && !this.paused) {
        e.preventDefault();
        this.triggerUltimate();
      }
    };
    this._onKeyUp = (e) => this.keys.delete(e.code);
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);

    this.canvas.addEventListener('pointerdown', (e) => {
      if (!this.running || this.paused) return;
      e.preventDefault();
      const r = this.canvas.getBoundingClientRect();
      this.pointer.active = true;
      this.pointer.id = e.pointerId;
      this.pointer.lastX = (e.clientX - r.left) * (this.w / Math.max(1, r.width));
      this.pointer.lastY = (e.clientY - r.top) * (this.h / Math.max(1, r.height));
      if (this.canvas.setPointerCapture) {
        try { this.canvas.setPointerCapture(e.pointerId); } catch (_) {}
      }
    });

    this.canvas.addEventListener('pointermove', (e) => {
      if (!this.pointer.active || e.pointerId !== this.pointer.id || !this.running || this.paused) return;
      const r = this.canvas.getBoundingClientRect();
      const nx = (e.clientX - r.left) * (this.w / Math.max(1, r.width));
      const ny = (e.clientY - r.top) * (this.h / Math.max(1, r.height));
      const dx = nx - this.pointer.lastX;
      const dy = ny - this.pointer.lastY;
      this.pointer.lastX = nx;
      this.pointer.lastY = ny;
      if (this.player) {
        this.player.x = this._clampX(this.player.x + dx * 1.15);
        this.player.y = this._clampY(this.player.y + dy * 1.15);
        this.player.tilt = Math.max(-0.24, Math.min(0.24, dx * 0.025));
      }
    });

    const stopPtr = (e) => {
      if (e.pointerId === this.pointer.id) {
        this.pointer.active = false;
        this.pointer.id = null;
      }
    };
    this.canvas.addEventListener('pointerup', stopPtr);
    this.canvas.addEventListener('pointercancel', stopPtr);
    this.canvas.addEventListener('lostpointercapture', stopPtr);
  }

  _clampX(x) { return Math.max(26, Math.min(this.w - 26, x)); }
  _clampY(y) { return Math.max(Math.round(this.h * 0.34), Math.min(this.barrierY - 26, y)); }

  startNewRun(initialSlots, difficulty = 'normal', skin = this.skin, combatLoadout = null) {
    this.resize();
    this.skin = normalizeSkinId(skin);
    this.loadout = combatLoadout || null;
    const L = this.loadout || {};
    this.running = true;
    this.paused = false;
    this.endless = false;
    this._clearActiveInputs();
    this.diffKey = DIFF_PROFILES[difficulty] ? difficulty : 'normal';
    this.diff = DIFF_PROFILES[this.diffKey];

    this.barrierMaxHp = 100 + (L.maxHpAdd || 0);
    this.barrierHp = this.barrierMaxHp;
    this.barrierY = this.h - 106;

    this.player = {
      x: this.w / 2,
      y: this.barrierY - 56,
      radius: 13,
      speed: Math.round(292 * (1 + (L.speedAdd || 0))),
      tilt: 0,
      iFrames: 0,
      castFlash: 0,
      castRecoil: 0,
      magnetR: Math.round(134 * (1 + (L.magnetAdd || 0))),
      damageMult: 1 + (L.dmgAdd || 0),
      critDmgMult: 1.85 + (L.critDmgAdd || 0),
      ultChargeMult: 1.0 + (L.ultChargeAdd || 0)
    };

    this.level = 1;
    this.formTier = 1;
    this.pendingEvoBurst = 0;
    this.evoFlashTimer = 0;
    this.funnelCastCount = 0;
    this.wingPulseCount = 0;
    this.grazeCounterBurst = 0;
    this.afterimages = [];
    this.afterimageCooldown = 0;
    this.exp = 0;
    this.expNext = 130;
    this.ultCharge = Math.min(95, 10 + (L.startUltAdd || 0));
    this.cotUltCooldown = 0;
    this.score = 0;
    this.kills = 0;
    this.killPickupCounter = 0;
    this.bossesSlain = 0;
    this.grazeCount = 0;
    this.peakDps = 0;
    this.dpsSamples = [];
    this.defeatedBossSprites = new Set();
    this.alreadySettledVictory = false;
    this.settledBaseWave = 0;
    this.settledBossesSlain = 0;
    this.settledGrazeCount = 0;
    this.settledDefeatedBosses = new Set();

    // Gacha Assist & In-run Ticket State
    this.gachaTicketsFound = 0;
    this.bonusGachaTokens = 0;
    this.assistTimer = 2.0;
    this.assistShieldReady = L.assist?.id === 'assist_claude';
    this.assistShieldCd = 0;
    this.assistGrazeCount = 0;
    this.assistCastCount = 0;
    this.assistBark = null;
    this.assistOrbitAngle = 0;
    this.assistPos = { x: this.player.x - 46, y: this.player.y - 8 };
    this.assistTilt = 0;
    this.assistProcFlash = 0;

    // Wave 9+ Computing Shield Matrix (zero early-game bloat; late-game defense loop!)
    this.shieldCount = 0;
    this.shieldGenLv = 0;
    this.shieldKillProgress = 0;
    this.shieldGrazeProgress = 0;
    this.shieldProcCd = 0;
    this.shieldUnlockAnnounced = false;
    this.lastHealDropAt = -99;
    this.lastShieldDropAt = -99;
    this.overflowDmgStacks = 0;

    this.wave = 1;
    this.waveElapsed = 0;
    this.totalTime = 0;
    this.spawnTimer = 0.25;
    this.cacheRaidSpawned = false;
    this.castCount = 0;
    this.movingBoost = 0;
    this.synergies = new Set();

    this.feverTimer = 0;
    this.feverCooldown = 0;
    this.awakeningTimer = 0;
    this.cutinTimer = 0;
    this.resumeGraceTimer = 0;
    this.bossSpawnedForWave = false;
    this.activeBoss = null;

    this.enemies = [];
    this.projectiles = [];
    this.enemyBullets = [];
    this.gems = [];
    this.pickups = [];
    this.particles = [];
    this.effects = [];
    this.beams = [];
    this.telegraphs = [];
    this.floats = [];

    this.camX = 0;
    this.camY = 0;
    this.camVx = 0;
    this.camVy = 0;
    this.camZoom = 1;
    this.camZoomTarget = 1;
    this.rumble = 0;
    this.shakeCooldown = 0;
    this.hitstop = 0;
    this.hitstopCooldown = 0;
    this.timeScale = 1;
    this.defeatSeq = null;
    this.victorySeq = null;
    this.lastHitSource = '敌方弹幕突破防线';
    this.screenFlash = 0;
    this.screenFlashColor = '#38BDF8';
    this.barrierFlash = 0;
    this.ultDomain = null;
    this.ultSequence = null;
    this.combo = 0;
    this.comboTimer = 0;
    this.comboPop = 0;
    this.hudTick = 0;

    this.updateWand(initialSlots);
    this._announceWave(1);
    audio.setBgmMuffled(false);
    audio.setBgmMode('battle');

    this._spawnFormation('hallucination', 'v');
    this._spawnEnemy('tokenbat');

    this.lastTs = performance.now();
    cancelAnimationFrame(this.rafId);
    this.rafId = requestAnimationFrame((ts) => this._loop(ts));
  }

  enterEndlessMode() {
    this.alreadySettledVictory = true;
    this.settledBaseWave = this.wave;
    this.settledBossesSlain = this.bossesSlain;
    this.settledGrazeCount = this.grazeCount;
    this.settledDefeatedBosses = new Set(this.defeatedBossSprites);
    this.gachaTicketsFound = 0;
    this.bonusGachaTokens = 0;
    this.victorySeq = null;
    this.defeatSeq = null;
    this.endless = true;
    this.running = true;
    this.paused = false;
    this._clearActiveInputs();
    this.wave = WAVE_CONFIGS.length + 1;
    this.waveElapsed = 0;
    this.bossSpawnedForWave = false;
    this.activeBoss = null;
    this.cacheRaidSpawned = false;
    this.barrierHp = Math.min(this.barrierMaxHp, this.barrierHp + 40);
    if (this.player) this.player.iFrames = Math.max(this.player.iFrames || 0, 1.2);
    this._announceWave(this.wave);
    audio.setBgmMuffled(false);
    audio.setBgmMode('battle');
    this.lastTs = performance.now();
    cancelAnimationFrame(this.rafId);
    this.rafId = requestAnimationFrame((ts) => this._loop(ts));
  }

  updateWand(slots) {
    this.compiled = compileWand(slots);
    const synList = detectSynergies(slots);
    this.synergies = new Set(synList.map((s) => s.id));
    this.cb.onWandCompiled?.(this.compiled, synList);
  }

  applyRelic(relicId) {
    if (!this.player) return;
    if (relicId === 'heal') {
      this.barrierMaxHp += 15;
      this.barrierHp = Math.min(this.barrierMaxHp, this.barrierHp + 35);
    } else if (relicId === 'magnet') {
      this.player.magnetR = Math.min(340, this.player.magnetR * 1.75);
      this.player.critDmgMult += 0.25;
    } else if (relicId === 'haste') {
      this.player.speed = Math.min(430, this.player.speed * 1.22);
      const overflowBonus = (this.overflowDmgStacks || 0) * 0.03;
      this.player.damageMult = Math.min(1.85 + overflowBonus, this.player.damageMult * 1.18);
    } else if (relicId === 'ult') {
      this.player.ultChargeMult = Math.min(1.85, this.player.ultChargeMult * 1.25);
      this.ultCharge = Math.min(100, this.ultCharge + 30);
    } else if (relicId === 'shield_gen') {
      this.shieldGenLv = Math.min(3, (this.shieldGenLv || 0) + 1);
      this._grantShield(2, `防火墙 Lv.${this.shieldGenLv} · 护盾`, '#22D3EE');
    }
  }

  applyOverflowSupply(label = '满星算力补给') {
    if (!this.player) return { dmgAdded: false, stacks: 0, maxStacks: 10, hp: 0, ult: 0, tokens: 0 };
    const maxStacks = 10;
    let dmgAdded = false;
    if ((this.overflowDmgStacks || 0) < maxStacks) {
      this.overflowDmgStacks = (this.overflowDmgStacks || 0) + 1;
      this.player.damageMult += 0.03;
      dmgAdded = true;
    }
    this.barrierHp = Math.min(this.barrierMaxHp, this.barrierHp + 10);
    this._addUltCharge(25, true);
    this.bonusGachaTokens = (this.bonusGachaTokens || 0) + 50;
    this._pushEffect({ type: 'shockwave', x: this.player.x, y: this.player.y, maxR: 88, color: '#FDE047', color2: '#38BDF8', life: 0.36, maxLife: 0.36 });
    this._spawnBurst(this.player.x, this.player.y, '#FDE047', 14, true);
    audio.pickup();
    if (this.floats.length < MAX_FLOATS) {
      const txt = dmgAdded
        ? `${label} · 全伤+3% 奥义+25% +50算力`
        : `${label} · 回血+10 奥义+25% +50算力`;
      this.floats.push({ x: this.player.x, y: this.player.y - 38, text: txt, color: '#FDE047', size: 12.5, crit: true, life: 1.05, maxLife: 1.05 });
    }
    return { dmgAdded, stacks: this.overflowDmgStacks, maxStacks, hp: 10, ult: 25, tokens: 50 };
  }

  _getMaxShields() {
    if (this.wave < 9 && (this.shieldGenLv || 0) <= 0 && (this.shieldCount || 0) <= 0) return 0;
    if (this.diffKey === 'nightmare') return 2;
    return (this.shieldGenLv || 0) > 0 ? 3 : 2;
  }

  _getShieldKillReq() {
    const lv = Math.max(1, Math.min(3, this.shieldGenLv || 1));
    const base = [35, 26, 20][lv - 1];
    return this.diffKey === 'nightmare' ? Math.round(base * 1.25) : base;
  }

  _getShieldGrazeReq() {
    return this.diffKey === 'nightmare' ? 28 : 22;
  }

  _grantShield(amount = 1, label = '算力护盾 +1', color = '#22D3EE') {
    const maxS = this._getMaxShields();
    if (maxS <= 0 || !this.player) return false;
    const prev = this.shieldCount || 0;
    this.shieldCount = Math.min(maxS, prev + Math.max(1, amount));
    const added = this.shieldCount - prev;
    if (added > 0) {
      this._pushEffect({ type: 'shockwave', x: this.player.x, y: this.player.y, maxR: 72, color, color2: '#E0F2FE', life: 0.34, maxLife: 0.34 });
      if (this.floats.length < MAX_FLOATS) {
        this.floats.push({ x: this.player.x, y: this.player.y - 36, text: `${label} (${this.shieldCount}/${maxS})`, color, size: 13, crit: true, life: 0.85, maxLife: 0.85 });
      }
      audio.pickup();
      return true;
    }
    // Overflow when already at max shields: convert to HP heal + mini bullet clear wave
    this.barrierHp = Math.min(this.barrierMaxHp, this.barrierHp + 12);
    const clearR = 78;
    for (let i = this.enemyBullets.length - 1; i >= 0; i--) {
      const b = this.enemyBullets[i];
      if (Math.hypot(b.x - this.player.x, b.y - this.player.y) <= clearR) {
        this._spawnBurst(b.x, b.y, '#34D399', 2, false);
        this.enemyBullets.splice(i, 1);
      }
    }
    this._pushEffect({ type: 'shockwave', x: this.player.x, y: this.player.y, maxR: clearR, color: '#34D399', color2: '#A7F3D0', life: 0.3, maxLife: 0.3 });
    if (this.floats.length < MAX_FLOATS) {
      this.floats.push({ x: this.player.x, y: this.player.y - 36, text: '满盾转换 +12 HP', color: '#34D399', size: 12.5, crit: false, life: 0.78, maxLife: 0.78 });
    }
    audio.pickup();
    return false;
  }

  getForm() {
    return getEvolutionForm(this.level || 1);
  }

  _triggerEvolutionBurst(tier) {
    if (!this.player) return;
    const form = EVOLUTION_FORMS[Math.max(0, Math.min(EVOLUTION_FORMS.length - 1, tier - 1))];
    this.evoFlashTimer = 1.65;
    this.screenFlash = 0.36;
    this.screenFlashColor = form.color;
    this._addShake(6.5 + tier * 1.1, true, 0, -1);
    this._addHitstop(0.032, true);
    audio.evolve?.(tier);
    this.player.iFrames = Math.max(this.player.iFrames, 1.5);

    // Clear enemy bullets in wide evolution radius and turn them into EXP!
    const clearR = 140 + tier * 35;
    for (let i = this.enemyBullets.length - 1; i >= 0; i--) {
      const b = this.enemyBullets[i];
      if (Math.hypot(b.x - this.player.x, b.y - this.player.y) <= clearR) {
        this._spawnBurst(b.x, b.y, form.color2, 3, true);
        this.enemyBullets.splice(i, 1);
      }
    }

    this._pushEffect({
      type: 'evo_ascend',
      x: this.player.x,
      y: this.player.y,
      maxR: 130 + tier * 24,
      tier,
      color: form.color,
      color2: form.color2,
      life: 0.92,
      maxLife: 0.92,
      isUltimate: true
    });
    this._pushEffect({
      type: 'shockwave',
      x: this.player.x,
      y: this.player.y,
      maxR: 165 + tier * 28,
      color: form.color,
      color2: form.color2,
      life: 0.52,
      maxLife: 0.52,
      isUltimate: true
    });
    this._spawnBurst(this.player.x, this.player.y, form.color, 18 + tier * 4, true);
    this._spawnBurst(this.player.x, this.player.y, form.color2, 10 + tier * 2, true);

    if (this.floats.length < MAX_FLOATS) {
      this.floats.push({
        x: this.player.x,
        y: this.player.y - 46,
        vy: -34,
        text: `✦ ${form.title} ✦`,
        color: form.color2,
        size: 16,
        crit: true,
        life: 1.15,
        maxLife: 1.15
      });
    }
    this.cb.onWaveBanner?.(`EVOLUTION // ${form.code}`, `${form.title} · 奥义特效同步升阶`);
  }

  _addUltCharge(baseAmount, ignoreAwakening = false) {
    if (!this.player || this.ultSequence) return;
    const form = this.getForm();
    const awakeDamp = !ignoreAwakening && this.awakeningTimer > 2.5 ? 0.35 : 1;
    const gain = baseAmount * this.player.ultChargeMult * form.ultChargeMult * awakeDamp;
    this.ultCharge = Math.min(100, this.ultCharge + gain);
  }

  setPaused(flag) {
    const nextPaused = Boolean(flag);
    if (nextPaused && (this.defeatSeq || this.victorySeq)) return;
    const resuming = this.paused && !nextPaused;
    this.paused = nextPaused;
    if (this.paused) this._clearActiveInputs();
    audio.setBgmMuffled(this.paused);
    if (!this.paused) {
      this.lastTs = performance.now();
      if (resuming && this.running && this.player && !this.defeatSeq && !this.victorySeq) {
        this.player.iFrames = Math.max(this.player.iFrames, 0.75);
        this.resumeGraceTimer = 0.45;
        if (this.cutinTimer <= 0) this.timeScale = 0.25;
        // Clear point-blank bullets within 110px of protagonist so resuming never causes cheap hits
        const px = this.player.x;
        const py = this.player.y;
        for (let i = this.enemyBullets.length - 1; i >= 0; i--) {
          const b = this.enemyBullets[i];
          if (Math.hypot(b.x - px, b.y - py) <= 110) {
            this._spawnBurst(b.x, b.y, '#38BDF8', 3, false);
            this.enemyBullets.splice(i, 1);
          }
        }
        this._pushEffect({ type: 'shockwave', x: px, y: py, maxR: 110, color: '#38BDF8', color2: '#FDE047', life: 0.36, maxLife: 0.36 });
        if (this.pendingEvoBurst > 0) {
          const evoTier = this.pendingEvoBurst;
          this.pendingEvoBurst = 0;
          this._triggerEvolutionBurst(evoTier);
        }
      }
    }
  }

  toggleClarityMode() {
    this.clarityMode = !this.clarityMode;
    return this.clarityMode;
  }

  stop() {
    this.running = false;
    this.paused = false;
    this._clearActiveInputs();
    cancelAnimationFrame(this.rafId);
    audio.setBgmMuffled(false);
  }

  _getUltimateTheme() {
    const sk = getSkinDef(this.skin);
    const form = this.getForm();
    const baseTag = form.tier > 1 ? `${sk.ultTag} · ${form.roman}阶` : sk.ultTag;
    const fx = SKIN_ATK_FX[this.skin];
    const c1 = fx ? fx.primary : (sk.accent || '#38BDF8');
    const c2 = fx ? fx.accent : '#FDE047';
    const tierMeta = {
      tier: form.tier,
      tierRoman: form.roman,
      tierCode: form.code,
      formColor: form.color,
      formColor2: form.color2,
      vfxScale: form.ultVfxScale,
      beats: form.ultBeats
    };
    if (this.synergies.has('compute_thunder')) {
      return {
        ...tierMeta,
        id: 'thunder',
        skin: this.skin,
        badge: baseTag,
        title: `${sk.thunderTitle}${form.ultSuffix}`,
        shortName: sk.ultShort || '千亿算力天罚',
        desc: form.tier > 1 ? form.ultUpgradeDesc : '消弹化晶 · 专属觉醒技 + 千亿算力天罚共振',
        color: c1,
        color2: c2
      };
    }
    if (this.synergies.has('liquid_melt')) {
      return {
        ...tierMeta,
        id: 'melt',
        skin: this.skin,
        badge: baseTag,
        title: `${sk.meltTitle || '液冷超频 · 冰火相变核爆'}${form.ultSuffix}`,
        shortName: sk.ultShort || '液冷相变核爆',
        desc: form.tier > 1 ? form.ultUpgradeDesc : '消弹化晶 · 专属觉醒技 + 液冷相变冻结共振',
        color: c1,
        color2: c2
      };
    }
    if (this.synergies.has('cot_engine') || this.synergies.has('overclock_crit')) {
      return {
        ...tierMeta,
        id: 'prism',
        skin: this.skin,
        badge: baseTag,
        title: `${sk.prismTitle || '满血 671B · 无限思维审判'}${form.ultSuffix}`,
        shortName: sk.ultShort || '满血思维审判',
        desc: form.tier > 1 ? form.ultUpgradeDesc : '消弹化晶 · 专属觉醒技 + 满血思维矩阵共振',
        color: c1,
        color2: c2
      };
    }
    return {
      ...tierMeta,
      id: 'skin',
      skin: this.skin,
      badge: baseTag,
      title: `${sk.ultTitle}${form.ultSuffix}`,
      shortName: sk.ultShort,
      desc: form.tier > 1 ? form.ultUpgradeDesc : `消弹化晶 · ${sk.short}专属觉醒大招`,
      color: c1,
      color2: c2
    };
  }

  triggerUltimate() {
    if (!this.running || this.paused || this.ultCharge < 100) return false;
    this.ultCharge = 0;
    const form = this.getForm();
    const theme = this._getUltimateTheme();
    audio.ultimate();
    this.cb.onUltimateCutin?.(theme);

    // Gentle non-blinding tint + brief slow-mo for crisp anime Cut-In readability!
    this.screenFlash = Math.min(0.5, 0.34 + (form.tier - 1) * 0.035);
    this.screenFlashColor = form.tier >= 5 ? form.color : theme.color;
    this._addShake(6.5 + (form.tier - 1) * 1.0, true, 0, -1);
    this._addHitstop(0.032, true);
    this.cutinTimer = 1.32;
    this.timeScale = 0.18;
    const awakeDur = form.tier >= 5 ? 6.4 : (form.tier >= 4 ? 5.6 : 4.8);
    this.awakeningTimer = awakeDur;
    const domLife = form.tier >= 4 ? 5.2 : 4.5;
    this.ultDomain = {
      id: theme.id,
      tier: form.tier,
      tierRoman: form.roman,
      shortName: theme.shortName,
      color: form.tier >= 5 ? form.color : theme.color,
      color2: theme.color2,
      elapsed: 0,
      life: domLife,
      maxLife: domLife
    };
    this.player.iFrames = Math.max(this.player.iFrames, form.tier >= 4 ? 2.6 : 2.0);
    if (form.tier >= 5) {
      this.barrierHp = Math.min(this.barrierMaxHp, this.barrierHp + 8);
    }

    // Bullet Cancel -> turn every enemy bullet into magnet EXP crystals!
    for (const b of this.enemyBullets) {
      this._spawnBurst(b.x, b.y, theme.color2, 2, true);
      if (this.gems.length < 150) {
        this.gems.push({ x: b.x, y: b.y, vx: (Math.random() - 0.5) * 80, vy: -40 - Math.random() * 40, val: 2, magnet: true });
      }
    }
    this.enemyBullets.length = 0;
    this.telegraphs.length = 0;
    for (const g of this.gems) g.magnet = true;

    this._pushEffect({ type: 'shockwave', x: this.player.x, y: this.player.y, maxR: this.w * 0.85 * form.ultVfxScale, color: theme.color, color2: theme.color2, life: 0.52, maxLife: 0.52, isUltimate: true });

    const baseDmg = Math.round((220 + this.wave * 95) * this.player.damageMult * form.ultDmgMult);
    this.ultSequence = {
      theme,
      tier: form.tier,
      totalSteps: form.ultBeats,
      baseDmg,
      elapsed: 0,
      step: 0
    };

    // Assist: ChatGPT o1 Judgment Extra Holy Beams on Ultimate!
    if (this.loadout?.assist?.id === 'assist_gpt') {
      const gp = this.loadout.assist.params || {};
      const beamCount = gp.beams || 1;
      const beamDmg = Math.round(baseDmg * 0.72 * (gp.dmgScale || 1));
      const xs = beamCount >= 2 ? [this.w * 0.34, this.w * 0.66] : [this.w * 0.5];
      xs.forEach((bx) => {
        this.beams.push({ x1: bx, y1: 10, x2: bx, y2: this.barrierY, width: 42, color: '#FDE047', life: 0.62, maxLife: 0.62, isRainbow: false });
        for (const e of this.enemies) {
          if (!e || e.dead) continue;
          if (Math.abs(e.x - bx) <= e.r + 48) {
            this._damageEnemy(e, beamDmg, true, '#FDE047', 0, -24, 'o1审判', true);
          }
        }
      });
      this._triggerAssistBark(this.loadout.assist.card.bark, '#FDE047');
    }
    return true;
  }

  _updateUltimateSequence(rawDt) {
    if (this.ultDomain) {
      this.ultDomain.elapsed += rawDt;
      this.ultDomain.life -= rawDt;
      if (this.ultDomain.life <= 0) this.ultDomain = null;
    }
    if (!this.ultSequence) return;
    const seq = this.ultSequence;
    seq.elapsed += rawDt;
    if (seq.step === 0 && seq.elapsed >= 1.35) {
      seq.step = 1;
      this._fireUltWave(seq, 1);
    } else if (seq.step === 1 && seq.elapsed >= 1.82) {
      seq.step = 2;
      this._fireUltWave(seq, 2);
    } else if (seq.totalSteps >= 4 && seq.step === 2 && seq.elapsed >= 2.28) {
      seq.step = 3;
      this._fireUltWave(seq, 3);
    } else if (seq.totalSteps >= 4 && seq.step === 3 && seq.elapsed >= 2.78) {
      seq.step = 4;
      this._fireUltWave(seq, 4);
      this.ultSequence = null;
    } else if (seq.totalSteps < 4 && seq.step === 2 && seq.elapsed >= 2.35) {
      seq.step = 3;
      this._fireUltWave(seq, 3);
      this.ultSequence = null;
    }
  }

  _fireUltWave(seq, step) {
    const { theme, baseDmg, tier = 1, totalSteps = 3 } = seq;
    const isFinisher = step === totalSteps;
    const isOverdriveBeat = totalSteps >= 4 && step === 3;
    const vfxScale = theme.vfxScale || 1;
    const dmg = Math.round(baseDmg * (isFinisher ? 1.55 : isOverdriveBeat ? 1.05 : step === 2 ? 0.92 : 0.78));
    this.enemyBullets.length = 0;
    this.screenFlash = isFinisher ? Math.min(0.55, 0.42 + (tier - 1) * 0.03) : 0.22;
    this.screenFlashColor = isFinisher ? theme.color2 : theme.color;
    this._addShake((isFinisher ? 11.5 : 5.8) * (1 + (tier - 1) * 0.08), true, 0, -1);
    if (isFinisher) {
      this._addHitstop(0.04, true);
      audio.ultimateFinisher();
    } else if (isOverdriveBeat) {
      audio.skyThunder();
      audio.explode();
    } else if (theme.id === 'melt') {
      audio.explode();
    } else if (theme.id === 'prism') {
      audio.cast('r1_beam');
    } else {
      audio.skyThunder();
    }

    const focus = this.activeBoss && !this.activeBoss.dead
      ? { x: this.activeBoss.x, y: this.activeBoss.y }
      : { x: this.w * 0.5, y: this.h * 0.36 };
    const sorted = [...this.enemies].filter((e) => !e.dead && !e.entering).sort((a, b) => (b.isBoss ? 1e9 : b.hp) - (a.isBoss ? 1e9 : a.hp));

    // Extra Tier 4-5 Overdrive Beat (Step 3 of 4): Orbital Judgement (Sky Bolts + Meteors + Mandala)
    if (isOverdriveBeat) {
      const boltCount = tier >= 5 ? 5 : 4;
      for (let k = 0; k < boltCount; k++) {
        const tgt = sorted[k % Math.max(1, sorted.length)];
        const tx = tgt ? tgt.x : this.w * (0.14 + (k / Math.max(1, boltCount - 1)) * 0.72);
        const ty = tgt ? tgt.y : this.h * (0.28 + (k % 2) * 0.14);
        this._pushEffect({ type: 'ult_bolt', x1: tx + (Math.random() - 0.5) * 32, y1: 48, x2: tx, y2: ty, width: Math.round(20 * vfxScale), color: theme.formColor || theme.color, color2: '#FDE047', life: 0.58, maxLife: 0.58, isUltimate: true });
        this._pushEffect({ type: 'shockwave', x: tx, y: ty, maxR: Math.round(92 * vfxScale), color: theme.formColor || theme.color, color2: '#FDE047', life: 0.44, maxLife: 0.44, isUltimate: true });
      }
      for (let m = 0; m < (tier >= 5 ? 3 : 2); m++) {
        const mx = this.w * (0.24 + m * 0.26);
        const my = focus.y + (m - 1) * 38;
        this._pushEffect({ type: 'ult_meteor', x1: mx + 150, y1: my - 230, x2: mx, y2: my, color: theme.formColor || '#F59E0B', color2: '#FDE047', life: 0.56, maxLife: 0.56, isUltimate: true });
      }
      this._pushEffect({ type: 'ult_bloom', x: focus.x, y: focus.y, maxR: Math.round(this.w * 0.72 * vfxScale), color: theme.formColor || theme.color, color2: '#FDE047', life: 0.72, maxLife: 0.72, isUltimate: true });
      this._spawnBurst(focus.x, focus.y, '#FDE047', 22, true);
    } else {
      // Map final beat (step 4 in 4-beat mode) to beat 3 for existing bespoke animations
      const animStep = isFinisher ? 3 : step;
      // 4 Bespoke Multi-Layer Anime Finishers (full Magicraft craft: ult_bloom, ult_rift, ult_bolt, ult_icefield, ult_meteor, ult_supernova!)
      if (theme.id === 'thunder') {
        if (animStep === 1) {
          for (let k = 0; k < 3; k++) {
            const tgt = sorted[k % Math.max(1, sorted.length)];
            const tx = tgt ? tgt.x : this.w * (0.22 + k * 0.28);
            const ty = tgt ? tgt.y : this.h * 0.36;
            this._pushEffect({ type: 'ult_bolt', x1: tx + (Math.random() - 0.5) * 36, y1: 54, x2: tx, y2: ty, width: Math.round(16 * vfxScale), color: '#38BDF8', color2: '#FDE047', life: 0.54, maxLife: 0.54, isUltimate: true });
            this._pushEffect({ type: 'shockwave', x: tx, y: ty, maxR: Math.round(112 * vfxScale), color: '#38BDF8', color2: '#FDE047', life: 0.44, maxLife: 0.44, isUltimate: true });
            this._spawnBurst(tx, ty, '#38BDF8', 16, true);
          }
        } else if (animStep === 2) {
          const nodes = [];
          for (let k = 0; k < 4; k++) {
            const tgt = sorted[k % Math.max(1, sorted.length)];
            const tx = tgt ? tgt.x + (k > sorted.length - 1 ? (k - 1.5) * 44 : 0) : this.w * (0.16 + k * 0.22);
            const ty = tgt ? tgt.y : this.h * (0.28 + (k % 2) * 0.14);
            nodes.push({ x: tx, y: ty });
            this._pushEffect({ type: 'ult_bolt', x1: tx + (Math.random() - 0.5) * 28, y1: 54, x2: tx, y2: ty, width: Math.round(18 * vfxScale), color: '#60A5FA', color2: '#FDE047', life: 0.54, maxLife: 0.54, isUltimate: true });
            this._pushEffect({ type: 'shockwave', x: tx, y: ty, maxR: Math.round(96 * vfxScale), color: '#38BDF8', color2: '#FDE047', life: 0.42, maxLife: 0.42, isUltimate: true });
          }
          for (let i = 0; i < nodes.length - 1; i++) {
            this._pushEffect({ type: 'arc', x1: nodes[i].x, y1: nodes[i].y, x2: nodes[i + 1].x, y2: nodes[i + 1].y, color: '#FDE047', life: 0.48, maxLife: 0.48, isUltimate: true });
          }
        } else {
          this._pushEffect({ type: 'ult_bolt', x1: focus.x, y1: 48, x2: focus.x, y2: focus.y + 26, width: Math.round(34 * vfxScale), color: '#38BDF8', color2: '#FDE047', life: 0.76, maxLife: 0.76, isUltimate: true });
          this.beams.push({ x1: focus.x, y1: 54, x2: focus.x, y2: focus.y + 26, width: Math.round(48 * vfxScale), color: '#38BDF8', life: 0.62, maxLife: 0.62, isUltimate: true });
          this._pushEffect({ type: 'shockwave', x: focus.x, y: focus.y, maxR: Math.round(225 * vfxScale), color: '#38BDF8', color2: '#FDE047', life: 0.6, maxLife: 0.6, isUltimate: true });
          this._pushEffect({ type: 'shockwave', x: focus.x, y: focus.y, maxR: Math.round(145 * vfxScale), color: '#FDE047', color2: '#BAE6FD', life: 0.5, maxLife: 0.5, isUltimate: true });
          for (let k = 0; k < 8; k++) {
            const a = (Math.PI * 2 * k) / 8;
            this._pushEffect({ type: 'arc', x1: focus.x, y1: focus.y, x2: focus.x + Math.cos(a) * 155 * vfxScale, y2: focus.y + Math.sin(a) * 155 * vfxScale, color: '#60A5FA', life: 0.54, maxLife: 0.54, isUltimate: true });
          }
          this._spawnBurst(focus.x, focus.y, '#FDE047', 26, true);
        }
      } else if (theme.id === 'melt') {
        if (animStep === 1) {
          this._pushEffect({ type: 'ult_icefield', x: this.w * 0.5, y: this.h * 0.4, maxR: Math.round(this.w * 0.78 * vfxScale), color: '#22D3EE', color2: '#E0F2FE', life: 0.82, maxLife: 0.82, isUltimate: true });
          for (const e of this.enemies) {
            if (!e.dead && !e.entering) e.chillTimer = Math.max(e.chillTimer || 0, 5.2);
          }
        } else if (animStep === 2) {
          const pts = sorted.slice(0, 5).map((t) => ({ x: t.x, y: t.y }));
          if (!pts.length) pts.push({ x: this.w * 0.25, y: this.h * 0.34 }, { x: this.w * 0.5, y: this.h * 0.42 }, { x: this.w * 0.75, y: this.h * 0.32 });
          for (const pt of pts) {
            this._pushEffect({ type: 'ult_meteor', x1: pt.x + 140, y1: pt.y - 220, x2: pt.x, y2: pt.y, color: '#FB923C', color2: '#FDE047', life: 0.54, maxLife: 0.54, isUltimate: true });
            this._pushEffect({ type: 'firenova', x: pt.x, y: pt.y, maxR: Math.round(122 * vfxScale), color: '#FB923C', color2: '#E879F9', life: 0.48, maxLife: 0.48, isUltimate: true });
            this._spawnBurst(pt.x, pt.y, '#FB923C', 14, true);
          }
        } else {
          this._pushEffect({ type: 'ult_supernova', x: focus.x, y: focus.y, maxR: Math.round(this.w * 0.84 * vfxScale), color: '#FB923C', color2: '#E879F9', life: 0.88, maxLife: 0.88, isUltimate: true });
          this._spawnBurst(focus.x, focus.y, '#FDE047', 28, true);
        }
      } else if (theme.id === 'prism') {
        if (animStep === 1) {
          [this.w * 0.2, this.w * 0.8].forEach((bx) => {
            this.beams.push({ x1: bx, y1: 56, x2: bx, y2: this.barrierY, width: Math.round(38 * vfxScale), color: '#F43F5E', life: 0.56, maxLife: 0.56, isUltimate: true, isRainbow: true });
            this._pushEffect({ type: 'shockwave', x: bx, y: focus.y, maxR: Math.round(112 * vfxScale), color: '#F43F5E', color2: '#38BDF8', life: 0.44, maxLife: 0.44, isUltimate: true });
          });
        } else if (animStep === 2) {
          this.beams.push({ x1: 14, y1: 62, x2: this.w - 14, y2: this.barrierY, width: Math.round(40 * vfxScale), color: '#38BDF8', life: 0.58, maxLife: 0.58, isUltimate: true, isRainbow: true });
          this.beams.push({ x1: this.w - 14, y1: 62, x2: 14, y2: this.barrierY, width: Math.round(40 * vfxScale), color: '#FDE047', life: 0.58, maxLife: 0.58, isUltimate: true, isRainbow: true });
          this._pushEffect({ type: 'shockwave', x: this.w * 0.5, y: this.h * 0.42, maxR: Math.round(155 * vfxScale), color: '#38BDF8', color2: '#FDE047', life: 0.5, maxLife: 0.5, isUltimate: true });
        } else {
          this.beams.push({ x1: focus.x, y1: 54, x2: focus.x, y2: this.barrierY, width: Math.round(68 * vfxScale), color: '#FDE047', life: 0.82, maxLife: 0.82, isUltimate: true, isRainbow: true });
          this._pushEffect({ type: 'ult_supernova', x: focus.x, y: focus.y, maxR: Math.round(225 * vfxScale), color: '#38BDF8', color2: '#F43F5E', life: 0.78, maxLife: 0.78, isUltimate: true });
          this._spawnBurst(focus.x, focus.y, '#FDE047', 28, true);
        }
      } else {
        this._fireSkinUltimateBeat(animStep, theme, focus, sorted, dmg);
      }

      // ===== EVOLUTION TIER ULTIMATE VFX UPGRADES (STAGE II ~ STAGE V) =====
      if (tier >= 2 && step === 1) {
        const extraVolley = tier >= 5 ? 12 : (tier >= 4 ? 10 : (tier >= 3 ? 8 : 6));
        this._spawnUltVolley(extraVolley, dmg, theme.formColor || theme.color2, 9.5 + (tier - 2) * 0.8, 540);
        this._pushEffect({ type: 'shockwave', x: this.player.x, y: this.player.y, maxR: Math.round(145 * vfxScale), color: theme.formColor || '#22D3EE', color2: '#FDE047', life: 0.44, maxLife: 0.44, isUltimate: true });
        if (tier >= 5) {
          [this.w * 0.16, this.w * 0.84].forEach((bx) => {
            this.beams.push({ x1: bx, y1: 52, x2: bx, y2: this.barrierY, width: 32, color: '#E879F9', life: 0.52, maxLife: 0.52, isUltimate: true, isRainbow: true });
          });
        }
      }
      if (tier >= 3 && step === 2) {
        const riftCount = tier >= 5 ? 6 : 2;
        for (let r = 0; r < riftCount; r++) {
          const ang = riftCount === 2 ? (r === 0 ? 0.42 : Math.PI - 0.42) : ((Math.PI * r) / riftCount + 0.12);
          const span = Math.max(this.w, this.h) * 0.58;
          this._pushEffect({
            type: 'ult_rift',
            x1: focus.x - Math.cos(ang) * span, y1: focus.y - Math.sin(ang) * span,
            x2: focus.x + Math.cos(ang) * span, y2: focus.y + Math.sin(ang) * span,
            width: Math.round(20 * vfxScale),
            color: r % 2 === 0 ? (theme.formColor || '#818CF8') : '#38BDF8',
            color2: '#FDE047',
            life: 0.56, maxLife: 0.56, isUltimate: true
          });
        }
      }
      if (tier >= 5 && isFinisher) {
        // STAGE V SINGULARITY FINISHER: Cosmic Prism Singularity + Center Rainbow Orbital Cannon + 12-Ray Starburst!
        this.beams.push({ x1: focus.x, y1: 48, x2: focus.x, y2: this.barrierY, width: 78, color: '#E879F9', life: 0.9, maxLife: 0.9, isUltimate: true, isRainbow: true });
        this._pushEffect({ type: 'ult_singularity', x: focus.x, y: focus.y, maxR: Math.round(this.w * 0.92), color: '#E879F9', color2: '#FDE047', life: 0.96, maxLife: 0.96, isUltimate: true });
        for (let r = 0; r < 6; r++) {
          const ang = (Math.PI * r) / 6;
          const span = Math.max(this.w, this.h) * 0.62;
          this._pushEffect({
            type: 'ult_rift',
            x1: focus.x - Math.cos(ang) * span, y1: focus.y - Math.sin(ang) * span,
            x2: focus.x + Math.cos(ang) * span, y2: focus.y + Math.sin(ang) * span,
            width: 24,
            color: r % 2 === 0 ? '#E879F9' : '#38BDF8',
            color2: '#FDE047',
            life: 0.68, maxLife: 0.68, isUltimate: true
          });
        }
        this._spawnUltVolley(14, dmg, '#E879F9', 11, 560);
        this._spawnBurst(focus.x, focus.y, '#E879F9', 26, true);
        this._spawnBurst(focus.x, focus.y, '#FDE047', 22, true);
      } else if (tier >= 4 && isFinisher) {
        this._pushEffect({ type: 'ult_singularity', x: focus.x, y: focus.y, maxR: Math.round(this.w * 0.78), color: '#F59E0B', color2: '#FDE047', life: 0.82, maxLife: 0.82, isUltimate: true });
      }
    }

    const finTag = theme.shortName || '觉醒';
    const skinDmgMult = theme.skin === 'ascend' ? 1.15 : 1.0;
    const bossCapPct = isFinisher ? (0.13 + (tier - 1) * 0.015) : (0.08 + (tier - 1) * 0.008);
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (!e || e.dead || e.entering) continue;
      if (theme.id === 'melt' || theme.skin === 'busy') e.chillTimer = Math.max(e.chillTimer || 0, 3.6);
      const rawHit = Math.round((e.isBoss ? dmg * 0.65 : dmg) * skinDmgMult);
      const hitDmg = e.isBoss ? Math.min(rawHit, Math.round(e.maxHp * bossCapPct)) : rawHit;
      const label = isFinisher && e.isBoss ? `${finTag}·${theme.tierRoman}阶 ${hitDmg}!!` : null;
      this._damageEnemy(e, hitDmg, true, theme.color2, 0, e.isBoss ? -6 : -24, label, true);
    }
  }

  _spawnUltVolley(count, dmg, color, radius = 9.5, speed = 520) {
    for (let k = 0; k < count; k++) {
      if (this.projectiles.length >= MAX_PROJECTILES) break;
      const a = (Math.PI * 2 * k) / count + this.totalTime;
      this.projectiles.push({
        x: this.player.x, y: this.player.y - 12,
        vx: Math.cos(a) * speed, vy: Math.sin(a) * speed,
        r: radius, id: 'whale_tide', color, glow: color,
        damage: Math.round(dmg * 0.36), pierce: 2, armorPierce: true, homing: 8.5,
        split: 0, bounce: 0, chain: 0, critChance: 0.45, explodeRadius: 0, chillSec: 0,
        boomerang: false, onHit: null, onCrit: null, depth: 2, age: 0, spin: 0, life: 1.5,
        hitSet: new Set(), trail: [{ x: this.player.x, y: this.player.y - 12 }]
      });
    }
  }

  _fireSkinUltimateBeat(step, theme, focus, sorted, dmg) {
    const sk = theme.skin || 'academy';
    const c1 = theme.color || '#38BDF8';
    const c2 = theme.color2 || '#FDE047';

    if (sk === 'pajama') {
      if (step === 1) {
        this._pushEffect({ type: 'ult_bloom', x: this.player.x, y: this.player.y, maxR: 185, color: '#60A5FA', color2: '#FDE047', life: 0.65, maxLife: 0.65, isUltimate: true });
      } else if (step === 2) {
        this._spawnUltVolley(14, dmg, '#60A5FA', 11.5, 480);
        this._pushEffect({ type: 'shockwave', x: this.player.x, y: this.player.y, maxR: 205, color: '#60A5FA', color2: '#E0F2FE', life: 0.5, maxLife: 0.5, isUltimate: true });
      } else {
        this._pushEffect({ type: 'ult_supernova', x: focus.x, y: focus.y, maxR: 210, color: '#60A5FA', color2: '#FDE047', life: 0.78, maxLife: 0.78, isUltimate: true });
        this._spawnBurst(focus.x, focus.y, '#FDE047', 24, true);
      }
      return;
    }

    if (sk === 'liangsheng' || sk === 'cyber') {
      const beamCol = sk === 'cyber' ? '#E879F9' : '#3B82F6';
      if (step === 1) {
        [this.w * 0.22, this.w * 0.78].forEach((bx) => {
          this.beams.push({ x1: bx, y1: 54, x2: bx, y2: this.barrierY, width: 38, color: beamCol, life: 0.56, maxLife: 0.56, isUltimate: true, isRainbow: sk === 'cyber' });
          this._pushEffect({ type: 'shockwave', x: bx, y: focus.y, maxR: 110, color: beamCol, color2: c2, life: 0.44, maxLife: 0.44, isUltimate: true });
        });
      } else if (step === 2) {
        this.beams.push({ x1: 14, y1: 64, x2: this.w - 14, y2: this.barrierY, width: 38, color: c1, life: 0.56, maxLife: 0.56, isUltimate: true, isRainbow: sk === 'cyber' });
        this.beams.push({ x1: this.w - 14, y1: 64, x2: 14, y2: this.barrierY, width: 38, color: c2, life: 0.56, maxLife: 0.56, isUltimate: true, isRainbow: sk === 'cyber' });
      } else {
        this.beams.push({ x1: focus.x, y1: 52, x2: focus.x, y2: this.barrierY, width: 64, color: beamCol, life: 0.78, maxLife: 0.78, isUltimate: true, isRainbow: sk === 'cyber' });
        this._pushEffect({ type: 'ult_supernova', x: focus.x, y: focus.y, maxR: 225, color: beamCol, color2: c2, life: 0.75, maxLife: 0.75, isUltimate: true });
        this._spawnBurst(focus.x, focus.y, c2, 26, true);
      }
      return;
    }

    if (sk === 'spring') {
      if (step === 1) {
        this._spawnUltVolley(12, dmg, '#FB7185', 9.5, 510);
      } else if (step === 2) {
        [0.24, 0.5, 0.76].forEach((rx, idx) => {
          const px = this.w * rx, py = this.h * (idx === 1 ? 0.28 : 0.4);
          this._pushEffect({ type: 'firenova', x: px, y: py, maxR: 135, color: '#FB7185', color2: '#FACC15', life: 0.52, maxLife: 0.52, isUltimate: true });
          this._spawnBurst(px, py, '#FACC15', 14, true);
        });
      } else {
        this._pushEffect({ type: 'ult_supernova', x: focus.x, y: focus.y, maxR: 235, color: '#FB7185', color2: '#FACC15', life: 0.82, maxLife: 0.82, isUltimate: true });
        this._spawnBurst(focus.x, focus.y, '#FACC15', 28, true);
      }
      return;
    }

    if (sk === 'ascend') {
      if (step === 1) {
        this.beams.push({ x1: focus.x, y1: 52, x2: focus.x, y2: this.barrierY, width: 52, color: '#FB7185', life: 0.56, maxLife: 0.56, isUltimate: true });
        this._pushEffect({ type: 'shockwave', x: focus.x, y: focus.y, maxR: 165, color: '#FB7185', color2: '#FACC15', life: 0.48, maxLife: 0.48, isUltimate: true });
      } else if (step === 2) {
        this.beams.push({ x1: 12, y1: focus.y, x2: this.w - 12, y2: focus.y, width: 44, color: '#FACC15', life: 0.54, maxLife: 0.54, isUltimate: true });
        this._spawnUltVolley(8, dmg, '#FB7185', 10, 560);
      } else {
        this._pushEffect({ type: 'ult_supernova', x: focus.x, y: focus.y, maxR: this.w * 0.86, color: '#FB7185', color2: '#FACC15', life: 0.85, maxLife: 0.85, isUltimate: true });
        this._spawnBurst(focus.x, focus.y, '#FACC15', 30, true);
      }
      return;
    }

    if (sk === 'rheostat') {
      if (step === 1 || step === 2) {
        for (let k = 0; k < 4; k++) {
          const tgt = sorted[k % Math.max(1, sorted.length)];
          const tx = tgt ? tgt.x : this.w * (0.16 + k * 0.22);
          const ty = tgt ? tgt.y : this.h * 0.36;
          this._pushEffect({ type: 'ult_bolt', x1: tx + (Math.random() - 0.5) * 28, y1: 50, x2: tx, y2: ty, width: 20, color: '#22D3EE', color2: '#FDE047', life: 0.52, maxLife: 0.52, isUltimate: true });
          this._pushEffect({ type: 'shockwave', x: tx, y: ty, maxR: 98, color: '#22D3EE', color2: '#FDE047', life: 0.42, maxLife: 0.42, isUltimate: true });
        }
      } else {
        this.beams.push({ x1: focus.x, y1: 50, x2: focus.x, y2: focus.y + 24, width: 52, color: '#22D3EE', life: 0.68, maxLife: 0.68, isUltimate: true });
        for (let k = 0; k < 8; k++) {
          const a = (Math.PI * 2 * k) / 8;
          this._pushEffect({ type: 'arc', x1: focus.x, y1: focus.y, x2: focus.x + Math.cos(a) * 165, y2: focus.y + Math.sin(a) * 165, color: '#FDE047', life: 0.56, maxLife: 0.56, isUltimate: true });
        }
        this._spawnBurst(focus.x, focus.y, '#FDE047', 26, true);
      }
      return;
    }

    if (sk === 'fortune') {
      if (step === 1) {
        this.barrierHp = Math.min(this.barrierMaxHp, this.barrierHp + 8);
        this._pushEffect({ type: 'ult_bloom', x: focus.x, y: focus.y, maxR: this.w * 0.78, color: '#FACC15', color2: '#2DD4BF', life: 0.76, maxLife: 0.76, isUltimate: true });
      } else if (step === 2) {
        for (let r = 0; r < 8; r++) {
          const ang = (Math.PI * r) / 4;
          const span = this.w * 0.52;
          this._pushEffect({
            type: 'ult_rift',
            x1: focus.x - Math.cos(ang) * span, y1: focus.y - Math.sin(ang) * span,
            x2: focus.x + Math.cos(ang) * span, y2: focus.y + Math.sin(ang) * span,
            width: 18, color: r % 2 === 0 ? '#FACC15' : '#2DD4BF', color2: '#FEF08A',
            life: 0.54, maxLife: 0.54, isUltimate: true
          });
        }
      } else {
        this._pushEffect({ type: 'shockwave', x: focus.x, y: focus.y, maxR: this.w * 0.86, color: '#FACC15', color2: '#2DD4BF', life: 0.62, maxLife: 0.62, isUltimate: true });
        this._spawnBurst(focus.x, focus.y, '#FACC15', 26, true);
      }
      return;
    }

    if (sk === 'ptx') {
      if (step === 1) {
        for (let k = 0; k < 5; k++) {
          const yOff = 120 + k * 70;
          this._pushEffect({ type: 'ult_rift', x1: 14, y1: yOff, x2: this.w - 14, y2: yOff - 55, width: 20, color: k % 2 === 0 ? '#F97316' : '#38BDF8', color2: '#FDE047', life: 0.5, maxLife: 0.5, isUltimate: true });
        }
      } else if (step === 2) {
        this._spawnUltVolley(12, dmg, '#F97316', 9.5, 560);
      } else {
        this._pushEffect({ type: 'firenova', x: focus.x, y: focus.y, maxR: 225, color: '#F97316', color2: '#38BDF8', life: 0.68, maxLife: 0.68, isUltimate: true });
        this._spawnBurst(focus.x, focus.y, '#F97316', 28, true);
      }
      return;
    }

    if (sk === 'quant') {
      if (step === 1 || step === 2) {
        const base = step === 1 ? 0 : 2;
        for (let k = 0; k < 3; k++) {
          const bx = this.w * (0.16 + (base + k) * 0.17);
          const topY = Math.max(54, 240 - (base + k) * 42);
          this.beams.push({ x1: bx, y1: topY, x2: bx, y2: this.barrierY, width: 32, color: k % 2 === 0 ? '#10B981' : '#FACC15', life: 0.58, maxLife: 0.58, isUltimate: true });
          this._pushEffect({ type: 'shockwave', x: bx, y: topY + 40, maxR: 88, color: '#10B981', color2: '#FACC15', life: 0.42, maxLife: 0.42, isUltimate: true });
        }
      } else {
        this._pushEffect({ type: 'ult_supernova', x: focus.x, y: focus.y, maxR: 220, color: '#10B981', color2: '#FACC15', life: 0.8, maxLife: 0.8, isUltimate: true });
        this._spawnBurst(focus.x, focus.y, '#FACC15', 26, true);
      }
      return;
    }

    if (sk === 'busy') {
      if (step === 1) {
        this._pushEffect({ type: 'ult_icefield', x: this.w * 0.5, y: this.h * 0.4, maxR: this.w * 0.8, color: '#38BDF8', color2: '#FDE047', life: 0.78, maxLife: 0.78, isUltimate: true });
      } else if (step === 2) {
        this._pushEffect({ type: 'shockwave', x: focus.x, y: focus.y, maxR: 210, color: '#FDE047', color2: '#38BDF8', life: 0.52, maxLife: 0.52, isUltimate: true });
        this._addShake(7.0, true, 0, 1);
      } else {
        this._pushEffect({ type: 'shockwave', x: focus.x, y: focus.y, maxR: this.w * 0.9, color: '#FDE047', color2: '#38BDF8', life: 0.62, maxLife: 0.62, isUltimate: true });
        this._spawnBurst(focus.x, focus.y, '#FDE047', 28, true);
      }
      return;
    }

    // Default academy: DeepWhale Mandala + 10 Homing Whales + 6-Ray Rift Slashes
    if (step === 1) {
      this._pushEffect({ type: 'ult_bloom', x: focus.x, y: focus.y, maxR: this.w * 0.74, color: '#38BDF8', color2: '#FDE047', life: 0.72, maxLife: 0.72, isUltimate: true });
      this._pushEffect({ type: 'ult_rift', x1: 16, y1: focus.y - 72, x2: this.w - 16, y2: focus.y + 58, width: 20, color: '#38BDF8', color2: '#FDE047', life: 0.52, maxLife: 0.52, isUltimate: true });
      this._pushEffect({ type: 'ult_rift', x1: this.w - 16, y1: focus.y - 72, x2: 16, y2: focus.y + 58, width: 20, color: '#60A5FA', color2: '#E0F2FE', life: 0.52, maxLife: 0.52, isUltimate: true });
    } else if (step === 2) {
      this._spawnUltVolley(10, dmg, '#38BDF8', 9.5, 530);
      this._pushEffect({ type: 'shockwave', x: this.player.x, y: this.player.y, maxR: 175, color: '#38BDF8', color2: '#FDE047', life: 0.46, maxLife: 0.46, isUltimate: true });
    } else {
      this._pushEffect({ type: 'shockwave', x: focus.x, y: focus.y, maxR: this.w * 0.86, color: '#38BDF8', color2: '#FDE047', life: 0.58, maxLife: 0.58, isUltimate: true });
      for (let r = 0; r < 6; r++) {
        const ang = (Math.PI * r) / 6 + 0.16;
        const span = Math.max(this.w, this.h) * 0.54;
        this._pushEffect({
          type: 'ult_rift',
          x1: focus.x - Math.cos(ang) * span, y1: focus.y - Math.sin(ang) * span,
          x2: focus.x + Math.cos(ang) * span, y2: focus.y + Math.sin(ang) * span,
          width: 22, color: r % 2 === 0 ? '#38BDF8' : '#FDE047', color2: '#E0F2FE',
          life: 0.6, maxLife: 0.6, isUltimate: true
        });
      }
      this._spawnBurst(focus.x, focus.y, '#FDE047', 26, true);
    }
  }

  _getWaveSpec(wNum) {
    if (wNum <= WAVE_CONFIGS.length) return WAVE_CONFIGS[wNum - 1];
    const loopIdx = (wNum - 1) % WAVE_CONFIGS.length;
    const cycle = Math.floor((wNum - 1) / WAVE_CONFIGS.length);
    const tpl = WAVE_CONFIGS[loopIdx];
    const hpBoost = Math.pow(1.42, cycle);
    return {
      name: `无尽 W.${wNum} · ${tpl.boss.short}`,
      duration: 6,
      rate: Math.max(0.32, tpl.rate * Math.pow(0.86, cycle)),
      types: Object.keys(MOB_DEFS),
      cacheRaid: wNum % 3 === 0,
      boss: {
        ...tpl.boss,
        name: `深渊觉醒 · ${tpl.boss.name}`,
        hp: Math.round(tpl.boss.hp * hpBoost * 1.45),
        major: wNum % 3 === 0
      }
    };
  }

  _announceWave(wNum) {
    const spec = this._getWaveSpec(wNum);
    const sub = this.endless ? `ENDLESS STAGE ${wNum}` : `STAGE ${String(wNum).padStart(2, '0')} / ${WAVE_CONFIGS.length}`;
    this.cb.onWaveBanner?.(sub, spec.name);
  }

  // Restrained, crisp camera impact: zero continuous late-game rattle, weighty thumps reserved for crits/ults/bosses!
  _addShake(amount, isMajor = false, dirX = null, dirY = 1) {
    if (this.clarityMode && !isMajor) return;
    if (!isMajor) {
      if (this.shakeCooldown > 0 || amount < 2.2) return;
      this.shakeCooldown = 0.22;
      const mag = Math.min(2.4, amount * 0.38);
      const dx = dirX != null ? dirX : (Math.random() - 0.5) * 0.5;
      const len = Math.hypot(dx, dirY) || 1;
      this.camVx = (dx / len) * mag * 22;
      this.camVy = (dirY / len) * mag * 26;
      this.camZoom = Math.min(1.006, Math.max(this.camZoom, 1 + mag * 0.0018));
      return;
    }
    const mag = Math.min(8.5, amount * 0.72);
    const dx = dirX != null ? dirX : (Math.random() < 0.5 ? -0.4 : 0.4);
    const len = Math.hypot(dx, dirY) || 1;
    this.camVx = (dx / len) * mag * 32;
    this.camVy = (dirY / len) * mag * 36;
    this.camZoom = Math.min(1.022, Math.max(this.camZoom, 1 + mag * 0.002));
    this.rumble = Math.min(5.2, Math.max(this.rumble, mag * 0.52));
  }

  _addHitstop(sec, isMajor = false) {
    if (!isMajor) return;
    if (this.hitstopCooldown > 0) return;
    this.hitstopCooldown = 0.42;
    this.hitstop = Math.min(0.04, Math.max(this.hitstop, sec));
  }

  _pushEffect(fx) {
    if (this.effects.length >= MAX_EFFECTS) {
      const idx = this.effects.findIndex((it) => !it.isUltimate);
      this.effects.splice(idx >= 0 ? idx : 0, 1);
    }
    this.effects.push(fx);
  }

  _loop(now) {
    if (!this.running) return;
    const rawDt = Math.min(0.045, Math.max(0.001, (now - this.lastTs) / 1000));
    this.lastTs = now;

    // Never allow defeat/victory cinematics to freeze under a stale paused flag
    if ((this.defeatSeq || this.victorySeq) && this.paused) {
      this.paused = false;
    }

    try {
      if (!this.paused) {
        if (this.hitstop > 0) {
          this.hitstop = Math.max(0, this.hitstop - rawDt);
          this._stepCameraSpring(rawDt);
        } else {
          if (this.cutinTimer > 0 && !this.defeatSeq && !this.victorySeq) {
            this.cutinTimer -= rawDt;
            if (this.cutinTimer <= 0) this.timeScale = 1;
          } else if (this.resumeGraceTimer > 0 && !this.defeatSeq && !this.victorySeq) {
            this.resumeGraceTimer = Math.max(0, this.resumeGraceTimer - rawDt);
            this.timeScale = this.resumeGraceTimer > 0 ? (0.35 + 0.65 * (1 - this.resumeGraceTimer / 0.45)) : 1;
          }
          this._update(rawDt * this.timeScale, rawDt);
        }
      }
      this._render();
    } catch (err) {
      if (!this._lastLoopErrAt || now - this._lastLoopErrAt > 2000) {
        this._lastLoopErrAt = now;
        console.error('[DeepWhale Engine Loop Guard]', err);
      }
    }

    if (this.running) {
      this.rafId = requestAnimationFrame((ts) => this._loop(ts));
    }
  }

  _stepCameraSpring(rawDt) {
    // Critically-damped spring — snaps back crisply with tangible arcade weight!
    const dt = Math.min(0.033, rawDt);
    const k = 320;
    const damp = 30;
    this.camVx += (-k * this.camX - damp * this.camVx) * dt;
    this.camVy += (-k * this.camY - damp * this.camVy) * dt;
    this.camX = Math.max(-22, Math.min(22, this.camX + this.camVx * dt));
    this.camY = Math.max(-22, Math.min(22, this.camY + this.camVy * dt));
    if (Math.abs(this.camX) < 0.05 && Math.abs(this.camVx) < 1.2) { this.camX = 0; this.camVx = 0; }
    if (Math.abs(this.camY) < 0.05 && Math.abs(this.camVy) < 1.2) { this.camY = 0; this.camVy = 0; }
    this.camZoom += (1 - this.camZoom) * Math.min(1, dt * 16);
    if (Math.abs(this.camZoom - 1) < 0.0004) this.camZoom = 1;
    this.rumble = Math.max(0, this.rumble - dt * 36);
  }

  _update(dt, rawDt) {
    this.totalTime += dt;
    this.barrierY = this.h - 106;

    if (this.screenFlash > 0) this.screenFlash = Math.max(0, this.screenFlash - rawDt * 2.6);
    if (this.barrierFlash > 0) this.barrierFlash = Math.max(0, this.barrierFlash - rawDt * 3.2);
    if (this.awakeningTimer > 0) this.awakeningTimer = Math.max(0, this.awakeningTimer - dt);
    if (this.evoFlashTimer > 0) this.evoFlashTimer = Math.max(0, this.evoFlashTimer - rawDt);
    if (this.cotUltCooldown > 0) this.cotUltCooldown = Math.max(0, this.cotUltCooldown - dt);
    if (this.afterimageCooldown > 0) this.afterimageCooldown = Math.max(0, this.afterimageCooldown - rawDt);
    for (let i = this.afterimages.length - 1; i >= 0; i--) {
      this.afterimages[i].life -= rawDt;
      if (this.afterimages[i].life <= 0) this.afterimages.splice(i, 1);
    }
    this._updateUltimateSequence(rawDt);

    if (this.defeatSeq) {
      this.defeatSeq.elapsed += rawDt;
      this._stepCameraSpring(rawDt);
      for (let i = this.effects.length - 1; i >= 0; i--) {
        this.effects[i].life -= rawDt * 0.85;
        if (this.effects[i].life <= 0) this.effects.splice(i, 1);
      }
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const pt = this.particles[i];
        pt.life -= rawDt * 0.72;
        pt.x += pt.vx * rawDt * 0.45;
        pt.y += pt.vy * rawDt * 0.45;
        pt.vy += 120 * rawDt * 0.45;
        if (pt.life <= 0) this.particles.splice(i, 1);
      }
      if (this.defeatSeq.elapsed >= 1.2) {
        this.defeatSeq = null;
        this.timeScale = 1;
        this._finishRun(false);
      }
      return;
    }

    if (this.victorySeq) {
      this.victorySeq.elapsed += rawDt;
      this._stepCameraSpring(rawDt);
      for (let i = this.effects.length - 1; i >= 0; i--) {
        this.effects[i].life -= rawDt * 0.85;
        if (this.effects[i].life <= 0) this.effects.splice(i, 1);
      }
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const pt = this.particles[i];
        pt.life -= rawDt * 0.75;
        pt.x += pt.vx * rawDt * 0.6;
        pt.y += pt.vy * rawDt * 0.6;
        if (pt.life <= 0) this.particles.splice(i, 1);
      }
      if (this.victorySeq.elapsed >= 1.05) {
        this.victorySeq = null;
        this.timeScale = 1;
        this._finishRun(true);
      }
      return;
    }

    if (this.feverTimer > 0) this.feverTimer = Math.max(0, this.feverTimer - dt);
    if (this.feverCooldown > 0) this.feverCooldown = Math.max(0, this.feverCooldown - dt);
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 0;
    }
    if (this.comboPop > 0) this.comboPop = Math.max(0, this.comboPop - rawDt * 5);

    // 1. Player Movement
    const form = this.getForm();
    const prevPx = this.player.x;
    const prevPy = this.player.y;
    let mx = 0;
    let my = 0;
    if (this.keys.has('ArrowLeft') || this.keys.has('KeyA')) mx -= 1;
    if (this.keys.has('ArrowRight') || this.keys.has('KeyD')) mx += 1;
    if (this.keys.has('ArrowUp') || this.keys.has('KeyW')) my -= 1;
    if (this.keys.has('ArrowDown') || this.keys.has('KeyS')) my += 1;
    if (mx || my) {
      const len = Math.hypot(mx, my);
      const effSpeed = this.player.speed * form.speedMult;
      this.player.x = this._clampX(this.player.x + (mx / len) * effSpeed * dt);
      this.player.y = this._clampY(this.player.y + (my / len) * effSpeed * dt);
      this.player.tilt = mx * 0.16;
    } else if (!this.pointer.active) {
      this.player.tilt *= 0.86;
    }

    const movedDist = Math.hypot(this.player.x - prevPx, this.player.y - prevPy);
    if (movedDist > 1.2 || this.pointer.active) {
      this.movingBoost = Math.min(1, this.movingBoost + dt * 4);
      // Tier 4-5 high-speed anime afterimages!
      if (form.tier >= 4 && movedDist > 2.2 && this.afterimageCooldown <= 0 && this.afterimages.length < 6) {
        this.afterimageCooldown = form.tier >= 5 ? 0.045 : 0.065;
        this.afterimages.push({
          x: prevPx,
          y: prevPy,
          tilt: this.player.tilt,
          color: form.tier >= 5 ? '#E879F9' : '#F59E0B',
          life: 0.22,
          maxLife: 0.22
        });
      }
      if (Math.random() < (0.35 + (form.tier - 1) * 0.08) && this.particles.length < MAX_PARTICLES) {
        let trailColor = this.feverTimer > 0 ? '#FDE047' : (form.tier >= 2 ? form.color : '#38BDF8');
        if (this.skin === 'ascend') trailColor = Math.random() < 0.5 ? '#FB7185' : '#FACC15';
        else if (this.skin === 'rheostat') trailColor = Math.random() < 0.55 ? '#22D3EE' : '#FDE047';
        else if (this.skin === 'fortune') trailColor = Math.random() < 0.55 ? '#FACC15' : '#2DD4BF';
        else if (this.skin === 'ptx') trailColor = Math.random() < 0.5 ? '#F97316' : '#38BDF8';
        else if (this.skin === 'quant') trailColor = Math.random() < 0.55 ? '#10B981' : '#FACC15';
        else if (this.skin === 'busy') trailColor = Math.random() < 0.5 ? '#FDE047' : '#7DD3FC';
        this.particles.push({
          x: this.player.x + (Math.random() - 0.5) * 16,
          y: this.player.y + 14,
          vx: (Math.random() - 0.5) * (this.skin === 'rheostat' || this.skin === 'ptx' ? 42 : 22),
          vy: 28 + Math.random() * 20,
          r: (this.skin === 'ascend' || this.skin === 'ptx') ? 3 : 2.5,
          color: trailColor,
          life: 0.25,
          maxLife: 0.25
        });
      }
    } else {
      this.movingBoost = Math.max(0, this.movingBoost - dt * 3);
    }

    if (this.player.iFrames > 0) this.player.iFrames = Math.max(0, this.player.iFrames - dt);
    if (this.shieldProcCd > 0) this.shieldProcCd = Math.max(0, this.shieldProcCd - dt);
    if (this.player.castFlash > 0) this.player.castFlash = Math.max(0, this.player.castFlash - dt * 5);
    if (this.player.castRecoil > 0) this.player.castRecoil = Math.max(0, this.player.castRecoil - dt * 28);
    this._updateAssist(dt);
    this._stepCameraSpring(rawDt);
    if (this.shakeCooldown > 0) this.shakeCooldown = Math.max(0, this.shakeCooldown - rawDt);
    if (this.hitstopCooldown > 0) this.hitstopCooldown = Math.max(0, this.hitstopCooldown - rawDt);

    // 2. Wave & Spawner Logic (12 mobs + 15 bosses + cache raids!)
    const spec = this._getWaveSpec(this.wave);
    this.waveElapsed += dt;

    if (spec.cacheRaid && !this.cacheRaidSpawned && this.waveElapsed >= 2.2) {
      this.cacheRaidSpawned = true;
      this._spawnEnemy('cache');
      this.cb.onWaveBanner?.('BONUS RAID', '脏缓存宝箱怪出没 · 击破掉圣遗物补给');
    }

    const bossDelay = spec.duration || 6;
    if (spec.boss && !this.bossSpawnedForWave && this.waveElapsed >= bossDelay) {
      this.bossSpawnedForWave = true;
      audio.bossWarn();
      audio.setBgmMode('boss');
      this.cb.onWaveBanner?.('BOSS APPROACHING', spec.boss.name);
      this._spawnBoss(spec.boss);
    }

    this.spawnTimer -= dt;
    const mobCap = this.activeBoss ? 18 : 44;
    if (this.spawnTimer <= 0 && this.enemies.length < mobCap) {
      const type = spec.types[Math.floor(Math.random() * spec.types.length)];
      const formChance = this.activeBoss ? (this.wave <= 9 ? 0.25 : 0.22) : (this.wave === 1 ? 0.32 : (this.wave <= 9 ? 0.39 : 0.36));
      const ramp = Math.min(1, (this.wave - 1) / 4);
      const rawRate = this.diff?.rateMult || 1;
      const effRate = (1 + (rawRate - 1) * (0.45 + 0.55 * ramp)) * (this.activeBoss ? 1.18 : 1);
      if (Math.random() < formChance && type !== 'cache' && type !== 'paywall' && type !== 'crawler') {
        const patterns = this.wave === 1 ? ['v', 'row'] : ['v', 'row', 'pincer'];
        this._spawnFormation(type, patterns[Math.floor(Math.random() * patterns.length)]);
        this.spawnTimer = spec.rate * (this.wave <= 9 ? 1.62 : 1.7) * effRate;
      } else {
        this._spawnEnemy(type);
        const dblChance = this.activeBoss ? (this.wave <= 9 ? 0.43 : 0.38) : (this.wave === 1 ? 0.44 : (this.wave <= 9 ? 0.60 : 0.56));
        if (Math.random() < dblChance && type !== 'cache') {
          const type2 = spec.types[Math.floor(Math.random() * spec.types.length)];
          if (type2 !== 'cache') this._spawnEnemy(type2);
        }
        const tripleChance = this.wave >= 4 ? (this.wave <= 9 ? 0.30 : 0.28) : (this.wave >= 3 ? 0.20 : 0);
        if (!this.activeBoss && tripleChance > 0 && Math.random() < tripleChance) {
          const type3 = spec.types[Math.floor(Math.random() * spec.types.length)];
          if (type3 !== 'cache') this._spawnEnemy(type3);
        }
        // Small random chance of bonus Cache Mimic outside raid waves
        if (this.wave >= 3 && Math.random() < 0.035 && !this.enemies.some((e) => e.kind === 'cache')) {
          this._spawnEnemy('cache');
        }
        this.spawnTimer = spec.rate * (0.72 + Math.random() * 0.26) * effRate;
      }
    }

    const waveCleared = spec.boss
      ? (this.bossSpawnedForWave && !this.activeBoss)
      : (this.waveElapsed >= spec.duration);
    if (waveCleared) {
      if (this.wave === WAVE_CONFIGS.length && !this.endless) {
        this.victorySeq = { elapsed: 0 };
        this.timeScale = 0.22;
        this.screenFlash = 0.62;
        this.screenFlashColor = '#38BDF8';
        this.enemyBullets.length = 0;
        this.telegraphs.length = 0;
        this.cb.onWaveBanner?.(`STAGE ${WAVE_CONFIGS.length} CLEAR`, '英伟达 B200 皮衣女皇已讨伐 · 算力霸权终结');
        this._pushEffect({ type: 'ult_supernova', x: this.w * 0.5, y: this.h * 0.36, maxR: this.w * 0.85, color: '#38BDF8', color2: '#FDE047', life: 0.95, maxLife: 0.95, isUltimate: true });
        this._spawnBurst(this.w * 0.32, this.h * 0.32, '#38BDF8', 20, true);
        this._spawnBurst(this.w * 0.68, this.h * 0.32, '#FDE047', 20, true);
        audio.ultimateFinisher();
        return;
      }
      this.wave += 1;
      this.waveElapsed = 0;
      this.spawnTimer = 0.05;
      this.bossSpawnedForWave = false;
      this.cacheRaidSpawned = false;
      this.score += Math.round(620 * this.wave * (this.diff?.scoreMult || 1));
      const isMajor = Boolean(spec.boss?.major);
      const healAmt = (isMajor ? (this.diff?.waveHeal ? 18 : 10) : (this.diff?.waveHeal || 0)) + (this.loadout?.waveHeal || 0);
      if (healAmt > 0) this.barrierHp = Math.min(this.barrierMaxHp, this.barrierHp + healAmt);
      if (this.loadout?.waveUltGain > 0) {
        this._addUltCharge(this.loadout.waveUltGain, true);
      }
      if (this.loadout?.assist?.id === 'assist_doubao') {
        this._triggerAssistBark(this.loadout.assist.card.bark, '#38BDF8');
      } else if (this.loadout?.assist?.id === 'skin_ascend') {
        this._triggerAssistBark(this.loadout.assist.card.bark, '#F43F5E');
      }
      audio.setBgmMode('battle');
      this._announceWave(this.wave);
      if (this.wave >= 9 && !this.shieldUnlockAnnounced) {
        this.shieldUnlockAnnounced = true;
        if (this.floats.length < MAX_FLOATS) {
          this.floats.push({ x: this.w * 0.5, y: Math.max(120, this.player.y - 76), text: '海外神殿高压区 · 算力护盾矩阵上线！', color: '#22D3EE', size: 14, crit: true, life: 1.75, maxLife: 1.75 });
        }
      }
      if (isMajor && !this.defeatSeq && !this.victorySeq) {
        if (this.cb.shouldAutoConvertUpgrade?.({ isChest: false, isBossMajor: true })) {
          this.applyOverflowSupply('巨头赏金转化');
        } else {
          this.paused = true;
          this._clearActiveInputs();
          audio.setBgmMuffled(true);
          audio.levelUp();
          this.cb.onLevelUp?.({ reason: '巨头首领讨伐大赏 · 推理链免费 +1 槽', bonusSlot: true });
          return;
        }
      }
    }

    // 3. Auto-Cast Compiled Wand Spell Chain (tight fireRateMult cap so late-game stays clean & readable!)
    const rawFireMult = (this.feverTimer > 0 ? 1.2 : 1) * (this.awakeningTimer > 0 ? 1.1 : 1) * (1 + this.movingBoost * 0.08 + (this.loadout?.fireRateAdd || 0)) * form.fireRateMult;
    const fireRateMult = Math.min(1.42, rawFireMult);
    const castRange = this._getCastRange();
    if (this.enemies.length > 0 && this.compiled) {
      for (const node of this.compiled.casts) {
        node.timer -= dt * fireRateMult;
        if (node.timer <= 0) {
          const target = this._findNearestEnemy(this.player.x, this.player.y, null, castRange);
          if (!target) {
            node.timer = 0.08;
            continue;
          }
          node.timer = node.cooldown;
          const ang = Math.atan2(target.y - this.player.y, target.x - this.player.x);
          this._fireCastNode(node, this.player.x, this.player.y - 10, ang, 0);
          this.player.castFlash = 1;
          this.player.castRecoil = Math.min(5, this.player.castRecoil + 2.8);
          this.cb.onSlotPulse?.(node.uid);

          // Evolution Stage II+ Orbiting Crystal Funnels: clean precision lock-on laser beams (zero stray bullet clutter!)
          if (form.funnels > 0) {
            this.funnelCastCount += 1;
            if (this.funnelCastCount % 4 === 0) {
              this._fireFunnelBolts(form, node, target);
            }
          }
          // Evolution Stage III+ Wing Crescent Wave & Stage V Singularity Strike!
          if (form.tier >= 3) {
            this.wingPulseCount += 1;
            if (this.wingPulseCount % 10 === 0) {
              this._fireWingPulse(form, node, ang);
              if (form.tier >= 5) {
                this._triggerSingularityStrike(form, node);
              }
            }
          }

          const MEME_VFX = {
            ascend: ['#FB7185', '#FACC15', 2.8],
            rheostat: ['#22D3EE', '#FDE047', 2.2],
            fortune: ['#FACC15', '#2DD4BF', 2.6],
            ptx: ['#F97316', '#38BDF8', 2.8],
            quant: ['#10B981', '#FACC15', 2.5],
            busy: ['#FDE047', '#38BDF8', 2.4]
          };
          const mvfx = MEME_VFX[this.skin];
          if (mvfx && this.particles.length < MAX_PARTICLES) {
            const burstCount = (this.castCount % 10 === 0) ? 7 : 2;
            for (let k = 0; k < burstCount; k++) {
              const a = Math.random() * Math.PI * 2;
              const spd = burstCount > 2 ? (70 + Math.random() * 65) : (32 + Math.random() * 28);
              this.particles.push({
                x: this.player.x + (Math.random() - 0.5) * 14,
                y: this.player.y - 4 + (Math.random() - 0.5) * 10,
                vx: Math.cos(a) * spd,
                vy: Math.sin(a) * spd,
                r: mvfx[2],
                color: k % 2 === 0 ? mvfx[0] : mvfx[1],
                life: 0.32,
                maxLife: 0.32
              });
            }
          }

          if (node.id === 'whale_tide' && this.synergies.has('whale_fall')) {
            this.castCount += 1;
            if (this.castCount % 6 === 0) {
              this._fireWhaleFallRing(node);
            }
          }
        }
      }
    }

    // 4. Update Player Projectiles
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.projectiles.splice(i, 1);
        continue;
      }

      if (p.homing > 0) {
        const tgt = this._findNearestEnemy(p.x, p.y, p.hitSet, Math.max(460, Math.round(this.h * 0.66)));
        if (tgt) {
          const desired = Math.atan2(tgt.y - p.y, tgt.x - p.x);
          const cur = Math.atan2(p.vy, p.vx);
          let diff = desired - cur;
          if (!Number.isFinite(diff)) diff = 0;
          else diff = Math.atan2(Math.sin(diff), Math.cos(diff));
          const next = cur + Math.max(-p.homing * dt, Math.min(p.homing * dt, diff));
          const spd = Math.hypot(p.vx, p.vy);
          p.vx = Math.cos(next) * spd;
          p.vy = Math.sin(next) * spd;
        }
      }

      if (p.boomerang) {
        p.age += dt;
        p.spin += dt * 17;
        p.vy += 310 * dt;
      } else {
        p.age += dt;
        p.spin += dt * 10;
      }

      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.trail) {
        p.trail.push({ x: p.x, y: p.y });
        if (p.trail.length > 7) p.trail.shift();
      }
      // Crisp flight sparkle motes for heavy spells (auto-throttled during dense storms!)
      if (
        this.projectiles.length < 75 &&
        this.particles.length < MAX_PARTICLES - 50 &&
        (p.id === 'gpu_overheat' || p.id === 'kv_frost' || p.id === 'whale_tide') &&
        Math.random() < (p.id === 'gpu_overheat' ? 0.34 : 0.22)
      ) {
        this.particles.push({
          x: p.x + (Math.random() - 0.5) * p.r,
          y: p.y + (Math.random() - 0.5) * p.r,
          vx: -p.vx * 0.08 + (Math.random() - 0.5) * 28,
          vy: -p.vy * 0.08 + (Math.random() - 0.5) * 28,
          r: p.id === 'gpu_overheat' ? 3.0 : 2.3,
          color: p.id === 'gpu_overheat' ? '#FDE047' : (p.id === 'kv_frost' ? '#BAE6FD' : '#FDE047'),
          streak: false,
          life: 0.22,
          maxLife: 0.22
        });
      }

      // Arena Boundary Bounce (top boundary cleanly visible below top HUD!)
      const topWall = this.activeBoss ? 98 : 62;
      let bouncedWall = false;
      if (p.x < 10 && p.vx < 0) { p.x = 10; p.vx = -p.vx; bouncedWall = true; }
      else if (p.x > this.w - 10 && p.vx > 0) { p.x = this.w - 10; p.vx = -p.vx; bouncedWall = true; }
      if (p.y < topWall && p.vy < 0) { p.y = topWall; p.vy = -p.vy; bouncedWall = true; }
      else if (p.y > this.barrierY && p.vy > 0) { p.y = this.barrierY; p.vy = -p.vy; bouncedWall = true; }
      if (bouncedWall) {
        if (p.bounce > 0) {
          p.bounce -= 1;
          p.hitSet.clear();
          const nextWallTgt = this._findNearestEnemy(p.x, p.y, null, 380);
          if (nextWallTgt) {
            const spd = Math.hypot(p.vx, p.vy);
            const na = Math.atan2(nextWallTgt.y - p.y, nextWallTgt.x - p.x);
            p.vx = Math.cos(na) * spd;
            p.vy = Math.sin(na) * spd;
          } else if (p.bouncedOnce) {
            // Avoid endless empty-arena wall ping-pong
            this.projectiles.splice(i, 1);
            continue;
          }
          p.bouncedOnce = true;
          this._pushEffect({ type: 'shockwave', x: p.x, y: p.y, maxR: 20, color: '#60A5FA', life: 0.14, maxLife: 0.14 });
        } else {
          this.projectiles.splice(i, 1);
          continue;
        }
      }

      // Collision against Enemies (skip mobs still zipping down past top HUD!)
      let alive = true;
      for (let j = this.enemies.length - 1; j >= 0; j--) {
        const e = this.enemies[j];
        if (!e || e.dead || e.entering || p.hitSet.has(e)) continue;
        if (e.phased && p.homing <= 0) continue; // Censor Ghost phased-out dodge unless RAG Homing!
        const dist = Math.hypot(e.x - p.x, e.y - p.y);
        if (dist <= e.r + p.r + 3) {
          p.hitSet.add(e);
          this._onProjectileHit(p, e);
          if (p.pierce > 0) {
            p.pierce -= 1;
          } else if (p.bounce > 0) {
            p.bounce -= 1;
            p.bouncedOnce = true;
            const nextT = this._findNearestEnemy(p.x, p.y, p.hitSet, 300);
            if (nextT) {
              const spd = Math.hypot(p.vx, p.vy);
              const na = Math.atan2(nextT.y - p.y, nextT.x - p.x);
              p.vx = Math.cos(na) * spd;
              p.vy = Math.sin(na) * spd;
            } else {
              p.vx = -p.vx;
              p.vy = -p.vy;
            }
          } else {
            alive = false;
            break;
          }
        }
      }
      if (!alive) this.projectiles.splice(i, 1);
    }

    // 5. Update Enemies (12 Mob Behaviors + 15 Bosses)
    const paywallBoosters = this.enemies.filter((e) => !e.dead && e.kind === 'paywall');
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (e.dead) {
        this.enemies.splice(i, 1);
        continue;
      }
      e.age += dt;
      if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt * 6.5);
      if (e.hitSquash > 0) e.hitSquash = Math.max(0, e.hitSquash - dt * 7.2);
      if (e.chillTimer > 0) e.chillTimer = Math.max(0, e.chillTimer - dt);
      if (e.shieldTimer > 0) e.shieldTimer = Math.max(0, e.shieldTimer - dt);
      if (e.spawnArmorTimer > 0) e.spawnArmorTimer = Math.max(0, e.spawnArmorTimer - dt);
      if (e.stunTimer > 0) {
        e.stunTimer = Math.max(0, e.stunTimer - dt);
        continue;
      }

      // Portal Entry Dash: zip cleanly past the top HUD into open sky before engaging!
      if (e.entering) {
        const dashSpd = Math.max(220, (e.spd || 60) * 3.0);
        e.y += dashSpd * dt;
        if (e.y >= (e.entryTargetY || 106)) {
          e.y = e.entryTargetY || 106;
          e.entering = false;
        }
        continue;
      }

      const slow = e.chillTimer > 0 ? 0.48 : 1;
      let payBoost = 1;
      if (!e.isBoss && e.kind !== 'paywall' && e.kind !== 'cache') {
        for (const pw of paywallBoosters) {
          if (Math.hypot(pw.x - e.x, pw.y - e.y) < 120) { payBoost = 1.28; break; }
        }
      }

      if (e.isBoss) {
        this._updateBoss(e, dt * slow);
      } else {
        this._updateMob(e, dt, slow * payBoost);
        if (e.dead) {
          this.enemies.splice(i, 1);
          continue;
        }
      }
    }

    // 6. Update Enemy Bullets + STG GRAZE System!
    for (let i = this.enemyBullets.length - 1; i >= 0; i--) {
      const b = this.enemyBullets[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;
      if (b.life <= 0 || b.x < -34 || b.x > this.w + 34 || b.y < -34 || b.y > this.h + 34) {
        this.enemyBullets.splice(i, 1);
        continue;
      }

      const d = Math.hypot(b.x - this.player.x, b.y - this.player.y);
      const hitDist = b.r + this.player.radius - 4.5;
      if (this.player.iFrames <= 0 && d < hitDist) {
        this._damageBarrier(b.dmg || 11, b.source || '敌方弹幕命中');
        this.player.iFrames = 0.42;
        this._spawnBurst(b.x, b.y, '#F43F5E', 10, true);
        this.enemyBullets.splice(i, 1);
        if (this.defeatSeq) return;
        continue;
      }

      // GRAZE detection: passed within 28px (+chip bonus) of core without hitting!
      const grazeBonusR = this.loadout?.grazeRadiusAdd || 0;
      if (!b.grazed && d < hitDist + 24 + grazeBonusR && d >= hitDist) {
        b.grazed = true;
        this.grazeCount += 1;
        this.score += Math.round(55 * (this.diff?.scoreMult || 1));
        const grazeUltMult = 1 + (this.loadout?.grazeUltAdd || 0);
        this._addUltCharge(1.5 * grazeUltMult, true);
        audio.graze();
        this._spawnBurst((b.x + this.player.x) * 0.5, (b.y + this.player.y) * 0.5, '#38BDF8', 4, true);
        if (this.floats.length < MAX_FLOATS) {
          this.floats.push({ x: this.player.x + (Math.random() - 0.5) * 18, y: this.player.y - 24, text: 'GRAZE', color: '#38BDF8', size: 11, crit: false, life: 0.36, maxLife: 0.36 });
        }
        // Assist: Gemini Twin-Star Counter on Graze / Hailuo Graze Heal
        if (this.loadout?.assist?.id === 'assist_gemini') {
          this.assistGrazeCount += 1;
          const gp = this.loadout.assist.params || {};
          if (this.assistGrazeCount >= (gp.grazeEvery || 8)) {
            this.assistGrazeCount = 0;
            this._fireAssistHomingBolts(2, '#818CF8', Math.round((32 + this.wave * 11) * (gp.dmgScale || 1)));
            this._triggerAssistBark(this.loadout.assist.card.bark, '#818CF8');
          }
        } else if (this.loadout?.assist?.id === 'assist_hailuo') {
          this.assistGrazeCount += 1;
          if (this.assistGrazeCount >= 20) {
            this.assistGrazeCount = 0;
            const hpGain = this.loadout.assist.params?.grazeHealAmt || 3;
            this.barrierHp = Math.min(this.barrierMaxHp, this.barrierHp + hpGain);
            this._triggerAssistBark(this.loadout.assist.card.bark, '#FB7185');
          }
        }
        // Stage IV+ Graze Auto-Counter Barrage!
        if (form.tier >= 4) {
          this.grazeCounterBurst += 1;
          const threshold = form.tier >= 5 ? 5 : 6;
          if (this.grazeCounterBurst >= threshold) {
            this.grazeCounterBurst = 0;
            this._fireGrazeCounter(form);
          }
        }
        // Wave 9+ Graze Shield Recharge (dense bullet hell rewards bold dodging!)
        if (this.wave >= 9 || this.shieldGenLv > 0) {
          const maxS = this._getMaxShields();
          if (maxS > 0 && this.shieldCount < maxS) {
            this.shieldGrazeProgress += 1;
            if (this.shieldGrazeProgress >= this._getShieldGrazeReq()) {
              this.shieldGrazeProgress = 0;
              this._grantShield(1, '擦弹充能 · 护盾 +1', '#38BDF8');
            }
          }
        }
      }
    }

    // 7. Update Danger Telegraphs
    for (let i = this.telegraphs.length - 1; i >= 0; i--) {
      const tg = this.telegraphs[i];
      tg.timer -= dt;
      if (tg.timer <= 0) {
        if (tg.shape === 'circle') {
          this._pushEffect({ type: 'shockwave', x: tg.x, y: tg.y, maxR: tg.r * 1.15, color: tg.color || '#F43F5E', color2: '#FDE047', life: 0.32, maxLife: 0.32 });
          this._spawnBurst(tg.x, tg.y, tg.color || '#F43F5E', 10, true);
          audio.explode();
          if (this.player.iFrames <= 0 && Math.hypot(this.player.x - tg.x, this.player.y - tg.y) <= tg.r + this.player.radius * 0.4) {
            this._damageBarrier(tg.dmg || 13, tg.source || '高危区域轰炸');
            this.player.iFrames = 0.55;
            if (this.defeatSeq) return;
          }
        } else {
          const x1 = tg.x1 ?? tg.x;
          const y1 = tg.y1 ?? 60;
          const x2 = tg.x2 ?? tg.x;
          const y2 = tg.y2 ?? this.barrierY;
          const w = tg.width || 28;
          this.beams.push({ x1, y1, x2, y2, width: w, color: tg.color || '#F43F5E', life: 0.34, maxLife: 0.34 });
          audio.skyThunder();
          const dist = this._pointToSegDist(this.player.x, this.player.y, x1, y1, x2, y2);
          if (this.player.iFrames <= 0 && dist < w * 0.52 + this.player.radius * 0.5) {
            this._damageBarrier(tg.dmg || 16, tg.source || '首领高能光束');
            this.player.iFrames = 0.6;
            if (this.defeatSeq) return;
          }
        }
        this.telegraphs.splice(i, 1);
      }
    }

    if (this.paused || this.defeatSeq || this.victorySeq) return;

    // 8. EXP Gems (Awakening auto-vacuums entire screen!) & Magnetic Field Pickups
    for (let i = this.gems.length - 1; i >= 0; i--) {
      if (this.paused || this.defeatSeq || this.victorySeq) break;
      const g = this.gems[i];
      const dx = this.player.x - g.x;
      const dy = this.player.y - g.y;
      const dist = Math.hypot(dx, dy) || 1;
      if (this.awakeningTimer > 0 || g.magnet || dist < this.player.magnetR) {
        g.magnet = true;
        const spd = 510;
        g.vx = (dx / dist) * spd;
        g.vy = (dy / dist) * spd;
      } else {
        g.vx *= 0.92;
        g.vy = Math.min(72, g.vy + 105 * dt);
      }
      g.x += g.vx * dt;
      g.y += g.vy * dt;
      if (dist < 26) {
        this.gems.splice(i, 1);
        this._gainExp(g.val);
        if (this.paused || this.defeatSeq || this.victorySeq) break;
      } else if (g.y > this.h + 24) {
        this.gems.splice(i, 1);
      }
    }

    for (let i = this.pickups.length - 1; i >= 0; i--) {
      if (this.paused || this.defeatSeq || this.victorySeq) break;
      const pk = this.pickups[i];
      pk.age += dt;
      pk.y += pk.vy * dt;
      const dist = Math.hypot(this.player.x - pk.x, this.player.y - pk.y);
      if (dist < 120 && dist > 1) {
        pk.x += ((this.player.x - pk.x) / dist) * 340 * dt;
        pk.y += ((this.player.y - pk.y) / dist) * 340 * dt;
      }
      if (dist < 32) {
        this._collectPickup(pk);
        this.pickups.splice(i, 1);
        if (this.paused || this.defeatSeq || this.victorySeq) break;
      } else if (pk.y > this.barrierY + 18 || pk.age > 15) {
        this.pickups.splice(i, 1);
      }
    }

    // 9. Particles, Effects, Beams, Floats
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      if (pt.life <= 0) { this.particles.splice(i, 1); continue; }
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= 0.94;
      pt.vy *= 0.94;
    }

    for (let i = this.effects.length - 1; i >= 0; i--) {
      this.effects[i].life -= dt;
      if (this.effects[i].life <= 0) this.effects.splice(i, 1);
    }

    for (let i = this.beams.length - 1; i >= 0; i--) {
      this.beams[i].life -= dt;
      if (this.beams[i].life <= 0) this.beams.splice(i, 1);
    }

    for (let i = this.floats.length - 1; i >= 0; i--) {
      const f = this.floats[i];
      f.life -= dt;
      f.y += (f.vy != null ? f.vy : -44) * dt;
      if (f.vy != null) f.vy *= 0.91;
      if (f.life <= 0) this.floats.splice(i, 1);
    }

    // 10. DPS Window & HUD Emit
    const cutoff = this.totalTime - 2.0;
    while (this.dpsSamples.length && this.dpsSamples[0].t < cutoff) this.dpsSamples.shift();
    this.hudTick += rawDt;
    if (this.hudTick >= 0.09) {
      this.hudTick = 0;
      this._emitHud();
    }
  }

  _updateMob(e, dt, speedScale) {
    const def = MOB_DEFS[e.kind] || MOB_DEFS.hallucination;
    e.x += (e.kbVx || 0) * dt;
    e.y += (e.kbVy || 0) * dt;
    e.kbVx = (e.kbVx || 0) * 0.86;
    e.kbVy = (e.kbVy || 0) * 0.86;

    if (e.kind === 'cache') {
      // Treasure Mimic runs horizontally across upper-mid battlefield!
      e.x += e.dirX * e.spd * speedScale * dt;
      e.y += Math.sin(e.age * 7) * 28 * dt;
      if (e.x < -40 || e.x > this.w + 40) {
        e.dead = true;
      }
      return;
    }

    if (e.kind === 'crawler') {
      // Hugs left or right edge and fires diagonal lane bolts
      const targetX = e.side < 0 ? 34 : this.w - 34;
      e.x += (targetX - e.x) * Math.min(1, dt * 4);
      e.y += e.spd * speedScale * 0.58 * dt;
      e.skillTimer -= dt;
      if (e.skillTimer <= 0 && e.y > 95 && e.y < this.barrierY - 90 && this.enemyBullets.length < 40) {
        e.skillTimer = 2.4;
        const ang = Math.atan2(this.player.y - e.y, this.player.x - e.x);
        this.enemyBullets.push({ x: e.x, y: e.y, vx: Math.cos(ang) * 195, vy: Math.sin(ang) * 195, r: 5.5, color: '#22D3EE', dmg: 10, life: 4.5, source: '爬虫机械蛛 封路激光' });
      }
    } else if (e.kind === 'paywall') {
      // Hovers in upper-mid zone, fires golden 3-way volley & buffs nearby mobs
      if (e.y < this.h * 0.34) e.y += e.spd * speedScale * dt;
      e.x = Math.max(36, Math.min(this.w - 36, e.x + Math.sin(e.age * 1.8 + e.phase) * 32 * dt));
      e.skillTimer -= dt;
      if (e.skillTimer <= 0 && this.enemyBullets.length < 42) {
        e.skillTimer = 2.6;
        const base = Math.atan2(this.player.y - e.y, this.player.x - e.x);
        [-0.24, 0, 0.24].forEach((off) => {
          this.enemyBullets.push({ x: e.x, y: e.y, vx: Math.cos(base + off) * 182, vy: Math.sin(base + off) * 182, r: 6, color: '#F59E0B', dmg: 12, life: 4.5, source: '付费墙浮游炮 扇形弹幕' });
        });
      }
    } else if (e.kind === 'censor') {
      // Phases invisible briefly, blinks sideways, shoots aimed sniper shot
      e.y += e.spd * speedScale * 0.65 * dt;
      e.skillTimer -= dt;
      if (e.skillTimer <= 0.6 && e.skillTimer > 0) {
        e.phased = true;
      } else if (e.skillTimer <= 0) {
        e.phased = false;
        e.skillTimer = 3.1;
        e.x = Math.max(36, Math.min(this.w - 36, e.x + (Math.random() < 0.5 ? -58 : 58)));
        if (this.enemyBullets.length < 40) {
          const ang = Math.atan2(this.player.y - e.y, this.player.x - e.x);
          this.enemyBullets.push({ x: e.x, y: e.y, vx: Math.cos(ang) * 235, vy: Math.sin(ang) * 235, r: 6, color: '#F43F5E', dmg: 13, life: 4.2, source: '审查幽灵 自机狙' });
        }
      }
    } else if (e.kind === 'busy') {
      if (e.y < this.h * 0.44) e.y += e.spd * speedScale * dt;
      e.x = Math.max(30, Math.min(this.w - 30, e.x + Math.sin(e.age * 2 + e.phase) * 24 * dt));
      e.skillTimer -= dt;
      if (e.skillTimer <= 0 && this.telegraphs.length < 5) {
        e.skillTimer = 3.2;
        this.telegraphs.push({
          shape: 'circle',
          x: this.player.x,
          y: this.player.y,
          r: 42,
          timer: 1.05,
          maxTimer: 1.05,
          dmg: 12,
          color: '#60A5FA',
          source: '“服务器繁忙”延迟轰炸'
        });
      }
    } else if (e.kind === 'worm') {
      e.y += e.spd * speedScale * dt;
      e.x = Math.max(28, Math.min(this.w - 28, e.x + Math.sin(e.age * 3.6 + e.phase) * 34 * dt));
      e.skillTimer -= dt;
      if (e.skillTimer <= 0 && e.y > 110 && this.enemyBullets.length < 42) {
        e.skillTimer = 3.1;
        this.enemyBullets.push({ x: e.x, y: e.y - 12, vx: 0, vy: 28, r: 7.5, color: '#38BDF8', dmg: 11, life: 5.5, source: '上下文截断遗留数据球' });
      }
    } else if (e.kind === 'tokenbat') {
      e.y += e.spd * speedScale * dt;
      e.x = Math.max(24, Math.min(this.w - 24, e.x + Math.sin(e.age * 5.2 + e.phase) * 95 * dt));
    } else if (e.kind === 'cuda') {
      // High-speed zigzag charge + twin emerald CUDA bolts
      e.y += e.spd * speedScale * 0.78 * dt;
      e.x = Math.max(26, Math.min(this.w - 26, e.x + Math.sin(e.age * 4.4 + e.phase) * 78 * dt));
      e.skillTimer -= dt;
      if (e.skillTimer <= 0 && e.y > 95 && e.y < this.barrierY - 90 && this.enemyBullets.length < 44) {
        e.skillTimer = 2.5;
        const base = Math.atan2(this.player.y - e.y, this.player.x - e.x);
        [-0.16, 0.16].forEach((off) => {
          this.enemyBullets.push({ x: e.x, y: e.y, vx: Math.cos(base + off) * 205, vy: Math.sin(base + off) * 205, r: 5.8, color: '#76B900', shape: 'diamond', dmg: 13, life: 4.2, source: 'CUDA 显卡小鬼 绿光飞刃' });
        });
      }
    } else if (e.kind === 'vram') {
      // Armored HBM cooler turret hovering upper-mid + 4-way emerald fan burst
      if (e.y < this.h * 0.36) e.y += e.spd * speedScale * dt;
      e.x = Math.max(36, Math.min(this.w - 36, e.x + Math.sin(e.age * 1.6 + e.phase) * 28 * dt));
      e.skillTimer -= dt;
      if (e.skillTimer <= 0 && this.enemyBullets.length < 46) {
        e.skillTimer = 2.55;
        const base = Math.atan2(this.player.y - e.y, this.player.x - e.x);
        [-0.36, -0.12, 0.12, 0.36].forEach((off) => {
          this.enemyBullets.push({ x: e.x, y: e.y + 10, vx: Math.cos(base + off) * 185, vy: Math.sin(base + off) * 185, r: 6.2, color: '#84CC16', shape: 'crescent', dmg: 14, life: 4.5, source: 'HBM 显存炮台 翡翠扇弹' });
        });
      }
    } else if (e.kind === 'oom') {
      const dx = this.player.x - e.x;
      const dy = this.player.y - e.y;
      const d = Math.hypot(dx, dy) || 1;
      e.x += (dx / d) * e.spd * speedScale * 0.45 * dt;
      e.y += Math.max(e.spd * 0.72, (dy / d) * e.spd) * speedScale * dt;
    } else {
      e.y += e.spd * speedScale * dt;
      e.x = Math.max(24, Math.min(this.w - 24, e.x + Math.sin(e.age * 2.2 + e.phase) * 18 * dt));
    }

    // Reached barrier line
    if (e.y + e.r >= this.barrierY) {
      this._damageBarrier(e.barrierDmg || def.barrierDmg || 10, `${def.label} 突破算力防线`);
      this._pushEffect({ type: 'shockwave', x: e.x, y: this.barrierY, maxR: 52, color: '#F43F5E', color2: '#FDE047', life: 0.25, maxLife: 0.25 });
      this._spawnBurst(e.x, this.barrierY, '#F43F5E', 10, true);
      e.dead = true;
      return;
    }

    // Direct body collision with player
    if (this.player.iFrames <= 0 && Math.hypot(e.x - this.player.x, e.y - this.player.y) < e.r + this.player.radius - 4) {
      this._damageBarrier(e.kind === 'oom' ? 14 : 9, `${def.label} 近身冲撞`);
      this.player.iFrames = 0.58;
      if (e.kind === 'oom') e.dead = true;
    }
  }

  _fireCastNode(node, sx, sy, baseAngle, depth) {
    if (depth > 2) return;
    const def = node.def;
    const form = this.getForm();
    if (depth === 0) {
      audio.cast(node.id);
      this._pushEffect({ type: 'muzzle', x: sx, y: sy, ang: baseAngle, r: 15, color: this.feverTimer > 0 ? '#FDE047' : def.color, life: 0.13, maxLife: 0.13 });
    }

    const feverBonus = (depth === 0 && this.feverTimer > 0) ? 1 : 0;
    const count = depth === 0 ? Math.min(12, (node.shots || 1) + feverBonus) : Math.min(4, node.shots || 1);
    const spread = count > 1 ? Math.min(0.82, 0.15 * (count - 1)) : 0;
    const critAdd = (this.feverTimer > 0 ? 0.35 : 0) + form.critAdd + (this.loadout?.critAdd || 0);
    const lowHpRatio = Math.max(0, 1 - this.barrierHp / Math.max(1, this.barrierMaxHp));
    const grokBoost = this.loadout?.assist?.id === 'assist_grok'
      ? lowHpRatio * (this.loadout.assist.params?.maxLowHpDmg || 0.25)
      : 0;
    const hallucSpike = (this.loadout?.spikeChance > 0 && Math.random() < this.loadout.spikeChance) ? 1.35 : 1.0;
    const extraDmgMult = (1 + grokBoost) * hallucSpike;

    // Assist: Hunyuan Yin-Yang Twin Bolts every N root casts
    if (depth === 0 && this.loadout?.assist?.id === 'assist_hunyuan') {
      this.assistCastCount += 1;
      const hp = this.loadout.assist.params || {};
      if (this.assistCastCount >= (hp.everyCast || 6)) {
        this.assistCastCount = 0;
        this._fireAssistHomingBolts(2, '#E2E8F0', Math.round((28 + this.wave * 9) * (hp.dmgScale || 1)));
      }
    }

    if (def.isBeam) {
      for (let i = 0; i < count; i++) {
        const off = count === 1 ? 0 : -spread / 2 + (spread * i) / (count - 1);
        this._fireLaserBeam(node, sx, sy, baseAngle + off, depth);
      }
      return;
    }

    for (let i = 0; i < count; i++) {
      if (this.projectiles.length >= MAX_PROJECTILES) break;
      const off = count === 1 ? 0 : -spread / 2 + (spread * i) / (count - 1);
      const ang = baseAngle + off;
      const spd = def.speed * (def.boomerang ? 1 : (depth > 0 ? 0.94 : (0.95 + Math.random() * 0.1)));
      this.projectiles.push({
        x: sx,
        y: sy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - (def.boomerang && depth > 0 ? 110 : 0),
        r: def.radius * (node.sizeMult || 1) * (depth > 0 ? 0.88 : 1),
        id: node.id,
        color: def.color,
        glow: def.glow,
        damage: Math.round(node.damage * this.player.damageMult * form.dmgMult * extraDmgMult),
        pierce: (def.pierce || 0) + form.bonusPierce + (this.loadout?.bonusPierce || 0),
        armorPierce: Boolean(def.armorPierce),
        homing: def.boomerang && depth > 0 ? Math.max(node.homing || 0, 2.8) : (node.homing || 0),
        split: depth === 0 ? (node.split || 0) : 0,
        bounce: node.bounce || 0,
        chain: node.chain || 0,
        critChance: Math.min(0.95, (node.critChance || 0.14) + critAdd),
        explodeRadius: def.explodeRadius ? def.explodeRadius * Math.min(1.5, node.sizeMult || 1) : 0,
        chillSec: def.chillSec || 0,
        boomerang: Boolean(def.boomerang),
        onHit: depth < 2 ? node.onHit : null,
        onCrit: depth < 2 ? node.onCrit : null,
        depth,
        age: 0,
        spin: Math.random() * 6.28,
        life: def.boomerang ? 1.85 : ((node.bounce || 0) > 0 ? 1.38 : 2.0),
        hitSet: new Set(),
        trail: [{ x: sx, y: sy }]
      });
    }
  }

  _fireLaserBeam(node, sx, sy, ang, depth) {
    const form = this.getForm();
    const len = 760;
    const x2 = sx + Math.cos(ang) * len;
    const y2 = sy + Math.sin(ang) * len;
    const width = 18 * (node.sizeMult || 1) * (1 + (form.tier - 1) * 0.06);
    this.beams.push({ x1: sx, y1: sy, x2, y2, width, color: node.def.color, life: 0.24, maxLife: 0.24, isRainbow: true });
    this._addShake(4.2, false, -Math.cos(ang), -Math.sin(ang));

    let triggered = 0;
    const beamCritChance = Math.min(0.95, (node.critChance || 0.2) + (this.feverTimer > 0 ? 0.35 : 0) + form.critAdd);
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (!e || e.dead || e.entering) continue;
      if (this._pointToSegDist(e.x, e.y, sx, sy, x2, y2) <= e.r + width * 0.55) {
        const isCrit = Math.random() < beamCritChance;
        const critMult = this.player.critDmgMult + (this.synergies.has('overclock_crit') ? 0.4 : 0);
        const dmg = Math.round(node.damage * this.player.damageMult * form.dmgMult * (isCrit ? critMult : 1));
        this._damageEnemy(e, dmg, isCrit, '#38BDF8', Math.cos(ang) * 40, Math.sin(ang) * 40, null, true);

        if (depth < 2 && triggered < 3) {
          if (node.onHit) {
            triggered += 1;
            this._triggerPayload(node.onHit, e, ang, depth + 1, false);
          }
          if (isCrit && node.onCrit) {
            triggered += 1;
            this._triggerPayload(node.onCrit, e, ang, depth + 1, true);
          }
        }
      }
    }
  }

  _triggerPayload(payloadNode, e, fallbackAng, depth, isCritTrigger = false) {
    const x = e.x;
    const y = e.y;
    const nextTgt = this._findNearestEnemy(x, y, e.dead ? new Set([e]) : new Set([e]), 360);
    let sx = x;
    let sy = y;
    let ta = fallbackAng;

    if (payloadNode.def.isBeam) {
      if (nextTgt) {
        ta = Math.atan2(nextTgt.y - y, nextTgt.x - x);
      } else {
        sx = this.player.x;
        sy = this.player.y - 16;
        ta = Math.atan2(y - sy, x - sx);
      }
      this._fireCastNode(payloadNode, sx, sy, ta, depth);
    } else if (!e.dead && payloadNode.def.explodeRadius > 0) {
      // Spawn slightly behind impact target aimed straight into it so AoE payloads ALWAYS detonate on target!
      sx = x - Math.cos(fallbackAng) * 14;
      sy = y - Math.sin(fallbackAng) * 14;
      this._fireCastNode(payloadNode, sx, sy, fallbackAng, depth);
    } else if (nextTgt) {
      ta = Math.atan2(nextTgt.y - y, nextTgt.x - x);
      this._fireCastNode(payloadNode, sx, sy, ta, depth);
    } else if (payloadNode.def.explodeRadius > 0) {
      // Target died with no neighbor in range: still bloom the AoE Nova visibly!
      const rad = payloadNode.def.explodeRadius * (payloadNode.sizeMult || 1);
      audio.explode();
      this._pushEffect({
        type: payloadNode.id === 'kv_frost' ? 'frostnova' : 'firenova',
        x, y, maxR: rad,
        color: payloadNode.def.color, color2: '#FDE047', life: 0.28, maxLife: 0.28
      });
      this._spawnBurst(x, y, payloadNode.def.color, 8, true);
      if (depth < 2) {
        if (payloadNode.onHit) {
          this._triggerPayload(payloadNode.onHit, e, fallbackAng, depth + 1, false);
        } else if (payloadNode.onCrit) {
          const rollCrit = Math.random() < Math.min(0.95, (payloadNode.critChance || 0.12) + (this.feverTimer > 0 ? 0.35 : 0));
          if (rollCrit) this._triggerPayload(payloadNode.onCrit, e, fallbackAng, depth + 1, true);
        }
      }
    } else {
      this._fireCastNode(payloadNode, sx, sy, ta, depth);
    }

    this._pushEffect({
      type: 'sigil',
      x, y,
      r: isCritTrigger ? 30 : 24,
      color: isCritTrigger ? '#F59E0B' : '#E879F9',
      life: 0.24,
      maxLife: 0.24
    });
    audio.triggerChain();
    if (this.synergies.has('cot_engine') && this.cotUltCooldown <= 0) {
      this.cotUltCooldown = 0.45;
      this._addUltCharge(0.95);
    }
    if (isCritTrigger && this.synergies.has('overclock_crit')) {
      this._pushEffect({ type: 'shockwave', x, y, maxR: 72, color: '#F59E0B', color2: '#FDE047', life: 0.26, maxLife: 0.26 });
    }
  }

  _onProjectileHit(p, e) {
    const isCrit = Math.random() < p.critChance;
    const critMult = this.player.critDmgMult + (this.synergies.has('overclock_crit') ? 0.4 : 0);
    let dmg = Math.round(p.damage * (isCrit ? critMult : 1));

    // Claude Sanctuary brief reflect shield
    let shieldBlocked = false;
    if (e.shieldTimer > 0) {
      dmg = Math.max(5, Math.round(dmg * 0.48));
      shieldBlocked = true;
    }

    // Liquid-Cooling Phase Melt Reaction (1.65x!)
    let customLabel = null;
    const isMelt = p.id === 'gpu_overheat' && e.chillTimer > 0;
    if (isMelt) {
      dmg = Math.round(dmg * 1.65);
      e.chillTimer = 0;
      customLabel = `液冷核爆 ${dmg}!`;
      this._pushEffect({ type: 'shockwave', x: e.x, y: e.y, maxR: 96, color: '#FB923C', color2: '#22D3EE', life: 0.3, maxLife: 0.3 });
      this._addShake(6.5, false);
    }

    if (p.chillSec > 0) e.chillTimer = Math.max(e.chillTimer || 0, p.chillSec);

    const kbResist = e.isBoss ? 0.06 : (MOB_DEFS[e.kind]?.kbResist ?? 1);
    const spd = Math.hypot(p.vx, p.vy) || 1;
    const kbPow = p.explodeRadius > 0 ? 58 : (p.id === 'moe_lance' ? 46 : 34);
    this._damageEnemy(
      e, dmg, isCrit || isMelt, shieldBlocked ? '#94A3B8' : (isMelt ? '#FB923C' : p.color),
      (p.vx / spd) * kbPow * kbResist,
      Math.max(-32, Math.min(-10, (p.vy / spd) * kbPow * 0.6)) * kbResist,
      customLabel,
      p.armorPierce || p.bouncedOnce || p.explodeRadius > 0
    );

    // Crisp directional impact slash spark on EVERY hit!
    this._pushEffect({
      type: 'slash',
      x: p.x + (Math.random() - 0.5) * 6,
      y: p.y + (Math.random() - 0.5) * 6,
      ang: Math.atan2(p.vy, p.vx) + (Math.random() - 0.5) * 0.75,
      len: isCrit ? 40 : (p.id === 'context_blade' ? 36 : 25),
      color: isCrit ? '#FDE047' : p.color,
      life: isCrit ? 0.21 : 0.15,
      maxLife: isCrit ? 0.21 : 0.15
    });
    if (p.id === 'moe_lance') {
      this._pushEffect({ type: 'shockwave', x: p.x, y: p.y, maxR: 26, color: '#38BDF8', color2: '#FDE047', life: 0.16, maxLife: 0.16 });
    }
    if (isCrit) {
      this._addShake(4.8, false);
      this._pushEffect({ type: 'shockwave', x: e.x, y: e.y, maxR: 36, color: '#FDE047', color2: '#BAE6FD', life: 0.19, maxLife: 0.19 });
    } else {
      this._addShake(1.8, false);
    }
    this._spawnBurst(p.x, p.y, isCrit ? '#FDE047' : p.color, isCrit ? 9 : 5, true);
    const sfxHit = SKIN_ATK_FX[this.skin];
    if (sfxHit && this.particles.length < MAX_PARTICLES - 10) {
      this._spawnBurst(p.x, p.y, isCrit ? sfxHit.accent : sfxHit.primary, isCrit ? 4 : 2, true);
    }

    // AoE Explosion
    if (p.explodeRadius > 0) {
      audio.explode();
      this._addShake(p.id === 'gpu_overheat' ? 6.8 : 5.0, false);
      const fxType = p.id === 'kv_frost' ? 'frostnova' : 'firenova';
      this._pushEffect({ type: fxType, x: p.x, y: p.y, maxR: p.explodeRadius * 1.08, color: p.color, color2: '#FDE047', life: 0.32, maxLife: 0.32 });
      this._spawnBurst(p.x, p.y, p.color, p.id === 'gpu_overheat' ? 14 : 11, true);
      if (p.id === 'gpu_overheat') this._spawnBurst(p.x, p.y, '#FDE047', 6, true);
      for (const other of this.enemies) {
        if (other === e || other.dead || other.entering) continue;
        if (Math.hypot(other.x - p.x, other.y - p.y) <= p.explodeRadius + other.r) {
          if (p.chillSec > 0) other.chillTimer = Math.max(other.chillTimer || 0, p.chillSec * 0.85);
          const pa = Math.atan2(other.y - p.y, other.x - p.x);
          this._damageEnemy(other, Math.round(dmg * 0.7), false, p.color, Math.cos(pa) * 32, -16, null, true);
        }
      }
    }

    // Model Distillation Split
    if (p.split > 0 && p.depth < 1) {
      for (let s = 0; s < p.split; s++) {
        if (this.projectiles.length >= MAX_PROJECTILES) break;
        const sa = (Math.PI * 2 * s) / p.split + Math.random() * 0.4;
        this.projectiles.push({
          x: p.x, y: p.y,
          vx: Math.cos(sa) * 370, vy: Math.sin(sa) * 370,
          r: Math.max(5, p.r * 0.56),
          id: p.id, color: '#FBBF24', glow: 'rgba(251,191,36,0.75)',
          damage: Math.max(7, Math.round(p.damage * 0.5)),
          pierce: 0, homing: 6.2, split: 0, bounce: 0, chain: 0,
          critChance: p.critChance * 0.65, explodeRadius: 0, chillSec: p.chillSec * 0.5,
          boomerang: false, onHit: null, onCrit: null, depth: p.depth + 1,
          age: 0, spin: 0, life: 1.05, hitSet: new Set([e]), trail: [{ x: p.x, y: p.y }]
        });
      }
    }

    // Multi-Agent Chain Lightning
    if (p.chain > 0) {
      let cur = e;
      const visited = new Set([e]);
      for (let k = 0; k < p.chain; k++) {
        const nxt = this._findNearestEnemy(cur.x, cur.y, visited, 175);
        if (!nxt) break;
        visited.add(nxt);
        this._pushEffect({ type: 'arc', x1: cur.x, y1: cur.y, x2: nxt.x, y2: nxt.y, color: '#818CF8', life: 0.18, maxLife: 0.18 });
        this._damageEnemy(nxt, Math.max(6, Math.round(dmg * 0.62)), false, '#818CF8', 0, -24, null, true);
        cur = nxt;
      }
      audio.zap();
    }

    // Compute Sky-Thunder Synergy
    if (this.synergies.has('compute_thunder') && (p.id === 'moe_lance' || p.chain > 0) && Math.random() < 0.26) {
      this._triggerSkyThunder(e.x, e.y, Math.round(dmg * 1.2));
    }

    // Dual Trigger Execution: <think> Hit-Trigger + MCP Crit-Trigger (capped once per carrier!)
    if (p.depth < 2) {
      if (p.onHit && !p.triggeredOnHit) {
        p.triggeredOnHit = true;
        this._triggerPayload(p.onHit, e, Math.atan2(p.vy, p.vx), p.depth + 1, false);
      }
      if (isCrit && p.onCrit && !p.triggeredOnCrit) {
        p.triggeredOnCrit = true;
        this._triggerPayload(p.onCrit, e, Math.atan2(p.vy, p.vx), p.depth + 1, true);
      }
    }
  }

  _fireWhaleFallRing(node) {
    const count = 8;
    for (let i = 0; i < count; i++) {
      if (this.projectiles.length >= MAX_PROJECTILES) break;
      const a = (Math.PI * 2 * i) / count;
      this.projectiles.push({
        x: this.player.x, y: this.player.y - 8,
        vx: Math.cos(a) * 370, vy: Math.sin(a) * 370,
        r: 7.5, id: 'whale_tide', color: '#38BDF8', glow: 'rgba(56,189,248,0.75)',
        damage: Math.max(7, Math.round(node.damage * this.player.damageMult * 0.52)),
        pierce: 0, homing: 7.2, split: 0, bounce: 0, chain: 0,
        critChance: 0.22, explodeRadius: 0, chillSec: 0, boomerang: false,
        onHit: null, onCrit: null, depth: 2, age: 0, spin: 0, life: 1.4,
        hitSet: new Set(), trail: [{ x: this.player.x, y: this.player.y - 8 }]
      });
    }
    this._addShake(4.2, false);
    this._pushEffect({ type: 'shockwave', x: this.player.x, y: this.player.y, maxR: 84, color: '#38BDF8', life: 0.26, maxLife: 0.26 });
  }

  _fireFunnelBolts(form, node, primaryTarget) {
    const count = form.funnels;
    if (!count || !this.player) return;
    const tgt = primaryTarget && !primaryTarget.dead
      ? primaryTarget
      : this._findNearestEnemy(this.player.x, this.player.y, null, this._getCastRange());
    if (!tgt) return;

    // Clean converging precision funnel laser beams (zero stray bullet spam!)
    const orbitR = 44 + form.tier * 2;
    const totalDmg = Math.max(14, Math.round((node.damage || 24) * this.player.damageMult * form.dmgMult * (0.45 + form.tier * 0.14)));
    for (let k = 0; k < count; k++) {
      const orbAng = this.totalTime * 2.5 + (Math.PI * 2 * k) / count;
      const fx = this.player.x + Math.cos(orbAng) * orbitR;
      const fy = this.player.y - 6 + Math.sin(orbAng) * orbitR * 0.65;
      this.beams.push({
        x1: fx, y1: fy,
        x2: tgt.x + (Math.random() - 0.5) * 10, y2: tgt.y + (Math.random() - 0.5) * 10,
        width: 4.2 + form.tier * 0.5,
        color: k % 2 === 0 ? form.color : form.color2,
        life: 0.14,
        maxLife: 0.14,
        isRainbow: form.tier >= 5
      });
    }
    const isCrit = Math.random() < (0.25 + form.critAdd);
    const critMult = isCrit ? (this.player.critDmgMult || 1.85) : 1;
    this._damageEnemy(tgt, Math.round(totalDmg * critMult), isCrit, form.color, 0, -14, null, form.tier >= 4);
    this._pushEffect({ type: 'shockwave', x: tgt.x, y: tgt.y, maxR: 28 + form.tier * 4, color: form.color, color2: form.color2, life: 0.18, maxLife: 0.18 });
  }

  _fireWingPulse(form, node, baseAng) {
    if (!this.player || this.projectiles.length >= MAX_PROJECTILES) return;
    const dmg = Math.max(22, Math.round((node.damage || 28) * this.player.damageMult * form.dmgMult * 1.35));
    const sx = this.player.x;
    const sy = this.player.y - 14;
    this.projectiles.push({
      x: sx, y: sy,
      vx: Math.cos(baseAng) * 440, vy: Math.sin(baseAng) * 440,
      r: 18 + form.tier * 2,
      id: 'wing_slash',
      color: form.color,
      glow: form.color2,
      damage: dmg,
      pierce: 6 + form.tier,
      armorPierce: true,
      homing: 1.8,
      split: 0, bounce: 0, chain: 0,
      critChance: 0.35 + form.critAdd,
      explodeRadius: 0, chillSec: 0, boomerang: false,
      onHit: null, onCrit: null, depth: 2, age: 0, spin: 0, life: 1.15,
      hitSet: new Set(), trail: [{ x: sx, y: sy }]
    });
    this._pushEffect({ type: 'shockwave', x: sx, y: sy, maxR: 56, color: form.color, color2: form.color2, life: 0.22, maxLife: 0.22 });
  }

  _fireGrazeCounter(form) {
    if (!this.player) return;
    // Clean radial shockwave + instant lock-on lightning arcs to nearby enemies (zero stray bullets!)
    const maxTargets = form.tier >= 5 ? 6 : 4;
    const dmg = Math.round((68 + this.wave * 20) * this.player.damageMult * form.dmgMult);
    const targets = this.enemies
      .filter((e) => e && !e.dead && !e.entering)
      .sort((a, b) => Math.hypot(a.x - this.player.x, a.y - this.player.y) - Math.hypot(b.x - this.player.x, b.y - this.player.y))
      .slice(0, maxTargets);
    for (const tgt of targets) {
      this._pushEffect({ type: 'arc', x1: this.player.x, y1: this.player.y - 6, x2: tgt.x, y2: tgt.y, color: form.color2, life: 0.24, maxLife: 0.24 });
      this._damageEnemy(tgt, dmg, true, form.color2, 0, -18, null, true);
    }
    audio.zap();
    this._pushEffect({ type: 'shockwave', x: this.player.x, y: this.player.y, maxR: 112, color: form.color, color2: form.color2, life: 0.3, maxLife: 0.3 });
    if (this.floats.length < MAX_FLOATS) {
      this.floats.push({ x: this.player.x, y: this.player.y - 34, vy: -42, text: form.tier >= 5 ? '神格圣雷!' : '圣环反击!', color: form.color2, size: 13, crit: true, life: 0.55, maxLife: 0.55 });
    }
  }

  _triggerSingularityStrike(form, node) {
    const tgt = this.activeBoss && !this.activeBoss.dead
      ? this.activeBoss
      : this._findNearestEnemy(this.player.x, this.player.y, null, this._getCastRange());
    if (!tgt) return;
    const dmg = Math.max(36, Math.round((node.damage || 35) * this.player.damageMult * form.dmgMult * 1.65));
    audio.skyThunder();
    this.beams.push({ x1: tgt.x, y1: 44, x2: tgt.x, y2: tgt.y + 18, width: 28, color: '#E879F9', life: 0.3, maxLife: 0.3, isRainbow: true });
    this._pushEffect({ type: 'shockwave', x: tgt.x, y: tgt.y, maxR: 94, color: '#E879F9', color2: '#FDE047', life: 0.34, maxLife: 0.34 });
    this._spawnBurst(tgt.x, tgt.y, '#E879F9', 10, true);
    for (const other of this.enemies) {
      if (other.dead || other.entering) continue;
      if (Math.hypot(other.x - tgt.x, other.y - tgt.y) <= 94 + other.r) {
        this._damageEnemy(other, dmg, true, '#E879F9', 0, 0, null, true);
      }
    }
  }

  _triggerSkyThunder(tx, ty, dmg) {
    audio.skyThunder();
    this.beams.push({ x1: tx, y1: 0, x2: tx, y2: ty + 14, width: 22, color: '#60A5FA', life: 0.22, maxLife: 0.22 });
    this._pushEffect({ type: 'shockwave', x: tx, y: ty, maxR: 72, color: '#60A5FA', color2: '#FDE047', life: 0.26, maxLife: 0.26 });
    for (const other of this.enemies) {
      if (other.dead) continue;
      if (Math.hypot(other.x - tx, other.y - ty) <= 72 + other.r) {
        this._damageEnemy(other, dmg, true, '#60A5FA', 0, 0, null, true);
      }
    }
  }

  _activateFever(duration = 5.2, bannerTitle = '手搓 PTX 汇编 · 齐射 +1 & 暴击率 +35%') {
    this.feverTimer = Math.max(this.feverTimer, duration);
    this.feverCooldown = duration + 16;
    audio.fever();
    this.screenFlash = 0.16;
    this.screenFlashColor = '#38BDF8';
    this._addShake(3.6, true);
    this._pushEffect({ type: 'shockwave', x: this.player.x, y: this.player.y, maxR: 155, color: '#38BDF8', color2: '#FDE047', life: 0.36, maxLife: 0.36 });
    this.cb.onWaveBanner?.('OVERCLOCK FEVER', bannerTitle);
  }

  _spawnFormation(kind, pattern = 'v') {
    const n = kind === 'ratelimit' || kind === 'quant' ? 3 : 5;
    const baseX = 72 + Math.random() * Math.max(40, this.w - 144);
    const hudClear = this._hudBottomY();
    const entryBase = this.activeBoss ? Math.max(158, hudClear + 26) : Math.max(118, hudClear + 22);
    for (let i = 0; i < n; i++) {
      const eliteChance = this.wave <= 9 ? 0.48 : 0.45;
      const isLeaderElite = pattern === 'v' && i === Math.floor(n / 2) && this.wave >= 2 && Math.random() < eliteChance;
      const e = this._spawnEnemy(kind, false, isLeaderElite);
      if (!e) continue;
      const offset = i - (n - 1) / 2;
      if (pattern === 'v') {
        e.x = Math.max(26, Math.min(this.w - 26, baseX + offset * 38));
        e.y = 22 + Math.abs(offset) * 10;
        e.entryTargetY = entryBase + (2 - Math.abs(offset)) * 22;
      } else if (pattern === 'row') {
        e.x = Math.max(28, Math.min(this.w - 28, ((i + 0.5) / n) * this.w));
        e.y = 22;
        e.entryTargetY = entryBase + (i % 2) * 18;
      } else {
        e.x = i % 2 === 0 ? 38 + i * 12 : this.w - 38 - i * 12;
        e.y = 22 + i * 8;
        e.entryTargetY = entryBase + i * 16;
      }
    }
  }

  _spawnPickup(x, y, forceKind = null) {
    const maxPickups = this.wave >= 4 ? 3 : 2;
    if (this.pickups.length >= maxPickups && !forceKind) return;
    const allowChest = this.wave >= 3;
    const roll = Math.random();
    let pickId = forceKind;
    if (!pickId) {
      if (this.wave >= 10 && this.wave <= 15) {
        // W.10-W.15 controlled sustain: low defensive weights + 9s per-type cooldown + 1-on-screen cap!
        const hpRatio = this.barrierHp / Math.max(1, this.barrierMaxHp);
        const hasHealOnField = this.pickups.some((p) => p.id === 'heal');
        const hasShieldOnField = this.pickups.some((p) => p.id === 'shield');
        const healReady = !hasHealOnField && (this.totalTime - (this.lastHealDropAt ?? -99) >= 9.0);
        const shieldReady = !hasShieldOnField && (this.totalTime - (this.lastShieldDropAt ?? -99) >= 9.0);
        const healCut = (!healReady || hpRatio >= 0.90) ? 0 : (hpRatio < 0.55 ? 0.13 : 0.05);
        const shieldUnlocked = this.wave >= 9 || (this.shieldGenLv || 0) > 0;
        const needShield = shieldUnlocked && (this.shieldCount || 0) < this._getMaxShields();
        const shieldCut = (shieldReady && needShield) ? 0.11 : 0;
        if (roll < healCut) pickId = 'heal';
        else if (roll < healCut + shieldCut) pickId = 'shield';
        else if (roll > 0.93) pickId = 'chest';
        else {
          // Redistribute remaining share smoothly to fun offensive pickups (frenzy / magnet / ult)
          const rem = (roll - (healCut + shieldCut)) / Math.max(0.01, 0.93 - (healCut + shieldCut));
          pickId = rem < 0.36 ? 'frenzy' : (rem < 0.68 ? 'magnet' : 'ult');
        }
      } else if (this.wave >= 4) {
        const lowHp = this.barrierHp < this.barrierMaxHp * 0.62;
        const healCut = this.wave >= 10 ? (lowHp ? 0.24 : 0.14) : (lowHp ? 0.34 : 0.22);
        const shieldUnlocked = this.wave >= 9 || (this.shieldGenLv || 0) > 0;
        const needShield = shieldUnlocked && (this.shieldCount || 0) < this._getMaxShields();
        const shieldCut = shieldUnlocked ? (needShield ? 0.24 : 0.08) : 0;
        if (roll < healCut) pickId = 'heal';
        else if (roll < healCut + shieldCut) pickId = 'shield';
        else if (roll < healCut + shieldCut + 0.22) pickId = 'magnet';
        else if (roll < healCut + shieldCut + 0.44) pickId = 'frenzy';
        else if (roll > 0.92) pickId = 'chest';
        else pickId = 'ult';
      } else {
        pickId = roll < 0.36 ? 'magnet' : roll < 0.68 ? 'frenzy' : roll < 0.84 ? 'ult' : (allowChest && roll > 0.93) ? 'chest' : 'heal';
      }
    }
    if (!forceKind) {
      if (pickId === 'heal') this.lastHealDropAt = this.totalTime;
      else if (pickId === 'shield') this.lastShieldDropAt = this.totalTime;
    }
    const kinds = {
      magnet: { id: 'magnet', label: '全图吸附', color: '#38BDF8', icon: 'icon-relic-magnet' },
      frenzy: { id: 'frenzy', label: '算力超频', color: '#F59E0B', icon: 'icon-relic-haste' },
      heal:   { id: 'heal',   label: '防线热修', color: '#34D399', icon: 'icon-relic-heal' },
      shield: { id: 'shield', label: '护盾矩阵', color: '#22D3EE', icon: 'icon-shield' },
      ult:    { id: 'ult',    label: '思维充能', color: '#A78BFA', icon: 'icon-relic-ult' },
      chest:  { id: 'chest',  label: '词条宝箱', color: '#FDE047', icon: 'icon-trophy' },
      ticket: { id: 'ticket', label: '算力抽卡券 +1', color: '#E879F9', icon: 'icon-trophy' }
    };
    const pk = kinds[pickId] || kinds.magnet;
    this.pickups.push({ ...pk, x: Math.max(30, Math.min(this.w - 30, x)), y, vy: 42, age: 0 });
  }

  _collectPickup(pk) {
    if (pk.id === 'ticket') audio.gachaTicket();
    else audio.pickup();
    this._pushEffect({ type: 'shockwave', x: pk.x, y: pk.y, maxR: pk.id === 'ticket' ? 92 : 68, color: pk.color, life: 0.28, maxLife: 0.28 });
    if (pk.id === 'magnet') {
      for (const g of this.gems) g.magnet = true;
    } else if (pk.id === 'frenzy') {
      this._activateFever(6.0, '拾取超频核 · 攻速齐射暴走！');
    } else if (pk.id === 'heal') {
      const healVal = this.wave >= 6 ? 22 : 20;
      this.barrierHp = Math.min(this.barrierMaxHp, this.barrierHp + healVal);
    } else if (pk.id === 'shield') {
      this._grantShield(1, '拾取护盾 +1', '#22D3EE');
    } else if (pk.id === 'ult') {
      this._addUltCharge(24, true);
    } else if (pk.id === 'ticket') {
      this.gachaTicketsFound += 1;
      this._spawnBurst(pk.x, pk.y, '#FDE047', 16, true);
    } else if (pk.id === 'chest') {
      if (!this.paused && !this.defeatSeq && !this.victorySeq) {
        if (this.cb.shouldAutoConvertUpgrade?.({ isChest: true })) {
          this.applyOverflowSupply('满星宝箱转化');
        } else {
          this.paused = true;
          this._clearActiveInputs();
          audio.setBgmMuffled(true);
          audio.levelUp();
          this.cb.onLevelUp?.({ reason: '拾取黄金词条箱 · 免费自选强力词条', bonusSlot: false });
        }
      }
    }
    if (this.floats.length < MAX_FLOATS) {
      this.floats.push({ x: pk.x, y: pk.y - 10, text: pk.label, color: pk.color, size: pk.id === 'ticket' ? 14 : 13, crit: true, life: 0.72, maxLife: 0.72 });
    }
  }

  _damageEnemy(e, dmg, isCrit, color, kbX = 0, kbY = 0, customLabel = null, ignoreShield = false) {
    if (!e || e.dead) return;
    let effectiveDmg = dmg;
    let floatLabel = customLabel;

    // Brief entrance protection on Bosses and newly arrived Wave 4+ mobs so they can visibly march into the arena
    if (e.isBoss && (e.enterAlpha ?? 1) < 0.95) {
      effectiveDmg = Math.max(4, Math.round(effectiveDmg * 0.35));
    } else if (!e.isBoss && e.spawnArmorTimer > 0) {
      effectiveDmg = Math.max(4, Math.round(effectiveDmg * 0.55));
    }

    // Combo crit bonus for 557 Quant assist
    if (isCrit && this.combo >= 15 && this.loadout?.assist?.id === 'skin_quant') {
      effectiveDmg = Math.round(effectiveDmg * (1 + (this.loadout.assist.params?.comboCritDmg || 0.18)));
    }

    // 429 Shield Knight breakable front shield + satisfying BREAK!! stun payoff!
    if (e.shield > 0 && !ignoreShield) {
      const shieldBonus = 1 + (this.loadout?.shieldDmgAdd || 0);
      const absorbed = Math.round(effectiveDmg * 0.72 * shieldBonus);
      e.shield -= absorbed;
      effectiveDmg = Math.max(3, Math.round(effectiveDmg * 0.32 * shieldBonus));
      if (e.shield <= 0) {
        e.shield = 0;
        e.stunTimer = 1.25;
        floatLabel = 'BREAK!!';
        audio.explode();
        this._addShake(4.2, false);
        this._addHitstop(0.024, true);
        this._pushEffect({ type: 'shockwave', x: e.x, y: e.y, maxR: 54, color: '#38BDF8', color2: '#FDE047', life: 0.26, maxLife: 0.26 });
        this._spawnBurst(e.x, e.y, '#38BDF8', 10, true);
      }
    }

    e.hp -= effectiveDmg;
    // Assist: PTX Welding Crit Spark splash!
    if (isCrit && customLabel !== 'PTX焊弧' && this.loadout?.assist?.id === 'skin_ptx') {
      const ratio = this.loadout.assist.params?.weldDmgRatio || 0.3;
      const nearby = this._findNearestEnemy(e.x, e.y, new Set([e]), 115);
      if (nearby) {
        this._spawnBurst(e.x, e.y, '#F97316', 5, true);
        this._damageEnemy(nearby, Math.max(6, Math.round(effectiveDmg * ratio)), false, '#F97316', 0, 0, 'PTX焊弧', false);
      }
    }
    e.hitFlash = 1;
    e.hitSquash = 1;
    if (!e.isBoss) {
      const kScale = e.isElite ? 0.42 : (e.shield > 0 ? 0.5 : 1);
      e.kbVx = (e.kbVx || 0) * 0.35 + kbX * kScale;
      e.kbVy = (e.kbVy || 0) * 0.35 + kbY * kScale;
    }
    this.dpsSamples.push({ t: this.totalTime, dmg: effectiveDmg });
    audio.hit(isCrit || floatLabel === 'BREAK!!', this.combo);

    // Quant Golem 50% HP Split ("量化压缩")
    if (e.kind === 'quant' && !e.quantSplitDone && e.hp > 0 && e.hp <= e.maxHp * 0.5) {
      e.quantSplitDone = true;
      for (const side of [-24, 24]) {
        const mini = this._spawnEnemy('quant', true, false);
        if (mini) {
          mini.entering = false;
          mini.x = Math.max(24, Math.min(this.w - 24, e.x + side));
          mini.y = e.y;
          mini.r = 15;
          mini.hp = Math.round(e.maxHp * 0.32);
          mini.maxHp = mini.hp;
          mini.exp = 3;
          mini.spd = 92;
          mini.quantSplitDone = true;
        }
      }
      this._pushEffect({ type: 'shockwave', x: e.x, y: e.y, maxR: 48, color: '#818CF8', life: 0.24, maxLife: 0.24 });
    }

    if (!this.clarityMode || isCrit || floatLabel) {
      if (this.floats.length < MAX_FLOATS) {
        const fx = e.isBoss
          ? e.x + (Math.random() < 0.5 ? -1 : 1) * (e.r * 0.66 + Math.random() * 14)
          : e.x + (Math.random() - 0.5) * 24;
        const fy = e.isBoss
          ? e.y - e.r * 0.2 + (Math.random() - 0.5) * 26
          : e.y - e.r - 6;
        const isBig = isCrit || Boolean(floatLabel);
        this.floats.push({
          x: fx,
          y: fy,
          vy: isBig ? -70 : -44,
          text: floatLabel || (isCrit ? `${effectiveDmg}!` : String(effectiveDmg)),
          color: floatLabel === 'BREAK!!' ? '#38BDF8' : (floatLabel && floatLabel.includes('液冷') ? '#F0ABFC' : (floatLabel ? '#FDE047' : (isCrit ? '#FDE047' : '#E2E8F0'))),
          size: floatLabel ? 16.5 : (isCrit ? 14.5 : 11.5),
          crit: isBig,
          life: isBig ? 0.62 : 0.44,
          maxLife: isBig ? 0.62 : 0.44
        });
      }
    }

    if (e.hp <= 0) {
      e.dead = true;
      this.kills += 1;
      this.killPickupCounter += 1;
      // 403 Firewall Shield Generator Relic: every 35/26/20 kills auto-refreshes +1 shield!
      if ((this.shieldGenLv || 0) > 0) {
        const maxS = this._getMaxShields();
        if (maxS > 0 && (this.shieldCount || 0) < maxS) {
          this.shieldKillProgress += e.isBoss ? 8 : (e.isElite ? 3 : 1);
          if (this.shieldKillProgress >= this._getShieldKillReq()) {
            this.shieldKillProgress = 0;
            this._grantShield(1, '防火墙续盾 +1', '#22D3EE');
          }
        }
      }
      this.combo += 1;
      this.comboTimer = 3.2;
      this.comboPop = 1;
      if (this.combo >= 36 && this.feverCooldown <= 0 && this.feverTimer <= 0) {
        this._activateFever(5.2, '36 连击达成 · 算力超频暴走！');
      }

      const inLateBand = this.wave >= 10 && this.wave <= 15;
      const eliteDropChance = inLateBand ? 0.45 : (this.wave >= 4 ? 0.65 : 0.58);
      const killThreshold = inLateBand ? 34 : (this.wave >= 4 ? 22 : 30);
      if (e.isElite && Math.random() < eliteDropChance) {
        this._spawnPickup(e.x, e.y);
      } else if (this.killPickupCounter >= killThreshold) {
        this.killPickupCounter = 0;
        this._spawnPickup(e.x, e.y);
      }

      const comboMult = this.combo >= 25 ? 1.6 : (this.combo >= 12 ? 1.25 : 1);
      this.score += Math.round((e.score || 50) * comboMult * (this.diff?.scoreMult || 1));
      this._addUltCharge(e.isBoss ? 14 : e.isElite ? 2.4 : 0.48);
      audio.kill(e.isBoss || e.isElite, this.combo);

      // Satisfying Kill Pop Ring + Directional Burst!
      this._pushEffect({
        type: 'shockwave',
        x: e.x,
        y: e.y,
        maxR: e.isBoss ? 155 : (e.isElite ? 76 : 40),
        color: (e.isBoss || e.isElite) ? '#FDE047' : (e.color || '#38BDF8'),
        color2: '#FEF08A',
        life: e.isBoss ? 0.48 : (e.isElite ? 0.32 : 0.22),
        maxLife: e.isBoss ? 0.48 : (e.isElite ? 0.32 : 0.22)
      });

      // Death mechanics for special mobs!
      if (!e.isBoss) {
        if (e.kind === 'hallucination' && !e.isMini && (e.isElite || Math.random() < 0.26) && this.enemies.length < 48) {
          for (const ox of [-16, 16]) {
            const sub = this._spawnEnemy('hallucination', true, false);
            if (sub) {
              sub.entering = false;
              sub.x = Math.max(20, Math.min(this.w - 20, e.x + ox));
              sub.y = e.y;
              sub.r = 12;
              sub.hp = Math.max(16, Math.round(e.maxHp * 0.36));
              sub.maxHp = sub.hp;
              sub.exp = 2;
              sub.spd = e.spd * 1.2;
              sub.isMini = true;
            }
          }
        } else if (e.kind === 'oom' && e.chillTimer <= 0 && this.enemyBullets.length < 44) {
          for (let k = 0; k < 4; k++) {
            const a = (Math.PI / 2) * k + Math.PI / 4;
            this.enemyBullets.push({ x: e.x, y: e.y, vx: Math.cos(a) * 145, vy: Math.sin(a) * 145, r: 5.5, color: '#FB7185', dmg: 10, life: 3.4, source: 'OOM 爆显存四向余烬' });
          }
        } else if (e.kind === 'gradient' && this.enemyBullets.length < 48) {
          for (let k = 0; k < 8; k++) {
            const a = (Math.PI * 2 * k) / 8;
            this.enemyBullets.push({ x: e.x, y: e.y, vx: Math.cos(a) * 125, vy: Math.sin(a) * 125, r: 5.5, color: '#E879F9', dmg: 10, life: 4.4, source: '梯度爆炸 8向环形弹幕' });
          }
        } else if (e.kind === 'cache') {
          this._spawnPickup(e.x, e.y, this.wave >= 3 && Math.random() < 0.45 ? 'chest' : null);
          // Scheme C In-run Gacha Link: Cache Mimic can drop a real Gacha Ticket (up to 2/run)!
          if (this.gachaTicketsFound < 2 && Math.random() < 0.62) {
            this._spawnPickup(Math.max(34, Math.min(this.w - 34, e.x + 24)), e.y - 10, 'ticket');
          }
          if (this.loadout?.cacheBonusTokens > 0) {
            this.bonusGachaTokens += this.loadout.cacheBonusTokens;
            if (this.floats.length < MAX_FLOATS) {
              this.floats.push({ x: e.x, y: e.y - 24, text: `+${this.loadout.cacheBonusTokens} 算力`, color: '#FACC15', size: 12, crit: true, life: 0.85, maxLife: 0.85 });
            }
            if (this.loadout?.assist?.id === 'skin_fortune') {
              this._triggerAssistBark(this.loadout.assist.card.bark, '#EAB308');
            }
          }
          this._spawnBurst(e.x, e.y, '#FBBF24', 18, true);
        }
      }

      // Assist: Llama Open-Source Knight grants bonus Ult charge on Elite / Boss kills
      if ((e.isBoss || e.isElite) && this.loadout?.assist?.id === 'assist_llama') {
        const gain = this.loadout.assist.params?.eliteUlt || 6;
        this._addUltCharge(gain, true);
        if (e.isBoss) this._triggerAssistBark(this.loadout.assist.card.bark, '#60A5FA');
      }

      if (e.isBoss) {
        this.bossesSlain += 1;
        if (e.sprite) this.defeatedBossSprites.add(e.sprite);
        this.activeBoss = null;
        this._addShake(14, true, 0, -1);
        this._addHitstop(0.04, true);
        this.screenFlash = 0.32;
        this.screenFlashColor = '#FDE047';
        this._spawnBurst(e.x, e.y, '#FDE047', 34, true);
        this._spawnPickup(e.x, e.y, 'magnet');
        if (this.wave >= 9 && (this.shieldCount || 0) < this._getMaxShields()) {
          const bossShieldChance = (this.wave >= 10 && this.wave <= 15 && !e.major) ? 0.40 : 1.0;
          if (Math.random() < bossShieldChance) {
            this._spawnPickup(Math.max(36, Math.min(this.w - 36, e.x + 28)), e.y - 8, 'shield');
          }
        }
        for (let g = 0; g < 10; g++) {
          this.gems.push({ x: e.x + (Math.random() - 0.5) * 56, y: e.y + (Math.random() - 0.5) * 34, vx: (Math.random() - 0.5) * 130, vy: -70 - Math.random() * 70, val: 7, magnet: true });
        }
      } else {
        if (e.isElite) this._addShake(6.5, false);
        this._spawnBurst(e.x, e.y, e.isElite ? '#FDE047' : (e.color || '#38BDF8'), e.isElite ? 22 : 12, true);
        const gemCount = e.isElite ? 2 : 1;
        const perGemExp = Math.max(1, Math.round(((e.exp || 6) / gemCount) * (this.diff?.expMult || 1)));
        for (let g = 0; g < gemCount; g++) {
          if (this.gems.length < 150) {
            this.gems.push({ x: e.x + (Math.random() - 0.5) * 16, y: e.y, vx: (Math.random() - 0.5) * 52, vy: -32, val: perGemExp, magnet: false });
          }
        }
      }
    }
  }

  _damageBarrier(amount, source = '敌方突破算力防线') {
    if (this.defeatSeq || this.victorySeq) return;
    // Assist: Claude "Polite Refusal Shield" blocks 1 full hit & clears nearby bullets!
    if (this.loadout?.assist?.id === 'assist_claude' && this.assistShieldReady) {
      this.assistShieldReady = false;
      this.assistShieldCd = this.loadout.assist.params?.shieldCd || 18;
      const clearR = this.loadout.assist.params?.clearR || 115;
      this.player.iFrames = Math.max(this.player.iFrames, 0.85);
      for (let i = this.enemyBullets.length - 1; i >= 0; i--) {
        const b = this.enemyBullets[i];
        if (Math.hypot(b.x - this.player.x, b.y - this.player.y) <= clearR) {
          this._spawnBurst(b.x, b.y, '#EA580C', 3, true);
          this.enemyBullets.splice(i, 1);
        }
      }
      this._pushEffect({ type: 'shockwave', x: this.player.x, y: this.player.y, maxR: clearR, color: '#EA580C', color2: '#FDE047', life: 0.36, maxLife: 0.36 });
      audio.pickup();
      this._triggerAssistBark(this.loadout.assist.card.bark, '#EA580C');
      return;
    }

    // Wave 9+ General Computing Shield Matrix (4s internal cooldown prevents laser face-tanking!)
    if ((this.shieldCount || 0) > 0 && (this.shieldProcCd || 0) <= 0) {
      this.shieldCount -= 1;
      this.shieldProcCd = 4.0;
      this.player.iFrames = Math.max(this.player.iFrames, 0.62);
      const clearR = 95;
      for (let i = this.enemyBullets.length - 1; i >= 0; i--) {
        const b = this.enemyBullets[i];
        if (Math.hypot(b.x - this.player.x, b.y - this.player.y) <= clearR) {
          this._spawnBurst(b.x, b.y, '#38BDF8', 3, true);
          this.enemyBullets.splice(i, 1);
        }
      }
      this._pushEffect({ type: 'shockwave', x: this.player.x, y: this.player.y, maxR: clearR, color: '#22D3EE', color2: '#E0F2FE', life: 0.34, maxLife: 0.34 });
      if (this.floats.length < MAX_FLOATS) {
        this.floats.push({ x: this.player.x, y: this.player.y - 34, text: `护盾抵挡! (余 ${this.shieldCount})`, color: '#7DD3FC', size: 13.5, crit: true, life: 0.8, maxLife: 0.8 });
      }
      this._addShake(3.2, false, 0, 1);
      audio.pickup();
      return;
    }

    const dmgReduce = this.loadout?.dmgReduce || 0;
    const dmg = Math.max(1, Math.round(amount * (this.diff?.dmgMult || 1) * (1 - dmgReduce)));
    this.barrierHp = Math.max(0, this.barrierHp - dmg);
    this.barrierFlash = 1;
    this.lastHitSource = source;
    this.combo = 0;
    this._addShake(5.5, true, 0, 1);
    audio.damage();

    if (this.loadout?.iFrameAdd > 0) {
      this.player.iFrames = Math.max(this.player.iFrames, 0.42 + this.loadout.iFrameAdd);
    }

    // Assist: Busy Daughter 429 Bullet Clear Wave on hit
    if (this.loadout?.assist?.id === 'skin_busy') {
      const clearR = this.loadout.assist.params?.clearR || 130;
      for (let i = this.enemyBullets.length - 1; i >= 0; i--) {
        const b = this.enemyBullets[i];
        if (Math.hypot(b.x - this.player.x, b.y - this.player.y) <= clearR) {
          this._spawnBurst(b.x, b.y, '#38BDF8', 2, false);
          this.enemyBullets.splice(i, 1);
        }
      }
      this._pushEffect({ type: 'shockwave', x: this.player.x, y: this.player.y, maxR: clearR, color: '#FDE047', color2: '#38BDF8', life: 0.32, maxLife: 0.32 });
      this._triggerAssistBark(this.loadout.assist.card.bark, '#FDE047');
    } else if (this.loadout?.assist?.id === 'assist_grok') {
      this._fireAssistHomingBolts(this.loadout.assist.params?.counterCount || 6, '#EAB308', Math.round(28 + this.wave * 10));
      this._triggerAssistBark(this.loadout.assist.card.bark, '#EAB308');
    }

    if (this.barrierHp <= 0) {
      this.paused = false;
      this._clearActiveInputs();
      this.defeatSeq = { elapsed: 0 };
      this.timeScale = 0.16;
      this.screenFlash = 0.4;
      this.screenFlashColor = '#F43F5E';
      audio.setBgmMode('silent');
      audio.defeat();
      this.cb.onDefeatImpact?.();
    }
  }

  _gainExp(val) {
    if (this.defeatSeq || this.victorySeq) return;
    audio.gem();
    const expGain = val * (1 + (this.loadout?.expAdd || 0));
    this.exp += expGain;
    if (this.exp >= this.expNext && !this.paused) {
      this.exp -= this.expNext;
      const prevTier = this.formTier;
      this.level += 1;
      if (this.loadout?.levelHeal > 0) {
        this.barrierHp = Math.min(this.barrierMaxHp, this.barrierHp + this.loadout.levelHeal);
      }
      // Balanced 15-wave leveling curve (130 -> 208 -> 302 -> 414 -> 549...) — steady pace without popup spam
      this.expNext = Math.round(this.expNext * 1.20 + 52);
      const curForm = this.getForm();
      const nextForm = getNextEvolutionForm(this.level);
      let evolution = null;
      if (curForm.tier > prevTier) {
        this.formTier = curForm.tier;
        this.pendingEvoBurst = curForm.tier;
        evolution = curForm;
      }
      if (this.cb.shouldAutoConvertUpgrade?.({ isChest: false, evolution })) {
        if (evolution) {
          this.pendingEvoBurst = 0;
          this._triggerEvolutionBurst(evolution.tier);
          this.cb.onWaveBanner?.(`${evolution.code} 形态进化`, evolution.title);
          audio.evolve?.(evolution.tier);
        }
        this.applyOverflowSupply('满星升级转化');
      } else {
        this.paused = true;
        this._clearActiveInputs();
        audio.setBgmMuffled(true);
        if (evolution) audio.evolve?.(evolution.tier);
        else audio.levelUp();
        const reason = evolution
          ? `形态进化 LV.${this.level} · ${evolution.title}`
          : `算力升级 LV.${this.level} · 选择新词条或圣遗物`;
        this.cb.onLevelUp?.({ reason, bonusSlot: false, evolution, nextForm, level: this.level });
      }
    }
  }

  _spawnEnemy(kind, skipHpRamp = false, isElite = false) {
    const def = MOB_DEFS[kind] || MOB_DEFS.hallucination;
    const ramp = Math.min(1, (this.wave - 1) / 4);
    const rawHp = this.diff?.hpMult || 1;
    const effHpMult = 1 + (rawHp - 1) * (0.38 + 0.62 * ramp);
    // W.01-W.09 balanced early-mid challenge curve; W.10-W.15 +20% mob HP boost (still cleanly below W.16)
    const earlyHpBoost = this.wave <= 9 ? (1.20 - (this.wave - 1) * 0.02) : 1;
    const lateBandHpBoost = (this.wave >= 10 && this.wave <= 15) ? 1.20 : 1;
    const earlySpdBoost = this.wave <= 9 ? (1.06 - (this.wave - 1) * 0.006) : 1;
    const earlyDmgBoost = this.wave <= 9 ? (1.10 - (this.wave - 1) * 0.01) : 1;
    const midPower = this.wave > 3 ? Math.pow(1.33, Math.min(7, this.wave - 3)) : 1;
    const lateTaper = this.wave > 10 ? Math.pow(1.25, this.wave - 10) : 1;
    const waveScale = skipHpRamp ? 1 : ((1 + Math.min(2, this.wave - 1) * 0.36) * midPower * lateTaper * earlyHpBoost * lateBandHpBoost) * effHpMult;
    const eliteMult = isElite ? 3.1 : 1;
    const rawSpd = this.diff?.spdMult || 1;
    const effSpdMult = 1 + (rawSpd - 1) * (0.45 + 0.55 * ramp);
    const spdScale = (1 + Math.min(0.28, (this.wave - 1) * 0.02)) * earlySpdBoost * effSpdMult;
    const side = Math.random() < 0.5 ? -1 : 1;
    const maxHp = Math.round(def.hp * waveScale * eliteMult);
    const maxShield = def.shieldFront ? Math.round(maxHp * 0.5) : 0;
    const lateDmgScale = (1 + Math.max(0, this.wave - 5) * 0.07) * earlyDmgBoost;
    const hudClear = this._hudBottomY();
    const entryBase = this.activeBoss ? Math.max(158, hudClear + 26) : Math.max(118, hudClear + 22);

    const e = {
      id: Math.random(),
      kind,
      isBoss: false,
      isElite,
      sprite: def.sprite,
      color: def.color,
      r: Math.round(def.r * (isElite ? 1.24 : 1)),
      hp: maxHp,
      maxHp,
      shield: maxShield,
      maxShield,
      stunTimer: 0,
      spd: def.spd * spdScale * (isElite ? 0.92 : 1),
      exp: Math.round(def.exp * (isElite ? 2.0 : 1)),
      score: Math.round(def.score * (isElite ? 2.6 : 1)),
      barrierDmg: Math.round((def.barrierDmg || 10) * lateDmgScale),
      shieldFront: Boolean(def.shieldFront),
      x: kind === 'cache' ? (side < 0 ? -20 : this.w + 20) : (28 + Math.random() * (this.w - 56)),
      y: kind === 'cache' ? (132 + Math.random() * 140) : 24,
      entering: kind !== 'cache' && !skipHpRamp,
      spawnArmorTimer: !skipHpRamp ? (this.wave >= 4 ? 0.75 : (this.wave >= 3 ? 0.35 : 0)) : 0,
      entryTargetY: entryBase + Math.random() * 34,
      dirX: side < 0 ? 1 : -1,
      side,
      phase: Math.random() * Math.PI * 2,
      age: 0,
      hitFlash: 0,
      hitSquash: 0,
      chillTimer: 0,
      shieldTimer: 0,
      phased: false,
      skillTimer: this.wave <= 9 ? (0.95 + Math.random() * 1.15) : (1.2 + Math.random() * 1.4),
      kbVx: 0,
      kbVy: 0,
      dead: false
    };
    this.enemies.push(e);
    return e;
  }

  _spawnBoss(spec) {
    const hp = Math.round(spec.hp * (this.diff?.hpMult || 1));
    const safeY = this._bossSafeTargetY();
    const b = {
      id: Math.random(),
      kind: 'boss',
      isBoss: true,
      major: Boolean(spec.major),
      name: spec.name,
      short: spec.short,
      sprite: spec.sprite,
      style: spec.style,
      aura: spec.aura,
      color: spec.aura,
      r: 46,
      hp,
      maxHp: hp,
      score: 1800 + this.wave * 320,
      x: this.w / 2,
      y: Math.max(138, safeY - 76),
      targetY: safeY,
      enterAlpha: 0.08,
      age: 0,
      atkTimer: this.wave <= 9 ? 1.1 : 1.4,
      specialTimer: this.wave <= 9 ? 2.8 : 3.6,
      hitFlash: 0,
      chillTimer: 0,
      shieldTimer: 0,
      kbVx: 0,
      kbVy: 0,
      dead: false
    };
    this._pushEffect({ type: 'sigil', x: b.x, y: safeY, r: 74, color: spec.aura || '#38BDF8', life: 0.65, maxLife: 0.65, isUltimate: true });
    this.activeBoss = b;
    this.enemies.push(b);
  }

  _updateBoss(b, dt) {
    b.targetY = this._bossSafeTargetY();
    b.y += (b.targetY - b.y) * Math.min(1, dt * 5.6);
    if (b.enterAlpha < 1) b.enterAlpha = Math.min(1, b.enterAlpha + dt * 2.8);
    const swaySpd = b.style === 'mistral' || b.style === 'grok' ? 1.85 : 1.05;
    const amp = Math.min(this.w * 0.34, 145);
    b.x = this.w / 2 + Math.sin(b.age * swaySpd) * amp;

    b.atkTimer -= dt;
    b.specialTimer -= dt;
    const hpPct = b.hp / Math.max(1, b.maxHp);
    const isEarlyNine = this.wave <= 9;
    const waveTempo = Math.max(0.78, 1 - Math.max(0, this.wave - 6) * 0.025);
    const earlyTempo = isEarlyNine ? 0.91 : 1;
    const earlySpdMult = isEarlyNine ? 1.07 : 1;
    const enrage = (hpPct < 0.45 ? 0.76 : 1) * waveTempo * earlyTempo;
    const bossDmgBonus = Math.max(0, Math.floor((this.wave - 5) * 0.7)) + (isEarlyNine ? 1 : 0);
    if (hpPct < 0.45 && !b.enraged) {
      b.enraged = true;
      this._pushEffect({ type: 'shockwave', x: b.x, y: b.y, maxR: 130, color: '#F43F5E', color2: '#FDE047', life: 0.42, maxLife: 0.42 });
      this._addShake(4.8, false);
      const bossMemes = [
        `${b.short} · 进入 <think> 精神内耗狂暴`,
        `${b.short} · 服务器繁忙，狂暴重试中！`,
        `${b.short} · 等等…9.9 和 9.11 到底谁大？`
      ];
      this.cb.onWaveBanner?.('BOSS OVERCLOCK', bossMemes[Math.floor(Math.random() * bossMemes.length)]);
    }

    if (b.atkTimer <= 0 && this.enemyBullets.length < 48) {
      b.atkTimer = (b.style === 'gpt' || b.style === 'gemini' ? 1.35 : 1.65) * enrage;
      const base = Math.atan2(this.player.y - b.y, this.player.x - b.x);

      if (b.style === 'kimi' || b.style === 'qwen' || b.style === 'cursor') {
        const n = b.style === 'qwen' ? (hpPct < 0.45 ? 6 : 5) : (b.style === 'kimi' ? (hpPct < 0.45 ? 5 : 4) : 4);
        const bSpd = Math.round(190 * earlySpdMult);
        for (let i = 0; i < n; i++) {
          const off = (i - (n - 1) / 2) * 0.22;
          this.enemyBullets.push({ x: b.x, y: b.y + 18, vx: Math.cos(base + off) * bSpd, vy: Math.sin(base + off) * bSpd, r: 6.8, color: b.aura, shape: 'diamond', dmg: 12 + bossDmgBonus, life: 5, source: `${b.short} 矩阵弹幕` });
        }
      } else if (b.style === 'gemini') {
        // Hajimi Twin-Star double-color sparkling 4-point star ring!
        const n = 10;
        for (let i = 0; i < n; i++) {
          const a = (Math.PI * 2 * i) / n + b.age * 1.1;
          const col = i % 2 === 0 ? '#38BDF8' : '#E879F9';
          this.enemyBullets.push({ x: b.x, y: b.y, vx: Math.cos(a) * 155, vy: Math.sin(a) * 155, r: 7.2, color: col, shape: 'star', dmg: 12 + bossDmgBonus, life: 5.5, source: '哈吉咪 双子星螺旋弹环' });
        }
      } else if (b.style === 'nvidia') {
        // NVIDIA B200 GPU Sovereign: alternates 10-way neon-green crescent blade ring + 5-way CUDA diamond spread!
        b.nvPhase = (b.nvPhase || 0) + 1;
        if (b.nvPhase % 2 === 1) {
          const n = hpPct < 0.5 ? 12 : 10;
          for (let i = 0; i < n; i++) {
            const a = (Math.PI * 2 * i) / n + b.age * 1.15;
            this.enemyBullets.push({ x: b.x, y: b.y, vx: Math.cos(a) * 162, vy: Math.sin(a) * 162, r: 7.2, color: i % 2 === 0 ? '#76B900' : '#BEF264', shape: 'crescent', dmg: 14 + bossDmgBonus, life: 5.5, source: '英伟达 绿厂刀法旋刃' });
          }
        } else {
          const n = hpPct < 0.5 ? 7 : 5;
          for (let i = 0; i < n; i++) {
            const off = (i - (n - 1) / 2) * 0.2;
            this.enemyBullets.push({ x: b.x, y: b.y + 18, vx: Math.cos(base + off) * 205, vy: Math.sin(base + off) * 205, r: 7.0, color: '#84CC16', shape: 'diamond', dmg: 14 + bossDmgBonus, life: 5.0, source: '英伟达 CUDA 矩阵齐射' });
          }
        }
      } else if (b.style === 'gpt') {
        // Final Empress golden sacred halo rings
        const n = hpPct < 0.5 ? 12 : 8;
        for (let i = 0; i < n; i++) {
          const a = (Math.PI * 2 * i) / n + b.age * 0.85;
          this.enemyBullets.push({ x: b.x, y: b.y, vx: Math.cos(a) * 152, vy: Math.sin(a) * 152, r: 7.2, color: i % 2 === 0 ? '#FDE047' : '#F8FAFC', shape: 'ring', dmg: 13 + bossDmgBonus, life: 5.5, source: 'ChatGPT 终焉光环' });
        }
      } else {
        const n = hpPct < 0.5 ? 7 : 5;
        const bSpd = Math.round(175 * earlySpdMult);
        const shp = (b.style === 'mistral' || b.style === 'grok' || b.style === 'llama') ? 'crescent' : (b.style === 'claude' || b.style === 'glm' ? 'diamond' : 'orb');
        for (let i = 0; i < n; i++) {
          const off = (i - (n - 1) / 2) * 0.23;
          this.enemyBullets.push({ x: b.x, y: b.y + 14, vx: Math.cos(base + off) * bSpd, vy: Math.sin(base + off) * bSpd, r: 6.5, color: b.aura, shape: shp, dmg: 11 + bossDmgBonus, life: 5, source: `${b.short} 专属弹幕` });
        }
      }
    }

    if (b.specialTimer <= 0) {
      b.specialTimer = (b.style === 'gpt' ? 3.2 : 4.2) * enrage;
      if (b.style === 'nvidia') {
        // NVLink Cross-Grid Laser Beams (Vertical + Horizontal intercept on player!)
        this.telegraphs.push({
          shape: 'beam',
          x1: this.player.x,
          y1: b.y + 18,
          x2: this.player.x,
          y2: this.barrierY,
          width: 34,
          timer: 1.1,
          maxTimer: 1.1,
          dmg: 17 + bossDmgBonus,
          color: '#76B900',
          source: '英伟达 NVLink 纵向算力光柱'
        });
        this.telegraphs.push({
          shape: 'beam',
          x1: 12,
          y1: this.player.y,
          x2: this.w - 12,
          y2: this.player.y,
          width: 28,
          timer: 1.25,
          maxTimer: 1.25,
          dmg: 16 + bossDmgBonus,
          color: '#A3E635',
          source: '英伟达 NVLink 横向互联光束'
        });
      } else if (b.style === 'claude') {
        // Polite Refusal Shield + precise geometric circles
        b.shieldTimer = 1.6;
        for (const ox of [-66, 0, 66]) {
          this.telegraphs.push({ shape: 'circle', x: Math.max(40, Math.min(this.w - 40, this.player.x + ox)), y: this.player.y, r: 44, timer: 1.15, maxTimer: 1.15, dmg: 14 + bossDmgBonus, color: '#EA580C', source: 'Claude 几何星芒裁决' });
        }
      } else if (b.style === 'glm' || b.style === 'cursor' || b.style === 'gemini' || b.style === 'gpt') {
        // High-energy vertical / crossing warning beams
        this.telegraphs.push({
          shape: 'beam',
          x1: this.player.x,
          y1: b.y + 20,
          x2: this.player.x,
          y2: this.barrierY,
          width: b.style === 'gpt' ? 38 : 30,
          timer: isEarlyNine ? 1.04 : 1.12,
          maxTimer: isEarlyNine ? 1.04 : 1.12,
          dmg: 16 + bossDmgBonus,
          color: b.aura,
          source: `${b.short} 高能贯穿光柱`
        });
      } else {
        const tgTimer = isEarlyNine ? 1.0 : 1.05;
        this.telegraphs.push({
          shape: 'circle',
          x: this.player.x,
          y: this.player.y,
          r: 52,
          timer: tgTimer,
          maxTimer: tgTimer,
          dmg: 14 + bossDmgBonus,
          color: b.aura,
          source: `${b.short} 领域轰炸`
        });
        if (isEarlyNine && this.wave >= 6 && hpPct < 0.45) {
          const sideOff = this.player.x > this.w * 0.5 ? -76 : 76;
          this.telegraphs.push({
            shape: 'circle',
            x: Math.max(44, Math.min(this.w - 44, this.player.x + sideOff)),
            y: Math.max(140, Math.min(this.barrierY - 36, this.player.y - 24)),
            r: 44,
            timer: 1.12,
            maxTimer: 1.12,
            dmg: 12 + bossDmgBonus,
            color: b.aura,
            source: `${b.short} 狂暴封位轰炸`
          });
        }
      }
    }
  }

  _findNearestEnemy(x, y, excludeSet = null, maxDist = Infinity) {
    let best = null;
    let bestD = maxDist;
    for (const e of this.enemies) {
      if (!e || e.dead || e.entering || (excludeSet && excludeSet.has(e))) continue;
      const d = Math.hypot(e.x - x, e.y - y);
      if (d < bestD) { bestD = d; best = e; }
    }
    return best;
  }

  _pointToSegDist(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len2 = dx * dx + dy * dy || 1;
    const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / len2));
    return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
  }

  _spawnBurst(x, y, color, count = 6, streaks = false) {
    for (let i = 0; i < count; i++) {
      if (this.particles.length >= MAX_PARTICLES) break;
      const a = Math.random() * Math.PI * 2;
      const spd = (streaks ? 148 : 72) + Math.random() * 145;
      this.particles.push({
        x, y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        r: streaks ? 3.2 : 2.6,
        color,
        streak: streaks,
        life: 0.22 + Math.random() * 0.22,
        maxLife: 0.42
      });
    }
  }

  _emitHud() {
    let sumDmg = 0;
    for (const s of this.dpsSamples) sumDmg += s.dmg;
    const dps = Math.round(sumDmg / 2);
    if (dps > this.peakDps) this.peakDps = dps;

    const form = this.getForm();
    const nextForm = getNextEvolutionForm(this.level);
    const waveSpec = this._getWaveSpec(this.wave);
    this.cb.onHudUpdate?.({
      wave: this.wave,
      stageShort: waveSpec?.boss?.short || `第${this.wave}关`,
      diffKey: this.diffKey || 'normal',
      endless: this.endless,
      score: this.score,
      hp: Math.ceil(this.barrierHp),
      maxHp: this.barrierMaxHp,
      shields: this.shieldCount || 0,
      maxShields: this._getMaxShields(),
      shieldCd: this.shieldProcCd || 0,
      shieldGenLv: this.shieldGenLv || 0,
      level: this.level,
      formTier: form.tier,
      formRoman: form.roman,
      formShort: form.short,
      formColor: form.color,
      nextFormLevel: nextForm ? nextForm.minLevel : null,
      nextFormRoman: nextForm ? nextForm.roman : null,
      expPct: Math.min(100, Math.round((this.exp / this.expNext) * 100)),
      dps,
      graze: this.grazeCount,
      ultPct: Math.min(100, Math.floor(this.ultCharge)),
      boss: this.activeBoss ? {
        name: this.activeBoss.name,
        sprite: this.activeBoss.sprite,
        pct: Math.max(0, Math.round((this.activeBoss.hp / this.activeBoss.maxHp) * 100))
      } : null
    });
  }

  _triggerAssistBark(text, color = '#38BDF8') {
    this.assistProcFlash = 1;
    if (!text) return;
    this.assistBark = { text, color, life: 2.1, maxLife: 2.1 };
  }

  _fireAssistHomingBolts(count, color, dmg) {
    if (!this.player) return;
    for (let i = 0; i < count; i++) {
      if (this.projectiles.length >= MAX_PROJECTILES) break;
      const a = -Math.PI / 2 + (i - (count - 1) / 2) * 0.42;
      this.projectiles.push({
        x: this.player.x + Math.cos(a) * 18,
        y: this.player.y - 12,
        vx: Math.cos(a) * 350,
        vy: Math.sin(a) * 350,
        r: 7,
        id: 'whale_tide',
        color,
        glow: color,
        damage: Math.max(12, dmg),
        pierce: 1,
        armorPierce: false,
        homing: 8.5,
        split: 0,
        bounce: 0,
        chain: 0,
        critChance: 0.22,
        explodeRadius: 0,
        chillSec: 0,
        boomerang: false,
        onHit: null,
        onCrit: null,
        depth: 1,
        age: 0,
        spin: 0,
        life: 1.9,
        hitSet: new Set(),
        trail: [{ x: this.player.x, y: this.player.y - 12 }]
      });
    }
  }

  _updateAssist(dt) {
    if (!this.loadout?.assist || !this.player) return;
    this.assistOrbitAngle += dt * 2.1;
    if (this.assistProcFlash > 0) this.assistProcFlash = Math.max(0, this.assistProcFlash - dt * 2.4);

    // Smooth elastic trailing familiar follow (swaps to right flank if player hugs left wall)
    const side = this.player.x < 86 ? 1 : -1;
    const tx = Math.max(24, Math.min(this.w - 24, this.player.x + side * 48));
    const ty = Math.max(80, Math.min(this.barrierY - 22, this.player.y - 10));
    if (!this.assistPos) this.assistPos = { x: tx, y: ty };
    const dx = tx - this.assistPos.x;
    const dy = ty - this.assistPos.y;
    const follow = Math.min(1, dt * 8.5);
    this.assistPos.x += dx * follow;
    this.assistPos.y += dy * follow;
    this.assistTilt = Math.max(-0.22, Math.min(0.22, dx * 0.008));

    if (this.assistBark) {
      this.assistBark.life -= dt;
      if (this.assistBark.life <= 0) this.assistBark = null;
    }

    const assist = this.loadout.assist;
    const id = assist.id;
    const p = assist.params || {};

    // Claude shield cooldown recharge
    if (id === 'assist_claude') {
      if (!this.assistShieldReady) {
        this.assistShieldCd -= dt;
        if (this.assistShieldCd <= 0) {
          this.assistShieldReady = true;
          this._pushEffect({ type: 'shockwave', x: this.player.x, y: this.player.y, maxR: 52, color: '#EA580C', life: 0.28, maxLife: 0.28 });
        }
      }
      return;
    }

    const periodicIds = new Set(['assist_nvidia', 'assist_qwen', 'skin_rheostat', 'assist_ernie', 'assist_spark', 'assist_mistral']);
    if (!periodicIds.has(id)) return;

    const rateScale = (id === 'skin_rheostat' && this.movingBoost > 0.25) ? 1.35 : 1.0;
    this.assistTimer -= dt * rateScale;
    if (this.assistTimer > 0) return;

    const target = this._findNearestEnemy(this.player.x, this.player.y, null, this.h * 0.85);
    if (!target && id !== 'assist_nvidia') {
      this.assistTimer = 0.25;
      return;
    }

    this.assistTimer = p.cd || 6.0;
    const waveDmg = Math.round((36 + this.wave * 15) * this.player.damageMult * (p.dmgScale || 1));

    if (id === 'assist_nvidia') {
      const clearR = 112;
      for (let i = this.enemyBullets.length - 1; i >= 0; i--) {
        const b = this.enemyBullets[i];
        if (Math.hypot(b.x - this.player.x, b.y - this.player.y) <= clearR) {
          this._spawnBurst(b.x, b.y, '#76B900', 3, true);
          this.enemyBullets.splice(i, 1);
        }
      }
      for (const e of this.enemies) {
        if (!e || e.dead || e.entering) continue;
        if (Math.hypot(e.x - this.player.x, e.y - this.player.y) <= clearR + 58 + e.r) {
          this._damageEnemy(e, Math.round(waveDmg * 1.45), true, '#76B900', 0, -35, '绿厂刀法', true);
        }
      }
      this._pushEffect({ type: 'shockwave', x: this.player.x, y: this.player.y, maxR: clearR + 30, color: '#76B900', color2: '#A3E635', life: 0.36, maxLife: 0.36 });
      audio.cast('context_blade');
      this._triggerAssistBark(assist.card.bark, '#76B900');
    } else if (id === 'assist_qwen' && target) {
      const ax = this.assistPos?.x ?? (this.player.x - 46);
      const ay = this.assistPos?.y ?? (this.player.y - 12);
      this.assistProcFlash = 0.85;
      this.beams.push({ x1: ax, y1: ay, x2: target.x, y2: target.y, width: 10, color: '#A855F7', life: 0.2, maxLife: 0.2 });
      this._damageEnemy(target, Math.round(waveDmg * 0.92), false, '#A855F7', 0, -16, 'Qwen核', true);
      this._spawnBurst(target.x, target.y, '#A855F7', 5, true);
    } else if (id === 'skin_rheostat' && target) {
      const visited = new Set();
      let cur = target;
      let prevX = this.player.x;
      let prevY = this.player.y - 16;
      const maxTargets = p.targets || 3;
      for (let k = 0; k < maxTargets && cur; k++) {
        visited.add(cur);
        this.beams.push({ x1: prevX, y1: prevY, x2: cur.x, y2: cur.y, width: 7, color: '#22D3EE', life: 0.22, maxLife: 0.22 });
        this._damageEnemy(cur, Math.round(waveDmg * 0.9), false, '#F59E0B', 0, -12, '电弧', false);
        prevX = cur.x;
        prevY = cur.y;
        cur = this._findNearestEnemy(prevX, prevY, visited, 170);
      }
      audio.cast('moe_lance');
      this._triggerAssistBark(assist.card.bark, '#F59E0B');
    } else if (id === 'assist_ernie' && target) {
      const r = p.radius || 92;
      this._pushEffect({ type: 'shockwave', x: target.x, y: target.y, maxR: r, color: '#2563EB', color2: '#93C5FD', life: 0.42, maxLife: 0.42 });
      for (const e of this.enemies) {
        if (!e || e.dead || e.entering) continue;
        if (Math.hypot(e.x - target.x, e.y - target.y) <= r + e.r) {
          e.chillTimer = Math.max(e.chillTimer || 0, 2.4);
          this._damageEnemy(e, Math.round(waveDmg * 1.05), false, '#60A5FA', 0, 0, '青花霜', false);
        }
      }
      audio.cast('kv_frost');
      this._triggerAssistBark(assist.card.bark, '#60A5FA');
    } else if (id === 'assist_spark') {
      const r = p.radius || 140;
      this._pushEffect({ type: 'shockwave', x: this.player.x, y: this.player.y, maxR: r, color: '#F97316', color2: '#FDE047', life: 0.36, maxLife: 0.36 });
      for (const e of this.enemies) {
        if (!e || e.dead || e.entering) continue;
        const d = Math.hypot(e.x - this.player.x, e.y - this.player.y);
        if (d <= r + e.r) {
          const ang = Math.atan2(e.y - this.player.y, e.x - this.player.x);
          this._damageEnemy(e, Math.round(waveDmg * 0.95), false, '#F97316', Math.cos(ang) * 190, Math.sin(ang) * 190 - 60, '声纹波', false);
        }
      }
      audio.explode();
      this._triggerAssistBark(assist.card.bark, '#F97316');
    } else if (id === 'assist_mistral' && target) {
      const baseAng = Math.atan2(target.y - this.player.y, target.x - this.player.x);
      [-0.22, 0, 0.22].forEach((off) => {
        if (this.projectiles.length >= MAX_PROJECTILES) return;
        const a = baseAng + off;
        this.projectiles.push({
          x: this.player.x,
          y: this.player.y - 12,
          vx: Math.cos(a) * 440,
          vy: Math.sin(a) * 440,
          r: 8,
          id: 'context_blade',
          color: '#F59E0B',
          glow: '#F59E0B',
          damage: Math.round(waveDmg * 0.85),
          pierce: 2,
          armorPierce: false,
          homing: 0,
          split: 0,
          bounce: 0,
          chain: 0,
          critChance: 0.22,
          explodeRadius: 0,
          chillSec: 0,
          boomerang: false,
          onHit: null,
          onCrit: null,
          depth: 1,
          age: 0,
          spin: 0,
          life: 1.4,
          hitSet: new Set(),
          trail: [{ x: this.player.x, y: this.player.y - 12 }]
        });
      });
      audio.cast('context_blade');
      this._triggerAssistBark(assist.card.bark, '#F59E0B');
    }
  }

  _drawMatrixShield(ctx) {
    if (!this.player || (this.shieldCount || 0) <= 0) return;
    const p = this.player;
    const count = this.shieldCount;
    const claudeActive = this.loadout?.assist?.id === 'assist_claude' && this.assistShieldReady;
    const sr = claudeActive ? 47 : 40;
    const onCd = (this.shieldProcCd || 0) > 0;
    const pulse = 0.5 + 0.5 * Math.sin(this.totalTime * 3.8);

    // Tiered luminous bubble palette: 1=Ice Cyan, 2=Sunlit Gold, 3=Prism Lilac-Gold
    const pal = count >= 3
      ? { r: 232, g: 121, b: 249, rim: '#FDE047', pip: '#F0ABFC' }
      : (count === 2
        ? { r: 250, g: 204, b: 21, rim: '#BAE6FD', pip: '#FEF08A' }
        : { r: 34, g: 211, b: 238, rim: '#BAE6FD', pip: '#7DD3FC' });

    ctx.save();
    ctx.translate(p.x, p.y - 3);

    if (onCd) {
      // Brief 4s internal recharge cue: thin translucent dashed halo
      ctx.globalAlpha = 0.36;
      ctx.strokeStyle = `rgb(${pal.r}, ${pal.g}, ${pal.b})`;
      ctx.lineWidth = 1.4;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.arc(0, 0, sr, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
      return;
    }

    // Clear-center glass energy dome (never obscures character face!)
    const dome = ctx.createRadialGradient(0, 0, sr * 0.54, 0, 0, sr);
    dome.addColorStop(0, `rgba(${pal.r}, ${pal.g}, ${pal.b}, 0)`);
    dome.addColorStop(0.76, `rgba(${pal.r}, ${pal.g}, ${pal.b}, 0.08)`);
    dome.addColorStop(0.94, `rgba(${pal.r}, ${pal.g}, ${pal.b}, ${(0.22 + pulse * 0.09).toFixed(3)})`);
    dome.addColorStop(1, `rgba(${pal.r}, ${pal.g}, ${pal.b}, 0.03)`);
    ctx.fillStyle = dome;
    ctx.beginPath();
    ctx.arc(0, 0, sr, 0, Math.PI * 2);
    ctx.fill();

    // Soft outer halo + razor-crisp inner rim
    ctx.strokeStyle = `rgba(${pal.r}, ${pal.g}, ${pal.b}, ${(0.22 + pulse * 0.08).toFixed(3)})`;
    ctx.lineWidth = 3.8;
    ctx.beginPath();
    ctx.arc(0, 0, sr, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = pal.rim;
    ctx.globalAlpha = 0.62 + pulse * 0.16;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(0, 0, sr, 0, Math.PI * 2);
    ctx.stroke();

    // Glass specular arc on upper-left rim
    ctx.globalAlpha = 0.54;
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, sr - 3.2, -2.48, -1.72);
    ctx.stroke();

    // Orbiting luminous pips showing active shield layer count (1-3)
    for (let i = 0; i < count; i++) {
      const a = -this.totalTime * 1.55 + (Math.PI * 2 * i) / count;
      const mx = Math.cos(a) * sr;
      const my = Math.sin(a) * sr;
      ctx.globalAlpha = 0.92;
      ctx.fillStyle = pal.pip;
      ctx.beginPath();
      ctx.arc(mx, my, 3.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(mx, my, 1.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _drawAssistCompanion(ctx) {
    if (!this.loadout?.assist || !this.player) return;
    const assist = this.loadout.assist;
    const card = assist.card;
    const p = this.player;
    const accent = card.accent || '#38BDF8';

    // Claude active "Polite Refusal" luminous energy bubble shield (clear center + warm rim glow + glass highlight)
    if (assist.id === 'assist_claude' && this.assistShieldReady) {
      const sr = 42;
      const pulse = 0.5 + 0.5 * Math.sin(this.totalTime * 3.6);
      ctx.save();
      ctx.translate(p.x, p.y - 3);

      // Clear-center radial dome fill (never clouds the character's face!)
      const dome = ctx.createRadialGradient(0, 0, sr * 0.52, 0, 0, sr);
      dome.addColorStop(0, 'rgba(251, 146, 60, 0)');
      dome.addColorStop(0.76, 'rgba(251, 146, 60, 0.08)');
      dome.addColorStop(0.94, `rgba(253, 224, 71, ${(0.22 + pulse * 0.08).toFixed(3)})`);
      dome.addColorStop(1, 'rgba(251, 146, 60, 0.04)');
      ctx.fillStyle = dome;
      ctx.beginPath();
      ctx.arc(0, 0, sr, 0, Math.PI * 2);
      ctx.fill();

      // Delicate glowing rim ring (multi-stroke outer halo without expensive GPU shadowBlur!)
      ctx.strokeStyle = `rgba(251, 146, 60, ${(0.22 + pulse * 0.08).toFixed(3)})`;
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.arc(0, 0, sr, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = `rgba(253, 186, 116, ${(0.56 + pulse * 0.16).toFixed(3)})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, 0, sr, 0, Math.PI * 2);
      ctx.stroke();

      // Curved glass specular sheen on top-left rim (instant "energy shield" readability)
      ctx.strokeStyle = 'rgba(255, 251, 235, 0.52)';
      ctx.lineWidth = 1.8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, sr - 3.5, -2.52, -1.78);
      ctx.stroke();

      // Two tiny orbiting starlight motes on the shield rim
      for (let i = 0; i < 2; i++) {
        const a = this.totalTime * 1.4 + i * Math.PI;
        const mx = Math.cos(a) * sr;
        const my = Math.sin(a) * sr;
        ctx.fillStyle = '#FEF08A';
        ctx.globalAlpha = 0.78;
        ctx.beginPath();
        ctx.arc(mx, my, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Floating Anime Familiar (transparent cutout sprite + tilted arcane foot-ring, zero clunky circle border!)
    const rawFx = this.assistPos?.x ?? (p.x - 48);
    const rawFy = this.assistPos?.y ?? (p.y - 10);
    const fx = Number.isFinite(rawFx) ? rawFx : (p.x - 48);
    const fy = Number.isFinite(rawFy) ? rawFy : (p.y - 10);
    const bob = Math.sin(this.totalTime * 4.6 + 0.8) * 3.8;
    const procBoost = 1 + (this.assistProcFlash || 0) * 0.18;
    const img = IMG_CACHE[card.thumb || card.art];

    // Delicate starlight tether between player and familiar
    ctx.save();
    ctx.strokeStyle = accent;
    ctx.globalAlpha = 0.22 + (this.assistProcFlash || 0) * 0.3;
    ctx.lineWidth = 1.2;
    ctx.setLineDash([3, 5]);
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - 2);
    ctx.quadraticCurveTo((p.x + fx) * 0.5, Math.min(p.y, fy) + 14, fx, fy + 10);
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.translate(fx, fy);

    // Soft radial aura behind familiar
    const auraR = (26 + (this.assistProcFlash || 0) * 10);
    const grad = ctx.createRadialGradient(0, bob, 3, 0, bob, auraR);
    grad.addColorStop(0, `${accent}48`);
    grad.addColorStop(0.6, `${accent}18`);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, bob, auraR, 0, Math.PI * 2);
    ctx.fill();

    // Tilted elliptical arcane foot-ring (matches the player's own magic circle style!)
    ctx.save();
    ctx.translate(0, 17);
    ctx.scale(1, 0.36);
    ctx.rotate(this.totalTime * 2.2);
    ctx.strokeStyle = accent;
    ctx.globalAlpha = 0.62 + (this.assistProcFlash || 0) * 0.35;
    ctx.lineWidth = 1.8;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.arc(0, 0, 18, 0, Math.PI * 2);
    ctx.stroke();
    if (card.rarity === 'UR' || card.rarity === 'SSR') {
      ctx.rotate(-this.totalTime * 4.4);
      ctx.strokeStyle = '#FDE047';
      ctx.globalAlpha = 0.45;
      ctx.lineWidth = 1.1;
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.arc(0, 0, 12, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();

    // Native transparent cutout familiar sprite (chibi or anime LLM spirit, 0 shadowBlur cost!)
    ctx.save();
    ctx.translate(0, bob);
    ctx.rotate(this.assistTilt || 0);
    ctx.scale(procBoost, procBoost);
    if (img && img.naturalWidth > 0) {
      const fh = card.kind === 'skin' ? 46 : 48;
      const fw = fh * (img.naturalWidth / img.naturalHeight);
      ctx.drawImage(img, -fw / 2, -fh * 0.54, fw, fh);
    } else {
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(0, 0, 11, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Crisp floating bark capsule when Assist triggers its signature skill
    if (this.assistBark) {
      const alpha = Math.min(1, this.assistBark.life / 0.35);
      ctx.globalAlpha = alpha;
      ctx.font = '800 10.5px "PingFang SC", "Microsoft YaHei", sans-serif';
      const txt = this.assistBark.text;
      const tw = ctx.measureText(txt).width + 18;
      const bx = Math.max(8 - fx, Math.min(this.w - tw - 8 - fx, -tw / 2));
      const by = -44;
      ctx.fillStyle = 'rgba(6, 12, 28, 0.88)';
      ctx.beginPath();
      ctx.roundRect(bx, by, tw, 20, 10);
      ctx.fill();
      ctx.strokeStyle = this.assistBark.color || accent;
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = this.assistBark.color || accent;
      ctx.beginPath();
      ctx.arc(bx + 8, by + 10, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#F8FAFC';
      ctx.textAlign = 'left';
      ctx.fillText(txt, bx + 14, by + 13.5);
    }
    ctx.restore();
  }

  _finishRun(victory) {
    this.running = false;
    cancelAnimationFrame(this.rafId);
    audio.setBgmMuffled(false);
    audio.setBgmMode('title');
    this._emitHud();
    const form = this.getForm();
    this.cb.onRunEnd?.({
      victory,
      score: this.score,
      wave: this.wave,
      level: this.level,
      formTier: form.tier,
      formTitle: form.title,
      formColor: form.color,
      kills: this.kills,
      peakDps: this.peakDps,
      bossesSlain: this.bossesSlain,
      grazeCount: this.grazeCount,
      durationSec: Math.max(1, Math.round(this.totalTime)),
      difficulty: this.diffKey,
      endless: this.endless,
      skin: this.skin,
      canEndless: victory && !this.endless,
      source: this.lastHitSource,
      defeatedBossSprites: [...this.defeatedBossSprites],
      newDefeatedBossSprites: [...this.defeatedBossSprites].filter((sp) => !this.settledDefeatedBosses?.has(sp)),
      incrementalOnly: Boolean(this.alreadySettledVictory),
      deltaWaves: Math.max(0, this.wave - (this.settledBaseWave || 0)),
      deltaBossesSlain: Math.max(0, this.bossesSlain - (this.settledBossesSlain || 0)),
      deltaGraze: Math.max(0, this.grazeCount - (this.settledGrazeCount || 0)),
      synergyIds: [...this.synergies],
      gachaTicketsFound: this.gachaTicketsFound || 0,
      bonusGachaTokens: this.bonusGachaTokens || 0,
      assistId: this.loadout?.assist?.id || null,
      assistStar: this.loadout?.assist?.star || 0,
      boss: this.activeBoss ? {
        name: this.activeBoss.name,
        sprite: this.activeBoss.sprite,
        pct: Math.max(0, Math.round((this.activeBoss.hp / this.activeBoss.maxHp) * 100))
      } : null
    });
  }

  /* =========================================================================
     60FPS HIGH-JUICE ANIME RENDERER (Bespoke Spell VFX + Rich Ocean Atmosphere)
     ========================================================================= */
  _render() {
    const ctx = this.ctx;
    const W = this.w;
    const H = this.h;

    ctx.save();
    const rx = this.rumble > 0.25 ? (Math.random() - 0.5) * this.rumble : 0;
    const ry = this.rumble > 0.25 ? (Math.random() - 0.5) * this.rumble : 0;
    if (Math.abs(this.camX + rx) > 0.06 || Math.abs(this.camY + ry) > 0.06 || Math.abs(this.camZoom - 1) > 0.0005) {
      ctx.translate(W / 2 + this.camX + rx, H / 2 + this.camY + ry);
      ctx.scale(this.camZoom, this.camZoom);
      ctx.translate(-W / 2, -H / 2);
    }

    // 1. Rich Deep Ocean Arena Backdrop (darkened slightly so high-contrast spells & gold accents POP!)
    const arenaImg = IMG_CACHE['bg-arena'];
    if (arenaImg && arenaImg.naturalWidth > 0) {
      const sc = Math.max(W / arenaImg.naturalWidth, H / arenaImg.naturalHeight);
      const dw = arenaImg.naturalWidth * sc;
      const dh = arenaImg.naturalHeight * sc;
      ctx.drawImage(arenaImg, (W - dw) / 2, (H - dh) / 2, dw, dh);
      // Deep atmospheric glaze (preserves stonework & warm lanterns while making vibrant spell VFX pop!)
      const atm = ctx.createLinearGradient(0, 0, 0, H);
      atm.addColorStop(0, 'rgba(6, 13, 30, 0.44)');
      atm.addColorStop(0.45, 'rgba(7, 18, 42, 0.25)');
      atm.addColorStop(1, 'rgba(5, 10, 24, 0.52)');
      ctx.fillStyle = atm;
      ctx.fillRect(0, 0, W, H);
    } else {
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#091228');
      bg.addColorStop(1, '#050B18');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);
    }

    // Calm slow ambient motes (very subtle, zero eye clutter!)
    ctx.save();
    for (let i = 0; i < 8; i++) {
      const s = i * 1.61803;
      const mx = ((s * 241 + Math.sin(this.totalTime * 0.4 + s) * 14) % W + W) % W;
      const my = (((s * 347 - this.totalTime * (9 + (i % 3) * 3)) % H) + H) % H;
      ctx.fillStyle = `rgba(148, 210, 252, ${0.06 + Math.sin(this.totalTime * 1.2 + i) * 0.03})`;
      ctx.beginPath();
      ctx.arc(mx, my, 1.3 + (i % 2) * 0.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Calm Geometric Astrolabe or Dual-Ring Astral Domain during Ultimate
    if (this.ultDomain) {
      this._drawUltDomain(ctx, W, H);
    } else {
      const ringColor = this.activeBoss ? (this.activeBoss.aura || '#38BDF8') : '#38BDF8';
      ctx.save();
      ctx.translate(W / 2, H * 0.46);
      ctx.rotate(this.totalTime * 0.1);
      ctx.strokeStyle = ringColor;
      ctx.globalAlpha = this.activeBoss ? 0.15 : 0.11;
      ctx.lineWidth = 1.4;
      const ringR = Math.min(W, H) * 0.34;
      ctx.beginPath();
      ctx.arc(0, 0, ringR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([7, 10]);
      ctx.beginPath();
      ctx.arc(0, 0, ringR * 0.72, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // 2. Refined Oceanic Defense Threshold Line (cleanly above the bottom dock)
    const barrierHot = this.barrierHp < 35 || this.barrierFlash > 0.1;
    const bGrad = ctx.createLinearGradient(0, this.barrierY - 9, 0, this.barrierY + 9);
    bGrad.addColorStop(0, 'rgba(56, 189, 248, 0)');
    bGrad.addColorStop(0.5, barrierHot ? 'rgba(244, 63, 94, 0.34)' : 'rgba(56, 189, 248, 0.22)');
    bGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = bGrad;
    ctx.fillRect(0, this.barrierY - 9, W, 18);
    ctx.fillStyle = barrierHot ? 'rgba(251, 113, 133, 0.78)' : 'rgba(125, 211, 252, 0.56)';
    ctx.fillRect(0, this.barrierY - 0.75, W, 1.5);
    // Subtle diamond energy ticks along defense line
    ctx.save();
    ctx.fillStyle = barrierHot ? 'rgba(254, 205, 211, 0.85)' : 'rgba(186, 230, 253, 0.72)';
    for (let k = 0; k < 5; k++) {
      const nx = ((k * (W / 5) + this.totalTime * 28) % W);
      ctx.save();
      ctx.translate(nx, this.barrierY);
      ctx.rotate(Math.PI / 4);
      ctx.fillRect(-1.8, -1.8, 3.6, 3.6);
      ctx.restore();
    }
    ctx.restore();

    // 3. Danger Telegraphs
    for (const tg of this.telegraphs) {
      const progress = 1 - Math.max(0, tg.timer / (tg.maxTimer || 1.1));
      const c = tg.color || '#F43F5E';
      ctx.save();
      if (tg.shape === 'circle') {
        ctx.strokeStyle = c;
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 5]);
        ctx.beginPath();
        ctx.arc(tg.x, tg.y, tg.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.globalAlpha = 0.15 + progress * 0.25;
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.arc(tg.x, tg.y, Math.max(4, tg.r * progress), 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 0.82;
        ctx.strokeStyle = '#FEF08A';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(tg.x, tg.y, Math.max(4, tg.r * progress), 0, Math.PI * 2);
        ctx.stroke();
      } else {
        const w = tg.width || 30;
        ctx.globalAlpha = 0.16 + progress * 0.28;
        ctx.strokeStyle = c;
        ctx.lineWidth = w;
        ctx.beginPath();
        ctx.moveTo(tg.x1, tg.y1);
        ctx.lineTo(tg.x2, tg.y2);
        ctx.stroke();
        ctx.globalAlpha = 0.9;
        ctx.strokeStyle = '#FDA4AF';
        ctx.setLineDash([7, 6]);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(tg.x1, tg.y1);
        ctx.lineTo(tg.x2, tg.y2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 4. EXP Gems (soft non-glaring cyan crystals) & Field Pickups
    for (const g of this.gems) {
      ctx.save();
      ctx.translate(g.x, g.y);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
      ctx.fillRect(-5, -5, 10, 10);
      ctx.fillStyle = '#38BDF8';
      ctx.fillRect(-3.2, -3.2, 6.4, 6.4);
      ctx.fillStyle = '#BAE6FD';
      ctx.fillRect(-1.4, -1.4, 2.8, 2.8);
      ctx.restore();
    }

    for (const pk of this.pickups) {
      const bob = Math.sin(pk.age * 6) * 4;
      const pulse = 1 + Math.sin(pk.age * 8) * 0.08;
      ctx.save();
      ctx.translate(pk.x, pk.y + bob);
      ctx.scale(pulse, pulse);
      ctx.fillStyle = 'rgba(8, 13, 26, 0.85)';
      ctx.beginPath();
      ctx.arc(0, 0, 21, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = pk.color;
      ctx.lineWidth = 2.2;
      ctx.stroke();
      const img = IMG_CACHE[pk.icon];
      if (img && img.naturalWidth > 0) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(0, 0, 17, 0, Math.PI * 2);
        ctx.clip();
        ctx.drawImage(img, -17, -17, 34, 34);
        ctx.restore();
      }
      ctx.font = '900 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = 'rgba(8, 13, 26, 0.95)';
      ctx.lineWidth = 3;
      ctx.strokeText(pk.label, 0, 30);
      ctx.fillStyle = '#FEF08A';
      ctx.fillText(pk.label, 0, 30);
      ctx.restore();
    }

    // 5. Punchy Density-Attenuated Anime VFX Layer (vivid multi-layer impact BEHIND enemies & Bosses!)
    const clarityScale = this.clarityMode ? 0.44 : 1;
    for (const b of this.beams) {
      const alpha = Math.max(0, b.life / b.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha * (b.isUltimate ? 0.9 : 0.78 * clarityScale);
      ctx.lineCap = 'round';
      if (b.isRainbow) {
        [
          { c: '#38BDF8', w: 1.42 },
          { c: '#F43F5E', w: 0.94 },
          { c: '#FDE047', w: 0.54 },
          { c: '#E0F2FE', w: 0.24 }
        ].forEach((band) => {
          ctx.strokeStyle = band.c;
          ctx.lineWidth = Math.max(2, b.width * band.w * (0.45 + alpha * 0.55));
          ctx.beginPath();
          ctx.moveTo(b.x1, b.y1);
          ctx.lineTo(b.x2, b.y2);
          ctx.stroke();
        });
      } else {
        ctx.strokeStyle = b.color;
        ctx.lineWidth = b.width * (0.58 + alpha * 0.46);
        ctx.beginPath();
        ctx.moveTo(b.x1, b.y1);
        ctx.lineTo(b.x2, b.y2);
        ctx.stroke();
        ctx.strokeStyle = '#FDE047';
        ctx.lineWidth = Math.max(2.2, b.width * 0.34 * alpha);
        ctx.stroke();
        ctx.strokeStyle = '#E0F2FE';
        ctx.lineWidth = Math.max(1.5, b.width * 0.16 * alpha);
        ctx.stroke();
      }
      ctx.restore();
    }

    const fxFade = (this.effects.length > 34 ? 0.54 : (this.effects.length > 18 ? 0.74 : 0.92)) * clarityScale;
    const isTopAccent = (t) => t === 'slash' || t === 'arc' || t === 'ult_rift' || t === 'ult_bolt' || t === 'ult_meteor' || t === 'evo_ascend' || t === 'ult_singularity';
    for (const fx of this.effects) {
      if (!isTopAccent(fx.type)) this._drawEffect(ctx, fx, fx.isUltimate ? 0.94 : fxFade);
    }

    const denseProjFade = this.projectiles.length > 52 ? 0.68 : (this.projectiles.length > 28 ? 0.84 : 0.98);
    const projAlpha = this.clarityMode ? Math.min(0.42, denseProjFade * 0.52) : denseProjFade;
    for (const pr of this.projectiles) {
      this._drawProjectile(ctx, pr, projAlpha);
    }

    const ptAlphaScale = (this.particles.length > 90 ? 0.44 : (this.particles.length > 42 ? 0.6 : 0.74)) * clarityScale;
    for (const pt of this.particles) {
      const a = Math.max(0, pt.life / (pt.maxLife || 0.35)) * ptAlphaScale;
      ctx.save();
      ctx.globalAlpha = a;
      if (pt.streak) {
        const ang = Math.atan2(pt.vy, pt.vx);
        const len = Math.max(5.5, Math.hypot(pt.vx, pt.vy) * 0.044);
        ctx.strokeStyle = pt.color;
        ctx.lineWidth = Math.max(1.3, pt.r * 0.75);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(pt.x - Math.cos(ang) * len, pt.y - Math.sin(ang) * len);
        ctx.lineTo(pt.x + Math.cos(ang) * len * 0.35, pt.y + Math.sin(ang) * len * 0.35);
        ctx.stroke();
      } else {
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.r * 0.86 + 0.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 6. Enemies & 15 Anime Bosses (crisp on top of underlay explosions!)
    for (const e of this.enemies) {
      this._drawEnemy(ctx, e);
    }

    // 7. Protagonist Chibi + 5-Stage Evolution Form Visuals (Wings / Halos / Astrolabe / Orbiting Funnels / Afterimages!)
    if (this.player) {
      const p = this.player;
      const form = this.getForm();
      const chibiKey = getSkinDef(this.skin).chibi;
      const chibi = IMG_CACHE[chibiKey] || IMG_CACHE['whale-chibi'];

      // Subtle Rotating Engagement Range Ring
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(-this.totalTime * 0.16);
      ctx.strokeStyle = this.feverTimer > 0
        ? 'rgba(253, 224, 71, 0.22)'
        : (form.tier >= 4 ? 'rgba(250, 204, 21, 0.16)' : 'rgba(56, 189, 248, 0.12)');
      ctx.lineWidth = 1.4;
      ctx.setLineDash([8, 10]);
      ctx.beginPath();
      ctx.arc(0, 0, this._getCastRange(), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Tier 4-5 High-Speed Afterimages
      if (this.afterimages.length > 0 && chibi && chibi.naturalWidth > 0) {
        const ch = 82 * form.scale;
        const cw = ch * (chibi.naturalWidth / chibi.naturalHeight);
        for (const imgGhost of this.afterimages) {
          const ga = Math.max(0, imgGhost.life / imgGhost.maxLife) * 0.28;
          ctx.save();
          ctx.translate(imgGhost.x, imgGhost.y);
          ctx.rotate(imgGhost.tilt);
          ctx.globalAlpha = ga;
          ctx.drawImage(chibi, -cw / 2, -ch * 0.58, cw, ch);
          ctx.restore();
        }
      }

      ctx.save();
      ctx.translate(p.x, p.y + p.castRecoil);
      if (p.iFrames > 0 && p.iFrames <= 0.85 && Math.floor(p.iFrames * 16) % 2 === 0) ctx.globalAlpha = 0.45;

      // Ground soft shadow + subtle ocean/gold rim glow
      ctx.fillStyle = 'rgba(2, 6, 18, 0.48)';
      ctx.beginPath();
      ctx.ellipse(0, 26, 30 * form.scale, 10 * form.scale, 0, 0, Math.PI * 2);
      ctx.fill();

      const sfx = SKIN_ATK_FX[this.skin];
      ctx.fillStyle = p.castFlash > 0.18
        ? (sfx ? sfx.aura : 'rgba(253, 224, 71, 0.26)')
        : (form.tier >= 3 ? `${form.color}33` : (sfx ? sfx.aura : 'rgba(56, 189, 248, 0.14)'));
      ctx.beginPath();
      ctx.ellipse(0, 18, 35 * form.scale, 13 * form.scale, 0, 0, Math.PI * 2);
      ctx.fill();

      // Rotating star-orbit ring under whale (evolves with Stage I -> V!)
      ctx.save();
      ctx.translate(0, 14);
      ctx.scale(1, 0.46);
      ctx.rotate(this.totalTime * ((sfx ? sfx.ringSpeed : 2.2) + (form.tier - 1) * 0.35));
      ctx.strokeStyle = this.awakeningTimer > 0 || p.castFlash > 0.18
        ? (form.tier >= 4 ? form.color2 : (sfx ? sfx.primary : '#FDE047'))
        : (form.tier >= 2 ? form.color : (sfx ? sfx.accent : 'rgba(125, 211, 252, 0.78)'));
      ctx.lineWidth = this.awakeningTimer > 0 ? 3.4 : (p.castFlash > 0.18 ? 2.6 : 2 + (form.tier - 1) * 0.25);
      ctx.setLineDash(sfx ? sfx.ringDash : [10, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, (this.awakeningTimer > 0 ? 42 : 35) * form.scale, 0, Math.PI * 2);
      ctx.stroke();

      // Stage II+ Counter-Rotating Inner Ring
      if (form.tier >= 2) {
        ctx.rotate(-this.totalTime * 3.8);
        ctx.strokeStyle = form.color2;
        ctx.lineWidth = 1.6;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.arc(0, 0, 26 * form.scale, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();

      // Stage III ~ V Back Aura: Wings, Sacred Halo Crown & Cosmic Astrolabe Mandala!
      if (form.tier >= 3) {
        this._drawPlayerEvolutionBack(ctx, form);
      }

      // Golden Starlight Invincibility Shield Dome during Ultimate Awakening or Resume Grace!
      if (p.iFrames > 0.85 || this.resumeGraceTimer > 0) {
        ctx.save();
        ctx.strokeStyle = 'rgba(253, 224, 71, 0.82)';
        ctx.fillStyle = 'rgba(253, 224, 71, 0.08)';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(0, -2, 43 * form.scale, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      ctx.save();
      ctx.rotate(p.tilt);
      const bob = Math.sin(this.totalTime * 5.8) * 3;
      if (chibi && chibi.naturalWidth > 0) {
        const ch = 82 * form.scale;
        const cw = ch * (chibi.naturalWidth / chibi.naturalHeight);
        ctx.drawImage(chibi, -cw / 2, -ch * 0.58 + bob, cw, ch);
      } else {
        ctx.fillStyle = form.color;
        ctx.beginPath();
        ctx.arc(0, bob, 20 * form.scale, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Stage II ~ V Orbiting Crystal Funnels (2 / 3 / 4 / 5)
      if (form.funnels > 0) {
        this._drawPlayerFunnels(ctx, form);
      }

      // STG Core Hitbox Diamond (always sharp, lights crimson when bullets approach!)
      let nearThreat = false;
      for (const b of this.enemyBullets) {
        if (Math.hypot(b.x - p.x, b.y - p.y) < 76) { nearThreat = true; break; }
      }
      ctx.save();
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = nearThreat ? '#F43F5E' : (form.tier >= 4 ? form.color2 : '#38BDF8');
      ctx.globalAlpha = nearThreat ? 0.95 : 0.72;
      ctx.fillRect(-5.5, -5.5, 11, 11);
      ctx.fillStyle = '#FFFFFF';
      ctx.globalAlpha = 1;
      ctx.fillRect(-2.8, -2.8, 5.6, 5.6);
      ctx.restore();

      ctx.restore();
      this._drawMatrixShield(ctx);
      this._drawAssistCompanion(ctx);
    }

    // 7b. Razor-Sharp Top Impact Accents (diagonal slashes, chain lightning arcs, ultimate rifts/bolts/meteors!)
    const accentFade = (this.effects.length > 34 ? 0.58 : 0.84) * clarityScale;
    for (const fx of this.effects) {
      if (isTopAccent(fx.type)) this._drawEffect(ctx, fx, fx.isUltimate ? 0.98 : accentFade);
    }

    // 8. Shaped High-Contrast Enemy Bullets (Stars / Golden Rings / Crescents / Diamonds / Orbs)
    for (const b of this.enemyBullets) {
      ctx.save();
      ctx.translate(b.x, b.y);
      const col = b.color || '#F43F5E';
      if (b.shape === 'star') {
        ctx.rotate(this.totalTime * 4.5);
        ctx.fillStyle = col;
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        for (let k = 0; k < 4; k++) {
          const a = (Math.PI / 2) * k;
          ctx.lineTo(Math.cos(a) * b.r * 1.45, Math.sin(a) * b.r * 1.45);
          ctx.lineTo(Math.cos(a + Math.PI / 4) * b.r * 0.45, Math.sin(a + Math.PI / 4) * b.r * 0.45);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (b.shape === 'ring') {
        ctx.strokeStyle = col;
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.arc(0, 0, b.r * 1.05, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(0, 0, b.r * 0.36, 0, Math.PI * 2);
        ctx.fill();
      } else if (b.shape === 'crescent') {
        ctx.rotate(Math.atan2(b.vy, b.vx));
        ctx.strokeStyle = col;
        ctx.lineWidth = 4.6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(-3, 0, b.r * 1.35, -Math.PI * 0.45, Math.PI * 0.45);
        ctx.stroke();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.8;
        ctx.stroke();
      } else if (b.shape === 'diamond') {
        ctx.rotate(Math.atan2(b.vy, b.vx));
        ctx.fillStyle = col;
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(b.r * 1.5, 0);
        ctx.lineTo(0, -b.r * 0.85);
        ctx.lineTo(-b.r * 1.2, 0);
        ctx.lineTo(0, b.r * 0.85);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.fillStyle = 'rgba(244, 63, 94, 0.28)';
        ctx.beginPath();
        ctx.arc(0, 0, b.r * 1.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(0, 0, b.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(0, 0, b.r * 0.44, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 9. Bouncy Spring-Pop Damage Numbers (crisp 1.45x pop-in on crits & triggers!)
    ctx.textAlign = 'center';
    for (const f of this.floats) {
      const progress = 1 - f.life / (f.maxLife || 0.5);
      const sc = f.crit
        ? (progress < 0.2 ? 1.45 - progress * 2.0 : 1.05)
        : (progress < 0.16 ? 1.14 - progress * 0.75 : 1);
      ctx.save();
      const clampedFx = Math.max(38, Math.min(this.w - 38, f.x));
      ctx.translate(clampedFx, f.y);
      ctx.scale(sc, sc);
      ctx.globalAlpha = Math.max(0, Math.min(1, f.life * 2.6));
      ctx.font = `900 ${f.size}px "Cascadia Code", Consolas, monospace`;
      ctx.strokeStyle = 'rgba(6, 10, 22, 0.96)';
      ctx.lineWidth = 3.6;
      ctx.strokeText(f.text, 0, 0);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, 0, 0);
      ctx.restore();
    }

    // 10. Clean Editorial Top-Right COMBO / FEVER Ticker
    if (this.combo >= 3) {
      const pop = 1 + this.comboPop * 0.24;
      const topY = this.activeBoss ? 148 : 88;
      ctx.save();
      ctx.translate(W - 14, topY);
      ctx.scale(pop, pop);
      ctx.textAlign = 'right';
      ctx.font = '900 22px "Cascadia Code", Consolas, monospace';
      ctx.strokeStyle = 'rgba(8, 13, 26, 0.94)';
      ctx.lineWidth = 4.2;
      ctx.strokeText(`${this.combo} HIT`, 0, 0);
      ctx.fillStyle = this.feverTimer > 0 ? '#FDE047' : '#38BDF8';
      ctx.fillText(`${this.combo} HIT`, 0, 0);
      ctx.font = '800 10px "Cascadia Code", sans-serif';
      ctx.fillStyle = this.feverTimer > 0 ? '#FEF08A' : '#E2E8F0';
      ctx.fillText(this.feverTimer > 0 ? `OVERCLOCK ${this.feverTimer.toFixed(1)}s` : 'COMBO', 0, 13);
      ctx.restore();
    }

    // 10b. Sleek Non-Glaring Golden Side-Edge FEVER Energy Strips
    if (this.feverTimer > 0) {
      const pulse = 0.42 + Math.sin(this.totalTime * 11) * 0.18;
      ctx.save();
      const lg = ctx.createLinearGradient(0, 0, 14, 0);
      lg.addColorStop(0, `rgba(253, 224, 71, ${pulse})`);
      lg.addColorStop(1, 'rgba(253, 224, 71, 0)');
      ctx.fillStyle = lg;
      ctx.fillRect(0, 56, 14, this.barrierY - 56);
      const rg = ctx.createLinearGradient(W, 0, W - 14, 0);
      rg.addColorStop(0, `rgba(253, 224, 71, ${pulse})`);
      rg.addColorStop(1, 'rgba(253, 224, 71, 0)');
      ctx.fillStyle = rg;
      ctx.fillRect(W - 14, 56, 14, this.barrierY - 56);
      ctx.restore();
    }

    // 10c. Ultimate Domain Framing & Active Ultimate Pill (Act II live feedback!)
    if (this.ultDomain && this.ultDomain.elapsed > 1.32) {
      const dom = this.ultDomain;
      const fadeIn = Math.min(1, (dom.elapsed - 1.32) / 0.22);
      const fadeOut = Math.min(1, dom.life / 0.45);
      const alpha = Math.max(0, Math.min(fadeIn, fadeOut));
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = dom.color;
      ctx.lineWidth = 4;
      ctx.strokeRect(2, 2, W - 4, H - 4);
      ctx.strokeStyle = dom.color2;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(6, 6, W - 12, H - 12);

      const tagY = this.activeBoss ? 144 : 84;
      const pillW = Math.min(W - 120, 214);
      const pillX = 14;
      ctx.fillStyle = 'rgba(6, 13, 28, 0.86)';
      ctx.strokeStyle = dom.color2;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(pillX, tagY, pillW, 24, 999);
      ctx.fill();
      ctx.stroke();

      ctx.font = '900 11.5px "PingFang SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#FEF08A';
      const tierLabel = dom.tier > 1 ? `${dom.tierRoman}阶奥义解放` : '奥义解放';
      ctx.fillText(`✦ ${tierLabel} · ${dom.shortName} ✦`, pillX + pillW / 2, tagY + 16);
      ctx.restore();
    }

    if (this.defeatSeq) {
      const t = Math.min(1, this.defeatSeq.elapsed / 0.45);
      ctx.save();
      ctx.fillStyle = `rgba(127, 29, 29, ${0.32 * t})`;
      ctx.fillRect(0, 0, W, H);
      ctx.textAlign = 'center';
      ctx.globalAlpha = t;
      ctx.font = '900 28px "PingFang SC", sans-serif';
      ctx.strokeStyle = 'rgba(8, 13, 26, 0.95)';
      ctx.lineWidth = 5;
      ctx.strokeText('算力防线崩解', W / 2, H * 0.46);
      ctx.fillStyle = '#FDA4AF';
      ctx.fillText('算力防线崩解', W / 2, H * 0.46);
      ctx.restore();
    }

    if (this.screenFlash > 0.01) {
      ctx.save();
      ctx.globalAlpha = Math.min(0.14, this.screenFlash * 0.18);
      ctx.fillStyle = this.screenFlashColor;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }

    ctx.restore();
  }

  _drawPlayerEvolutionBack(ctx, form) {
    const t = this.totalTime;
    const flap = Math.sin(t * 6.5) * 0.14;
    const sc = form.scale;

    // 1. Stage V Cosmic 8-Point Astrolabe Mandala behind character!
    if (form.tier >= 5) {
      ctx.save();
      ctx.translate(0, -8);
      ctx.rotate(t * 0.85);
      ctx.strokeStyle = 'rgba(232, 121, 249, 0.56)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, 54 * sc, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(253, 224, 71, 0.65)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let k = 0; k < 8; k++) {
        const a = (Math.PI / 4) * k;
        const r = k % 2 === 0 ? 52 * sc : 28 * sc;
        if (k === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
    }

    // 2. Sleek Swept-Upward Luminous Energy Wings (Stage III: 2 wings, Stage IV: 4 wings, Stage V: 6 prism wings!)
    const pairCount = form.tier >= 5 ? 3 : (form.tier >= 4 ? 2 : 1);
    for (const side of [-1, 1]) {
      for (let pIdx = 0; pIdx < pairCount; pIdx++) {
        ctx.save();
        ctx.translate(side * 10, -10 + pIdx * 5);
        const baseAng = side * (-0.36 + pIdx * 0.32 + flap * (1 - pIdx * 0.18));
        ctx.rotate(baseAng);
        const wLen = (40 + form.tier * 3.5 - pIdx * 6) * sc;
        const wThick = (11 - pIdx * 2.0) * sc;
        const wCol = form.tier >= 5
          ? (pIdx === 0 ? '#E879F9' : (pIdx === 1 ? '#38BDF8' : '#FDE047'))
          : (pIdx === 0 ? form.color : form.color2);

        const wg = ctx.createLinearGradient(0, 0, side * wLen, -wThick);
        wg.addColorStop(0, `${wCol}55`);
        wg.addColorStop(0.65, `${wCol}22`);
        wg.addColorStop(1, `${wCol}05`);
        ctx.fillStyle = wg;
        ctx.beginPath();
        ctx.moveTo(0, 2);
        ctx.quadraticCurveTo(side * wLen * 0.42, -wThick * 1.55, side * wLen, -wThick * 0.9);
        ctx.quadraticCurveTo(side * wLen * 0.62, wThick * 0.25, 0, wThick * 0.35);
        ctx.closePath();
        ctx.fill();

        ctx.globalAlpha = 0.72;
        ctx.strokeStyle = wCol;
        ctx.lineWidth = 1.4;
        ctx.stroke();

        ctx.globalAlpha = 0.65;
        ctx.strokeStyle = '#FEF9C3';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(side * 3, 1);
        ctx.quadraticCurveTo(side * wLen * 0.45, -wThick * 0.7, side * wLen * 0.86, -wThick * 0.68);
        ctx.stroke();
        ctx.restore();
      }
    }

    // 3. Stage IV ~ V Floating Sacred Halo Crown behind head!
    if (form.tier >= 4) {
      ctx.save();
      ctx.translate(0, -40 * sc + Math.sin(t * 5.8) * 2.2);
      ctx.scale(1, 0.36);
      ctx.rotate(t * 2.2);
      ctx.strokeStyle = form.tier >= 5 ? '#FDE047' : '#F59E0B';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(0, 0, 22 * sc, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = form.tier >= 5 ? '#E879F9' : '#FEF08A';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.arc(0, 0, 29 * sc, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  _drawPlayerFunnels(ctx, form) {
    const count = form.funnels;
    if (!count) return;
    const t = this.totalTime;
    const orbitR = 44 + form.tier * 2;
    ctx.save();
    for (let k = 0; k < count; k++) {
      const ang = t * 2.5 + (Math.PI * 2 * k) / count;
      const fx = Math.cos(ang) * orbitR;
      const fy = -6 + Math.sin(ang) * orbitR * 0.65;
      const fCol = form.tier >= 5
        ? (k % 2 === 0 ? '#E879F9' : '#38BDF8')
        : (k % 2 === 0 ? form.color : form.color2);

      // Subtle golden energy tether on Stage IV+
      if (form.tier >= 4) {
        ctx.save();
        ctx.strokeStyle = fCol;
        ctx.globalAlpha = 0.24;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(0, -6);
        ctx.lineTo(fx, fy);
        ctx.stroke();
        ctx.restore();
      }

      ctx.save();
      ctx.translate(fx, fy);
      ctx.rotate(t * 4.2 + k);
      ctx.fillStyle = `${fCol}44`;
      ctx.beginPath();
      ctx.arc(0, 0, 8.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = fCol;
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(0, -6.5);
      ctx.lineTo(4.5, 0);
      ctx.lineTo(0, 6.5);
      ctx.lineTo(-4.5, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  _drawUltDomain(ctx, W, H) {
    const dom = this.ultDomain;
    if (!dom) return;
    const tier = dom.tier || 1;
    const enter = Math.min(1, dom.elapsed / 0.26);
    const exit = Math.min(1, dom.life / 0.55);
    const a = Math.max(0, Math.min(enter, exit));
    const cx = W * 0.5;
    const cy = H * 0.44;
    const baseR = Math.min(W, H) * (0.38 + enter * 0.06 + (tier - 1) * 0.02);

    ctx.save();
    // 1. Astral Reality-Shift Darkened Backdrop (makes Ultimate slashes/bolts/meteors POP!)
    ctx.globalAlpha = a * (0.52 + (tier - 1) * 0.04);
    const bgGrad = ctx.createRadialGradient(cx, cy, baseR * 0.15, cx, cy, Math.max(W, H) * 0.72);
    bgGrad.addColorStop(0, dom.color);
    bgGrad.addColorStop(0.45, tier >= 5 ? 'rgba(32, 10, 56, 0.78)' : 'rgba(8, 18, 44, 0.74)');
    bgGrad.addColorStop(1, 'rgba(4, 7, 18, 0.92)');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Tier 3+ Vertical Edge Aurora Light Pillars
    if (tier >= 3) {
      ctx.globalAlpha = a * 0.28;
      const pilW = 24 + (tier - 3) * 10;
      const lg = ctx.createLinearGradient(0, 0, pilW, 0);
      lg.addColorStop(0, dom.color2);
      lg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = lg;
      ctx.fillRect(0, 0, pilW, H);
      const rg = ctx.createLinearGradient(W, 0, W - pilW, 0);
      rg.addColorStop(0, dom.color2);
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = rg;
      ctx.fillRect(W - pilW, 0, pilW, H);
    }

    // 2. Twin Counter-Rotating Sacred Magic Circles + 12 Clockwork Ticks
    ctx.globalAlpha = a * 0.78;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(dom.elapsed * (0.65 + (tier - 1) * 0.12));
    ctx.strokeStyle = dom.color;
    ctx.lineWidth = 3.0;
    ctx.beginPath();
    ctx.arc(0, 0, baseR, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = dom.color2;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, baseR * 0.91, 0, Math.PI * 2);
    ctx.stroke();

    for (let k = 0; k < 12; k++) {
      const ang = (Math.PI * 2 * k) / 12;
      ctx.beginPath();
      ctx.moveTo(Math.cos(ang) * baseR * 0.85, Math.sin(ang) * baseR * 0.85);
      ctx.lineTo(Math.cos(ang) * baseR * 1.04, Math.sin(ang) * baseR * 1.04);
      ctx.stroke();
    }

    ctx.strokeStyle = dom.color2;
    ctx.lineWidth = 2.2;
    for (let t = 0; t < 2; t++) {
      ctx.beginPath();
      for (let k = 0; k < 3; k++) {
        const ang = t * (Math.PI / 3) + k * ((Math.PI * 2) / 3);
        const px = Math.cos(ang) * baseR * 0.88;
        const py = Math.sin(ang) * baseR * 0.88;
        if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
    }
    ctx.restore();

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-dom.elapsed * (1.1 + (tier - 1) * 0.16));
    ctx.strokeStyle = dom.color;
    ctx.lineWidth = 2.0;
    ctx.setLineDash([10, 7]);
    ctx.beginPath();
    ctx.arc(0, 0, baseR * 0.56, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = '#E0F2FE';
    ctx.globalAlpha = a * 0.55;
    ctx.lineWidth = 1.4;
    const starPts = tier >= 5 ? 12 : 8;
    ctx.beginPath();
    for (let k = 0; k < starPts; k++) {
      const ang = ((Math.PI * 2) / starPts) * k;
      const rr = k % 2 === 0 ? baseR * 0.54 : baseR * 0.24;
      if (k === 0) ctx.moveTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
      else ctx.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.restore();

    // Tier 4-5 Outer Counter-Rotating Sacred Ring + Orbiting Nodes
    if (tier >= 4) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(-dom.elapsed * 0.45);
      ctx.globalAlpha = a * 0.65;
      ctx.strokeStyle = tier >= 5 ? '#E879F9' : '#FDE047';
      ctx.lineWidth = 1.8;
      ctx.setLineDash([14, 10]);
      ctx.beginPath();
      ctx.arc(0, 0, baseR * 1.16, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      const nodeCount = tier >= 5 ? 6 : 4;
      for (let k = 0; k < nodeCount; k++) {
        const na = (Math.PI * 2 * k) / nodeCount;
        ctx.fillStyle = k % 2 === 0 ? '#FDE047' : '#38BDF8';
        ctx.beginPath();
        ctx.arc(Math.cos(na) * baseR * 1.16, Math.sin(na) * baseR * 1.16, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 3. Ambient Theme Starfield Motes around periphery (denser at higher tiers!)
    ctx.globalAlpha = a * 0.65;
    const moteCount = 14 + (tier - 1) * 4;
    for (let i = 0; i < moteCount; i++) {
      const seed = i * 1.618;
      const px = ((seed * 193 + dom.elapsed * (i % 2 ? 32 : -26)) % W + W) % W;
      const py = ((seed * 311 + dom.elapsed * (40 + (i % 4) * 14)) % (H - 96) + (H - 96)) % (H - 96);
      const sz = 2.2 + (i % 3) * 1.4;
      ctx.fillStyle = i % 3 === 0 ? dom.color : (i % 3 === 1 ? '#FDE047' : '#E879F9');
      ctx.beginPath();
      ctx.arc(px, py, sz, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _drawProjectile(ctx, pr, alphaScale = 1) {
    const sfx = SKIN_ATK_FX[this.skin];
    // Silky glowing tapered ribbon trail with bright inner core
    if (pr.trail && pr.trail.length >= 2) {
      ctx.save();
      ctx.lineCap = 'round';
      for (let i = 1; i < pr.trail.length; i++) {
        const ratio = i / pr.trail.length;
        ctx.strokeStyle = sfx
          ? (i % 2 === 0 ? sfx.primary : sfx.accent)
          : (pr.id === 'whale_tide' && i === pr.trail.length - 1 ? '#FDE047' : pr.color);
        ctx.globalAlpha = ratio * 0.56 * alphaScale;
        ctx.lineWidth = Math.max(1.8, pr.r * 1.05 * ratio);
        ctx.beginPath();
        ctx.moveTo(pr.trail[i - 1].x, pr.trail[i - 1].y);
        ctx.lineTo(pr.trail[i].x, pr.trail[i].y);
        ctx.stroke();

        // Crisp luminous inner ribbon core
        ctx.strokeStyle = '#F8FAFC';
        ctx.globalAlpha = ratio * 0.34 * alphaScale;
        ctx.lineWidth = Math.max(0.9, pr.r * 0.34 * ratio);
        ctx.stroke();
      }
      ctx.restore();
    }

    ctx.save();
    ctx.globalAlpha = pr.depth > 0 ? alphaScale * 0.86 : alphaScale;
    ctx.translate(pr.x, pr.y);

    if (pr.id === 'whale_tide') {
      // Radiant DeepWhale Starlight Missile: Luminous Cyan Aura + Crystal Fin + Gleaming Gold Core
      ctx.rotate(Math.atan2(pr.vy, pr.vx));
      const aura = ctx.createRadialGradient(0, 0, pr.r * 0.2, 0, 0, pr.r * 1.9);
      aura.addColorStop(0, 'rgba(125, 211, 252, 0.55)');
      aura.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.ellipse(0, 0, pr.r * 2.0, pr.r * 1.15, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(pr.r * 1.9, 0);
      ctx.quadraticCurveTo(pr.r * 0.4, -pr.r * 0.92, -pr.r * 0.95, -pr.r * 0.28);
      ctx.lineTo(-pr.r * 1.55, -pr.r * 0.82);
      ctx.lineTo(-pr.r * 0.92, 0);
      ctx.lineTo(-pr.r * 1.55, pr.r * 0.82);
      ctx.lineTo(-pr.r * 0.95, pr.r * 0.28);
      ctx.quadraticCurveTo(pr.r * 0.4, pr.r * 0.92, pr.r * 1.9, 0);
      ctx.closePath();
      ctx.fillStyle = '#0EA5E9';
      ctx.fill();
      ctx.strokeStyle = '#E0F2FE';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      ctx.fillStyle = '#FDE047';
      ctx.beginPath();
      ctx.moveTo(pr.r * 1.35, 0);
      ctx.lineTo(pr.r * 0.15, -pr.r * 0.3);
      ctx.lineTo(-pr.r * 0.55, 0);
      ctx.lineTo(pr.r * 0.15, pr.r * 0.3);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(pr.r * 0.35, 0, pr.r * 0.22, 0, Math.PI * 2);
      ctx.fill();
    } else if (pr.id === 'moe_lance') {
      // Radiant Crystalline Plasma Spear: Glowing Ice-Blue Energy Blade + White-Gold Core Shaft!
      ctx.rotate(Math.atan2(pr.vy, pr.vx));
      const aura = ctx.createRadialGradient(0, 0, pr.r * 0.2, 0, 0, pr.r * 2.4);
      aura.addColorStop(0, 'rgba(96, 165, 250, 0.52)');
      aura.addColorStop(1, 'rgba(59, 130, 246, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.ellipse(0, 0, pr.r * 2.4, pr.r * 0.95, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(pr.r * 2.5, 0);
      ctx.lineTo(pr.r * 0.15, -pr.r * 0.64);
      ctx.lineTo(-pr.r * 1.35, -pr.r * 0.72);
      ctx.lineTo(-pr.r * 0.65, 0);
      ctx.lineTo(-pr.r * 1.35, pr.r * 0.72);
      ctx.lineTo(pr.r * 0.15, pr.r * 0.64);
      ctx.closePath();
      const lg = ctx.createLinearGradient(-pr.r * 1.3, 0, pr.r * 2.5, 0);
      lg.addColorStop(0, '#1D4ED8');
      lg.addColorStop(0.55, '#38BDF8');
      lg.addColorStop(1, '#E0F2FE');
      ctx.fillStyle = lg;
      ctx.fill();
      ctx.strokeStyle = '#FDE047';
      ctx.lineWidth = 1.3;
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.moveTo(pr.r * 2.0, 0);
      ctx.lineTo(-pr.r * 0.75, -pr.r * 0.2);
      ctx.lineTo(-pr.r * 0.75, pr.r * 0.2);
      ctx.closePath();
      ctx.fill();
    } else if (pr.id === 'gpu_overheat') {
      // Blazing Solar-Comet Fireball with Molten Corona!
      const pulse = 1 + Math.sin(pr.spin * 1.6) * 0.1;
      const aura = ctx.createRadialGradient(0, 0, pr.r * 0.2, 0, 0, pr.r * 1.75 * pulse);
      aura.addColorStop(0, 'rgba(253, 224, 71, 0.75)');
      aura.addColorStop(0.55, 'rgba(251, 146, 60, 0.42)');
      aura.addColorStop(1, 'rgba(220, 38, 38, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, pr.r * 1.75 * pulse, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#EA580C';
      ctx.beginPath();
      ctx.arc(0, 0, pr.r * 1.02, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FDE047';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      ctx.fillStyle = '#FB923C';
      ctx.beginPath();
      ctx.arc(0, 0, pr.r * 0.78, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FEF08A';
      ctx.beginPath();
      ctx.arc(0, 0, pr.r * 0.46, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(0, 0, pr.r * 0.22, 0, Math.PI * 2);
      ctx.fill();
    } else if (pr.id === 'kv_frost') {
      // Shimmering 6-Point Frost Crystal Gem!
      ctx.rotate(pr.spin * 0.78);
      const aura = ctx.createRadialGradient(0, 0, pr.r * 0.1, 0, 0, pr.r * 1.5);
      aura.addColorStop(0, 'rgba(186, 230, 253, 0.6)');
      aura.addColorStop(1, 'rgba(34, 211, 238, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, pr.r * 1.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 2.8;
      for (let k = 0; k < 3; k++) {
        const a = (Math.PI / 3) * k;
        ctx.beginPath();
        ctx.moveTo(-Math.cos(a) * pr.r * 1.28, -Math.sin(a) * pr.r * 1.28);
        ctx.lineTo(Math.cos(a) * pr.r * 1.28, Math.sin(a) * pr.r * 1.28);
        ctx.stroke();
      }
      ctx.strokeStyle = '#E0F2FE';
      ctx.lineWidth = 1.4;
      for (let k = 0; k < 3; k++) {
        const a = (Math.PI / 3) * k;
        ctx.beginPath();
        ctx.moveTo(-Math.cos(a) * pr.r * 1.24, -Math.sin(a) * pr.r * 1.24);
        ctx.lineTo(Math.cos(a) * pr.r * 1.24, Math.sin(a) * pr.r * 1.24);
        ctx.stroke();
      }
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(0, 0, pr.r * 0.42, 0, Math.PI * 2);
      ctx.fill();
    } else if (pr.boomerang || pr.id === 'context_blade') {
      // Luminous Violet-Gold Spinning Starlight Chakram!
      ctx.rotate(pr.spin);
      const aura = ctx.createRadialGradient(0, 0, pr.r * 0.2, 0, 0, pr.r * 1.55);
      aura.addColorStop(0, 'rgba(232, 121, 249, 0.5)');
      aura.addColorStop(1, 'rgba(147, 51, 234, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, pr.r * 1.55, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(232, 121, 249, 0.85)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 0, pr.r * 1.18, 0, Math.PI * 1.45);
      ctx.stroke();

      ctx.beginPath();
      for (let k = 0; k < 4; k++) {
        const a = (Math.PI / 2) * k;
        ctx.lineTo(Math.cos(a) * pr.r * 1.38, Math.sin(a) * pr.r * 1.38);
        ctx.lineTo(Math.cos(a + Math.PI / 4) * pr.r * 0.36, Math.sin(a + Math.PI / 4) * pr.r * 0.36);
      }
      ctx.closePath();
      ctx.fillStyle = '#A855F7';
      ctx.fill();
      ctx.strokeStyle = '#FEF08A';
      ctx.lineWidth = 1.35;
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(0, 0, pr.r * 0.3, 0, Math.PI * 2);
      ctx.fill();
    } else if (pr.id === 'wing_slash') {
      // Wide Luminous Anime Crescent Wave from Stage III+ Wings!
      ctx.rotate(Math.atan2(pr.vy, pr.vx));
      ctx.strokeStyle = pr.color || '#818CF8';
      ctx.lineWidth = 6.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(-pr.r * 0.45, 0, pr.r * 1.15, -Math.PI * 0.42, Math.PI * 0.42);
      ctx.stroke();
      ctx.strokeStyle = pr.glow || '#FDE047';
      ctx.lineWidth = 3.0;
      ctx.stroke();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    } else {
      ctx.fillStyle = pr.color;
      ctx.beginPath();
      ctx.arc(0, 0, pr.r * 0.88, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FEF08A';
      ctx.beginPath();
      ctx.arc(0, 0, pr.r * 0.38, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _drawEffect(ctx, fx, alphaScale = 1) {
    const p = 1 - Math.max(0, fx.life / (fx.maxLife || 0.3));
    const a = Math.max(0, fx.life / (fx.maxLife || 0.3));
    ctx.save();
    ctx.globalAlpha = a * (fx.isUltimate ? 0.96 : 0.9 * alphaScale);

    if (fx.type === 'slash') {
      // Razor-Sharp Anime Diagonal Impact Slash!
      ctx.translate(fx.x, fx.y);
      ctx.rotate(fx.ang);
      const len = fx.len * (0.62 + p * 0.56);
      const thick = Math.max(1.6, 5.2 * a);
      ctx.fillStyle = fx.color;
      ctx.beginPath();
      ctx.moveTo(-len, 0);
      ctx.quadraticCurveTo(0, -thick * 1.25, len, 0);
      ctx.quadraticCurveTo(0, thick * 1.25, -len, 0);
      ctx.fill();
      ctx.fillStyle = 'rgba(254, 249, 195, 0.94)';
      ctx.beginPath();
      ctx.moveTo(-len * 0.68, 0);
      ctx.quadraticCurveTo(0, -thick * 0.44, len * 0.68, 0);
      ctx.quadraticCurveTo(0, thick * 0.44, -len * 0.68, 0);
      ctx.fill();
    } else if (fx.type === 'muzzle') {
      ctx.globalAlpha = a * 0.72;
      ctx.translate(fx.x, fx.y);
      ctx.rotate(fx.ang);
      const r = fx.r * (0.48 + p * 0.52);
      ctx.fillStyle = fx.color;
      ctx.beginPath();
      for (let k = 0; k < 4; k++) {
        const ang = (Math.PI / 2) * k;
        ctx.lineTo(Math.cos(ang) * r, Math.sin(ang) * r);
        ctx.lineTo(Math.cos(ang + Math.PI / 4) * r * 0.24, Math.sin(ang + Math.PI / 4) * r * 0.24);
      }
      ctx.closePath();
      ctx.fill();
    } else if (fx.type === 'firenova') {
      // Multi-Layer Crimson-Orange-Gold Fire Explosion (auto-lightens gradient when storm is dense!)
      const r = fx.maxR * (0.28 + p * 0.8);
      if (this.effects.length < 26) {
        const grad = ctx.createRadialGradient(fx.x, fx.y, r * 0.16, fx.x, fx.y, r);
        grad.addColorStop(0, `rgba(253, 224, 71, ${a * 0.3})`);
        grad.addColorStop(0.62, `rgba(251, 146, 60, ${a * 0.26})`);
        grad.addColorStop(1, 'rgba(220, 38, 38, 0)');
        ctx.fillStyle = grad;
      } else {
        ctx.fillStyle = `rgba(251, 146, 60, ${a * 0.18})`;
      }
      ctx.beginPath();
      ctx.arc(fx.x, fx.y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FB923C';
      ctx.lineWidth = Math.max(1.4, 3.6 * a);
      ctx.stroke();
      ctx.strokeStyle = '#FDE047';
      ctx.lineWidth = Math.max(0.9, 1.9 * a);
      ctx.beginPath();
      ctx.arc(fx.x, fx.y, r * 0.72, 0, Math.PI * 2);
      ctx.stroke();
    } else if (fx.type === 'frostnova') {
      // Barbed 6-Ray Crystalline Ice Burst!
      const r = fx.maxR * (0.3 + p * 0.76);
      ctx.translate(fx.x, fx.y);
      ctx.rotate(p * 0.65);
      ctx.fillStyle = `rgba(56, 189, 248, ${a * 0.18})`;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.85, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = Math.max(1.2, 2.6 * a);
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#BAE6FD';
      ctx.lineWidth = Math.max(1, 2.0 * a);
      for (let k = 0; k < 6; k++) {
        const ang = (Math.PI / 3) * k;
        const cx = Math.cos(ang);
        const sy = Math.sin(ang);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(cx * r, sy * r);
        ctx.moveTo(cx * r * 0.58, sy * r * 0.58);
        ctx.lineTo(Math.cos(ang - 0.24) * r * 0.78, Math.sin(ang - 0.24) * r * 0.78);
        ctx.moveTo(cx * r * 0.58, sy * r * 0.58);
        ctx.lineTo(Math.cos(ang + 0.24) * r * 0.78, Math.sin(ang + 0.24) * r * 0.78);
        ctx.stroke();
      }
    } else if (fx.type === 'sigil') {
      const r = fx.r * (0.68 + p * 0.55);
      ctx.translate(fx.x, fx.y);
      ctx.rotate(p * 3.4);
      ctx.strokeStyle = fx.color;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#FDE047';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      for (let k = 0; k < 4; k++) {
        const ang = (Math.PI / 2) * k;
        if (k === 0) ctx.moveTo(Math.cos(ang) * r, Math.sin(ang) * r);
        else ctx.lineTo(Math.cos(ang) * r, Math.sin(ang) * r);
      }
      ctx.closePath();
      ctx.stroke();
    } else if (fx.type === 'shockwave') {
      const curR = Math.max(4, fx.maxR * (0.24 + p * 0.8));
      ctx.strokeStyle = fx.color;
      ctx.lineWidth = Math.max(1.4, 4.2 * a);
      ctx.beginPath();
      ctx.arc(fx.x, fx.y, curR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = fx.color2 || '#FEF08A';
      ctx.lineWidth = Math.max(0.9, 2.0 * a);
      ctx.beginPath();
      ctx.arc(fx.x, fx.y, curR * 0.82, 0, Math.PI * 2);
      ctx.stroke();
    } else if (fx.type === 'arc') {
      const segs = 5;
      const pts = [];
      for (let s = 0; s <= segs; s++) {
        const f = s / segs;
        const jx = (s > 0 && s < segs) ? (Math.random() - 0.5) * 24 : 0;
        const jy = (s > 0 && s < segs) ? (Math.random() - 0.5) * 24 : 0;
        pts.push({ x: fx.x1 + (fx.x2 - fx.x1) * f + jx, y: fx.y1 + (fx.y2 - fx.y1) * f + jy });
      }
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.strokeStyle = fx.color || '#38BDF8';
      ctx.lineWidth = Math.max(1.6, 4.6 * a);
      ctx.beginPath();
      pts.forEach((pt, i) => (i === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
      ctx.stroke();
      ctx.strokeStyle = '#E0F2FE';
      ctx.lineWidth = Math.max(1, 1.8 * a);
      ctx.stroke();
    } else if (fx.type === 'ult_bloom') {
      // Colossal 6-Petal Ocean-Cyan & Solar-Gold Starlight Mandala Bloom!
      const r = fx.maxR * (0.22 + Math.pow(p, 0.55) * 0.85);
      ctx.globalAlpha = a * 0.92;
      ctx.translate(fx.x, fx.y);
      ctx.rotate(p * 0.85);
      for (let k = 0; k < 6; k++) {
        ctx.save();
        ctx.rotate((Math.PI * 2 * k) / 6);
        ctx.fillStyle = 'rgba(56, 189, 248, 0.2)';
        ctx.strokeStyle = fx.color || '#38BDF8';
        ctx.lineWidth = Math.max(1.8, 4.4 * a);
        ctx.beginPath();
        ctx.ellipse(0, -r * 0.48, r * 0.24, r * 0.48, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = fx.color2 || '#FDE047';
        ctx.lineWidth = Math.max(1.1, 2.2 * a);
        ctx.beginPath();
        ctx.ellipse(0, -r * 0.44, r * 0.12, r * 0.34, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      ctx.strokeStyle = fx.color2 || '#FDE047';
      ctx.lineWidth = Math.max(1.4, 3.0 * a);
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.24, 0, Math.PI * 2);
      ctx.stroke();
    } else if (fx.type === 'ult_rift') {
      // Full-Screen 3-Layer Curved Tapered Razor Anime Sword-Slash Crescent!
      const mx = (fx.x1 + fx.x2) * 0.5;
      const my = (fx.y1 + fx.y2) * 0.5;
      const ang = Math.atan2(fx.y2 - fx.y1, fx.x2 - fx.x1);
      const halfLen = Math.hypot(fx.x2 - fx.x1, fx.y2 - fx.y1) * 0.5 * Math.min(1, 0.35 + p * 2.6);
      const thick = (fx.width || 20) * Math.pow(a, 0.7);
      ctx.globalAlpha = Math.min(1, a * 1.12);
      ctx.translate(mx, my);
      ctx.rotate(ang);

      ctx.fillStyle = fx.color || '#38BDF8';
      ctx.beginPath();
      ctx.moveTo(-halfLen, 0);
      ctx.quadraticCurveTo(0, -thick, halfLen, 0);
      ctx.quadraticCurveTo(0, thick, -halfLen, 0);
      ctx.fill();

      ctx.fillStyle = fx.color2 || '#FDE047';
      ctx.beginPath();
      ctx.moveTo(-halfLen * 0.9, 0);
      ctx.quadraticCurveTo(0, -thick * 0.54, halfLen * 0.9, 0);
      ctx.quadraticCurveTo(0, thick * 0.54, -halfLen * 0.9, 0);
      ctx.fill();

      ctx.fillStyle = '#F0F9FF';
      ctx.beginPath();
      ctx.moveTo(-halfLen * 0.78, 0);
      ctx.quadraticCurveTo(0, -Math.max(1.6, thick * 0.22), halfLen * 0.78, 0);
      ctx.quadraticCurveTo(0, Math.max(1.6, thick * 0.22), -halfLen * 0.78, 0);
      ctx.fill();
    } else if (fx.type === 'ult_bolt') {
      // Colossal 9-Segment Jagged Sky Thunderbolt + 2 Branching Side-Forks + Strike Starburst!
      const segs = 9;
      const pts = [];
      const w = (fx.width || 18) * (0.45 + a * 0.55);
      for (let s = 0; s <= segs; s++) {
        const f = s / segs;
        const jitter = (s > 0 && s < segs) ? (Math.sin(s * 17.3 + this.totalTime * 42) * w * 1.25) : 0;
        pts.push({ x: fx.x1 + (fx.x2 - fx.x1) * f + jitter, y: fx.y1 + (fx.y2 - fx.y1) * f });
      }
      ctx.globalAlpha = Math.min(1, a * 1.12);
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';

      ctx.strokeStyle = fx.color || '#38BDF8';
      ctx.lineWidth = w * 1.38;
      ctx.beginPath();
      pts.forEach((pt, i) => (i === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
      ctx.stroke();

      ctx.strokeStyle = fx.color2 || '#FDE047';
      ctx.lineWidth = w * 0.65;
      ctx.stroke();

      ctx.strokeStyle = '#F8FAFC';
      ctx.lineWidth = Math.max(2.4, w * 0.26);
      ctx.stroke();

      ctx.strokeStyle = '#67E8F9';
      ctx.lineWidth = Math.max(2, w * 0.26);
      for (const idx of [3, 6]) {
        const bp = pts[idx];
        const side = idx === 3 ? -1 : 1;
        ctx.beginPath();
        ctx.moveTo(bp.x, bp.y);
        ctx.lineTo(bp.x + side * (32 + w), bp.y + 38);
        ctx.lineTo(bp.x + side * (54 + w), bp.y + 76);
        ctx.stroke();
      }
      ctx.fillStyle = '#FEF9C3';
      ctx.beginPath();
      ctx.arc(fx.x2, fx.y2, w * 0.8, 0, Math.PI * 2);
      ctx.fill();
    } else if (fx.type === 'ult_icefield') {
      // Giant Rotating Crystalline 6-Arm Frost Snowflake Mandala!
      const r = fx.maxR * (0.25 + Math.pow(p, 0.5) * 0.82);
      ctx.globalAlpha = a * 0.92;
      ctx.translate(fx.x, fx.y);
      ctx.rotate(p * 0.48);
      ctx.fillStyle = `rgba(34, 211, 238, ${a * 0.16})`;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.92, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#22D3EE';
      ctx.lineWidth = Math.max(2, 4.5 * a);
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();

      for (let k = 0; k < 6; k++) {
        ctx.save();
        ctx.rotate((Math.PI / 3) * k);
        ctx.strokeStyle = '#E0F2FE';
        ctx.lineWidth = Math.max(1.8, 3.6 * a);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(r, 0);
        ctx.moveTo(r * 0.45, 0);
        ctx.lineTo(r * 0.62, -r * 0.14);
        ctx.moveTo(r * 0.45, 0);
        ctx.lineTo(r * 0.62, r * 0.14);
        ctx.moveTo(r * 0.72, 0);
        ctx.lineTo(r * 0.86, -r * 0.11);
        ctx.moveTo(r * 0.72, 0);
        ctx.lineTo(r * 0.86, r * 0.11);
        ctx.stroke();
        ctx.restore();
      }
    } else if (fx.type === 'ult_meteor') {
      // Blazing Diagonal Crimson-Orange-Gold Comet Streak!
      const headT = Math.min(1, p * 2.2);
      const hx = fx.x1 + (fx.x2 - fx.x1) * headT;
      const hy = fx.y1 + (fx.y2 - fx.y1) * headT;
      const tailT = Math.max(0, headT - 0.55);
      const tx = fx.x1 + (fx.x2 - fx.x1) * tailT;
      const ty = fx.y1 + (fx.y2 - fx.y1) * tailT;
      ctx.globalAlpha = Math.min(1, a * 1.12);
      ctx.lineCap = 'round';
      ctx.strokeStyle = fx.color || '#FB923C';
      ctx.lineWidth = 18 * a;
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.lineTo(hx, hy);
      ctx.stroke();

      ctx.strokeStyle = '#FDE047';
      ctx.lineWidth = 8 * a;
      ctx.stroke();

      ctx.fillStyle = '#FEF9C3';
      ctx.beginPath();
      ctx.arc(hx, hy, 11 * a, 0, Math.PI * 2);
      ctx.fill();
    } else if (fx.type === 'ult_supernova') {
      // Colossal Eclipse Supernova with 8 Starburst Flare Rays & Triple Chromatic Rings!
      const r = fx.maxR * (0.18 + Math.pow(p, 0.52) * 0.88);
      ctx.globalAlpha = a * 0.94;
      ctx.translate(fx.x, fx.y);

      const grad = ctx.createRadialGradient(0, 0, r * 0.08, 0, 0, r);
      grad.addColorStop(0, `rgba(254, 249, 195, ${a * 0.36})`);
      grad.addColorStop(0.35, `rgba(232, 121, 249, ${a * 0.32})`);
      grad.addColorStop(0.7, `rgba(251, 146, 60, ${a * 0.22})`);
      grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.rotate(p * 0.9);
      for (let k = 0; k < 8; k++) {
        ctx.save();
        ctx.rotate((Math.PI / 4) * k);
        ctx.fillStyle = k % 2 === 0 ? (fx.color2 || '#E879F9') : '#FDE047';
        ctx.beginPath();
        ctx.moveTo(0, -4.2 * a);
        ctx.lineTo(r * 1.05, 0);
        ctx.lineTo(0, 4.2 * a);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();

      ctx.strokeStyle = fx.color || '#FB923C';
      ctx.lineWidth = Math.max(2, 5.5 * a);
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = fx.color2 || '#E879F9';
      ctx.lineWidth = Math.max(1.6, 3.6 * a);
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.74, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = Math.max(1.2, 2.4 * a);
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.48, 0, Math.PI * 2);
      ctx.stroke();
    } else if (fx.type === 'evo_ascend') {
      // Dramatic Vertical Ascension Light Pillar + Double Sacred Rings + 8-Point Starburst!
      const r = fx.maxR * (0.22 + Math.pow(p, 0.5) * 0.85);
      const pilW = (46 + (fx.tier || 2) * 8) * a;
      ctx.globalAlpha = a * 0.88;
      const pilGrad = ctx.createLinearGradient(fx.x - pilW, 0, fx.x + pilW, 0);
      pilGrad.addColorStop(0, 'rgba(255,255,255,0)');
      pilGrad.addColorStop(0.5, fx.color || '#38BDF8');
      pilGrad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = pilGrad;
      ctx.fillRect(fx.x - pilW, 0, pilW * 2, this.h);

      ctx.fillStyle = `rgba(254, 249, 195, ${a * 0.55})`;
      ctx.fillRect(fx.x - pilW * 0.22, 0, pilW * 0.44, this.h);

      ctx.translate(fx.x, fx.y);
      ctx.rotate(p * 1.4);
      ctx.strokeStyle = fx.color || '#38BDF8';
      ctx.lineWidth = Math.max(1.8, 4.2 * a);
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = fx.color2 || '#FDE047';
      ctx.lineWidth = Math.max(1.4, 2.8 * a);
      ctx.beginPath();
      for (let k = 0; k < 8; k++) {
        const ang = (Math.PI / 4) * k;
        const rr = k % 2 === 0 ? r * 0.96 : r * 0.36;
        if (k === 0) ctx.moveTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
        else ctx.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
      }
      ctx.closePath();
      ctx.stroke();
    } else if (fx.type === 'ult_singularity') {
      // Colossal Stage IV-V Cosmic Prism Singularity Collapse Finisher!
      const r = fx.maxR * (0.16 + Math.pow(p, 0.48) * 0.9);
      ctx.globalAlpha = a * 0.96;
      ctx.translate(fx.x, fx.y);

      const grad = ctx.createRadialGradient(0, 0, r * 0.06, 0, 0, r);
      grad.addColorStop(0, `rgba(255, 255, 255, ${a * 0.52})`);
      grad.addColorStop(0.24, `rgba(253, 224, 71, ${a * 0.4})`);
      grad.addColorStop(0.55, `rgba(232, 121, 249, ${a * 0.34})`);
      grad.addColorStop(0.82, `rgba(56, 189, 248, ${a * 0.2})`);
      grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();

      // 12 Chromatic Rotating Flare Rays
      ctx.save();
      ctx.rotate(p * 1.45);
      for (let k = 0; k < 12; k++) {
        ctx.save();
        ctx.rotate((Math.PI / 6) * k);
        ctx.fillStyle = k % 3 === 0 ? '#FDE047' : (k % 3 === 1 ? (fx.color || '#E879F9') : '#38BDF8');
        ctx.beginPath();
        ctx.moveTo(0, -4.8 * a);
        ctx.lineTo(r * (k % 2 === 0 ? 1.12 : 0.84), 0);
        ctx.lineTo(0, 4.8 * a);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();

      // Quad Concentric Prism-Gold Shock Rings
      [
        { c: fx.color || '#E879F9', m: 1.0, w: 6.0 },
        { c: '#FDE047', m: 0.78, w: 4.2 },
        { c: '#38BDF8', m: 0.56, w: 3.0 },
        { c: '#FFFFFF', m: 0.32, w: 2.2 }
      ].forEach((ring) => {
        ctx.strokeStyle = ring.c;
        ctx.lineWidth = Math.max(1.2, ring.w * a);
        ctx.beginPath();
        ctx.arc(0, 0, r * ring.m, 0, Math.PI * 2);
        ctx.stroke();
      });
    }
    ctx.restore();
  }

  _drawEnemy(ctx, e) {
    ctx.save();
    // Crisp tactile micro-shudder on hit (punchy on mobs, controlled on Bosses so anime art stays sharp!)
    const jMag = (e.hitSquash || 0) > 0.14 ? e.hitSquash * (e.isBoss ? 3.2 : 4.2) : 0;
    const jx = jMag ? (Math.random() - 0.5) * jMag : 0;
    const jy = jMag ? (Math.random() - 0.5) * jMag : 0;
    ctx.translate(e.x + jx, e.y + jy);

    if (e.phased) ctx.globalAlpha = 0.28;
    else if (e.entering) ctx.globalAlpha = 0.68;
    else if (e.isBoss && e.enterAlpha != null && e.enterAlpha < 1) ctx.globalAlpha = e.enterAlpha;

    // Grounded contact shadow so sprites feel anchored on the stone floor!
    ctx.fillStyle = 'rgba(2, 6, 18, 0.46)';
    ctx.beginPath();
    ctx.ellipse(0, e.isBoss ? e.r * 0.96 : e.r * 0.84, e.isBoss ? e.r * 0.92 : e.r * 0.78, e.isBoss ? 14 : 7, 0, 0, Math.PI * 2);
    ctx.fill();

    // Hexagonal Frozen Ice-Cage outline when chilled (replaces dizzying hue-rotate filter!)
    if (!e.isBoss && e.chillTimer > 0) {
      ctx.save();
      ctx.strokeStyle = 'rgba(103, 232, 249, 0.8)';
      ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      for (let k = 0; k < 6; k++) {
        const a = (Math.PI / 3) * k + e.age * 0.8;
        const px = Math.cos(a) * (e.r + 7);
        const py = Math.sin(a) * (e.r + 7);
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Golden Rotating Elite Vanguard Ring
    if (e.isElite) {
      ctx.save();
      ctx.rotate(e.age * 2.2);
      ctx.strokeStyle = 'rgba(253, 224, 71, 0.88)';
      ctx.lineWidth = 2.4;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.arc(0, 0, e.r + 9, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Paywall Turret haste aura ring
    if (e.kind === 'paywall') {
      ctx.save();
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.28)';
      ctx.setLineDash([5, 5]);
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, 0, 115, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 429 Shield Knight breakable frontal shield arc!
    if (e.shield > 0) {
      ctx.save();
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 3, e.r + 6, Math.PI * 0.16, Math.PI * 0.84);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(224, 242, 254, 0.8)';
      ctx.lineWidth = 1.3;
      ctx.stroke();
      ctx.restore();
    }

    // Cache Mimic golden glimmer aura
    if (e.kind === 'cache') {
      ctx.save();
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.68)';
      ctx.lineWidth = 2.1;
      ctx.setLineDash([4, 4]);
      ctx.rotate(this.totalTime * 2.6);
      ctx.beginPath();
      ctx.arc(0, 0, e.r * 1.22, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Boss Signature Dual-Ring Rotating Magic Circle (shifts to pulsing Crimson-Gold when Enraged <45% HP!)
    if (e.isBoss) {
      const enraged = Boolean(e.enraged);
      ctx.save();
      ctx.rotate(this.totalTime * (enraged ? 1.32 : 0.78));
      ctx.strokeStyle = enraged ? '#F43F5E' : (e.chillTimer > 0 ? '#67E8F9' : (e.aura || '#38BDF8'));
      ctx.globalAlpha = enraged ? (0.48 + Math.sin(this.totalTime * 10) * 0.12) : 0.42;
      ctx.lineWidth = enraged ? 2.8 : 2.1;
      ctx.beginPath();
      ctx.arc(0, 0, e.r * 1.25, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = enraged ? '#FDE047' : (e.aura || '#38BDF8');
      ctx.lineWidth = enraged ? 2.1 : 1.7;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, e.r * 1.06, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    if (e.shieldTimer > 0) {
      ctx.save();
      ctx.strokeStyle = '#FDE047';
      ctx.fillStyle = 'rgba(253, 224, 71, 0.14)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 0, e.r + 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    const img = IMG_CACHE[e.sprite];
    const drawSize = e.isBoss ? e.r * 2.95 : e.r * 2.75;
    const sq = e.hitSquash || 0;
    let sx = 1 + sq * (e.isBoss ? 0.14 : 0.26);
    let sy = 1 - sq * (e.isBoss ? 0.1 : 0.2);
    let bob = Math.sin(e.age * (e.isBoss ? 3.0 : 6.2) + (e.phase || 0)) * (e.isBoss ? 4.2 : 2.4);
    let rot = 0;

    if (!e.isBoss) {
      if (e.kind === 'hallucination') {
        const w = Math.sin(e.age * 7.8 + (e.phase || 0));
        sx *= 1 + w * 0.08;
        sy *= 1 - w * 0.08;
        bob = -Math.abs(w) * 3;
      } else if (e.kind === 'tokenbat' || e.kind === 'gradient') {
        bob = Math.sin(e.age * 12 + (e.phase || 0)) * 4;
        rot = Math.cos(e.age * 4.5 + (e.phase || 0)) * 0.1;
      } else {
        rot = Math.sin(e.age * 5.2 + (e.phase || 0)) * 0.06;
      }
    }

    if (img && img.naturalWidth > 0) {
      const sc = drawSize / Math.max(img.naturalWidth, img.naturalHeight);
      const dw = img.naturalWidth * sc;
      const dh = img.naturalHeight * sc;
      ctx.save();
      ctx.translate(0, bob);
      ctx.rotate(rot);
      ctx.scale(sx, sy);
      ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh);
      // Punchy tactile screen hit sheen (ZERO blinding brightness(1.85) strobe & ZERO GPU filter lag!)
      if (e.hitFlash > 0.16) {
        ctx.globalCompositeOperation = 'screen';
        ctx.globalAlpha = Math.min(e.isBoss ? 0.26 : 0.4, e.hitFlash * (e.isBoss ? 0.26 : 0.4));
        ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh);
      }
      ctx.restore();
    } else {
      ctx.fillStyle = e.color || '#F43F5E';
      ctx.beginPath();
      ctx.arc(0, bob, e.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Shield-Break Stun indicator
    if (e.stunTimer > 0) {
      ctx.save();
      ctx.font = '900 10.5px sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = 'rgba(8, 13, 26, 0.9)';
      ctx.lineWidth = 3;
      ctx.strokeText('破防 STUN', 0, -e.r - 16);
      ctx.fillStyle = '#FDE047';
      ctx.fillText('破防 STUN', 0, -e.r - 16);
      ctx.restore();
    }

    // Crisp HP & Shield Bars for damaged/elite/shielded non-boss mobs
    if (!e.isBoss && (e.isElite || e.hp < e.maxHp || e.shield > 0)) {
      const bw = Math.max(e.isElite ? 42 : 30, e.r * 1.75);
      const bh = e.isElite ? 5.5 : 4.2;
      const by = -Math.max(24, e.r * 1.15 + 6);
      ctx.fillStyle = 'rgba(8, 13, 26, 0.82)';
      ctx.fillRect(-bw / 2, by, bw, bh);
      ctx.fillStyle = e.isElite ? '#F59E0B' : (e.kind === 'cache' ? '#FBBF24' : '#FB7185');
      ctx.fillRect(-bw / 2, by, bw * Math.max(0, e.hp / e.maxHp), bh);
      if (e.shield > 0 && e.maxShield > 0) {
        ctx.fillStyle = 'rgba(8, 13, 26, 0.72)';
        ctx.fillRect(-bw / 2, by - 4, bw, 3);
        ctx.fillStyle = '#38BDF8';
        ctx.fillRect(-bw / 2, by - 4, bw * Math.max(0, e.shield / e.maxShield), 3);
      }
    }

    ctx.restore();
  }
}
