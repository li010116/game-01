/**
 * Bilibili Toy SDK Adapter for 《深度拼装：大肥鱼单挑大模型》
 * Strictly enforces 307044 rate-limit guard:
 * - Single merged storage key (includes skin preference, 16-Boss Codex & Gacha inventory!), 10s save cooldown
 * - 60s local leaderboard cache, 10s manual refresh cooldown, zero polling
 * - Idempotent submitScore only when personal high score improves
 */
import {
  createDefaultGachaState,
  normalizeGachaState,
  SKIN_TO_CARD_ID,
  FOLLOW_GIFT_TOKENS,
  CODE_GIFT_TOKENS,
  CODE_EXTRA_TOKENS,
  EGG_TAP_GIFT_TOKENS,
  GACHA_CARDS,
  executeGachaPull,
  exchangeCardWithShards,
  calculateRunGachaReward
} from './gacha.js';

const CODE_SALT = 'dw671b::r1::code::';
const SPECIAL_DIGESTS = new Set(['fa5f25b82ce809350b97', 'e682a7feab758df502cd']);
const CODE_DIGESTS = new Set([
  '1b009d790989a7db', 'a3a1bf9bd6826f69', 'd576d01f4cb371cb', '6a9a0bab0ab9b346',
  '533e074ff0c2deab', '87598548e7b92d54', 'f8d4289608aa6f1c', '08ba56c9933e63a2',
  '7d974a3866c27682', '14dd715f7b0c3e35', 'ec92518a837d2f7e', 'cab0e557bb60b346',
  '8af39c55f482b590', 'bd4f719d41424e01', '3e7fd9dcbb285214', '7d5fddd5631e6253',
  '267cdea68575ef4a', 'f72decc52e8a1af6', '7504aa3b7aa6d4a2', 'add32d5e76515501',
  'd5f52487a26aa42d', 'f25d14c7c20f216e', '6dbff5f9194bdbce', '48d7d1c591295699',
  'c2517e0d8ac44bfa', '4f8e94f4a9ba6576', '07f9b2df0e6e9c24', 'd3b88fc7d5d3d3c9',
  'f792dad884ac2d3e'
]);

function sha256Hex(str) {
  const bytes = new TextEncoder().encode(str);
  const K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
  ];
  const H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
  const bitLen = bytes.length * 8;
  const padLen = ((bytes.length + 9 + 63) >> 6) << 6;
  const buf = new Uint8Array(padLen);
  buf.set(bytes);
  buf[bytes.length] = 0x80;
  const dv = new DataView(buf.buffer);
  dv.setUint32(padLen - 8, Math.floor(bitLen / 0x100000000), false);
  dv.setUint32(padLen - 4, bitLen >>> 0, false);
  const w = new Uint32Array(64);
  const rotr = (x, n) => (x >>> n) | (x << (32 - n));
  for (let off = 0; off < padLen; off += 64) {
    for (let i = 0; i < 16; i++) w[i] = dv.getUint32(off + i * 4, false);
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }
    let [a, b, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const t1 = (h + S1 + ch + K[i] + w[i]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const t2 = (S0 + maj) >>> 0;
      h = g; g = f; f = e; e = (d + t1) >>> 0;
      d = c; c = b; b = a; a = (t1 + t2) >>> 0;
    }
    H[0] = (H[0] + a) >>> 0; H[1] = (H[1] + b) >>> 0; H[2] = (H[2] + c) >>> 0; H[3] = (H[3] + d) >>> 0;
    H[4] = (H[4] + e) >>> 0; H[5] = (H[5] + f) >>> 0; H[6] = (H[6] + g) >>> 0; H[7] = (H[7] + h) >>> 0;
  }
  return H.map((x) => x.toString(16).padStart(8, '0')).join('');
}

const STORAGE_KEY = 'llm_spell_craft_v1';
const LEGACY_STARTER_KEY = 'deepwhale_custom_starter';
const DEFAULT_CUSTOM_STARTER = ['batch_multi', 'rag_homing', 'whale_tide'];
const MEME_SKINS = new Set(['ascend', 'rheostat', 'fortune', 'ptx', 'quant', 'busy']);
const VALID_SKINS = new Set(['academy', 'pajama', 'liangsheng', 'cyber', 'spring', ...MEME_SKINS]);
const VALID_DIFFS = new Set(['easy', 'normal', 'nightmare']);
const LOCAL_RANK_KEY = 'llm_spell_craft_ranks_v1';
const SAVE_COOLDOWN_MS = 10000;
const SAVE_DEBOUNCE_MS = 2500;
const MAX_AUTO_RETRY = 4;
const RANK_CACHE_MS = 60000;
const RANK_REFRESH_COOLDOWN_MS = 10000;

const DEFAULT_MOCK_RANKS = [
  { name: '开源鲸落满血版', score: 112480, wave: 15, build: '并发 → 追踪 → 鲸跃弹★3 → 思维→ → 烧卡弹★3' },
  { name: '摸鱼睡衣单通女帝', score: 89320, wave: 15, build: 'FP8速 → 671B暴 → R1激光★3 → MCP⚡ → 回旋刃' },
  { name: '哈吉咪贴脸擦弹王', score: 68450, wave: 14, build: '弹射 → 感电 → 贯穿矛★2 → 思维→ → 烧卡弹' },
  { name: '液冷爆卡炼丹师', score: 51200, wave: 11, build: '并发 → KV冰晶★2 → 思维→ → 烧卡弹★2' },
  { name: '服务器不再繁忙', score: 33900, wave: 8,  build: '追踪 → 蒸馏 → 鲸跃弹★2 → 感电' },
  { name: '429盾卫受害者', score: 18600, wave: 5,  build: '弹射 → 贯穿矛 → 烧卡弹' }
];

function detectHostSDK() {
  if (typeof window === 'undefined') return null;
  if (window.toy && typeof window.toy.getCloudStorage === 'function') return window.toy;
  if (window.biliToy && typeof window.biliToy.getCloudStorage === 'function') return window.biliToy;
  if (window.studio && window.studio.sdk && window.studio.sdk.toy) return window.studio.sdk.toy;
  return window.toy || window.biliToy || null;
}

function generateLocalUid() {
  try {
    const existing = localStorage.getItem('llm_spell_craft_local_uid');
    if (existing) return existing;
    const id = `DW-${Math.floor(100000 + Math.random() * 900000)}`;
    localStorage.setItem('llm_spell_craft_local_uid', id);
    return id;
  } catch (_) {
    return 'DW-671000';
  }
}

function extractProfileFields(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const src = raw.data && typeof raw.data === 'object' ? raw.data : (raw.user && typeof raw.user === 'object' ? raw.user : raw);
  const name = String(src.uname || src.nickname || src.nickName || src.name || src.userName || '').trim();
  const uidRaw = src.uid ?? src.mid ?? src.userId ?? src.openId ?? src.openid ?? src.id ?? '';
  const uid = uidRaw !== '' && uidRaw != null ? String(uidRaw).trim() : '';
  const avatar = String(src.face || src.avatar || src.avatarUrl || src.headImg || src.headimgurl || src.photo || '').trim();
  if (!name && !uid && !avatar) return null;
  return { name, uid, avatar };
}

function isRateLimitError(err) {
  if (!err) return false;
  const code = err.code ?? err.status ?? err.errno;
  return (err.type === 'http_error' && Number(code) === 307044)
    || Number(code) === 307044
    || String(err.message || err).includes('307044');
}

function normalizeMyRankPayload(raw, fallbackTotal = 0) {
  if (!raw || typeof raw !== 'object') return null;
  const src = raw.data && typeof raw.data === 'object' ? raw.data : raw;
  const rank = Math.max(0, Math.round(Number(src.rank ?? src.myRank ?? src.position ?? 0) || 0));
  const ranked = src.ranked !== undefined ? Boolean(src.ranked) : rank > 0;
  const total = Math.max(0, Math.round(Number(src.total ?? src.totalCount ?? src.count ?? src.playerCount ?? fallbackTotal) || 0));
  const score = Math.max(0, Math.round(Number(src.score ?? 0) || 0));
  let percent = null;
  const rawPct = src.percent ?? src.beatPercent ?? src.percentile;
  if (rawPct != null && Number.isFinite(Number(rawPct))) {
    const n = Number(rawPct);
    const pctVal = n > 0 && n <= 1 ? n * 100 : n;
    percent = Math.max(0.1, Math.min(99.9, Number(pctVal.toFixed(1))));
  } else if (ranked && rank > 0 && total > 1) {
    percent = Math.max(0.1, Math.min(99.9, Number((((total - rank) / Math.max(1, total - 1)) * 100).toFixed(1))));
  }
  return { isReal: true, ranked, rank, total, score, percent };
}

function normalizeCustomStarter(raw) {
  if (Array.isArray(raw) && raw.length === 3 && raw.every((id) => typeof id === 'string' && id.length > 0)) {
    return [...raw];
  }
  return [...DEFAULT_CUSTOM_STARTER];
}

function createDefaultSaveData() {
  return {
    v: 2,
    rev: 0,
    updatedAt: 0,
    playerName: '深海大肥鱼',
    userId: '',
    avatarUrl: '',
    skin: 'academy',
    difficulty: 'normal',
    muted: false,
    starterId: '',
    customStarter: [...DEFAULT_CUSTOM_STARTER],
    bestScore: 0,
    submittedBestScore: 0,
    bestWave: 0,
    runs: 0,
    followedUp: false,
    memeEggUnlocked: false,
    memeTrialUsed: false,
    codexBosses: {},
    codexSynergies: [],
    gacha: createDefaultGachaState()
  };
}

function normalizeSaveObject(raw) {
  const def = createDefaultSaveData();
  if (!raw || typeof raw !== 'object') return def;
  const gacha = normalizeGachaState(raw.gacha);
  const hadGacha = Boolean(raw.gacha && typeof raw.gacha === 'object');
  const out = {
    ...def,
    ...raw,
    v: Math.max(2, Number(raw.v) || 2),
    rev: Math.max(0, Math.floor(Number(raw.rev) || 0)),
    updatedAt: Math.max(0, Number(raw.updatedAt) || 0),
    difficulty: VALID_DIFFS.has(raw.difficulty) ? raw.difficulty : 'normal',
    muted: Boolean(raw.muted),
    bestScore: Math.max(0, Math.floor(Number(raw.bestScore) || 0)),
    submittedBestScore: Math.max(0, Math.floor(Number(raw.submittedBestScore) || 0)),
    bestWave: Math.max(0, Math.floor(Number(raw.bestWave) || 0)),
    runs: Math.max(0, Math.floor(Number(raw.runs) || 0)),
    customStarter: normalizeCustomStarter(raw.customStarter),
    codexBosses: raw.codexBosses && typeof raw.codexBosses === 'object' ? { ...raw.codexBosses } : {},
    codexSynergies: Array.isArray(raw.codexSynergies) ? [...new Set(raw.codexSynergies)] : [],
    gacha
  };
  // Smooth legacy save migration: convert prior follow/egg flags into generous Token packs!
  if (!hadGacha) {
    if (out.followedUp && !gacha.claimedGifts.follow) {
      gacha.claimedGifts.follow = true;
      gacha.tokens += FOLLOW_GIFT_TOKENS;
    }
    if (out.memeEggUnlocked && !gacha.claimedGifts.code) {
      gacha.claimedGifts.code = true;
      gacha.tokens += CODE_GIFT_TOKENS;
    }
  }
  return out;
}

function saveProgressWeight(s) {
  if (!s) return 0;
  const g = s.gacha || {};
  const ownedN = g.owned ? Object.keys(g.owned).length : 0;
  return (s.rev || 0) * 1000
    + (g.totalPulls || 0) * 50
    + ownedN * 80
    + (s.runs || 0) * 20
    + Math.min(500, Math.floor((s.bestScore || 0) / 1000));
}

function mergeSaveData(cloudRaw, localRaw) {
  if (!cloudRaw && !localRaw) return createDefaultSaveData();
  if (!cloudRaw) return normalizeSaveObject(localRaw);
  if (!localRaw) return normalizeSaveObject(cloudRaw);

  const cloud = normalizeSaveObject(cloudRaw);
  const local = normalizeSaveObject(localRaw);

  // Choose the newer timeline as primary for mutable balances/preferences
  let primary = cloud;
  let secondary = local;
  if ((local.updatedAt || 0) > (cloud.updatedAt || 0)) {
    primary = local;
    secondary = cloud;
  } else if ((local.updatedAt || 0) === (cloud.updatedAt || 0)) {
    if ((local.rev || 0) > (cloud.rev || 0) || ((local.rev || 0) === (cloud.rev || 0) && saveProgressWeight(local) > saveProgressWeight(cloud))) {
      primary = local;
      secondary = cloud;
    }
  }

  // Monotonically union all permanent unlocks, gacha inventory & battle records across devices!
  const mergedBosses = {};
  const bossKeys = new Set([...Object.keys(primary.codexBosses || {}), ...Object.keys(secondary.codexBosses || {})]);
  for (const k of bossKeys) {
    const a = primary.codexBosses?.[k] || { wins: 0, losses: 0 };
    const b = secondary.codexBosses?.[k] || { wins: 0, losses: 0 };
    mergedBosses[k] = {
      wins: Math.max(Number(a.wins) || 0, Number(b.wins) || 0),
      losses: Math.max(Number(a.losses) || 0, Number(b.losses) || 0)
    };
  }

  const pg = primary.gacha;
  const sg = secondary.gacha;
  const starOf = (v) => (v && typeof v === 'object' ? Number(v.star) : Number(v)) || 0;
  const mergedOwned = {};
  const ownedIds = new Set([...Object.keys(pg.owned || {}), ...Object.keys(sg.owned || {})]);
  for (const cid of ownedIds) {
    const s = Math.max(starOf(pg.owned?.[cid]), starOf(sg.owned?.[cid]));
    if (s > 0) mergedOwned[cid] = Math.max(1, Math.min(5, Math.floor(s)));
  }

  const mergedGacha = normalizeGachaState({
    ...pg,
    totalPulls: Math.max(pg.totalPulls || 0, sg.totalPulls || 0),
    owned: mergedOwned,
    claimedGifts: {
      follow: Boolean(pg.claimedGifts?.follow || sg.claimedGifts?.follow),
      code: Boolean(pg.claimedGifts?.code || sg.claimedGifts?.code),
      eggTap: Boolean(pg.claimedGifts?.eggTap || sg.claimedGifts?.eggTap)
    },
    claimedCodes: [...new Set([...(pg.claimedCodes || []), ...(sg.claimedCodes || [])].map((x) => String(x || '').trim().toLowerCase()).filter(Boolean))],
    firstClearBosses: [...new Set([...(pg.firstClearBosses || []), ...(sg.firstClearBosses || [])])]
  });

  return {
    ...primary,
    v: 2,
    rev: Math.max(cloud.rev || 0, local.rev || 0),
    updatedAt: Math.max(cloud.updatedAt || 0, local.updatedAt || 0),
    playerName: (primary.playerName && primary.playerName !== '深海大肥鱼') ? primary.playerName : (secondary.playerName || '深海大肥鱼'),
    userId: primary.userId || secondary.userId || '',
    avatarUrl: primary.avatarUrl || secondary.avatarUrl || '',
    bestScore: Math.max(cloud.bestScore || 0, local.bestScore || 0),
    submittedBestScore: Math.max(cloud.submittedBestScore || 0, local.submittedBestScore || 0),
    bestWave: Math.max(cloud.bestWave || 0, local.bestWave || 0),
    runs: Math.max(cloud.runs || 0, local.runs || 0),
    followedUp: Boolean(cloud.followedUp || local.followedUp),
    memeEggUnlocked: Boolean(cloud.memeEggUnlocked || local.memeEggUnlocked),
    memeTrialUsed: Boolean(cloud.memeTrialUsed || local.memeTrialUsed),
    codexBosses: mergedBosses,
    codexSynergies: [...new Set([...(primary.codexSynergies || []), ...(secondary.codexSynergies || [])])],
    gacha: mergedGacha
  };
}

/**
 * Safely folds live user actions performed BEFORE slow init() finished hydrating
 * onto the loaded cloud/local veteran save, so veteran balances (tokens/tickets/shards)
 * are NEVER clobbered by unhydrated defaults while live pulls/gifts/preferences are preserved!
 */
function mergeEarlyMutationsOntoBase(baseRaw, liveRaw) {
  const base = normalizeSaveObject(baseRaw);
  const live = normalizeSaveObject(liveRaw);
  const def = createDefaultSaveData();
  const unioned = mergeSaveData(base, live);

  const bg = base.gacha;
  const lg = live.gacha;
  const dg = def.gacha;
  const tokensDelta = (lg.tokens || 0) - (dg.tokens || 0);
  const ticketsDelta = (lg.tickets || 0) - (dg.tickets || 0);
  const shardsDelta = (lg.shards || 0) - (dg.shards || 0);
  const pullsDelta = Math.max(0, (lg.totalPulls || 0) - (dg.totalPulls || 0));

  const mergedGacha = normalizeGachaState({
    ...unioned.gacha,
    tokens: Math.max(0, (bg.tokens || 0) + tokensDelta),
    tickets: Math.max(0, (bg.tickets || 0) + ticketsDelta),
    shards: Math.max(0, (bg.shards || 0) + shardsDelta),
    totalPulls: (bg.totalPulls || 0) + pullsDelta,
    pityUr: pullsDelta > 0 ? lg.pityUr : bg.pityUr,
    pitySsr: pullsDelta > 0 ? lg.pitySsr : bg.pitySsr,
    equipped: {
      assist: lg.equipped?.assist || bg.equipped?.assist || null,
      chips: (lg.equipped?.chips && lg.equipped.chips.length) ? lg.equipped.chips : (bg.equipped?.chips || [])
    }
  });

  const starterChanged = JSON.stringify(live.customStarter) !== JSON.stringify(def.customStarter);
  return {
    ...unioned,
    skin: live.skin !== def.skin ? live.skin : base.skin,
    difficulty: live.difficulty !== def.difficulty ? live.difficulty : base.difficulty,
    muted: live.muted !== def.muted ? live.muted : base.muted,
    starterId: live.starterId !== def.starterId ? live.starterId : base.starterId,
    customStarter: starterChanged ? live.customStarter : base.customStarter,
    playerName: (live.playerName && live.playerName !== def.playerName) ? live.playerName : base.playerName,
    gacha: mergedGacha
  };
}

class ToySDKAdapter {
  constructor() {
    this.host = detectHostSDK();
    this.isMock = !this.host || typeof this.host.getCloudStorage !== 'function';
    this.userProfile = {
      name: '',
      uid: '',
      avatar: '',
      isReal: false
    };
    this.saveData = createDefaultSaveData();
    this.dirty = false;
    this.hydrated = false;
    this.hadPersistedBase = false;
    this._initInFlight = false;
    this._cloudReadPromise = null;
    this._hydrateListeners = [];
    this.saveSeq = 0;
    this.saveInFlight = false;
    this.saveTimer = 0;
    this.autoRetryCount = 0;
    this.cloudReadOk = false;
    this.lastSaveAt = 0;
    this.lastSyncedAt = 0;
    this.lastSubmittedScore = 0;
    this.rankCache = null;
    this.rankCacheIsMock = this.isMock;
    this.rankCachedAt = 0;
    this.myRankCache = null;
    this.myRankCachedAt = 0;
    this.lastManualRefreshAt = 0;
    this.rateLimitBackoffMs = 0;
    this.rateLimitedUntil = 0;

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (document.hidden && this.dirty) {
          this.flushSave(true);
        } else if (!document.hidden && this.dirty && !this.isMock && !this.saveTimer && !this.saveInFlight) {
          this.autoRetryCount = 0;
          this._scheduleCloudSync(1500);
        }
      });
    }
    if (typeof window !== 'undefined') {
      window.addEventListener('pagehide', () => {
        if (this.dirty) this.flushSave(true);
      });
      window.addEventListener('online', () => {
        if (this.dirty && !this.isMock) {
          this.autoRetryCount = 0;
          this._scheduleCloudSync(500);
        }
      });
    }
  }

  onHydrated(fn) {
    if (typeof fn === 'function') this._hydrateListeners.push(fn);
  }

  _notifyHydrated() {
    for (const fn of this._hydrateListeners) {
      try { fn(this.saveData); } catch (_) {}
    }
  }

  _refreshHost() {
    const h = detectHostSDK();
    if (h) this.host = h;
    this.isMock = !this.host || typeof this.host.getCloudStorage !== 'function';
  }

  _getLocalStorageKey() {
    const uid = this.userProfile?.isReal && this.userProfile?.uid ? String(this.userProfile.uid).trim() : '';
    return uid ? `${STORAGE_KEY}_${uid}` : STORAGE_KEY;
  }

  _readLocalSnapshot() {
    const scopedKey = this._getLocalStorageKey();
    try {
      const scopedRaw = localStorage.getItem(scopedKey);
      if (scopedRaw) return JSON.parse(scopedRaw);
    } catch (_) {}
    // Safe migration from legacy unscoped key: NEVER mix another real Bilibili UID's cache!
    if (scopedKey !== STORAGE_KEY) {
      try {
        const legacyRaw = localStorage.getItem(STORAGE_KEY);
        if (legacyRaw) {
          const parsed = JSON.parse(legacyRaw);
          const legacyUid = String(parsed?.userId || '').trim();
          const curUid = String(this.userProfile?.uid || '').trim();
          if (!legacyUid || legacyUid === curUid || legacyUid.startsWith('DW-')) {
            return parsed;
          }
        }
      } catch (_) {}
    }
    return null;
  }

  _writeLocalSnapshot() {
    const key = this._getLocalStorageKey();
    const json = JSON.stringify(this.saveData);
    try { localStorage.setItem(key, json); } catch (_) {}
  }

  async _readCloudRaw() {
    if (this.isMock) return { ok: true, data: null };
    if (this._cloudReadPromise) return this._cloudReadPromise;
    this._cloudReadPromise = (async () => {
      try {
        const res = await this.host.getCloudStorage([STORAGE_KEY]);
        const raw = res?.data?.[STORAGE_KEY] ?? res?.[STORAGE_KEY];
        const parsed = typeof raw === 'string' ? JSON.parse(raw) : (raw && typeof raw === 'object' ? raw : null);
        this.cloudReadOk = true;
        this._clearRateLimit();
        return { ok: true, data: parsed };
      } catch (err) {
        if (isRateLimitError(err)) this._markRateLimited();
        return { ok: false, data: null, rateLimited: isRateLimitError(err) };
      } finally {
        this._cloudReadPromise = null;
      }
    })();
    return this._cloudReadPromise;
  }

  async init() {
    this._refreshHost();
    const seqAtInitStart = this.saveSeq;
    const wasHydrated = this.hydrated;
    this._initInFlight = true;
    try {
      // 1. Identify real Bilibili user FIRST so localStorage cache is strictly isolated per UID!
      await this.fetchUserProfile();

      const local = this._readLocalSnapshot();
      const cloudRes = await this._readCloudRaw();
      const cloud = cloudRes.data;
      const mutatedDuringInit = this.saveSeq > seqAtInitStart;
      const base = (cloud || local) ? mergeSaveData(cloud, local) : null;
      this.hadPersistedBase = Boolean(base);

      if (base || mutatedDuringInit) {
        if (base && mutatedDuringInit) {
          this.saveData = wasHydrated
            ? mergeSaveData(base, this.saveData)
            : mergeEarlyMutationsOntoBase(base, this.saveData);
        } else if (base) {
          this.saveData = base;
        } else {
          // Brand-new user already mutated state while slow init() was awaiting; keep live state!
          this.saveData = normalizeSaveObject(this.saveData);
        }

        // Migrate legacy standalone custom starter key if cloud didn't have one yet
        try {
          const legStarter = JSON.parse(localStorage.getItem(LEGACY_STARTER_KEY) || 'null');
          if (Array.isArray(legStarter) && legStarter.length === 3
            && JSON.stringify(this.saveData.customStarter) === JSON.stringify(DEFAULT_CUSTOM_STARTER)) {
            this.saveData.customStarter = normalizeCustomStarter(legStarter);
          }
        } catch (_) {}

        // Apply authoritative real profile info without overwriting custom nickname
        if (this.userProfile.isReal) {
          if (this.userProfile.uid) this.saveData.userId = this.userProfile.uid;
          if (this.userProfile.avatar) this.saveData.avatarUrl = this.userProfile.avatar;
          if (this.userProfile.name && (!this.saveData.playerName || this.saveData.playerName === '深海大肥鱼')) {
            this.saveData.playerName = this.userProfile.name.slice(0, 14);
          }
        } else if (!this.saveData.userId) {
          this.saveData.userId = generateLocalUid();
        }

        if (mutatedDuringInit) {
          this.saveData.rev = (this.saveData.rev || 0) + 1;
          this.saveData.updatedAt = Date.now();
          this.saveSeq += 1;
          this.dirty = true;
        }

        this.lastSubmittedScore = Math.max(this.lastSubmittedScore || 0, this.saveData.submittedBestScore || 0);
        this._writeLocalSnapshot();

        // If local/live state had progress not yet reflected in cloud, sync it up!
        if (!this.isMock && cloudRes.ok) {
          const cloudJson = cloud ? JSON.stringify(normalizeSaveObject(cloud)) : '';
          const mergedJson = JSON.stringify(this.saveData);
          if (mutatedDuringInit || cloudJson !== mergedJson) {
            this.dirty = true;
            this._scheduleCloudSync(SAVE_DEBOUNCE_MS);
          }
        }
      } else {
        // Fresh user: clean default save with real profile UID/name (never carry over another user's in-memory state!)
        this.saveData = createDefaultSaveData();
        this.dirty = false;
        this.lastSubmittedScore = 0;
        if (this.userProfile.isReal) {
          this.saveData.userId = this.userProfile.uid || '';
          this.saveData.avatarUrl = this.userProfile.avatar || '';
          if (this.userProfile.name) this.saveData.playerName = this.userProfile.name.slice(0, 14);
        } else {
          this.saveData.userId = generateLocalUid();
        }
      }
    } catch (_) {
    } finally {
      this._initInFlight = false;
    }

    this.hydrated = true;
    this._notifyHydrated();
    return this.saveData;
  }

  async fetchUserProfile() {
    let found = null;
    const hosts = [
      this.host,
      typeof window !== 'undefined' ? window.toy : null,
      typeof window !== 'undefined' ? window.biliToy : null,
      typeof window !== 'undefined' ? window.studio?.sdk?.toy : null,
      typeof window !== 'undefined' ? window.studio?.sdk : null
    ].filter(Boolean);

    // 1. Try async host SDK user-info methods
    const methodNames = ['getUserInfo', 'getCurrentUser', 'getUserProfile', 'getProfile', 'getLoginUser'];
    for (const h of hosts) {
      for (const fn of methodNames) {
        if (typeof h[fn] === 'function') {
          try {
            const res = await h[fn]();
            const parsed = extractProfileFields(res);
            if (parsed) { found = parsed; break; }
          } catch (_) {}
        }
      }
      if (found) break;
      if (h.user && typeof h.user.getInfo === 'function') {
        try {
          const res = await h.user.getInfo();
          const parsed = extractProfileFields(res);
          if (parsed) { found = parsed; break; }
        } catch (_) {}
      }
      for (const prop of ['userInfo', 'currentUser', 'user', 'profile']) {
        const parsed = extractProfileFields(h[prop]);
        if (parsed) { found = parsed; break; }
      }
      if (found) break;
    }

    // 2. Fallback: global injected user objects or WebView query params
    if (!found && typeof window !== 'undefined') {
      for (const gKey of ['__TOY_USER__', '__BILI_USER__', '__USER_INFO__']) {
        const parsed = extractProfileFields(window[gKey]);
        if (parsed) { found = parsed; break; }
      }
    }
    if (!found && typeof window !== 'undefined' && window.location?.search) {
      try {
        const qs = new URLSearchParams(window.location.search);
        const parsed = extractProfileFields({
          uname: qs.get('uname') || qs.get('nickname') || qs.get('name') || '',
          uid: qs.get('uid') || qs.get('mid') || qs.get('userId') || '',
          face: qs.get('avatar') || qs.get('face') || ''
        });
        if (parsed) found = parsed;
      } catch (_) {}
    }

    if (found) {
      this.userProfile = {
        name: found.name || this.saveData.playerName || '深海大肥鱼',
        uid: found.uid || this.saveData.userId || generateLocalUid(),
        avatar: found.avatar || this.saveData.avatarUrl || '',
        isReal: true
      };
      if (found.name && (!this.saveData.playerName || this.saveData.playerName === '深海大肥鱼')) {
        this.saveData.playerName = found.name.slice(0, 14);
      }
      if (found.uid) this.saveData.userId = found.uid;
      if (found.avatar) this.saveData.avatarUrl = found.avatar;
    } else {
      const uid = this.saveData.userId || generateLocalUid();
      this.saveData.userId = uid;
      this.userProfile = {
        name: this.saveData.playerName || '深海大肥鱼',
        uid,
        avatar: this.saveData.avatarUrl || '',
        isReal: false
      };
    }
    return this.getUserProfile();
  }

  getUserProfile() {
    return {
      name: this.saveData.playerName || this.userProfile.name || '深海大肥鱼',
      uid: this.userProfile.uid || this.saveData.userId || generateLocalUid(),
      avatar: this.userProfile.avatar || this.saveData.avatarUrl || '',
      isReal: Boolean(this.userProfile.isReal)
    };
  }

  getPlayerName() {
    return this.saveData.playerName || this.userProfile.name || '深海大肥鱼';
  }

  setPlayerName(name) {
    const clean = String(name || '').trim().slice(0, 14) || '深海大肥鱼';
    this.saveData.playerName = clean;
    this._persistLocal(false);
    if (this.isMock) {
      const list = this._loadMockRanks();
      list.forEach((x) => { if (x.isMe) x.name = clean; });
      this.rankCache = list;
      try { localStorage.setItem(LOCAL_RANK_KEY, JSON.stringify(list)); } catch (_) {}
    }
  }

  getCustomStarter() {
    return normalizeCustomStarter(this.saveData.customStarter);
  }

  setCustomStarter(runes) {
    this.saveData.customStarter = normalizeCustomStarter(runes);
    this.saveData.starterId = 'custom';
    try { localStorage.setItem(LEGACY_STARTER_KEY, JSON.stringify(this.saveData.customStarter)); } catch (_) {}
    this._persistLocal(false);
  }

  getStarterId(fallback = 'whale_stream') {
    return this.saveData.starterId || fallback;
  }

  setStarterId(id) {
    const clean = String(id || '').trim();
    if (!clean || clean === this.saveData.starterId) return;
    this.saveData.starterId = clean;
    this._persistLocal(false);
  }

  getDifficulty() {
    return VALID_DIFFS.has(this.saveData.difficulty) ? this.saveData.difficulty : 'normal';
  }

  setDifficulty(diff) {
    const clean = VALID_DIFFS.has(diff) ? diff : 'normal';
    if (clean === this.saveData.difficulty) return;
    this.saveData.difficulty = clean;
    this._persistLocal(false);
  }

  getMuted() {
    return Boolean(this.saveData.muted);
  }

  setMuted(flag) {
    const next = Boolean(flag);
    if (next === Boolean(this.saveData.muted)) return;
    this.saveData.muted = next;
    this._persistLocal(false);
  }

  getSyncStatus() {
    return {
      isMock: this.isMock,
      cloudReadOk: this.cloudReadOk,
      dirty: this.dirty,
      rev: this.saveData.rev || 0,
      lastSyncedAt: this.lastSyncedAt,
      rateLimitedUntil: this.rateLimitedUntil
    };
  }

  getGacha() {
    if (!this.saveData.gacha || typeof this.saveData.gacha !== 'object') {
      this.saveData.gacha = createDefaultGachaState();
    }
    return this.saveData.gacha;
  }

  _stampMutation() {
    this.saveData.rev = (this.saveData.rev || 0) + 1;
    this.saveData.updatedAt = Date.now();
    this.saveSeq += 1;
    this.dirty = true;
    this.autoRetryCount = 0;
    this._writeLocalSnapshot();
  }

  _scheduleCloudSync(minDelayMs = SAVE_DEBOUNCE_MS) {
    if (this.isMock || !this.dirty) return;
    const now = Date.now();
    const cooldownRemain = Math.max(0, SAVE_COOLDOWN_MS - (now - this.lastSaveAt));
    const backoffRemain = Math.max(0, this.rateLimitedUntil - now);
    const waitMs = Math.max(minDelayMs, cooldownRemain, backoffRemain);

    if (waitMs <= 0 && !this.saveInFlight) {
      if (this.saveTimer) {
        clearTimeout(this.saveTimer);
        this.saveTimer = 0;
      }
      this.flushSave(false);
      return;
    }

    if (this.saveTimer) clearTimeout(this.saveTimer);
    this.saveTimer = setTimeout(() => {
      this.saveTimer = 0;
      if (this.dirty) this.flushSave(false);
    }, Math.max(50, waitMs));
  }

  _persistLocal(immediate = false) {
    this._stampMutation();
    this._scheduleCloudSync(immediate ? 0 : SAVE_DEBOUNCE_MS);
  }

  isSkinUnlocked(skinId) {
    if (!MEME_SKINS.has(skinId)) return VALID_SKINS.has(skinId);
    const cardId = SKIN_TO_CARD_ID[skinId];
    return Boolean(cardId && this.getGacha().owned?.[cardId]);
  }

  getSkin() {
    const s = VALID_SKINS.has(this.saveData.skin) ? this.saveData.skin : 'academy';
    if (!this.isSkinUnlocked(s)) return 'academy';
    return s;
  }

  setSkin(skin) {
    if (!VALID_SKINS.has(skin) || !this.isSkinUnlocked(skin)) {
      this.saveData.skin = 'academy';
    } else {
      this.saveData.skin = skin;
    }
    this._persistLocal(false);
  }

  hasMemeSkinsUnlocked() {
    for (const s of MEME_SKINS) {
      if (!this.isSkinUnlocked(s)) return false;
    }
    return true;
  }

  getUnlockedMemeSkinCount() {
    let n = 0;
    for (const s of MEME_SKINS) {
      if (this.isSkinUnlocked(s)) n += 1;
    }
    return n;
  }

  claimFollowGift() {
    const g = this.getGacha();
    if (g.claimedGifts.follow) return { ok: false, already: true, tokens: 0 };
    g.claimedGifts.follow = true;
    g.tokens += FOLLOW_GIFT_TOKENS;
    this.saveData.followedUp = true;
    this._persistLocal(true);
    return { ok: true, tokens: FOLLOW_GIFT_TOKENS };
  }

  claimEggTapGift() {
    const g = this.getGacha();
    if (g.claimedGifts.eggTap) return { ok: false, already: true, tokens: 0 };
    g.claimedGifts.eggTap = true;
    g.tokens += EGG_TAP_GIFT_TOKENS;
    this._persistLocal(true);
    return { ok: true, tokens: EGG_TAP_GIFT_TOKENS };
  }

  redeemMemeCode(rawCode) {
    const code = String(rawCode || '').trim().toUpperCase().replace(/\s+/g, '');
    if (!code) return { ok: false };
    const g = this.getGacha();
    if (!Array.isArray(g.claimedCodes)) g.claimedCodes = [];

    const fullHash = sha256Hex(CODE_SALT + code);
    if (SPECIAL_DIGESTS.has(fullHash.slice(0, 20))) {
      g.tokens += 16000;
      g.tickets += 10;
      g.shards += 360;
      this._persistLocal(true);
      return { ok: true, isDemo: true, code, tokens: 16000, tickets: 10, shards: 360 };
    }

    const digest = fullHash.slice(0, 16);
    if (!CODE_DIGESTS.has(digest)) return { ok: false };
    const alreadyUsed = g.claimedCodes.some((c) => {
      const s = String(c || '').trim();
      return s.toLowerCase() === digest || s.toUpperCase() === code;
    });
    if (alreadyUsed) {
      return { ok: false, already: true, code };
    }

    const isFirstCode = !g.claimedGifts.code && g.claimedCodes.length === 0;
    const rewardTokens = isFirstCode ? CODE_GIFT_TOKENS : CODE_EXTRA_TOKENS;
    g.claimedCodes.push(digest);
    g.claimedGifts.code = true;
    g.tokens += rewardTokens;
    this.saveData.memeEggUnlocked = true;
    this._persistLocal(true);
    return {
      ok: true,
      code,
      tokens: rewardTokens,
      isFirst: isFirstCode,
      claimedCount: g.claimedCodes.length,
      totalCodes: CODE_DIGESTS.size
    };
  }

  pullGacha(bannerId, count = 1) {
    const g = this.getGacha();
    const res = executeGachaPull(g, bannerId, count);
    if (res.ok) this._persistLocal(true);
    return res;
  }

  exchangeGachaCard(cardId) {
    const g = this.getGacha();
    const res = exchangeCardWithShards(g, cardId);
    if (res.ok) this._persistLocal(true);
    return res;
  }

  equipAssist(cardId) {
    const g = this.getGacha();
    if (!cardId) {
      g.equipped.assist = null;
      this._persistLocal(false);
      return true;
    }
    const card = GACHA_CARDS[cardId];
    if (!card || card.kind === 'chip' || !g.owned[cardId]) return false;
    g.equipped.assist = g.equipped.assist === cardId ? null : cardId;
    this._persistLocal(false);
    return true;
  }

  toggleEquipChip(cardId) {
    const g = this.getGacha();
    const card = GACHA_CARDS[cardId];
    if (!card || card.kind !== 'chip' || !g.owned[cardId]) return { ok: false };
    const idx = g.equipped.chips.indexOf(cardId);
    if (idx !== -1) {
      g.equipped.chips.splice(idx, 1);
      this._persistLocal(false);
      return { ok: true, equipped: false };
    }
    if (g.equipped.chips.length >= 2) {
      g.equipped.chips.shift();
    }
    g.equipped.chips.push(cardId);
    this._persistLocal(false);
    return { ok: true, equipped: true };
  }

  grantRunGachaReward(runRes) {
    const g = this.getGacha();
    const reward = calculateRunGachaReward(runRes, g);
    g.tokens += reward.totalTokens;
    g.tickets += reward.ticketsFound;
    if (reward.newBossSprites.length) {
      const merged = new Set([...(g.firstClearBosses || []), ...reward.newBossSprites]);
      g.firstClearBosses = [...merged];
    }
    this._persistLocal(false);
    return reward;
  }

  hasUsedMemeTrial() {
    return Boolean(this.saveData.memeTrialUsed);
  }

  markMemeTrialUsed() {
    if (this.saveData.memeTrialUsed) return;
    this.saveData.memeTrialUsed = true;
    this._persistLocal(false);
  }

  isFollowedUp() {
    return Boolean(this.saveData.followedUp);
  }

  async checkFollowUp() {
    if (this.saveData.followedUp) return true;
    const h = this.host;
    if (h) {
      try {
        for (const fn of ['checkFollowAuthor', 'isFollowed', 'getFollowStatus', 'checkAttention']) {
          if (typeof h[fn] === 'function') {
            const res = await h[fn]();
            const ok = res === true || Boolean(res?.followed || res?.isFollowed || res?.isAttention);
            if (ok) {
              this.setFollowedUp(true);
              return true;
            }
          }
        }
      } catch (_) {}
    }
    return Boolean(this.saveData.followedUp);
  }

  async requestFollowUp() {
    const h = this.host;
    if (h) {
      try {
        for (const fn of ['followAuthor', 'requestFollow', 'followUp', 'openAuthorProfile']) {
          if (typeof h[fn] === 'function') {
            const res = await h[fn]();
            if (res === false || res?.canceled) return { ok: false, canceled: true };
            this.setFollowedUp(true);
            return { ok: true, hostUsed: true };
          }
        }
      } catch (_) {
        return { ok: false };
      }
    }
    this.setFollowedUp(true);
    return { ok: true, hostUsed: false };
  }

  setFollowedUp(flag = true) {
    this.saveData.followedUp = Boolean(flag);
    if (flag) {
      this.claimFollowGift();
      return;
    }
    this._persistLocal(true);
  }

  recordRun({ score, wave, build, defeatedBossSprites = [], nemesisBossSprite = null, synergyIds = [], incrementalOnly = false }) {
    if (!incrementalOnly) {
      this.saveData.runs = (this.saveData.runs || 0) + 1;
    }
    if (wave > (this.saveData.bestWave || 0)) this.saveData.bestWave = wave;
    const improved = score > (this.saveData.bestScore || 0);
    if (improved) this.saveData.bestScore = score;

    if (!this.saveData.codexBosses) this.saveData.codexBosses = {};
    for (const sp of defeatedBossSprites) {
      if (!this.saveData.codexBosses[sp]) this.saveData.codexBosses[sp] = { wins: 0, losses: 0 };
      this.saveData.codexBosses[sp].wins += 1;
    }
    if (nemesisBossSprite) {
      if (!this.saveData.codexBosses[nemesisBossSprite]) this.saveData.codexBosses[nemesisBossSprite] = { wins: 0, losses: 0 };
      this.saveData.codexBosses[nemesisBossSprite].losses += 1;
    }

    const synSet = new Set(this.saveData.codexSynergies || []);
    for (const sid of synergyIds) synSet.add(sid);
    this.saveData.codexSynergies = [...synSet];

    this._stampMutation();

    if (this.isMock) {
      this._upsertMockRank(this.getPlayerName(), score, wave, build);
    }

    const bestToSubmit = Math.max(score, this.saveData.bestScore || 0);
    const syncedHigh = Math.max(this.lastSubmittedScore || 0, this.saveData.submittedBestScore || 0);
    const needsSubmit = bestToSubmit > 0 && bestToSubmit > syncedHigh;
    const p1 = this.flushSave(true);
    const p2 = needsSubmit ? this.submitHighScore(bestToSubmit) : Promise.resolve({ ok: true, skipped: true });
    return Promise.all([p1, p2]);
  }

  _getRankApi() {
    if (!this.host) return null;
    if (this.host.rank && (typeof this.host.rank.getRankList === 'function' || typeof this.host.rank.submitScore === 'function')) {
      return this.host.rank;
    }
    return this.host;
  }

  _markRateLimited() {
    this.rateLimitBackoffMs = this.rateLimitBackoffMs ? Math.min(30000, this.rateLimitBackoffMs * 2) : 2500;
    this.rateLimitedUntil = Date.now() + this.rateLimitBackoffMs;
  }

  _clearRateLimit() {
    this.rateLimitBackoffMs = 0;
    this.rateLimitedUntil = 0;
  }

  async flushSave(force = false) {
    const now = Date.now();
    if (!this.dirty) return { ok: true, skipped: true };
    this._writeLocalSnapshot();
    if (this.isMock) {
      this.dirty = false;
      this.lastSaveAt = now;
      return { ok: true, mock: true };
    }
    if (this._initInFlight && !force) {
      // Wait for in-flight init() cloud hydration to finish merging before writing to cloud!
      return { ok: true, deferred: true };
    }
    if (this.saveInFlight) {
      // A cloud save is already running; once it finishes it will re-check dirty & saveSeq!
      return { ok: true, coalesced: true };
    }
    if (!force && now - this.lastSaveAt < SAVE_COOLDOWN_MS) {
      this._scheduleCloudSync(SAVE_COOLDOWN_MS - (now - this.lastSaveAt));
      return { ok: true, throttled: true };
    }
    if (!force && now < this.rateLimitedUntil) {
      this._scheduleCloudSync(this.rateLimitedUntil - now);
      return { ok: false, rateLimited: true, backoff: true };
    }

    if (this.saveTimer) {
      clearTimeout(this.saveTimer);
      this.saveTimer = 0;
    }

    this.saveInFlight = true;
    try {
      // Safety net: if initial boot cloud read failed (offline/timeout), read & losslessly merge first
      // so we NEVER overwrite an existing veteran player's Bilibili Cloud save!
      if (!this.cloudReadOk) {
        const catchup = await this._readCloudRaw();
        if (!catchup.ok) {
          this._scheduleRetryAfterFailure();
          return { ok: false, rateLimited: Boolean(catchup.rateLimited), deferred: true };
        }
        if (catchup.data) {
          this.saveData = this.hadPersistedBase
            ? mergeSaveData(catchup.data, this.saveData)
            : mergeEarlyMutationsOntoBase(catchup.data, this.saveData);
          this.hadPersistedBase = true;
          this.saveData.rev = (this.saveData.rev || 0) + 1;
          this.saveData.updatedAt = Date.now();
          this.saveSeq += 1;
          this._writeLocalSnapshot();
          this._notifyHydrated();
        }
      }

      const targetSeq = this.saveSeq;
      const payloadStr = JSON.stringify(this.saveData);
      this.lastSaveAt = Date.now();

      await this.host.setCloudStorage({ [STORAGE_KEY]: payloadStr });
      this._clearRateLimit();
      this.autoRetryCount = 0;
      this.lastSyncedAt = Date.now();

      // Only clear dirty if no newer user mutation arrived while setCloudStorage was in-flight!
      if (this.saveSeq === targetSeq) {
        this.dirty = false;
      } else {
        this.dirty = true;
      }
      return { ok: true };
    } catch (err) {
      this.dirty = true;
      const rl = isRateLimitError(err);
      this._markRateLimited();
      this._scheduleRetryAfterFailure();
      return { ok: false, rateLimited: rl };
    } finally {
      this.saveInFlight = false;
      // If a mutation arrived mid-flight while saving, schedule a guaranteed trailing flush!
      if (this.dirty && !this.saveTimer && this.autoRetryCount === 0) {
        this._scheduleCloudSync(SAVE_COOLDOWN_MS);
      }
    }
  }

  _scheduleRetryAfterFailure() {
    if (this.isMock || !this.dirty) return;
    if (this.autoRetryCount >= MAX_AUTO_RETRY) return;
    this.autoRetryCount += 1;
    const waitMs = Math.max(2500, this.rateLimitBackoffMs || 2500);
    if (this.saveTimer) clearTimeout(this.saveTimer);
    this.saveTimer = setTimeout(() => {
      this.saveTimer = 0;
      if (this.dirty) this.flushSave(false);
    }, waitMs);
  }

  async submitHighScore(score) {
    const val = Math.max(0, Math.round(score || 0));
    const alreadySubmitted = Math.max(this.lastSubmittedScore || 0, this.saveData.submittedBestScore || 0);
    if (val <= 0 || val <= alreadySubmitted) return { ok: true, skipped: true };
    if (this.isMock) {
      this.lastSubmittedScore = val;
      this.saveData.submittedBestScore = Math.max(this.saveData.submittedBestScore || 0, val);
      this._writeLocalSnapshot();
      return { ok: true, mock: true, score: val };
    }
    if (Date.now() < this.rateLimitedUntil) {
      return { ok: false, rateLimited: true, backoff: true };
    }
    const rankApi = this._getRankApi();
    if (!rankApi) return { ok: false };
    const prevSubmitted = this.lastSubmittedScore;
    this.lastSubmittedScore = val;
    try {
      if (typeof rankApi.submitScore === 'function') {
        await rankApi.submitScore({ score: val });
      } else if (typeof this.host.setScore === 'function') {
        await this.host.setScore({ score: val });
      }
      this._clearRateLimit();
      this.saveData.submittedBestScore = Math.max(this.saveData.submittedBestScore || 0, val);
      this._writeLocalSnapshot();
      this.myRankCachedAt = 0;
      return { ok: true, score: val };
    } catch (err) {
      this.lastSubmittedScore = prevSubmitted;
      if (isRateLimitError(err)) this._markRateLimited();
      return { ok: false, rateLimited: isRateLimitError(err) };
    }
  }

  async fetchMyRank({ force = false } = {}) {
    const now = Date.now();
    if (this.isMock) {
      return { isReal: false, isMock: true };
    }
    if (!force && this.myRankCache && now - this.myRankCachedAt < RANK_CACHE_MS) {
      return this.myRankCache;
    }
    if (now < this.rateLimitedUntil) {
      return this.myRankCache || { isReal: false, rateLimited: true };
    }
    const rankApi = this._getRankApi();
    if (!rankApi || typeof rankApi.getMyRank !== 'function') {
      return this.myRankCache || { isReal: false };
    }
    try {
      const res = await rankApi.getMyRank();
      const parsed = normalizeMyRankPayload(res);
      this._clearRateLimit();
      if (parsed) {
        this.myRankCache = parsed;
        this.myRankCachedAt = now;
        return parsed;
      }
      return { isReal: false };
    } catch (err) {
      if (isRateLimitError(err)) {
        this._markRateLimited();
        return this.myRankCache || { isReal: false, rateLimited: true };
      }
      // Silent graceful fallback for unauthenticated / guest viewers
      return this.myRankCache || { isReal: false };
    }
  }

  async fetchLeaderboard({ manual = false } = {}) {
    const now = Date.now();
    if (manual && now - this.lastManualRefreshAt < RANK_REFRESH_COOLDOWN_MS) {
      const waitSec = Math.ceil((RANK_REFRESH_COOLDOWN_MS - (now - this.lastManualRefreshAt)) / 1000);
      return { items: this.rankCache || this._loadMockRanks(), isMock: this.rankCache ? this.rankCacheIsMock : true, cooldownSec: waitSec };
    }
    if (!manual && this.rankCache && now - this.rankCachedAt < RANK_CACHE_MS) {
      return { items: this.rankCache, isMock: this.rankCacheIsMock, cached: true, myRank: this.myRankCache };
    }
    if (manual) this.lastManualRefreshAt = now;

    if (this.isMock) {
      const items = this._loadMockRanks();
      this.rankCache = items;
      this.rankCacheIsMock = true;
      this.rankCachedAt = now;
      return { items, isMock: true };
    }

    if (now < this.rateLimitedUntil) {
      return {
        items: this.rankCache || this._loadMockRanks(),
        isMock: this.rankCache ? this.rankCacheIsMock : true,
        rateLimited: true,
        message: '榜单访问高峰（307044），请稍后再试，当前展示缓存周榜。'
      };
    }

    try {
      const rankApi = this._getRankApi();
      let res = null;
      if (rankApi && typeof rankApi.getRankList === 'function') {
        res = await rankApi.getRankList({ limit: 20 });
      } else if (typeof this.host.getLeaderboard === 'function') {
        res = await this.host.getLeaderboard({ type: 'weekly', limit: 20 });
      }
      const box = res?.data && typeof res.data === 'object' ? res.data : res;
      const rawList = Array.isArray(box) ? box : (box?.list || box?.items || []);
      const totalFromList = Number(box?.total ?? box?.totalCount ?? box?.count ?? 0) || 0;
      const myUid = this.userProfile?.isReal ? String(this.userProfile.uid || '').trim() : '';
      const items = rawList.map((row, idx) => {
        const rowUid = String(row.uid ?? row.mid ?? row.userId ?? row.openId ?? '').trim();
        const isMe = Boolean(row.isMe || row.isSelf || row.self || (myUid && rowUid && rowUid === myUid));
        return {
          rank: Number(row.rank || idx + 1),
          name: row.nickname || row.name || row.uname || `模型构筑师#${idx + 1}`,
          score: Number(row.score || 0),
          wave: row.wave || '',
          build: row.build || '',
          isMe
        };
      });

      // Opportunistically cache self rank if getRankList returned it alongside list (0 extra quota!)
      const selfRow = box?.self || box?.myRank || items.find((it) => it.isMe);
      if (selfRow) {
        const parsedSelf = normalizeMyRankPayload(selfRow, totalFromList);
        if (parsedSelf && parsedSelf.ranked) {
          this.myRankCache = parsedSelf;
          this.myRankCachedAt = now;
        }
      }

      this._clearRateLimit();
      const emptyReal = items.length === 0;
      this.rankCache = emptyReal ? this._loadMockRanks() : items;
      this.rankCacheIsMock = emptyReal;
      this.rankCachedAt = now;
      return {
        items: this.rankCache,
        isMock: emptyReal,
        myRank: this.myRankCache,
        message: emptyReal ? '全服榜单虚位以待，完成一局即可抢占榜一（暂展示示范参考榜）' : ''
      };
    } catch (err) {
      if (isRateLimitError(err)) this._markRateLimited();
      return {
        items: this.rankCache || this._loadMockRanks(),
        isMock: this.rankCache ? this.rankCacheIsMock : true,
        rateLimited: isRateLimitError(err),
        message: isRateLimitError(err) ? '请求过于频繁（307044），已退避并展示本地缓存周榜。' : '榜单暂不可用，已展示本地模拟周榜。'
      };
    }
  }

  _loadMockRanks() {
    let stored = null;
    try { stored = JSON.parse(localStorage.getItem(LOCAL_RANK_KEY) || 'null'); } catch (_) {}
    const base = Array.isArray(stored) && stored.length ? stored : DEFAULT_MOCK_RANKS.map((x) => ({ ...x }));
    return base
      .sort((a, b) => b.score - a.score)
      .slice(0, 12)
      .map((item, idx) => ({ ...item, rank: idx + 1 }));
  }

  _upsertMockRank(name, score, wave, build) {
    const list = this._loadMockRanks().filter((x) => !x.isMe);
    const best = Math.max(score, this.saveData.bestScore || 0);
    const bestWave = Math.max(wave, this.saveData.bestWave || 1);
    list.push({ name, score: best, wave: bestWave, build, isMe: true });
    list.sort((a, b) => b.score - a.score);
    const trimmed = list.slice(0, 12).map((x, i) => ({ ...x, rank: i + 1 }));
    this.rankCache = trimmed;
    this.rankCachedAt = Date.now();
    try { localStorage.setItem(LOCAL_RANK_KEY, JSON.stringify(trimmed)); } catch (_) {}
  }
}

export const toySDK = new ToySDKAdapter();
