/**
 * Bilibili Toy SDK Adapter for 《深度拼装：大肥鱼单挑大模型》
 * Strictly enforces 307044 rate-limit guard:
 * - Single merged storage key (includes skin preference & 15-Boss Codex unlocks!), 10s save cooldown
 * - 60s local leaderboard cache, 10s manual refresh cooldown, zero polling
 * - Idempotent submitScore only when personal high score improves
 */

const STORAGE_KEY = 'llm_spell_craft_v1';
const MEME_SKINS = new Set(['ascend', 'rheostat', 'fortune', 'ptx', 'quant', 'busy']);
const VALID_SKINS = new Set(['academy', 'pajama', 'liangsheng', 'cyber', 'spring', ...MEME_SKINS]);
const LOCAL_RANK_KEY = 'llm_spell_craft_ranks_v1';
const SAVE_COOLDOWN_MS = 10000;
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
  return Number(code) === 307044 || String(err.message || err).includes('307044');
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
    this.saveData = {
      v: 1,
      playerName: '深海大肥鱼',
      userId: '',
      avatarUrl: '',
      skin: 'academy', // 'academy' | 'pajama'
      bestScore: 0,
      bestWave: 0,
      runs: 0,
      followedUp: false,
      memeEggUnlocked: false,
      memeTrialUsed: false,
      codexBosses: {}, // { [spriteKey]: { wins: number, losses: number } }
      codexSynergies: [] // string[]
    };
    this.dirty = false;
    this.lastSaveAt = 0;
    this.lastSubmittedScore = 0;
    this.rankCache = null;
    this.rankCachedAt = 0;
    this.lastManualRefreshAt = 0;

    document.addEventListener('visibilitychange', () => {
      if (document.hidden && this.dirty) this.flushSave(false);
    });
  }

  async init() {
    try {
      const raw = await this._readStorage();
      if (raw && typeof raw === 'object') {
        this.saveData = {
          ...this.saveData,
          ...raw,
          codexBosses: raw.codexBosses && typeof raw.codexBosses === 'object' ? raw.codexBosses : {},
          codexSynergies: Array.isArray(raw.codexSynergies) ? raw.codexSynergies : []
        };
        this.lastSubmittedScore = this.saveData.bestScore || 0;
      }
    } catch (_) {}
    await this.fetchUserProfile();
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
    this.dirty = true;
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(this.saveData)); } catch (_) {}
    if (this.isMock) {
      const list = this._loadMockRanks();
      list.forEach((x) => { if (x.isMe) x.name = clean; });
      this.rankCache = list;
      try { localStorage.setItem(LOCAL_RANK_KEY, JSON.stringify(list)); } catch (_) {}
    }
  }

  getSkin() {
    const s = VALID_SKINS.has(this.saveData.skin) ? this.saveData.skin : 'academy';
    if (MEME_SKINS.has(s) && !this.hasMemeSkinsUnlocked()) return 'academy';
    return s;
  }

  setSkin(skin) {
    this.saveData.skin = VALID_SKINS.has(skin) ? skin : 'academy';
    this.dirty = true;
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(this.saveData)); } catch (_) {}
  }

  hasMemeSkinsUnlocked() {
    return Boolean(
      this.saveData.followedUp ||
      this.saveData.memeEggUnlocked ||
      (this.saveData.bestWave || 0) >= 11 ||
      (this.saveData.codexBosses?.['boss-gpt']?.wins || 0) > 0
    );
  }

  unlockMemeSkinsByEgg() {
    this.saveData.memeEggUnlocked = true;
    this.dirty = true;
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(this.saveData)); } catch (_) {}
  }

  redeemMemeCode(rawCode) {
    const code = String(rawCode || '').trim().toUpperCase().replace(/\s+/g, '');
    const valid = new Set([
      '950', '昇腾950', 'ASCEND', 'ASCEND950',
      '变阻器', '滑动变阻器', 'RHEOSTAT',
      '梁圣', 'LIANGSHENG', 'DEEPSEEK', 'DEEPWHALE', '671B',
      '557', '557万', 'PTX', '服务器繁忙', 'CLOSEAI',
      '9.11', '9.9', '幻方', '核桃', 'D老师', '赛博算命'
    ]);
    if (!valid.has(code)) return { ok: false };
    this.unlockMemeSkinsByEgg();
    return { ok: true, code };
  }

  hasUsedMemeTrial() {
    return Boolean(this.saveData.memeTrialUsed);
  }

  markMemeTrialUsed() {
    if (this.saveData.memeTrialUsed) return;
    this.saveData.memeTrialUsed = true;
    this.dirty = true;
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(this.saveData)); } catch (_) {}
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
    this.dirty = true;
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(this.saveData)); } catch (_) {}
    this.flushSave(false);
  }

  recordRun({ score, wave, build, defeatedBossSprites = [], nemesisBossSprite = null, synergyIds = [] }) {
    this.saveData.runs = (this.saveData.runs || 0) + 1;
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

    this.dirty = true;

    if (this.isMock) {
      this._upsertMockRank(this.getPlayerName(), score, wave, build);
    }

    const p1 = this.flushSave(true);
    const p2 = improved ? this.submitHighScore(score) : Promise.resolve({ ok: true, skipped: true });
    return Promise.all([p1, p2]);
  }

  async flushSave(force = false) {
    const now = Date.now();
    if (!this.dirty) return { ok: true, skipped: true };
    if (!force && now - this.lastSaveAt < SAVE_COOLDOWN_MS) return { ok: true, throttled: true };
    this.lastSaveAt = now;
    this.dirty = false;
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(this.saveData)); } catch (_) {}
    if (this.isMock) return { ok: true, mock: true };
    try {
      await this.host.setCloudStorage({ [STORAGE_KEY]: JSON.stringify(this.saveData) });
      return { ok: true };
    } catch (err) {
      if (isRateLimitError(err)) this.dirty = true;
      return { ok: false, rateLimited: isRateLimitError(err) };
    }
  }

  async submitHighScore(score) {
    const val = Math.max(0, Math.round(score || 0));
    if (val <= 0 || val <= this.lastSubmittedScore) return { ok: true, skipped: true };
    this.lastSubmittedScore = val;
    if (this.isMock) return { ok: true, mock: true };
    try {
      if (typeof this.host.submitScore === 'function') {
        await this.host.submitScore(val);
      } else if (typeof this.host.setScore === 'function') {
        await this.host.setScore({ score: val });
      }
      return { ok: true };
    } catch (err) {
      return { ok: false, rateLimited: isRateLimitError(err) };
    }
  }

  async fetchLeaderboard({ manual = false } = {}) {
    const now = Date.now();
    if (manual && now - this.lastManualRefreshAt < RANK_REFRESH_COOLDOWN_MS) {
      const waitSec = Math.ceil((RANK_REFRESH_COOLDOWN_MS - (now - this.lastManualRefreshAt)) / 1000);
      return { items: this.rankCache || this._loadMockRanks(), isMock: this.isMock, cooldownSec: waitSec };
    }
    if (!manual && this.rankCache && now - this.rankCachedAt < RANK_CACHE_MS) {
      return { items: this.rankCache, isMock: this.isMock, cached: true };
    }
    if (manual) this.lastManualRefreshAt = now;

    if (this.isMock) {
      const items = this._loadMockRanks();
      this.rankCache = items;
      this.rankCachedAt = now;
      return { items, isMock: true };
    }

    try {
      let rawList = [];
      if (typeof this.host.getLeaderboard === 'function') {
        const res = await this.host.getLeaderboard({ type: 'weekly', limit: 20 });
        rawList = Array.isArray(res) ? res : (res?.list || res?.items || []);
      }
      const items = rawList.map((row, idx) => ({
        rank: row.rank || idx + 1,
        name: row.name || row.nickname || `模型构筑师#${idx + 1}`,
        score: Number(row.score || 0),
        wave: Number(row.wave || 15),
        build: row.build || '开源推理链',
        isMe: Boolean(row.isMe || row.isSelf)
      }));
      this.rankCache = items.length ? items : this._loadMockRanks();
      this.rankCachedAt = now;
      return { items: this.rankCache, isMock: false };
    } catch (err) {
      return {
        items: this.rankCache || this._loadMockRanks(),
        isMock: true,
        message: isRateLimitError(err) ? '请求过于频繁（307044），已展示本地缓存周榜。' : '榜单暂不可用，已展示本地模拟周榜。'
      };
    }
  }

  async _readStorage() {
    let local = null;
    try { local = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null'); } catch (_) {}
    if (this.isMock) return local;
    try {
      const res = await this.host.getCloudStorage([STORAGE_KEY]);
      const raw = res?.[STORAGE_KEY];
      const cloud = typeof raw === 'string' ? JSON.parse(raw) : raw;
      if (cloud && (!local || (cloud.bestScore || 0) >= (local.bestScore || 0))) return cloud;
      return local || cloud;
    } catch (_) {
      return local;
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
