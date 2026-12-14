export type SkinId =
  | 'academy'
  | 'pajama'
  | 'liangsheng'
  | 'cyber'
  | 'spring'
  | 'ascend'
  | 'rheostat'
  | 'fortune'
  | 'ptx'
  | 'quant'
  | 'busy';

export interface SkinDef {
  id: SkinId;
  code: string;
  short: string;
  name: string;
  requireFollow?: boolean;
  bgWord: string;
  standing: string;
  chibi: string;
  cutin: string;
  ultTag: string;
  ultTitle: string;
  ultShort: string;
  thunderTitle: string;
  meltTitle: string;
  prismTitle: string;
  accent: string;
  quote: string;
}

export interface SkinAttackFx {
  primary: string;
  accent: string;
  aura: string;
  ringDash: [number, number];
  ringSpeed: number;
}
