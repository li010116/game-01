import { RUNE_CODE_TO_ID, RUNE_DEFS } from '@/data/runes';
import type { RuneInstance, WandSlot } from '@/types';
import { createRune } from './compiler';

export function encodeBuildCode(slots: WandSlot[] | null | undefined): string {
  const valid = (slots ?? []).filter((r): r is RuneInstance => Boolean(r));
  if (!valid.length) return 'DS-WT1';
  const body = valid
    .slice(0, 10)
    .map((r) => {
      const def = RUNE_DEFS[r.id];
      return `${def ? def.code : 'WT'}${r.level || 1}`;
    })
    .join('-');
  return `DS-${body}`;
}

export function extractBuildCode(inputStr: string | null | undefined): string {
  const text = String(inputStr ?? '').trim().toUpperCase();
  if (!text) return '';
  const dsMatch = text.match(/DS\s*[-_：:]\s*([A-Z0-9]+(?:\s*[-_]\s*[A-Z0-9]+)*)/);
  if (dsMatch) {
    const cleaned = dsMatch[1].replace(/\s+/g, '').replace(/_+/g, '-');
    return `DS-${cleaned}`;
  }
  const bareMatch = text.match(/\b([A-Z]{2}[1-3]?(?:[-_\s]+[A-Z]{2}[1-3]?){1,9})\b/);
  if (bareMatch) {
    const cleaned = bareMatch[1].trim().replace(/[\s_]+/g, '-');
    return `DS-${cleaned}`;
  }
  return '';
}

export function decodeBuildCode(codeStr: string | null | undefined): RuneInstance[] | null {
  const extracted = extractBuildCode(codeStr);
  const raw = (extracted || String(codeStr ?? '').trim().toUpperCase()).replace(/^DS[-:_：]*/, '');
  if (!raw) return null;
  const tokens = raw.split(/[-_\s]+/).filter(Boolean);
  const out: RuneInstance[] = [];
  for (const tk of tokens.slice(0, 10)) {
    const m = tk.match(/^([A-Z]{2})([1-3])?$/);
    if (!m) continue;
    const id = RUNE_CODE_TO_ID[m[1]];
    if (!id) continue;
    out.push(createRune(id, Number(m[2] || 1)));
  }
  return out.length ? out : null;
}
