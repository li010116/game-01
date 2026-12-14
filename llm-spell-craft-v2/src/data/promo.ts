import type { RankEntry } from '@/types';

export const CREATOR_PROMO_CONFIG = {
  authorMid: '1670277570',
  targetVideoBvid: 'BV1RK41187BN',
  targetVideoLabel: '指定视频',
} as const;

export const CODE_SALT = 'dw671b::r1::code::';

export const SPECIAL_DIGESTS = new Set(['fa5f25b82ce809350b97', 'e682a7feab758df502cd']);

export const CODE_DIGESTS = new Set([
  '1b009d790989a7db', 'a3a1bf9bd6826f69', 'd576d01f4cb371cb', '6a9a0bab0ab9b346',
  '533e074ff0c2deab', '87598548e7b92d54', 'f8d4289608aa6f1c', '08ba56c9933e63a2',
  '7d974a3866c27682', '14dd715f7b0c3e35', 'ec92518a837d2f7e', 'cab0e557bb60b346',
  '8af39c55f482b590', 'bd4f719d41424e01', '3e7fd9dcbb285214', '7d5fddd5631e6253',
  '267cdea68575ef4a', 'f72decc52e8a1af6', '7504aa3b7aa6d4a2', 'add32d5e76515501',
  'd5f52487a26aa42d', 'f25d14c7c20f216e', '6dbff5f9194bdbce', '48d7d1c591295699',
  'c2517e0d8ac44bfa', '4f8e94f4a9ba6576', '07f9b2df0e6e9c24', 'd3b88fc7d5d3d3c9',
  'f792dad884ac2d3e',
]);

export const STORAGE_KEY = 'llm_spell_craft_v1';
export const LEGACY_STARTER_KEY = 'deepwhale_custom_starter';
export const LOCAL_RANK_KEY = 'llm_spell_craft_ranks_v1';
export const DEFAULT_CUSTOM_STARTER = ['batch_multi', 'rag_homing', 'whale_tide'] as const;

export const DEFAULT_MOCK_RANKS: RankEntry[] = [
  { name: '开源鲸落满血版', score: 112480, wave: 15, build: '并发 → 追踪 → 鲸跃弹★3 → 思维→ → 烧卡弹★3' },
  { name: '摸鱼睡衣单通女帝', score: 89320, wave: 15, build: 'FP8速 → 671B暴 → R1激光★3 → MCP⚡ → 回旋刃' },
  { name: '哈吉咪贴脸擦弹王', score: 68450, wave: 14, build: '弹射 → 感电 → 贯穿矛★2 → 思维→ → 烧卡弹' },
  { name: '液冷爆卡炼丹师', score: 51200, wave: 11, build: '并发 → KV冰晶★2 → 思维→ → 烧卡弹★2' },
  { name: '服务器不再繁忙', score: 33900, wave: 8, build: '追踪 → 蒸馏 → 鲸跃弹★2 → 感电' },
  { name: '429盾卫受害者', score: 18600, wave: 5, build: '弹射 → 贯穿矛 → 烧卡弹' },
];
