import { EVOLUTION_FORMS, getEvolutionForm, getNextEvolutionForm } from '@/data/evolutions';
import { audio } from '@/services/audio/AudioEngine';
import type { EvolutionFormDef } from '@/types';
import { MAX_FLOATS, MAX_PARTICLES } from '../constants';
import type { BattleEngineHost, BattleEntity, OverflowSupplyResult } from '../types';

interface OverflowSupplyCapable {
  applyOverflowSupply?: (label?: string) => OverflowSupplyResult;
}

interface PickupKindDef {
  id: string;
  label: string;
  color: string;
  icon: string;
}

const PICKUP_KINDS: Record<string, PickupKindDef> = {
  magnet: { id: 'magnet', label: '全图吸附', color: '#38BDF8', icon: 'icon-relic-magnet' },
  frenzy: { id: 'frenzy', label: '算力超频', color: '#F59E0B', icon: 'icon-relic-haste' },
  heal: { id: 'heal', label: '防线热修', color: '#34D399', icon: 'icon-relic-heal' },
  shield: { id: 'shield', label: '护盾矩阵', color: '#22D3EE', icon: 'icon-shield' },
  ult: { id: 'ult', label: '思维充能', color: '#A78BFA', icon: 'icon-relic-ult' },
  chest: { id: 'chest', label: '词条宝箱', color: '#FDE047', icon: 'icon-trophy' },
  ticket: { id: 'ticket', label: '算力抽卡券 +1', color: '#E879F9', icon: 'icon-trophy' },
};

export function spawnPickup(
  eng: BattleEngineHost,
  x: number,
  y: number,
  forceKind: string | null = null,
): void {
  const maxPickups = eng.wave >= 4 ? 3 : 2;
  if (eng.pickups.length >= maxPickups && !forceKind) return;
  const allowChest = eng.wave >= 3;
  const roll = Math.random();
  let pickId: string | null = forceKind;
  if (!pickId) {
    if (eng.wave >= 10) {
      // W.10+ (including W.16 & Endless) balanced sustain: fair defensive weights + cooldown + 1-on-screen cap
      const hpRatio = eng.barrierHp / Math.max(1, eng.barrierMaxHp);
      const isNm = eng.diffKey === 'nightmare';
      const cdSec = isNm ? 11.5 : 9.0;
      const hasHealOnField = eng.pickups.some((p) => p.id === 'heal');
      const hasShieldOnField = eng.pickups.some((p) => p.id === 'shield');
      const healReady = !hasHealOnField && eng.totalTime - (eng.lastHealDropAt ?? -99) >= cdSec;
      const shieldReady =
        !hasShieldOnField && eng.totalTime - (eng.lastShieldDropAt ?? -99) >= cdSec;
      const healCut =
        !healReady || hpRatio >= 0.9
          ? 0
          : (hpRatio < 0.58 ? 0.14 : 0.06) * (isNm ? 0.65 : 1);
      const shieldUnlocked = eng.wave >= 9 || (eng.shieldGenLv || 0) > 0;
      const needShield = shieldUnlocked && (eng.shieldCount || 0) < eng._getMaxShields();
      const shieldCut = shieldReady && needShield ? (isNm ? 0.07 : 0.11) : 0;
      if (roll < healCut) pickId = 'heal';
      else if (roll < healCut + shieldCut) pickId = 'shield';
      else if (roll > 0.93) pickId = 'chest';
      else {
        // Redistribute remaining share smoothly to fun offensive pickups (frenzy / magnet / ult)
        const rem = (roll - (healCut + shieldCut)) / Math.max(0.01, 0.93 - (healCut + shieldCut));
        pickId = rem < 0.36 ? 'frenzy' : rem < 0.68 ? 'magnet' : 'ult';
      }
    } else if (eng.wave >= 4) {
      const lowHp = eng.barrierHp < eng.barrierMaxHp * 0.62;
      const healCut = eng.wave >= 10 ? (lowHp ? 0.24 : 0.14) : lowHp ? 0.34 : 0.22;
      const shieldUnlocked = eng.wave >= 9 || (eng.shieldGenLv || 0) > 0;
      const needShield = shieldUnlocked && (eng.shieldCount || 0) < eng._getMaxShields();
      const shieldCut = shieldUnlocked ? (needShield ? 0.24 : 0.08) : 0;
      if (roll < healCut) pickId = 'heal';
      else if (roll < healCut + shieldCut) pickId = 'shield';
      else if (roll < healCut + shieldCut + 0.22) pickId = 'magnet';
      else if (roll < healCut + shieldCut + 0.44) pickId = 'frenzy';
      else if (roll > 0.92) pickId = 'chest';
      else pickId = 'ult';
    } else {
      pickId =
        roll < 0.36
          ? 'magnet'
          : roll < 0.68
            ? 'frenzy'
            : roll < 0.84
              ? 'ult'
              : allowChest && roll > 0.93
                ? 'chest'
                : 'heal';
    }
  }
  if (!forceKind) {
    if (pickId === 'heal') eng.lastHealDropAt = eng.totalTime;
    else if (pickId === 'shield') eng.lastShieldDropAt = eng.totalTime;
  }
  const pk = (pickId ? PICKUP_KINDS[pickId] : undefined) || PICKUP_KINDS.magnet;
  eng.pickups.push({ ...pk, x: Math.max(30, Math.min(eng.w - 30, x)), y, vy: 42, age: 0 });
}

export function collectPickup(eng: BattleEngineHost, pk: BattleEntity): void {
  if (pk.id === 'ticket') audio.gachaTicket();
  else audio.pickup();
  eng._pushEffect({
    type: 'shockwave',
    x: pk.x,
    y: pk.y,
    maxR: pk.id === 'ticket' ? 92 : 68,
    color: pk.color,
    life: 0.28,
    maxLife: 0.28,
  });
  if (pk.id === 'magnet') {
    for (const g of eng.gems) g.magnet = true;
  } else if (pk.id === 'frenzy') {
    eng._activateFever(6.0, '拾取超频核 · 攻速齐射暴走！');
  } else if (pk.id === 'heal') {
    const healVal = eng.wave >= 6 ? 22 : 20;
    eng.barrierHp = Math.min(eng.barrierMaxHp, eng.barrierHp + healVal);
  } else if (pk.id === 'shield') {
    eng._grantShield(1, '拾取护盾 +1', '#22D3EE');
  } else if (pk.id === 'ult') {
    eng._addUltCharge(24, true);
  } else if (pk.id === 'ticket') {
    eng.gachaTicketsFound += 1;
    eng._spawnBurst(pk.x, pk.y, '#FDE047', 16, true);
  } else if (pk.id === 'chest') {
    if (!eng.paused && !eng.defeatSeq && !eng.victorySeq) {
      if (eng.cb.shouldAutoConvertUpgrade?.({ isChest: true })) {
        (eng as BattleEngineHost & OverflowSupplyCapable).applyOverflowSupply?.('满星宝箱转化');
      } else {
        eng.paused = true;
        eng._clearActiveInputs();
        audio.setBgmMuffled(true);
        audio.levelUp();
        eng.cb.onLevelUp?.({ reason: '拾取黄金词条箱 · 免费自选强力词条', bonusSlot: false });
      }
    }
  }
  if (eng.floats.length < MAX_FLOATS) {
    eng.floats.push({
      x: pk.x,
      y: pk.y - 10,
      text: pk.label,
      color: pk.color,
      size: pk.id === 'ticket' ? 14 : 13,
      crit: true,
      life: 0.72,
      maxLife: 0.72,
    });
  }
}

export function damageEnemy(
  eng: BattleEngineHost,
  e: BattleEntity,
  dmg: number,
  isCrit: boolean,
  color: string,
  kbX = 0,
  kbY = 0,
  customLabel: string | null = null,
  ignoreShield = false,
): void {
  if (!e || e.dead) return;
  let effectiveDmg = dmg;
  let floatLabel = customLabel;

  // Brief entrance protection on Bosses and newly arrived Wave 4+ mobs so they can visibly march into the arena
  if (e.isBoss && (e.enterAlpha ?? 1) < 0.95) {
    effectiveDmg = Math.max(4, Math.round(effectiveDmg * 0.35));
  } else if (!e.isBoss && e.spawnArmorTimer > 0) {
    effectiveDmg = Math.max(4, Math.round(effectiveDmg * 0.55));
  }

  // Combo crit bonus for 557 Quant assist
  if (isCrit && eng.combo >= 15 && eng.loadout?.assist?.id === 'skin_quant') {
    effectiveDmg = Math.round(
      effectiveDmg * (1 + (eng.loadout.assist.params?.comboCritDmg || 0.18)),
    );
  }

  // 429 Shield Knight breakable front shield + satisfying BREAK!! stun payoff!
  if (e.shield > 0 && !ignoreShield) {
    const shieldBonus = 1 + (eng.loadout?.shieldDmgAdd || 0);
    const absorbed = Math.round(effectiveDmg * 0.72 * shieldBonus);
    e.shield -= absorbed;
    effectiveDmg = Math.max(3, Math.round(effectiveDmg * 0.32 * shieldBonus));
    if (e.shield <= 0) {
      e.shield = 0;
      e.stunTimer = 1.25;
      floatLabel = 'BREAK!!';
      audio.explode();
      eng._addShake(4.2, false);
      eng._addHitstop(0.024, true);
      eng._pushEffect({
        type: 'shockwave',
        x: e.x,
        y: e.y,
        maxR: 54,
        color: '#38BDF8',
        color2: '#FDE047',
        life: 0.26,
        maxLife: 0.26,
      });
      eng._spawnBurst(e.x, e.y, '#38BDF8', 10, true);
    }
  }

  e.hp -= effectiveDmg;
  // Assist: PTX Welding Crit Spark splash!
  if (isCrit && customLabel !== 'PTX焊弧' && eng.loadout?.assist?.id === 'skin_ptx') {
    const ratio = eng.loadout.assist.params?.weldDmgRatio || 0.3;
    const nearby = eng._findNearestEnemy(e.x, e.y, new Set([e]), 115);
    if (nearby) {
      eng._spawnBurst(e.x, e.y, '#F97316', 5, true);
      eng._damageEnemy(
        nearby,
        Math.max(6, Math.round(effectiveDmg * ratio)),
        false,
        '#F97316',
        0,
        0,
        'PTX焊弧',
        false,
      );
    }
  }
  e.hitFlash = 1;
  e.hitSquash = 1;
  if (!e.isBoss) {
    const kScale = e.isElite ? 0.42 : e.shield > 0 ? 0.5 : 1;
    e.kbVx = (e.kbVx || 0) * 0.35 + kbX * kScale;
    e.kbVy = (e.kbVy || 0) * 0.35 + kbY * kScale;
  }
  eng.dpsSamples.push({ t: eng.totalTime, dmg: effectiveDmg });
  audio.hit(isCrit || floatLabel === 'BREAK!!', eng.combo);

  // Quant Golem 50% HP Split ("量化压缩")
  if (e.kind === 'quant' && !e.quantSplitDone && e.hp > 0 && e.hp <= e.maxHp * 0.5) {
    e.quantSplitDone = true;
    for (const side of [-24, 24]) {
      const prevLen = eng.enemies.length;
      const ret = eng._spawnEnemy('quant', true, false) as unknown as BattleEntity | undefined;
      const mini = ret ?? (eng.enemies.length > prevLen ? eng.enemies[eng.enemies.length - 1] : null);
      if (mini) {
        mini.entering = false;
        mini.x = Math.max(24, Math.min(eng.w - 24, e.x + side));
        mini.y = e.y;
        mini.r = 15;
        mini.hp = Math.round(e.maxHp * 0.32);
        mini.maxHp = mini.hp;
        mini.exp = 3;
        mini.spd = 92;
        mini.quantSplitDone = true;
      }
    }
    eng._pushEffect({
      type: 'shockwave',
      x: e.x,
      y: e.y,
      maxR: 48,
      color: '#818CF8',
      life: 0.24,
      maxLife: 0.24,
    });
  }

  if (!eng.clarityMode || isCrit || floatLabel) {
    if (eng.floats.length < MAX_FLOATS) {
      const fx = e.isBoss
        ? e.x + (Math.random() < 0.5 ? -1 : 1) * (e.r * 0.66 + Math.random() * 14)
        : e.x + (Math.random() - 0.5) * 24;
      const fy = e.isBoss ? e.y - e.r * 0.2 + (Math.random() - 0.5) * 26 : e.y - e.r - 6;
      const isBig = isCrit || Boolean(floatLabel);
      eng.floats.push({
        x: fx,
        y: fy,
        vy: isBig ? -70 : -44,
        text: floatLabel || (isCrit ? `${effectiveDmg}!` : String(effectiveDmg)),
        color:
          floatLabel === 'BREAK!!'
            ? '#38BDF8'
            : floatLabel && floatLabel.includes('液冷')
              ? '#F0ABFC'
              : floatLabel
                ? '#FDE047'
                : isCrit
                  ? '#FDE047'
                  : '#E2E8F0',
        size: floatLabel ? 16.5 : isCrit ? 14.5 : 11.5,
        crit: isBig,
        life: isBig ? 0.62 : 0.44,
        maxLife: isBig ? 0.62 : 0.44,
      });
    }
  }

  if (e.hp <= 0) {
    e.dead = true;
    eng.kills += 1;
    eng.killPickupCounter += 1;
    // 403 Firewall Shield Generator Relic: every 35/26/20 kills auto-refreshes +1 shield!
    if ((eng.shieldGenLv || 0) > 0) {
      const maxS = eng._getMaxShields();
      if (maxS > 0 && (eng.shieldCount || 0) < maxS) {
        eng.shieldKillProgress += e.isBoss ? 8 : e.isElite ? 3 : 1;
        if (eng.shieldKillProgress >= eng._getShieldKillReq()) {
          eng.shieldKillProgress = 0;
          eng._grantShield(1, '防火墙续盾 +1', '#22D3EE');
        }
      }
    }
    eng.combo += 1;
    eng.comboTimer = 3.2;
    eng.comboPop = 1;
    if (eng.combo >= 36 && eng.feverCooldown <= 0 && eng.feverTimer <= 0) {
      eng._activateFever(5.2, '36 连击达成 · 算力超频暴走！');
    }

    const inLateBand = eng.wave >= 10 && eng.wave <= 15;
    const eliteDropChance = inLateBand ? 0.45 : eng.wave >= 4 ? 0.65 : 0.58;
    const killThreshold = inLateBand ? 34 : eng.wave >= 4 ? 22 : 30;
    if (e.isElite && Math.random() < eliteDropChance) {
      eng._spawnPickup(e.x, e.y);
    } else if (eng.killPickupCounter >= killThreshold) {
      eng.killPickupCounter = 0;
      eng._spawnPickup(e.x, e.y);
    }

    const comboMult = eng.combo >= 25 ? 1.6 : eng.combo >= 12 ? 1.25 : 1;
    eng.score += Math.round((e.score || 50) * comboMult * (eng.diff?.scoreMult || 1));
    eng._addUltCharge(e.isBoss ? 14 : e.isElite ? 2.4 : 0.48);
    audio.kill(e.isBoss || e.isElite, eng.combo);

    // Satisfying Kill Pop Ring + Directional Burst!
    eng._pushEffect({
      type: 'shockwave',
      x: e.x,
      y: e.y,
      maxR: e.isBoss ? 155 : e.isElite ? 76 : 40,
      color: e.isBoss || e.isElite ? '#FDE047' : e.color || '#38BDF8',
      color2: '#FEF08A',
      life: e.isBoss ? 0.48 : e.isElite ? 0.32 : 0.22,
      maxLife: e.isBoss ? 0.48 : e.isElite ? 0.32 : 0.22,
    });

    // Death mechanics for special mobs!
    if (!e.isBoss) {
      if (
        e.kind === 'hallucination' &&
        !e.isMini &&
        (e.isElite || Math.random() < 0.26) &&
        eng.enemies.length < 48
      ) {
        for (const ox of [-16, 16]) {
          const prevLen = eng.enemies.length;
          const ret = eng._spawnEnemy('hallucination', true, false) as unknown as
            | BattleEntity
            | undefined;
          const sub =
            ret ?? (eng.enemies.length > prevLen ? eng.enemies[eng.enemies.length - 1] : null);
          if (sub) {
            sub.entering = false;
            sub.x = Math.max(20, Math.min(eng.w - 20, e.x + ox));
            sub.y = e.y;
            sub.r = 12;
            sub.hp = Math.max(16, Math.round(e.maxHp * 0.36));
            sub.maxHp = sub.hp;
            sub.exp = 2;
            sub.spd = e.spd * 1.2;
            sub.isMini = true;
          }
        }
      } else if (e.kind === 'oom' && e.chillTimer <= 0 && eng.enemyBullets.length < 44) {
        for (let k = 0; k < 4; k++) {
          const a = (Math.PI / 2) * k + Math.PI / 4;
          eng.enemyBullets.push({
            x: e.x,
            y: e.y,
            vx: Math.cos(a) * 145,
            vy: Math.sin(a) * 145,
            r: 5.5,
            color: '#FB7185',
            dmg: 10,
            life: 3.4,
            source: 'OOM 爆显存四向余烬',
          });
        }
      } else if (e.kind === 'gradient' && eng.enemyBullets.length < 48) {
        for (let k = 0; k < 8; k++) {
          const a = (Math.PI * 2 * k) / 8;
          eng.enemyBullets.push({
            x: e.x,
            y: e.y,
            vx: Math.cos(a) * 125,
            vy: Math.sin(a) * 125,
            r: 5.5,
            color: '#E879F9',
            dmg: 10,
            life: 4.4,
            source: '梯度爆炸 8向环形弹幕',
          });
        }
      } else if (e.kind === 'cache') {
        eng._spawnPickup(e.x, e.y, eng.wave >= 3 && Math.random() < 0.45 ? 'chest' : null);
        // Scheme C In-run Gacha Link: Cache Mimic can drop a real Gacha Ticket (up to 2/run)!
        if (eng.gachaTicketsFound < 2 && Math.random() < 0.62) {
          eng._spawnPickup(Math.max(34, Math.min(eng.w - 34, e.x + 24)), e.y - 10, 'ticket');
        }
        if ((eng.loadout?.cacheBonusTokens ?? 0) > 0) {
          const bonusTokens = eng.loadout!.cacheBonusTokens;
          eng.bonusGachaTokens += bonusTokens;
          if (eng.floats.length < MAX_FLOATS) {
            eng.floats.push({
              x: e.x,
              y: e.y - 24,
              text: `+${bonusTokens} 算力`,
              color: '#FACC15',
              size: 12,
              crit: true,
              life: 0.85,
              maxLife: 0.85,
            });
          }
          if (eng.loadout?.assist?.id === 'skin_fortune') {
            eng._triggerAssistBark(eng.loadout.assist.card.bark ?? '', '#EAB308');
          }
        }
        eng._spawnBurst(e.x, e.y, '#FBBF24', 18, true);
      }
    }

    // Assist: Llama Open-Source Knight grants bonus Ult charge on Elite / Boss kills
    if ((e.isBoss || e.isElite) && eng.loadout?.assist?.id === 'assist_llama') {
      const gain = eng.loadout.assist.params?.eliteUlt || 6;
      eng._addUltCharge(gain, true);
      if (e.isBoss) eng._triggerAssistBark(eng.loadout.assist.card.bark ?? '', '#60A5FA');
    }

    if (e.isBoss) {
      eng.bossesSlain += 1;
      if (e.sprite) eng.defeatedBossSprites.add(e.sprite);
      eng.activeBoss = null;
      eng._addShake(14, true, 0, -1);
      eng._addHitstop(0.04, true);
      eng.screenFlash = 0.32;
      eng.screenFlashColor = '#FDE047';
      eng._spawnBurst(e.x, e.y, '#FDE047', 34, true);
      eng._spawnPickup(e.x, e.y, 'magnet');
      if (eng.wave >= 9 && (eng.shieldCount || 0) < eng._getMaxShields()) {
        const bossShieldChance = eng.wave >= 10 && eng.wave <= 15 && !e.major ? 0.4 : 1.0;
        if (Math.random() < bossShieldChance) {
          eng._spawnPickup(Math.max(36, Math.min(eng.w - 36, e.x + 28)), e.y - 8, 'shield');
        }
      }
      for (let g = 0; g < 10; g++) {
        eng.gems.push({
          x: e.x + (Math.random() - 0.5) * 56,
          y: e.y + (Math.random() - 0.5) * 34,
          vx: (Math.random() - 0.5) * 130,
          vy: -70 - Math.random() * 70,
          val: 7,
          magnet: true,
        });
      }
    } else {
      if (e.isElite) eng._addShake(6.5, false);
      eng._spawnBurst(
        e.x,
        e.y,
        e.isElite ? '#FDE047' : e.color || '#38BDF8',
        e.isElite ? 22 : 12,
        true,
      );
      const gemCount = e.isElite ? 2 : 1;
      const perGemExp = Math.max(
        1,
        Math.round(((e.exp || 6) / gemCount) * (eng.diff?.expMult || 1)),
      );
      for (let g = 0; g < gemCount; g++) {
        if (eng.gems.length < 150) {
          eng.gems.push({
            x: e.x + (Math.random() - 0.5) * 16,
            y: e.y,
            vx: (Math.random() - 0.5) * 52,
            vy: -32,
            val: perGemExp,
            magnet: false,
          });
        }
      }
    }
  }

  void color;
}

export function damageBarrier(
  eng: BattleEngineHost,
  amount: number,
  source = '敌方突破算力防线',
  baseIFrames = 0,
): void {
  if (eng.defeatSeq || eng.victorySeq) return;
  const player = eng.player;

  // Assist: Claude "Polite Refusal Shield" blocks 1 full hit & clears nearby bullets!
  if (player && eng.loadout?.assist?.id === 'assist_claude' && eng.assistShieldReady) {
    eng.assistShieldReady = false;
    eng.assistShieldCd = eng.loadout.assist.params?.shieldCd || 18;
    const clearR = eng.loadout.assist.params?.clearR || 115;
    player.iFrames = Math.max(player.iFrames, 0.85, baseIFrames);
    for (let i = eng.enemyBullets.length - 1; i >= 0; i--) {
      const b = eng.enemyBullets[i];
      if (Math.hypot(b.x - player.x, b.y - player.y) <= clearR) {
        eng._spawnBurst(b.x, b.y, '#EA580C', 3, true);
        eng.enemyBullets.splice(i, 1);
      }
    }
    eng._pushEffect({
      type: 'shockwave',
      x: player.x,
      y: player.y,
      maxR: clearR,
      color: '#EA580C',
      color2: '#FDE047',
      life: 0.36,
      maxLife: 0.36,
    });
    audio.pickup();
    eng._triggerAssistBark(eng.loadout.assist.card.bark ?? '', '#EA580C');
    return;
  }

  // Wave 9+ General Computing Shield Matrix (internal cooldown prevents laser face-tanking!)
  if (player && (eng.shieldCount || 0) > 0 && (eng.shieldProcCd || 0) <= 0) {
    eng.shieldCount -= 1;
    eng.shieldProcCd = eng.diffKey === 'nightmare' ? 5.2 : 4.2;
    player.iFrames = Math.max(player.iFrames, eng.diffKey === 'nightmare' ? 0.55 : 0.62, baseIFrames);
    const clearR = 95;
    for (let i = eng.enemyBullets.length - 1; i >= 0; i--) {
      const b = eng.enemyBullets[i];
      if (Math.hypot(b.x - player.x, b.y - player.y) <= clearR) {
        eng._spawnBurst(b.x, b.y, '#38BDF8', 3, true);
        eng.enemyBullets.splice(i, 1);
      }
    }
    eng._pushEffect({
      type: 'shockwave',
      x: player.x,
      y: player.y,
      maxR: clearR,
      color: '#22D3EE',
      color2: '#E0F2FE',
      life: 0.34,
      maxLife: 0.34,
    });
    if (eng.floats.length < MAX_FLOATS) {
      eng.floats.push({
        x: player.x,
        y: player.y - 34,
        text: `护盾抵挡! (余 ${eng.shieldCount})`,
        color: '#7DD3FC',
        size: 13.5,
        crit: true,
        life: 0.8,
        maxLife: 0.8,
      });
    }
    eng._addShake(3.2, false, 0, 1);
    audio.pickup();
    return;
  }

  const dmgReduce = eng.loadout?.dmgReduce || 0;
  const dmg = Math.max(1, Math.round(amount * (eng.diff?.dmgMult || 1) * (1 - dmgReduce)));
  eng.barrierHp = Math.max(0, eng.barrierHp - dmg);
  eng.barrierFlash = 1;
  eng.lastHitSource = source;
  eng.combo = 0;
  eng._addShake(5.5, true, 0, 1);
  audio.damage();

  if (player) {
    const iFrameAdd = eng.loadout?.iFrameAdd || 0;
    if (baseIFrames > 0) {
      player.iFrames = Math.max(player.iFrames, baseIFrames + iFrameAdd);
    } else if (iFrameAdd > 0) {
      player.iFrames = Math.max(player.iFrames, 0.42 + iFrameAdd);
    }
  }

  // Assist: Busy Daughter 429 Bullet Clear Wave on hit
  if (player && eng.loadout?.assist?.id === 'skin_busy') {
    const clearR = eng.loadout.assist.params?.clearR || 130;
    for (let i = eng.enemyBullets.length - 1; i >= 0; i--) {
      const b = eng.enemyBullets[i];
      if (Math.hypot(b.x - player.x, b.y - player.y) <= clearR) {
        eng._spawnBurst(b.x, b.y, '#38BDF8', 2, false);
        eng.enemyBullets.splice(i, 1);
      }
    }
    eng._pushEffect({
      type: 'shockwave',
      x: player.x,
      y: player.y,
      maxR: clearR,
      color: '#FDE047',
      color2: '#38BDF8',
      life: 0.32,
      maxLife: 0.32,
    });
    eng._triggerAssistBark(eng.loadout.assist.card.bark ?? '', '#FDE047');
  } else if (eng.loadout?.assist?.id === 'assist_grok') {
    eng._fireAssistHomingBolts(
      eng.loadout.assist.params?.counterCount || 6,
      '#EAB308',
      Math.round(28 + eng.wave * 10),
    );
    eng._triggerAssistBark(eng.loadout.assist.card.bark ?? '', '#EAB308');
  }

  if (eng.barrierHp <= 0) {
    eng.paused = false;
    eng._clearActiveInputs();
    eng.defeatSeq = { elapsed: 0 };
    eng.timeScale = 0.16;
    eng.screenFlash = 0.4;
    eng.screenFlashColor = '#F43F5E';
    audio.setBgmMode('silent');
    audio.defeat();
    eng.cb.onDefeatImpact?.();
  }
}

export function gainExp(eng: BattleEngineHost, val: number): void {
  if (eng.defeatSeq || eng.victorySeq) return;
  audio.gem();
  const expGain = val * (1 + (eng.loadout?.expAdd || 0));
  eng.exp += expGain;
  if (eng.exp >= eng.expNext && !eng.paused) {
    eng.exp -= eng.expNext;
    const prevTier = eng.formTier;
    eng.level += 1;
    if ((eng.loadout?.levelHeal ?? 0) > 0) {
      eng.barrierHp = Math.min(eng.barrierMaxHp, eng.barrierHp + eng.loadout!.levelHeal);
    }
    // Balanced 15-wave leveling curve (130 -> 208 -> 302 -> 414 -> 549...) — steady pace without popup spam
    eng.expNext = Math.round(eng.expNext * 1.2 + 52);
    const curForm = eng.getForm();
    const nextForm = getNextEvolutionForm(eng.level);
    let evolution: EvolutionFormDef | null = null;
    if (curForm.tier > prevTier) {
      eng.formTier = curForm.tier;
      eng.pendingEvoBurst = curForm.tier;
      evolution = curForm;
    }
    if (eng.cb.shouldAutoConvertUpgrade?.({ isChest: false, evolution })) {
      if (evolution) {
        eng.pendingEvoBurst = 0;
        eng._triggerEvolutionBurst(evolution.tier);
      }
      (eng as BattleEngineHost & OverflowSupplyCapable).applyOverflowSupply?.('满星升级转化');
    } else {
      eng.paused = true;
      eng._clearActiveInputs();
      audio.setBgmMuffled(true);
      if (evolution) audio.evolve?.(evolution.tier);
      else audio.levelUp();
      const reason = evolution
        ? `形态进化 LV.${eng.level} · ${evolution.title}`
        : `算力升级 LV.${eng.level} · 选择新词条或圣遗物`;
      eng.cb.onLevelUp?.({ reason, bonusSlot: false, evolution, nextForm, level: eng.level });
    }
  }
}

export function spawnBurst(
  eng: BattleEngineHost,
  x: number,
  y: number,
  color: string,
  count = 6,
  streaks = false,
): void {
  for (let i = 0; i < count; i++) {
    if (eng.particles.length >= MAX_PARTICLES) break;
    const a = Math.random() * Math.PI * 2;
    const spd = (streaks ? 148 : 72) + Math.random() * 145;
    eng.particles.push({
      x,
      y,
      vx: Math.cos(a) * spd,
      vy: Math.sin(a) * spd,
      r: streaks ? 3.2 : 2.6,
      color,
      streak: streaks,
      life: 0.22 + Math.random() * 0.22,
      maxLife: 0.42,
    });
  }
}

void EVOLUTION_FORMS;
void getEvolutionForm;
