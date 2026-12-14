import { CODE_GIFT_TOKENS, FOLLOW_GIFT_TOKENS } from '@/data/gacha';
import { DEFAULT_CUSTOM_STARTER } from '@/data/promo';
import { createDefaultGachaState, normalizeGachaState } from '@/domain/gacha/engine';
import type { BossCodexRecord, DifficultyId, SaveData } from '@/types';

const VALID_DIFFS = new Set<string>(['easy', 'normal', 'nightmare']);

export function sha256Hex(str: string): string {
  const bytes = new TextEncoder().encode(str);
  const K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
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
  const rotr = (x: number, n: number) => (x >>> n) | (x << (32 - n));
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

export function normalizeCustomStarter(raw: unknown): string[] {
  if (Array.isArray(raw) && raw.length === 3 && raw.every((id) => typeof id === 'string' && id.length > 0)) {
    return [...raw];
  }
  return [...DEFAULT_CUSTOM_STARTER];
}

export function createDefaultSaveData(): SaveData {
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
    gacha: createDefaultGachaState(),
  };
}

export function normalizeSaveObject(raw: unknown): SaveData {
  const def = createDefaultSaveData();
  if (!raw || typeof raw !== 'object') return def;
  const src = raw as Record<string, any>;
  const gacha = normalizeGachaState(src.gacha);
  const hadGacha = Boolean(src.gacha && typeof src.gacha === 'object');
  const out: SaveData = {
    ...def,
    ...src,
    v: Math.max(2, Number(src.v) || 2),
    rev: Math.max(0, Math.floor(Number(src.rev) || 0)),
    updatedAt: Math.max(0, Number(src.updatedAt) || 0),
    difficulty: (VALID_DIFFS.has(src.difficulty) ? src.difficulty : 'normal') as DifficultyId,
    muted: Boolean(src.muted),
    bestScore: Math.max(0, Math.floor(Number(src.bestScore) || 0)),
    submittedBestScore: Math.max(0, Math.floor(Number(src.submittedBestScore) || 0)),
    bestWave: Math.max(0, Math.floor(Number(src.bestWave) || 0)),
    runs: Math.max(0, Math.floor(Number(src.runs) || 0)),
    customStarter: normalizeCustomStarter(src.customStarter),
    codexBosses: src.codexBosses && typeof src.codexBosses === 'object' ? { ...src.codexBosses } : {},
    codexSynergies: Array.isArray(src.codexSynergies) ? [...new Set<string>(src.codexSynergies.map(String))] : [],
    gacha,
  };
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

export function saveProgressWeight(s: SaveData | null | undefined): number {
  if (!s) return 0;
  const g = s.gacha;
  const ownedN = g?.owned ? Object.keys(g.owned).length : 0;
  return (
    (s.rev || 0) * 1000 +
    (g?.totalPulls || 0) * 50 +
    ownedN * 80 +
    (s.runs || 0) * 20 +
    Math.min(500, Math.floor((s.bestScore || 0) / 1000))
  );
}

export function mergeSaveData(cloudRaw: unknown, localRaw: unknown): SaveData {
  if (!cloudRaw && !localRaw) return createDefaultSaveData();
  if (!cloudRaw) return normalizeSaveObject(localRaw);
  if (!localRaw) return normalizeSaveObject(cloudRaw);

  const cloud = normalizeSaveObject(cloudRaw);
  const local = normalizeSaveObject(localRaw);

  let primary = cloud;
  let secondary = local;
  if ((local.updatedAt || 0) > (cloud.updatedAt || 0)) {
    primary = local;
    secondary = cloud;
  } else if ((local.updatedAt || 0) === (cloud.updatedAt || 0)) {
    if (
      (local.rev || 0) > (cloud.rev || 0) ||
      ((local.rev || 0) === (cloud.rev || 0) && saveProgressWeight(local) > saveProgressWeight(cloud))
    ) {
      primary = local;
      secondary = cloud;
    }
  }

  const mergedBosses: Record<string, BossCodexRecord> = {};
  const bossKeys = new Set([...Object.keys(primary.codexBosses || {}), ...Object.keys(secondary.codexBosses || {})]);
  for (const k of bossKeys) {
    const a = primary.codexBosses?.[k] ?? { wins: 0, losses: 0 };
    const b = secondary.codexBosses?.[k] ?? { wins: 0, losses: 0 };
    mergedBosses[k] = {
      wins: Math.max(Number(a.wins) || 0, Number(b.wins) || 0),
      losses: Math.max(Number(a.losses) || 0, Number(b.losses) || 0),
    };
  }

  const pg = primary.gacha;
  const sg = secondary.gacha;
  const starOf = (v: unknown): number => (v && typeof v === 'object' ? Number((v as { star?: unknown }).star) : Number(v)) || 0;
  const mergedOwned: Record<string, number> = {};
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
      triple: Boolean(pg.claimedGifts?.triple || sg.claimedGifts?.triple),
      code: Boolean(pg.claimedGifts?.code || sg.claimedGifts?.code),
      eggTap: Boolean(pg.claimedGifts?.eggTap || sg.claimedGifts?.eggTap),
    },
    claimedCodes: [
      ...new Set(
        [...(pg.claimedCodes || []), ...(sg.claimedCodes || [])]
          .map((x) => String(x || '').trim().toLowerCase())
          .filter(Boolean)
      ),
    ],
    firstClearBosses: [...new Set([...(pg.firstClearBosses || []), ...(sg.firstClearBosses || [])])],
  });

  return {
    ...primary,
    v: 2,
    rev: Math.max(cloud.rev || 0, local.rev || 0),
    updatedAt: Math.max(cloud.updatedAt || 0, local.updatedAt || 0),
    playerName:
      primary.playerName && primary.playerName !== '深海大肥鱼'
        ? primary.playerName
        : secondary.playerName || '深海大肥鱼',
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
    gacha: mergedGacha,
  };
}

export function mergeEarlyMutationsOntoBase(baseRaw: unknown, liveRaw: unknown): SaveData {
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
      chips: lg.equipped?.chips && lg.equipped.chips.length ? lg.equipped.chips : bg.equipped?.chips || [],
    },
  });

  const starterChanged = JSON.stringify(live.customStarter) !== JSON.stringify(def.customStarter);
  return {
    ...unioned,
    skin: live.skin !== def.skin ? live.skin : base.skin,
    difficulty: live.difficulty !== def.difficulty ? live.difficulty : base.difficulty,
    muted: live.muted !== def.muted ? live.muted : base.muted,
    starterId: live.starterId !== def.starterId ? live.starterId : base.starterId,
    customStarter: starterChanged ? live.customStarter : base.customStarter,
    playerName: live.playerName && live.playerName !== def.playerName ? live.playerName : base.playerName,
    gacha: mergedGacha,
  };
}
