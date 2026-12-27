/**
 * "Lượng chất đề cho": mỗi chất một hình có thật (cân điện tử, ống đong, bình khí, lọ hóa chất) và đường đổi ra số mol bằng công thức chữ.
 * Chỉ hiện số của đề; số mol, khối lượng mol, chất nào hết trước là phần học sinh làm.
 */
import React, {useId} from 'react';
import type {ChemAmount} from '../utils/chemBalanceBlueprint';
import type {ReactionResult} from '../utils/chemReact/complete';
/** chưa chọn được sản phẩm (phụ thuộc tỉ lệ mol) thì chỉ có chất tham gia */
type Sides = Pick<ReactionResult, 'left' | 'right' | 'none'>;
import {pretty} from '../utils/chemReact/visual';
import {showName, substance} from '../utils/chemReact/substances';
import {hexOf} from '../utils/chemReact/colors';

interface Item {
  f: string;
  role: ChemAmount['role'];
  form: ChemAmount['form'];
  list: ChemAmount[];
  excess: boolean;
}
/** chất tham gia và sản phẩm của phản ứng đang hiện; nước sinh ra chỉ kể khi đề cho lượng của nó */
function itemsOf(r: Sides, amounts: ChemAmount[]): Item[] {
  const make = (f: string, role: ChemAmount['role']): Item => {
    const mine = amounts.filter((a) => a.formula === f);
    const s = substance(f)?.state;
    const form = mine[0]?.form ?? (s === 'g' ? 'gas' : s === 'l' ? 'liquid' : s === 'aq' ? 'solution' : 'solid');
    return {f, role, form, list: mine.filter((a) => a.fam), excess: mine.some((a) => !a.fam)};
  };
  return [...r.left.map((f) => make(f, 'reactant')), ...(r.none ? [] : r.right.filter((f) => !r.left.includes(f) && (f !== 'H2O' || amounts.some((a) => a.formula === f))).map((f) => make(f, 'product')))];
}
const label = (i: Item) => (i.list.length ? i.list.map((a) => a.text).join(' · ') : i.excess ? 'dư' : '?');

/** lời cho học sinh khiếm thị (có thể đọc to, gửi AI): chỉ số của đề */
export function amountsTell(r: Sides, amounts: ChemAmount[]): string {
  const items = itemsOf(r, amounts);
  const known = items.filter((i) => i.list.length || i.excess).map((i) => `${showName(i.f)} ${i.list.length ? i.list.map((a) => a.text).join(', nồng độ hoặc lượng đi kèm ') : 'lấy dư'}`);
  const unknown = items.filter((i) => !i.list.length && !i.excess).map((i) => showName(i.f));
  return `Lượng chất đề cho: ${known.join('; ')}.${unknown.length ? ` Chưa biết lượng: ${unknown.join(', ')}.` : ''}`;
}

/** đường đi tới số mol, bằng công thức chữ */
function hint(i: Item): string {
  if (i.excess) return 'Lấy dư: không dùng lượng này để tính.';
  const has = (fam: string) => i.list.find((a) => a.fam === fam);
  const V = has('volume');
  const litre = V && !/^l$/i.test(V.unit ?? '') ? ' (V đổi ra lít)' : '';
  if (has('mol')) return 'Số mol n đề đã cho.';
  if (has('conc')) return V ? `n = CM·V${litre}` : 'n = CM·V, còn cần V.';
  if (has('percent')) return 'm chất tan = C%·m dung dịch / 100, n = m/M';
  const m = has('mass');
  if (m) return i.form === 'solution' ? 'm dung dịch: cần C% để có m chất tan.' : `n = m/M${m.unit === 'g' ? '' : ' (m đổi ra gam)'}`;
  if (V) return i.form === 'gas' ? `n = V/${V.dktc ? '22,4' : '24,79'}${litre}` : i.form === 'solution' ? 'n = CM·V, còn cần CM.' : 'm = D·V, rồi n = m/M';
  return 'Tìm n từ hệ số phương trình.';
}

const INK = '#2B2823';
const Read = ({x, y, w, text, size = 17}: {x: number; y: number; w: number; text: string; size?: number}) => (
  <g>
    <rect x={x - w / 2 + 1} y={y - size * 0.8 + 1.6} width={w} height={size * 1.4} rx={4} fill="#1D1B16" opacity={0.14} />
    <rect x={x - w / 2} y={y - size * 0.8} width={w} height={size * 1.4} rx={4} fill="#FFFDF7" stroke="#A39A86" />
    <rect x={x - w / 2 + 3} y={y - size * 0.8 + 3} width={w - 6} height={2} rx={1} fill="#C2751A" opacity={0.75} />
    <text x={x} y={y + size * 0.38} textAnchor="middle" fontSize={Math.min(size, (w - 8) / (text.length * 0.56))} fontWeight={700} fill={INK}>{text}</text>
  </g>
);
const Shadow = ({cx, y, rx}: {cx: number; y: number; rx: number}) => (
  <>
    <ellipse cx={cx} cy={y} rx={rx * 1.15} ry={5} fill="#1D1B16" opacity={0.07} />
    <ellipse cx={cx} cy={y} rx={rx * 0.9} ry={3.4} fill="#1D1B16" opacity={0.13} />
  </>
);

/** hạt, mảnh chất rắn chất đống, đáy tại (80, y): mỗi mảnh ba mặt sáng tối */
const Pile = ({color, y}: {color: string; y: number}) => (
  <g strokeLinejoin="round">
    {[[-30, 0, 9], [21, -1, 11], [-14, -1, 11], [34, 1, 7], [4, 0, 11], [-21, -12, 9], [13, -12, 10], [-4, -13, 11], [-10, -23, 8], [6, -23, 9], [-2, -31, 7]].map(([dx, dy, s], k) => {
      const [x, b] = [80 + dx, y + dy];
      return (
        <g key={k} stroke={mixHex(color, 0, 0.55)} strokeWidth={0.7}>
          <path d={`M${x - s} ${b} L${x - s * 0.6} ${b - s * 0.75} L${x + s * 0.15} ${b - s * 0.45} L${x + s * 0.1} ${b} Z`} fill={color} />
          <path d={`M${x - s * 0.6} ${b - s * 0.75} L${x + s * 0.05} ${b - s * 1.1} L${x + s * 0.75} ${b - s * 0.75} L${x + s * 0.15} ${b - s * 0.45} Z`} fill={mixHex(color, 255, 0.5)} />
          <path d={`M${x + s * 0.15} ${b - s * 0.45} L${x + s * 0.75} ${b - s * 0.75} L${x + s} ${b} L${x + s * 0.1} ${b} Z`} fill={mixHex(color, 0, 0.3)} />
        </g>
      );
    })}
  </g>
);
/** pha màu về trắng (to = 255) hoặc đen (to = 0) */
const mixHex = (hex: string, to: 0 | 255, k: number) => {
  const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex);
  return m ? `#${m.slice(1).map((c) => Math.round(parseInt(c, 16) * (1 - k) + to * k).toString(16).padStart(2, '0')).join('')}` : hex;
};

/** phân tử khí đủ số nguyên tử của công thức: hai nguyên tử đứng cạnh nhau, nhiều hơn thì quây quanh nguyên tử có một mình */
const Molecule = ({f, x, y, r, color}: {f: string; x: number; y: number; r: number; color: string}) => {
  const parts = [...f.matchAll(/([A-Z][a-z]?)(\d*)/g)].map((m) => ({el: m[1], n: Number(m[2] || 1)}));
  const total = parts.reduce((a, q) => a + q.n, 0);
  const mid = total > 2 ? parts.find((q) => q.n === 1) ?? parts[0] : undefined;
  const around = total - (mid ? 1 : 0);
  const size = (el: string) => (el === 'H' ? r * 0.7 : r);
  const list = parts.flatMap((q) => Array<string>(q.n - (q === mid ? 1 : 0)).fill(q.el));
  const at = (k: number): [number, number] => {
    if (!mid) return total === 1 ? [0, 0] : [(k ? 0.72 : -0.72) * r, 0];
    const a = around === 2 ? (f === 'CO2' ? k * Math.PI : 0.42 + k * (Math.PI - 0.84)) : (k * 2 * Math.PI) / around + 0.5;
    return [1.35 * r * Math.cos(a), 1.35 * r * Math.sin(a)];
  };
  return (
    <g>
      {list.map((el, k) => <circle key={k} cx={x + at(k)[0]} cy={y + at(k)[1]} r={size(el)} fill={mixHex(color, 255, el === parts[0].el && !mid ? 0 : 0.35)} stroke={mixHex(color, 0, 0.35)} strokeWidth={0.5} />)}
      {mid && <circle cx={x} cy={y} r={size(mid.el)} fill={color} stroke={mixHex(color, 0, 0.35)} strokeWidth={0.5} />}
    </g>
  );
};
/** chuyển sắc dùng chung cho kính, chất lỏng, kim loại */
const Defs = ({id, tint}: {id: string; tint: string}) => (
  <defs>
    <linearGradient id={`g${id}`} x1="0" x2="1">
      <stop offset="0" stopColor="#9FB3C8" stopOpacity={0.6} />
      <stop offset="0.16" stopColor="#FFFFFF" stopOpacity={0.95} />
      <stop offset="0.62" stopColor="#EEF4F9" stopOpacity={0.55} />
      <stop offset="1" stopColor="#A9BBCD" stopOpacity={0.65} />
    </linearGradient>
    <linearGradient id={`l${id}`} x1="0" x2="1">
      <stop offset="0" stopColor={mixHex(tint, 0, 0.16)} stopOpacity={0.88} />
      <stop offset="0.25" stopColor={mixHex(tint, 255, 0.45)} stopOpacity={0.8} />
      <stop offset="1" stopColor={mixHex(tint, 0, 0.2)} stopOpacity={0.88} />
    </linearGradient>
    <linearGradient id={`m${id}`} x1="0" x2="0" y1="0" y2="1">
      <stop offset="0" stopColor="#FFFFFF" />
      <stop offset="0.45" stopColor="#C6CED8" />
      <stop offset="1" stopColor="#6F7B8A" />
    </linearGradient>
    <linearGradient id={`c${id}`} x1="0" x2="1">
      <stop offset="0" stopColor="#7A3E0C" />
      <stop offset="0.35" stopColor="#E5A366" />
      <stop offset="1" stopColor="#8A4B14" />
    </linearGradient>
    <linearGradient id={`k${id}`} x1="0" x2="1">
      <stop offset="0" stopColor="#1C1A17" />
      <stop offset="0.35" stopColor="#7B746A" />
      <stop offset="1" stopColor="#26231F" />
    </linearGradient>
  </defs>
);

function Picture({item}: {item: Item}) {
  const id = useId().replace(/:/g, '');
  const s = substance(item.f);
  const tint = hexOf(item.form === 'solution' ? s?.aqColor ?? s?.color ?? '' : s?.color ?? '') ?? '#BFDDEA';
  const get = (fam: string) => item.list.find((a) => a.fam === fam);
  const mass = get('mass');
  const vol = get('volume');
  const conc = get('conc') ?? get('percent');
  const main = label(item);
  const glass = `url(#g${id})`;
  const liquid = `url(#l${id})`;
  let body: React.ReactNode;
  if (mass || (item.form === 'solid' && !item.excess && !get('mol'))) {
    // cân điện tử: đĩa kim loại, thân cân, màn hiện số
    body = (
      <>
        <Shadow cx={80} y={134} rx={66} />
        <rect x={72} y={88} width={16} height={8} fill="#7D8591" />
        <path d="M23 95 h114 q4 0 5 4 l6 28 q1 6 -6 6 h-124 q-7 0 -6 -6 l6 -28 q1 -4 5 -4 z" fill="#E7E5E4" stroke="#6B645A" />
        <path d="M23 95 h114 q4 0 5 4 l1.4 6 h-126.8 l1.4 -6 q1 -4 5 -4 z" fill="#FFFFFF" opacity={0.75} />
        <rect x={36} y={102} width={72} height={24} rx={4} fill="#0C1F14" stroke="#4A4F58" strokeWidth={1.4} />
        <path d="M39 105 h40 l-10 18 h-30 z" fill="#FFFFFF" opacity={0.08} />
        <text x={72} y={120} textAnchor="middle" fontSize={17} fontWeight={700} fontFamily="monospace" fill="#8CFFB0">{mass?.text ?? '?'}</text>
        <circle cx={121} cy={109} r={4.6} fill="#D9481C" stroke="#7F1D1D" strokeWidth={0.8} />
        <circle cx={121} cy={121} r={4.6} fill="#8E96A1" stroke="#454B54" strokeWidth={0.8} />
        <ellipse cx={80} cy={86} rx={56} ry={6.5} fill={`url(#m${id})`} stroke="#5B636D" />
        <ellipse cx={80} cy={84} rx={50} ry={4.4} fill="#EEF2F6" stroke="#AEB8C4" strokeWidth={0.7} />
        {item.form === 'solution' || item.form === 'liquid' ? (
          <>
            <path d="M55 46 h50 v31 q0 7 -7 7 h-36 q-7 0 -7 -7 z" fill={liquid} />
            <ellipse cx={80} cy={46} rx={25} ry={3.6} fill={mixHex(tint, 255, 0.55)} opacity={0.95} />
            <path d="M52 24 q3 2 3 6 v47 q0 7 7 7 h36 q7 0 7 -7 v-47 q0 -4 3 -6" fill={glass} fillOpacity={0.5} stroke="#5C7288" strokeWidth={1.6} />
            <ellipse cx={80} cy={25} rx={28} ry={3.4} fill="none" stroke="#5C7288" strokeWidth={1.4} />
            <path d="M61 32 v42" stroke="#FFFFFF" strokeWidth={3} strokeLinecap="round" opacity={0.85} />
          </>
        ) : (
          <Pile color={tint} y={84} />
        )}
      </>
    );
  } else if (item.form === 'gas') {
    body = (
      <>
        <Shadow cx={80} y={132} rx={44} />
        <circle cx={80} cy={87} r={44} fill={tint === '#BFDDEA' ? '#EAF4FB' : tint} opacity={0.55} />
        <path d="M70 18 v24 q-34 9 -34 45 q0 44 44 44 q44 0 44 -44 q0 -36 -34 -45 v-24" fill={glass} fillOpacity={0.7} stroke="#5C7288" strokeWidth={2} />
        <ellipse cx={80} cy={19} rx={13} ry={3} fill="none" stroke="#5C7288" strokeWidth={1.8} />
        <path d="M71 8 h18 l-2 17 h-14 z" fill={`url(#c${id})`} stroke="#5B2E05" strokeWidth={0.9} />
        {[[55, 66], [101, 62], [60, 112], [104, 106], [80, 54], [49, 90], [84, 117], [113, 84]].map(([x, y]) => (
          <Molecule key={`${x}-${y}`} f={item.f} x={x} y={y} r={3.4} color={tint === '#BFDDEA' ? '#5AA3C9' : tint} />
        ))}
        <path d="M46 76 q4 -20 20 -27" fill="none" stroke="#FFFFFF" strokeWidth={4.5} strokeLinecap="round" opacity={0.9} />
        <Read x={80} y={88} w={82} text={main} />
      </>
    );
  } else if (item.form === 'solution' && (vol || (!item.excess && !conc && !get('mol')))) {
    // ống đong: thang nhỏ nhất chứa được thể tích đề cho, mực chất lỏng đúng vạch
    const v = vol?.value;
    const top = v ? [10, 25, 50, 100, 200, 250, 500, 1000, 2000, 5000].find((t) => t >= v * 1.15 && (v > 5 || t === 10)) ?? v * 1.25 : 0;
    const y = v ? 118 - (v / top) * 100 : 70;
    body = (
      <>
        <Shadow cx={68} y={133} rx={40} />
        <path d="M34 124 q0 -5 7 -5 h54 q7 0 7 5 v4 q0 4 -6 4 h-56 q-6 0 -6 -4 z" fill={`url(#m${id})`} stroke="#5C7288" />
        {v ? (
          <>
            <rect x={51} y={y} width={34} height={119 - y} fill={liquid} />
            <ellipse cx={68} cy={y} rx={17} ry={3} fill={mixHex(tint, 255, 0.5)} />
          </>
        ) : null}
        <path d="M46 10 q4 3 4 8 v102 h36 v-102 q0 -5 4 -8" fill={glass} fillOpacity={v ? 0.45 : 0.9} stroke="#5C7288" strokeWidth={1.7} />
        <path d="M46 10 h44" stroke="#5C7288" strokeWidth={1.7} />
        <path d="M56 20 v94" stroke="#FFFFFF" strokeWidth={3} strokeLinecap="round" opacity={0.8} />
        {Array.from({length: 19}, (_, k) => <line key={k} x1={k % 2 ? 78 : 71} x2={86} y1={113 - k * 5} y2={113 - k * 5} stroke="#3E4C5C" strokeWidth={k % 2 ? 0.7 : 1.1} />)}
        {v ? <path d={`M86 ${y} l8 -5 v10 z`} fill="#B91C1C" /> : null}
        <Read x={126} y={v ? y : 66} w={62} text={vol?.text ?? '?'} size={16} />
        {conc && <Read x={67} y={98} w={52} text={conc.text} size={14} />}
      </>
    );
  } else {
    // lọ hóa chất: dư, số mol, hoặc chỉ biết nồng độ
    body = (
      <>
        <Shadow cx={80} y={132} rx={42} />
        {item.form === 'solid' ? <Pile color={tint} y={127} /> : (
          <>
            <path d="M43 68 h74 v55 q0 7 -7 7 h-60 q-7 0 -7 -7 z" fill={liquid} />
            <ellipse cx={80} cy={68} rx={37} ry={3.8} fill={mixHex(tint, 255, 0.55)} />
          </>
        )}
        <path d="M67 26 v10 q-26 7 -26 27 v60 q0 8 8 8 h62 q8 0 8 -8 v-60 q0 -20 -26 -27 v-10 z" fill={glass} fillOpacity={0.6} stroke="#5C7288" strokeWidth={1.9} />
        <rect x={62} y={7} width={36} height={19} rx={3.5} fill={`url(#k${id})`} stroke="#14120F" strokeWidth={0.9} />
        {[67, 72, 77, 82, 87, 92].map((x) => <line key={x} x1={x} x2={x} y1={10} y2={23} stroke="#0F0E0C" strokeWidth={0.8} opacity={0.6} />)}
        <path d="M49 64 v54" stroke="#FFFFFF" strokeWidth={4} strokeLinecap="round" opacity={0.85} />
        <Read x={82} y={90} w={62} text={main} />
      </>
    );
  }
  return (
    <svg viewBox="0 0 160 140" width="100%" style={{maxWidth: 156, height: 'auto'}} role="img" aria-label={`${showName(item.f)}: ${main}`}>
      <Defs id={id} tint={tint} />
      {body}
    </svg>
  );
}

/** Hai chất sắp gặp nhau khi học sinh chưa chọn trường hợp: khí sục vào dung dịch, hoặc nhỏ giọt từ buret. Chưa vẽ sản phẩm nào. */
export function ChemMeeting({r}: {r: Sides}) {
  const id = useId().replace(/:/g, '');
  const items = itemsOf(r, []);
  const gas = items.find((i) => i.form === 'gas');
  const into = items.find((i) => i !== gas) ?? items[0];
  const from = gas ?? items.find((i) => i !== into) ?? items[0];
  const tintOf = (f: string) => hexOf(substance(f)?.aqColor ?? substance(f)?.color ?? '') ?? '#BFDDEA';
  const tint = tintOf(into.f);
  const glass = `url(#g${id})`;
  return (
    <svg viewBox="0 0 560 236" className="w-full rounded-xl border border-[#E6E4DD]" style={{background: 'linear-gradient(#FFFFFF,#F1ECDF)'}} role="img" aria-label={`${showName(from.f)} ${gas ? 'sục vào' : 'nhỏ vào'} dung dịch ${showName(into.f)}, chưa biết sản phẩm`} data-testid="chem-meeting">
      <Defs id={id} tint={tint} />
      <rect x={0} y={206} width={560} height={30} fill="#D9B98A" />
      <rect x={0} y={206} width={560} height={3} fill="#F1DDBB" />
      <Shadow cx={360} y={210} rx={92} />
      {gas ? (
        <>
          <Shadow cx={130} y={210} rx={58} />
          <path d="M116 62 v32 q-46 12 -46 60 q0 54 60 54 q60 0 60 -54 q0 -48 -46 -60 v-32" fill={glass} stroke="#5C7288" strokeWidth={2.4} />
          {[[96, 132], [150, 128], [108, 178], [160, 168], [128, 150], [92, 158], [142, 190], [130, 112]].map(([x, y]) => (
            <Molecule key={`${x}-${y}`} f={from.f} x={x} y={y} r={4.8} color="#5AA3C9" />
          ))}
          <path d="M84 142 q5 -26 27 -36" fill="none" stroke="#FFFFFF" strokeWidth={6} strokeLinecap="round" opacity={0.9} />
          <path d="M114 46 h32 l-3 26 h-26 z" fill={`url(#c${id})`} stroke="#5B2E05" />
          {[['#5C7288', 9], ['#EAF4FB', 6]].map(([c, w]) => <path key={c} d="M130 74 V34 Q130 22 142 22 H348 Q360 22 360 34 V176" fill="none" stroke={c as string} strokeWidth={w as number} strokeLinecap="round" />)}
          <path d="M200 22 h60 m-10 -6 l11 6 l-11 6" fill="none" stroke="#C2410C" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" />
        </>
      ) : (
        <>
          <rect x={196} y={10} width={10} height={198} rx={3} fill={`url(#m${id})`} stroke="#5B636D" />
          <rect x={204} y={64} width={148} height={8} rx={3} fill={`url(#m${id})`} stroke="#5B636D" />
          <rect x={352} y={26} width={16} height={64} fill={`url(#l${id})`} />
          <path d="M350 6 v92 l6 6 v14 h8 v-14 l6 -6 v-92" fill={glass} fillOpacity={0.6} stroke="#5C7288" strokeWidth={1.8} />
          <rect x={344} y={100} width={32} height={6} rx={3} fill="#C2410C" />
          <path d="M360 124 q5 7 0 11 q-5 -4 0 -11 z" fill={tintOf(from.f)} stroke="#5C7288" />
        </>
      )}
      <path d="M282 128 h156 v66 q0 13 -13 13 h-130 q-13 0 -13 -13 z" fill={`url(#l${id})`} />
      <ellipse cx={360} cy={128} rx={78} ry={7} fill={mixHex(tint, 255, 0.55)} />
      {gas && [[352, 182, 5], [369, 174, 4], [350, 162, 6], [372, 154, 5], [358, 144, 6.5], [366, 134, 5]].map(([x, y, q], k) => (
        <circle key={k} cx={x} cy={y} r={q} fill="#FFFFFF" fillOpacity={0.55} stroke="#5C7288" strokeWidth={1}>
          <animate attributeName="cy" values={`${y};${y - 14};${y}`} dur={`${1.6 + k * 0.2}s`} repeatCount="indefinite" />
        </circle>
      ))}
      <path d="M274 84 q8 4 8 12 v98 q0 13 13 13 h130 q13 0 13 -13 v-98 q0 -8 8 -12" fill={glass} fillOpacity={0.35} stroke="#5C7288" strokeWidth={2.4} />
      <ellipse cx={360} cy={86} rx={85} ry={7} fill="none" stroke="#5C7288" strokeWidth={2} />
      <path d="M294 100 v88" stroke="#FFFFFF" strokeWidth={5} strokeLinecap="round" opacity={0.85} />
      {[['x', gas ? 130 : 420, gas ? 226 : 50, from.f], ['y', 360, 226, into.f]].map(([k, x, y, f]) => <text key={k as string} x={x as number} y={y as number} textAnchor="middle" fontSize={17} fontWeight={700} fill={INK}>{pretty(f as string)}</text>)}
      <text x={502} y={148} textAnchor="middle" fontSize={44} fontWeight={700} fill="#C2410C">?</text>
      <text x={502} y={172} textAnchor="middle" fontSize={15} fill="#57534E">muối nào</text>
    </svg>
  );
}

export function ChemAmounts({r, amounts}: {r: Sides; amounts: ChemAmount[]}) {
  const items = itemsOf(r, amounts);
  if (!items.some((i) => i.list.length)) return null;
  return (
    <section className="rounded-xl border border-[#E6E4DD] bg-[#FCFBF9] px-2 py-1.5" data-testid="chem-amounts" aria-label="Lượng chất đề cho">
      <div className="text-[13px] font-semibold text-stone-900">Lượng chất đề cho</div>
      <ul className="flex flex-wrap gap-1.5">
        {items.map((i) => (
          <li key={i.f} data-formula={i.f} className="flex min-w-[130px] max-w-[200px] flex-1 flex-col items-center rounded-lg border border-[#E6E4DD] bg-white px-1.5 py-1 text-center">
            <Picture item={i} />
            <div className="text-[14px] leading-tight text-stone-700">
              <b className="text-stone-900">{pretty(i.f)}</b> {showName(i.f)}
              {i.role === 'product' && <span className="text-stone-500"> (sản phẩm)</span>}
            </div>
            <div className="text-[20px] font-bold leading-tight text-[#9A3412]">{label(i)}</div>
            <div className="text-[13px] leading-snug text-stone-700">{hint(i)}</div>
          </li>
        ))}
      </ul>
      <div className="pt-1 text-[13px] text-stone-700">Đổi các lượng ra số mol rồi đặt vào tỉ lệ hệ số của phương trình để so sánh.</div>
    </section>
  );
}
