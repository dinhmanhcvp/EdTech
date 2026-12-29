/**
 * Phát lại tiếng thật (chữ tạm, chữ chốt, phương án của Chrome) qua bảng và đếm bảng LÀM đúng bao nhiêu.
 * Chỉ chạy khi đặt VOICE_REPLAY=<thư mục có heard_short.json>; kết quả ghi vào đó (replay.txt).
 * Đáp án (`WANT`) viết theo ý câu nói; câu chuẩn bằng chữ mà bảng làm sai thì kê riêng. Một phần ba số câu (chỉ số chia 3 dư 2) là bộ để dành: không in lỗi.
 */
import {describe, it, vi} from 'vitest';
import {preloadEngines} from '../engines/lazyEngines';
import {added, angle, CHOP, CN, ctl, type Ctx, DC, diff, FALL, G, geo, INC, is, len, LENS, less, lineAt, LOXO, M, more, near, NEM, NGHIENG, NX, on, para, perp, play, ran, type Run, seg, segs, sub, TG, told, TRON, up, val, type Want, written} from './voiceBoard.harness';

const CTX: Record<string, Ctx> = {
  m01: M(INC), m02: M(INC), m03: M(LENS), m04: M(INC, up), m05: M(INC, 'tăng góc nghiêng lên 35 độ'), m06: M(INC, 'tăng góc nghiêng lên 60 độ'), m07: M(NX), m08: M(INC), m09: M(INC), m10: M(INC),
  m11: M(FALL), m12: M('PHYS_PENDULUM'), m13: M('PHYS_SPRING_HOOKE'), m14: M('PHYS_SHM'), m15: M('PHYS_WAVE_MECH'), m16: M(LENS, 'chọn thấu kính phân kì'), m17: M(LENS), m18: M(LENS, 'đưa vật ra xa thấu kính'), m19: M(LENS), m20: M('PHYS_RLC_PHASOR'),
  m21: M('PHYS_RLC_PHASOR'), m22: M('PHYS_DC_CIRCUIT'), m23: M('PHYS_DC_CIRCUIT'), m24: M(FALL), m25: M(FALL, 'chạy đi'), m26: M(FALL, 'chạy đi'), m27: M(FALL), m28: M(FALL), m29: M(INC, up), m30: M(INC, up),
  m31: M(INC, 'tăng góc nghiêng'), m32: M(INC, 'tăng góc nghiêng lên 40 độ'), m33: M(INC, 'tăng khối lượng'), m34: M(INC, 'tăng góc nghiêng'), m35: M(INC, 'giảm góc nghiêng'), m36: M(INC, 'tăng góc nghiêng lên 60 độ'), m37: M(INC, up), m38: M(INC), m39: M('CHEM_REACTION_LAB'), m40: M('CHEM_REACTION_LAB'),
  m41: M('PHYS_MOMENT_LEVER'), m42: M('PHYS_DC_CIRCUIT'), m43: M(LENS), m44: M('PHYS_EM_WAVE_3D'), m45: M(INC),

  g01: G(TG, 'gọi M là trung điểm AB'), g02: G(TG), g03: G('vẽ tam giác ABC có AB bằng 3'), g04: G(TG, 'gọi M là trung điểm AB'), g05: G(TG, 'gọi N là trung điểm BC'), g06: G(), g07: G(TG), g08: G(TG), g09: G(TG), g10: G(),
  g11: G('vẽ hình vuông ABCD tâm O'), g12: G(TRON, 'lấy điểm A trên đường tròn'), g13: G(TG, 'gọi M là trung điểm AC'), g14: G(TG, 'gọi D là trung điểm AB'), g15: G(TG, 'gọi M là trung điểm BC', 'gọi D là trung điểm AC'), g16: G(TG), g17: G(TG), g18: G(TG), g19: G(TG), g20: G(TG),
  g21: G(TG), g22: G(TG), g23: G(), g24: G(), g25: G(TG, 'gọi D là trung điểm AB', 'gọi E là trung điểm AC'), g26: G(TG, 'gọi M là trung điểm AB', 'nối M với C'), g27: G(...DC), g28: G(...DC), g29: G(...DC), g30: G(TG, 'gọi D là trung điểm AB'),
  g31: G(CN, 'nối C với D'), g32: G(...DC), g33: G(...DC), g34: G(TRON), g35: G(CN), g36: G(CHOP, 'gọi O là tâm của đáy'), g37: G(CHOP, 'gọi O là tâm của đáy'), g38: G(TG), g39: G(CHOP), g40: G(TG),
  g41: G(TG), g42: G(TRON, 'lấy điểm A trên đường tròn'), g43: G(TRON), g44: G(CHOP), g45: G(TG),

  s01: G(NEM), s02: G(NGHIENG), s03: G(NGHIENG), s04: G(NEM), s05: G('thả rơi tự do một vật từ độ cao 45 m so với mặt đất'), s06: G(NGHIENG), s07: G(NEM), s08: G(LOXO), s09: G(LOXO), s10: G('con lắc đơn có chiều dài 1 m dao động tại nơi có g = 9,8 m/s²'),
  s11: G('vật sáng AB cao 2 cm đặt trước thấu kính hội tụ tiêu cự 10 cm và cách thấu kính 30 cm'), s12: G('mạch điện gồm R1 = 10 ôm mắc nối tiếp với R2 = 20 ôm vào hiệu điện thế 12 V'), s13: G('một ô tô chuyển động nhanh dần đều từ trạng thái nghỉ với gia tốc 2 m/s² trong 10 giây'), s14: G('kéo một vật khối lượng 5 kg trên mặt sàn nằm ngang bằng lực 15 N, hệ số ma sát 0,2'), s15: G('thả rơi tự do một vật từ độ cao 45 m, lấy g = 10 m/s²'), s16: G('một ô tô đi quãng đường 1 km với vận tốc 36 km/h'), s17: G('hai điện tích q1 = 4 µC và q2 = -3 µC đặt cách nhau 10 cm trong chân không'), s18: G('một khối khí ở nhiệt độ 17 độ C thể tích 10 lít được nung nóng đẳng tích đến 127 độ C'), s19: G('một đu quay đường kính 10 m quay đều mỗi vòng hết 8 giây'), s20: G('hòa tan 5,85 g NaCl vào nước thành 500 ml dung dịch'),
};

/** null = mô hình không có điều khiển ấy, không chấm */
const WANT: Record<string, Want | null> = {
  m01: is('Góc nghiêng', 40), m02: less('Khối lượng'), m03: is('Loại thấu kính', -1), m04: is('Góc nghiêng', 30), m05: is('Góc nghiêng', 40), m06: ctl('Góc nghiêng', (x, w) => x < w && x > 30), m07: is('Vận tốc đầu', 20), m08: is('Khối lượng', 5), m09: is('ma sát', 0.3), m10: is('ma sát', 0),
  m11: is('Độ cao thả', 10), m12: is('Chiều dài dây', 4), m13: is('k₁', 50), m14: more('Biên độ A'), m15: less('Tần số'), m16: is('Loại thấu kính', 1), m17: less('Khoảng cách vật'), m18: more('Khoảng cách vật'), m19: is('Tiêu cự', 180), m20: is('Điện trở (R)', 100),
  m21: is('Điện áp', 20), m22: null, m23: null, m24: ran(true), m25: ran(false), m26: ran(true), m27: null, m28: null, m29: is('Góc nghiêng', 30), m30: is('Góc nghiêng', 30),
  m31: ctl('Góc nghiêng', (x) => x < 30), m32: is('Góc nghiêng', 45), m33: null, m34: more('Góc nghiêng'), m35: less('Góc nghiêng'), m36: less('Góc nghiêng'), m37: is('Góc nghiêng', 30), m38: is('Góc nghiêng', 60), m39: is('Nhiệt độ', 80), m40: more('Nồng độ'),
  m41: null, m42: null, m43: null, m44: null, m45: (a) => a.zoom > 1,

  g01: geo('MC', (_p, f) => seg(f, 'M', 'C')), g02: geo('AH', (p, f) => seg(f, 'A', 'H') && perp(sub(p.A, p.H), sub(p.B, p.C))), g03: geo('AB', (_p, _f, d) => near(d('A', 'B'), 5)), g04: geo('ABN', (p, _f, d) => !p.M && near(d('A', 'N'), d('N', 'B'))), g05: geo('ABC', (p) => !p.N), g06: geo('ABC', (_p, f) => seg(f, 'A', 'B') && seg(f, 'B', 'C')), g07: geo('AM', (_p, f, d) => seg(f, 'A', 'M') && near(d('B', 'M'), d('M', 'C'))),
  g08: geo('ABC', (p, f, _d, w) => added(f, w!).some((n) => seg(f, 'B', n) && near(angle(p, 'A', 'B', n) / 10, angle(p, n, 'B', 'C') / 10))), g09: geo('M', (_p, _f, d) => near(d('B', 'M'), d('M', 'C')) && near(d('B', 'M') * 2, d('B', 'C'))), g10: geo('O', (_p, f) => f.circles.some((c) => near(c.r, 3))),
  g11: geo('AO', (_p, f) => seg(f, 'A', 'O')), g12: geo('AO', (p, f) => lineAt(f, p.A, sub(p.A, p.O), perp)), g13: geo('ABM', (p, f) => segs(f).some(([x, y]) => (x === 'M' || y === 'M') && perp(sub(p[x], p[y]), sub(p.A, p.B)) && on(p[x === 'M' ? y : x], p.A, p.B))), g14: geo('BCD', (p, f) => lineAt(f, p.D, sub(p.B, p.C), para)),
  g15: geo('AMBDI', (p) => on(p.I, p.A, p.M) && on(p.I, p.B, p.D)), g16: geo('AB', (p, f) => segs(f).some(([x, y]) => [x, y].every((n) => on(p[n], p.A, p.B)) && [x, y].some((n) => len(sub(p[n], p.A)) > len(sub(p.B, p.A)) + 0.05))), g17: geo('E', (p, _f, d) => on(p.E, p.A, p.C) && near(d('A', 'E') + d('E', 'C'), d('A', 'C'))), g18: geo('ABC', (p) => near(angle(p, 'B', 'A', 'C') / 10, 6)), g19: geo('BC', (_p, _f, d) => near(d('B', 'C'), 8)), g20: geo('ABC', (p) => near(angle(p, 'B', 'A', 'C') / 10, 9)),
  g21: geo('ABC', (_p, _f, d) => near(d('A', 'B'), d('A', 'C'))), g22: geo('ABC', (_p, _f, d) => near(d('A', 'B'), d('A', 'C')) && near(d('A', 'B'), d('B', 'C'))), g23: geo('ABCD', (p) => near(angle(p, 'D', 'A', 'B') / 10, 9) && near(angle(p, 'A', 'B', 'C') / 10, 9)), g24: geo('ABCD', (_p, _f, d) => near(d('A', 'B'), d('B', 'C')) && near(d('C', 'D'), d('D', 'A')) && near(d('A', 'B'), d('C', 'D'))), g25: geo('DE', (_p, f) => seg(f, 'D', 'E')),
  g26: geo('MC', (_p, f) => !seg(f, 'M', 'C')), g27: geo('ABC', (_p, f) => !seg(f, 'A', 'H')), g28: geo('ABC', (_p, f) => !seg(f, 'A', 'H')), g29: geo('ABC', (_p, f) => !seg(f, 'A', 'H')), g30: geo('E', (p) => !p.D), g31: geo('BD', (_p, f) => seg(f, 'B', 'D')), g32: geo('ABC', (_p, f) => !seg(f, 'A', 'H')), g33: geo('AK', (p, f) => !p.H && seg(f, 'A', 'K')), g34: geo('O', (_p, f) => f.circles.some((c) => near(c.r, 4))), g35: geo('AC', (_p, f) => seg(f, 'A', 'C')),
  g36: geo('SO', (_p, f) => seg(f, 'S', 'O')), g37: geo('OHSC', (p, f) => seg(f, 'O', 'H') && on(p.H, p.S, p.C) && perp(sub(p.O, p.H), sub(p.S, p.C))), g38: geo('ABC', (_p, f, _d, w) => JSON.stringify(f) !== JSON.stringify(w)), g39: geo('SBC', (_p, f, _d, w) => JSON.stringify(f) !== JSON.stringify(w)), g40: geo('AB', (p, f) => lineAt(f, p.A.map((x, i) => (x + p.B[i]) / 2), sub(p.A, p.B), perp)),
  g41: geo('ABN', (p, _f, d) => on(p.N, p.A, p.B) && near(d('A', 'N'), 2 * d('N', 'B'))), g42: geo('ADO', (_p, f, d) => seg(f, 'A', 'D') && near(d('A', 'D'), 2 * d('A', 'O'))), g43: geo('BEO', (_p, f, d) => seg(f, 'B', 'E') && near(d('B', 'O'), d('E', 'O'))), g44: geo('SABC', (p, f) => segs(f).some(([x, y]) => (x === 'S' || y === 'S') && perp(sub(p[x], p[y]), sub(p.A, p.B)) && perp(sub(p[x], p[y]), sub(p.B, p.C)))), g45: (a) => !a.figures.length,

  s01: told(['20 m/s'], ['15 m/s']), s02: told(['3 kg'], ['2 kg']), s03: told(['45°'], ['30°']), s04: told(['20 m/s'], ['15 m/s']), s05: told(['25 m'], ['45 m']), s06: told(['0,1'], ['0,2']), s07: told(['12 m/s']), s08: told(['100 N/m'], ['50 N/m']), s09: told(['4 cm'], ['5 cm']), s10: told(['1,5 m']),
  s11: told(['15 cm', '30 cm'], ['10 cm']), s12: told(['30 Ω', '10 Ω'], ['20 Ω']), s13: told(['5 s'], ['10 s']), s14: (a, b) => told(['50 N'], ['15 N'])(a, b) && val(a, 'ma sát') !== 0, s15: told(['9,8 m/s²'], ['10 m/s²']), s16: told(['2 km'], ['1 km']), s17: told(['2 µC', '10 cm'], ['4 µC']), s18: told(['27 ?°C'], ['17 ?°C']), s19: told(['6 m'], ['10 m']), s20: told(['250 ml'], ['500 ml']),
};

const dir = process.env.VOICE_REPLAY;
describe('phát lại tiếng thật', () => {
  it.skipIf(!dir)('đo', async () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const fs = require('node:fs');
    const only = process.env.ONLY?.split(',');
    const runs = (JSON.parse(fs.readFileSync(`${dir}/heard_short.json`, 'utf8')) as Run[]).filter((r) => !only || only.includes(r.id));
    // đo từng phần cho mỗi lượt chạy ngắn (SHARD=k/n), rồi gộp (MERGE=1)
    const [shard, of] = (process.env.SHARD ?? '0/1').split('/').map(Number);
    const mine = process.env.MERGE ? [] : runs.filter((r) => Object.keys(CTX).indexOf(r.id) % of === shard);
    vi.stubGlobal('requestAnimationFrame', (f: FrameRequestCallback) => setTimeout(() => f(performance.now()), 30));
    await preloadEngines();
    vi.useFakeTimers({toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'Date', 'performance']});
    const ids = [...new Set(runs.map((r) => r.id))];
    const all = Object.keys(CTX);
    const held = (id: string) => all.indexOf(id) % 3 === 2;
    const good = (id: string, after: string, before: string) => WANT[id]!(JSON.parse(after), JSON.parse(before));
    const truth = new Map<string, {note: string; ok: boolean}>();
    for (const id of new Set(mine.map((r) => r.id))) {
      if (!WANT[id]) continue;
      const say = written(runs.find((r) => r.id === id)!.say);
      const r = await play(CTX[id], {text: say, alts: [], partials: [[700, say]], finalMs: 1300, endMs: 1000});
      truth.set(id, {note: `${id} «${say}» ${diff(r.before, r.after)}`, ok: good(id, r.after, r.before)});
    }
    type Row = {r: Run; good: boolean; ms: number | null; got: string};
    const rows: Row[] = [];
    for (const r of mine) {
      if (!WANT[r.id]) continue;
      const p = await play(CTX[r.id], r);
      let from = p.seen.length;
      while (from > 0 && good(r.id, p.seen[from - 1][1], p.before)) from--;
      const ok = good(r.id, p.after, p.before);
      if (process.env.TRACE) fs.appendFileSync(`${dir}/trace.txt`, `${r.id} ${r.variant} ${JSON.stringify(r.partials)} final ${r.finalMs}\n${p.seen.map(([at, x]) => `  ${at}: ${diff(p.before, x)}`).join('\n')}\n`);
      rows.push({r, good: ok, ms: ok && from < p.seen.length ? p.seen[from][0] : null, got: diff(p.before, p.after)});
    }
    if (process.env.SHARD) return fs.writeFileSync(`${dir}/rows_${shard}.json`, JSON.stringify({rows, truth: [...truth]}));
    if (process.env.MERGE) {
      for (const f of (fs.readdirSync(dir) as string[]).filter((n) => /^rows_\d+\.json$/.test(n))) {
        const part = JSON.parse(fs.readFileSync(`${dir}/${f}`, 'utf8'));
        rows.push(...part.rows);
        for (const [id, t] of part.truth) truth.set(id, t);
      }
    }
    const table = (set: Row[], name: string) => {
      const line = (label: string, list: Row[]) => {
        const times = list.flatMap((x) => (x.ms === null ? [] : [x.ms])).sort((a, b) => a - b);
        const at = (p: number) => times[Math.min(times.length - 1, Math.floor(p * times.length))];
        return `${label}: ${list.filter((x) => x.good).length}/${list.length}${times.length ? ` · làm sau dứt tiếng giữa ${at(0.5)} ms, p90 ${at(0.9)} ms` : ''}`;
      };
      const q = set.filter((x) => truth.get(x.r.id)!.ok);
      return [`== ${name}`, line('TỔNG', set), line('khi câu chuẩn làm được', q), ...['clean', 'fast', 'noise'].map((v) => line(v, set.filter((x) => x.r.variant === v))), ...['m', 'g', 's'].map((k) => line(k, set.filter((x) => x.r.id[0] === k)))];
    };
    const dev = rows.filter((x) => !held(x.r.id));
    const wrong = [...truth].filter(([, t]) => !t.ok);
    fs.writeFileSync(`${dir}/replay.txt`, [
      ...table(dev, 'BỘ SỬA'), ...table(rows.filter((x) => held(x.r.id)), 'BỘ ĐỂ DÀNH'),
      `== không chấm (mô hình không có điều khiển): ${ids.filter((id) => !WANT[id]).join(' ')}`,
      `== câu chuẩn bảng làm sai: ${wrong.length} (để dành ${wrong.filter(([id]) => held(id)).length})`, ...wrong.filter(([id]) => !held(id)).map(([, t]) => t.note),
      '== SAI bộ sửa', ...dev.filter((x) => !x.good && truth.get(x.r.id)!.ok).map((x) => `${x.r.id} ${x.r.variant} «${x.r.text}» → ${x.got}`),
    ].join('\n'));
    vi.useRealTimers();
  }, 1200000);
});
