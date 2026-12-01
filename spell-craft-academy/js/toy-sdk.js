/**
 * Bilibili Toy SDK Adapter for 《魔导拼装：放学后的弹幕无双》
 * Strictly enforces 307044 rate-limit guard:
 * - Single merged storage key, 10s save cooldown
 * - 60s local leaderboard cache, 10s manual refresh cooldown, zero polling
 * - Idempotent submitScore only when personal high score improves
 */

const STORAGE_KEY = 'spell_craft_academy_v1';
const LOCAL_RANK_KEY = 'spell_craft_academy_ranks_v1';
const SAVE_COOLDOWN_MS = 10000;
const RANK_CACHE_MS = 60000;
const RANK_REFRESH_COOLDOWN_MS = 10000;

const DEFAULT_MOCK_RANKS = [
  { name: '千本樱无限核爆流', score: 98420, wave: 14, build: '✖️多重➔🎯追踪➔🌸樱花➔🔗触发➔🔥火球' },
  { name: '白银凛首席构筑师', score: 76510, wave: 12, build: '⏩极速➔🏀弹射➔⚡雷矛➔🔗触发➔⛓️感电' },
  { name: '法杖加特林仙人', score: 58900, wave: 10, build: '✖️多重➔💎巨暴➔🌈虹光炮➔🔗触发➔🌀星刃' },
  { name: '零伤单通诺克斯', score: 44320, wave: 10, build: '🎯追踪➔💥分裂➔❄️冰棱镜➔🔗触发➔🔥火球' },
  { name: '放学后弹幕厨神', score: 31800, wave: 8,  build: '✖️多重➔🎯追踪➔🌸樱花➔💥分裂' },
  { name: '魔导工坊见习生', score: 18450, wave: 6,  build: '🏀弹射➔⚡雷矛➔🔥火球' }
];

function detectHostSDK() {
  if (typeof window === 'undefined') return null;
  if (window.toy && typeof window.toy.getCloudStorage === 'function') return window.toy;
  if (window.biliToy && typeof window.biliToy.getCloudStorage === 'function') return window.biliToy;
  if (window.studio && window.studio.sdk && window.studio.sdk.toy) return window.studio.sdk.toy;
  return null;
}

function isRateLimitError(err) {
  if (!err) return false;
  const code = err.code ?? err.status ?? err.errno;
  return Number(code) === 307044 || String(err.message || err).includes('307044');
}

class ToySDKAdapter {
  constructor() {
    this.host = detectHostSDK();
    this.isMock = !this.host;
    this.saveData = {
      v: 1,
      playerName: '星辉魔导师',
      bestScore: 0,
      bestWave: 0,
      runs: 0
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
        this.saveData = { ...this.saveData, ...raw };
        this.lastSubmittedScore = this.saveData.bestScore || 0;
      }
    } catch (_) {}
    return this.saveData;
  }

  getPlayerName() {
    return this.saveData.playerName || '星辉魔导师';
  }

  setPlayerName(name) {
    const clean = String(name || '').trim().slice(0, 14) || '星辉魔导师';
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

  recordRun({ score, wave, build }) {
    this.saveData.runs = (this.saveData.runs || 0) + 1;
    if (wave > (this.saveData.bestWave || 0)) this.saveData.bestWave = wave;
    const improved = score > (this.saveData.bestScore || 0);
    if (improved) this.saveData.bestScore = score;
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
    const clean = Math.max(1, Math.round(score || 0));
    if (clean <= this.lastSubmittedScore) return { ok: true, skipped: true };
    this.lastSubmittedScore = clean;
    if (this.isMock) return { ok: true, mock: true, score: clean };
    try {
      if (typeof this.host.submitScore === 'function') await this.host.submitScore({ score: clean });
      return { ok: true, score: clean };
    } catch (err) {
      return { ok: false, rateLimited: isRateLimitError(err) };
    }
  }

  async fetchLeaderboard({ manual = false } = {}) {
    const now = Date.now();
    if (manual) {
      const wait = RANK_REFRESH_COOLDOWN_MS - (now - this.lastManualRefreshAt);
      if (wait > 0 && this.rankCache) {
        return { ok: true, cooldownSec: Math.ceil(wait / 1000), items: this.rankCache, isMock: this.isMock };
      }
      this.lastManualRefreshAt = now;
    } else if (this.rankCache && now - this.rankCachedAt < RANK_CACHE_MS) {
      return { ok: true, cached: true, items: this.rankCache, isMock: this.isMock };
    }

    if (this.isMock) {
      const items = this._loadMockRanks();
      this.rankCache = items;
      this.rankCachedAt = now;
      return { ok: true, items, isMock: true };
    }

    try {
      const res = await this.host.getRankList({ limit: 20 });
      const raw = Array.isArray(res) ? res : (res && (res.list || res.items || [])) || [];
      const items = raw.map((r, i) => ({
        rank: r.rank || i + 1,
        name: r.nickname || r.name || r.uname || `魔导师#${i + 1}`,
        score: Number(r.score || 0),
        wave: r.wave || '-',
        build: r.build || '魔导法杖拼装流',
        isMe: Boolean(r.isMe || r.self)
      }));
      this.rankCache = items;
      this.rankCachedAt = now;
      return { ok: true, items, isMock: false };
    } catch (err) {
      return {
        ok: false,
        rateLimited: isRateLimitError(err),
        message: isRateLimitError(err) ? '榜单太火爆了，请 10 秒后再刷新 (307044)' : '暂无法连接周榜，显示本地记录',
        items: this.rankCache || this._loadMockRanks(),
        isMock: true
      };
    }
  }

  async _readStorage() {
    if (!this.isMock && typeof this.host.getCloudStorage === 'function') {
      const data = await this.host.getCloudStorage([STORAGE_KEY]);
      const val = data && data[STORAGE_KEY];
      if (val) return typeof val === 'string' ? JSON.parse(val) : val;
    }
    const local = localStorage.getItem(STORAGE_KEY);
    return local ? JSON.parse(local) : null;
  }

  _loadMockRanks() {
    let list = DEFAULT_MOCK_RANKS.map((x) => ({ ...x, isMe: false }));
    try {
      const saved = localStorage.getItem(LOCAL_RANK_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length) list = parsed;
      }
    } catch (_) {}
    list.sort((a, b) => b.score - a.score);
    return list.map((it, idx) => ({ ...it, rank: idx + 1 }));
  }

  _upsertMockRank(name, score, wave, build) {
    const list = this._loadMockRanks().filter((x) => !x.isMe);
    list.push({ name, score: Math.round(score), wave, build, isMe: true });
    list.sort((a, b) => b.score - a.score);
    const trimmed = list.slice(0, 15).map((it, idx) => ({ ...it, rank: idx + 1 }));
    this.rankCache = trimmed;
    this.rankCachedAt = Date.now();
    try { localStorage.setItem(LOCAL_RANK_KEY, JSON.stringify(trimmed)); } catch (_) {}
  }
}

export const toySDK = new ToySDKAdapter();
