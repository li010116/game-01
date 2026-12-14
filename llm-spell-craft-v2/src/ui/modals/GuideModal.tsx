import React from 'react';
import { audio } from '@/services/audio/AudioEngine';
import { useGameStore } from '@/store/gameStore';

export const GuideModal: React.FC = () => {
  const open = useGameStore((s) => s.guideOpen);
  const closeModal = useGameStore((s) => s.closeModal);

  if (!open) return null;

  const handleClose = () => {
    audio.uiClick();
    closeModal('guide');
  };

  return (
    <div
      className="modal-mask"
      id="guideModal"
      role="dialog"
      aria-modal="true"
      aria-label="玩法说明"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div className="modal-box guide-box">
        <div className="ws-head">
          <div>
            <div className="modal-eyebrow">FIELD MANUAL // 实战指南</div>
            <h2 className="modal-title">玩法说明</h2>
          </div>
          <button className="nav-btn" id="btnCloseGuide" type="button" onClick={handleClose}>
            关闭
          </button>
        </div>

        <div className="guide-scroll">
          <section className="guide-card">
            <div className="guide-card-head">
              <span className="guide-num">01</span>
              <strong>走位、擦弹与 EX 奥义</strong>
            </div>
            <ul className="guide-list">
              <li>
                <b>移动走位：</b>手机<b>单指拖拽</b>或电脑<b>鼠标左键按住拖拽</b>
                移动，法术自动索敌连射；选卡与工坊编排单手即可全程完成。
              </li>
              <li>
                <b>核心判定：</b>只有主角中心发光的<b>小菱形</b>
                才是真实受击判定点，擦过外围不算受伤。
              </li>
              <li>
                <b>擦弹充能：</b>贴近敌方弹幕飞行可触发 <code>GRAZE 擦弹</code>
                ，同步积攒顶部金色进度条与右下角 EX 能量。
              </li>
              <li>
                <b>释放奥义：</b>EX 满 <code>100%</code>（顶部金条脉冲高亮）后，手机
                <b>双击屏幕释放奥义</b>、电脑<b>点鼠标右键 / 双击</b>
                ，或点击右下角光球 / 顶部 EX 条，全屏消弹并进入觉醒爆发。
              </li>
            </ul>
          </section>

          <section className="guide-card">
            <div className="guide-card-head">
              <span className="guide-num">02</span>
              <strong>推理链拼装法则（核心玩法）</strong>
            </div>
            <div className="guide-formula">[增幅模块] → [核心法术] → [触发连接器] → [负载法术]</div>
            <ul className="guide-list">
              <li>
                <b>从左到右修饰：</b>
                <code>并发 / 追踪 / 蒸馏 / 弹射 / FP8 / 671B / 感电</code>{' '}
                等增幅词条，会强化紧随其后的核心法术。
              </li>
              <li>
                <b>触发器联动：</b>把 <code>{'<think> 思维'}</code> 或 <code>MCP 暴击</code>{' '}
                夹在两个法术之间，前法术命中或暴击时自动接续释放后方负载法术。
              </li>
              <li>
                <b>点击调整与合成：</b>点击底部整块技能栏即可随时打开「推理链工坊」拖拽换位、
                <code>自动排阵</code>，或两枚同级词条一键合成升星（最高 ★3）。
              </li>
            </ul>
          </section>

          <section className="guide-card">
            <div className="guide-card-head">
              <span className="guide-num">03</span>
              <strong>实战破局技巧</strong>
            </div>
            <ul className="guide-list">
              <li>
                <b>破盾与反应：</b>
                <code>贯穿矛 / 弹射</code> 可绕过「429 限流盾卫」蓝盾；
                <code>KV 冰晶 + 烧卡弹</code> 触发 <code>1.65×</code> 液冷核爆。
              </li>
              <li>
                <b>Boss 与补给：</b>Boss 低于 45% 血量会狂暴；第 4
                关起多留意绿色「防线热修」与横向逃窜的「脏缓存宝箱怪」。
              </li>
              <li>
                <b>安全过渡：</b>选完升级或关闭暂停/工坊时，会自动获得{' '}
                <b>1.25 秒金盾 + 缓速 + 贴身清弹</b>，放心调整构筑。
              </li>
            </ul>
          </section>

          <section className="guide-card">
            <div className="guide-card-head">
              <span className="guide-num">04</span>
              <strong>五阶形态进化与奥义升阶（LV.1 / 3 / 6 / 9 / 12）</strong>
            </div>
            <ul className="guide-list">
              <li>
                <b>I阶 → II阶（LV.3）：</b>激活双枚 <code>{'<think> 浮游晶核'}</code>{' '}
                协同齐射，奥义首段追加 6 枚追踪星弹。
              </li>
              <li>
                <b>III阶（LV.6）：</b>展开 <code>MoE 全息光翼</code> 与 3
                浮游核，周期释放贯穿月牙光波；奥义追加全屏十字裂空光翼斩。
              </li>
              <li>
                <b>IV阶（LV.9）：</b>觉醒 <code>四翼圣环 + 残影疾行</code>
                ，全弹道穿透 +1，擦弹触发自动反击；奥义升阶 <b>4 段连击</b> 追加天降雷陨。
              </li>
              <li>
                <b>V阶（LV.12+）：</b>登临 <code>六翼星盘神格</code> + 5 虹光浮游核 +
                周期奇点天罚；终焉奥义解锁{' '}
                <b>虹光奇点坍缩 + 12向裂空星爆 + 轨道主炮</b> 并回复防线耐久！
              </li>
            </ul>
          </section>
        </div>

        <button className="btn-arcade-primary" id="btnGuideOk" type="button" onClick={handleClose}>
          <span>明白了 · 准备开战</span>
          <span className="btn-arrow">→</span>
        </button>
      </div>
    </div>
  );
};

export default GuideModal;
