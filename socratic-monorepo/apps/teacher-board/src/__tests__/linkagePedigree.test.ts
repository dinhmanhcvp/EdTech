/** Liên kết, hoán vị gene và phả hệ nhiều đời đọc từ đề; tỉ lệ và xác suất so với cách tính độc lập. */
import {describe, expect, it} from 'vitest';
import {initialP, initialS} from '../engines/families/Controls';
import {drawnScene} from '../utils/drawn';
import {ill, pass, solvePedigree, type Mode} from '../utils/drawn/genetics';
import type {Person} from '../utils/drawn/chembio';
import type {Fig} from '../utils/drawn/mech';
import {linkCross, linkGametes} from '../utils/drawn/sceneLink';
import {problemModel} from '../utils/problem';
import {speechText} from '@socratic/types';
import {parseProblem} from '../utils/problem/text';
import {traitsOf} from '../utils/problem/traits';
import {storyOf} from '../utils/story';
import {veilScene, type Given} from '../utils/problem/veil';
import type {P, S, SceneData} from '../utils/presets/types';

const open = (say: string) => {
  const m = problemModel(say);
  expect(m, say).not.toBeNull();
  const meta = m!.bp.meta as {drawn: Fig & Record<string, unknown>; given?: Given[]; told?: string};
  const full = drawnScene(meta.drawn);
  return {id: m!.bp.templateId, fig: meta.drawn, told: meta.told ?? '', full, veiled: meta.given ? veilScene(full, {given: meta.given}) : full};
};
const words = (d: SceneData, p: P = initialP(d), s: S = initialS(d)) =>
  [...d.draw(p, 0, s).flatMap((h) => (h.t === 'text' ? [h.s] : [])), ...(d.readouts ?? []).map((r) => r.value(p, 0, s)), d.tell!(p, 0, s)].join(' | ');
/** mọi trạng thái của thẻ và thanh trượt: số hữu hạn, chữ trong khung */
const inside = (d: SceneData, name: string) => {
  const [W, H] = d.viewBox;
  const [p0, s0] = [initialP(d), initialS(d)];
  const runs: [P, S][] = [[p0, s0], ...(d.sliders ?? []).flatMap((q) => [q.min, q.max].map((v): [P, S] => [{...p0, [q.key]: v}, s0])), ...(d.choices ?? []).flatMap((q) => q.options.map(([v]): [P, S] => [p0, {...s0, [q.key]: v}]))];
  for (const [p, s] of runs)
    for (const h of d.draw(p, 0, s)) {
      for (const v of Object.values(h)) if (typeof v === 'number') expect(Number.isFinite(v), name).toBe(true);
      if (h.t === 'text') expect(h.x >= 0 && h.x <= W && h.y > 0 && h.y < H, `${name} "${h.s}" ${h.x},${h.y} / ${H}`).toBe(true);
    }
};

/** [đề, p1, p2, f (%), bên không trao đổi chéo] */
const LINK: [string, string, string | undefined, number, string?][] = [
  ['Ở ruồi giấm, gene A quy định thân xám trội hoàn toàn so với a thân đen, B cánh dài trội so với b cánh cụt, hai gene cùng nằm trên một NST. Cho ruồi đực AB/ab lai với ruồi cái ab/ab. Xác định tỉ lệ kiểu hình.', 'ab/ab', 'AB/ab', 0, 'p2'],
  ['Cơ thể AB/ab có hoán vị gene với tần số 20%, tính tỉ lệ các loại giao tử.', 'AB/ab', undefined, 20],
  ['Ở ruồi giấm, lai phân tích ruồi cái F1 thu được 965 xám dài, 944 đen cụt, 206 xám cụt, 185 đen dài. Tính tần số hoán vị gene.', 'AB/ab', 'ab/ab', 30, 'p2'],
  ['Một cơ thể có kiểu gene Ab/aB, khoảng cách giữa hai gene là 18 cM. Xác định các loại giao tử.', 'Ab/aB', undefined, 18],
  ['Cho phép lai P: AB/ab × AB/ab, hoán vị gene xảy ra ở cả hai bên với tần số 20%. Tính tỉ lệ kiểu hình ở đời con.', 'AB/ab', 'AB/ab', 20],
  ['Ở ruồi giấm, P: AB/ab x AB/ab, f = 18%. Tính tỉ lệ ruồi thân đen cánh cụt.', 'AB/ab', 'AB/ab', 18, 'p2'],
  ['Lai hai cơ thể dị hợp tử chéo, hai cặp gene liên kết hoàn toàn. Xác định tỉ lệ kiểu gene đời con.', 'Ab/aB', 'Ab/aB', 0],
  ['Cây dị hợp hai cặp gene liên kết Ab/aB tự thụ phấn, hoán vị gene một bên với tần số 0,4. Tìm tỉ lệ kiểu hình.', 'Ab/aB', 'Ab/aB', 40],
  ['Ở cà chua, gene A thân cao, a thân thấp, gene B quả tròn, b quả bầu dục cùng nằm trên một cặp nhiễm sắc thể. Cho cây dị hợp đều lai phân tích, biết tần số hoán vị là 16%.', 'AB/ab', 'ab/ab', 16],
  ['Ở ruồi giấm, P thuần chủng thân xám cánh cụt lai với thân đen cánh dài được F1. Cho ruồi cái F1 lai phân tích, biết hai gene liên kết và có hoán vị gene. Xác định tỉ lệ kiểu hình.', 'Ab/aB', 'ab/ab', 30, 'p2'],
  ['Ruồi đực Bv/bV giảm phân cho những loại giao tử nào?', 'Ab/aB', undefined, 0, 'p1'],
  ['Cơ thể BD/bd giảm phân, f = 30%. Viết tỉ lệ giao tử.', 'AB/ab', undefined, 30],
  ['Cho lai phân tích cây F1 dị hợp hai cặp gene, đời con thu được 410 cao đỏ, 400 thấp trắng, 95 cao trắng, 90 thấp đỏ. Hai gene có di truyền liên kết gene không, tính tần số hoán vị.', 'AB/ab', 'ab/ab', 30],
  ['Một tế bào sinh tinh có kiểu gene AB/ab xảy ra trao đổi chéo. Kể tên các giao tử tạo thành.', 'AB/ab', undefined, 30],
];

describe('liên kết gene, hoán vị gene', () => {
  for (const [say, p1, p2, f, never] of LINK)
    it(say.slice(0, 70), () => {
      const {id, fig, full} = open(say);
      expect(id).toBe('DRAWN_LINKAGE');
      expect([fig.p1, fig.p2, fig.num.f, fig.never]).toEqual([p1, p2, f, never ?? '']);
      inside(full, say);
      expect(full.grip).toBeTruthy();
    });

  it('giao tử: mỗi loại liên kết (1 − f)/2, mỗi loại hoán vị f/2; dị hợp chéo thì đổi vai', () => {
    const of = (g: string, f: number) => Object.fromEntries(linkGametes(g, f).map((q) => [q.h, q.share]));
    expect(of('AB/ab', 0.2)).toEqual({AB: 0.4, ab: 0.4, Ab: 0.1, aB: 0.1});
    expect(of('Ab/aB', 0.3)).toEqual({Ab: 0.35, aB: 0.35, AB: 0.15, ab: 0.15});
    expect(of('AB/ab', 0)).toEqual({AB: 0.5, ab: 0.5});
    expect(of('Ab/ab', 0.2)).toEqual({Ab: 0.5, ab: 0.5});
  });
  it('kiểu hình so với công thức: aabb = giao tử ab mẹ × giao tử ab bố; A-bb = aaB- = 1/4 − aabb', () => {
    for (const f of [0, 0.1, 0.2, 0.4, 0.5])
      for (const [g, ab] of [['AB/ab', (1 - f) / 2], ['Ab/aB', f / 2]] as const) {
        const {pheno} = linkCross(g, g, f, f);
        expect(pheno[3]).toBeCloseTo(ab * ab, 9);
        expect(pheno[0]).toBeCloseTo(0.5 + ab * ab, 9);
        expect(pheno[1]).toBeCloseTo(0.25 - ab * ab, 9);
        expect(pheno[2]).toBeCloseTo(0.25 - ab * ab, 9);
        // ruồi giấm: đực không hoán vị
        const fly = linkCross(g, g, f, 0).pheno[3];
        expect(fly).toBeCloseTo(ab * (g === 'AB/ab' ? 0.5 : 0), 9);
      }
  });
  it('số tính ra bị che, số đề cho còn; đề hỏi f thì không chỗ nào lộ 17%', () => {
    const a = words(open(LINK[1][0]).veiled);
    expect(a).toContain('20%');
    expect(a).not.toMatch(/40%|10%/);
    const b = open(LINK[2][0]);
    const w = words(b.veiled);
    for (const n of ['965', '944', '206', '185']) expect(w).toContain(n);
    expect(w + b.told).not.toMatch(/17|8,5%|41,5|391|2300/);
    expect(words(b.veiled)).not.toMatch(/35%|15%|30%/);
    const c = words(open(LINK[4][0]).veiled);
    expect(c).not.toMatch(/16%|66%|9%|40%/);
    expect(words(open(LINK[0][0]).veiled)).not.toMatch(/50%/);
  });
  it('đề phân li độc lập, nhóm máu, liên kết giới tính vẫn như cũ', () => {
    expect(open('Cho lai cây đậu hạt vàng trơn dị hợp hai cặp gene AaBb với nhau. Xác định tỉ lệ kiểu hình ở đời con.').id).toBe('DRAWN_CROSS');
    expect(open('Bố nhóm máu A, mẹ nhóm máu B sinh con nhóm máu O. Xác định kiểu gene của bố mẹ.').fig.mode).toBe('abo');
    expect(open('Ruồi giấm cái mắt đỏ dị hợp giao phối với ruồi đực mắt trắng. Tính tỉ lệ đời con.').fig.mode).toBe('x');
  });
});

/** [đề, số người, số đời, số người mắc bệnh, số cặp vợ chồng] */
const TREES: [string, number, number, number, number][] = [
  ['Phả hệ về bệnh bạch tạng: người I.1 bị bệnh, I.2 bình thường sinh II.1, II.2 bình thường. II.2 kết hôn với II.3 bình thường sinh III.1 bị bệnh và III.2 bình thường.', 7, 3, 2, 2],
  ['Trong phả hệ, I.1 và I.2 bình thường sinh con gái II.1 bị bệnh và con trai II.2 bình thường. II.2 lấy II.3 bình thường sinh con trai III.1 bình thường. III.1 kết hôn với III.2 bị bệnh sinh con gái IV.1 bị bệnh. IV.1 lấy IV.2 bình thường sinh V.1 bình thường. Bệnh do gene nào?', 10, 5, 3, 4],
  ['Cụ ông bị mù màu, cụ bà bình thường sinh ông nội bình thường. Ông nội và bà nội bình thường sinh bố bình thường. Bố mẹ bình thường sinh một con trai mù màu và một con gái bình thường. Con gái này lấy chồng bình thường sinh một cháu trai bị bệnh. Lập phả hệ.', 10, 5, 3, 4],
  ['Đời thứ nhất của một gia đình: người đàn ông bị bệnh lấy vợ bình thường sinh một con trai bình thường và một con gái bình thường. Người con gái này lấy chồng bình thường sinh một cháu trai bị bệnh và một cháu gái bình thường. Cháu gái này lấy chồng bình thường sinh một con trai bị bệnh. Vẽ phả hệ bệnh máu khó đông.', 9, 4, 3, 3],
  ['Bố mẹ bình thường sinh một con gái bị bệnh bạch tạng và một con trai bình thường. Người con trai này lấy vợ bình thường, xác suất sinh con bị bệnh là bao nhiêu?', 5, 2, 1, 2],
  ['Ông nội bị mù màu, bà nội bình thường, bố mẹ bình thường sinh một con trai mù màu và hai con gái bình thường. Lập phả hệ.', 7, 3, 2, 2],
  ['Ở thế hệ thứ nhất, người I.1 (nữ) mắc bệnh, người I.2 (nam) bình thường, họ có con là II.1 và II.2 đều bình thường. Thế hệ thứ hai, II.2 lấy II.3 bị bệnh sinh III.1 bị bệnh. Thế hệ thứ tư có IV.1 là con của III.1 và III.2. Vẽ phả hệ.', 8, 4, 3, 3],
  ['Một gia đình có người bị điếc bẩm sinh: I.1 bình thường, I.2 bình thường, II.1 bị bệnh. Biết I.1 và I.2 sinh II.1, II.2. II.2 kết hôn với II.3 và sinh III.1, III.2. III.2 cưới III.3 sinh ra IV.1 bị bệnh.', 9, 4, 2, 3],
  ['Cụ bà bị bệnh máu khó đông, cụ ông bình thường sinh ông ngoại bị bệnh. Ông bà ngoại sinh mẹ bình thường. Bố mẹ sinh một con trai bị bệnh. Lập phả hệ gia đình cụ ngoại.', 7, 4, 3, 3],
  ['Bố mẹ bình thường sinh một con trai bị bệnh và một con gái bình thường. Con gái này lấy chồng bị bệnh sinh hai con trai bình thường và một con gái bị bệnh. Con gái bị bệnh này lấy chồng bình thường sinh một con trai bị bệnh. Phả hệ này cho biết gì về gene gây bệnh?', 10, 4, 4, 3],
  ['Cụ ông bị bệnh bạch tạng, cụ bà bình thường sinh ông nội bình thường. Ông bà nội sinh bố bình thường. Bố mẹ sinh một con trai bình thường. Người con trai này lấy vợ bình thường sinh một cháu gái bị bệnh. Vẽ phả hệ.', 9, 5, 2, 4],
];

describe('phả hệ nhiều đời', () => {
  for (const [say, n, gens, sick, couples] of TREES)
    it(say.slice(0, 70), () => {
      const {id, fig, full} = open(say);
      expect(id).toBe('DRAWN_PEDIGREE');
      const people = fig.people as Person[];
      expect([people.length, new Set(people.map((q) => q.y)).size, people.filter((q) => q.sick).length, (fig.pairs as unknown[]).length]).toEqual([n, gens, sick, couples]);
      // cùng đời không đè nhau, bố mẹ đứng trước con trong danh sách
      people.forEach((q, i) => {
        people.slice(i + 1).forEach((o) => o.y === q.y && expect(Math.abs(o.x - q.x), `${q.name} ${o.name}`).toBeGreaterThanOrEqual(79));
        if (q.dad !== undefined) expect(q.dad < i && q.mom! < i && people[q.dad].male && !people[q.mom!].male).toBe(true);
      });
      inside(full, say);
      expect(solvePedigree(people, fig.pairs as [number, number][], 'ar', 0.05).geno.length).toBe(n);
    });
});

/** cách cũ: liệt kê mọi cách gán kiểu gene */
function brute(people: Person[], pairs: [number, number][], mode: Mode, q: number) {
  const copies = (male: boolean) => (mode === 'y' ? (male ? [0, 1] : [0]) : mode[0] === 'x' && male ? [0, 1] : [0, 1, 2]);
  const prior = (male: boolean, k: number) => (mode === 'y' && !male ? 1 : mode !== 'ar' && mode !== 'ad' && male ? [1 - q, q][k] : [(1 - q) ** 2, 2 * q * (1 - q), q * q][k]);
  const g: number[] = [];
  const geno = people.map(() => [0, 0, 0]);
  const any = pairs.map(() => 0);
  let total = 0;
  const go = (i: number, w: number) => {
    if (!w) return;
    if (i === people.length) {
      total += w;
      g.forEach((k, j) => (geno[j][k] += w));
      pairs.forEach(([a, b], j) => {
        const [d, m] = people[a].male ? [g[a], g[b]] : [g[b], g[a]];
        for (const male of [true, false]) for (const k of copies(male)) if (ill(mode, male, k)) any[j] += (w * pass(mode, d, m, male, k)) / 2;
      });
      return;
    }
    const p = people[i];
    for (const k of copies(p.male)) {
      if (ill(mode, p.male, k) !== p.sick) continue;
      g[i] = k;
      go(i + 1, w * (p.dad === undefined ? prior(p.male, k) : pass(mode, g[p.dad], g[p.mom!], p.male, k)));
    }
  };
  go(0, 1);
  return {ok: total > 0, geno: geno.map((r) => r.map((v) => (total ? v / total : 0))), any: any.map((v) => (total ? v / total : 0))};
}

describe('suy luận phả hệ', () => {
  it('khử dần cho đúng kết quả của cách liệt kê, cả năm kiểu di truyền', () => {
    for (const [say] of TREES) {
      const {fig} = open(say);
      const people = fig.people as Person[];
      const pairs = fig.pairs as [number, number][];
      for (const mode of ['ar', 'ad', 'xr', 'xd', 'y'] as Mode[]) {
        const [a, b] = [solvePedigree(people, pairs, mode, 0.05), brute(people, pairs, mode, 0.05)];
        expect(a.ok, mode).toBe(b.ok);
        if (!a.ok) continue;
        a.geno.forEach((r, i) => r.forEach((v, k) => expect(v).toBeCloseTo(b.geno[i][k], 9)));
        a.next.forEach((r, j) => expect(r.any).toBeCloseTo(b.any[j], 9));
      }
    }
  });
  it('20 người giải dưới 50 ms', () => {
    // bốn đời: mỗi cặp một con gái lấy chồng ngoài, thêm các anh em
    const people: Person[] = [{x: 0, y: 0, male: true, sick: false, name: ''}, {x: 1, y: 0, male: false, sick: false, name: ''}];
    const pairs: [number, number][] = [[0, 1]];
    while (people.length < 20) {
      const [a, b] = pairs[pairs.length - 1];
      const first = people.length;
      for (let i = 0; i < 4; i++) people.push({x: i, y: pairs.length, male: false, sick: false, name: '', dad: a, mom: b});
      people.push({x: 9, y: pairs.length, male: true, sick: false, name: ''});
      pairs.push([first + 4, first]);
    }
    const t = performance.now();
    for (let i = 0; i < 5; i++) solvePedigree(people, pairs, 'ar', 0.05);
    expect((performance.now() - t) / 5).toBeLessThan(50);
  });
});

const read = (say: string) => {
  const m = problemModel(say);
  expect(m, say).not.toBeNull();
  const meta = m!.bp.meta as {drawn?: Fig & Record<string, unknown>; told?: string; given?: Given[]};
  return {id: m!.bp.templateId, bp: m!.bp, fig: meta.drawn!, told: meta.told ?? ''};
};
const scene = (say: string) => {
  const o = open(say);
  const p = initialP(o.veiled);
  const s = initialS(o.veiled);
  return {...o, p, s, values: (more: S = {}) => (o.veiled.readouts ?? []).map((r) => r.value(p, 0, {...s, ...more}))};
};
/** tỉ lệ các kiểu gene mà bài Hardy–Weinberg nhận được */
const hw = (say: string) => JSON.stringify((read(say).bp.meta as {freqs: unknown}).freqs);

describe('lỗi phần Sinh đã sửa', () => {
  it('phép lai từ đề: tỉ lệ tính ra có dấu che, mở thường không thấy dấu trong lời đọc', () => {
    const d = scene('Cho đậu Hà Lan hạt vàng Aa tự thụ phấn. Xác định tỉ lệ kiểu gene, kiểu hình ở đời con.');
    expect(d.full.readouts![2].value(d.p, 0, d.s)).toContain('\u2060');
    expect(d.values()[2]).not.toMatch(/\d/);
  });
  it('allele a khác allele A', () => {
    expect(hw('Quần thể cân bằng di truyền có tần số allele a là 0,2. Tính tần số các kiểu gene.')).toBe(hw('Quần thể cân bằng di truyền có tần số allele A là 0,8. Tính tần số các kiểu gene.'));
  });
  it('phân số và phần trăm kiểu hình lặn; không đọc được thì không nhận', () => {
    const one = 'Ở một quần thể người cân bằng Hardy-Weinberg, tỉ lệ người bị bạch tạng là 1/10000. Tính tần số allele.';
    expect(hw(one)).toMatch(/0[.,]0?0?99|0[.,]9801|0\.01/);
    expect(read('Quần thể cân bằng có 4% số cá thể mang kiểu gene aa. Tính tần số allele.').id).toBe('BIO_HARDY_WEINBERG');
    expect(problemModel('Quần thể cân bằng di truyền, cứ 2/3 số con sinh ra được đánh dấu. Tính tần số allele.')?.bp.templateId).not.toBe('BIO_HARDY_WEINBERG');
  });
  it('chữ f của F1, Fa không phải tần số hoán vị', () => {
    expect(read('Lai phân tích cây F1, Fa thu được 10% cây thân thấp quả bầu dục, hai gene liên kết có hoán vị. Tính tần số hoán vị.').fig.num.f).toBe(30);
  });
  it('"gene liên kết có hoán vị" không ra phép lai một gene', () => {
    const r = read('Ở đậu, hai gene liên kết có hoán vị, cho F1 dị hợp hai cặp gene tự thụ phấn. Xác định tỉ lệ kiểu hình F2.');
    expect([r.id, r.fig.p1, r.fig.p2]).toEqual(['DRAWN_LINKAGE', 'AB/ab', 'AB/ab']);
  });
  it('một tế bào sinh tinh: giới đực, hai hoặc bốn loại, không tỉ lệ', () => {
    const a = scene('Một tế bào sinh tinh của ruồi giấm có kiểu gene AB/ab giảm phân cho những loại giao tử nào?');
    expect(a.fig.sex).toEqual(['đực']);
    expect(a.values()[0]).toBe('AB · ab');
    const b = scene('Một tế bào sinh tinh có kiểu gene AB/ab xảy ra trao đổi chéo. Kể tên các giao tử tạo thành.');
    expect(b.values()[0]).toBe('AB · ab · Ab · aB');
    expect(b.values({xo: 'no'})[0]).toBe('AB · ab');
    expect(words(b.veiled)).not.toMatch(/%/);
    expect(read('Một tế bào sinh trứng có kiểu gene Ab/aB giảm phân. Cho biết loại giao tử.').fig.sex).toEqual(['cái']);
  });
  it('lưới thức ăn: "ăn" trong câu quan hệ là động từ', () => {
    const r = read('Lưới thức ăn: sâu ăn lá cây, chim sâu ăn sâu, rắn ăn chim sâu. Xác định bậc dinh dưỡng.');
    const names = r.fig.names as string[];
    const links = ((r.fig.links as [number, number][] | undefined) ?? names.slice(1).map((_, i): [number, number] => [i, i + 1])).map(([a, b]) => `${names[a]}>${names[b]}`);
    expect(links.sort()).toEqual(['chim sâu>rắn', 'lá cây>sâu', 'sâu>chim sâu']);
  });
  it('hai cặp ông bà: xét đúng cặp đề hỏi', () => {
    const d = scene('Phả hệ: I.1 và I.2 bình thường sinh II.1, II.2. I.3 và I.4 bình thường sinh II.3, II.4. II.2 lấy II.4 sinh III.1 bị bệnh. II.1 lấy II.3 sinh III.2. Tính xác suất con của II.1 và II.3 bị bệnh.');
    expect(d.full.readouts![2].label).toBe('Con tiếp theo của II.1 × II.3 mắc bệnh');
    const e = scene('Phả hệ về bệnh bạch tạng: I.1 và I.2 bình thường sinh II.1, II.2 bị bệnh. I.3 và I.4 bình thường sinh II.3, II.4. II.3 lấy II.1 sinh III.1. Lập phả hệ.');
    expect(e.full.readouts![2].label).toContain('II.3 × II.1');
  });
  it('kiểu di truyền đề đã nói được đặt sẵn', () => {
    const mode = (say: string) => scene(say).s.mode;
    expect(mode('Bệnh do gene trội trên NST thường. Bố bị bệnh, mẹ bình thường sinh một con trai bình thường. Vẽ phả hệ.')).toBe('ad');
    expect(mode('Phả hệ một bệnh do gene lặn trên NST X: bố bình thường, mẹ bình thường sinh một con trai bị bệnh. Xác suất con tiếp theo bị bệnh?')).toBe('xr');
  });
  it('nhóm máu: bố mẹ của từng người cho biết dị hợp', () => {
    for (const say of ['Người vợ máu A có bố máu O, lấy chồng máu B có mẹ máu O. Xác suất con máu O?', 'Người vợ nhóm máu A có bố nhóm máu O, lấy chồng nhóm máu B có mẹ nhóm máu O. Xác suất sinh con nhóm máu O?'])
      expect(read(say).fig.pick).toEqual({p1: 'Pi', p2: 'Qi'});
  });
  it('số đếm mà không nói đều hay chéo: thẻ kiểu gene cũng là đặt thử', () => {
    expect(read(LINK[2][0]).told).toMatch(/thẻ kiểu gene dị hợp đều cũng chỉ là đặt thử/);
    expect(read('Ruồi cái AB/ab lai phân tích thu được 965 xám dài, 944 đen cụt, 206 xám cụt, 185 đen dài. Tính f.').told).not.toMatch(/dị hợp đều cũng/);
  });
  it('số tính ra trùng số đề cho vẫn bị che; mở thường thì đủ số', () => {
    const o = open('Cơ thể AB/ab giảm phân, hoán vị gene với tần số 20%, lai với AB/ab. Tỉ lệ con aabb là bao nhiêu? Biết 40% và 16% là hai số gây nhiễu.');
    expect(words(o.veiled)).not.toMatch(/(?:40|16|10)%/);
    expect(words(o.full).replace(/\u2060/g, '')).toContain('16%');
    expect(o.full.tell!(initialP(o.full), 0, initialS(o.full))).not.toContain('\u2060');
  });
  it('phả hệ đề hỏi: không nhãn, không danh sách, không xác suất; chọn giả thuyết thì báo phù hợp hay không', () => {
    const d = scene('Bố mẹ bình thường sinh một con gái bị bệnh và một con trai bình thường. Bệnh do gene trội hay lặn? Xác định kiểu gene của bố mẹ. Lập phả hệ.');
    expect(d.s.mode).toBe('?');
    expect(d.values()).toEqual(['?', '?', '?']);
    expect(words(d.veiled)).not.toMatch(/Aa|aa|AA|phù hợp với/);
    expect(words(d.veiled, d.p, {...d.s, mode: 'ar'})).toContain('phù hợp với sơ đồ');
    expect(words(d.veiled, d.p, {...d.s, mode: 'ad'})).toContain('không phù hợp');
    expect(d.values({mode: 'y'})[2]).toBe('?');
    inside(d.full, 'hỏi');
  });
  it('2n khác 4 thì nói rõ mô hình minh họa', () => {
    // có số lần nguyên phân thì có cảnh riêng, đếm đúng bộ nhiễm sắc thể của đề
    expect(read('Tế bào có 2n = 8 nguyên phân 3 lần. Tính số tế bào con.').fig).toMatchObject({kind: 'double', what: 'cell', num: {k: 3, c: 8}});
    expect(read('Ở lúa 2n = 24, một tế bào giảm phân. Xác định số NST trong giao tử.').told).toContain('đề cho 2n = 24');
  });
  it('gene trên X: cho F1 giao phối thì dựng F1 × F1', () => {
    expect(read('Ở ruồi giấm, gene quy định mắt trắng nằm trên NST X. Cho ruồi cái mắt đỏ thuần chủng lai ruồi đực mắt trắng được F1, cho F1 giao phối với nhau, xác định F2.').fig.pick).toEqual({p1: 'Mm', p2: 'MY'});
  });
  it('quả bầu dục là lặn so với quả tròn', () => {
    expect(traitsOf(parseProblem('Cho cây quả bầu dục lai với cây quả tròn'))[0]).toMatchObject({d: 'tròn', r: 'bầu dục'});
  });
  it('nữ dị hợp chắc chắn mang gene được tô nửa hình', () => {
    const d = scene('Phả hệ một bệnh: bố bị mù màu, mẹ bình thường sinh một con gái bình thường và một con trai bị bệnh. Lập phả hệ.');
    const half = (mode: string) => d.full.draw(d.p, 0, {...d.s, mode}).filter((h) => h.t === 'path' && h.fill === '#DB8A7E').length;
    expect(half('xr')).toBe(2);
  });
  it('18 cM đã dùng thì không báo bỏ', () => {
    expect(read('Hai gene cách nhau 18 cM, cơ thể Ab/aB giảm phân cho các giao tử nào?').told).not.toContain('không dùng');
  });
  it('lời mô tả phả hệ đúng màu đang tô', () => {
    expect(storyOf('DRAWN_PEDIGREE')!.see).toContain('tô đỏ sẫm');
  });
  it('trình tự viết X là C', () => {
    expect((read('Đoạn gene có mạch gốc TAX GGA TTT XXG. Xác định trình tự mRNA.').bp.meta as {set: {dna: string}}).set.dna).toBe('TACGGATTTCCG');
  });
  it('"A b trên a B", "Ab trên aB"', () => {
    for (const say of ['Cơ thể A b trên a B giảm phân, hoán vị gene với tần số 20%.', 'Cơ thể Ab trên aB có hoán vị gene tần số 20%, viết giao tử.'])
      expect(read(say).fig.p1).toBe('Ab/aB');
  });
  it('vi khuẩn sinh sản không có sức chứa thì không có ô K/2', () => {
    const d = scene('Vi khuẩn E. coli cứ 20 phút phân chia một lần, ban đầu có 100 tế bào. Sau 3 giờ có bao nhiêu tế bào?');
    expect(d.full.readouts!.map((r) => r.label)).not.toContain('Tăng nhanh nhất khi');
  });
});

it('lời đọc không vướng dấu đánh dấu số tính ra', () => {
  expect(speechText('Tỉ lệ \u20603 : \u20601.')).not.toContain('\u2060');
});
