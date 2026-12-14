import type { DifficultyId } from './combat';
import type { GachaState } from './gacha';
import type { RuneId } from './spell';

export interface BossCodexRecord {
  wins: number;
  losses: number;
}

export interface SaveData {
  v: number;
  rev: number;
  updatedAt: number;
  playerName: string;
  userId: string;
  avatarUrl: string;
  skin: string;
  difficulty: DifficultyId;
  muted: boolean;
  starterId: string;
  customStarter: [RuneId, RuneId, RuneId] | string[];
  bestScore: number;
  submittedBestScore: number;
  bestWave: number;
  runs: number;
  followedUp: boolean;
  memeEggUnlocked: boolean;
  memeTrialUsed: boolean;
  codexBosses: Record<string, BossCodexRecord>;
  codexSynergies: string[];
  gacha: GachaState;
}

export interface UserProfile {
  name: string;
  uid: string;
  avatar: string;
  isReal: boolean;
}

export interface RankEntry {
  name: string;
  score: number;
  wave: number;
  build: string;
  uid?: string;
  avatar?: string;
  isMe?: boolean;
}

export interface MyRankInfo {
  isReal: boolean;
  ranked: boolean;
  rank: number;
  total: number;
  score: number;
  percent: number | null;
}
