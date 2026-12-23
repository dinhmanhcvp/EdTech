import type {Theory} from './types';
import {LY_THEORIES} from './ly';
import {LY_CORE_THEORIES} from './lyCore';
import {LY_CORE2_THEORIES} from './lyCore2';
import {ENGINE_THEORIES} from './engines1';
import {ENGINE_GRAPH_THEORIES} from './engines2';
import {ENGINE3_THEORIES} from './engines3';
import {ENGINE4_THEORIES} from './engines4';
import {ENGINE5_THEORIES} from './engines5';
import {ENGINE6_THEORIES} from './engines6';
import {ENGINE7_THEORIES} from './engines7';
import {ENGINE8_THEORIES} from './engines8';
import {ENGINE9_THEORIES} from './engines9';
import {ENGINE10_THEORIES} from './engines10';
import {ENGINE11_THEORIES} from './engines11';
import {ENGINE12_THEORIES} from './engines12';
import {ENGINE13_THEORIES} from './engines13';
import {ENGINE14_THEORIES} from './engines14';
import {ENGINE15_THEORIES} from './engines15';
import {ENGINE16_THEORIES} from './engines16';
import {ENGINE17_THEORIES} from './engines17';
import {ENGINE18_THEORIES} from './engines18';
import {LY1_THEORIES} from './ly1';
import {LY2_THEORIES} from './ly2';
import {LY3_THEORIES} from './ly3';
import {LY4_THEORIES} from './ly4';
import {DRAWN_THEORIES} from './drawn';
import {LY5_THEORIES} from './ly5';
import {LY6_THEORIES} from './ly6';
import {LY7_THEORIES} from './ly7';
import {LY8_THEORIES} from './ly8';
import {TOAN1_THEORIES} from './toan1';
import {SINH1_THEORIES} from './sinh1';
import {SINH3_THEORIES} from './sinh3';
import {HOA2_THEORIES} from './hoa2';
import {TOAN4_THEORIES} from './toan4';
import {TOAN3_THEORIES} from './toan3';
import {SINH2_THEORIES} from './sinh2';
import {TOAN2_THEORIES} from './toan2';
import {HOA1_THEORIES} from './hoa1';

/** Mọi bộ công thức, khóa = mã mô hình (preset hoặc template lõi). Mỗi môn một tệp. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const THEORIES: Record<string, Theory<any>> = {
  ...LY_THEORIES,
  ...LY_CORE_THEORIES,
  ...LY_CORE2_THEORIES,
  ...ENGINE_THEORIES,
  ...ENGINE_GRAPH_THEORIES,
  ...ENGINE3_THEORIES,
  ...ENGINE4_THEORIES,
  ...ENGINE5_THEORIES,
  ...ENGINE6_THEORIES,
  ...ENGINE7_THEORIES,
  ...ENGINE8_THEORIES,
  ...ENGINE9_THEORIES,
  ...ENGINE10_THEORIES,
  ...ENGINE11_THEORIES,
  ...ENGINE12_THEORIES,
  ...ENGINE13_THEORIES,
  ...ENGINE14_THEORIES,
  ...ENGINE15_THEORIES,
  ...ENGINE16_THEORIES,
  ...ENGINE17_THEORIES,
  ...ENGINE18_THEORIES,
  ...LY1_THEORIES,
  ...LY2_THEORIES,
  ...LY3_THEORIES,
  ...LY4_THEORIES,
  ...DRAWN_THEORIES,
  ...LY5_THEORIES,
  ...LY6_THEORIES,
  ...LY7_THEORIES,
  ...LY8_THEORIES,
  ...TOAN1_THEORIES,
  ...SINH1_THEORIES,
  ...SINH3_THEORIES,
  ...HOA2_THEORIES,
  ...TOAN4_THEORIES,
  ...TOAN3_THEORIES,
  ...SINH2_THEORIES,
  ...TOAN2_THEORIES,
  ...HOA1_THEORIES,
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const theoryOf = (id: string): Theory<any> | null => (Object.prototype.hasOwnProperty.call(THEORIES, id) ? THEORIES[id] : null);
