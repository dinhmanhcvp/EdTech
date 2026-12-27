/**
 * Kể hiện tượng đang xảy ra trong mạch cho học sinh không nhìn thấy hình: dòng điện đi qua đâu, chia nhánh ra sao, đèn nào sáng hơn vì sao,
 * chỗ nào ngừng. Nói bằng mức (gấp khoảng hai lần, sáng mờ) thay cho số đo, nên lời chỉ đổi khi hiện tượng đổi, không đổi theo từng khung hình.
 * Nhiều nhất hai câu: lời nằm ngay dưới mô hình, dài thêm một dòng là mô hình nhỏ đi một chút.
 */
import type {P} from '../presets/types';
import {HIDE} from '../problem/veil';
import {bypassed, forked, isDiode, isSource, touching, treeOf, type Circuit, type Part, type PartKind, type Solution, type Tree} from './netlist';
import {called, glowOf, hertz, isLoad, isSeries, key, phase, powerOf, type CircuitState, type Stage} from './model';

const MAX = 178;
const list = (xs: string[], last = ' và ') => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')}${last}${xs[xs.length - 1]}`);
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
const COUNT = ['', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám'];
const count = (n: number) => COUNT[n] ?? String(n);
const byName = (a: Part, b: Part) => a.name.localeCompare(b.name, 'vi');
const names = (qs: Part[]) => list([...new Set(qs)].map((q) => q.name));
/** ít linh kiện thì gọi cả loại ("đèn Đ₁"), nhiều hơn thì gọi tên, nhiều quá thì đếm */
const few = (qs: Part[]) => (qs.length < 3 ? list(qs.map(called)) : qs.length < 6 ? names(qs) : `cả ${count(qs.length)} linh kiện phía sau`);

/** hai điều quan trọng nhất nói gọn trong `MAX` kí tự; mỗi điều là một câu hoặc vài cách nói từ đầy đủ tới gọn */
const two = (...says: (string | string[])[]): string => {
  const [a, ...rest] = says.map((x) => [x].flat().filter(Boolean).map((s) => cap(/[.!?]$/.test(s) ? s : `${s}.`))).filter((x) => x.length);
  if (!a) return '';
  for (const b of rest) for (const x of a) for (const y of b) if (x.length + y.length < MAX) return `${x} ${y}`;
  return a.find((x) => x.length <= MAX) ?? a[a.length - 1];
};

const leaves = (t: Tree): Part[] => ('q' in t ? [t.q] : t.kids.flatMap(leaves));
type Fork = Extract<Tree, {op: string}>;
const forksOf = (t: Tree): Fork[] => ('q' in t ? [] : [...(t.op === '∥' ? [t] : []), ...t.kids.flatMap(forksOf)]);
/** đường đi qua một cụm: "qua khóa K và R₁, chia hai nhánh (R₂; R₃ và R₄) rồi nhập lại"; `full` = false thì không kể từng nhánh */
const route = (t: Tree, full: boolean): string => {
  const out: string[] = [];
  let run: Part[] = [];
  const flush = () => {
    if (run.length) out.push(`qua ${full ? list(run.map(called)) : names(run)}`);
    run = [];
  };
  for (const x of 'q' in t || t.op === '∥' ? [t] : t.kids) {
    if ('q' in x) run.push(x.q);
    else {
      flush();
      out.push(`chia ${count(x.kids.length)} nhánh${full ? ` (${x.kids.map((y) => names(leaves(y))).join('; ')})` : ''} rồi nhập lại`);
    }
  }
  flush();
  return out.join(', ');
};

/** nhiều nguồn một chiều: nguồn nào phát, nguồn nào được nạp, nguồn nào không có dòng */
export const sourceTell = (srcs: Part[], now: Solution, scale: number): string => {
  const [give, take] = [-1, 1].map((k) => srcs.filter((q) => k * now.i[q.id] > 1e-3 * scale));
  const idle = srcs.filter((q) => !give.includes(q) && !take.includes(q));
  if (take.length) return `${few(give)} mạnh hơn nên đẩy dòng chạy ngược vào ${few(take)}: ${names(give)} phát điện, ${names(take)} được nạp`;
  return idle.length ? `Chỉ ${few(give)} đẩy dòng vào mạch, ${few(idle)} không có dòng chạy qua` : `${few(give)} cùng đẩy dòng vào mạch`;
};
/** "Bản chất" của đúng mạch đang vẽ: chỉ nói tới thứ có trong mạch (không có khóa thì không nhắc khóa, xoay chiều thì không nói "từ cực dương về cực âm") */
export function whyOf(c: Circuit, mode: CircuitState['mode']): string {
  const has = (...ks: PartKind[]) => c.parts.some((q) => ks.includes(q.kind));
  const say: string[] = [];
  if (mode === 'dc') {
    say.push('Mạch khép kín thì dòng điện đi từ cực dương của nguồn, qua các linh kiện rồi về cực âm.');
    if (has('capacitor')) say.push('Hai bản tụ không chạm nhau nên nhánh có tụ chỉ có dòng trong lúc tụ nạp hoặc phóng.');
    if (has('capacitor') && has('inductor')) say.push('Tụ phóng qua cuộn cảm thì năng lượng chuyển qua lại giữa hai bên nên dòng đổi chiều nhiều lần.');
    else if (has('inductor')) say.push('Cuộn cảm chỉ chống lại lúc dòng thay đổi, dòng đã ổn định thì nó như một đoạn dây.');
    if (c.parts.some(isDiode)) say.push(`${has('diode') ? 'Diode' : 'LED'} chỉ cho dòng đi theo một chiều, mắc ngược thì chặn lại.`);
    if (say.length < 3 && forked(c)) say.push('Gặp chỗ rẽ thì dòng chia ra, nhánh dễ đi được phần nhiều hơn.');
    else if (say.length < 3 && c.parts.filter(isLoad).length > 1) say.push('Chỉ có một đường đi nên dòng qua mọi linh kiện bằng nhau, linh kiện cản nhiều hơn chiếm phần hiệu điện thế lớn hơn.');
  } else if (mode === 'mixed') {
    say.push('Nguồn xoay chiều đẩy dòng tới rồi kéo lui.');
    say.push(c.parts.some(isDiode) ? 'Diode chỉ mở theo một chiều, chiều kia thì chặn, nên nhánh có diode chỉ có dòng một chiều.' : 'Nguồn một chiều chỉ đẩy về một phía. Dòng trong mạch là tổng của hai phần ấy.');
    if (c.parts.some(isDiode) && has('capacitor')) say.push('Tụ tích điện lúc nguồn mạnh rồi nhả ra lúc nguồn yếu nên dòng qua tải đỡ nhấp nhô.');
  } else {
    say.push('Nguồn xoay chiều đổi chiều liên tục nên các hạt mang điện chỉ rung qua lại, không chạy hết vòng.');
    if (has('transformer')) say.push('Dòng ở cuộn sơ cấp làm từ trường trong lõi sắt đổi liên tục, từ trường ấy sinh ra điện áp ở cuộn thứ cấp.');
    if (has('capacitor')) say.push('Tụ nạp rồi phóng theo nhịp ấy nên trong dây vẫn có dòng, dù hạt không đi xuyên qua tụ.');
    if (has('inductor')) say.push('Cuộn cảm chống lại mọi thay đổi của dòng nên dòng qua nó lên đỉnh sau điện áp.');
    if (say.length < 2) say.push('Điện trở chỉ cản dòng nên dòng và điện áp lên đỉnh cùng lúc.');
  }
  if (say.length < 4 && has('switch')) say.push('Khóa mở là đứt vòng kín nên phần mạch ấy ngừng.');
  if (say.length < 4 && has('spdt')) say.push('Khóa hai vị trí gạt sang bên nào thì dòng đi đường bên ấy.');
  return say.join(' ');
}
export function tellOf(c: Circuit, st: CircuitState, p: P, now: Solution, stage: Stage | null, scale: number): string {
  const {sol, wiring, mode} = st;
  const amps = (q: Part) => Math.abs((mode === 'dc' ? now : sol).i[q.id]);
  const runs = (q: Part) => amps(q) > 1e-3 * scale;
  const loads = c.parts.filter(isLoad).sort(byName);
  const lamps = loads.filter((q) => q.kind === 'lamp');
  const srcs = c.parts.filter(isSource).sort(byName);
  const glow = (q: Part) => glowOf(q, st, mode === 'dc' ? now : null);

  /** đèn, động cơ, LED: sáng mạnh hay mờ, cái nào hơn và vì sao */
  const shine = (): string[] => {
    const lit = lamps.filter((q) => glow(q) > 0.02).sort((a, b) => powerOf(st, b) - powerOf(st, a));
    const motor = loads.find((q) => q.kind === 'motor' && runs(q));
    const led = c.parts.find((q) => q.kind === 'led' && runs(q));
    const spins = motor ? `${cap(called(motor))} ${glow(motor) > 0.5 ? 'quay nhanh' : glow(motor) > 0.02 ? 'quay chậm' : 'có dòng nhưng quá yếu nên chưa quay'}` : '';
    const and = (s: string) => (spins ? `${spins}, ${s}` : s);
    if (!lit.length) {
      if (lamps.some(runs)) return [and(`${few(lamps.filter(runs))} có dòng đi qua nhưng quá yếu nên dây tóc chưa nóng tới mức phát sáng`)];
      return [spins || (led && !st.blown.includes(led) ? `${called(led)} sáng vì được mắc đúng chiều và đủ hiệu điện thế` : '')];
    }
    const [a, z] = [lit[0], lit[lit.length - 1]];
    // đèn có số ghi: cùng thang với dòng số đo trên hình (bình thường từ 0,9 đến 1,15 công suất định mức)
    const level = (g: number) => (g > 1.15 ? 'sáng chói, dễ cháy, vì công suất vượt quá số ghi trên đèn'
      : a.rated ? (g > 0.9 ? 'sáng bình thường vì nhận đúng công suất ghi trên đèn' : 'sáng yếu vì công suất nhận được nhỏ hơn số ghi trên đèn')
      : g > 0.7 ? 'sáng mạnh vì nhận công suất lớn' : g > 0.25 ? 'sáng vừa' : 'chỉ sáng mờ vì công suất nhận được còn nhỏ');
    if (lit.length === 1) return [and(`${called(a)} ${level(glow(a))}`)];
    if (powerOf(st, a) < 1.06 * powerOf(st, z)) return [and(`các đèn ${names([...lit].sort(byName))} sáng như nhau vì nhận cùng một công suất`)];
    const same = (x: Record<string, number>) => Math.abs(Math.abs(x[a.id]) - Math.abs(x[z.id])) < 0.03 * Math.abs(x[a.id]);
    const why = same(sol.i) ? `hai đèn có cùng dòng mà ${a.name} có điện trở lớn hơn` : same(sol.u) ? `hai đèn có cùng hiệu điện thế mà ${a.name} có điện trở nhỏ hơn` : amps(a) > amps(z) ? `dòng qua ${a.name} lớn hơn` : `hiệu điện thế hai đầu ${a.name} lớn hơn`;
    const who = lit.length === 2 ? `${called(a)} sáng hơn ${called(z)}` : `${called(a)} sáng nhất, ${called(z)} mờ nhất`;
    return [and(`${who} vì ${why}`), and(who)];
  };
  /** những chỗ không có dòng trong khi phần còn lại vẫn chạy */
  const dead = (): string => {
    // khóa mở là lí do đứng trước: LED, tụ nằm sau khóa mở thì tắt vì khóa, không phải vì chúng
    const open = c.parts.filter((q) => q.kind === 'switch' && !st.st[q.id].closed).sort(byName);
    const after = (q: Part) => wiring.behind(q).filter((x) => !runs(x));
    const cut = open.filter((q) => after(q).length);
    if (cut.length) {
      const off = [...new Set(cut.flatMap(after))].sort(byName);
      const main = off.filter((x) => x.kind !== 'diode');
      return `${few(cut)} đang mở, vì thế ${few(main.length ? main : off)} không có dòng`;
    }
    for (const q of c.parts) {
      if (q.kind === 'capacitor' && mode === 'dc' && !runs(q) && !st.idle.has(q.id) && Math.abs(sol.u[q.id]) > 0.01) return `Tụ ${q.name} đã nạp đầy nên không còn dòng qua nhánh của nó`;
      if (!(isDiode(q) && mode === 'dc' && !runs(q) && wiring.lives(q))) continue;
      const lost = after(q).filter((x) => !isDiode(x)).sort(byName);
      const why = `${called(q)} ${sol.u[q.id] < -0.05 ? 'mắc ngược chiều nên chặn dòng' : 'chưa đủ hiệu điện thế để mở'}`;
      return lost.length ? `${why}, vì thế ${few(lost)} không có dòng` : why;
    }
    const by = loads.filter((q) => !runs(q) && bypassed(c, q));
    return by.length ? `Có dây nối tắt hai đầu ${few(by)} nên dòng đi hết qua dây, không đi qua ${by.length > 1 ? 'chúng' : 'nó'}` : '';
  };
  /** linh kiện nhạy với môi trường, con chạy: đang ở mức nào */
  const mood = (): string => {
    const q = c.parts.find((x) => x.kind === 'thermistor' || x.kind === 'ldr' || x.kind === 'pot');
    if (!q || !runs(q)) return '';
    if (q.kind === 'pot') {
      const x = p[key(q, 'x')];
      const [mc, cn] = (sol.i2[q.id] ?? [0, 0]).map(Math.abs);
      const spot = x < 25 ? 'gần đầu M' : x > 75 ? 'gần đầu N' : 'ở quãng giữa';
      const [part, share] = cn < 0.01 * mc ? ['MC', x] : mc < 0.01 * cn ? ['CN', 100 - x] : ['', 0];
      return `Con chạy của ${q.name} ${spot}${part ? `, dòng chỉ qua phần ${part} đang ${share < 25 ? 'ngắn nên ít bị cản' : share > 75 ? 'dài nên bị cản nhiều' : 'dài chừng một nửa'}` : ', chia biến trở thành hai phần có dòng khác nhau'}`;
    }
    const heat = q.kind === 'thermistor';
    const x = p[key(q, heat ? 't' : 'x')];
    const [low, high] = heat ? [15, 45] : [50, 300];
    if (x > high) return `${called(q)} ${heat ? 'đang nóng' : 'được chiếu sáng mạnh'} nên điện trở của nó nhỏ, dòng đi qua dễ`;
    if (x < low) return `${called(q)} ${heat ? 'đang lạnh' : 'ở chỗ tối'} nên điện trở của nó lớn, dòng bị cản nhiều`;
    return `${called(q)} ${heat ? 'ở nhiệt độ phòng: hơ nóng' : 'được chiếu sáng vừa phải: rọi sáng'} thêm thì điện trở của nó giảm`;
  };

  // đề đang hỏi nhánh giữa mạch cầu mà đáp số là 0: không kết luận hộ
  const asked = c.parts.find((q) => q.ask && Math.abs((q.kind === 'voltmeter' ? sol.u : sol.i)[q.id]) < 1e-4);
  if (asked && st.flows && mode === 'dc') return two('Dòng từ nguồn chia vào các nhánh của mạch cầu rồi nhập lại', `Em so điện thế ở hai đầu ${called(asked)} rồi đoán xem nhánh giữa thế nào`);
  if (!srcs.length) return 'Mạch chưa có nguồn điện nên không có gì đẩy các hạt mang điện đi: chúng đứng yên trong dây.';
  if (st.short && !st.blown.length)
    return two(st.status.replace('ĐOẢN MẠCH', 'Đoản mạch'), [
      ...(loads.some((q) => wiring.lives(q)) ? ['Dòng dồn cả vào đường gần như không bị cản này nên dây và nguồn nóng lên rất nhanh, các linh kiện khác hầu như không có dòng'] : []),
      'Dòng rất lớn nên dây và nguồn nóng lên rất nhanh',
    ]);
  if (st.blown.length) {
    const [rest, lost] = [loads.filter(runs), loads.filter((q) => !runs(q) && !st.blown.includes(q))];
    return two(st.status, lost.length ? `Chỗ ấy thành hở nên ${few(lost)} ngừng theo${rest.length ? `, ${few(rest)} vẫn có dòng` : ''}` : '', rest.length ? `${few(rest)} vẫn có dòng` : 'Cả mạch không còn dòng điện');
  }

  // ---- mạch có tụ, cuộn cảm đang thay đổi: kể theo giai đoạn
  if (stage) {
    const {q} = stage;
    // một tụ hay một cuộn cảm thì dòng qua đèn đi một mạch tới số ổn định: biết đèn đang sáng dần hay mờ dần
    const lamp = c.parts.filter((x) => x.kind === 'capacitor' || x.kind === 'inductor').length === 1 ? lamps.find((x) => Math.abs(Math.abs(now.i[x.id]) - Math.abs(sol.i[x.id])) > 0.05 * scale) : undefined;
    const fade = lamp ? `, ${called(lamp)} ${Math.abs(now.i[lamp.id]) > Math.abs(sol.i[lamp.id]) ? 'mờ dần' : 'sáng dần'}` : '';
    const say: Record<Stage['kind'], [string, string]> = {
      charge: [`Tụ ${q.name} đang nạp: điện tích dồn dần lên hai bản, càng nhiều thì càng đẩy lại nguồn`, `Vì thế dòng nạp lúc đầu mạnh rồi yếu dần tới khi ngừng${fade}`],
      discharge: [`Tụ ${q.name} đang phóng: nó làm nguồn, đẩy điện tích trên hai bản chạy qua mạch`, `Điện tích vơi dần nên hiệu điện thế và dòng yếu dần, nhanh lúc đầu, chậm về sau${fade}`],
      swing: [`Tụ ${q.name} phóng hết điện thì cuộn cảm giữ cho dòng chạy tiếp và nạp ngược lại tụ, cứ thế lặp lại như con lắc`, 'Điện trở trong mạch làm dao động yếu dần'],
      rise: [`Vừa có điện, cuộn cảm ${q.name} sinh ra suất điện động chống lại sự tăng của dòng`, `Vì thế dòng không vọt lên ngay mà lớn dần rồi mới ổn định${fade}`],
      fall: [`Dòng đang giảm và cuộn cảm ${q.name} chống lại sự giảm đó`, `Năng lượng của từ trường đẩy dòng chạy tiếp theo chiều cũ thêm một lúc rồi mới tắt${fade}`],
      empty: [`Tụ ${q.name} chưa tích điện nên chưa có gì để phóng, mạch đứng yên`, 'Gạt khóa sang chốt nối với nguồn để nạp cho tụ trước'],
    };
    return two(...say[stage.kind]);
  }

  if (!st.flows) {
    const full = c.parts.find((q) => q.kind === 'capacitor');
    if (st.blocked && full) return two(`Tụ ${full.name} đã nạp đầy, hiệu điện thế của tụ cân bằng với nguồn nên không còn gì đẩy dòng qua`, loads.length ? `Giữa hai bản tụ là lớp cách điện nên ${few(loads)} không có dòng` : 'Giữa hai bản tụ là lớp cách điện');
    const off = c.parts.filter((q) => q.kind === 'switch' && !st.st[q.id].closed).sort(byName);
    const ways = c.parts.filter((q) => q.kind === 'spdt').sort(byName);
    const still = `Các hạt mang điện trong dây đứng yên${lamps.length ? `, đèn ${names(lamps)} tắt` : loads.length ? `, ${loads.length > 2 ? 'không linh kiện nào' : `${few(loads)} không`} có dòng điện` : ''}`;
    if (off.length && !wiring.starved.length) return two(`${few(off)} đang mở nên không có vòng kín nào cho dòng ${mode === 'dc' ? 'đi từ cực dương về cực âm' : 'chạy qua'}`, still);
    if (ways.length && !wiring.starved.length) return two(`${few(ways)} đang gạt sang chốt không khép kín được mạch`, still);
    return two(st.status, still);
  }
  if (wiring.starved.length || wiring.robbed.length) return two(st.status, shine());

  // ---- mạch có dòng: điều đáng nói nhất, rồi tới điều thứ hai
  const iron = c.parts.find((q) => q.kind === 'transformer');
  if (iron && mode === 'dc') return two(st.status, shine());
  if (iron && mode === 'ac') {
    const n = p[key(iron, 'n')];
    return two(
      ['Dòng xoay chiều ở cuộn sơ cấp làm từ trường trong lõi sắt đổi liên tục và sinh ra điện áp ở cuộn thứ cấp', 'Từ trường đổi liên tục trong lõi sắt sinh ra điện áp ở cuộn thứ cấp'],
      !loads.some(runs) ? 'Cuộn thứ cấp đang hở nên có điện áp mà không có dòng' : n < 0.98 ? 'Cuộn thứ cấp ít vòng hơn nên điện áp ra thấp hơn điện áp vào' : n > 1.02 ? 'Cuộn thứ cấp nhiều vòng hơn nên điện áp ra cao hơn điện áp vào' : 'Hai cuộn có số vòng như nhau nên điện áp ra bằng điện áp vào',
    );
  }
  if (srcs.length > 1) {
    const top = [...loads].sort((a, b) => amps(b) - amps(a))[0];
    return two(
      mode !== 'dc'
        ? `Mạch có ${count(srcs.length)} nguồn cùng tác dụng, dòng ở mỗi nhánh là tổng tác dụng của chúng`
        : sourceTell(srcs, now, scale),
      dead(), shine(), top && loads.length > 1 ? `Dòng qua ${called(top)} lớn nhất` : '',
    );
  }
  if (mode === 'mixed') {
    const load = loads.find(runs);
    if (!load || !st.avg) return two('Nguồn xoay chiều đẩy dòng tới rồi kéo lui, nhưng diode chỉ cho dòng qua theo một chiều', shine());
    const {lo, hi, at} = st.avg;
    const top = Math.max(Math.abs(lo[load.id]), Math.abs(hi[load.id]));
    const T = 1 / hertz(c, st.st);
    // phần thời gian trong một chu kì mà tải gần như không có điện: chỉnh lưu nửa chu kì thì khoảng một nửa
    const idx = c.parts.flatMap((q) => ((q.kind === 'pot' || q.kind === 'spdt' || q.kind === 'transformer') && q.c ? [q, q] : [q])).indexOf(load);
    const rest = Array.from({length: 40}, (_, k) => Math.abs(at((k * T) / 40).i[idx])).filter((i) => i < 0.03 * Math.max(...Object.values(st.avg!.i), 1e-9)).length / 40;
    return two(
      ['Nguồn xoay chiều đẩy dòng tới rồi kéo lui, nhưng diode chỉ cho dòng qua theo một chiều', 'Diode chỉ cho dòng qua theo một chiều'],
      lo[load.id] * hi[load.id] < -1e-3 * top * top
        ? `Dòng qua ${called(load)} vẫn đổi chiều`
        : Math.min(Math.abs(lo[load.id]), Math.abs(hi[load.id])) > 0.8 * top
          ? `Tụ tích điện lúc nguồn mạnh rồi nhả ra lúc nguồn yếu nên dòng qua ${called(load)} gần như phẳng`
          : rest > 0.35
            ? `Dòng qua ${called(load)} đến từng nhịp: nửa chu kì có, nửa chu kì nghỉ`
            : `Dòng qua ${called(load)} luôn cùng chiều ở cả hai nửa chu kì, mạnh lên rồi yếu đi không nghỉ`,
    );
  }

  const src = st.src!;
  const most = () => ((on) => (on.length > 1 ? `Dòng qua ${called(on[0])} lớn nhất, qua ${called(on[on.length - 1])} nhỏ nhất` : ''))([...loads].sort((a, b) => amps(b) - amps(a)));
  const tree = treeOf(c, st.st, (q) => (q.kind === 'voltmeter' || (q.kind === 'switch' && !st.st[q.id].closed) || (q.kind === 'capacitor' && mode === 'dc') || (isDiode(q) && !runs(q)) || wiring.middle.includes(q) ? 'open' : 'edge'));
  if (mode === 'ac') {
    const d = phase(st, src);
    const [L, C] = [c.parts.some((q) => q.kind === 'inductor'), c.parts.some((q) => q.kind === 'capacitor')];
    const lag = Math.abs(d) > 75 ? 'gần một phần tư chu kì' : Math.abs(d) > 30 ? 'rõ rệt' : 'một chút';
    const beat =
      Math.abs(d) >= 5
        ? d > 0
          ? `Điện áp lên đỉnh trước, dòng lên đỉnh sau ${lag}, vì cuộn cảm luôn chống lại sự thay đổi của dòng`
          : `Dòng lên đỉnh trước, điện áp lên đỉnh sau ${lag}, vì dòng phải chảy vào tụ thì điện áp giữa hai bản mới tăng`
        : L && C
          ? isSeries(c, st.arr) ? HIDE + 'Mạch cộng hưởng: tác dụng của cuộn cảm và tụ khử nhau nên dòng lớn nhất và cùng nhịp với điện áp' : HIDE + 'Tác dụng của cuộn cảm và tụ gần như khử nhau nên dòng của nguồn cùng nhịp với điện áp'
          : 'Dòng và điện áp lên đỉnh cùng lúc';
    return two(beat, dead(), shine(), [...(tree ? [`Dòng điện đổi chiều liên tục, chạy tới rồi chạy lui ${route(tree, false)}`] : []), 'Dòng điện đổi chiều liên tục, chạy tới rồi chạy lui trong dây']);
  }
  if (wiring.middle.length && tree) {
    const g = wiring.middle[0];
    const [from, to] = (now.i[g.id] >= 0 ? (['a', 'b'] as const) : (['b', 'a'] as const)).map((e) => names(touching(c, g, e)));
    return two(
      runs(g)
        ? [`Có dòng đi ngang qua ${called(g)}${from && to ? `, từ chỗ nối ${from} sang chỗ nối ${to}` : ''}, vì điện thế hai chỗ ấy khác nhau: cầu chưa cân bằng`, `Có dòng đi ngang qua ${called(g)} vì hai điểm nó nối có điện thế khác nhau: cầu chưa cân bằng`]
        : `${called(g)} chỉ số 0: hai điểm nó nối có điện thế bằng nhau nên không có dòng đi ngang, cầu đang cân bằng`,
      shine(),
    );
  }
  if (!tree) {
    const [a, b] = (['a', 'b'] as const).map((e) => names(touching(c, src, e).filter(runs)));
    return two([...(a && b ? [`Mạch cầu, có nhánh bắc ngang: dòng từ cực dương chia vào ${a}, qua các nút ở giữa rồi gom lại ở ${b}`] : []), 'Mạch cầu, có nhánh bắc ngang nên dòng chia và gộp ở nhiều nút'], dead(), mood(), shine(), most());
  }

  const path = [true, false].map((full) => `Dòng điện từ ${src.kind === 'terminals' ? `đầu ${c.ends?.[0] ?? 'A'}` : `cực dương của ${src.name}`} ${route(tree, full)}${'q' in tree || tree.op === '∥' ? '' : ','} về ${src.kind === 'terminals' ? `đầu ${c.ends?.[1] ?? 'B'}` : 'cực âm'}`);
  // so các nhánh ở chỗ rẽ lớn nhất
  const share = (): string => {
    const flow = (t: Tree): number => ('q' in t ? (t.t.endsWith('(CN)') ? Math.abs(sol.i2[t.q.id]?.[1] ?? 0) : amps(t.q)) : t.op === 'nt' ? flow(t.kids[0]) : t.kids.reduce((s, x) => s + flow(x), 0));
    const fork = forksOf(tree)[0];
    if (!fork) {
      const on = loads.filter(runs).sort((x, y) => Math.abs(sol.u[y.id]) - Math.abs(sol.u[x.id]));
      if (on.length < 2 || !isSeries(c, st.arr)) return '';
      const even = Math.abs(sol.u[on[0].id]) < 1.05 * Math.abs(sol.u[on[on.length - 1].id]);
      return `Dòng ở mọi chỗ bằng nhau; ${even ? 'các linh kiện cản như nhau nên chia đều hiệu điện thế' : `${called(on[0])} cản nhiều nhất nên chiếm phần hiệu điện thế lớn nhất`}`;
    }
    const sorted = fork.kids.map((t) => ({t, i: flow(t)})).sort((x, y) => y.i - x.i);
    const [hi, lo] = [sorted[0], sorted[sorted.length - 1]];
    const label = (t: Tree) => ((on) => (on.length > 2 ? `có ${on[0].name}` : names(on) || leaves(t)[0].name))(leaves(t).filter(isLoad));
    if (hi.i < 1.05 * lo.i) return 'Các nhánh cản như nhau nên dòng chia đều';
    if (lo.i < 1e-3 * scale) return '';
    const k = hi.i / lo.i;
    return `Nhánh ${label(hi.t)} cản ít hơn nên nhận dòng ${k < 1.75 ? 'lớn hơn một chút so với' : `gấp khoảng ${count(Math.round(k))} lần`} nhánh ${label(lo.t)}`;
  };
  const [off, how, lit] = [dead(), mood(), shine().filter(Boolean)];
  return off ? two(off, lit, how, share(), path) : how ? two(how, lit, path) : two(path, lit, share());
}
