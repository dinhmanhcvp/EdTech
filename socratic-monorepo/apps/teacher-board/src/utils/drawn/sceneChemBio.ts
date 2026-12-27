/** Hình Hóa học, Sinh học đọc từ nét vẽ → mô hình chạy được. */
import {ELEMENTS, periodicPosition} from '../presets/hoaData';
import {C, f1, ln, shadeHex, txt} from '../presets/sceneKit';
import type {P, S, SceneData, Shape} from '../presets/types';
import type {Person} from './chembio';
import {CALC, HIDE} from '../problem/veil';
import {MODES, asFraction, genoName, solvePedigree, type Mode} from './genetics';
import {ball} from './look';
import type {Fig} from './mech';
import {GROUPS, SWAP, cisTrans, expand, family, formula, moleculeName, space, swapEnds, type Skeleton} from './molecule';
import {W, slider} from './sceneMech';
import {EL_NAME, inSight} from './vsepr';

type XY = [number, number];
const COLOR: Record<string, [string, string, number]> = {C: ['#4A4F57', '#1E2126', 13], H: ['#F4F4F2', '#9A9A94', 8.5], O: ['#E2483D', '#8E1F18', 12.5], N: ['#3F6FD8', '#1E3E8A', 12.5], S: ['#E8C22E', '#8F7410', 14], F: ['#7CCB5A', '#3F7D25', 11.5], Cl: ['#3FAE49', '#1C6B25', 14], Br: ['#A5452B', '#5E2010', 15], I: ['#7A3FA0', '#44205E', 16]};

// ------------------------------------------------------------------ phân tử hữu cơ
export function organicScene(fig: Fig): SceneData {
  const mol = fig.mol as Skeleton;
  const H = 420;
  const ends = swapEnds(mol);
  const name = (i: number) => (ends.length > 1 ? `Nhóm ở đầu ${i + 1}` : 'Nhóm gắn thêm');
  const built = (s: S): Skeleton => ({...mol, atoms: mol.atoms.map((a, k) => {
    const i = ends.indexOf(k);
    return i < 0 ? a : {x: a.x, y: a.y, ...(s[`g${i}`] && s[`g${i}`] !== 'CH3' ? {g: s[`g${i}`]} : {})};
  }), unread: []});
  let last: {id: string; v: {m: Skeleton; f: ReturnType<typeof expand>; sp: ReturnType<typeof space>}} | null = null;
  const of = (s: S) => {
    const id = JSON.stringify(s);
    if (last?.id !== id) {
      const m = built(s);
      last = {id, v: {m, f: expand(m), sp: space(m)}};
    }
    return last!.v;
  };
  /** đầu mạch có chữ chưa đọc được và chưa ai chọn nhóm */
  const blank = (s: S) => mol.unread.filter((k) => ends.includes(k) && s[`g${ends.indexOf(k)}`] === 'CH3');
  // khung bên trái: đúng bố cục đã vẽ
  const xs = mol.atoms.map((a) => a.x);
  const ys = mol.atoms.map((a) => a.y);
  const [mx, my] = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
  const k2 = Math.min(210 / (Math.max(...xs) - Math.min(...xs) || 1), 250 / (Math.max(...ys) - Math.min(...ys) || 1), 60 / 100 * 1.4);
  const flat = (k: number): XY => [152 + (mol.atoms[k].x - mx) * k2, 205 + (mol.atoms[k].y - my) * k2];
  const pick = (x: number, y: number) => ends.findIndex((k) => Math.hypot(flat(k)[0] - x, flat(k)[1] - y) < 30);
  return {
    viewBox: [W, H],
    choices: ends.map((k, i) => ({key: `g${i}`, label: name(i), value: mol.atoms[k].g ?? 'CH3', options: SWAP.map((g): [string, string] => [g, GROUPS[g].label])})),
    sliders: [slider('tilt', 'Nghiêng mô hình', '°', -90, 90, 5, 25)],
    toggles: [{key: 'h', label: 'Hiện nguyên tử H', value: true}, {key: 'no', label: 'Hiện kí hiệu nguyên tố', value: true}],
    time: {max: 12, loop: true, autoplay: true, label: 'Xoay mô hình', unit: 's'},
    tap: (x, y, _p, s) => {
      const i = pick(x, y);
      return i < 0 ? null : [`g${i}`, SWAP[(SWAP.indexOf(s[`g${i}`]) + 1) % SWAP.length]];
    },
    draw: (p, t, s) => {
      const {m, f, sp} = of(s);
      const out: Shape[] = [txt(152, 26, 'Công thức khung', {size: 13, bold: true, fill: C.grey}), txt(465, 26, 'Quả cầu và thanh nối', {size: 13, bold: true, fill: C.grey}), ln(304, 40, 304, 372, {stroke: C.light, w: 1.4})];
      const c0 = mean(m.atoms.map((_, k) => flat(k)));
      for (const [a, b, order] of m.bonds) {
        const o = m.kekule?.some((k) => k[0] === a && k[1] === b) ? 2 : order;
        let [A, B] = [flat(a), flat(b)];
        const L = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1;
        const u: XY = [(B[0] - A[0]) / L, (B[1] - A[1]) / L];
        const cut = (k: number) => (m.atoms[k].g ? 13 : 0);
        A = [A[0] + u[0] * cut(a), A[1] + u[1] * cut(a)];
        B = [B[0] - u[0] * cut(b), B[1] - u[1] * cut(b)];
        out.push(ln(A[0], A[1], B[0], B[1], {stroke: C.ink, w: 2.6}));
        const ring = ringOf(m, a, b);
        const c = ring ? mean(ring.map(flat)) : c0;
        const sg = (c[0] - A[0]) * -u[1] + (c[1] - A[1]) * u[0] < 0 ? -1 : 1;
        for (let j = 1; j < o; j++) {
          const d = 7 * (j === 1 ? sg : -sg);
          const [tx, ty] = [u[0] * L * 0.13, u[1] * L * 0.13];
          out.push(ln(A[0] - u[1] * d + tx, A[1] + u[0] * d + ty, B[0] - u[1] * d - tx, B[1] + u[0] * d - ty, {stroke: C.ink, w: 2.4}));
        }
      }
      for (const r of m.arom) {
        if (m.kekule?.some(([a, b]) => r.includes(a) && r.includes(b))) continue;
        const c = mean(r.map(flat));
        out.push({t: 'circle', cx: c[0], cy: c[1], r: 0.58 * Math.hypot(flat(r[0])[0] - c[0], flat(r[0])[1] - c[1]), stroke: C.ink, w: 2.2});
      }
      ends.forEach((k) => out.push({t: 'circle', cx: flat(k)[0], cy: flat(k)[1], r: 21, fill: '#F59E0B', o: 0.16}));
      m.atoms.forEach((a, k) => {
        if (a.g) out.push(txt(flat(k)[0], flat(k)[1] + 5.5, GROUPS[a.g].label, {size: 15, bold: true, fill: C.red, halo: true}));
        else if (ends.includes(k)) out.push(txt(flat(k)[0], flat(k)[1] + 5, 'CH₃', {size: 13, bold: true, fill: C.grey, halo: true}));
      });
      blank(s).forEach((k) => out.push(txt(flat(k)[0], flat(k)[1] - 26, 'chưa đọc được chữ', {size: 11.5, bold: true, fill: '#B45309', halo: true})));
      f.over.forEach((i) => out.push({t: 'circle', cx: flat(f.host[i])[0], cy: flat(f.host[i])[1], r: 17, stroke: C.red, w: 3}));
      // mô hình không gian: xoay quanh trục đứng, xa vẽ trước
      const [ay, ax] = [t * (Math.PI / 6), (p.tilt * Math.PI) / 180];
      const reach = Math.max(1, ...sp.atoms.map((a) => Math.hypot(...a.p)));
      const k3 = Math.min(62, 138 / reach);
      const at = (q: [number, number, number]) => {
        const [x, z] = [q[0] * Math.cos(ay) + q[2] * Math.sin(ay), -q[0] * Math.sin(ay) + q[2] * Math.cos(ay)];
        const [y, z2] = [q[1] * Math.cos(ax) - z * Math.sin(ax), q[1] * Math.sin(ax) + z * Math.cos(ax)];
        return {x: 465 + x * k3, y: 205 - y * k3, z: z2, s: (1 + (0.12 * z2) / reach) * Math.min(1, k3 / 40)};
      };
      const show = (i: number) => p.h === 1 || sp.atoms[i].el !== 'H';
      const q = sp.atoms.map((a, i) => {
        const c = at(a.p);
        return {...c, r: show(i) ? COLOR[a.el][2] * c.s : -99};
      });
      const items: {z: number; s: Shape[]}[] = [];
      sp.bonds.forEach(([a, b, o]) => {
        if (!show(a) || !show(b)) return;
        const [A, B] = [q[a], q[b]];
        const L = Math.hypot(B.x - A.x, B.y - A.y) || 1;
        const [nx, ny] = [-(B.y - A.y) / L, (B.x - A.x) / L];
        const lanes = o === 3 ? [-5, 0, 5] : o === 1 ? [0] : [-3, 3];
        items.push({z: (A.z + B.z) / 2 - 0.02, s: lanes.map((d, j) => ln(A.x + nx * d, A.y + ny * d, B.x + nx * d, B.y + ny * d, {stroke: '#8C8577', w: (o === 1 ? 6 : 3.6) * A.s, dash: o === 1.5 && j ? '4 3' : undefined}))});
      });
      sp.atoms.forEach((a, i) => {
        if (!show(i)) return;
        const [fill, stroke] = COLOR[a.el];
        const R = q[i].r;
        items.push({z: q[i].z, s: [{t: 'circle', cx: q[i].x, cy: q[i].y, r: R, fill, stroke, w: 1.4}, {t: 'circle', cx: q[i].x - R * 0.32, cy: q[i].y - R * 0.34, r: R * 0.28, fill: '#FFFFFF', o: 0.55}, ...(p.no === 1 && R > 7 && inSight(i, q) ? [txt(q[i].x, q[i].y + 4, a.el, {size: 11, bold: true, fill: a.el === 'H' || a.el === 'S' ? C.ink : '#FFFFFF', halo: false})] : [])]});
      });
      items.sort((a, b) => a.z - b.z).forEach((it) => out.push(...it.s));
      const nm = moleculeName(m);
      const say = f.over.length ? 'Có nguyên tử vượt quá hóa trị: kiểm tra lại số liên kết ở chỗ khoanh đỏ' : `${formula(f).text}${nm ? `: ${nm}` : ''}`;
      out.push(txt(W / 2, H - 14, say, {size: Math.min(16, 1080 / say.length), bold: true, fill: f.over.length ? C.red : '#1F7A4D'}));
      return out;
    },
    readouts: [
      {label: 'Công thức phân tử', value: (_p, _t, s) => formula(of(s).f).text},
      {label: 'Phân tử khối', value: (_p, _t, s) => `${f1(formula(of(s).f).mass, 1)} amu`},
      {label: 'Loại hợp chất', value: (_p, _t, s) => family(of(s).m)},
      {label: 'Tên', value: (_p, _t, s) => moleculeName(of(s).m) ?? 'máy chưa đặt tên được cho cấu tạo này'},
      {label: 'Phần trăm khối lượng carbon', value: (_p, _t, s) => {
        const q = formula(of(s).f);
        return `${f1((100 * 12 * (q.count.C ?? 0)) / q.mass, 1)}%`;
      }},
    ],
    tell: (_p, _t, s) => {
      const {m, f} = of(s);
      if (f.over.length) return 'Một nguyên tử đang có nhiều liên kết hơn hóa trị của nó. Cấu tạo này không tồn tại, cần bớt liên kết ở chỗ được khoanh.';
      const {count} = formula(f);
      const parts = Object.entries({C: count.C, H: count.H, ...count}).filter(([, n]) => n).map(([e, n]) => `${n} ${EL_NAME[e]}`).join(', ');
      const geo = cisTrans(m);
      const cc = (o: number) => m.bonds.some((b) => b[2] === o && !m.atoms[b[0]].g && !m.atoms[b[1]].g);
      const shape = m.arom.length > 1 ? 'Các vòng đều phẳng, electron chia đều nên trong vòng không phân biệt được liên kết đơn hay đôi.'
        : m.arom.length ? 'Vòng sáu cạnh phẳng, electron chia đều nên sáu liên kết trong vòng dài bằng nhau.'
          : cc(3) ? 'Quanh liên kết ba, các nguyên tử nằm trên một đường thẳng.'
            : cc(2) ? (geo ? `Liên kết đôi phẳng và không xoay được, hai nhánh nằm ${geo === 'cis' ? 'cùng một bên' : 'ở hai bên'} nên là dạng ${geo}.` : 'Quanh liên kết đôi, các nguyên tử nằm trên một mặt phẳng và không xoay được.')
              : m.bonds.length >= m.atoms.length ? 'Các carbon khép thành vòng bằng liên kết đơn, vòng hơi gấp chứ không phẳng.'
                : `${m.atoms.length > 2 ? 'Mạch gấp khúc vì bốn' : 'Bốn'} liên kết quanh mỗi carbon hướng về bốn góc hình tứ diện.`;
      const gs = [...new Set(m.atoms.map((a) => a.g).filter((g): g is string => !!g && !['CH3', 'C2H5'].includes(g)))].map((g) => GROUPS[g].name.replace(/ \(.*/, ''));
      return `Phân tử ${(moleculeName(m) ?? 'này').replace(/ \(.*/, '')} có ${parts}, ${gs.length ? `gắn nhóm ${gs.join(', ')} nên là` : 'thuộc loại'} ${family(m).replace(/ \(.*/, '')}. ${blank(s).length ? 'Chữ ở một đầu mạch chưa đọc được nên đang tạm coi là nhóm methyl, hãy chọn lại nhóm.' : shape}`;
    },
    grip: {key: 'tilt', name: 'phân tử', at: (p) => [465, 205 - p.tilt * 1.5], show: () => [465, 205]},
    tryIt: ends.length ? 'Chạm vòng cam ở đầu mạch để đổi nhóm, đọc lại công thức phân tử và loại hợp chất.' : 'Đếm số nguyên tử C, H trên mô hình rồi so với công thức phân tử.',
    see: ends.length ? 'Cùng một khung carbon, đổi nhóm chức là thành loại chất khác.' : 'Mỗi carbon luôn có đủ bốn liên kết, kể cả những H không viết trong công thức khung.',
    note: 'Trong công thức khung, mỗi góc và mỗi đầu mạch là một carbon, H gắn vào carbon không viết ra. Góc và độ dài trong mô hình chỉ gần đúng.',
  };
}
const mean = (ps: XY[]): XY => [ps.reduce((s, p) => s + p[0], 0) / ps.length, ps.reduce((s, p) => s + p[1], 0) / ps.length];
const ringOf = (m: Skeleton, a: number, b: number) => m.arom.find((r) => r.includes(a) && r.includes(b)) ?? (m.bonds.length >= m.atoms.length ? cycleOf(m, a, b) : null);
/** vòng ngắn nhất chứa liên kết a–b (để đặt vạch đôi vào phía trong vòng) */
const cycleOf = (m: Skeleton, a: number, b: number): number[] | null => {
  const queue = [[a]];
  while (queue.length) {
    const p = queue.shift()!;
    const e = p[p.length - 1];
    if (p.length > 8) return null;
    for (const [x, y] of m.bonds) {
      const n = x === e ? y : y === e ? x : -1;
      if (n < 0 || p.includes(n) || (e === a && n === b)) continue;
      if (n === b) return [...p, n];
      queue.push([...p, n]);
    }
  }
  return null;
};

// ------------------------------------------------------------------ vỏ nguyên tử
/** số electron từng lớp của 20 nguyên tố đầu */
export const shellsOf = (e: number): number[] => {
  const out: number[] = [];
  for (const cap of [2, 8, 8, 2]) {
    if (e <= 0) break;
    out.push(Math.min(cap, e));
    e -= cap;
  }
  return out;
};
const VI: Record<number, string> = {1: 'hydrogen', 2: 'helium', 3: 'lithium', 4: 'beryllium', 5: 'boron', 6: 'carbon', 7: 'nitrogen', 8: 'oxygen', 9: 'fluorine', 10: 'neon', 11: 'sodium', 12: 'magnesium', 13: 'aluminium', 14: 'silicon', 15: 'phosphorus', 16: 'sulfur', 17: 'chlorine', 18: 'argon', 19: 'potassium', 20: 'calcium'};
const sup = (q: number) => (q === 0 ? '' : `${Math.abs(q) === 1 ? '' : String(Math.abs(q)).replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(d)])}${q > 0 ? '⁺' : '⁻'}`);
/** điện tích các ion đơn nguyên tử gặp thật trong hợp chất */
const REAL: Record<number, number[]> = {1: [1, -1], 3: [1], 4: [2], 7: [-3], 8: [-2], 9: [-1], 11: [1], 12: [2], 13: [3], 15: [-3], 16: [-2], 17: [-1], 19: [1], 20: [2]};
const NOBLE: Record<number, string> = {2: 'helium', 10: 'neon', 18: 'argon'};
const METAL = [3, 4, 11, 12, 13, 19, 20];
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];
export function bohrScene(fig: Fig): SceneData {
  const drawn = fig.drawn as number[];
  const total = drawn.reduce((s, v) => s + v, 0);
  const H = 430;
  const [cx, cy] = [W / 2, 205];
  const el = (z: number) => ELEMENTS.find((e) => e.z === z)!;
  const layers = (e: number) => shellsOf(e).join('/') || '0';
  const odd = drawn.join('/') !== layers(total) ? drawn.join('/') : '';
  return {
    viewBox: [W, H],
    sliders: [slider('z', 'Số proton trong hạt nhân Z', '', 1, 20, 1, fig.num.z), slider('e', 'Số electron ở vỏ', '', 0, 20, 1, fig.num.e)],
    time: {max: 20, loop: true, autoplay: true, label: 'Thời gian'},
    draw: (p, t) => {
      const sh = shellsOf(p.e);
      const R = (k: number) => 62 + k * Math.min(44, 128 / Math.max(1, sh.length - 1));
      const q = p.z - p.e;
      const out: Shape[] = [];
      const outer = sh.length - 1;
      for (let k = outer; k >= 0; k--) out.push({t: 'circle', cx, cy, r: R(k), fill: k === outer ? '#FBE3C2' : '#DCE8F2', stroke: k === outer ? C.orange : '#8FA3B5', w: k === outer ? 2.4 : 1.6, o: 0.42});
      // hạt nhân: đủ số proton (đỏ), xen neutron (xám) theo số khối làm tròn
      const nN = Math.max(0, Math.round(el(p.z).mass) - p.z);
      const all = p.z + nN;
      const rn = Math.min(8, 26 / Math.sqrt(all) + 1.6);
      let red = 0;
      for (let i = 0; i < all; i++) {
        const isP = red * all <= i * p.z && red < p.z;
        if (isP) red++;
        const [d, a] = [all === 1 ? 0 : 25 * Math.sqrt((all - i - 0.5) / all), i * 2.39996];
        out.push(...ball(cx + d * Math.cos(a), cy + d * Math.sin(a), rn, isP ? '#D9483B' : '#9AA3AE'));
      }
      out.push(txt(cx, cy + 6, `+${p.z}`, {size: 18, bold: true, halo: true}));
      sh.forEach((n, k) => {
        for (let i = 0; i < n; i++) {
          const a = (2 * Math.PI * i) / n - Math.PI / 2 + (t * 0.9) / (k + 1);
          out.push(...ball(cx + R(k) * Math.cos(a), cy + R(k) * Math.sin(a), 7.5, '#3F6FD8'), txt(cx + R(k) * Math.cos(a), cy + R(k) * Math.sin(a) + 3.6, '−', {size: 12, bold: true, fill: '#FFFFFF', halo: false}));
        }
      });
      out.push(txt(96, 46, `${el(p.z).sym}${sup(q)}`, {size: 40, bold: true, fill: q === 0 ? C.ink : q > 0 ? C.red : C.blue}), txt(96, 72, VI[p.z], {size: 14, fill: C.grey}));
      sh.forEach((n, k) => out.push(txt(W - 20, 40 + k * 22, `Lớp ${k + 1}: ${n} electron`, {size: 13.5, bold: true, anchor: 'end', fill: k === outer ? C.orange : C.grey})));
      const stable = p.e in NOBLE;
      const real = q === 0 || REAL[p.z]?.includes(q);
      out.push(txt(W / 2, H - 14, q === 0 ? (stable ? 'Nguyên tử khí hiếm: lớp ngoài cùng đã bền' : `Nguyên tử trung hòa, ${sh[outer]} electron lớp ngoài cùng`) : `${q > 0 ? 'Ion dương: thiếu' : 'Ion âm: thừa'} ${Math.abs(q)} electron${!real ? ', không gặp trong các hợp chất quen thuộc' : stable ? `, vỏ giống khí hiếm ${NOBLE[p.e]}` : ''}`, {size: 15, bold: true, fill: stable && real ? C.green : '#B45309'}));
      return out;
    },
    readouts: [
      ...(odd ? [{label: 'Trên bảng vẽ', value: () => `${odd}; sắp xếp đúng của ${total} electron là ${layers(total)}`}] : []),
      {label: 'Electron theo lớp', value: (p) => layers(p.e)},
      {label: 'Điện tích', value: (p) => (p.z === p.e ? `0 ${HIDE}(trung hòa)` : `${p.z > p.e ? '+' : '−'}${Math.abs(p.z - p.e)}`)},
      {label: 'Vị trí của nguyên tố trong bảng tuần hoàn', value: (p) => {
        const at = periodicPosition(p.z)!;
        const g = at.col < 2 ? at.col : at.col - 10;
        return `ô ${p.z}, chu kì ${at.row + 1}, nhóm ${HIDE}${ROMAN[g]}A`;
      }},
    ],
    tell: (p) => {
      const sh = shellsOf(p.e);
      const q = p.z - p.e;
      const last = sh[sh.length - 1];
      const full = p.e <= 2 ? 2 : 8;
      if (!sh.length) return `Hạt nhân ${VI[p.z]} có ${p.z} proton nhưng quanh nó không còn electron nào, nên hạt mang điện tích dương.`;
      const head = `Hạt nhân ${VI[p.z]} có ${p.z} proton, quanh nó ${p.e} electron xếp thành ${sh.length} lớp: ${sh.join(', ')}.`;
      if (q) return `${head} ${q > 0 ? 'Thiếu' : 'Thừa'} ${Math.abs(q)} electron so với proton nên là ion ${q > 0 ? 'dương' : 'âm'}${!REAL[p.z]?.includes(q) ? ', loại này không gặp trong chất quen thuộc' : p.e in NOBLE ? `, lớp ngoài đủ như ${NOBLE[p.e]} nên bền` : ''}.`;
      return `${head} ${p.e in NOBLE ? 'Lớp ngoài đã đủ nên hầu như không nhường cũng không nhận electron.' : METAL.includes(p.z) ? `Lớp ngoài chỉ có ${last} electron, xa hạt nhân nhất nên dễ nhường đi.` : last >= 5 ? `Lớp ngoài thiếu ${full - last} electron là đủ ${full} nên dễ nhận thêm.` : 'Nguyên tử này thường góp chung electron với nguyên tử khác.'}`;
    },
    grip: {key: 'e', name: 'electron lớp ngoài', at: (p) => [cx + 60 + (20 - p.e) * 11, cy], show: (p, _s, t) => {
      const sh = shellsOf(p.e);
      const k = sh.length - 1;
      if (k < 0) return [cx + 200, cy];
      const a = -Math.PI / 2 + (t * 0.9) / (k + 1);
      const r = 62 + k * Math.min(44, 128 / Math.max(1, k));
      return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
    }},
    tryIt: 'Giữ nguyên số proton, bớt hoặc thêm electron cho tới khi lớp ngoài cùng đủ 8.',
    see: 'Số proton quyết định nguyên tố. Thêm, bớt electron chỉ tạo ion.',
    note: 'Mô hình lớp electron cho 20 nguyên tố đầu. Electron thật không chạy trên đường tròn: mỗi vòng chỉ cho biết một lớp, còn vị trí electron chỉ nói được là hay gặp ở vùng nào.',
  };
}

// ------------------------------------------------------------------ phả hệ
/** người nhìn nửa thân nằm gọn trong kí hiệu vuông hoặc tròn bán kính r */
function bust(x: number, y: number, r: number, male: boolean, sick: boolean, gen: number): Shape[] {
  const cloth = sick ? '#7D2A22' : male ? '#4F7FB8' : '#C77A9A';
  const hair = gen === 0 ? '#8B8780' : '#3B2A20';
  const d = (x1: number, y1: number) => `${(x + x1 * r).toFixed(1)} ${(y + y1 * r).toFixed(1)}`;
  return [
    ...(male ? [] : [{t: 'path', d: `M${d(-0.36, 0.34)} C${d(-0.52, -0.2)} ${d(-0.42, -0.74)} ${d(0, -0.74)} C${d(0.42, -0.74)} ${d(0.52, -0.2)} ${d(0.36, 0.34)} Z`, fill: hair, grad: [shadeHex(hair, 0.25), hair]} as Shape]),
    {t: 'path', d: male ? `M${d(-0.68, 0.72)} C${d(-0.66, 0.36)} ${d(-0.4, 0.26)} ${d(0, 0.24)} C${d(0.4, 0.26)} ${d(0.66, 0.36)} ${d(0.68, 0.72)} C${d(0.3, 0.92)} ${d(-0.3, 0.92)} ${d(-0.68, 0.72)} Z` : `M${d(-0.58, 0.7)} C${d(-0.54, 0.38)} ${d(-0.32, 0.27)} ${d(0, 0.25)} C${d(0.32, 0.27)} ${d(0.54, 0.38)} ${d(0.58, 0.7)} C${d(0.28, 0.9)} ${d(-0.28, 0.9)} ${d(-0.58, 0.7)} Z`, fill: cloth, grad: [shadeHex(cloth, 0.35), cloth, shadeHex(cloth, -0.2)], stroke: shadeHex(cloth, -0.45), w: 0.8},
    {t: 'path', d: `M${d(-0.13, 0.05)} L${d(-0.13, 0.3)} C${d(-0.06, 0.4)} ${d(0.06, 0.4)} ${d(0.13, 0.3)} L${d(0.13, 0.05)} Z`, fill: '#D9A27A'},
    {t: 'circle', cx: x, cy: y - 0.22 * r, r: 0.34 * r, fill: '#F0C09A', grad: ['#F9D9BC', '#E5AC82'], stroke: '#9C6B45', w: 0.7},
    {t: 'path', d: male ? `M${d(-0.36, -0.2)} C${d(-0.42, -0.72)} ${d(0.42, -0.74)} ${d(0.36, -0.2)} C${d(0.3, -0.42)} ${d(0.1, -0.46)} ${d(-0.12, -0.4)} C${d(-0.26, -0.38)} ${d(-0.32, -0.3)} ${d(-0.36, -0.2)} Z` : `M${d(-0.37, -0.12)} C${d(-0.42, -0.72)} ${d(0.42, -0.72)} ${d(0.37, -0.12)} C${d(0.3, -0.36)} ${d(0.12, -0.46)} ${d(0, -0.48)} C${d(-0.12, -0.46)} ${d(-0.3, -0.36)} ${d(-0.37, -0.12)} Z`, fill: hair, grad: [shadeHex(hair, 0.3), hair]},
    ...[-0.12, 0.12].map((k): Shape => ({t: 'circle', cx: x + k * r, cy: y - 0.18 * r, r: Math.max(0.9, 0.045 * r), fill: '#2B2823', o: 1})),
    {t: 'path', d: `M${d(-0.1, -0.03)} C${d(-0.04, 0.03)} ${d(0.04, 0.03)} ${d(0.1, -0.03)}`, stroke: '#9C4A3A', w: Math.max(0.8, 0.045 * r)},
  ];
}
export function pedigreeScene(fig: Fig): SceneData {
  const people = fig.people as Person[];
  const pairs = fig.pairs as [number, number][];
  const xs = people.map((p) => p.x);
  const ys = people.map((p) => p.y);
  const gap = Math.min(...people.flatMap((p, i) => people.slice(i + 1).filter((q) => Math.abs(q.y - p.y) < 1).map((q) => Math.abs(q.x - p.x))), 400);
  const rows = new Set(ys).size;
  const kx = Math.min(500 / (Math.max(...xs) - Math.min(...xs) || 1), 130 / gap * 1.2);
  const r = Math.min(29, 0.34 * gap * kx);
  const H = 104 + (rows - 1) * 126 + 104;
  const ky = ((rows - 1) * 126) / (Math.max(...ys) - Math.min(...ys) || 1);
  const at = (p: Person): XY => [W / 2 + (p.x - (Math.min(...xs) + Math.max(...xs)) / 2) * kx, 62 + (p.y - Math.min(...ys)) * ky];
  const now = (p: P) => people.map((q, i) => ({...q, sick: p[`s${i}`] === 1}));
  const memo = new Map<string, ReturnType<typeof solvePedigree>>();
  // đề đang hỏi: không nhãn kiểu gene, không danh sách giả thuyết; thầy cô chọn một giả thuyết thì chỉ báo phù hợp hay không
  const hide = !!fig.hide;
  const want = fig.want as Mode[] | undefined;
  const solve = (p: P, mode: Mode) => {
    const id = `${mode}|${p.q}|${people.map((_, i) => p[`s${i}`]).join('')}`;
    if (!memo.has(id)) {
      if (memo.size > 60) memo.clear();
      memo.set(id, solvePedigree(now(p), pairs, mode, p.q));
    }
    return memo.get(id)!;
  };
  const gapPx = gap * kx;
  const child = (i: number) => {
    const q = people[i];
    return `${q.male ? 'con trai' : 'con gái'} ${q.name}`;
  };
  /** người làm giả thuyết bị loại: trái ngay với bố mẹ của mình */
  const clash = (p: P, mode: Mode): string => {
    const q = now(p);
    const state = (sick: boolean) => (sick ? 'mắc bệnh' : 'không mắc bệnh');
    const woman = mode === 'y' ? q.findIndex((c) => !c.male && c.sick) : -1;
    if (woman >= 0) return `${q[woman].name} là nữ mà mắc bệnh`;
    const i = q.findIndex((c) => c.dad !== undefined && !solvePedigree([{...q[c.dad], dad: undefined}, {...q[c.mom!], dad: undefined}, {...c, dad: 0, mom: 1}], [[0, 1]], mode, p.q).ok);
    if (i < 0) return 'ghép cả sơ đồ lại thì không gán được kiểu gene cho mọi người';
    const [d, m] = [q[q[i].dad!], q[q[i].mom!]];
    return `${child(i)} ${state(q[i].sick)} mà ${d.sick === m.sick ? `cả bố ${d.name} và mẹ ${m.name} đều ${state(d.sick)}` : `bố ${d.name} ${state(d.sick)}, mẹ ${m.name} ${state(m.sick)}`}`;
  };
  const start: P = Object.fromEntries([['q', 0.05], ...people.map((q, i) => [`s${i}`, q.sick ? 1 : 0])]);
  const all = Object.keys(MODES) as Mode[];
  const first = want ? want.find((m) => solve(start, m).ok) ?? want[0] : hide ? '?' : all.find((m) => solve(start, m).ok) ?? 'ar';
  const couple = (j: number) => pairs[j].map((k) => people[k].name).join(' × ');
  // cặp cuối cùng là cặp thường được hỏi "sinh con tiếp theo"
  const depth = (j: number) => people[pairs[j][0]].y;
  const ask = (fig.ask as number | undefined) ?? pairs.map((_, j) => j).reduce((a, j) => (depth(j) >= depth(a) ? j : a), 0);
  return {
    viewBox: [W, H],
    choices: [
      {key: 'mode', label: 'Giả thuyết: gene gây bệnh là', value: first, options: [...(hide && !want ? [['?', 'Chưa chọn'] as [string, string]] : []), ...all.map((m): [string, string] => [m, MODES[m]])]},
      {key: 'tap', label: 'Chạm vào người để', value: 'see', options: [['see', 'Xem kiểu gene'], ['flip', 'Đổi mắc bệnh / không']]},
      {key: 'who', label: 'Đang xem', value: String(people.findIndex((q) => q.dad !== undefined && !q.sick) >= 0 ? people.findIndex((q) => q.dad !== undefined && !q.sick) : 0), options: people.map((q, i) => [String(i), q.name])},
    ],
    sliders: [slider('q', 'Tần số allele gây bệnh ở người ngoài gia đình', '', 0.01, 0.5, 0.01, 0.05)],
    toggles: people.map((q, i) => ({key: `s${i}`, label: `${q.name} mắc bệnh`, value: q.sick, when: ['tap', ['flip']] as [string, string[]]})),
    tap: (x, y, p, s) => {
      const i = people.findIndex((q) => Math.hypot(at(q)[0] - x, at(q)[1] - y) < r + 12);
      if (i < 0) return null;
      return s.tap === 'flip' ? [`s${i}`, p[`s${i}`] === 1 ? 0 : 1] : ['who', String(i)];
    },
    draw: (p, _t, s) => {
      const mode = s.mode as Mode;
      const R = s.mode === '?' ? {ok: false, geno: [], next: []} : solve(p, mode);
      const out: Shape[] = [];
      const levels = [...new Set(ys)].sort((a, b) => a - b);
      // mỗi thế hệ một dải nền có số La Mã
      levels.forEach((lv, k) => {
        const y = 62 + (lv - levels[0]) * ky;
        out.push({t: 'rect', x: 6, y: y - 52, w: W - 12, h: 112, rx: 12, fill: k % 2 ? '#EFE8F4' : '#EAF1F6', o: 0.75}, {t: 'circle', cx: 26, cy: y, r: 13, fill: '#FFFFFF', stroke: '#8A8478', w: 1.2, o: 1}, txt(26, y + 5, ['I', 'II', 'III', 'IV', 'V', 'VI'][k] ?? String(k + 1), {size: 14, bold: true, halo: false}));
      });
      const line = (x1: number, y1: number, x2: number, y2: number) => out.push(ln(x1, y1, x2, y2, {stroke: '#4A453D', w: 2.6}));
      for (const [a, b] of pairs) {
        const [A, B] = [at(people[a]), at(people[b])];
        line(A[0], A[1], B[0], B[1]);
        const kids = people.filter((q) => q.dad !== undefined && [q.dad, q.mom].includes(a) && [q.dad, q.mom].includes(b)).map(at);
        if (!kids.length) continue;
        const [m, y] = [(A[0] + B[0]) / 2, A[1] + 67];
        line(m, A[1], m, y);
        line(Math.min(m, ...kids.map((k) => k[0])), y, Math.max(m, ...kids.map((k) => k[0])), y);
        kids.forEach((k) => line(k[0], y, k[0], k[1]));
      }
      people.forEach((q, i) => {
        const [x, y] = at(q);
        const sick = p[`s${i}`] === 1;
        if (s.who === String(i) && s.tap === 'see') out.push(q.male ? {t: 'rect', x: x - r - 5, y: y - r - 5, w: 2 * r + 10, h: 2 * r + 10, rx: 7, fill: '#F59E0B'} : {t: 'circle', cx: x, cy: y, r: r + 5, fill: '#F59E0B', stroke: '#F59E0B', w: 1});
        const look = {fill: sick ? '#B3372B' : '#F2F6FB', grad: sick ? ['#E07565', '#B3372B', '#8E1F18'] : ['#FFFFFF', '#E6EEF6', '#CBDAE9'], stroke: sick ? '#5E130E' : '#33424F'};
        out.push(q.male ? {t: 'rect', x: x - r, y: y - r, w: 2 * r, h: 2 * r, rx: 6, ...look, sw: 2.4} : {t: 'circle', cx: x, cy: y, r, ...look, w: 2.4});
        const sure = R.ok && !hide ? R.geno[i].findIndex((v) => v > 1 - 1e-9) : -1;
        // người bình thường nhưng chắc chắn mang gene bệnh: tô nửa bên phải
        if (!sick && sure >= 0 && /[aᵃ]/.test(genoName(mode, q.male, sure)) && /[Aᴬ]/.test(genoName(mode, q.male, sure))) out.push({t: 'path', d: q.male ? `M${x} ${y - r + 1} h${r - 3} q2 0 2 2 v${2 * r - 6} q0 2 -2 2 h${3 - r} Z` : `M${x} ${y - r + 1} A${r - 1} ${r - 1} 0 0 1 ${x} ${y + r - 1} Z`, fill: '#DB8A7E', o: 0.8});
        out.push(...bust(x, y, r, q.male, sick, levels.indexOf(q.y)));
        out.push(txt(x + r * 0.55 + 4, y - r - 7, q.name, {size: 12.5, bold: true, fill: '#6B6459', anchor: 'start'}));
        if (hide) return void out.push(txt(x, y + r + 19, '?', {size: 14, bold: true, fill: C.blue}));
        if (!R.ok) return;
        const known = R.geno[i].map((v, k) => ({v, k})).filter((g) => g.v > 1e-9);
        const names = known.map((g) => genoName(mode, q.male, g.k));
        const one = names.join(' / ');
        // hai khả năng mà người đứng sát nhau: viết hai dòng cho khỏi đè sang bên cạnh
        const rows = names.length > 1 && one.length * 6.6 > gapPx - 8 ? [`${names[0]} /`, names[1]] : [one];
        rows.forEach((w, j) => out.push(txt(x, y + r + 19 + j * 13, w, {size: names.length === 1 ? 14 : 12, bold: true, fill: names.length === 1 ? C.blue : C.purple, halo: true})));
      });
      const ly = H - 40;
      const key = [['nam', true, false], ['nữ', false, false], ['nam, nữ mắc bệnh', true, true]] as const;
      key.forEach(([w, male, sick], k) => {
        const x = 176 + k * 92;
        const paint = {fill: sick ? '#B3372B' : '#FFFFFF', stroke: '#33424F'};
        out.push(male ? {t: 'rect', x: x - 7, y: ly - 7, w: 14, h: 14, rx: 2.5, ...paint, sw: 1.6} : {t: 'circle', cx: x, cy: ly, r: 7, ...paint, w: 1.6, o: 1}, ...(sick ? [{t: 'circle', cx: x + 18, cy: ly, r: 7, ...paint, w: 1.6, o: 1} as Shape] : []), txt(x + (sick ? 32 : 13), ly + 4.5, w, {size: 12.5, anchor: 'start'}));
      });
      const others = all.filter((m) => m !== mode && solve(p, m).ok).length;
      if (hide) out.push(txt(W / 2, H - 14, s.mode === '?' ? 'Chọn một giả thuyết để thử với sơ đồ' : `Giả thuyết "${MODES[mode]}": ${R.ok ? 'phù hợp với sơ đồ' : 'không phù hợp'}`, {size: 14, bold: true, fill: s.mode === '?' ? C.grey : R.ok ? C.green : C.red}));
      else out.push(txt(W / 2, H - 14, R.ok ? `Sơ đồ phù hợp với giả thuyết: ${MODES[mode]}${others ? `. Còn ${others} giả thuyết khác cũng phù hợp` : ''}` : `Loại giả thuyết "${MODES[mode]}": không gán được kiểu gene`, {size: 14, bold: true, fill: R.ok ? C.green : C.red}));
      return out;
    },
    readouts: [
      {label: 'Các giả thuyết còn phù hợp', value: (p) => hide ? '?' : all.filter((m) => solve(p, m).ok).map((m) => MODES[m]).join('; ') || 'không có (xem lại sơ đồ)'},
      {label: 'Kiểu gene của người đang xem', value: (p, _t, s) => {
        if (hide) return '?';
        const R = solve(p, s.mode as Mode);
        const q = people[Number(s.who)];
        if (!R.ok) return '–';
        const known = R.geno[Number(s.who)].map((v, k) => ({v, k})).filter((g) => g.v > 1e-9);
        return `${q.name}: ${known.length === 1 ? 'chắc chắn ' : ''}${known.map((g) => `${known.length === 1 ? '' : `${CALC + asFraction(g.v)} `}${genoName(s.mode as Mode, q.male, g.k)}`).join(', ')}`;
      }},
      {label: `Con tiếp theo của ${couple(ask)} mắc bệnh`, value: (p, _t, s) => {
        if (hide) return '?';
        const R = solve(p, s.mode as Mode);
        const n = R.next[ask];
        const of = (v: number) => CALC + asFraction(v);
        return !R.ok ? '–' : Math.abs(n.son - n.daughter) < 1e-9 ? of(n.any) : `${of(n.any)} (con trai ${of(n.son)}, con gái ${of(n.daughter)})`;
      }},
    ],
    tell: (p, _t, s) => {
      const mode = s.mode as Mode;
      const i = Number(s.who);
      const q = now(p)[i];
      if (s.mode === '?') return `Sơ đồ có ${people.length} người. Đang xem ${people[i].name} là ${q.male ? 'nam' : 'nữ'} ${q.sick ? 'mắc bệnh' : 'không mắc bệnh'}. Hãy chọn một giả thuyết rồi tìm gia đình nhỏ nào ủng hộ hay loại nó.`;
      const R = solve(p, mode);
      const hyp = {ar: 'gene lặn trên nhiễm sắc thể thường', ad: 'gene trội trên nhiễm sắc thể thường', xr: 'gene lặn trên nhiễm sắc thể X', xd: 'gene trội trên nhiễm sắc thể X', y: 'gene trên nhiễm sắc thể Y'}[mode];
      if (!R.ok) return `Loại giả thuyết ${hyp}: ${clash(p, mode)}. ${mode === 'ar' ? 'Bố mẹ cùng mang hai allele lặn thì mọi con đều mắc bệnh' : mode === 'ad' ? 'Con mắc bệnh phải nhận allele trội từ bố hoặc mẹ mắc bệnh' : mode === 'y' ? 'Gene trên Y chỉ truyền từ bố sang con trai' : 'Con trai nhận X từ mẹ, con gái nhận X từ cả bố và mẹ'}.`;
      if (hide) return `Giả thuyết ${hyp} phù hợp với sơ đồ. Em thử thêm các giả thuyết khác trước khi kết luận.`;
      const names = R.geno[i].map((v, k) => ({v, k})).filter((g) => g.v > 1e-9).map((g) => genoName(mode, q.male, g.k));
      const why = mode === 'y' ? (q.male ? 'Con trai nhận nguyên Y của bố' : 'Nữ không có nhiễm sắc thể Y')
        : mode[0] === 'x' && q.male ? 'Nam chỉ có một nhiễm sắc thể X, nhận từ mẹ'
          : names.length > 1 ? `Có một allele ${mode[1] === 'r' ? 'lặn vẫn không phát bệnh' : 'trội đã phát bệnh'} nên chưa phân biệt được hai kiểu gene`
            : mode[1] === 'r' ? (q.sick ? 'Phải đủ hai allele lặn mới phát bệnh' : /a|ᵃ/.test(names[0]) ? 'Người này khỏe nhưng bố mẹ hoặc con cho thấy có mang allele lặn' : 'Người này không mang allele lặn') : q.sick ? 'Chỉ cần một allele trội là phát bệnh' : 'Không có allele trội nào thì mới khỏe';
      return `${q.name} là ${q.male ? 'nam' : 'nữ'} ${q.sick ? 'mắc bệnh' : 'không mắc bệnh'}, nếu do ${hyp} thì kiểu gene là ${names.join(' hoặc ')}. ${why}.`;
    },
    grip: {key: 'who', name: 'người đang xem', at: (_p, s) => at(people[Number(s.who)])},
    tryIt: 'Đổi giả thuyết và tìm người làm giả thuyết đó bị loại.',
    see: 'Bố mẹ bình thường sinh con gái mắc bệnh thì gene bệnh là gene lặn trên NST thường.',
    note: 'Ô vuông là nam, hình tròn là nữ, tô đậm là mắc bệnh. Xét một gene hai allele, không tính đột biến mới. Người ngoài gia đình tính theo tần số allele của quần thể.',
  };
}
