import { CHAPTER1_LEVELS } from './ch1.js';
import { CHAPTER2_LEVELS } from './ch2.js';
import { CHAPTER3_LEVELS } from './ch3.js';
import { CHAPTER4_LEVELS } from './ch4.js';

export const CHAPTERS = [
  {
    id: 1,
    tag: 'ACT 01 · 青梅保卫战',
    name: '校园日常的青梅危局',
    desc: '剪刀、直男伞、冰美式……快把恋爱番前 4 集的青梅败犬雷全部拆光！',
    art: 'chibi-welcome'
  },
  {
    id: 2,
    tag: 'ACT 02 · 物理拆 UI',
    name: '天台与修罗场的物理拆弹',
    desc: '黄毛转校生、12 级天台台风、死亡 Flag 齐出动！直接打破次元壁物理拆雷！',
    art: 'chibi-panic'
  },
  {
    id: 3,
    tag: 'ACT 03 · 脑洞抗胃痛',
    name: '高能胃痛预警与脑洞反转',
    desc: '直男发言、白色相簿按钮、三选一绝望 BE……纯爱战神绝不屈服！',
    art: 'chibi-blush'
  },
  {
    id: 4,
    tag: 'ACT 04 · 夏日祭终章',
    name: '夏日祭烟花终极救场',
    desc: '大凶签、捞锦鲤、烟花告白夜——亲手为星野樱盖下 100% 纯爱 HE 终章！',
    art: 'chibi-cheer'
  }
];

export const LEVELS = [
  ...CHAPTER1_LEVELS,
  ...CHAPTER2_LEVELS,
  ...CHAPTER3_LEVELS,
  ...CHAPTER4_LEVELS
];
