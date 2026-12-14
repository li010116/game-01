/**
 * Bilibili Toy SDK Adapter for 《梁圣驭鲸：大肥鱼狂轰大模型》
 * Strictly enforces 307044 rate-limit guard:
 * - Single merged storage key (includes skin preference, 16-Boss Codex & Gacha inventory!), 10s save cooldown
 * - 60s local leaderboard cache, 10s manual refresh cooldown, zero polling
 * - Idempotent submitScore only when personal high score improves
 */

import {
  CODE_EXTRA_TOKENS,
  CODE_GIFT_TOKENS,
  EGG_TAP_GIFT_TOKENS,
  FOLLOW_GIFT_TOKENS,
  GACHA_CARDS,
  SKIN_TO_CARD_ID,
  TRIPLE_GIFT_TOKENS,
} from '@/data/gacha';
import {
  CODE_DIGESTS,
  CODE_SALT,
  CREATOR_PROMO_CONFIG,
  DEFAULT_CUSTOM_STARTER,
  DEFAULT_MOCK_RANKS,
  LEGACY_STARTER_KEY,
  LOCAL_RANK_KEY,
  SPECIAL_DIGESTS,
  STORAGE_KEY,
} from '@/data/promo';
import {
  calculateRunGachaReward,
  createDefaultGachaState,
  exchangeCardWithShards,
  executeGachaPull,
} from '@/domain/gacha/engine';
import {
  createDefaultSaveData,
  mergeEarlyMutationsOntoBase,
  mergeSaveData,
  normalizeCustomStarter,
  normalizeSaveObject,
  sha256Hex,
} from '@/domain/save/merge';
import type {
  BattleRunResult,
  DifficultyId,
  GachaPullOutcome,
  GachaState,
  MyRankInfo,
  RankEntry,
  RunGachaReward,
  SaveData,
  ShardExchangeOutcome,
  SkinId,
  UserProfile,
} from '@/types';

export { CREATOR_PROMO_CONFIG } from '@/data/promo';

// ============================================================
// Platform Host SDK Type Definitions
// ============================================================

export interface ToyNavigateParams {
  type: 'space' | 'video' | string;
  id: string;
}

export interface ToyCloudStorageResponse {
  data?: Record<string, unknown>;
  [key: string]: unknown;
}

export interface ToyAuthorVideoItem {
  bvid?: string;
  title?: string;
  [key: string]: unknown;
}

export interface ToyAuthorVideoRangeResponse {
  status?: string;
  items?: ToyAuthorVideoItem[];
  [key: string]: unknown;
}

export interface ToyAuthorRelationResponse {
  status?: string;
  data?: {
    isFollowing?: boolean;
    isAuthor?: boolean;
    [key: string]: unknown;
  };
  [key: string]: unknown;
}

export interface ToyVideoUserActionsParams {
  videos: Array<{ bvid: string }>;
}

export interface ToyVideoUserActionItem {
  bvid?: string;
  status?: string;
  liked?: boolean;
  coinCount?: number;
  favorited?: boolean;
  [key: string]: unknown;
}

export interface ToyVideoUserActionsResponse {
  status?: string;
  items?: ToyVideoUserActionItem[];
  [key: string]: unknown;
}

export interface ToyRankAPI {
  submitScore?: (params: { score: number }) => Promise<unknown>;
  getMyRank?: () => Promise<unknown>;
  getRankList?: (params: { limit: number }) => Promise<unknown>;
}

export interface ToyHostSDK extends ToyRankAPI {
  getCloudStorage?: (keys: string[]) => Promise<ToyCloudStorageResponse | Record<string, unknown>>;
  setCloudStorage?: (data: Record<string, string>) => Promise<unknown>;
  getUserInfo?: () => Promise<unknown>;
  getCurrentUser?: () => Promise<unknown>;
  getUserProfile?: () => Promise<unknown>;
  getProfile?: () => Promise<unknown>;
  getLoginUser?: () => Promise<unknown>;
  user?: {
    getInfo?: () => Promise<unknown>;
    [key: string]: unknown;
  };
  userInfo?: unknown;
  currentUser?: unknown;
  profile?: unknown;
  getAuthorVideoRange?: () => Promise<ToyAuthorVideoRangeResponse | null | undefined>;
  navigate?: (params: ToyNavigateParams) => Promise<unknown> | void;
  getAuthorRelation?: () => Promise<ToyAuthorRelationResponse | null | undefined>;
  getVideoUserActions?: (
    params: ToyVideoUserActionsParams
  ) => Promise<ToyVideoUserActionsResponse | null | undefined>;
  rank?: ToyRankAPI;
  setScore?: (params: { score: number }) => Promise<unknown>;
  getLeaderboard?: (params: { type: string; limit: number }) => Promise<unknown>;
}

export interface StudioSdk {
  toy?: ToyHostSDK;
  getUserInfo?: () => Promise<unknown>;
  getCurrentUser?: () => Promise<unknown>;
  getUserProfile?: () => Promise<unknown>;
  getProfile?: () => Promise<unknown>;
  getLoginUser?: () => Promise<unknown>;
  user?: {
    getInfo?: () => Promise<unknown>;
    [key: string]: unknown;
  };
  userInfo?: unknown;
  currentUser?: unknown;
  profile?: unknown;
}

export interface StudioHostGlobal {
  sdk?: StudioSdk;
}

declare global {
  interface Window {
    toy?: ToyHostSDK;
    biliToy?: ToyHostSDK;
    studio?: StudioHostGlobal;
    biliBridge?: unknown;
    BiliJsBridge?: unknown;
    biliApp?: unknown;
    __TOY_USER__?: unknown;
    __BILI_USER__?: unknown;
    __USER_INFO__?: unknown;
  }
}

// ============================================================
// Adapter Public Result & State Interfaces
// ============================================================

export interface SyncStatus {
  isMock: boolean;
  cloudReadOk: boolean;
  dirty: boolean;
  rev: number;
  lastSyncedAt: number;
  rateLimitedUntil: number;
}

export interface GiftClaimResult {
  ok: boolean;
  already?: boolean;
  tokens: number;
}

export type RedeemMemeCodeResult =
  | { ok: false; already?: boolean; code?: string }
  | {
      ok: true;
      isDemo: true;
      code: string;
      tokens: number;
      tickets: number;
      shards: number;
    }
  | {
      ok: true;
      code: string;
      tokens: number;
      isFirst: boolean;
      claimedCount: number;
      totalCodes: number;
    };

export type ToggleEquipChipResult =
  | { ok: false }
  | { ok: true; equipped: boolean };

export interface CreatorPromoConfigView {
  authorMid: string;
  targetVideoBvid: string;
  targetVideoTitle: string;
  targetVideoLabel: string;
}

export interface CreatorPromoState {
  checked: boolean;
  isAuthor: boolean;
  followStatus: string;
  isFollowing: boolean;
  tripleStatus: string;
  targetBvid: string;
  targetTitle: string;
  liked: boolean;
  coined: boolean;
  coinCount: number;
  favorited: boolean;
  isTriple: boolean;
}

export interface NavigateActionResult {
  ok: boolean;
  mode?: 'toy_navigate' | 'mock_open' | 'unsupported';
  reason?: string;
  mid?: string;
  bvid?: string;
}

export interface AuthorRelationCheckResult {
  ok: boolean;
  status: string;
  isFollowing: boolean;
  isAuthor: boolean;
  claimed: boolean;
  newlyClaimed: boolean;
  tokens: number;
}

export interface VideoTripleActionCheckResult {
  ok: boolean;
  status: string;
  bvid: string;
  liked: boolean;
  coined: boolean;
  coinCount: number;
  favorited: boolean;
  isTriple: boolean;
  authorSelfPass?: boolean;
  claimed: boolean;
  newlyClaimed: boolean;
  tokens: number;
}

export interface VerifyCreatorTasksResult {
  follow: AuthorRelationCheckResult;
  triple: VideoTripleActionCheckResult;
  totalNewTokens: number;
}

export interface RecordRunParams {
  score: number;
  wave: number;
  build: string;
  defeatedBossSprites?: string[];
  nemesisBossSprite?: string | null;
  synergyIds?: string[];
  incrementalOnly?: boolean;
}

export interface FlushSaveResult {
  ok: boolean;
  skipped?: boolean;
  mock?: boolean;
  deferred?: boolean;
  coalesced?: boolean;
  throttled?: boolean;
  rateLimited?: boolean;
  backoff?: boolean;
  unsupported?: boolean;
}

export interface SubmitScoreResult {
  ok: boolean;
  skipped?: boolean;
  mock?: boolean;
  score?: number;
  rateLimited?: boolean;
  backoff?: boolean;
}

export type FetchMyRankResult =
  | MyRankInfo
  | {
      isReal: false;
      isMock?: boolean;
      rateLimited?: boolean;
    };

export interface LeaderboardRankEntry extends Omit<RankEntry, 'wave'> {
  rank: number;
  wave: number | string;
}

export interface LeaderboardFetchResult {
  items: LeaderboardRankEntry[];
  isMock: boolean;
  cached?: boolean;
  cooldownSec?: number;
  rateLimited?: boolean;
  myRank?: MyRankInfo | null;
  message?: string;
}

interface CloudReadResult {
  ok: boolean;
  data: unknown;
  rateLimited?: boolean;
}

interface ExtractedProfileFields {
  name: string;
  uid: string;
  avatar: string;
}

// ============================================================
// Constants & Internal Helpers
// ============================================================

const MEME_SKINS = new Set<string>(['ascend', 'rheostat', 'fortune', 'ptx', 'quant', 'busy']);
const VALID_SKINS = new Set<string>(['academy', 'pajama', 'liangsheng', 'cyber', 'spring', ...MEME_SKINS]);
const VALID_DIFFS = new Set<string>(['easy', 'normal', 'nightmare']);
const SAVE_COOLDOWN_MS = 10000;
const SAVE_DEBOUNCE_MS = 2500;
const MAX_AUTO_RETRY = 4;
const RANK_CACHE_MS = 60000;
const RANK_REFRESH_COOLDOWN_MS = 10000;

function isBiliHostEnvironment(): boolean {
  if (typeof window === 'undefined') return false;
  const hn = String(window.location?.hostname || '').toLowerCase();
  if (hn === 'localhost' || hn === '127.0.0.1' || hn === '0.0.0.0' || hn === '[::1]' || hn.endsWith('.local')) {
    return false;
  }
  const hostStr = `${hn} ${typeof document !== 'undefined' ? document.referrer || '' : ''}`;
  if (/(?:bilibili\.com|hdslb\.com|biligame\.com)/i.test(hostStr)) return true;
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent || '' : '';
  if (/BiliApp|Bilibili|BiliComic|mobi_app\/|Buvid\//i.test(ua)) return true;
  if (window.biliBridge || window.BiliJsBridge || window.biliApp) return true;
  return false;
}

function detectHostSDK(): ToyHostSDK | null {
  if (typeof window === 'undefined') return null;
  if (!isBiliHostEnvironment()) return null;
  if (window.toy && typeof window.toy.getCloudStorage === 'function') return window.toy;
  if (window.biliToy && typeof window.biliToy.getCloudStorage === 'function') return window.biliToy;
  if (window.studio && window.studio.sdk && window.studio.sdk.toy) return window.studio.sdk.toy;
  return window.toy || window.biliToy || null;
}

function generateLocalUid(): string {
  try {
    const existing = localStorage.getItem('llm_spell_craft_local_uid');
    if (existing) return existing;
    const id = `DW-${Math.floor(100000 + Math.random() * 900000)}`;
    localStorage.setItem('llm_spell_craft_local_uid', id);
    return id;
  } catch {
    return 'DW-671000';
  }
}

function extractProfileFields(raw: unknown): ExtractedProfileFields | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const src =
    obj.data && typeof obj.data === 'object'
      ? (obj.data as Record<string, unknown>)
      : obj.user && typeof obj.user === 'object'
        ? (obj.user as Record<string, unknown>)
        : obj;
  const name = String(src.uname || src.nickname || src.nickName || src.name || src.userName || '').trim();
  const uidRaw = src.toyOpenId ?? src.uid ?? src.mid ?? src.userId ?? src.openId ?? src.openid ?? src.id ?? '';
  const uid = uidRaw !== '' && uidRaw != null ? String(uidRaw).trim() : '';
  const avatar = String(
    src.face || src.avatar || src.avatarUrl || src.headImg || src.headimgurl || src.photo || ''
  ).trim();
  if (!name && !uid && !avatar) return null;
  return { name, uid, avatar };
}

function isRateLimitError(err: unknown): boolean {
  if (!err) return false;
  const e = err as { code?: unknown; status?: unknown; errno?: unknown; type?: unknown; message?: unknown };
  const code = e.code ?? e.status ?? e.errno;
  return (
    (e.type === 'http_error' && Number(code) === 307044) ||
    Number(code) === 307044 ||
    String(e.message || err).includes('307044')
  );
}

function isPermanentWriteUnsupported(err: unknown): boolean {
  if (!err) return false;
  const e = err as { type?: unknown; message?: unknown };
  const t = String(e.type || '');
  const m = String(e.message || err);
  return t === 'unsupported' || t === 'not_logged_in' || /previews must not write|preview page/i.test(m);
}

function normalizeMyRankPayload(raw: unknown, fallbackTotal = 0): MyRankInfo | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const src = obj.data && typeof obj.data === 'object' ? (obj.data as Record<string, unknown>) : obj;
  const rank = Math.max(0, Math.round(Number(src.rank ?? src.myRank ?? src.position ?? 0) || 0));
  const ranked = src.ranked !== undefined ? Boolean(src.ranked) : rank > 0;
  const total = Math.max(
    0,
    Math.round(Number(src.total ?? src.totalCount ?? src.count ?? src.playerCount ?? fallbackTotal) || 0)
  );
  const score = Math.max(0, Math.round(Number(src.score ?? 0) || 0));
  let percent: number | null = null;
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

// ============================================================
// ToySDKAdapter Class
// ============================================================

export class ToySDKAdapter {
  host: ToyHostSDK | null;
  isMock: boolean;
  userProfile: UserProfile;
  saveData: SaveData;
  dirty: boolean;
  hydrated: boolean;
  hadPersistedBase: boolean;
  private _initInFlight: boolean;
  private _initPromise: Promise<SaveData> | null;
  private _cloudReadPromise: Promise<CloudReadResult> | null;
  private _hydrateListeners: Array<(saveData: SaveData) => void>;
  saveSeq: number;
  saveInFlight: boolean;
  saveTimer: ReturnType<typeof setTimeout> | 0;
  autoRetryCount: number;
  cloudReadOk: boolean;
  lastSaveAt: number;
  lastSyncedAt: number;
  lastSubmittedScore: number;
  rankCache: LeaderboardRankEntry[] | null;
  rankCacheIsMock: boolean;
  rankCachedAt: number;
  myRankCache: MyRankInfo | null;
  myRankCachedAt: number;
  lastManualRefreshAt: number;
  rateLimitBackoffMs: number;
  rateLimitedUntil: number;
  creatorPromoState: CreatorPromoState;
  private _mockSocialProgress: {
    followNavigated: boolean;
    tripleNavigated: boolean;
  };

  constructor() {
    this.host = detectHostSDK();
    this.isMock = !this.host || typeof this.host.getCloudStorage !== 'function';
    this.userProfile = {
      name: '',
      uid: '',
      avatar: '',
      isReal: false,
    };
    this.saveData = createDefaultSaveData();
    this.dirty = false;
    this.hydrated = false;
    this.hadPersistedBase = false;
    this._initInFlight = false;
    this._initPromise = null;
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
    this.creatorPromoState = {
      checked: false,
      isAuthor: false,
      followStatus: 'idle',
      isFollowing: false,
      tripleStatus: 'idle',
      targetBvid: String(CREATOR_PROMO_CONFIG.targetVideoBvid || '').trim(),
      targetTitle: '',
      liked: false,
      coined: false,
      coinCount: 0,
      favorited: false,
      isTriple: false,
    };
    this._mockSocialProgress = {
      followNavigated: false,
      tripleNavigated: false,
    };

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (document.hidden && this.dirty) {
          void this.flushSave(true);
        } else if (!document.hidden && this.dirty && !this.isMock && !this.saveTimer && !this.saveInFlight) {
          this.autoRetryCount = 0;
          this._scheduleCloudSync(1500);
        }
      });
    }
    if (typeof window !== 'undefined') {
      window.addEventListener('pagehide', () => {
        if (this.dirty) void this.flushSave(true);
      });
      window.addEventListener('online', () => {
        if (this.dirty && !this.isMock) {
          this.autoRetryCount = 0;
          this._scheduleCloudSync(500);
        }
      });
    }
  }

  onHydrated(fn: (saveData: SaveData) => void): () => void {
    if (typeof fn !== 'function') return () => {};
    this._hydrateListeners.push(fn);
    return () => {
      const idx = this._hydrateListeners.indexOf(fn);
      if (idx !== -1) this._hydrateListeners.splice(idx, 1);
    };
  }

  private _notifyHydrated(): void {
    for (const fn of this._hydrateListeners) {
      try {
        fn(this.saveData);
      } catch {
        // Ignore listener errors
      }
    }
  }

  private _refreshHost(): void {
    const h = detectHostSDK();
    if (h) this.host = h;
    this.isMock = !this.host || typeof this.host.getCloudStorage !== 'function';
  }

  private _getLocalStorageKey(): string {
    const uid = this.userProfile?.isReal && this.userProfile?.uid ? String(this.userProfile.uid).trim() : '';
    return uid ? `${STORAGE_KEY}_${uid}` : STORAGE_KEY;
  }

  private _readLocalSnapshot(): unknown {
    const scopedKey = this._getLocalStorageKey();
    try {
      const scopedRaw = localStorage.getItem(scopedKey);
      if (scopedRaw) return JSON.parse(scopedRaw);
    } catch {
      // Ignore storage errors
    }
    // Safe migration from legacy unscoped key: NEVER mix another real Bilibili UID's cache!
    if (scopedKey !== STORAGE_KEY) {
      try {
        const legacyRaw = localStorage.getItem(STORAGE_KEY);
        if (legacyRaw) {
          const parsed = JSON.parse(legacyRaw) as Record<string, unknown> | null;
          const legacyUid = String(parsed?.userId || '').trim();
          const curUid = String(this.userProfile?.uid || '').trim();
          if (!legacyUid || legacyUid === curUid || legacyUid.startsWith('DW-')) {
            return parsed;
          }
        }
      } catch {
        // Ignore storage errors
      }
    }
    return null;
  }

  private _writeLocalSnapshot(): void {
    const key = this._getLocalStorageKey();
    const json = JSON.stringify(this.saveData);
    try {
      localStorage.setItem(key, json);
    } catch {
      // Ignore quota / unavailable storage errors
    }
  }

  private async _readCloudRaw(): Promise<CloudReadResult> {
    if (this.isMock || !this.host || typeof this.host.getCloudStorage !== 'function') {
      return { ok: true, data: null };
    }
    if (this._cloudReadPromise) return this._cloudReadPromise;
    const host = this.host;
    this._cloudReadPromise = (async () => {
      try {
        const res = await host.getCloudStorage!([STORAGE_KEY]);
        const dataBox = res?.data && typeof res.data === 'object' ? (res.data as Record<string, unknown>) : null;
        const raw = dataBox?.[STORAGE_KEY] ?? (res as Record<string, unknown> | undefined)?.[STORAGE_KEY];
        const parsed =
          typeof raw === 'string' ? JSON.parse(raw) : raw && typeof raw === 'object' ? raw : null;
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

  async init(): Promise<SaveData> {
    if (this._initPromise) return this._initPromise;
    this._initPromise = (async () => {
      try {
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
          const base = cloud || local ? mergeSaveData(cloud, local) : null;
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
              if (
                Array.isArray(legStarter) &&
                legStarter.length === 3 &&
                JSON.stringify(this.saveData.customStarter) === JSON.stringify(DEFAULT_CUSTOM_STARTER)
              ) {
                this.saveData.customStarter = normalizeCustomStarter(legStarter);
              }
            } catch {
              // Ignore legacy starter migration errors
            }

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
        } catch {
          // Preserve best-effort state on boot failure
        } finally {
          this._initInFlight = false;
        }

        this.hydrated = true;
        this._notifyHydrated();
        return this.saveData;
      } finally {
        this._initPromise = null;
      }
    })();
    return this._initPromise;
  }

  async fetchUserProfile({ allowHostPrompt = false }: { allowHostPrompt?: boolean } = {}): Promise<UserProfile> {
    let found: ExtractedProfileFields | null = null;
    const hosts: Array<ToyHostSDK | StudioSdk> = [
      this.host,
      typeof window !== 'undefined' && isBiliHostEnvironment() ? window.toy : null,
      typeof window !== 'undefined' ? window.biliToy : null,
      typeof window !== 'undefined' ? window.studio?.sdk?.toy : null,
      typeof window !== 'undefined' ? window.studio?.sdk : null,
    ].filter((h): h is ToyHostSDK | StudioSdk => Boolean(h));

    // 1. Read passive host properties; only invoke interactive getUserProfile() when explicitly requested by user gesture
    //    (official Toy SDK pops a consent modal or external-browser takeover dialog on getUserProfile()).
    const methodNames = ['getUserInfo', 'getCurrentUser', 'getUserProfile', 'getProfile', 'getLoginUser'] as const;
    const propNames = ['userInfo', 'currentUser', 'user', 'profile'] as const;

    for (const h of hosts) {
      if (allowHostPrompt) {
        for (const fn of methodNames) {
          const method = h[fn];
          if (typeof method === 'function') {
            try {
              const res = await method.call(h);
              const parsed = extractProfileFields(res);
              if (parsed) {
                found = parsed;
                break;
              }
            } catch {
              // Try next method
            }
          }
        }
        if (found) break;
        if (h.user && typeof h.user.getInfo === 'function') {
          try {
            const res = await h.user.getInfo();
            const parsed = extractProfileFields(res);
            if (parsed) {
              found = parsed;
              break;
            }
          } catch {
            // Try passive props
          }
        }
      }
      for (const prop of propNames) {
        const parsed = extractProfileFields(h[prop]);
        if (parsed) {
          found = parsed;
          break;
        }
      }
      if (found) break;
    }

    // 2. Fallback: global injected user objects or WebView query params
    if (!found && typeof window !== 'undefined') {
      const globalKeys = ['__TOY_USER__', '__BILI_USER__', '__USER_INFO__'] as const;
      for (const gKey of globalKeys) {
        const parsed = extractProfileFields(window[gKey]);
        if (parsed) {
          found = parsed;
          break;
        }
      }
    }
    if (!found && typeof window !== 'undefined' && window.location?.search) {
      try {
        const qs = new URLSearchParams(window.location.search);
        const parsed = extractProfileFields({
          uname: qs.get('uname') || qs.get('nickname') || qs.get('name') || '',
          uid: qs.get('uid') || qs.get('mid') || qs.get('userId') || '',
          face: qs.get('avatar') || qs.get('face') || '',
        });
        if (parsed) found = parsed;
      } catch {
        // Ignore query parse errors
      }
    }

    if (found) {
      this.userProfile = {
        name: found.name || this.saveData.playerName || '深海大肥鱼',
        uid: found.uid || this.saveData.userId || generateLocalUid(),
        avatar: found.avatar || this.saveData.avatarUrl || '',
        isReal: true,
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
        isReal: false,
      };
    }
    return this.getUserProfile();
  }

  getUserProfile(): UserProfile {
    return {
      name: this.saveData.playerName || this.userProfile.name || '深海大肥鱼',
      uid: this.userProfile.uid || this.saveData.userId || generateLocalUid(),
      avatar: this.userProfile.avatar || this.saveData.avatarUrl || '',
      isReal: Boolean(this.userProfile.isReal),
    };
  }

  getPlayerName(): string {
    return this.saveData.playerName || this.userProfile.name || '深海大肥鱼';
  }

  setPlayerName(name: string): void {
    const clean = String(name || '').trim().slice(0, 14) || '深海大肥鱼';
    this.saveData.playerName = clean;
    this._persistLocal(false);
    if (this.isMock) {
      const list = this._loadMockRanks();
      list.forEach((x) => {
        if (x.isMe) x.name = clean;
      });
      this.rankCache = list;
      try {
        localStorage.setItem(LOCAL_RANK_KEY, JSON.stringify(list));
      } catch {
        // Ignore storage errors
      }
    }
  }

  getCustomStarter(): string[] {
    return normalizeCustomStarter(this.saveData.customStarter);
  }

  setCustomStarter(runes: string[]): void {
    this.saveData.customStarter = normalizeCustomStarter(runes);
    this.saveData.starterId = 'custom';
    try {
      localStorage.setItem(LEGACY_STARTER_KEY, JSON.stringify(this.saveData.customStarter));
    } catch {
      // Ignore storage errors
    }
    this._persistLocal(false);
  }

  getStarterId(fallback = 'whale_stream'): string {
    const id = this.saveData.starterId || fallback;
    return id === 'custom_diy' ? 'custom' : id;
  }

  setStarterId(id: string): void {
    const raw = String(id || '').trim();
    const clean = raw === 'custom_diy' ? 'custom' : raw;
    if (!clean || clean === this.saveData.starterId) return;
    this.saveData.starterId = clean;
    this._persistLocal(false);
  }

  getDifficulty(): DifficultyId {
    return VALID_DIFFS.has(this.saveData.difficulty) ? this.saveData.difficulty : 'normal';
  }

  setDifficulty(diff: DifficultyId | string): void {
    const clean = (VALID_DIFFS.has(diff) ? diff : 'normal') as DifficultyId;
    if (clean === this.saveData.difficulty) return;
    this.saveData.difficulty = clean;
    this._persistLocal(false);
  }

  getMuted(): boolean {
    return Boolean(this.saveData.muted);
  }

  setMuted(flag: boolean): void {
    const next = Boolean(flag);
    if (next === Boolean(this.saveData.muted)) return;
    this.saveData.muted = next;
    this._persistLocal(false);
  }

  getSyncStatus(): SyncStatus {
    return {
      isMock: this.isMock,
      cloudReadOk: this.cloudReadOk,
      dirty: this.dirty,
      rev: this.saveData.rev || 0,
      lastSyncedAt: this.lastSyncedAt,
      rateLimitedUntil: this.rateLimitedUntil,
    };
  }

  getGacha(): GachaState {
    if (!this.saveData.gacha || typeof this.saveData.gacha !== 'object') {
      this.saveData.gacha = createDefaultGachaState();
    }
    return this.saveData.gacha;
  }

  private _stampMutation(): void {
    const g = this.saveData.gacha;
    if (g && typeof g === 'object') {
      this.saveData.gacha = {
        ...g,
        owned: { ...g.owned },
        equipped: { ...g.equipped, chips: [...(g.equipped?.chips || [])] },
        claimedGifts: { ...g.claimedGifts },
        claimedCodes: [...(g.claimedCodes || [])],
        firstClearBosses: [...(g.firstClearBosses || [])],
        history: [...(g.history || [])],
      };
    }
    this.saveData.rev = (this.saveData.rev || 0) + 1;
    this.saveData.updatedAt = Date.now();
    this.saveSeq += 1;
    this.dirty = true;
    this.autoRetryCount = 0;
    this._writeLocalSnapshot();
  }

  private _scheduleCloudSync(minDelayMs = SAVE_DEBOUNCE_MS): void {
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
      void this.flushSave(false);
      return;
    }

    if (this.saveTimer) clearTimeout(this.saveTimer);
    this.saveTimer = setTimeout(() => {
      this.saveTimer = 0;
      if (this.dirty) void this.flushSave(false);
    }, Math.max(50, waitMs));
  }

  private _persistLocal(immediate = false): void {
    this._stampMutation();
    this._scheduleCloudSync(immediate ? 0 : SAVE_DEBOUNCE_MS);
  }

  isSkinUnlocked(skinId: string): boolean {
    if (!MEME_SKINS.has(skinId)) return VALID_SKINS.has(skinId);
    const cardId = SKIN_TO_CARD_ID[skinId as SkinId];
    return Boolean(cardId && this.getGacha().owned?.[cardId]);
  }

  getSkin(): SkinId {
    const s = VALID_SKINS.has(this.saveData.skin) ? this.saveData.skin : 'academy';
    if (!this.isSkinUnlocked(s)) return 'academy';
    return s as SkinId;
  }

  setSkin(skin: string): void {
    if (!VALID_SKINS.has(skin) || !this.isSkinUnlocked(skin)) {
      this.saveData.skin = 'academy';
    } else {
      this.saveData.skin = skin;
    }
    this._persistLocal(false);
  }

  hasMemeSkinsUnlocked(): boolean {
    for (const s of MEME_SKINS) {
      if (!this.isSkinUnlocked(s)) return false;
    }
    return true;
  }

  getUnlockedMemeSkinCount(): number {
    let n = 0;
    for (const s of MEME_SKINS) {
      if (this.isSkinUnlocked(s)) n += 1;
    }
    return n;
  }

  claimFollowGift(): GiftClaimResult {
    const g = this.getGacha();
    if (g.claimedGifts.follow) return { ok: false, already: true, tokens: 0 };
    g.claimedGifts.follow = true;
    g.tokens += FOLLOW_GIFT_TOKENS;
    this.saveData.followedUp = true;
    this._persistLocal(true);
    return { ok: true, tokens: FOLLOW_GIFT_TOKENS };
  }

  claimTripleGift(): GiftClaimResult {
    const g = this.getGacha();
    if (g.claimedGifts.triple) return { ok: false, already: true, tokens: 0 };
    g.claimedGifts.triple = true;
    g.tokens += TRIPLE_GIFT_TOKENS;
    this._persistLocal(true);
    return { ok: true, tokens: TRIPLE_GIFT_TOKENS };
  }

  claimEggTapGift(): GiftClaimResult {
    const g = this.getGacha();
    if (g.claimedGifts.eggTap) return { ok: false, already: true, tokens: 0 };
    g.claimedGifts.eggTap = true;
    g.tokens += EGG_TAP_GIFT_TOKENS;
    this._persistLocal(true);
    return { ok: true, tokens: EGG_TAP_GIFT_TOKENS };
  }

  redeemMemeCode(rawCode: string): RedeemMemeCodeResult {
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
      totalCodes: CODE_DIGESTS.size,
    };
  }

  pullGacha(bannerId?: string, count = 1): GachaPullOutcome {
    const g = this.getGacha();
    const res = executeGachaPull(g, bannerId, count);
    if (res.ok) this._persistLocal(true);
    return res;
  }

  exchangeGachaCard(cardId: string): ShardExchangeOutcome {
    const g = this.getGacha();
    const res = exchangeCardWithShards(g, cardId);
    if (res.ok) this._persistLocal(true);
    return res;
  }

  equipAssist(cardId: string | null): boolean {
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

  toggleEquipChip(cardId: string): ToggleEquipChipResult {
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

  grantRunGachaReward(runRes: Partial<BattleRunResult>): RunGachaReward {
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

  hasUsedMemeTrial(): boolean {
    return Boolean(this.saveData.memeTrialUsed);
  }

  markMemeTrialUsed(): void {
    if (this.saveData.memeTrialUsed) return;
    this.saveData.memeTrialUsed = true;
    this._persistLocal(false);
  }

  private _getLiveHost(): ToyHostSDK | null {
    if (!this.host) {
      const detected = detectHostSDK();
      if (detected) {
        this.host = detected;
        this.isMock = typeof detected.getCloudStorage !== 'function';
      }
    }
    return this.host;
  }

  getCreatorPromoConfig(): CreatorPromoConfigView {
    return {
      authorMid: String(CREATOR_PROMO_CONFIG.authorMid || '').trim(),
      targetVideoBvid: this.creatorPromoState.targetBvid || String(CREATOR_PROMO_CONFIG.targetVideoBvid || '').trim(),
      targetVideoTitle: this.creatorPromoState.targetTitle || '',
      targetVideoLabel: CREATOR_PROMO_CONFIG.targetVideoLabel || '指定视频',
    };
  }

  getCreatorPromoState(): CreatorPromoState {
    return { ...this.creatorPromoState };
  }

  isFollowedUp(): boolean {
    return Boolean(this.saveData.followedUp || this.getGacha().claimedGifts?.follow);
  }

  isTripleClaimed(): boolean {
    return Boolean(this.getGacha().claimedGifts?.triple);
  }

  private async _resolveFallbackAuthorVideo(): Promise<{ bvid: string; title: string } | null> {
    const h = this._getLiveHost();
    if (!h || typeof h.getAuthorVideoRange !== 'function') return null;
    try {
      const range = await h.getAuthorVideoRange();
      const items = Array.isArray(range?.items) ? range.items : [];
      if (!items.length) return null;
      const latest = items[items.length - 1];
      if (latest?.bvid) {
        this.creatorPromoState.targetBvid = String(latest.bvid).trim();
        this.creatorPromoState.targetTitle = String(latest.title || '').trim();
        return { bvid: this.creatorPromoState.targetBvid, title: this.creatorPromoState.targetTitle };
      }
    } catch {
      // Ignore fallback lookup errors
    }
    return null;
  }

  /**
   * 同步用户手势内调用官方 window.toy.navigate({ type: 'space', id }) 跳转 UP 主主页。
   * 注意：严禁在调用 navigate 前 await，避免 navigator.userActivation 失效！
   */
  openAuthorSpace(): NavigateActionResult {
    const mid = String(CREATOR_PROMO_CONFIG.authorMid || '').trim();
    const h = this._getLiveHost();
    if (!mid) return { ok: false, reason: 'missing_mid' };

    if (h && typeof h.navigate === 'function') {
      try {
        const navPromise = h.navigate({ type: 'space', id: mid });
        if (navPromise && typeof (navPromise as Promise<unknown>).catch === 'function') {
          (navPromise as Promise<unknown>).catch(() => {});
        }
        return { ok: true, mode: 'toy_navigate', mid };
      } catch (err) {
        const e = err as { type?: unknown; message?: unknown };
        return { ok: false, mode: 'toy_navigate', reason: String(e?.type || e?.message || 'navigate_failed') };
      }
    }

    // 本地调试 mock 兜底（正式与预览态在 B站 内外均由 window.toy.navigate 原生/新标签页完成跳转）
    if (this.isMock) {
      this._mockSocialProgress.followNavigated = true;
      return { ok: true, mode: 'mock_open', mid };
    }
    return { ok: false, mode: 'unsupported', reason: 'navigate_unavailable', mid };
  }

  /**
   * 同步用户手势内调用官方 window.toy.navigate({ type: 'video', id }) 跳转指定视频。
   * 注意：严禁在调用 navigate 前 await，避免 navigator.userActivation 失效！
   */
  openTargetVideo(): NavigateActionResult {
    const bvid = this.creatorPromoState.targetBvid || String(CREATOR_PROMO_CONFIG.targetVideoBvid || '').trim();
    const h = this._getLiveHost();
    if (!bvid) return { ok: false, reason: 'missing_bvid' };

    if (h && typeof h.navigate === 'function') {
      try {
        const navPromise = h.navigate({ type: 'video', id: bvid });
        if (navPromise && typeof (navPromise as Promise<unknown>).catch === 'function') {
          (navPromise as Promise<unknown>).catch(() => {});
        }
        return { ok: true, mode: 'toy_navigate', bvid };
      } catch (err) {
        const e = err as { type?: unknown; message?: unknown };
        return { ok: false, mode: 'toy_navigate', reason: String(e?.type || e?.message || 'navigate_failed') };
      }
    }

    // 本地调试 mock 兜底（正式与预览态在 B站 内外均由 window.toy.navigate 原生/新标签页完成跳转）
    if (this.isMock) {
      this._mockSocialProgress.tripleNavigated = true;
      return { ok: true, mode: 'mock_open', bvid };
    }
    return { ok: false, mode: 'unsupported', reason: 'navigate_unavailable', bvid };
  }

  /**
   * 官方真实关注检测：window.toy.getAuthorRelation()
   * 不触发用户数据确认弹窗，预览态与正式态均可用。
   */
  async checkAuthorRelation({ autoClaim = false }: { autoClaim?: boolean } = {}): Promise<AuthorRelationCheckResult> {
    const claimed = Boolean(this.getGacha().claimedGifts?.follow);
    const h = this._getLiveHost();

    if (h && typeof h.getAuthorRelation === 'function') {
      try {
        const resp = await h.getAuthorRelation();
        const status = String(resp?.status || 'unavailable');
        this.creatorPromoState.checked = true;
        this.creatorPromoState.followStatus = status;

        if (status === 'ok' && resp?.data) {
          const isFollowing = Boolean(resp.data.isFollowing);
          const isAuthor = Boolean(resp.data.isAuthor);
          this.creatorPromoState.isFollowing = isFollowing;
          this.creatorPromoState.isAuthor = isAuthor;
          const satisfied = isFollowing || isAuthor;
          let newlyClaimed = false;
          if (satisfied) {
            this.saveData.followedUp = true;
            if (autoClaim && !claimed) {
              const grant = this.claimFollowGift();
              newlyClaimed = Boolean(grant?.ok);
            }
          }
          return {
            ok: satisfied,
            status: 'ok',
            isFollowing,
            isAuthor,
            claimed: claimed || newlyClaimed,
            newlyClaimed,
            tokens: newlyClaimed ? FOLLOW_GIFT_TOKENS : 0,
          };
        }

        return {
          ok: claimed,
          status,
          isFollowing: false,
          isAuthor: this.creatorPromoState.isAuthor,
          claimed,
          newlyClaimed: false,
          tokens: 0,
        };
      } catch {
        this.creatorPromoState.followStatus = 'unavailable';
        return {
          ok: claimed,
          status: 'unavailable',
          isFollowing: false,
          isAuthor: this.creatorPromoState.isAuthor,
          claimed,
          newlyClaimed: false,
          tokens: 0,
        };
      }
    }

    // 本地调试 mock 模式：仅在点击跳转过或已领取时视为已达成
    if (this.isMock) {
      this.creatorPromoState.checked = true;
      const satisfied = claimed || this._mockSocialProgress.followNavigated;
      this.creatorPromoState.followStatus = 'mock';
      this.creatorPromoState.isFollowing = satisfied;
      let newlyClaimed = false;
      if (satisfied && autoClaim && !claimed) {
        const grant = this.claimFollowGift();
        newlyClaimed = Boolean(grant?.ok);
      }
      return {
        ok: satisfied,
        status: 'mock',
        isFollowing: satisfied,
        isAuthor: false,
        claimed: claimed || newlyClaimed,
        newlyClaimed,
        tokens: newlyClaimed ? FOLLOW_GIFT_TOKENS : 0,
      };
    }

    this.creatorPromoState.followStatus = 'unsupported';
    return {
      ok: claimed,
      status: 'unsupported',
      isFollowing: false,
      isAuthor: false,
      claimed,
      newlyClaimed: false,
      tokens: 0,
    };
  }

  /**
   * 官方真实视频一键三连检测：window.toy.getVideoUserActions({ videos: [{ bvid }] })
   * 实时返回 liked / coinCount / favorited，三项均满足即视为真实三连。
   * 对作者本人（B站禁止给自己投币）：若已通过 getAuthorRelation 识别 isAuthor 且完成点赞/收藏或手动刷新，则放行自测。
   */
  async checkVideoTripleAction({
    autoClaim = false,
    isAuthorHint = null,
  }: {
    autoClaim?: boolean;
    isAuthorHint?: boolean | null;
  } = {}): Promise<VideoTripleActionCheckResult> {
    const claimed = Boolean(this.getGacha().claimedGifts?.triple);
    const h = this._getLiveHost();
    let bvid = this.creatorPromoState.targetBvid || String(CREATOR_PROMO_CONFIG.targetVideoBvid || '').trim();

    if (h && typeof h.getVideoUserActions === 'function') {
      if (!bvid) {
        const fallback = await this._resolveFallbackAuthorVideo();
        bvid = fallback?.bvid || '';
      }
      if (!bvid) {
        this.creatorPromoState.tripleStatus = 'video_not_found';
        return {
          ok: claimed,
          status: 'video_not_found',
          bvid: '',
          liked: false,
          coined: false,
          coinCount: 0,
          favorited: false,
          isTriple: false,
          claimed,
          newlyClaimed: false,
          tokens: 0,
        };
      }

      const queryOnce = async (targetBv: string) => {
        const resp = await h.getVideoUserActions!({ videos: [{ bvid: targetBv }] });
        const overallStatus = String(resp?.status || 'unavailable');
        const items = Array.isArray(resp?.items) ? resp.items : [];
        const item = items.find((it) => it?.bvid === targetBv) || items[0] || null;
        return { overallStatus, item };
      };

      try {
        let { overallStatus, item } = await queryOnce(bvid);
        const itemStatus = String(item?.status || overallStatus);

        // 若配置的 BV 不存在/非作者视频，自动兜底拉一次作者最新视频重试
        if (itemStatus === 'author_mismatch' || itemStatus === 'video_not_found' || itemStatus === 'video_invisible') {
          const fallback = await this._resolveFallbackAuthorVideo();
          if (fallback?.bvid && fallback.bvid !== bvid) {
            bvid = fallback.bvid;
            const retry = await queryOnce(bvid);
            overallStatus = retry.overallStatus;
            item = retry.item;
          }
        }

        const finalItemStatus = String(item?.status || overallStatus);
        this.creatorPromoState.checked = true;
        this.creatorPromoState.targetBvid = bvid;
        this.creatorPromoState.tripleStatus = finalItemStatus;

        if ((overallStatus === 'ok' || overallStatus === 'partial') && item && item.status === 'ok') {
          const liked = Boolean(item.liked);
          const coinCount = Math.max(0, Number(item.coinCount) || 0);
          const coined = coinCount >= 1;
          const favorited = Boolean(item.favorited);
          const isTriple = liked && coined && favorited;
          const isAuthor = isAuthorHint !== null ? Boolean(isAuthorHint) : Boolean(this.creatorPromoState.isAuthor);
          // B站禁止 UP 主给自己投币：作者本人完成点赞或收藏时允许自测放行，普通玩家严格要求三连全满
          const authorSelfPass = isAuthor && (liked || favorited);
          const satisfied = isTriple || authorSelfPass;

          this.creatorPromoState.liked = liked;
          this.creatorPromoState.coinCount = coinCount;
          this.creatorPromoState.coined = coined;
          this.creatorPromoState.favorited = favorited;
          this.creatorPromoState.isTriple = isTriple;

          let newlyClaimed = false;
          if (satisfied && autoClaim && !claimed) {
            const grant = this.claimTripleGift();
            newlyClaimed = Boolean(grant?.ok);
          }

          return {
            ok: satisfied,
            status: 'ok',
            bvid,
            liked,
            coined,
            coinCount,
            favorited,
            isTriple,
            authorSelfPass: !isTriple && authorSelfPass,
            claimed: claimed || newlyClaimed,
            newlyClaimed,
            tokens: newlyClaimed ? TRIPLE_GIFT_TOKENS : 0,
          };
        }

        return {
          ok: claimed,
          status: finalItemStatus,
          bvid,
          liked: this.creatorPromoState.liked,
          coined: this.creatorPromoState.coined,
          coinCount: this.creatorPromoState.coinCount,
          favorited: this.creatorPromoState.favorited,
          isTriple: this.creatorPromoState.isTriple,
          claimed,
          newlyClaimed: false,
          tokens: 0,
        };
      } catch {
        this.creatorPromoState.tripleStatus = 'unavailable';
        return {
          ok: claimed,
          status: 'unavailable',
          bvid,
          liked: this.creatorPromoState.liked,
          coined: this.creatorPromoState.coined,
          coinCount: this.creatorPromoState.coinCount,
          favorited: this.creatorPromoState.favorited,
          isTriple: this.creatorPromoState.isTriple,
          claimed,
          newlyClaimed: false,
          tokens: 0,
        };
      }
    }

    // 本地调试 mock 模式
    if (this.isMock) {
      this.creatorPromoState.checked = true;
      const satisfied = claimed || this._mockSocialProgress.tripleNavigated;
      this.creatorPromoState.tripleStatus = 'mock';
      this.creatorPromoState.liked = satisfied;
      this.creatorPromoState.coined = satisfied;
      this.creatorPromoState.coinCount = satisfied ? 2 : 0;
      this.creatorPromoState.favorited = satisfied;
      this.creatorPromoState.isTriple = satisfied;
      let newlyClaimed = false;
      if (satisfied && autoClaim && !claimed) {
        const grant = this.claimTripleGift();
        newlyClaimed = Boolean(grant?.ok);
      }
      return {
        ok: satisfied,
        status: 'mock',
        bvid,
        liked: satisfied,
        coined: satisfied,
        coinCount: satisfied ? 2 : 0,
        favorited: satisfied,
        isTriple: satisfied,
        claimed: claimed || newlyClaimed,
        newlyClaimed,
        tokens: newlyClaimed ? TRIPLE_GIFT_TOKENS : 0,
      };
    }

    this.creatorPromoState.tripleStatus = 'unsupported';
    return {
      ok: claimed,
      status: 'unsupported',
      bvid,
      liked: false,
      coined: false,
      coinCount: 0,
      favorited: false,
      isTriple: false,
      claimed,
      newlyClaimed: false,
      tokens: 0,
    };
  }

  /**
   * 一键同时核验「关注 UP 主」与「指定视频一键三连」状态
   */
  async verifyCreatorTasks({ autoClaim = true }: { autoClaim?: boolean } = {}): Promise<VerifyCreatorTasksResult> {
    const follow = await this.checkAuthorRelation({ autoClaim });
    const triple = await this.checkVideoTripleAction({
      autoClaim,
      isAuthorHint: follow.isAuthor,
    });
    return {
      follow,
      triple,
      totalNewTokens: (follow.tokens || 0) + (triple.tokens || 0),
    };
  }

  async checkFollowUp(): Promise<boolean> {
    const res = await this.checkAuthorRelation({ autoClaim: false });
    return Boolean(res.ok);
  }

  async requestFollowUp(): Promise<NavigateActionResult> {
    return this.openAuthorSpace();
  }

  setFollowedUp(flag = true): void {
    this.saveData.followedUp = Boolean(flag);
    if (flag) {
      this.claimFollowGift();
      return;
    }
    this._persistLocal(true);
  }

  recordRun({
    score,
    wave,
    build,
    defeatedBossSprites = [],
    nemesisBossSprite = null,
    synergyIds = [],
    incrementalOnly = false,
  }: RecordRunParams): Promise<[FlushSaveResult, SubmitScoreResult]> {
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
      if (!this.saveData.codexBosses[nemesisBossSprite]) {
        this.saveData.codexBosses[nemesisBossSprite] = { wins: 0, losses: 0 };
      }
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
    const p2: Promise<SubmitScoreResult> = needsSubmit
      ? this.submitHighScore(bestToSubmit)
      : Promise.resolve({ ok: true, skipped: true });
    return Promise.all([p1, p2]);
  }

  private _getRankApi(): ToyRankAPI | null {
    if (!this.host) return null;
    if (
      this.host.rank &&
      (typeof this.host.rank.getRankList === 'function' || typeof this.host.rank.submitScore === 'function')
    ) {
      return this.host.rank;
    }
    return this.host;
  }

  private _markRateLimited(): void {
    this.rateLimitBackoffMs = this.rateLimitBackoffMs ? Math.min(30000, this.rateLimitBackoffMs * 2) : 2500;
    this.rateLimitedUntil = Date.now() + this.rateLimitBackoffMs;
  }

  private _clearRateLimit(): void {
    this.rateLimitBackoffMs = 0;
    this.rateLimitedUntil = 0;
  }

  async flushSave(force = false): Promise<FlushSaveResult> {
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

      if (!this.host || typeof this.host.setCloudStorage !== 'function') {
        this.dirty = false;
        return { ok: false, unsupported: true };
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
      const rl = isRateLimitError(err);
      if (isPermanentWriteUnsupported(err)) {
        this.dirty = false;
        return { ok: false, unsupported: true };
      }
      this.dirty = true;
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

  private _scheduleRetryAfterFailure(): void {
    if (this.isMock || !this.dirty) return;
    if (this.autoRetryCount >= MAX_AUTO_RETRY) return;
    this.autoRetryCount += 1;
    const waitMs = Math.max(2500, this.rateLimitBackoffMs || 2500);
    if (this.saveTimer) clearTimeout(this.saveTimer);
    this.saveTimer = setTimeout(() => {
      this.saveTimer = 0;
      if (this.dirty) void this.flushSave(false);
    }, waitMs);
  }

  async submitHighScore(score: number): Promise<SubmitScoreResult> {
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
      } else if (this.host && typeof this.host.setScore === 'function') {
        await this.host.setScore({ score: val });
      } else {
        this.lastSubmittedScore = prevSubmitted;
        return { ok: false };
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

  async fetchMyRank({ force = false }: { force?: boolean } = {}): Promise<FetchMyRankResult> {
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

  async fetchLeaderboard({ manual = false }: { manual?: boolean } = {}): Promise<LeaderboardFetchResult> {
    const now = Date.now();
    if (manual && now - this.lastManualRefreshAt < RANK_REFRESH_COOLDOWN_MS) {
      const waitSec = Math.ceil((RANK_REFRESH_COOLDOWN_MS - (now - this.lastManualRefreshAt)) / 1000);
      return {
        items: this.rankCache || this._loadMockRanks(),
        isMock: this.rankCache ? this.rankCacheIsMock : true,
        cooldownSec: waitSec,
      };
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
        message: '榜单访问高峰（307044），请稍后再试，当前展示缓存周榜。',
      };
    }

    try {
      const rankApi = this._getRankApi();
      let res: unknown = null;
      if (rankApi && typeof rankApi.getRankList === 'function') {
        res = await rankApi.getRankList({ limit: 20 });
      } else if (this.host && typeof this.host.getLeaderboard === 'function') {
        res = await this.host.getLeaderboard({ type: 'weekly', limit: 20 });
      }
      const resObj = res && typeof res === 'object' ? (res as Record<string, unknown>) : null;
      const box =
        resObj?.data && typeof resObj.data === 'object' ? (resObj.data as Record<string, unknown>) : resObj;
      const rawList: unknown[] = Array.isArray(box)
        ? box
        : Array.isArray(box?.list)
          ? (box.list as unknown[])
          : Array.isArray(box?.items)
            ? (box.items as unknown[])
            : [];
      const totalFromList = Number(box?.total ?? box?.totalCount ?? box?.count ?? 0) || 0;
      const myUid = this.userProfile?.isReal ? String(this.userProfile.uid || '').trim() : '';
      const items: LeaderboardRankEntry[] = rawList.map((rawRow, idx) => {
        const row = (rawRow && typeof rawRow === 'object' ? rawRow : {}) as Record<string, unknown>;
        const rowUid = String(row.uid ?? row.mid ?? row.userId ?? row.openId ?? '').trim();
        const isMe = Boolean(row.isMe || row.isSelf || row.self || (myUid && rowUid && rowUid === myUid));
        return {
          rank: Number(row.rank || idx + 1),
          name: String(row.nickname || row.name || row.uname || `模型构筑师#${idx + 1}`),
          score: Number(row.score || 0),
          wave:
            Number(row.wave) > 0
              ? Number(row.wave)
              : typeof row.wave === 'string' && row.wave.trim() && row.wave.trim() !== '0'
                ? row.wave.trim()
                : '',
          build: String(row.build || ''),
          isMe,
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
        message: emptyReal ? '全服榜单虚位以待，完成一局即可抢占榜一（暂展示示范参考榜）' : '',
      };
    } catch (err) {
      if (isRateLimitError(err)) this._markRateLimited();
      return {
        items: this.rankCache || this._loadMockRanks(),
        isMock: this.rankCache ? this.rankCacheIsMock : true,
        rateLimited: isRateLimitError(err),
        message: isRateLimitError(err)
          ? '请求过于频繁（307044），已退避并展示本地缓存周榜。'
          : '榜单暂不可用，已展示本地模拟周榜。',
      };
    }
  }

  private _loadMockRanks(): LeaderboardRankEntry[] {
    let stored: unknown = null;
    try {
      stored = JSON.parse(localStorage.getItem(LOCAL_RANK_KEY) || 'null');
    } catch {
      // Ignore storage errors
    }
    const base: Array<RankEntry & { rank?: number }> =
      Array.isArray(stored) && stored.length
        ? (stored as Array<RankEntry & { rank?: number }>)
        : DEFAULT_MOCK_RANKS.map((x) => ({ ...x }));
    return base
      .sort((a, b) => b.score - a.score)
      .slice(0, 12)
      .map((item, idx) => ({ ...item, rank: idx + 1 }));
  }

  private _upsertMockRank(name: string, score: number, wave: number, build: string): void {
    const list: Array<Omit<LeaderboardRankEntry, 'rank'> & { rank?: number }> = this._loadMockRanks().filter(
      (x) => !x.isMe
    );
    const best = Math.max(score, this.saveData.bestScore || 0);
    const bestWave = Math.max(wave, this.saveData.bestWave || 1);
    list.push({ name, score: best, wave: bestWave, build, isMe: true });
    list.sort((a, b) => b.score - a.score);
    const trimmed: LeaderboardRankEntry[] = list.slice(0, 12).map((x, i) => ({ ...x, rank: i + 1 }));
    this.rankCache = trimmed;
    this.rankCachedAt = Date.now();
    try {
      localStorage.setItem(LOCAL_RANK_KEY, JSON.stringify(trimmed));
    } catch {
      // Ignore storage errors
    }
  }
}

export const toySDK = new ToySDKAdapter();
