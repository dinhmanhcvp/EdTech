import {ft, nf, t, V} from './dsl';
import {cArrow, cLine, cPath, cRing, cTag} from './canvasHl';
import type {CanvasMark, FCtx, Theory} from './types';

/** Công thức cho BioSystemEngine (canvas 620×340, bốn chế độ): ADN, lá, tim, di truyền quần thể. */
export const ENGINE16_THEORIES: Record<string, Theory<CanvasMark[]>> = {};
export const ENGINE16_CTX: Record<string, FCtx[]> = {};

const box = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) => cPath(g, [[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y]], 4);
const one = (f: CanvasMark): CanvasMark[] => [f];

// ============================================================ ADN
// p: unzip (%), pairs (20), gc, at (số cặp), sep (số cặp đã tách); L: cx, top, bot
ENGINE16_THEORIES.ENGINE_BIO_DNA = {
  intro: 'Hai mạch ADN bắt cặp bổ sung bằng liên kết hydrogen: A–T có 2, G–C có 3. Chạm một đại lượng để thấy phần tương ứng của chuỗi xoắn.',
  lines: [
    {title: 'Nguyên tắc bổ sung', tex: `${t('at', 'A = T\\ (2\\ \\text{liên kết H})')},\\qquad ${t('gc', 'G \\equiv C\\ (3\\ \\text{liên kết H})')}`},
    {title: 'Quy tắc Chargaff', tex: `\\dfrac{A + G}{T + C} = 1`},
    {title: 'Tổng số liên kết hydrogen', tex: `${t('H', 'H')} = 2\\,N_{AT} + 3\\,N_{GC}`},
    {title: 'Kích thước chuỗi xoắn B', tex: `\\text{0,34 nm}/\\text{cặp};\\quad ${t('pitch', '3{,}4\\ \\text{nm}/\\text{vòng}')} = 10\\ \\text{cặp}`},
    {title: 'Mức tách mạch (helicase)', tex: `${t('sep', 'số\\ cặp\\ đã\\ tách')} = \\dfrac{\\text{độ\\ tách}}{100}\\cdot N`},
  ],
  terms: {
    at: ft('Cặp A–T', 'Adenin bắt đôi với timin bằng 2 liên kết hydrogen; vì cặp này ít liên kết hơn nên đoạn giàu A–T dễ tách mạch hơn.', ['helix'], (c) => V(c.p.at, 'cặp')),
    gc: ft('Cặp G–C', 'Guanin bắt đôi với xitozin bằng 3 liên kết hydrogen, bền hơn A–T; ADN giàu G–C có nhiệt độ nóng chảy cao hơn.', ['helix'], (c) => V(c.p.gc, 'cặp')),
    H: ft('Tổng liên kết hydrogen', 'Mỗi cặp A–T góp 2, mỗi cặp G–C góp 3; tính trên các cặp đang hiển thị.', ['helix'], (c) => V(2 * c.p.at + 3 * c.p.gc)),
    pitch: ft('Bước xoắn 3,4 nm', 'Một vòng xoắn dài 3,4 nm gồm 10 cặp nuclêôtit, mỗi cặp cách nhau 0,34 nm; đường kính chuỗi khoảng 2 nm.', ['pitch'], (c) => V(nf(0.34 * c.p.pairs, 3), 'nm', `${c.p.pairs}\\ \\text{cặp}`)),
    sep: ft('Vùng helicase đã tách', 'Enzyme helicase phá liên kết hydrogen, tách hai mạch thành chạc sao chép; thanh trượt điều khiển phần trăm đoạn đã tách.', ['fork'], (c) => V(c.p.sep, 'cặp', `${nf(c.p.unzip, 3)}\\ \\%`)),
  },
  marks: {
    helix: () => one((g) => box(g, 190, 14, 200, 312)),
    pitch: () => one((g) => { cLine(g, 160, 40, 160, 165, {w: 4}); cTag(g, 160, 32, '10 cặp = 3,4 nm'); }),
    fork: (c) => one((g) => { const y = 165 + (c.p.sep - 10) * 12.5; cLine(g, 180, y, 400, y, {w: 4, dash: [6, 5]}); cTag(g, 290, y - 8, `đã tách ${c.p.sep}/${c.p.pairs} cặp`); }),
  },
};
ENGINE16_CTX.ENGINE_BIO_DNA = [{p: {unzip: 30, pairs: 20, gc: 10, at: 10, sep: 6}, s: {}, t: 0}];

// ============================================================ Lá: quang hợp theo nhiệt độ và ánh sáng
// p: T, I (%), R (%), f (hệ số nhiệt độ); L: gl, gr, gt, gb, scx, scy, open
ENGINE16_THEORIES.ENGINE_BIO_LEAF = {
  intro: 'Tốc độ quang hợp tăng theo ánh sáng và có nhiệt độ tối ưu; quá nóng thì khí khổng đóng. Chạm một đại lượng để thấy nó trên lá và đồ thị.',
  lines: [
    {title: 'Hệ số nhiệt độ (mô hình, tối ưu 30 °C)', tex: `${t('f', 'f(T)')} = \\max\\!\\left(0,\\ 1 - \\left(\\dfrac{${t('T', 'T')} - 30}{20}\\right)^2\\right)`},
    {title: 'Cường độ quang hợp', tex: `${t('R', 'R')} = f(T)\\cdot ${t('I', 'I')}`},
    {title: 'Khí khổng', tex: `${t('st', 'T > 45\\,^\\circ C \\Rightarrow \\text{khí\\ khổng\\ đóng}')}`},
  ],
  terms: {
    f: ft('Hệ số nhiệt độ f(T)', 'Dạng parabol cực đại bằng 1 tại 30 °C và về 0 ở 10 °C và 50 °C; enzyme quang hợp hoạt động tốt nhất ở nhiệt độ vừa phải.', ['peak'], (c) => V(nf(c.p.f, 3))),
    T: ft('Nhiệt độ T', 'Điểm đỏ trên đồ thị cho nhiệt độ đang đặt; càng xa 30 °C hiệu suất càng thấp.', ['now'], (c) => V(c.p.T, '°C')),
    I: ft('Cường độ ánh sáng I', 'Phần trăm so với ánh sáng tối đa; trong mô hình này R tỉ lệ thuận với I (chưa tính điểm bão hòa ánh sáng).', ['now'], (c) => V(c.p.I, '%')),
    R: ft('Cường độ quang hợp R', 'Tích của hệ số nhiệt độ và ánh sáng, tính theo phần trăm mức tối đa; là độ cao điểm đỏ trên đồ thị.', ['now'], (c) => V(c.p.R, '%')),
    st: ft('Khí khổng', 'Nóng quá 45 °C thì tế bào bảo vệ mất nước, khí khổng đóng để giữ nước nên CO₂ không vào được và quang hợp ngừng.', ['stoma'], (c) => V(c.p.T > 45 || c.p.I <= 0 ? 'đóng' : 'mở')),
  },
  marks: {
    peak: (c) => one((g, L) => { const x = L.gl + (30 / 60) * (L.gr - L.gl); cLine(g, x, L.gb, x, L.gt, {w: 3, dash: [6, 5]}); cTag(g, x, L.gt - 6, 'tối ưu 30 °C'); }),
    now: (c) => one((g, L) => { cRing(g, L.cx, L.cy, 10); cTag(g, L.cx, L.cy - 18, `${c.p.R} %`); }),
    stoma: () => one((g, L) => cRing(g, L.scx, L.scy, 24)),
  },
};
ENGINE16_CTX.ENGINE_BIO_LEAF = [{p: {T: 30, I: 70, R: 70, f: 1}, s: {}, t: 0}];

// ============================================================ Tim: chu kì và đồ thị Wiggers
// p: bpm, period (s), sys (số giây tâm thu ước), L: wl, wr, wt, wb, hx, hy
ENGINE16_THEORIES.ENGINE_BIO_HEART = {
  intro: 'Tim co (tâm thu) rồi giãn (tâm trương) lặp lại; nhịp càng nhanh thì mỗi chu kì càng ngắn. Chạm một đại lượng để thấy nó trên tim và đồ thị.',
  lines: [
    {title: 'Chu kì tim', tex: `${t('T', 'T')} = \\dfrac{60}{${t('bpm', 'f')}}\\ \\text{(s)},\\quad f\\ \\text{tính theo nhịp/phút}`},
    {title: 'Lưu lượng tim', tex: `${t('CO', 'CO')} = f \\times SV`},
    {title: 'Áp suất', tex: `${t('lv', 'P_{thất\\ trái}')}\\ \\text{vượt}\\ ${t('ao', 'P_{động\\ mạch\\ chủ}')} \\Rightarrow \\text{van mở, máu được tống đi}`},
  ],
  terms: {
    T: ft('Chu kì tim T', 'Thời gian một nhịp trọn vẹn gồm tâm thu và tâm trương; T = 60/f nên f tăng thì T giảm.', ['cycle'], (c) => V(nf(c.p.period, 3), 's')),
    bpm: ft('Nhịp tim f', 'Số chu kì mỗi phút; khi f tăng, thời gian tâm trương (tim được nghỉ và nạp máu) bị rút ngắn nhiều hơn tâm thu.', ['heart'], (c) => V(c.p.bpm, 'nhịp/phút')),
    CO: ft('Lưu lượng tim CO', 'Thể tích máu tim bơm mỗi phút bằng nhịp tim nhân thể tích tâm thu SV (khoảng 70 mL ở người lớn nghỉ). Mô hình này không đặt giá trị SV nên chỉ nêu quan hệ.', ['heart']),
    lv: ft('Áp suất thất trái', 'Đường đỏ: tăng vọt khi cơ thất co (tâm thu), về thấp khi giãn.', ['lvc']),
    ao: ft('Áp suất động mạch chủ', 'Đường cam nét đứt: duy trì khoảng 80 mmHg và chỉ tăng khi máu được tống vào; van động mạch chủ ngăn máu chảy ngược.', ['aoc']),
  },
  marks: {
    cycle: () => one((g, L) => { const x0 = L.wr - (L.wr - L.wl) / 1.5; cLine(g, x0, L.wb + 8, L.wr, L.wb + 8, {w: 3}); cTag(g, (x0 + L.wr) / 2, L.wb - 8, 'một chu kì'); }),
    heart: () => one((g, L) => cRing(g, L.hx, L.hy, 82)),
    lvc: () => one((g, L) => box(g, L.wl, L.wt, L.wr - L.wl, L.wb - L.wt)),
    aoc: () => one((g, L) => cLine(g, L.wl, L.wb - (80 / 140) * (L.wb - L.wt) * 0.9, L.wr, L.wb - (80 / 140) * (L.wb - L.wt) * 0.9, {w: 4, dash: [6, 5]})),
  },
};
ENGINE16_CTX.ENGINE_BIO_HEART = [{p: {bpm: 75, period: 0.8}, s: {}, t: 0}];

// ============================================================ Di truyền quần thể dưới chọn lọc
// p: p, q, s, p2, pq2, q2, p50 (tần số p sau 50 thế hệ), nDom (số ô trội trong 30); L: gl, gr, gt, gb, sx, sy (ô đầu), h0..h50
ENGINE16_THEORIES.ENGINE_BIO_POP = {
  intro: 'Hardy–Weinberg cho tần số kiểu gen khi không có tác nhân tiến hóa; chọn lọc chống kiểu gen lặn làm tần số p đổi dần qua các thế hệ. Chạm đại lượng để thấy trên hình.',
  lines: [
    {title: 'Tần số alen', tex: `${t('p', 'p')} + ${t('q', 'q')} = 1`},
    {title: 'Định luật Hardy–Weinberg', tex: `${t('AA', 'p^2')} + ${t('Aa', '2pq')} + ${t('aa', 'q^2')} = 1`},
    {title: 'Chọn lọc chống kiểu gen aa (độ thích nghi 1 − s)', tex: `p' = \\dfrac{p^2 + pq}{1 - ${t('s', 's')}\\,q^2}`},
    {title: 'Sau 50 thế hệ', tex: `${t('traj', 'p_{50}')}`},
  ],
  terms: {
    p: ft('Tần số alen A', 'Tỉ lệ alen A trong vốn gen; đường xanh lục trên đồ thị theo thế hệ.', ['pc'], (c) => V(nf(c.p.p, 3))),
    q: ft('Tần số alen a', 'q = 1 − p; đường hồng nét đứt trên đồ thị.', ['qc'], (c) => V(nf(c.p.q, 3))),
    AA: ft('Kiểu gen AA', 'Tần số p²; cùng với Aa tạo nên số cá thể có kiểu hình trội (chấm xanh).', ['dom'], (c) => V(nf(c.p.p2, 3))),
    Aa: ft('Kiểu gen Aa', 'Tần số 2pq: dị hợp chứa alen lặn "ẩn" nên có kiểu hình trội; do đó chọn lọc chống aa không loại hết alen a.', ['dom'], (c) => V(nf(c.p.pq2, 3))),
    aa: ft('Kiểu gen aa', 'Tần số q²; kiểu hình lặn (chấm hồng), là đối tượng bị chọn lọc.', ['rec'], (c) => V(nf(c.p.q2, 3))),
    s: ft('Hệ số chọn lọc s', 'Mức giảm độ thích nghi của kiểu gen aa (còn 1 − s); s càng lớn thì p tăng càng nhanh, nhưng khi q nhỏ thì tốc độ chậm lại vì alen a chủ yếu nằm trong Aa mà chọn lọc không thấy được.', ['pc'], (c) => V(nf(c.p.s, 3))),
    traj: ft('Tần số p sau 50 thế hệ', 'Điểm cuối của đường p trên đồ thị, tính bằng cách áp dụng công thức p′ lặp lại 50 lần.', ['end'], (c) => V(nf(c.p.p50, 3))),
  },
  marks: {
    pc: () => one((g, L) => cPath(g, Array.from({length: 51}, (_, i) => [L.gl + (i / 50) * (L.gr - L.gl), L.gb - L[`h${i}`] * (L.gb - L.gt)] as [number, number]), 5)),
    qc: () => one((g, L) => cPath(g, Array.from({length: 51}, (_, i) => [L.gl + (i / 50) * (L.gr - L.gl), L.gb - (1 - L[`h${i}`]) * (L.gb - L.gt)] as [number, number]), 5)),
    dom: (c) => one((g, L) => { for (let i = 0; i < 30; i++) if ((i + 1) / 30 <= c.p.p2 + c.p.pq2) cRing(g, L.sx + (i % 6) * 35, L.sy + Math.floor(i / 6) * 38, 13); }),
    rec: (c) => one((g, L) => { for (let i = 0; i < 30; i++) if ((i + 1) / 30 > c.p.p2 + c.p.pq2) cRing(g, L.sx + (i % 6) * 35, L.sy + Math.floor(i / 6) * 38, 13); }),
    end: () => one((g, L) => cRing(g, L.gr, L.gb - L.h50 * (L.gb - L.gt), 9)),
  },
};
const hist = Object.fromEntries(Array.from({length: 51}, (_, i) => [`h${i}`, 0.6 + 0.003 * i]));
ENGINE16_CTX.ENGINE_BIO_POP = [{p: {p: 0.6, q: 0.4, s: 0.25, p2: 0.36, pq2: 0.48, q2: 0.16, p50: 0.75, ...hist}, s: {}, t: 0}];
export const ENGINE16_HIST_KEYS = 51;
void cArrow;
