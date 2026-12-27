/** Ba gene liên kết, hai gene cùng trên X, và thẻ kiểu gene khi đề hỏi kiểu gene. */
import {describe, expect, it} from 'vitest';
import {initialP, initialS} from '../engines/families/Controls';
import {drawnScene} from '../utils/drawn';
import type {Fig} from '../utils/drawn/mech';
import {linkCross} from '../utils/drawn/sceneLink';
import {gametes3, threePoint} from '../utils/drawn/sceneLink3';
import {problemModel} from '../utils/problem';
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
/** mọi thẻ và hai đầu thanh trượt: số hữu hạn, chữ trong khung */
const inside = (d: SceneData, name: string) => {
  const [W, H] = d.viewBox;
  const [p0, s0] = [initialP(d), initialS(d)];
  const runs: [P, S][] = [[p0, s0], ...(d.sliders ?? []).flatMap((q) => [q.min, q.max].map((v): [P, S] => [{...p0, [q.key]: v}, s0])), ...(d.choices ?? []).flatMap((q) => q.options.map(([v]): [P, S] => [p0, {...s0, [q.key]: v}]))];
  for (const [p, s] of runs)
    for (const h of d.draw(p, 1, s)) {
      for (const v of Object.values(h)) if (typeof v === 'number') expect(Number.isFinite(v), name).toBe(true);
      if (h.t === 'text') expect(h.x >= 0 && h.x <= W && h.y > 0 && h.y < H, `${name} "${h.s}" ${h.x},${h.y} / ${H}`).toBe(true);
    }
};

/** kiểm tay: f₁ = 10%, f₂ = 20%, C = 0,5 → kép 1%, đơn I 9%, đơn II 19%, liên kết 71% */
const HAND = 'Lai phân tích một cây dị hợp ba cặp gene, đời con thu được: A-B-D-: 355; aabbdd: 355; aaB-D-: 45; A-bbdd: 45; A-B-dd: 95; aabbD-: 95; A-bbD-: 5; aaB-dd: 5. Xác định trật tự các gene, khoảng cách và hệ số trùng hợp.';

const THREE: [string, number?][] = [
  [HAND],
  // gene C không: chữ E viết giữa trong đề nhưng thật ra A nằm giữa
  ['Cho ruồi dị hợp 3 cặp gen lai phân tích, thu được 400 ABE, 390 abe, 60 Abe, 62 aBE, 40 ABe, 42 abE, 3 AbE, 3 aBe. Hãy lập bản đồ di truyền.'],
  ['Phép lai phân tích ba cặp gene cho 6 lớp kiểu hình: 420 A-B-D-, 418 aabbdd, 38 aaB-D-, 42 A-bbdd, 40 A-B-dd, 42 aabbD-. Ba gene liên kết thế nào?'],
  ['Cho cay di hop ba cap gene lai phan tich thu duoc A-B-D-: 355; aabbdd: 355; aaB-D-: 45; A-bbdd: 45; A-B-dd: 95; aabbD-: 95; A-bbD-: 5; aaB-dd: 5. Tim trat tu gene.'],
  ['Ở ngô, thân cao trội so với thân thấp, hoa đỏ trội so với hoa trắng, quả tròn trội so với quả dài. Lai phân tích cây dị hợp ba cặp gene thu được 355 cây thân cao, hoa đỏ, quả tròn; 355 cây thân thấp, hoa trắng, quả dài; 45 cây thân thấp, hoa đỏ, quả tròn; 45 cây thân cao, hoa trắng, quả dài; 95 cây thân cao, hoa đỏ, quả dài; 95 cây thân thấp, hoa trắng, quả tròn; 5 cây thân cao, hoa trắng, quả tròn; 5 cây thân thấp, hoa đỏ, quả dài. Xác định khoảng cách giữa các gene.'],
  ['Ba gene cùng nằm trên một nhiễm sắc thể theo trật tự A – B – D, khoảng cách A và B là 10 cM, B và D là 20 cM. Cơ thể ABD/abd giảm phân, tính tỉ lệ các loại giao tử.', 1],
  ['Bản đồ di truyền cho biết AB = 15 cM, BD = 10 cM, AD = 25 cM. Một cơ thể dị hợp ba cặp gene liên kết giảm phân cho những loại giao tử nào, tỉ lệ bao nhiêu?', 1],
  ['Các gene liên kết: khoảng cách giữa gene A và D là 12 cM, giữa D và E là 8 cM. Hệ số trùng hợp bằng 0,5. Tính tỉ lệ giao tử trao đổi chéo kép của cơ thể ADE/ade.', 1],
  ['Ba gen liên kết theo thứ tự M - N - P, khoảng cách lần lượt là 20 cM và 10 cM, không có nhiễu. Cơ thể dị hợp ba cặp gen giảm phân tạo giao tử, tính tỉ lệ giao tử liên kết.', 1],
  ['Trên bản đồ, A cách B 30 cM và B cách D 5 cM, nhiễu hoàn toàn. Viết tỉ lệ các loại giao tử của cơ thể Abd/aBD khi giảm phân.', 1],
];

/** [đề, p1 (cái), p2 (đực), f] */
const ON_X: [string, string, string | undefined, number][] = [
  ['Ở ruồi giấm, hai gene cùng nằm trên NST X, tần số hoán vị gene 20%. Cho ruồi cái XABXab lai với ruồi đực XABY. Tính tỉ lệ kiểu hình ở đời con.', 'AB/ab', 'AB/Y', 20],
  ['Ruồi giấm cái X^{Ab}X^{aB} giao phối với đực X^{ab}Y, khoảng cách hai gene là 18 cM. Xác định tỉ lệ kiểu gene đời con.', 'Ab/aB', 'ab/Y', 18],
  ['Cho phép lai P: XᴬᴮXᵃᵇ × XᴬᴮY. Biết hoán vị gene với tần số 30%. Tính tỉ lệ ruồi đực ở đời con.', 'AB/ab', 'AB/Y', 30],
  ['Ở người, bệnh mù màu và bệnh máu khó đông do hai gene lặn cùng nằm trên NST X. Người phụ nữ dị hợp chéo lấy chồng bình thường. Xác suất sinh con trai mắc cả hai bệnh là bao nhiêu nếu tần số hoán vị là 12%?', 'Ab/aB', 'AB/Y', 12],
  ['Một người vợ có bố mắc cả hai bệnh mù màu và máu khó đông lấy chồng không mắc bệnh. Biết khoảng cách giữa hai gene là 12 cM. Tính xác suất sinh con bị cả hai bệnh.', 'AB/ab', 'AB/Y', 12],
  ['Ở ruồi giấm, mắt đỏ trội so với mắt trắng, cánh nguyên trội so với cánh xẻ, hai gene cùng trên NST X. Cho ruồi cái dị hợp đều lai phân tích, tần số hoán vị 16%.', 'AB/ab', 'ab/Y', 16],
  ['Ở ruồi giấm, mắt đỏ trội so với mắt trắng, cánh nguyên trội so với cánh xẻ, hai gene nằm trên nhiễm sắc thể X. P thuần chủng cái mắt đỏ cánh nguyên lai đực mắt trắng cánh xẻ, F1 giao phối với nhau. F2 có con đực: 410 mắt đỏ cánh nguyên, 400 mắt trắng cánh xẻ, 95 mắt đỏ cánh xẻ, 95 mắt trắng cánh nguyên. Tính tỉ lệ ruồi cái ở F2.', 'AB/ab', 'AB/Y', 19],
  ['Ruoi giam cai XAbXaB lai voi ruoi duc XABY, tan so hoan vi 0,2. Xac dinh ti le kieu hinh o doi con.', 'Ab/aB', 'AB/Y', 20],
  ['Cơ thể ruồi giấm cái XABXab giảm phân, hai mươi phần trăm là tần số hoán vị gene, f = 20%. Cho biết các loại giao tử.', 'AB/ab', undefined, 20],
  ['Ở người, gene gây mù màu và gene gây máu khó đông liên kết hoàn toàn trên X. Mẹ dị hợp đều lấy bố mù màu, không bị máu khó đông. Con của họ thế nào?', 'AB/ab', 'aB/Y', 0],
];

/** không được nhận thành ba gene liên kết hay hai gene trên X */
const NOT: string[] = [
  'Cho cây AaBbDd lai phân tích, ba cặp gene phân li độc lập. Xác định tỉ lệ kiểu hình ở đời con.',
  'Lai phân tích cây dị hợp ba cặp gene thu được A-B-D-: 100; aabbdd: 101; aaB-D-: 99; A-bbdd: 100; A-B-dd: 102; aabbD-: 98; A-bbD-: 100; aaB-dd: 101. Nhận xét quy luật di truyền.',
  'Bệnh mù màu do gene lặn trên nhiễm sắc thể X. Người mẹ mang gene bệnh lấy chồng bình thường. Tính xác suất sinh con trai bị bệnh.',
  'Ở ruồi giấm, mắt trắng do gene lặn trên NST X. Cho ruồi cái mắt đỏ dị hợp lai với ruồi đực mắt trắng.',
  'Cơ thể AB/ab có hoán vị gene với tần số 20%, tính tỉ lệ các loại giao tử.',
  'Phả hệ về bệnh mù màu và máu khó đông: ông ngoại bị mù màu, bố mẹ bình thường sinh một con trai bị máu khó đông. Lập phả hệ.',
  'Một đoạn dây AB dài 10 cm, BD dài 20 cm. Tính độ dài đoạn AD và trật tự các điểm.',
];

describe('ba gene liên kết', () => {
  it('giao tử và kiểm toán phép lai ba điểm khớp ca tính tay', () => {
    const g = gametes3(7, 1, 0.1, 0.2, 0.5);
    expect(g.reduce((a, q) => a + q.share, 0)).toBeCloseTo(1, 12);
    expect(g.map((q) => Number(q.share.toFixed(4)))).toEqual([0.355, 0.355, 0.045, 0.045, 0.095, 0.095, 0.005, 0.005]);
    const counts = Array<number>(8).fill(0);
    g.forEach((q) => (counts[q.code] = q.share * 1000));
    expect(threePoint(counts)).toMatchObject({mid: 1, hap: 7, d1: 10, d2: 20, c: 0.5});
    expect(open(HAND).fig.counts).toEqual(counts.map(Math.round));
  });
  for (const [say, direct] of THREE)
    it(say.slice(0, 70), () => {
      const {id, full} = open(say);
      expect(id).toBe('DRAWN_LINKAGE3');
      inside(full, say);
      expect(full.grip).toBeTruthy();
      expect(direct ?? 0).toBeGreaterThanOrEqual(0);
    });
  it('từ số liệu: mở ở cách thử, không lộ trật tự, khoảng cách, nhiễu', () => {
    for (const [say, direct] of THREE.filter((q) => !q[1])) {
      const {fig, veiled, told} = open(say);
      expect(direct).toBeUndefined();
      const found = threePoint(fig.counts as number[])!;
      expect(fig.mid, say).not.toBe(found.mid);
      expect(fig.hap, say).not.toBe(found.hap);
      expect([fig.num.d1, fig.num.d2]).not.toContain(found.d1);
      expect(told).toContain('một cách thử');
      expect(words(veiled)).not.toMatch(/%.*\d%|10 cM|0,5\b/);
    }
  });
  it('bản đồ đề cho: khoảng cách đặt sẵn, tỉ lệ tính ra bị che', () => {
    const o = open(THREE[5][0]);
    expect([o.fig.mid, o.fig.num.d1, o.fig.num.d2, o.fig.num.c]).toEqual([1, 10, 20, 1]);
    expect(words(o.veiled)).toContain('10 cM');
    expect(words(o.veiled)).not.toMatch(/36%|\d%/);
    expect(words(o.full)).toContain('36%');
    expect(open(THREE[7][0]).fig).toMatchObject({mid: 1, num: {d1: 12, d2: 8, c: 0.5}});
    expect(open(THREE[9][0]).fig).toMatchObject({num: {d1: 30, d2: 5, c: 0}});
  });
});

describe('hai gene cùng trên X', () => {
  for (const [say, p1, p2, f] of ON_X)
    it(say.slice(0, 70), () => {
      const {id, fig, full} = open(say);
      expect(id).toBe('DRAWN_LINKAGE');
      expect([fig.onX, fig.p1, fig.p2, fig.num.f]).toEqual([true, p1, p2, f]);
      inside(full, say);
      expect(words(full)).toContain('Xᴬ'.slice(0, 1));
    });
  it('tỉ lệ theo giới: con đực theo đúng giao tử của mẹ', () => {
    const {sexed} = linkCross('AB/ab', 'AB/Y', 0.2, 0);
    expect(sexed.map((v) => Number(v.toFixed(3)))).toEqual([0.5, 0, 0, 0, 0.2, 0.05, 0.05, 0.2]);
  });
  it('viết kiểu gene bằng chữ trên, Y không mang gene', () => {
    const o = open(ON_X[0][0]);
    expect(words(o.full)).toContain('XᴬᴮXᵃᵇ');
    expect(words(o.full)).toContain('XᴬᴮY');
    expect(words(o.veiled)).not.toMatch(/40%|10%/);
  });
  it('đề hỏi tần số: thanh f chỉ đặt thử', () => {
    const o = open('Ở ruồi giấm, lai ruồi cái XABXab với đực XabY được đời con đực: 420 ruồi, 415 ruồi, 84 ruồi, 81 ruồi. Tính tần số hoán vị gene.');
    expect(o.fig.num.f).toBe(30);
    expect(words(o.veiled) + o.told).not.toMatch(/16,5/);
  });
});

describe('không nhận nhầm', () => {
  for (const say of NOT)
    it(say.slice(0, 70), () => {
      const m = problemModel(say);
      const fig = m?.bp.meta?.drawn as {kind?: string; onX?: boolean} | undefined;
      expect([fig?.kind === 'linkage3', !!fig?.onX]).toEqual([false, false]);
    });
});

/** [đề hỏi kiểu gene, kiểu gene đáp số của hai thẻ (undefined: thẻ ấy đề đã cho hoặc buộc phải vậy)] */
const ASKED: [string, string?, string?][] = [
  ['Bố nhóm máu A, mẹ nhóm máu B sinh con nhóm máu O. Xác định kiểu gene của bố mẹ.', 'Qi', 'Pi'],
  ['Nhóm máu ở người do ba allele IA, IB, IO quy định. Một cặp vợ chồng, chồng nhóm máu A, vợ nhóm máu B, sinh con trai đầu lòng nhóm máu O. Xác định kiểu gene của hai vợ chồng.', 'Qi', 'Pi'],
  ['Bệnh mù màu do gene lặn trên nhiễm sắc thể X. Bố mẹ đều nhìn màu bình thường, sinh con trai bị mù màu. Tìm kiểu gene của bố mẹ.', 'Mm'],
  ['Ở đậu Hà Lan, hạt vàng trội so với hạt xanh. Cho cây hạt vàng lai với cây hạt vàng, đời con có cả hạt xanh. Xác định kiểu gene của hai cây đem lai.', 'Aa', 'Aa'],
  ['Cho cây đậu hoa đỏ lai với cây hoa trắng, F1 toàn hoa đỏ. Xác định kiểu gene của P.', 'AA'],
  ['Ở đậu, thân cao trội so với thân thấp, hoa đỏ trội so với hoa trắng. Cho cây thân cao, hoa đỏ tự thụ phấn, đời con tỉ lệ 9 : 3 : 3 : 1. Xác định kiểu gene của bố mẹ.', 'AaBb', 'AaBb'],
  ['Ở cà chua, thân cao trội so với thân thấp, quả tròn trội so với quả bầu dục, hai gene liên kết. Lai phân tích cây F1 được 410 cao tròn, 400 thấp bầu dục, 95 cao bầu dục, 90 thấp tròn. Xác định kiểu gene của F1.', 'AB/ab'],
  ['Ở ruồi giấm, P thuần chủng thân xám cánh cụt lai với thân đen cánh dài được F1. Cho F1 lai phân tích, biết hai gene liên kết và có hoán vị gene. Xác định kiểu gene của F1.', 'Ab/aB'],
  ['Ở ruồi giấm, mắt đỏ trội so với mắt trắng, cánh nguyên trội so với cánh xẻ, hai gene trên NST X. Cho ruồi cái lai phân tích được con đực: 410 mắt đỏ cánh nguyên, 400 mắt trắng cánh xẻ, 95 mắt đỏ cánh xẻ, 90 mắt trắng cánh nguyên. Xác định kiểu gene của ruồi cái.', 'AB/ab'],
  [HAND, 'ABD/abd'],
  ['Ba gene cùng một nhiễm sắc thể: AB = 10 cM, BD = 20 cM, AD = 30 cM. Xác định trật tự các gene và tỉ lệ giao tử.', 'B'],
];

describe('đề hỏi kiểu gene: không chỗ nào mở bằng đáp số', () => {
  for (const [say, a1, a2] of ASKED)
    it(say.slice(0, 70), () => {
      const o = open(say);
      const s = initialS(o.veiled);
      const p = initialP(o.veiled);
      expect(o.told).toMatch(/một cách thử/);
      if (o.id === 'DRAWN_LINKAGE3') {
        expect(o.fig.mid).not.toBe(1);
        return;
      }
      [a1, a2].forEach((ans, i) => ans && expect(s[`p${i + 1}`], say).not.toBe(ans));
      // tên bố mẹ trên hình và trong lời kể viết theo thẻ đang đặt, không theo đáp số
      if (o.id === 'DRAWN_CROSS') {
        const show = (g: string) => (o.fig.mode === 'x' ? [...g].map((c) => ({M: 'Xᴬ', m: 'Xᵃ'})[c] ?? c).join('') : o.fig.mode === 'abo' ? [...g].map((c) => ({P: 'Iᴬ', Q: 'Iᴮ'})[c] ?? c).join('') : g);
        const [mom, dad] = [o.veiled.choices![0], o.veiled.choices![1]];
        const said = o.veiled.tell!(p, 0, s);
        [[mom, a1], [dad, a2]].forEach(([card, ans]) => {
          if (typeof card !== 'object' || typeof ans !== 'string') return;
          const who = card.label.replace('Kiểu gene ', '');
          for (const name of [who, who[0].toUpperCase() + who.slice(1)]) expect(said).not.toContain(`${name} ${show(ans)} cho`);
        });
      }
    });
  it('đề cho kiểu gene thì thẻ đặt đúng như đề', () => {
    expect(open('Cho phép lai Aa x Aa. Xác định kiểu gene, kiểu hình đời con.').fig.pick).toEqual({p1: 'Aa', p2: 'Aa'});
    expect(open('Cơ thể AB/ab tự thụ phấn, f = 20%. Xác định kiểu gene và tỉ lệ đời con.').fig.p1).toBe('AB/ab');
    expect(open('Cho cây dị hợp hai cặp gene AaBb tự thụ phấn. Xác định kiểu gene đời con.').fig.pick).toEqual({p1: 'AaBb', p2: 'AaBb'});
  });
});

describe('sửa sau lần kiểm: hai gene trên X, đời con khác bố mẹ, số không phải ampe', () => {
  const one = 'Ở ruồi giấm, hai cặp gene quy định màu mắt và dạng cánh cùng nằm trên X. Cho ruồi cái F1 dị hợp hai cặp gene lai với ruồi đực mắt trắng cánh ngắn. Trong số ruồi đực ở đời con có 45% mắt đỏ cánh dài, 45% mắt trắng cánh ngắn, 5% mắt đỏ cánh ngắn, 5% mắt trắng cánh dài. Tìm f.';
  const two = 'O ruoi giam hai gene cung nam tren NST X, cho ruoi cai di hop lai voi ruoi duc, doi con co 40% duc mat do canh dai, 40% duc mat trang canh ngan, 10% duc mat do canh ngan, 10% duc mat trang canh dai trong so ruoi duc. Tinh tan so hoan vi gene.';
  it.each([[one, 'ab/Y'], [two, 'AB/Y']])('%s', (say, dad) => {
    const {id, fig, veiled} = open(say);
    expect([id, fig.onX, fig.p1, fig.p2, fig.num.f]).toEqual(['DRAWN_LINKAGE', true, 'AB/ab', dad, 30]);
    expect(words(veiled)).toContain('mắt đỏ, cánh dài');
  });
  it('hai gene trên X mà không đọc nổi thì không dựng một gene', () => {
    const m = problemModel('Ở gà, hai cặp tính trạng do hai gene cùng nằm trên NST X quy định. Cho lai hai cơ thể rồi xét đời con. Tính tỉ lệ kiểu gene.');
    expect(['DRAWN_CROSS', 'DRAWN_LINKAGE']).not.toContain(m?.bp.templateId);
  });
  it('đời con có tính trạng khác cả bố lẫn mẹ: bố mẹ trội, dị hợp', () => {
    for (const say of ['Cây hạt vàng lai cây hạt vàng, đời con có cả hạt xanh. Tìm kiểu gene của P.', 'Cho cây hạt vàng lai với cây hạt vàng, đời con có cả hạt xanh. Tìm kiểu gene của P.'])
      expect(open(say).fig).toMatchObject({pick: {p1: 'AA', p2: 'AA'}, traits: [{d: 'vàng', r: 'xanh'}]});
    expect(open('Cho cây hạt vàng lai với cây hạt vàng, đời con có cả hạt xanh. Tính tỉ lệ kiểu hình đời con.').fig.pick).toEqual({p1: 'Aa', p2: 'Aa'});
  });
  it('"370 A-B-D-" là số con, không phải 370 ampe', () => {
    const m = problemModel('Lai phân tích cây dị hợp ba cặp gene thu được 370 A-B-D-, 380 aabbdd, 98 A-bbdd, 102 aaB-D-, 21 A-B-dd, 19 aabbD-, 6 A-bbD-, 4 aaB-dd. Lập bản đồ.')!;
    expect(m.bp.meta!.told).toContain('370');
    expect(m.bp.meta!.told).not.toMatch(/\d A\b/);
  });
  it('nhiễm sắc thể ba gene: C trên hình và trên thanh cùng một kiểu che', () => {
    const c = words(open(HAND).veiled).match(/C = [^ |]+/g)!;
    expect(new Set(c).size).toBe(1);
  });
});

describe('Morgan và tên cặp gene trong lời kể', () => {
  const P = 'Lai ruồi thân xám cánh dài với ruồi thân đen cánh cụt được F1 toàn thân xám cánh dài. ';
  it('thân và cánh ruồi giấm liên kết: đực F1 không hoán vị; cái F1 không cho f thì f bị che', () => {
    const male = open(`${P}Lai phân tích ruồi đực F1. Tính tỉ lệ đời con.`);
    expect([male.id, male.fig.p1, male.fig.p2, male.fig.never]).toEqual(['DRAWN_LINKAGE', 'ab/ab', 'AB/ab', 'p2']);
    const female = open(`${P}Lai phân tích ruồi cái F1. Tính tỉ lệ đời con.`);
    expect([female.id, female.fig.p1, female.fig.num.f, female.fig.never]).toEqual(['DRAWN_LINKAGE', 'AB/ab', 30, 'p2']);
    expect(words(female.veiled)).not.toMatch(/\d%/);
    expect(female.told).toContain('đặt thử');
    expect(open(`${P}Cho F1 giao phối với nhau. Xác định tỉ lệ kiểu hình F2.`).id).toBe('DRAWN_LINKAGE');
  });
  it('đậu Hà Lan vàng trơn, xanh nhăn vẫn phân li độc lập', () => {
    expect(open('Lai đậu hạt vàng trơn với đậu hạt xanh nhăn được F1 toàn hạt vàng trơn. Lai phân tích cây F1. Tính tỉ lệ đời con.').id).toBe('DRAWN_CROSS');
  });
  it('khoảng cách đọc lại theo cặp gene', () => {
    const told = problemModel('Ba gene cùng nằm trên một nhiễm sắc thể, khoảng cách A-B là 10 cM, B-D là 20 cM. Tính tỉ lệ giao tử.')!.bp.meta!.told;
    expect(told).toContain('A-B = 10 cM');
    expect(told).toContain('B-D = 20 cM');
  });
});
