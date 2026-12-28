import {describe, expect, it} from 'vitest';
import {freshAt, freshFigure, geoNames} from '../utils/voice/geoNames';
import type {GeoScene} from '../utils/geometryProblem';
import {PRESETS} from '../utils/presets';
import * as FIX from './problems.fixture';
import {REAL} from './problemsReal.fixture';
import {HEARD_GOOGLE} from './heardGoogle.fixture';

describe('geoNames', () => {
  const cases: [string, string, string[]?][] = [
    ['M là trung điểm a phẩy b phẩy', "M là trung điểm A'B'"],
    ['thêm điểm m là trung điểm ab', 'thêm điểm M là trung điểm AB'],
    ['thêm điểm m là chung điểm của a b', 'thêm điểm M là trung điểm của AB'],
    ['hình chóp s abcd', 'hình chóp S.ABCD'],
    ['hình chóp S ABCD', 'hình chóp S.ABCD'],
    ['hình chóp SABCD', 'hình chóp S.ABCD'],
    ['hình chóp s chấm abcd', 'hình chóp S.ABCD'],
    ['hình chóp s.abcd', 'hình chóp S.ABCD'],
    ['hình tróp s a b c', 'hình chóp S.ABC'],
    ['lập phương ABCD A phẩy B phẩy C phẩy D phẩy', "lập phương ABCD.A'B'C'D'"],
    ["lăng trụ a b c a' b' c'", "lăng trụ ABC.A'B'C'"],
    ['nối m với n', 'nối M với N'],
    ['nối em với en', 'nối M với N'],
    ['nối em với en nờ', 'nối M với N'],
    ['tam giác a bê xê', 'tam giác ABC'],
    ['gọi m n lần lượt là trung điểm ab cd', 'gọi M N lần lượt là trung điểm AB CD'],
    ['vẽ tiết diện mnp', 'vẽ thiết diện MNP'],
    ['vẽ thiết diệm (mnp)', 'vẽ thiết diện (MNP)'],
    ['vẽ mặt phẳng (MNP)', 'vẽ mặt phẳng (MNP)'],
    ['đáy là hình vuông cạnh a', 'đáy là hình vuông cạnh a'],
    ['cạnh A', 'cạnh a'],
    ['SA bằng a căn 2', 'SA bằng a căn 2'],
    ['cạnh a b bằng 3', 'cạnh AB bằng 3'],
    ['thêm điểm m là trung điểm ab thêm điểm n là trung điểm sc nối m với n', 'thêm điểm M là trung điểm AB thêm điểm N là trung điểm SC nối M với N'],
    ['qua m song song với đáy', 'qua M song song với đáy'],
    ['ta có ba cạnh và đỉnh mà ta cho', 'ta có ba cạnh và đỉnh mà ta cho'],
    ['dây dẫn có tiết diện 2 mm vuông', 'dây dẫn có tiết diện 2 mm vuông'],
    ['lấy g bằng 10 sợi dây dài 1,2 m dao động', 'lấy g bằng 10 sợi dây dài 1,2 m dao động'],
    ['bỏ m đi', 'bỏ M đi', ['M']],
    ['so với bờ và em hãy xem', 'so với bờ và em hãy xem'],
    ['cho hình lập phương xoay sang trái', 'cho hình lập phương xoay sang trái'],
    ...'xoay quay sang cao to ra len nghieng keo cho vao theo qua trong tren hai ba khai trien phong thu nho di gap do lui'
      .split(' ')
      .flatMap((w): [string, string][] => ['hình lập phương', 'điểm', 'cạnh', 'đoạn', 'tam giác'].map((p) => [`${p} ${w} thêm`, `${p} ${w} thêm`])),
    ['thêm m là trung điểm của a b nối m n', 'thêm M là trung điểm của AB nối MN', ['A', 'B', 'C']],
    ['xóa m', 'xóa M', ['M']],
    ['ẩn điểm h', 'ẩn điểm H', ['H']],
    ['nâng s lên', 'nâng S lên', ['S', 'A']],
    ['kéo m về phía b', 'kéo M về phía B', ['M', 'B']],
    ['cạnh a à vâng ạ', 'cạnh a à vâng ạ', ['A']],
    ['mặt phẳng sac', 'mặt phẳng SAC', ['S', 'A', 'C']],
    ['cho em xoay hình', 'cho em xoay hình', ['C', 'H', 'O']],
  ];
  it.each(cases)('%s', (said, want, known) => {
    expect(geoNames(said, known)).toBe(want);
    expect(geoNames(geoNames(said, known), known)).toBe(want);
  });
});

describe('geoNames: số đọc thành chữ và âm đọc tên điểm', () => {
  const cases: [string, string, string[]?][] = [
    ['SK bằng một phần ba SC', 'SK bằng 1/3 SC'],
    ['lấy k trên sc sao cho sk bằng một phần ba sc', 'lấy K trên SC sao cho SK bằng 1/3 SC', ['S', 'A', 'B', 'C']],
    ['SK bằng một phần ba SC', 'SK bằng 1/3 SC', ['A', 'B', 'C', 'S']],
    ['SK bằng nửa SC', 'SK bằng 1/2 SC'],
    ['SK bằng một nửa sc', 'SK bằng 1/2 SC'],
    ['SK bằng hai phần ba SC', 'SK bằng 2/3 SC'],
    ['SK bằng hai lần KC', 'SK bằng 2 lần KC', ['A', 'B']],
    ['SK bằng bốn lần kc', 'SK bằng 4 lần KC'],
    ['góc A bằng sáu mươi độ', 'góc A bằng 60 độ'],
    ['AB bằng năm', 'AB bằng 5'],
    ['AB bằng sáu', 'AB bằng 6'],
    ['nửa đường tròn đường kính AB', 'nửa đường tròn đường kính AB'],
    ['làm lại một lần nữa', 'làm lại một lần nữa'],
    ['hai điểm m n', 'hai điểm MN'],
    ['hạ độ cao', 'hạ độ cao'],
    ['nối em en', 'nối MN'],
    ['thêm điểm ép', 'thêm điểm F'],
    ['thêm điểm ích', 'thêm điểm X'],
    ['thêm điểm ca', 'thêm điểm K'],
    ['trung điểm ca', 'trung điểm CA'],
    ['thêm điểm pê', 'thêm điểm P'],
    ['thêm điểm cu', 'thêm điểm Q'],
    ['thêm điểm quy', 'thêm điểm Q'],
    ['theo quy tắc', 'theo quy tắc'],
    ['thêm điểm hát', 'thêm điểm H'],
    ['thêm điểm gờ', 'thêm điểm G'],
    ['thêm điểm giê', 'thêm điểm G'],
    ['tâm ô', 'tâm O'],
    ['thêm điểm i', 'thêm điểm I'],
    ['thêm điểm e lờ', 'thêm điểm L'],
    ['thêm điểm tê', 'thêm điểm T'],
    ['xóa ép', 'xóa F', ['F']],
    ['nâng ét lên', 'nâng S lên', ['S']],
    ['A phết', "A'"],
    ['điểm a phẩy phẩy', "điểm A'"],
    ['điểm a phẩy phẩy', "điểm A''", ["A''"]],
  ];
  it.each(cases)('%s → %s', (said, want, known) => {
    expect(geoNames(said, known)).toBe(want);
    expect(geoNames(want, known)).toBe(want);
  });
});

describe('freshAt khi đã có hình', () => {
  const known = ['S', 'A', 'B', 'C', 'D'];
  it.each([
    'vẽ đường tròn đường kính BC',
    'vẽ đường tròn tâm A bán kính AB',
    'vẽ đường tròn tâm A đi qua B',
    'dựng hình vuông trên cạnh AB',
    'dựng tam giác đều ở phía ngoài cạnh BC',
    'vẽ tam giác SAC',
    'hình vuông ABMN',
    'vẽ tam giác ABC',
  ])('vẽ thêm: %s', (s) => expect(freshAt(geoNames(s, known), known)).toBeNull());
  it.each(['cho tam giác ABC vuông tại A', 'cho tam giác ABC', 'vẽ hình thang ABCD', 'vẽ hình mới tam giác SAC', 'vẽ hình chóp S.ABCD', 'cho hình vuông ABCD', 'vẽ tam giác MNP', 'cho đường tròn đường kính BC'])('hình mới: %s', (s) =>
    expect(freshAt(geoNames(s, known), known)).toBe(0),
  );
});

describe('freshAt', () => {
  const at = (s: string) => {
    const i = freshAt(geoNames(s));
    return i === null ? null : geoNames(s).slice(i);
  };
  it('lời mở đầu thuộc phần hình mới', () => {
    expect(at('cho hình chóp s abcd')).toBe('cho hình chóp S.ABCD');
    expect(at('tam giác abc')).toBe('tam giác ABC');
    expect(at('xóa đi rồi vẽ hình lập phương')).toBe('vẽ hình lập phương');
    expect(at('bây giờ cho tam giác đều abc')).toBe('bây giờ cho tam giác đều ABC');
  });
  it.each([
    'thêm điểm M là trọng tâm tam giác SAB',
    'nối M với C rồi vẽ tam giác AMN',
    'tính thể tích khối chóp S.ABCD',
    'vẽ thiết diện của hình chóp cắt bởi mặt phẳng MNP',
    'vẽ đường tròn ngoại tiếp tam giác ABC',
    'vẽ mặt cầu ngoại tiếp hình chóp',
    'vẽ mặt phẳng qua M song song với đáy',
    'dựng đường cao của tam giác ABC',
  ])('lệnh trên hình đang có: %s', (s) => expect(at(s)).toBeNull());
});

// ------------------------------------------------------------------ dựng hình, kiểm bằng tọa độ
type V = number[];
const sub = (a: V, b: V) => a.map((x, i) => x - b[i]);
const dot = (a: V, b: V) => a.reduce((s, x, i) => s + x * b[i], 0);
const len = (a: V) => Math.hypot(...a);
function check(sc: GeoScene, names: string, rule: string) {
  const P = (n: string) => sc.pts[n];
  const seg = (s: string) => {
    const [a, b] = s.match(/[A-Z]'?/g)!;
    return sub(P(b), P(a));
  };
  for (const n of names.match(/[A-Z]'?/g)!) expect(P(n), `thiếu đỉnh ${n}`).toBeDefined();
  for (const r of rule.split(' ').filter(Boolean)) {
    let m: RegExpExecArray | null;
    if ((m = /^(.+)⊥(.+)$/.exec(r))) expect(dot(seg(m[1]), seg(m[2])) / (len(seg(m[1])) * len(seg(m[2]))), r).toBeCloseTo(0, 5);
    else if ((m = /^(.+)∥(.+)$/.exec(r))) expect(Math.abs(dot(seg(m[1]), seg(m[2]))) / (len(seg(m[1])) * len(seg(m[2]))), r).toBeCloseTo(1, 5);
    else if ((m = /^∠([A-Z])([A-Z])([A-Z])=(\d+)$/.exec(r))) {
      const [u, v] = [sub(P(m[1]), P(m[2])), sub(P(m[3]), P(m[2]))];
      expect((Math.acos(dot(u, v) / (len(u) * len(v))) * 180) / Math.PI, r).toBeCloseTo(+m[4], 3);
    } else if ((m = /^r=([\d.]+)$/.exec(r))) expect(sc.circles![0].r, r).toBeCloseTo(+m[1], 5);
    else if ((m = /^mid:([A-Z])([A-Z])([A-Z])$/.exec(r))) P(m[1]).forEach((x, i) => expect(x, r).toBeCloseTo((P(m![2])[i] + P(m![3])[i]) / 2, 5));
    else {
      // "AB=BC", "SA=1.414AB", "AB=3"
      const [l, rr] = r.split('=');
      const k = /^([\d.]*)([A-Z].*)?$/.exec(rr)!;
      expect(len(seg(l)), r).toBeCloseTo((k[1] ? +k[1] : 1) * (k[2] ? len(seg(k[2])) : 1), 3);
    }
  }
}

const SQUARE = 'AB=BC BC=CD AB⊥BC AB∥CD';
const PYR = 'Hình chóp S.ABCD';
const CUBE = "AB=BC AB=AA' AB⊥BC AA'⊥AB AA'⊥AD AA'∥CC'";
/** [lời nói, tên hình, đỉnh, tính chất] */
const FIGS: [string, string, string, string][] = [
  ['hình lập phương', "Hình lập phương ABCD.A'B'C'D'", "ABCDA'B'C'D'", CUBE],
  ['vẽ cho thầy một hình lập phương', "Hình lập phương ABCD.A'B'C'D'", "ABCDA'B'C'D'", CUBE],
  ['cho hình lập phương cạnh a', "Hình lập phương ABCD.A'B'C'D'", "ABCDA'B'C'D'", `AB=1 ${CUBE}`],
  ['hình lập phương cạnh bằng ba', "Hình lập phương ABCD.A'B'C'D'", "ABCDA'B'C'D'", `AB=3 ${CUBE}`],
  ['lập phương ABCD A phẩy B phẩy C phẩy D phẩy cho hình lập phương', "Hình lập phương ABCD.A'B'C'D'", "ABCDA'B'C'D'", CUBE],
  ['hình hộp chữ nhật', "Hình hộp chữ nhật ABCD.A'B'C'D'", "ABCDA'B'C'D'", "AB⊥AD AA'⊥AB AA'⊥AD AB∥C'D'"],
  ['hình hộp chữ nhật có AB bằng 3 AD bằng 4 AA phẩy bằng 5', "Hình hộp chữ nhật ABCD.A'B'C'D'", "ABCDA'B'C'D'", "AB=3 AD=4 AA'=5 AB⊥AD"],
  ['hình hộp', "Hình hộp ABCD.A'B'C'D'", "ABCDA'B'C'D'", "AB∥CD AD∥BC AA'∥CC'"],
  ['hình chóp tứ giác đều', PYR, 'SABCD', `${SQUARE} SA=SB SB=SC SC=SD`],
  ['hình chóp tứ giác đều SABCD', PYR, 'SABCD', `${SQUARE} SA=SC SB=SD SA=SB`],
  ['cho hình chóp đều s a b c d', PYR, 'SABCD', `${SQUARE} SA=SB`],
  ['hình chóp đều s abcd cạnh đáy bằng a cạnh bên bằng hai a', PYR, 'SABCD', `${SQUARE} AB=1 SA=2 SB=2`],
  ['hình chóp tam giác đều', 'Hình chóp S.ABC', 'SABC', 'AB=BC BC=CA SA=SB SB=SC'],
  ['vẽ hình chóp tam giác đều s abc cạnh đáy bằng 3', 'Hình chóp S.ABC', 'SABC', 'AB=3 BC=3 CA=3 SA=SB'],
  ['hình chóp', PYR, 'SABCD', 'AB∥CD AD∥BC'],
  ['hình chóp S.ABCD', PYR, 'SABCD', 'AB∥CD AD∥BC'],
  ['cho hình chóp s abcd đáy là hình vuông', PYR, 'SABCD', SQUARE],
  ['cho hình chóp đáy là hình vuông cạnh a SA vuông góc với đáy', PYR, 'SABCD', `${SQUARE} AB=1 SA⊥AB SA⊥AD`],
  ['cho hình chóp s abcd đáy là hình vuông cạnh a SA vuông góc với đáy SA bằng a căn 2', PYR, 'SABCD', `${SQUARE} AB=1 SA⊥AB SA⊥AD SA=1.41421AB`],
  ['hình chóp S.ABCD đáy là hình vuông cạnh a SA vuông góc với mặt đáy SA bằng a căn hai', PYR, 'SABCD', 'SA⊥AB SA⊥AD SA=1.41421'],
  ['hình chóp s abcd đáy là hình vuông cạnh a sa vuông góc với mặt phẳng abcd sa bằng hai a', PYR, 'SABCD', 'SA⊥AB SA⊥AD SA=2AB'],
  ['hình chóp S.ABCD đáy là hình chữ nhật AB bằng 3 AD bằng 4 SA vuông góc với đáy SA bằng 5', PYR, 'SABCD', 'AB=3 AD=4 SA=5 AB⊥AD SA⊥AB SA⊥AD'],
  ['hình chóp S.ABCD đáy là hình chữ nhật AB bằng a AD bằng a căn 3', PYR, 'SABCD', 'AB=1 AD=1.73205 AB⊥AD'],
  ['hình chóp S.ABCD đáy là hình thoi', PYR, 'SABCD', 'AB=BC BC=CD AB∥CD'],
  ['hình chóp S.ABCD đáy là hình bình hành', PYR, 'SABCD', 'AB∥CD AD∥BC'],
  ['hình chóp S.ABCD đáy là hình thang', PYR, 'SABCD', 'AB∥CD'],
  ['hình chóp S.ABC có SA vuông góc với đáy', 'Hình chóp S.ABC', 'SABC', 'SA⊥AB SA⊥AC'],
  ['hình chóp S.ABC đáy ABC là tam giác vuông tại B SA vuông góc với đáy AB bằng 3 BC bằng 4', 'Hình chóp S.ABC', 'SABC', 'AB=3 BC=4 AB⊥BC SA⊥AB SA⊥AC'],
  ['hình chóp s abc đáy là tam giác đều cạnh a sa vuông góc với đáy sa bằng a', 'Hình chóp S.ABC', 'SABC', 'AB=1 BC=1 CA=1 SA=1 SA⊥AB SA⊥AC'],
  ['cho hình chóp có đáy là tam giác vuông cân tại A cạnh bên SA vuông góc với đáy', 'Hình chóp S.ABC', 'SABC', 'AB⊥AC AB=AC SA⊥AB SA⊥AC'],
  ['hình chóp S.ABC có SA SB SC đôi một vuông góc', 'Hình chóp S.ABC', 'SABC', 'SA⊥SB SB⊥SC SC⊥SA'],
  ['tứ diện', 'Tứ diện ABCD', 'ABCD', ''],
  ['tứ diện đều', 'Tứ diện ABCD', 'ABCD', 'AB=AC AB=AD AB=BC AB=BD AB=CD'],
  ['cho tứ diện đều a bê xê đê cạnh a', 'Tứ diện ABCD', 'ABCD', 'AB=1 AC=1 AD=1 BC=1 BD=1 CD=1'],
  ['tứ diện OABC có OA OB OC đôi một vuông góc', 'Tứ diện OABC', 'OABC', 'OA⊥OB OB⊥OC OC⊥OA'],
  ['lăng trụ tam giác', "Lăng trụ ABC.A'B'C'", "ABCA'B'C'", "AA'∥BB' BB'∥CC' AB∥A'B'"],
  ['hình lăng trụ tam giác đều', "Lăng trụ ABC.A'B'C'", "ABCA'B'C'", "AB=BC BC=CA AA'⊥AB AA'⊥AC"],
  ['lăng trụ đứng ABC A phẩy B phẩy C phẩy đáy là tam giác vuông tại A', "Lăng trụ ABC.A'B'C'", "ABCA'B'C'", "AB⊥AC AA'⊥AB AA'⊥AC"],
  ['lăng trụ đứng tam giác ABC A phẩy B phẩy C phẩy có AB bằng 3 AC bằng 4 AA phẩy bằng 5 đáy là tam giác vuông tại A', "Lăng trụ ABC.A'B'C'", "ABCA'B'C'", "AB=3 AC=4 AA'=5 AB⊥AC"],
  ['lăng trụ tứ giác đều', "Lăng trụ ABCD.A'B'C'D'", "ABCDA'B'C'D'", `${SQUARE} AA'⊥AB AA'⊥AD`],
  ['tam giác abc', 'Tam giác ABC', 'ABC', ''],
  ['vẽ một tam giác', 'Tam giác ABC', 'ABC', ''],
  ['tam giác đều', 'Tam giác đều ABC', 'ABC', 'AB=BC BC=CA'],
  ['cho tam giác đều a bê xê cạnh bằng bốn', 'Tam giác đều ABC', 'ABC', 'AB=4 BC=4 CA=4'],
  ['tam giác vuông', 'Tam giác ABC vuông tại A', 'ABC', '∠BAC=90'],
  ['tam giác vuông tại B', 'Tam giác ABC vuông tại B', 'ABC', '∠ABC=90'],
  ['tam giác vuông tại A ABC', 'Tam giác ABC vuông tại A', 'ABC', '∠BAC=90'],
  ['tam giác ABC vuông tại B có AB bằng 3 BC bằng 4', 'Tam giác ABC vuông tại B', 'ABC', 'AB=3 BC=4 AC=5 ∠ABC=90'],
  ['tam giác vuông cân tại A', 'Tam giác ABC vuông cân tại A', 'ABC', '∠BAC=90 AB=AC'],
  ['tam giác cân', 'Tam giác ABC cân tại A', 'ABC', 'AB=AC'],
  ['tam giác cân tại C', 'Tam giác ABC cân tại C', 'ABC', 'CA=CB'],
  ['tam giác vuông tại M', 'Tam giác MNP vuông tại M', 'MNP', '∠NMP=90'],
  ['tam giác ABC có AB bằng 3 AC bằng 4 BC bằng 5', 'Tam giác ABC', 'ABC', 'AB=3 AC=4 BC=5'],
  ['tam giác abc có ab bằng ba ac bằng bốn bc bằng năm', 'Tam giác ABC', 'ABC', 'AB=3 AC=4 BC=5'],
  ['tam giác ABC có góc A bằng 60 độ', 'Tam giác ABC', 'ABC', '∠BAC=60'],
  ['tam giác ABC có góc A bằng sáu mươi độ AB bằng 3 AC bằng 4', 'Tam giác ABC', 'ABC', '∠BAC=60 AB=3 AC=4'],
  ['tam giác ABC có góc B bằng 60 độ góc C bằng 45 độ', 'Tam giác ABC', 'ABC', '∠ABC=60 ∠ACB=45'],
  ['hình vuông', 'Hình vuông ABCD', 'ABCD', SQUARE],
  ['cho hình vuông cạnh bằng 4', 'Hình vuông ABCD', 'ABCD', `AB=4 ${SQUARE}`],
  ['hình chữ nhật', 'Hình chữ nhật ABCD', 'ABCD', 'AB⊥BC AB∥CD AD∥BC'],
  ['hình chữ nhật ABCD có AB bằng 4 AD bằng 3', 'Hình chữ nhật ABCD', 'ABCD', 'AB=4 AD=3 AB⊥AD'],
  ['hình thoi', 'Hình thoi ABCD', 'ABCD', 'AB=BC BC=CD AB∥CD'],
  ['hình bình hành', 'Hình bình hành ABCD', 'ABCD', 'AB∥CD AD∥BC'],
  ['hình thang', 'Hình thang ABCD', 'ABCD', 'AB∥CD'],
  ['hình thang cân', 'Hình thang cân ABCD', 'ABCD', 'AB∥CD AD=BC'],
  ['hình thang vuông', 'Hình thang vuông ABCD', 'ABCD', 'AB∥CD AD⊥AB'],
  ['đường tròn tâm O bán kính 3', 'Đường tròn tâm O', 'O', 'r=3'],
  ['vẽ hình tròn tâm o bán kính bằng ba', 'Đường tròn tâm O', 'O', 'r=3'],
  ['cho một đường tròn bán kính 2', 'Đường tròn tâm O', 'O', 'r=2'],
  ['đường tròn tâm O đường kính AB', 'Đường tròn tâm O', 'OAB', 'mid:OAB'],
  ['tam giác đều ABC nội tiếp đường tròn tâm O', 'Tam giác đều ABC', 'ABCO', 'AB=BC BC=CA OA=OB OB=OC'],
  ['cho tam giác abc nội tiếp đường tròn tâm o', 'Tam giác ABC', 'ABCO', 'OA=OB OB=OC'],
  ['hình nón bán kính đáy bằng 3 chiều cao bằng 4', 'Hình nón', 'SOAB', 'OA=3 SO=4 SA=5 SO⊥OA'],
  ['khối nón bán kính đáy ba chiều cao bốn', 'Hình nón', 'SOAB', 'OA=3 SO=4'],
  ['hình trụ bán kính đáy bằng 2 chiều cao bằng 5', 'Hình trụ', 'OAB', "r=2 OO'=5"],
  ['mặt cầu tâm O bán kính 2', 'Hình cầu', 'O', 'r=2'],
  ['hình cầu bán kính bằng ba', 'Hình cầu', 'O', 'r=3'],
  ['cho hình chóp S.ABC có SA bằng a vuông góc với đáy', 'Hình chóp S.ABC', 'SABC', 'SA⊥AB SA⊥AC'],
  ['hình chóp S.ABC đáy là tam giác vuông', 'Hình chóp S.ABC', 'SABC', 'AB⊥AC'],
  ['hình chóp S.ABC đáy ABC là tam giác cân', 'Hình chóp S.ABC', 'SABC', 'AB=AC'],
  ['hình chóp S.ABCD đáy là hình vuông cạnh a SA vuông góc đáy góc giữa SC và đáy bằng 60 độ', PYR, 'SABCD', 'SA⊥AC SA=2.44949'],
  ['hình chóp S.ABCD đáy là hình vuông cạnh a SA vuông góc đáy góc giữa mặt phẳng SBC và đáy bằng 45 độ', PYR, 'SABCD', 'SA⊥AB SA=AB'],
  ['hình chóp S.ABCD đáy là hình chữ nhật hình chiếu của S lên đáy là trung điểm AB', PYR, 'SABCDH', 'mid:HAB SH⊥AB SH⊥AD'],
  ['hình chóp S.ABCD có đáy ABCD là hình thoi cạnh a góc BAD bằng 60 độ', PYR, 'SABCD', 'AB=1 ∠BAD=60'],
  ['hình thang vuông tại A và D', 'Hình thang vuông ABCD', 'ABCD', 'AB∥CD AD⊥AB AD⊥CD'],
  ['hình trụ có bán kính đáy R bằng 2 và chiều cao h bằng 4', 'Hình trụ', 'OAB', "r=2 OO'=4"],
  ['thầy vẽ cho các em một hình chóp tứ giác đều', PYR, 'SABCD', 'SA=SB'],
  ['cho hình chóp S.ABCD đáy là hình vuông gọi M là trung điểm SB nối M với C', PYR, 'SABCDM', `mid:MSB ${SQUARE}`],
];

describe('freshFigure', () => {
  const clean: [string, string, string][] = [
    ['hình chóp tứ giác đều cạnh đáy bằng a góc giữa mặt bên và đáy bằng 60 độ', 'SABCD', 'SA=SB AB=1 SA=1.11803'],
    ['hình chóp tam giác đều góc giữa cạnh bên và đáy bằng 60 độ cạnh đáy bằng 3', 'SABC', 'SA=SB AB=3 SA=2AB'.replace('SA=2AB', 'SA=3.4641')],
    ['cho hình chóp S.ABCD đáy là hình vuông tìm thể tích', 'SABCD', SQUARE],
    ['cho tam giác ABC đồng dạng', 'ABC', ''],
    ['cho tam giác ABC thỏa mãn AB bằng 3 AC bằng 4', 'ABC', 'AB=3 AC=4'],
    ['hình trụ đường kính đáy bằng 4 chiều cao bằng 5', 'OAB', "r=2 OO'=5"],
    ['hình nón đường kính đáy bằng sáu chiều cao bằng bốn', 'SOAB', 'OA=3 SO=4'],
    ['mặt cầu đường kính bằng 6', 'O', 'r=3'],
    ['hình chữ nhật ABCD có AB bằng 2 AD', 'ABCD', 'AB=2AD AB⊥AD'],
    ['hình chữ nhật ABCD có AB gấp đôi AD', 'ABCD', 'AB=2AD'],
    ['hình chữ nhật ABCD có AB bằng hai lần AD', 'ABCD', 'AB=2AD'],
    ['hình thang ABCD có AB song song CD', 'ABCD', 'AB∥CD'],
  ];
  it.each(clean)('%s', (said, names, rule) => {
    const sc = freshFigure(said)!;
    expect(sc, said).not.toBeNull();
    check(sc, names, rule);
    expect(sc.ignored).toEqual([]);
  });
  it.each([
    'hình vuông ABCD có AB gấp đôi AD',
    'hình chữ nhật ABCD có AB song song AD',
    'hình chóp S.ABCD đáy là hình chữ nhật góc giữa mặt bên và đáy bằng 60 độ',
  ])('dựng không đúng thì phải báo: %s', (s) => expect(freshFigure(s)!.ignored.join(' ')).toMatch(/Chưa dựng đúng/));

  it.each(FIGS)('%s', (said, title, names, rule) => {
    const sc = freshFigure(said)!;
    expect(sc, said).not.toBeNull();
    if (title) expect(sc.title).toBe(title);
    check(sc, names, rule);
  });

  it.each([
    'một vật hình hộp khối lượng 2 kg trượt trên sàn',
    'vật hình hộp chữ nhật khối lượng hai ki lô gam',
    'bình hình trụ đựng nước',
    'khung dây hình vuông cạnh 10 cm đặt trong từ trường',
    'ba lực tạo thành tam giác lực',
    'đồ thị hàm số y bằng x bình phương',
    'trong không gian Oxyz cho mặt cầu có phương trình x bình cộng y bình bằng 4',
    'tam giác là gì',
    'hình chóp có mấy mặt',
    'hệ thức lượng trong tam giác',
    'xác suất trong hình tròn',
    'đường tròn lượng giác',
    'thể tích hình cầu',
    'tam giác Pascal',
    'thêm điểm M là trung điểm AB',
    // điều kiện bộ đọc đề chưa dựng được: thà không vẽ còn hơn vẽ sai
    'hình chóp S.ABCD SB vuông góc với đáy SA vuông góc với đáy',
    'nối M với N',
  ])('không phải đề hình: %s', (s) => expect(freshFigure(s)).toBeNull());

  it('không đề nào trong bộ đề Lí, Hóa, Sinh và lời gọi mô hình thành hình mới', () => {
    const said = [...Object.values(FIX).flat(), ...Object.values(REAL).flat(), ...HEARD_GOOGLE].map((c) => c.say);
    said.push(...Object.values(PRESETS).flatMap((p) => p.examples));
    expect(said.length).toBeGreaterThan(900);
    expect(said.filter((s) => freshFigure(s))).toEqual([]);
  });
});
