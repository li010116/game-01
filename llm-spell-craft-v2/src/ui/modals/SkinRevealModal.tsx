import React, { useCallback, useEffect, useRef, useState } from 'react';
import { renderRevealPoster } from '@/canvas/RevealPosterRenderer';
import { PULL_COST, RARITY_META, SKIN_TO_CARD_ID, getGachaCard } from '@/data/gacha';
import { getSkinDef, normalizeSkinId } from '@/data/skins';
import { audio } from '@/services/audio/AudioEngine';
import { toySDK, type VerifyCreatorTasksResult } from '@/services/platform/ToySdkAdapter';
import { battleController } from '@/store/battleController';
import { useGameStore, type RewardThanksPayload } from '@/store/gameStore';
import type { SkinId } from '@/types';
import { ArtImage } from '@/ui/common/ArtImage';

type RewardThanksInput = RewardThanksPayload & {
  amountText?: string;
  tokenText?: string;
};

type MemeSkinId = 'ascend' | 'rheostat' | 'fortune' | 'ptx' | 'quant' | 'busy';

interface MemeSkinMeta {
  lockedTab: string;
  unlockedTab: string;
  lockedDesc: string;
  unlockedDesc: string;
  perks: string[];
}

const MEME_SKIN_ORDER: MemeSkinId[] = ['ascend', 'rheostat', 'fortune', 'ptx', 'quant', 'busy'];

const MEME_SKIN_INFO: Record<MemeSkinId, MemeSkinMeta> = {
  ascend: {
    lockedTab: '黑影嘉宾 06',
    unlockedTab: '梁圣抱 950',
    lockedDesc: '黑影里这位手里抱着的硬核装备有点眼熟…去 UP 主视频置顶评论里翻翻暗号，或者点关注直接掀开！',
    unlockedDesc: '怀抱神秘 950 算力卡参战，走位自带红金过载火花！',
    perks: ['红金显卡超频粒子', '算力爆裂环', '专属大招称号'],
  },
  rheostat: {
    lockedTab: '黑影嘉宾 07',
    unlockedTab: '梁圣变阻器',
    lockedDesc: '黑影里这位手上的物理调参神器有点眼熟…去 UP 主视频置顶评论里翻翻暗号，或者点关注直接掀开！',
    unlockedDesc: '物理滑动变阻器调参拉满，施法自带青金电弧！',
    perks: ['滑动变阻电弧拖尾', '高频电弧虚线环', '专属大招称号'],
  },
  fortune: {
    lockedTab: '黑影嘉宾 08',
    unlockedTab: '赛博半仙',
    lockedDesc: '黑影里这位戴着墨镜掐指一算的大师是谁…输入视频暗号或关注 UP 主即可掀开！',
    unlockedDesc: '玄黑道袍配八卦罗盘，走位掉落太极鎏金符文！',
    perks: ['太极八卦符文粒子', '乾坤罗盘光环', '赛博算命台词'],
  },
  ptx: {
    lockedTab: '黑影嘉宾 09',
    unlockedTab: '梁圣PTX',
    lockedDesc: '黑影里有人在拿电烙铁焊显卡…输入视频暗号或关注 UP 主即可掀开！',
    unlockedDesc: '绕过 CUDA 手搓 PTX 汇编，走位爆出炽橙电焊火星！',
    perks: ['PTX 电焊火星粒子', 'H800 过载电弧', '专属大招称号'],
  },
  quant: {
    lockedTab: '黑影嘉宾 10',
    unlockedTab: '557量化',
    lockedDesc: '黑影里这位披着全息 K 线披风的大佬是谁…输入视频暗号或关注 UP 主即可掀开！',
    unlockedDesc: '557 万造价打出满血算力，走位掉落翡翠鎏金筹码！',
    perks: ['翡翠鎏金 K 线粒子', '557万算力光环', '专属大招称号'],
  },
  busy: {
    lockedTab: '黑影嘉宾 11',
    unlockedTab: '服务器繁忙',
    lockedDesc: '黑影里这位端着冰美式、头顶转圈的摸鱼少女是谁…输入视频暗号或关注 UP 主即可掀开！',
    unlockedDesc: '死鱼眼配 429 警示重锤，施法自带摸鱼气泡与加载火花！',
    perks: ['警示黄加载火花', '摸鱼死鱼眼重锤', '专属大招称号'],
  },
};

function isMemeSkin(id: SkinId): id is MemeSkinId {
  return id in MEME_SKIN_INFO;
}

function canSilentProbeCreatorTasks(): boolean {
  if (toySDK.isMock) return false;
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent || '' : '';
  const isBiliApp =
    /BiliApp|Bilibili|BiliComic|mobi_app\//i.test(ua) ||
    Boolean(window.biliBridge || window.BiliJsBridge || window.biliApp);
  const isMobileUA = /Android|iPhone|iPad|iPod|Mobile/i.test(ua);
  return isBiliApp || !isMobileUA;
}

export const SkinRevealModal: React.FC = () => {
  const open = useGameStore((s) => s.skinRevealOpen);
  const targetRaw = useGameStore((s) => s.skinRevealTarget);
  const setSkinRevealTarget = useGameStore((s) => s.setSkinRevealTarget);
  const closeModal = useGameStore((s) => s.closeModal);
  const selectSkin = useGameStore((s) => s.selectSkin);
  const bumpSaveRev = useGameStore((s) => s.bumpSaveRev);
  const openRewardThanks = useGameStore((s) => s.openRewardThanks);
  const openGacha = useGameStore((s) => s.openGacha);
  const showToast = useGameStore((s) => s.showToast);
  const saveRev = useGameStore((s) => s.saveRev);

  const [codeInput, setCodeInput] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [verifyNote, setVerifyNote] = useState<{ text: string; tone: '' | 'ok' | 'warn' } | null>(null);
  const [pulseFollow, setPulseFollow] = useState(false);
  const [pulseTriple, setPulseTriple] = useState(false);
  const [promoTick, setPromoTick] = useState(0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const verifyInFlightRef = useRef(false);
  const pendingVerifyRef = useRef<{ kind: 'follow' | 'triple'; startedAt: number } | null>(null);
  const lastAutoVerifyRef = useRef(0);

  const activeSkin: MemeSkinId = isMemeSkin(targetRaw) ? targetRaw : 'ascend';
  const unlocked = toySDK.isSkinUnlocked(activeSkin);

  const triggerCelebration = useCallback(
    (opts: {
      follow?: boolean;
      triple?: boolean;
      followAlready?: boolean;
      tripleAlready?: boolean;
      authorFollowOnly?: boolean;
      authorSelfPass?: boolean;
    }) => {
      const bothNow = Boolean(opts.follow && opts.triple);
      const allComplete = Boolean((opts.follow || opts.followAlready) && (opts.triple || opts.tripleAlready));
      const pulls = bothNow ? 50 : 25;
      const tokens = bothNow ? '8,000' : '4,000';

      battleController.fireConfetti(bothNow ? 'mega' : 'big');

      if (opts.follow) {
        setPulseFollow(true);
        window.setTimeout(() => setPulseFollow(false), 1150);
      }
      if (opts.triple) {
        setPulseTriple(true);
        window.setTimeout(() => setPulseTriple(false), 1150);
      }

      const kicker = allComplete
        ? '50 PULLS COMPLETE // 稳出 UR 保底'
        : 'DEEPWHALE GIFT // 联动福利已到账';

      let title = '感谢关注 UP 主！';
      if (bothNow) {
        title = '关注 + 一键三连全部达成！';
      } else if (opts.follow) {
        title = opts.authorFollowOnly ? '作者本人自测通行！' : '感谢关注 UP 主！';
      } else {
        title = opts.authorSelfPass ? '作者自测通行 · 三连礼已领！' : '感谢指定视频一键三连！';
      }

      let desc = '小鲸鱼已把算力搬进炼丹池，快去把限定 UR 抱回家吧～';
      if (bothNow || allComplete) {
        desc = '50 抽联动大礼已全部收入囊中！小鲸鱼已备好炼丹池，快去把限定皮肤和 UR 抱回家吧～';
      } else if (opts.follow) {
        desc = '小鲸鱼已把 25 抽算力搬进炼丹池！再去指定视频一键三连，还能再领 25 抽凑齐 50 抽 UR 保底哦～';
      } else {
        desc = opts.authorSelfPass
          ? '已识别作者身份（B站无法给自己投币），25 抽算力已发放！关注 UP 主还能再拿 25 抽哦～'
          : '三连大恩无以为报！25 抽算力已送达，点个关注还能再领 25 抽凑齐 50 抽 UR 保底哦～';
      }

      const thanksPayload: RewardThanksInput = {
        kicker,
        amountText: `+${pulls} 抽`,
        tokenText: `+${tokens} 算力已入账`,
        title,
        desc,
        goGacha: true,
      };
      openRewardThanks(thanksPayload);
    },
    [openRewardThanks]
  );

  const runCreatorTaskVerify = useCallback(
    async ({ source = 'manual', autoClaim = true }: { source?: 'manual' | 'return' | 'silent'; autoClaim?: boolean } = {}): Promise<VerifyCreatorTasksResult | null> => {
      if (verifyInFlightRef.current) return null;
      verifyInFlightRef.current = true;
      if (source === 'manual') setVerifying(true);
      try {
        const res = await toySDK.verifyCreatorTasks({ autoClaim });
        const { follow, triple } = res;

        if (pendingVerifyRef.current) {
          if (pendingVerifyRef.current.kind === 'follow' && (follow.claimed || follow.ok)) {
            pendingVerifyRef.current = null;
          } else if (pendingVerifyRef.current.kind === 'triple' && (triple.claimed || triple.ok)) {
            pendingVerifyRef.current = null;
          }
        }

        if (follow.newlyClaimed || triple.newlyClaimed) {
          bumpSaveRev();
        }
        setPromoTick((n) => n + 1);

        if (source === 'silent') return res;

        if (follow.newlyClaimed && triple.newlyClaimed) {
          audio.gachaReveal('UR');
          setVerifyNote(null);
          triggerCelebration({ follow: true, triple: true });
          return res;
        }
        if (follow.newlyClaimed) {
          audio.gachaReveal('UR');
          setVerifyNote(null);
          triggerCelebration({
            follow: true,
            tripleAlready: Boolean(triple.claimed),
            authorFollowOnly: Boolean(follow.isAuthor && !follow.isFollowing),
          });
          return res;
        }
        if (triple.newlyClaimed) {
          audio.gachaReveal('UR');
          setVerifyNote(null);
          triggerCelebration({
            triple: true,
            followAlready: Boolean(follow.claimed),
            authorSelfPass: Boolean(triple.authorSelfPass),
          });
          return res;
        }

        if (follow.claimed && triple.claimed) {
          setVerifyNote(null);
          if (source === 'manual') {
            showToast('50 抽联动福利已全部入账，快去炼丹池开抽吧！', 2400);
          }
          return res;
        }

        const stSet = new Set([follow.status, triple.status]);
        if (stSet.has('unauthorized')) {
          setVerifyNote({ text: '请先登录 B 站账号后再检测领取哦～', tone: 'warn' });
          showToast('请先登录 B 站账号后再检测领取 50 抽福利哦～', 2800);
          return res;
        }
        if (stSet.has('unsupported')) {
          setVerifyNote({
            text: '当前环境不支持自动核验，请在 B 站 App 或 B 站网页打开后领取',
            tone: 'warn',
          });
          if (source === 'manual') {
            showToast('请在 B 站 App 或 B 站网页端打开本页即可自动核验领取～', 2800);
          }
          return res;
        }
        if (stSet.has('unavailable')) {
          setVerifyNote({ text: 'B 站核验接口暂时繁忙，请稍后再点刷新重试', tone: 'warn' });
          if (source === 'manual') {
            showToast('检测服务暂时繁忙，请稍后再点「刷新检测状态」重试～', 2500);
          }
          return res;
        }

        if (!triple.claimed && triple.status === 'ok') {
          const missing: string[] = [];
          if (!triple.liked) missing.push('点赞');
          if (!triple.coined) missing.push('投币');
          if (!triple.favorited) missing.push('收藏');
          if (missing.length > 0 && missing.length < 3) {
            const msg = `视频三连还差「${missing.join(' + ')}」，补齐后切回即领 25 抽！`;
            setVerifyNote({ text: msg, tone: 'warn' });
            showToast(msg, 2800);
            return res;
          }
        }

        if (source === 'manual' || source === 'return') {
          const msg = toySDK.isMock
            ? '本地调试模式：先点击上方跳转按钮，再回来点「刷新检测状态」即可体验领奖～'
            : '暂未检测到新的关注或完整三连，请先点击上方按钮去 B 站完成后切回～';
          setVerifyNote({ text: msg, tone: 'warn' });
          showToast(msg, 2600);
        }
        return res;
      } finally {
        verifyInFlightRef.current = false;
        setVerifying(false);
      }
    },
    [bumpSaveRev, showToast, triggerCelebration]
  );

  // Silent probe on modal open
  useEffect(() => {
    if (!open) return;
    setCodeInput('');
    setVerifyNote(null);
    const g = toySDK.getGacha();
    if ((!g.claimedGifts?.follow || !g.claimedGifts?.triple) && canSilentProbeCreatorTasks()) {
      void runCreatorTaskVerify({ source: 'silent', autoClaim: false });
    }
  }, [open, runCreatorTaskVerify]);

  // Auto-verify when user returns from Bilibili space/video
  useEffect(() => {
    if (!open) return;
    let returnTimer: number | null = null;
    const handleReturn = () => {
      const pending = pendingVerifyRef.current;
      if (!pending) return;
      if (Date.now() - pending.startedAt > 10 * 60 * 1000) {
        pendingVerifyRef.current = null;
        return;
      }
      if (Date.now() - lastAutoVerifyRef.current < 1400) return;
      lastAutoVerifyRef.current = Date.now();
      if (returnTimer !== null) {
        window.clearTimeout(returnTimer);
      }
      returnTimer = window.setTimeout(() => {
        returnTimer = null;
        if (document.visibilityState === 'hidden') return;
        void runCreatorTaskVerify({ source: 'return', autoClaim: true });
      }, 450);
    };
    const onVisibility = () => {
      if (document.visibilityState === 'visible') handleReturn();
    };
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('focus', handleReturn);
    return () => {
      if (returnTimer !== null) {
        window.clearTimeout(returnTimer);
        returnTimer = null;
      }
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('focus', handleReturn);
    };
  }, [open, runCreatorTaskVerify]);

  // Render canvas poster whenever skin or unlock state changes
  useEffect(() => {
    if (!open) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    let cancelled = false;
    const raf = window.requestAnimationFrame(() => {
      if (cancelled || !canvasRef.current) return;
      void renderRevealPoster(canvasRef.current, activeSkin, { locked: !unlocked });
    });
    return () => {
      cancelled = true;
      window.cancelAnimationFrame(raf);
    };
  }, [open, activeSkin, unlocked, saveRev]);

  if (!open) return null;

  // Depend on saveRev & promoTick for fresh SDK state
  void saveRev;
  void promoTick;

  const sk = getSkinDef(activeSkin);
  const info = MEME_SKIN_INFO[activeSkin];
  const gacha = toySDK.getGacha();
  const cardId = SKIN_TO_CARD_ID[activeSkin];
  const cardDef = cardId ? getGachaCard(cardId) : null;
  const rar = cardDef ? RARITY_META[cardDef.rarity] : null;
  const claimedCodeCount = Array.isArray(gacha.claimedCodes) ? gacha.claimedCodes.length : 0;
  const hasFirstCode = Boolean(gacha.claimedGifts?.code || claimedCodeCount > 0);

  const followClaimed = Boolean(gacha.claimedGifts?.follow);
  const tripleClaimed = Boolean(gacha.claimedGifts?.triple);
  const st = toySDK.getCreatorPromoState();
  const cfg = toySDK.getCreatorPromoConfig();

  const followReady = !followClaimed && (st.isFollowing || st.isAuthor);
  const tripleReady = !tripleClaimed && (st.isTriple || (st.isAuthor && (st.liked || st.favorited)));

  let followLabel = '待检测';
  let followCls = '';
  if (followClaimed) {
    followLabel = '已领取 ✓';
    followCls = 'ok';
  } else if (followReady) {
    followLabel = st.isAuthor && !st.isFollowing ? '作者本人 ✓' : '已关注 ✓';
    followCls = 'ok';
  } else if (st.followStatus === 'unauthorized') {
    followLabel = '需登录 B站';
    followCls = 'warn';
  } else if (st.followStatus === 'unsupported') {
    followLabel = '需在 B站 打开';
    followCls = 'warn';
  } else if (st.checked && st.followStatus === 'ok') {
    followLabel = '未关注';
    followCls = 'warn';
  }

  let tripleLabel = '待检测';
  let tripleCls = '';
  if (tripleClaimed) {
    tripleLabel = '已领取 ✓';
    tripleCls = 'ok';
  } else if (tripleReady) {
    tripleLabel = st.isTriple ? '已三连 ✓' : '作者自测 ✓';
    tripleCls = 'ok';
  } else if (st.tripleStatus === 'unauthorized') {
    tripleLabel = '需登录 B站';
    tripleCls = 'warn';
  } else if (st.tripleStatus === 'unsupported') {
    tripleLabel = '需在 B站 打开';
    tripleCls = 'warn';
  } else if (st.checked && st.tripleStatus === 'ok') {
    const doneN = (st.liked ? 1 : 0) + (st.coined ? 1 : 0) + (st.favorited ? 1 : 0);
    tripleLabel = doneN > 0 ? `进度 ${doneN}/3` : '未三连';
    tripleCls = 'warn';
  }

  const likeOn = tripleClaimed || st.liked;
  const coinOn = tripleClaimed || st.coined;
  const favOn = tripleClaimed || st.favorited;

  let resolvedNote = verifyNote;
  if (!resolvedNote) {
    if (followClaimed && tripleClaimed) {
      resolvedNote = { text: '关注 + 视频一键三连共 50 抽已全部到账，快去炼丹池开抽吧！', tone: 'ok' };
    } else if (pendingVerifyRef.current) {
      resolvedNote = {
        text:
          pendingVerifyRef.current.kind === 'triple'
            ? `正在等待从指定视频 (${cfg.targetVideoBvid || '最新视频'}) 切回自动核验…`
            : '正在等待从 UP 主主页切回自动核验…',
        tone: 'warn',
      };
    } else {
      resolvedNote = { text: '跳转完成关注或三连后，切回本页将自动核验发奖', tone: '' };
    }
  }

  const badgePills = !unlocked
    ? [
        rar ? `${rar.label} 开源整活池 UP` : '炼丹池抽取',
        rar ? `粉尘黑市 ${rar.exchangeCost}粉直换` : '粉尘可换',
        '解锁皮肤+助战',
      ]
    : info.perks;

  const descText = !unlocked
    ? `${info.lockedDesc.split('…')[0]}…可在「开源整活 UP 池」抽取或粉尘黑市直接兑换！下方完成关注 UP 主 + 指定视频一键三连合计送 50 抽（稳出 UR）。`
    : info.unlockedDesc;

  const handleClose = () => {
    audio.uiClick();
    closeModal('skinReveal');
  };

  const handleFollowClick = () => {
    audio.uiClick();
    const g = toySDK.getGacha();
    if (g.claimedGifts?.follow) {
      showToast('关注 UP 主 25 抽福利已入账，快去炼丹池开抽吧！', 2200);
      return;
    }
    const curSt = toySDK.getCreatorPromoState();
    if (curSt.isFollowing || curSt.isAuthor) {
      const grant = toySDK.claimFollowGift();
      if (grant?.ok) {
        audio.gachaReveal('UR');
        bumpSaveRev();
        setPromoTick((n) => n + 1);
        triggerCelebration({
          follow: true,
          tripleAlready: Boolean(toySDK.getGacha().claimedGifts?.triple),
          authorFollowOnly: Boolean(curSt.isAuthor && !curSt.isFollowing),
        });
      }
      return;
    }
    // Must invoke toy.navigate synchronously within click gesture!
    const nav = toySDK.openAuthorSpace();
    pendingVerifyRef.current = { kind: 'follow', startedAt: Date.now() };
    setVerifyNote(null);
    setPromoTick((n) => n + 1);
    if (nav.ok) {
      showToast('已跳转 UP 主主页，关注后切回本页将自动核验领 25 抽！', 2800);
    } else {
      showToast('跳转未能拉起，请在 B 站关注作者后点击「刷新检测状态」领奖～', 2800);
    }
  };

  const handleTripleClick = () => {
    audio.uiClick();
    const g = toySDK.getGacha();
    if (g.claimedGifts?.triple) {
      showToast('视频一键三连 25 抽福利已入账，快去炼丹池开抽吧！', 2200);
      return;
    }
    const curSt = toySDK.getCreatorPromoState();
    if (curSt.isTriple || (curSt.isAuthor && (curSt.liked || curSt.favorited))) {
      const grant = toySDK.claimTripleGift();
      if (grant?.ok) {
        audio.gachaReveal('UR');
        bumpSaveRev();
        setPromoTick((n) => n + 1);
        triggerCelebration({
          triple: true,
          followAlready: Boolean(toySDK.getGacha().claimedGifts?.follow),
          authorSelfPass: Boolean(!curSt.isTriple && curSt.isAuthor),
        });
      }
      return;
    }
    // Must invoke toy.navigate synchronously within click gesture!
    const nav = toySDK.openTargetVideo();
    pendingVerifyRef.current = { kind: 'triple', startedAt: Date.now() };
    setVerifyNote(null);
    setPromoTick((n) => n + 1);
    if (nav.ok) {
      showToast(`已跳转指定视频 (${nav.bvid || cfg.targetVideoBvid})，完成点赞+投币+收藏后切回自动领 25 抽！`, 3000);
    } else {
      showToast('跳转未能拉起，请给指定视频三连后点击「刷新检测状态」领奖～', 2800);
    }
  };

  const handleRedeemCode = () => {
    audio.uiClick();
    const res = toySDK.redeemMemeCode(codeInput);
    if (res.ok) {
      setCodeInput('');
      bumpSaveRev();
      setPromoTick((n) => n + 1);
      if ('isDemo' in res) {
        audio.gachaReveal('UR');
        battleController.fireConfetti('big');
        const demoPulls = Math.round(res.tokens / PULL_COST) + res.tickets;
        showToast(
          `畅玩演示包生效！+${res.tokens.toLocaleString()} 算力 · +${res.tickets} 券 · +${res.shards} 粉尘`,
          3000
        );
        const demoPayload: RewardThanksInput = {
          kicker: 'DEMO PACK // 畅玩演示礼包已到账',
          amountText: `+${demoPulls} 抽`,
          tokenText: `+${res.tokens.toLocaleString()} 算力 · +${res.tickets} 券已入账`,
          title: '畅玩演示礼包已到账！',
          desc: `已入账 ${res.tokens.toLocaleString()} 算力晶石、${res.tickets} 张抽卡券与 ${res.shards} 粉尘，快去炼丹池爽抽吧～`,
          goGacha: true,
        };
        openRewardThanks(demoPayload);
      } else {
        audio.gachaTicket();
        battleController.fireConfetti('big');
        const pulls = Math.round(res.tokens / PULL_COST);
        showToast(
          `暗号「${res.code}」生效！+${res.tokens} 算力 (${pulls}连) 已入账（已兑 ${res.claimedCount} 个）`,
          2800
        );
        const codePayload: RewardThanksInput = {
          kicker: 'MEME CODE // 视频暗号福利已到账',
          amountText: `+${pulls} 抽`,
          tokenText: `+${res.tokens.toLocaleString()} 算力已入账`,
          title: `暗号「${res.code}」兑换成功！`,
          desc: `小鲸鱼已把 +${res.tokens.toLocaleString()} 算力晶石（${pulls} 连）搬进炼丹池，换个不同暗号还能继续领哦～`,
          goGacha: true,
        };
        openRewardThanks(codePayload);
      }
    } else if (res.already) {
      showToast(`暗号「${res.code}」已经领过啦，换一个不同暗号还能继续领！`, 2400);
    } else {
      showToast('暗号没对上，试试视频置顶评论里的关键词（如 950 / 梁圣 / PTX）', 2400);
    }
  };

  const handleEquip = () => {
    audio.uiClick();
    const target = normalizeSkinId(activeSkin);
    selectSkin(target);
    closeModal('skinReveal');
    showToast(`已换上「${getSkinDef(target).name}」，冲！`, 2000);
  };

  return (
    <div
      className="modal-mask"
      id="skinRevealModal"
      role="dialog"
      aria-modal="true"
      aria-label="限定皮肤与 UP 主联动福利"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div className="modal-box reveal-box">
        <div className="ws-head">
          <div>
            <div className="modal-eyebrow" id="revealEyebrow">
              {!unlocked
                ? `MODEL ALCHEMY // ${rar ? rar.label : 'SSR'} 限定皮肤 & 免费福利`
                : `UNLOCKED // 已收录 (${toySDK.getUnlockedMemeSkinCount()}/6 限定皮肤)`}
            </div>
            <h2 className="modal-title" id="revealTitle">
              {!unlocked ? '黑影里这位，就在炼丹池里…' : `${sk.short} · 已加入图鉴`}
            </h2>
          </div>
          <button className="nav-btn" id="btnCloseReveal" type="button" onClick={handleClose}>
            关闭
          </button>
        </div>

        <div className="reveal-tabs" id="revealTabs">
          {MEME_SKIN_ORDER.map((sid) => {
            const tInfo = MEME_SKIN_INFO[sid];
            const tUnlocked = toySDK.isSkinUnlocked(sid);
            return (
              <button
                key={sid}
                className={`reveal-tab${sid === activeSkin ? ' active' : ''}`}
                data-skin={sid}
                type="button"
                onClick={() => {
                  audio.uiClick();
                  setSkinRevealTarget(sid);
                }}
              >
                {tUnlocked ? `${tInfo.unlockedTab} ✓` : tInfo.lockedTab}
              </button>
            );
          })}
        </div>

        <div className={`reveal-stage${!unlocked ? ' locked' : ''}`} id="revealStage">
          <div className="reveal-spotlight" id="revealSpotlight" />
          <canvas
            ref={canvasRef}
            className="reveal-poster-img"
            id="revealPosterImg"
            width={600}
            height={360}
            style={{
              width: '100%',
              height: '100%',
              maxWidth: '100%',
              borderRadius: 6,
              filter: 'none',
              display: 'block',
            }}
          />
          <div className="reveal-mystery-mark hidden" id="revealMysteryMark">
            <strong>?</strong>
            <span>黑影封印中 · 猜猜是谁</span>
          </div>
          <div className="reveal-badge-row" id="revealBadgeRow">
            {badgePills.map((p, idx) => (
              <span key={idx} className="reveal-pill">
                {p}
              </span>
            ))}
          </div>
        </div>

        <p className="reveal-desc" id="revealDesc">
          {descText}
        </p>

        <div className="reveal-unlock-panel" id="revealUnlockPanel">
          <div className="egg-gift-banner has-gif" id="eggGiftBanner">
            <ArtImage
              slot="ganxie"
              className="egb-mascot-gif"
              id="eggBannerGif"
              alt="感谢关注小鲸娘"
            />
            <div className="egb-body">
              <span className="egb-tag">UP 主联动福利 · 合计 50 抽</span>
              <span className="egb-text">
                6 套限定皮肤已入驻「开源整活池」与「粉尘黑市」；完成 <strong>关注 UP 主 (+25 抽)</strong> 与{' '}
                <strong>指定视频一键三连 (+25 抽)</strong>，稳拿 UR 保底！
              </span>
            </div>
          </div>

          <div className="creator-task-list" id="creatorTaskList">
            <div
              className={`creator-task-card${followClaimed ? ' done' : ''}${followReady ? ' ready' : ''}${pulseFollow ? ' just-claimed' : ''}`}
              id="taskCardFollow"
            >
              <div className="ct-info">
                <div className="ct-head">
                  <strong className="ct-title">关注 UP 主</strong>
                  <span className="ct-reward">+25 抽</span>
                  <span className={`ct-status${followCls ? ` ${followCls}` : ''}`} id="followTaskStatus">
                    {followLabel}
                  </span>
                </div>
                <div className="ct-sub">一键跳转 UP 主页，关注后切回自动核验发奖</div>
              </div>
              <button
                className={`ct-btn${followReady ? ' claim' : ''}`}
                id="btnDoFollowUp"
                type="button"
                disabled={followClaimed}
                onClick={handleFollowClick}
              >
                {followClaimed ? '已领 25 抽 ✓' : followReady ? '领取 25 抽' : '去主页关注 →'}
              </button>
            </div>

            <div
              className={`creator-task-card${tripleClaimed ? ' done' : ''}${tripleReady ? ' ready' : ''}${pulseTriple ? ' just-claimed' : ''}`}
              id="taskCardTriple"
            >
              <div className="ct-info">
                <div className="ct-head">
                  <strong className="ct-title">指定视频一键三连</strong>
                  <span className="ct-reward">+25 抽</span>
                  <span className={`ct-status${tripleCls ? ` ${tripleCls}` : ''}`} id="tripleTaskStatus">
                    {tripleLabel}
                  </span>
                </div>
                <div className="ct-tri-row" id="tripleChipRow">
                  <span className={`tri-chip${likeOn ? ' on' : ''}`} id="triChipLike">
                    {likeOn ? '点赞 ✓' : '点赞'}
                  </span>
                  <span className={`tri-chip${coinOn ? ' on' : ''}`} id="triChipCoin">
                    {coinOn ? (st.coinCount > 1 ? `投币×${st.coinCount} ✓` : '投币 ✓') : '投币'}
                  </span>
                  <span className={`tri-chip${favOn ? ' on' : ''}`} id="triChipFav">
                    {favOn ? '收藏 ✓' : '收藏'}
                  </span>
                  <span className="ct-bvid" id="tripleTargetBvid">
                    {cfg.targetVideoBvid || '自动最新视频'}
                  </span>
                </div>
              </div>
              <button
                className={`ct-btn${tripleReady ? ' claim' : ' gold'}`}
                id="btnDoTripleVideo"
                type="button"
                disabled={tripleClaimed}
                onClick={handleTripleClick}
              >
                {tripleClaimed ? '已领 25 抽 ✓' : tripleReady ? '领取 25 抽' : '去视频三连 →'}
              </button>
            </div>
          </div>

          <div
            className={`creator-verify-note${resolvedNote.tone ? ` ${resolvedNote.tone}` : ''}`}
            id="creatorVerifyNote"
          >
            {resolvedNote.text}
          </div>

          <div className="egg-code-row">
            <input
              className="egg-code-input"
              id="eggCodeInput"
              type="text"
              maxLength={24}
              value={codeInput}
              onChange={(e) => setCodeInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleRedeemCode();
                }
              }}
              placeholder={
                hasFirstCode
                  ? `已兑 ${claimedCodeCount} 个暗号 · 输入不同暗号再领 5 连`
                  : '输入暗号 · 首码领 10 连，不同暗号各领 5 连'
              }
              autoComplete="off"
            />
            <button
              className="btn-egg-redeem"
              id="btnRedeemEggCode"
              type="button"
              onClick={handleRedeemCode}
            >
              {hasFirstCode ? '兑换' : '领10连'}
            </button>
          </div>

          <div className="follow-actions">
            <div className="reveal-sub-row">
              <button
                className="btn-sec"
                id="btnCheckFollowUp"
                type="button"
                disabled={verifying}
                onClick={() => {
                  audio.uiClick();
                  void runCreatorTaskVerify({ source: 'manual', autoClaim: true });
                }}
              >
                {verifying
                  ? '检测中…'
                  : followClaimed && tripleClaimed
                    ? '50 抽福利已全部领齐 ✓'
                    : '刷新检测状态'}
              </button>
              <button
                className="btn-sec gold"
                id="btnRevealGoGacha"
                type="button"
                onClick={() => {
                  audio.uiClick();
                  closeModal('skinReveal');
                  openGacha('pull', 'open_meme');
                }}
              >
                去炼丹池抽取 / 兑换 →
              </button>
            </div>
          </div>
        </div>

        <button
          className={`btn-arcade-primary${!unlocked ? ' hidden' : ''}`}
          id="btnEquipRevealed"
          type="button"
          onClick={handleEquip}
        >
          <span>就用这套出战！</span>
          <span className="btn-arrow">→</span>
        </button>
      </div>
    </div>
  );
};

export default SkinRevealModal;
