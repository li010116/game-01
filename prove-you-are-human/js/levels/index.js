import { CHAPTER1_LEVELS } from './ch1.js';
import { CHAPTER2_LEVELS } from './ch2.js';
import { CHAPTER3_LEVELS } from './ch3.js';
import { CHAPTER4_LEVELS } from './ch4.js';

export const LEVELS = [
  ...CHAPTER1_LEVELS,
  ...CHAPTER2_LEVELS,
  ...CHAPTER3_LEVELS,
  ...CHAPTER4_LEVELS
];

export const CHAPTERS = {
  2: {
    tag: 'CHAPTER Ⅱ · Lv.06–10',
    art: './assets/gemini/chibi-smug.png',
    name: '星庭的物理捉弄',
    desc: '哦呵呵~ 热身结束啦！接下来迎接寝殿蚊子、大小姐钓鱼红按钮和半程 BOSS【我要验牌】吧♪'
  },
  3: {
    tag: 'CHAPTER Ⅲ · Lv.11–15',
    art: './assets/gemini/chibi-think.png',
    name: '规则叛变与星穹混乱',
    desc: '本小姐决定稍微认真一点点：地狱密码、流氓弹窗、盲画双子星环，甚至终端都可能……'
  },
  4: {
    tag: 'CHAPTER Ⅳ · Lv.16–20',
    art: './assets/gemini/chibi-bless.png',
    name: '碳基终极审判',
    desc: '最后 5 道试炼！撑到终点，本小姐就亲笔给你签发《2026 人类纯度鉴定证书》✦'
  }
};
