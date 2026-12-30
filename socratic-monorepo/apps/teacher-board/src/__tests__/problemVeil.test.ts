/** Mô hình dựng từ đề chỉ giúp hiểu hiện tượng: số tính ra phải che, số đề cho phải còn. */
import {describe, expect, it} from 'vitest';
import {textBox} from '../utils/drawn/labels';
import {initialP, initialS} from '../engines/families/Controls';
import {circuitScene} from '../utils/circuit/scene';
import type {Circuit} from '../utils/circuit/netlist';
import {drawnScene} from '../utils/drawn';
import type {Fig} from '../utils/drawn/mech';
import {PRESETS, withNumbers} from '../utils/presets';
import type {PresetParam, SceneData, Shape} from '../utils/presets/types';
import {problemModel} from '../utils/problem';
import {allow, axisMarks, CALC, HIDE, symOf, veiledKey, veilScene, veilSpoken, veilText, type Given} from '../utils/problem/veil';
import {TWIN, touch, VEC_NOTE} from '../utils/problem/veilShapes';
import * as A from './problems.fixture';
import * as B from './problemsReal.fixture';
import * as G from './problemsGene.fixture';

const says = (o: unknown): string[] => (typeof o === 'object' && o ? [...('say' in o && typeof o.say === 'string' ? [o.say] : []), ...Object.values(o).flatMap(says)] : []);
const ALL = [...new Set([...says({...A}), ...says({...B}), ...says({...G})])];
const open = (say: string) => {
  const m = problemModel(say)!;
  const meta = m.bp.meta as {given?: Given[]; set?: Record<string, number | string>; drawn?: Fig; circuit?: Circuit};
  const full = (meta.drawn ? drawnScene(meta.drawn) : meta.circuit ? circuitScene(meta.circuit) : PRESETS[m.bp.templateId!] && withNumbers(PRESETS[m.bp.templateId!].data, meta.set ?? {})) as SceneData;
  const veil = {given: meta.given ?? [], set: meta.set && Object.keys(meta.set)};
  return {m, full, veil, d: 'draw' in (full ?? {}) ? (meta.given ? veilScene(full, veil) : full) : null};
};
const words = (d: SceneData, p = initialP(d), label = true) => {
  const s = initialS(d);
  const t = (d.time?.max ?? 0) / 2;
  return [...d.draw(p, t, s).flatMap((h) => (h.t === 'text' ? [h.s] : [])), ...(d.readouts ?? []).map((r) => `${label ? `${r.label}: ` : ''}${r.value(p, t, s)}`), d.tell?.(p, t, s) ?? ''].join(' | ');
};

describe('che đáp số ở mô hình dựng từ đề', () => {
  it('mọi đề mẫu đều dựng được, và không số có đơn vị nào hiện ra mà đề không cho', () => {
    const bad: string[] = [];
    for (const say of ALL) {
      expect(problemModel(say), say).not.toBeNull();
      const {d, veil, m} = open(say);
      if (!m.bp.meta!.given) continue; // hình ví dụ khác với thứ đề hỏi: không có đáp số để lộ
      // che lần nữa mà chữ còn đổi tức là lần đầu bỏ sót
      if (d) for (const w of words(d, initialP(d), false).split(' | ')) if (veilText(w, veil.given) !== w) bad.push(`${say.slice(0, 40)} → ${w}`);
    }
    expect(bad).toEqual([]);
  }, 60_000); // quét cả trăm đề, máy bận thì quá 5 giây

  it.each([
    ['Một vật khối lượng 2 kg trượt không vận tốc đầu trên mặt phẳng nghiêng góc 30 độ so với phương ngang, hệ số ma sát trượt là 0,2. Lấy g = 10 m/s². Tính gia tốc của vật.', ['2 kg', '30°'], /3,27|17,32|3,46/],
    ['Hai điện trở R1 = 10 ôm và R2 = 15 ôm mắc nối tiếp vào nguồn 9 V. Tính hiệu điện thế giữa hai đầu mỗi điện trở.', ['10 Ω', '15 Ω', '9 V'], /0,36|3,6|5,4|25 Ω/],
    ['Ô tô nặng 5 tấn chạy 4 m/s va vào xe máy 250 kg đang đứng yên, sau đó hai xe dính vào nhau. Hỏi vận tốc sau va chạm.', ['250 kg'], /3,81|38\.095/],
    ['Thả một hòn đá rơi tự do từ miệng giếng, sau 2 s thì hòn đá chạm đáy. Lấy g = 10 m/s². Tính độ sâu của giếng.', [], /(?<!\d)(?:20|18)(?!\d)/],
    ['Cho lai cây đậu hạt vàng trơn dị hợp hai cặp gene AaBb với nhau. Xác định tỉ lệ kiểu hình ở đời con.', ['AaBb'], /9 : 3 : 3 : 1/],
    ['Một khối gỗ thể tích 200 cm³ có khối lượng riêng 600 kg/m³ được thả vào nước có khối lượng riêng 1000 kg/m³. Tính phần thể tích gỗ chìm trong nước.', ['Vật nổi'], /60 ?%|6 phần 10|120 cm/],
  ])('%s', (say, keep, leak) => {
    const {d} = open(say);
    const w = words(d!);
    for (const k of keep) expect(w).toContain(k);
    expect(w).not.toMatch(leak);
    expect(w).toContain('?');
  });

  it('đề hỏi X là nguyên tố nào: bày một nguyên tử khác làm ví dụ, nói rõ là ví dụ, không lộ X', () => {
    const {d, m} = open('Nguyên tử của nguyên tố X có tổng số hạt proton, neutron, electron là 34, trong đó số hạt mang điện nhiều hơn số hạt không mang điện là 10. Xác định X.');
    expect(m.bp.meta!.told).toMatch(/ví dụ/);
    expect(words(d!)).toContain('carbon');
    expect(words(d!)).not.toMatch(/sodium|\+11/);
  });

  it('đề hỏi kiểu gene của bố mẹ: thẻ đặt sẵn không phải đáp án, học sinh tự đổi tới khi có đứa con như đề', () => {
    for (const [say, start, answer] of [
      ['Bố nhóm máu A, mẹ nhóm máu B sinh con nhóm máu O. Xác định kiểu gene của bố mẹ.', ['QQ', 'PP'], 'Iᴬi'],
      ['Bệnh mù màu do gene lặn trên nhiễm sắc thể X. Bố mẹ đều nhìn màu bình thường, sinh con trai bị mù màu. Tìm kiểu gene của bố mẹ.', ['MM', 'MY'], 'XᴬXᵃ'],
    ] as const) {
      const {d, m} = open(say);
      const pick = (m.bp.meta!.drawn as {pick: Record<string, string>}).pick;
      expect([pick.p1, pick.p2]).toEqual(start);
      expect(words(d!)).not.toContain(answer);
      expect(m.bp.meta!.told).toContain('một cách thử');
    }
  });

  it('thầy kéo thanh trượt: số trên thanh hiện, số tính ra vẫn che; mô hình mở bằng tên thì không che', () => {
    const {full, veil, d} = open('Một lò xo treo thẳng đứng có độ cứng 100 N/m. Phải treo một vật có khối lượng bao nhiêu để lò xo dãn ra 5 cm?');
    const m = full.sliders!.find((q) => q.key === 'm')!;
    const p = initialP(full);
    expect(veiledKey(veil, m, p)).toBe(true);
    expect(veiledKey(veil, m, {...p, m: 2})).toBe(false);
    expect(words(d!, {...p, m: 2})).toContain('2 kg');
    expect(veiledKey(null, m, p)).toBe(false);
  });

  it('công thức, tên lớp và lời đọc', () => {
    const g: Given[] = [['length', 1.2], ['=', 80]];
    expect(veilText('T = 2π√(l/g), λ = 2L/n, f = 1/T, Cu²⁺ + 2e → Cu', g)).toBe('T = 2π√(l/g), λ = 2L/n, f = 1/T, Cu²⁺ + 2e → Cu');
    expect(veilText('Eₐ = 80, ΔH = 35', g)).toBe('Eₐ = 80, ΔH = ?');
    expect(veilText('300 N·m', [['force', 300]], true)).toBe('? N·m');
    // số tính ra trùng giá trị với số đề cho: vẫn che
    expect(veilText(`f = 20%, aabb: ${CALC}20%`, [['percent', 20]]).replace(CALC, '')).toMatch(/aabb: \?%/);
    expect(veilSpoken('Đời con: 2 hoa hồng : 1 hoa trắng : 1 hoa đỏ.', [])).not.toMatch(/\d/);
    expect(veilSpoken('Bè nổi, tay kéo gấp khoảng 1,4 lần, đi 1,2 m trong 3 s.', g)).toBe('Bè nổi, tay kéo gấp mấy lần, đi 1,2 m trong bao nhiêu s.');
  });
});

type Line = Extract<Shape, {t: 'line'}>;
const vecs = (h: Shape[]) => h.filter((q): q is Line => q.t === 'line' && !!q.vec && Math.hypot(q.x2 - q.x1, q.y2 - q.y1) > 0.5);
const long = (q: Line) => Math.hypot(q.x2 - q.x1, q.y2 - q.y1);
/** mọi lúc, mọi nội dung chọn được của một cảnh */
const frames = (d: SceneData) => [initialS(d), ...(d.choices ?? []).flatMap((c) => c.options.map(([o]) => ({...initialS(d), [c.key]: o})))].flatMap((s) => [0, 0.4].map((u) => ({s, t: (d.time?.max ?? 0) * u})));

describe('đáp số trùng đúng một số đề cho vẫn che', () => {
  it.each([
    ['vật ở 2f', 'Vật sáng AB cao 2 cm đặt vuông góc với trục chính của một thấu kính hội tụ có tiêu cự 20 cm, cách thấu kính 40 cm. Xác định vị trí và tính chất của ảnh.', /ảnh/, 'Tiêu cự f'],
    ['gương phẳng', 'Chiếu một tia sáng tới gương phẳng với góc tới 35 độ. Tính góc phản xạ.', /i′/, 'Góc tới i'],
    ['hai lực bằng nhau', 'Hai lực đồng quy có độ lớn F1 = 10 N, F2 = 10 N hợp với nhau một góc 120 độ. Tìm độ lớn của hợp lực.', /Hợp lực/, 'F₁'],
    ['hai điện trở bằng nhau', 'Hai điện trở R1 = 10 ôm và R2 = 10 ôm mắc song song vào nguồn 5 V. Tính hiệu điện thế và cường độ dòng điện qua mỗi điện trở.', /R₁: |R₂: /, 'R₁'],
    ['con lắc', 'Con lắc đơn có chiều dài 1 m dao động ở nơi có gia tốc trọng trường 10 m/s². Tính chu kì dao động.', /Chu kì|Tần số|Tốc độ/, 'Chiều dài dây l'],
    ['lò xo', 'Một lò xo treo thẳng đứng có độ cứng 100 N/m, treo vật nặng 1 kg thì đứng yên. Tính độ dãn của lò xo.', /giãn|Chu kì|tương đương/, 'k₁'],
    ['đòn bẩy', 'Bên trái đòn bẩy treo vật 30 kg cách điểm tựa 1 m. Bên phải treo vật cách điểm tựa 1 m thì vật đó nặng bao nhiêu để đòn bẩy cân bằng?', /cần/, 'Cánh tay đòn bên trái'],
    ['ném ngang', 'Ném ngang một vật với vận tốc 15 m/s từ độ cao 20 m. Lấy g = 10 m/s². Tính tầm xa.', /cao nhất|lớn nhất|vₓ/, 'Tốc độ ném v₀'],
  ])('%s', (_, say, calc, key) => {
    const {d, full} = open(say);
    const [p, s] = [initialP(d!), initialS(d!)];
    const t = (d!.time?.max ?? 0) * 0.4;
    const hit = d!.readouts!.filter((r) => calc.test(r.label));
    expect(hit.length).toBeGreaterThan(0);
    for (const r of hit) expect(r.value(p, t, s).replace(/không đổi/, ''), r.label).not.toMatch(/[1-9]/);
    // số đề cho vẫn đọc được trên thanh trượt
    const q = full.sliders!.find((x) => x.label.startsWith(key))!;
    expect(q, full.sliders!.map((x) => x.label).join('; ')).toBeTruthy();
    expect(veiledKey(open(say).veil, q, p)).toBe(false);
  });

  it('chữ trong ngoặc, tên vật và chỗ không phải kí hiệu; số đề cho trên hình không bao giờ bị che', () => {
    for (const [label, sym] of [['Vận tốc xe 1 (từ A)', undefined], ['Tốc độ tăng khi có xúc tác (298 K)', undefined], ['Điện trở trong của E', undefined], ['Khoảng cách từ vật tới L₁', undefined], ['Vận tốc đầu (v₀)', 'v₀'], ['Tiêu cự f', 'f'], ['Dòng điện I (âm = đổi chiều)', 'I'], ['Góc giữa F₁ và F₂', undefined]] as const) expect(symOf(label), label).toBe(sym);
    const q = (label: string, value: number, unit: string): PresetParam => ({key: label, label, unit, min: 0, max: 99, step: 1, value});
    const scene = (says: string[], sliders: PresetParam[]): SceneData => ({viewBox: [100, 100], sliders, draw: () => says.map((s) => ({t: 'text', x: 9, y: 9, s}))});
    const see = (says: string[], sliders: PresetParam[], given: Given[]) => veilScene(scene(says, sliders), {given}).draw({...Object.fromEntries(sliders.map((x) => [x.key, x.value]))}, 0, {}).map((h) => (h.t === 'text' ? h.s : ''));
    const cars = [q('Vận tốc xe 1 (từ A)', 60, 'm/s'), q('Vận tốc xe 2 (từ B)', 40, 'm/s')];
    expect(see(['v₁ = 60 m/s', 'v₂ = 40 m/s', 'v = 20 m/s'], cars, [['speed', 60], ['speed', 40]])).toEqual(['v₁ = 60 m/s', 'v₂ = 40 m/s', 'v = ? m/s']);
    expect(see(['P = 20 N', 'T = 20 N'], [q('Trọng lượng P', 20, 'N')], [['force', 20]])).toEqual(['P = 20 N', 'T = ? N']);
  });

  it('mọi thanh trượt của mô hình có sẵn: chữ "kí hiệu = số của thanh" còn nguyên khi đề cho số đó', () => {
    const bad: string[] = [];
    for (const [id, pre] of Object.entries(PRESETS)) {
      const c = pre.data as {sliders?: PresetParam[]; params?: PresetParam[]};
      const list = c.sliders ?? c.params ?? [];
      const p = Object.fromEntries(list.map((x) => [x.key, x.value]));
      // thầy vừa kéo cả loạt: coi mọi số trên thanh là số đã biết
      const given = allow({given: []}, list.map((x) => ({...x, value: NaN})), p);
      for (const x of list) for (const sym of [...x.label.normalize('NFC').replace(/\([^)]*\)/g, '').matchAll(/(?<![\p{L}\p{N}])[A-Za-zΑ-ω][₀-₉]*(?![\p{L}\p{N}])/gu)].map((m) => m[0])) {
        const say = `${sym} = ${String(x.value).replace('.', ',')}${x.unit ? ` ${x.unit}` : ''}`;
        const seen = veilScene({viewBox: [9, 9], sliders: list, draw: () => [{t: 'text', x: 0, y: 0, s: say}]}, {given}).draw(p, 0, {})[0];
        if (seen.t === 'text' && seen.s !== say) bad.push(`${id}: ${x.label} → ${seen.s}`);
      }
    }
    expect(bad).toEqual([]);
  });
});

describe('không đo được đáp số trên hình', () => {
  it('mọi đề mẫu: mũi tên vectơ dài bằng nhau, đúng gốc và phương; nhãn trục chỉ có số đề cho; cảnh gốc giữ nguyên', () => {
    const bad: string[] = [];
    let evened = 0;
    for (const say of ALL) {
      const {d, full, veil, m} = open(say);
      if (!d || !m.bp.meta!.given) continue;
      const p = initialP(d);
      for (const {s, t} of frames(d)) {
        const raw = full.draw(p, t, s);
        const keep = JSON.stringify(raw);
        const seen = d.draw(p, t, s);
        const id = `${say.slice(0, 50)} @${t.toFixed(1)}`;
        expect(JSON.stringify(raw), id).toBe(keep);
        expect(JSON.stringify(full.draw(p, t, s)), id).toBe(keep);
        const [a, b] = [vecs(raw), vecs(seen)];
        if (seen.some((h) => h.t === 'text' && h.s === VEC_NOTE)) {
          evened++;
          if (a.length !== b.length || new Set(b.map((q) => long(q).toFixed(2))).size !== 1) bad.push(`${id}: ${b.map((q) => long(q).toFixed(1))}`);
          a.forEach((q, i) => {
            const z = b[i];
            const [ox, oy, nx, ny] = q.vec === 'e' ? [q.x2, q.y2, z.x2, z.y2] : [q.x1, q.y1, z.x1, z.y1];
            const same = ((q.x2 - q.x1) * (z.x2 - z.x1) + (q.y2 - q.y1) * (z.y2 - z.y1)) / long(q) / long(z);
            // hai mũi tên trùng nhau được xếp song song: chỉ dịch ngang, không dịch dọc
            const slip = ((nx - ox) * (q.x2 - q.x1) + (ny - oy) * (q.y2 - q.y1)) / long(q);
            if (Math.hypot(ox - nx, oy - ny) > 2 * TWIN + 1e-6 || Math.abs(slip) > 1e-6 || same < 0.999999) bad.push(`${id}: lệch gốc hay phương`);
            if (b.slice(0, i).some((y) => Math.hypot(y.x1 - z.x1, y.y1 - z.y1) < 3 && Math.hypot(y.x2 - z.x2, y.y2 - z.y2) < 3)) bad.push(`${id}: hai mũi tên trùng khít`);
          });
        } else if (a.some((q, i) => Math.abs(long(q) - long(b[i])) > 1e-6)) bad.push(`${id}: đổi độ dài mà không ghi chú`);
        for (const h of seen) if (h.t === 'text' && h.tick && !axisMarks(h.tick[0], h.tick[1], h.tick[1], veil.given).includes(h.tick[1])) bad.push(`${id}: trục còn số ${h.s}`);
        if (seen.some((h) => 'aid' in h && h.aid)) bad.push(`${id}: còn nét dựng`);
      }
    }
    expect(bad).toEqual([]);
    expect(evened).toBeGreaterThan(50);
  }, 60_000);

  it('kéo thanh trượt sang hai đầu: mũi tên vẫn bằng nhau; vòng cầm theo ngọn mới; mọi số đều đề cho thì để đúng tỉ lệ', () => {
    const {d, full} = open('Cho hai lực đồng quy có độ lớn F1 = 6 N, F2 = 8 N hợp với nhau một góc 90 độ. Tìm độ lớn của hợp lực.');
    const s = initialS(d!);
    for (const q of full.sliders!) for (const v of [q.min, q.max]) {
      const b = vecs(d!.draw({...initialP(d!), [q.key]: v}, 0, s));
      expect(new Set(b.map((x) => long(x).toFixed(2))).size, `${q.label} = ${v}`).toBeLessThanOrEqual(1);
    }
    const line = (y: number, x2: number, s2: string): Shape[] => [{t: 'line', x1: 20, y1: y, x2, y2: y, stroke: '#111111', arrow: true, vec: 'o'}, {t: 'text', x: x2 + 20, y, s: s2, fill: '#111111'}];
    const scene: SceneData = {viewBox: [300, 200], sliders: [{key: 'F', label: 'Lực F', unit: 'N', min: 0, max: 99, step: 1, value: 8}], grip: {key: 'F', at: () => [140, 40]}, draw: () => [...line(40, 140, 'F = 8 N'), ...line(120, 80, 'P = 4 N')]};
    const shut = veilScene(scene, {given: [['force', 8]]});
    const tip = vecs(shut.draw({F: 8}, 0, {}))[0];
    expect(shut.grip!.show!({F: 8}, {}, 0)).toEqual([tip.x2, tip.y2]);
    expect(vecs(veilScene(scene, {given: [['force', 8], ['force', 4]]}).draw({F: 8}, 0, {})).map(long)).toEqual([120, 60]);
  });

  it('trục đồ thị: chỉ số 0 và số đề cho cùng loại đại lượng', () => {
    expect(axisMarks('m/s', 0, 25, [['speed', 20], ['time', 10]])).toEqual([0, 20]);
    expect(axisMarks('km/h', 0, 100, [['speed', 15]])).toEqual([0, 54]);
    expect(axisMarks('', 0, 100, [['=', 50]])).toEqual([0]);
  });
});

describe('đáp số bằng 0, bằng chữ, và cụm nhãn', () => {
  const RLC = 'Đặt điện áp xoay chiều 220 V tần số 50 Hz vào hai đầu đoạn mạch nối tiếp gồm R = 100 Ω, cuộn cảm L = 0,318 H và tụ C = 31,8 μF. Tính độ lệch pha, mạch có cộng hưởng không?';
  it('mạch cộng hưởng: φ = 0°, "cùng pha", "đang cộng hưởng" đều che', () => {
    const {full, d} = open(RLC);
    expect(words(full)).toMatch(/cùng pha.*cộng hưởng/s);
    expect(words(d!, initialP(d!), false)).not.toMatch(/(?<![\d,.])0°|cùng pha|đang cộng hưởng|lớn nhất|cùng nhịp/);
  });
  it('số 0 tính ra thì che, số 0 lúc bắt đầu thì hiện', () => {
    expect(veilText('0 N', [], true)).toBe('? N');
    expect(veilText('0 N', [['force', 0]], true)).toBe('0 N');
    expect(veilText('tỏa nhiệt (ΔH < 0)', [], true)).toBe('tỏa nhiệt (ΔH < 0)');
    expect(veilText('không va chạm (xe 1 không đuổi kịp xe 2)', [], true)).toBe('không va chạm (xe 1 không đuổi kịp xe 2)');
    expect(veilText('kéo vật 5 N', [], true)).toBe('kéo vật ? N');
    expect(veilText(`0° ${HIDE}(cùng pha)`, [], true)).toBe('?°');
    const {d} = open('Một vật nặng 20 kg được kéo trên sàn nằm ngang bằng lực 100 N, hệ số ma sát trượt 0,2. Tính gia tốc.');
    const v = d!.readouts!.find((r) => r.label.startsWith('Tốc độ lúc này'))!;
    expect(v.value(initialP(d!), 0, initialS(d!))).toBe('0 m/s');
  });
  it('mọi cảnh có mũi tên: chữ và chỉ số dưới của nó không rời nhau', () => {
    const bad: string[] = [];
    let seenPairs = 0;
    for (const say of [...ALL, RLC]) {
      const {d, full, m} = open(say);
      if (!d || !m.bp.meta!.given) continue;
      const p = initialP(d);
      const s = initialS(d);
      const subs = (hs: Shape[]) => {
        const w = hs.filter((h): h is Extract<Shape, {t: 'text'}> => h.t === 'text' && !!h.s && !!h.fill);
        return w.flatMap((x, i) => w.slice(i + 1).filter((y) => y.fill === x.fill && (y.size ?? 12) !== (x.size ?? 12) && x.s.length < 3 && y.s.length < 3 && touch(textBox(x), textBox(y))).map((y) => `${x.s}${y.s} ${(y.x - x.x).toFixed(1)} ${(y.y - x.y).toFixed(1)}`)).sort();
      };
      const raw = full.draw(p, 0, s);
      if (!vecs(raw).length) continue;
      const [a, b] = [subs(raw), subs(d.draw(p, 0, s))];
      seenPairs += a.length;
      if (a.some((x) => !b.includes(x))) bad.push(`${say.slice(0, 50)}: ${a} → ${b}`);
    }
    expect(bad).toEqual([]);
    expect(seenPairs).toBeGreaterThan(2);
  }, 60000);
  it('xe đi rồi quay lại: hai mũi tên vận tốc dài bằng nhau, đồ thị không còn lưới để đọc số', () => {
    const {d, full} = open('Một ô tô đi từ A đến B cách nhau 100 km với tốc độ 50 km/h, nghỉ 1 giờ rồi quay lại A với tốc độ 40 km/h. Tính thời gian cả đi lẫn về.');
    const p = initialP(d!);
    const [raw, seen] = [full, d!].map((q) => q.draw(p, 1, initialS(d!)));
    expect(vecs(raw).length).toBe(2);
    expect(new Set(vecs(seen).map((q) => long(q).toFixed(2))).size).toBe(1);
    expect(raw.filter((h) => 'aid' in h && h.aid).length).toBeGreaterThan(5);
    expect(seen.some((h) => 'aid' in h && h.aid)).toBe(false);
  });
});
