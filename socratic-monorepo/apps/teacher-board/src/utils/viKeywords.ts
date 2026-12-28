// apps/teacher-board/src/utils/viKeywords.ts
/**
 * Nhận ra TÊN mô phỏng viết bằng chữ tiếng Việt, kể cả khi đọc sai dấu hoặc sai vài ký tự
 * (kết quả của bộ nhận dạng cục bộ hay của Vision đều có thể lệch: "khí khổng" → "khikhcng", "con lắc kép" → "con lốc kép").
 * Trả về câu chuẩn để bộ định tuyến hiện có mở đúng mô phỏng.
 */

import {ORGAN_WORDS} from './presets/organAtlas';

interface Alias {
  /** câu chuẩn mà `matchInstantStemBlueprint` nhận được */
  canon: string;
  keys: string[];
}

/** bỏ dấu, đ → d, chỉ giữ chữ và số */
export function normalizeVi(s: string): string {
  return (s || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase()
    .replace(/\\[a-z]+/g, '') // lệnh LaTeX như \text, \cot
    .replace(/[^a-z0-9]/g, '');
}

/** gộp các ký tự hay bị nhận nhầm với nhau khi viết tay */
const fold = (s: string) => s.replace(/[1ijt]/g, 'l').replace(/[0cqa]/g, 'o');

const ALIASES: Alias[] = [
  // Toán
  {canon: 'y = x^2 ; y = 2x + 3', keys: ['dothihamso', 'dothinhieuham', 'vedothi']},
  {canon: 'y = 2sin(3x)', keys: ['hamluonggiac', 'daodongdieuhoa', 'songdieuhoa']},
  {canon: 'nguyên hàm của x^3', keys: ['nguyenham', 'tichphan']},
  {canon: 'hình chóp S.ABCD', keys: ['hinhchop', 'hinhlapphuong', 'khoidadien', 'hinhhopchunhat', 'langtru']},
  {canon: 'x^2 + y^2 + z^2 = 9', keys: ['oxyz', 'matcau', 'khonggianoxyz']},
  {canon: 'y = sqrt(x); a = 0; b = 4 tròn xoay', keys: ['tronxoay', 'thetichkhoitronxoay', 'riemann']},
  {canon: 'đường Euler tam giác', keys: ['duongeuler', 'hinhhocdong', 'tamduongtron']},
  {canon: 'x + y <= 6; x >= 0; y >= 0; max 3x+2y', keys: ['quyhoachtuyentinh', 'miennghiem', 'toiuuhoa']},
  {canon: 'x_{n+1} = 3.9 x_n (1 - x_n)', keys: ['mangnhen', 'daytruyhoi', 'honloan']},
  {canon: 'Min=1, Q1=5, Q2=8, Q3=12, Max=20', keys: ['bieudohop', 'tuphanvi', 'boxplot']},
  {canon: "x | -∞ -1 1 +∞\ny' | + 0 - 0 +\ny | -∞ ↗ 3 ↘ -1 ↗ +∞", keys: ['bangbienthien']},
  // Vật lí
  {canon: 'ném xiên v0 = 22 m/s', keys: ['nemxien', 'chuyendongnem', 'nemngang']},
  {canon: 'con lắc đơn', keys: ['conlacdon', 'chukyconlac', 'daodongconlac']},
  {canon: 'mặt phẳng nghiêng có ma sát', keys: ['matphangnghieng', 'masattruot', 'lucmasat', 'vattruot']},
  {canon: 'giao thoa sóng hai nguồn', keys: ['giaothoasong', 'songnuoc', 'giaothoa', 'hainguon', 'songco']},
  {canon: 'mạch RLC cộng hưởng', keys: ['machrlc', 'dienxoaychieu', 'conghuong', 'giandofresnel']},
  {canon: 'chu trình Carnot', keys: ['chutrinhcarnot', 'chutrinhnhiet', 'khilytuong', 'dongconhiet', 'dothipv']},
  {canon: 'chu trình Otto', keys: ['chutrinhotto', 'dongcootto']},
  {canon: 'con lắc kép', keys: ['conlackep', 'honloanconlac', 'conlacdoi', 'conlacphuctap']},
  {canon: 'lực Coriolis', keys: ['luccoriolis', 'coriolis', 'hequychieuquay']},
  {canon: 'nhiễu xạ 5 khe', keys: ['nhieuxa', 'cachtu', 'fraunhofer', 'nhieuxanhieukhe']},
  // Hóa học
  {canon: 'Fe + O2 -> Fe2O3', keys: ['canbangphuongtrinh', 'oxihoakhu', 'phanungoxihoakhu']},
  {canon: 'chuẩn độ HCl bằng NaOH', keys: ['chuando', 'chuandoaxitbazo', 'chuandoacidbase', 'duongcongph']},
  {canon: 'NH3', keys: ['hinhhocphantu', 'vsepr', 'hinhdangphantu', 'amoniac', 'phantuamoniac', 'ammonia', 'phantuammonia']},
  {canon: 'H2O', keys: ['phantunuoc', 'hinhdangphantunuoc']},
  {canon: 'CH4', keys: ['metan', 'phantumetan', 'methane', 'phantumethane']},
  {canon: 'CO2', keys: ['cacbondioxit', 'khicacbonic', 'carbondioxide', 'khicarbondioxide', 'phantuco2']},
  {canon: 'O3', keys: ['phantuozon']},
  {canon: '2NO2 ⇌ N2O4', keys: ['lechatelier', 'chuyendichcanbang', 'canbanghoahoc', 'phanungthuannghich', 'canbangthuannghich', 'nguyenlichuyendichcanbang']},
  {canon: 'Pin Daniell', keys: ['pindaniell', 'pindienhoa', 'pingalvani', 'phuongtrinhnernst', 'nernst']},
  {canon: 'SN2', keys: ['sn2', 'nghichdaowalden', 'phanungthenucleophin']},
  {canon: 'CFT d6', keys: ['truongtinhthe', 'tachmucorbital', 'phucchat', 'phucbatdien', 'tachmucnangluong', 'orbitald']},
  {canon: 'FCC', keys: ['mangtinhthe', 'omang', 'tinhthelapphuong', 'cautructinhthe', 'tinhthekimloai', 'lapphuongtamdien', 'lapphuongtamkhoi', 'tinhthebcc']},
  {canon: 'cyclohexane ghế', keys: ['cyclohexane', 'caudang', 'dongphancaudang']},
  {canon: 'thấu kính', keys: ['thaukinh', 'thaukinhhoitu', 'thaukinhphanki', 'tieucuthaukinh', 'quanghinhhoc', 'anhthatanhao']},
  {canon: 'Mg + HCl', keys: ['tocdophanung', 'botkhiphanung', 'phanungtaokhi', 'kimloaitacdungaxit', 'kimloaitacdungacid', 'nhietdovatocdophanung']},
  // Sinh học
  {canon: 'quang hợp', keys: ['quanghop', 'quangphan']},
  {canon: 'nhịp tim', keys: ['nhiptim', 'chukytim', 'dientamdo', 'nhipdaptimmach', 'tamthattamnhi']},
  {canon: 'ADN', keys: ['adn', 'nhandoiadn', 'helicase', 'caucadn', 'cautrucadn', 'cautrucphantuadn', 'phantuadn', 'taibanadn', 'tuynhandoi']},
  {canon: 'P: AaBb × AaBb', keys: ['philaimenden', 'bangpunnett', 'punnett', 'phepmenden', 'laihaicaptinhtrang', 'laimotcaptinhtrang', 'quyluatmenden', 'sodolai', 'laiphantichkieugen', 'laiphantichdemoi', 'hoanvigen', 'laitinhtrang']},
  {canon: '0,04AA + 0,32Aa + 0,64aa = 1', keys: ['hardyweinberg', 'canbangditruyen', 'quantheditruyen', 'cautrucditruyen', 'tansoalen', 'tansokieugen']},
  {canon: 'khí khổng', keys: ['khikhong', 'thoathoinuoc', 'tebaohatdau', 'dongmokhikhong', 'tebaobaove']},
  {canon: 'thẩm thấu', keys: ['thamthau', 'comnguyensinh', 'apsuatthamthau']},
  {canon: 'Operon Lac', keys: ['operonlac', 'operon', 'dieuhoagen', 'dieuhoabieuhiengen', 'ecoli', 'lactose', 'dieuhoaoperon', 'gen lacz'.replace(' ', '')]},
  {canon: 'chuỗi truyền electron ATP synthase', keys: ['hohaptebao', 'chuoitruyenelectron', 'chuoichuyenelectron', 'timthe', 'atpsynthase', 'chutrinhkrebs', 'krebs', 'tonghopatp', 'photphohoaoxihoa']},
  {canon: 'Lotka-Volterra', keys: ['lotkavolterra', 'conmoithusan', 'quanthehailoai', 'dongthaiquanthe', 'thovasoi', 'conmoivatannthit'.replace('nn','n'), 'vatanthit', 'sinhtruongquanthe', 'matphangpha']},
  {canon: 'GPCR apoptosis', keys: ['truyentintebao', 'gpcr', 'apoptosis', 'chettebao', 'chettheochuongtrinh', 'thuthe', 'camp', 'conduongcamp', 'caspase', 'tinhieutebao']},
];

// bảng khóa đã chuẩn hóa
const TABLE = ALIASES.flatMap((a) => a.keys.map((k) => ({canon: a.canon, key: normalizeVi(k), foldKey: fold(normalizeVi(k))}))).filter((k) => k.key.length >= 3);

/** khoảng sửa nhỏ nhất của `key` với MỌI đoạn con của `text` (so khớp gần đúng đoạn con); chuẩn hóa theo độ dài khóa */
function approxContains(text: string, key: string, whole = false): number {
  const n = text.length;
  const m = key.length;
  if (m === 0) return 1;
  // hàng 0 = 0: đoạn con có thể bắt đầu ở bất kỳ đâu; `whole`: so cả câu
  let prev = Array.from({length: n + 1}, (_, j) => (whole ? j : 0));
  for (let i = 1; i <= m; i++) {
    const cur = new Array(n + 1);
    cur[0] = i;
    for (let j = 1; j <= n; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (key[i - 1] === text[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return (whole ? prev[n] : Math.min(...prev)) / m;
}

/** khóa trùng khít phải bắt đầu và kết thúc đúng ranh giới từ ("nho mang" không chứa "ô mạng") */
function wholeWords(text: string, key: string): boolean {
  const words = text.replace(/\\[a-z]+/gi, ' ').split(/[^\p{L}\p{M}\p{N}]+|(?<=[\p{L}\p{M}])(?=\p{N})|(?<=\p{N})(?=\p{L})/u).map(normalizeVi);
  const edges = new Set([0]);
  let n = '';
  for (const w of words) edges.add((n += w).length);
  for (let i = n.indexOf(key); i >= 0; i = n.indexOf(key, i + 1)) if (edges.has(i) && edges.has(i + key.length)) return true;
  return false;
}

/** Chữ có giống một câu văn (không phải công thức)? Dùng để không đưa chữ tiếng Việt vào ô công thức như thể là công thức. */
export function looksLikeWords(s: string): boolean {
  const plain = (s || '').replace(/\\[a-zA-Z]+/g, ' ').replace(/[{}^_\\]/g, '');
  const letters = (plain.match(/[A-Za-zÀ-ỹ]/g) || []).length;
  const len = plain.replace(/\s+/g, '').length;
  if (len < 5 || letters < 5) return false;
  const run = /[A-Za-zÀ-ỹ?]{5,}/.test(plain.replace(/\s+/g, ''));
  const mathy = /[=<>]|\\frac|\\sqrt|sqrt\(|\bsin\b|\bcos\b|\btan\b(?=\s*(?:[\d(^²α-ω\\{]|[a-z]\b))|\blog\b|\blim\b/.test(plain);
  return run && !mathy && letters / len >= 0.6;
}

export interface ViMatch {
  canon: string;
  key: string;
  /** 0 = trùng khớp hoàn toàn, càng lớn càng lệch */
  distance: number;
}

/**
 * Tìm tên mô phỏng gần nhất trong chữ. Chấp nhận lệch tới ~1/4 độ dài khóa (khóa ngắn thì phải khớp hầu như chính xác),
 * và phải hơn rõ rệt tên mô phỏng khác để tránh mở nhầm.
 */
export function matchViName(text: string): ViMatch | null {
  const n = normalizeVi(text);
  if (n.length < 4) return null;
  const nf = fold(n);
  // chữ có dấu hoặc viết rời từng tiếng (gõ, nói, AI đọc) gần như không sai chính tả: lệch rất ít, và đoán thì cả câu phải là tên đó
  const clean = /[À-ỹđ]|\S\s+\S/i.test(text) && !/\?|\p{L}\d|\d\p{L}/u.test(text);
  const scored = TABLE.map((t) => {
    const lim = t.key.length <= 5 || (clean && t.key.length <= 8) ? 0 : clean ? 0.15 : t.key.length <= 8 ? 0.2 : 0.3;
    const exact = wholeWords(text, t.key);
    const d1 = exact ? 0 : approxContains(n, t.key, clean) || 1; // trùng mà cắt ngang tiếng thì không tính
    const d2 = t.key.length >= 9 ? approxContains(nf, t.foldKey, clean) + 0.04 : 9; // gộp ký tự hay nhầm chỉ dùng cho khóa dài (khóa ngắn dễ khớp nhầm)
    const d = Math.min(d1, d2);
    return {t, d, lim};
    // khớp gần đúng phải phủ phần lớn câu (câu ngắn gọi tên mô hình), không phải một đoạn con của câu dài
  }).filter((x) => x.d <= x.lim + 1e-9 && (x.d === 0 || x.t.key.length >= 0.7 * n.length));
  if (!scored.length) return null;
  // khóa dài hơn (cụ thể hơn) thắng khi độ lệch tương đương: "con lac kep" thắng "con lac"
  scored.sort((a, b) => a.d - b.d || b.t.key.length - a.t.key.length);
  const best = scored[0];
  // chữ nhắc đúng tên một cơ quan (hệ thần kinh, dạ dày…) thì không "sửa gần đúng" thành tên mô phỏng khác ("hethankinh" ≈ "thaukinh")
  if (best.d > 0 && ORGAN_WORDS.some((w) => n.includes(w))) return null;
  const rival = scored.find((x) => x.t.canon !== best.t.canon);
  // đoán gần đúng thì phải hơn hẳn tên đứng nhì, kể cả tên nhì ngắn hơn
  if (rival && rival.d - best.d < 0.05 && (best.d > 0 || rival.t.key.length >= best.t.key.length)) return null;
  return {canon: best.t.canon, key: best.t.key, distance: best.d};
}
