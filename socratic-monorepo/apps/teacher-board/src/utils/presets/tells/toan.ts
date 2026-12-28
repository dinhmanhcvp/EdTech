import type {P, S} from '../types';
import {solveSAS, solveSSA, distPointLine, intersectAB, cross3, dot3, len3} from '../toanScene1';
import {combination, describe, statData, limitN, deltaFor, LIM, APPROX, DERIV_FNS, INT_FNS, riemann} from '../toanScene2';

const near = (a: number, b: number) => Math.abs(a - b) < 1e-9;
const rad = (d: number) => (d * Math.PI) / 180;

export const TOAN_TELLS: Record<string, (p: P, t: number, s: S) => string> = {
  MATH_UNIT_CIRCLE: (p) => {
    const a = ((p.a % 360) + 360) % 360;
    const at =
      a === 0 ? (p.a === 0 ? 'M ở điểm ngoài cùng bên phải: sin bằng 0, cos bằng 1.' : 'M đi hết một vòng, về điểm ngoài cùng bên phải: sin bằng 0, cos bằng 1.')
      : a === 90 ? 'M ở đỉnh đường tròn: sin bằng 1, cos bằng 0.'
      : a === 180 ? 'M ở điểm ngoài cùng bên trái: sin bằng 0, cos bằng âm 1.'
      : a === 270 ? 'M ở đáy đường tròn: sin bằng âm 1, cos bằng 0.'
      : a < 90 ? 'M ở góc phần tư thứ nhất, phía trên bên phải: sin dương, cos dương.'
      : a < 180 ? 'M ở góc phần tư thứ hai, phía trên bên trái: sin dương, cos âm.'
      : a < 270 ? 'M ở góc phần tư thứ ba, phía dưới bên trái: sin âm, cos âm.'
      : 'M ở góc phần tư thứ tư, phía dưới bên phải: sin âm, cos dương.';
    const rel = p.rel !== 1 ? '' : a % 90 === 0 ? ' Các điểm liên quan trùng nhau từng cặp.' : ' Ba điểm liên quan đối xứng với M qua trục đứng, qua tâm và qua trục ngang.';
    const eq = p.eq !== 1 ? ''
      : near(p.m, 1) ? ' Đường ngang chạm đỉnh: phương trình có 1 nghiệm.'
      : near(p.m, -1) ? ' Đường ngang chạm đáy: phương trình có 1 nghiệm.'
      : ` Đường ngang ${near(p.m, 0) ? 'đi qua tâm' : p.m > 0 ? 'ở nửa trên' : 'ở nửa dưới'} cắt đường tròn hai chỗ: 2 nghiệm.`;
    return at + rel + eq;
  },

  MATH_TRIANGLE_SOLVER: (p, _t, s) => {
    const shape = (t: {A: number; B: number; C: number}) => {
      const big = Math.max(t.A, t.B, t.C);
      const v = big === t.A ? 'A' : big === t.B ? 'B' : 'C';
      return Math.abs(big - 90) < 0.5 ? `vuông tại ${v}` : big > 90 ? `tù ở góc ${v}` : 'có ba góc nhọn';
    };
    const open = p.A < 45 ? 'hẹp' : p.A < 90 ? 'khá rộng' : 'không còn nhọn';
    if (s.mode === 'sas') {
      const sides = Math.abs(p.b - p.c) < 0.05 ? 'hai cạnh AB, AC dài bằng nhau' : p.b > p.c ? 'cạnh AC dài hơn cạnh AB' : 'cạnh AB dài hơn cạnh AC';
      return `Góc A ${open}, ${sides}. Hai cạnh và góc xen giữa khóa chặt đỉnh B, C nên chỉ có một tam giác, ${shape(solveSAS(p.b, p.c, p.A))}.`;
    }
    const ts = solveSSA(p.a, p.b, p.A);
    if (!ts.length)
      return p.A >= 90
        ? 'Không dựng được tam giác: góc A không nhọn nên cạnh a đối diện phải dài hơn cạnh b, mà ở đây không dài hơn.'
        : 'Không dựng được tam giác: từ đỉnh C, cạnh a quá ngắn, không với tới được đường đáy.';
    if (ts.length === 2 && Math.abs(ts[0].c - ts[1].c) > 0.1)
      return `Cạnh a chạm đường đáy ở hai chỗ nên dựng được hai tam giác chung đỉnh A, C. ${Math.abs(ts[0].c - ts[1].c) < p.b / 2 ? 'Hai đỉnh B nằm gần nhau.' : 'Hai đỉnh B nằm cách xa nhau.'}`;
    if (p.A < 90 && Math.abs(p.a - p.b * Math.sin(rad(p.A))) < 0.05) return 'Cạnh a vừa đủ chạm đường đáy ở một điểm, nên chỉ có một tam giác và nó vuông tại B.';
    return `Cạnh a ${near(p.a, p.b) ? 'bằng cạnh b' : 'dài hơn cạnh b'} nên chỉ cắt tia đáy ở một chỗ. Góc A ${open}, tam giác duy nhất ${shape(ts[0])}.`;
  },

  MATH_VECTOR_2D: (p) => {
    const la = Math.hypot(p.ax, p.ay);
    const lb = Math.hypot(p.bx, p.by);
    const dot = p.ax * p.bx + p.ay * p.by;
    const flat = near(p.ax * p.by - p.ay * p.bx, 0);
    const len = near(la, lb) ? 'dài bằng nhau' : la > lb ? 'vectơ a dài hơn' : 'vectơ b dài hơn';
    const head = !la && !lb ? 'Cả hai vectơ đều là vectơ không, thu về gốc tọa độ.'
      : !la || !lb ? `Vectơ ${la ? 'b' : 'a'} là vectơ không nên không có góc giữa hai vectơ, tích vô hướng bằng 0.`
      : flat ? `Hai vectơ ${dot > 0 ? 'cùng hướng, tích vô hướng dương' : 'ngược hướng, tích vô hướng âm'}, ${len}.`
      : near(dot, 0) ? `Hai vectơ vuông góc, tích vô hướng bằng 0, ${len}.`
      : `Góc giữa hai vectơ ${dot > 0 ? 'nhọn, tích vô hướng dương' : 'tù, tích vô hướng âm'}, ${len}.`;
    const ls = Math.hypot(p.ax + p.bx, p.ay + p.by);
    const sum = p.sum !== 1 ? '' : near(ls, 0) ? ' Tổng là vectơ không.' : ls > Math.max(la, lb) + 1e-9 ? ' Tổng dài hơn mỗi vectơ.' : ls < Math.min(la, lb) - 1e-9 ? ' Tổng ngắn hơn mỗi vectơ.' : ' Tổng không vượt vectơ dài hơn.';
    const diff = p.diff !== 1 ? '' : near(p.ax, p.bx) && near(p.ay, p.by) ? ' Hiệu là vectơ không.' : ' Hiệu nối ngọn b tới ngọn a.';
    const proj = p.proj !== 1 || !la ? '' : near(dot, 0) ? ' Hình chiếu của b thu về gốc.' : ` Hình chiếu của b ${dot > 0 ? 'cùng hướng' : 'ngược hướng'} a.`;
    return head + sum + diff + proj;
  },

  MATH_VECTOR_3D: (p) => {
    const a = [p.ax, p.ay, p.az];
    const b = [p.bx, p.by, p.bz];
    const c = cross3(a, b);
    const m = len3(a) * len3(b);
    if (!m) return 'Có một vectơ bằng vectơ không nên không dựng được hình bình hành, tích có hướng cũng bằng không.';
    const d = dot3(a, b);
    if (!len3(c)) return `Hai vectơ ${d > 0 ? 'cùng hướng' : 'ngược hướng'}, hình bình hành dẹt thành một đoạn thẳng nên tích có hướng bằng vectơ không.`;
    const sin = len3(c) / m;
    const ang = !d ? 'Hai vectơ vuông góc, hình bình hành là hình chữ nhật.' : sin < 0.4 ? `Hai vectơ gần ${d > 0 ? 'cùng' : 'ngược'} hướng, hình bình hành rất dẹt.` : `Góc giữa hai vectơ ${d > 0 ? 'nhọn' : 'tù'}, hình bình hành nghiêng.`;
    if (p.cross !== 1) return ang;
    const size = len3(c) < 4 ? 'ngắn vì diện tích nhỏ' : len3(c) > 12 ? 'rất dài vì diện tích lớn' : 'dài vừa theo diện tích';
    return `${ang} Tích có hướng vuông góc với mặt ấy, ${c[2] > 0 ? 'chếch lên trên' : c[2] < 0 ? 'chếch xuống dưới' : 'nằm ngang'}, ${size}.`;
  },

  MATH_ANALYTIC_LINE_CIRCLE: (p) => {
    const size = p.R <= 1.5 ? 'nhỏ' : p.R >= 3.5 ? 'lớn' : 'vừa';
    if (!p.A && !p.B) return `Hệ số A và B cùng bằng 0 nên không có đường thẳng nào, chỉ còn đường tròn cỡ ${size}.`;
    const d = distPointLine(p.A, p.B, p.Cc, p.a, p.b);
    const line = !p.B ? 'dựng đứng' : !p.A ? 'nằm ngang' : -p.A / p.B > 0 ? 'đi lên về bên phải' : 'đi xuống về bên phải';
    const q = (p.A * p.a + p.B * p.b + p.Cc) / (p.A * p.A + p.B * p.B);
    const dx = -p.A * q;
    const dy = -p.B * q;
    const side = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'bên phải' : 'bên trái') : dy > 0 ? 'phía trên' : 'phía dưới';
    const head = `Đường thẳng ${line}, đường tròn cỡ ${size}.`;
    if (Math.abs(d - p.R) < 1e-9) return `${head} Đường thẳng chạm đúng một điểm ở ${side} tâm: tiếp xúc, vì tâm cách nó đúng bằng bán kính.`;
    if (d < p.R)
      return near(d, 0)
        ? `${head} Đường thẳng đi qua tâm, cắt tại hai điểm và dây cung là đường kính.`
        : `${head} Nó cắt đường tròn tại hai điểm, lệch về ${side} tâm, dây cung ${d / p.R > 0.75 ? 'ngắn' : 'dài'}.`;
    return `${head} Nó nằm ${d - p.R < 1 ? 'sát' : 'xa'} ngoài đường tròn về ${side}, không có điểm chung vì tâm cách nó xa hơn bán kính.`;
  },

  MATH_CONIC_LAB: (p, _t, s) => {
    if (s.kind === 'parabola') {
      const where = near(p.t, 0) ? 'đúng đỉnh ở gốc tọa độ' : p.t > 0 ? 'nhánh trên' : 'nhánh dưới';
      return `Parabol mở sang phải, ${p.pp <= 2 ? 'lòng hẹp' : p.pp >= 4 ? 'lòng rộng' : 'lòng vừa'}. M ở ${where}, cách tiêu điểm đúng bằng cách đường chuẩn.`;
    }
    if (s.kind === 'hyperbola') {
      const r = p.b / p.a;
      const where = near(p.t, 0) ? 'đúng đỉnh của nhánh phải' : `nửa ${p.t > 0 ? 'trên' : 'dưới'} nhánh phải`;
      return `Hypebol có hai nhánh trái phải, ${r < 0.6 ? 'mở hẹp' : r > 1.3 ? 'mở rất rộng' : 'mở vừa'}, đỉnh ${p.a >= 5 ? 'xa gốc' : 'gần gốc'}. M ở ${where}, hiệu hai khoảng cách tới hai tiêu điểm giữ nguyên.`;
    }
    const b = Math.min(p.a, p.b);
    const r = b / p.a;
    const wide = p.a >= 6 ? 'rộng' : p.a <= 3.5 ? 'nhỏ' : 'cỡ vừa';
    const shape = near(r, 1)
      ? `${p.b > p.a ? 'Số b lớn hơn a nên hình lấy b bằng a, ' : ''}${p.b > p.a ? 'elip' : 'Elip'} thành đường tròn ${wide}, hai tiêu điểm trùng ở tâm.`
      : `Elip ${wide}, ${r > 0.85 ? 'gần tròn, hai tiêu điểm gần tâm' : r < 0.5 ? 'rất dẹt, hai tiêu điểm lùi sát hai đầu' : 'hơi dẹt, hai tiêu điểm tách rõ'}.`;
    const u = p.t * 1.2;
    const where = near(u, 0) ? 'đầu mút bên phải' : Math.abs(Math.cos(u)) < 0.08 ? (u > 0 ? 'đỉnh trên' : 'đáy dưới') : `phần ${Math.sin(u) > 0 ? 'trên' : 'dưới'} bên ${Math.cos(u) > 0 ? 'phải' : 'trái'}`;
    return `${shape} M ở ${where}, tổng hai khoảng cách tới tiêu điểm không đổi.`;
  },

  MATH_SET_LOGIC: (p, _t, s) => {
    const bad = p.nAB > Math.min(p.nA, p.nB);
    const onlyA = p.nA - p.nAB;
    const onlyB = p.nB - p.nAB;
    const count: Record<string, number> = {union: onlyA + onlyB + p.nAB, inter: p.nAB, aminus: onlyA, bminus: onlyB, sym: onlyA + onlyB};
    const name: Record<string, string> = {union: 'hợp của hai tập', inter: 'phần giao', aminus: 'phần chỉ thuộc A', bminus: 'phần chỉ thuộc B', comp: 'phần ngoài cả hai vòng', sym: 'hai phần riêng, bỏ phần giao'};
    const venn = bad ? 'Số liệu vô lí: phần giao không thể đông hơn một tập chứa nó.'
      : `Vùng tô là ${name[s.region]}${s.region === 'comp' ? '' : count[s.region] ? '' : ', không có phần tử nào'}. ${
          !p.nAB ? 'Hai tập không có phần tử chung.' : !onlyA && !onlyB ? 'Hai tập trùng nhau.' : !onlyA ? 'A nằm trọn trong B.' : !onlyB ? 'B nằm trọn trong A.' : onlyA === onlyB ? 'Hai phần riêng đông bằng nhau.' : `Phần riêng của ${onlyA > onlyB ? 'A' : 'B'} đông hơn.`
        }`;
    const x = intersectAB(p);
    const alo = Math.min(p.a1, p.a2);
    const ahi = Math.max(p.a1, p.a2);
    const blo = Math.min(p.b1, p.b2);
    const bhi = Math.max(p.b1, p.b2);
    const line = blo === bhi ? 'Trên trục số, B rỗng nên giao rỗng.'
      : x.empty ? `Trên trục số, hai khoảng ${x.lo === x.hi ? 'chỉ kề nhau ở đầu mút mở' : 'rời nhau'}, giao rỗng.`
      : x.lo === x.hi ? 'Trên trục số, hai khoảng chỉ chung 1 điểm.'
      : alo > blo && ahi < bhi ? 'Trên trục số, đoạn A lọt trong khoảng B.'
      : alo <= blo && ahi >= bhi ? 'Trên trục số, khoảng B lọt trong đoạn A.'
      : `Trên trục số, hai khoảng chồng một phần, A lệch ${alo <= blo ? 'trái' : 'phải'}.`;
    return `${venn} ${line}`;
  },

  MATH_COUNTING_TREE: (p, _t, s) => {
    if (s.mode === 'tree')
      return `Sơ đồ cây: gốc tách ${p.m} nhánh, mỗi nhánh lại tách ${p.l} nhánh, được ${p.m * p.l} kết quả. Bước sau lặp lại trên từng nhánh trước nên số cách nhân với nhau.`;
    const n = Math.round(p.n);
    const k = Math.round(p.k);
    if (k > n) return `Cần chọn ${k} phần tử trong khi chỉ có ${n}, nên không có cách chọn nào và tam giác Pascal không có ô được đánh dấu.`;
    const c = combination(n, k);
    const where = k === 0 || k === n ? `ở mép ${k ? 'phải' : 'trái'}, chỉ có 1 cách chọn` : Math.abs(k - n / 2) <= 0.5 ? 'ở giữa hàng, số cách chọn lớn nhất hàng' : `lệch về ${k < n / 2 ? 'trái' : 'phải'} hàng`;
    const order = k <= 1 ? 'Chọn nhiều nhất 1 phần tử nên tính hay không tính thứ tự đều như nhau.' : `Kể thêm thứ tự thì số cách ${k === 2 ? 'gấp đôi' : 'lớn hơn nhiều lần'}${c === 1 ? ' dù chỉ có 1 tổ hợp' : ''}.`;
    return `Ô đang xét thuộc hàng ${n}, ${where}. ${order}`;
  },

  MATH_STAT_DESCRIPTIVE: (p, _t, s) => {
    const d = describe(statData(p, s));
    if (!d.n) return 'Chưa có số liệu nào nên không có cột hay hộp, chỉ có lời nhắc nhập các số cách nhau bằng dấu cách.';
    if (d.min === d.max) return d.n === 1 ? 'Mẫu chỉ có 1 số liệu nên trung bình và trung vị chính là số đó, không có độ phân tán.' : 'Mọi số liệu bằng nhau, dồn vào một cột; trung bình trùng trung vị, không có độ phân tán.';
    const bins = Math.round(p.bins);
    const counts: number[] = Array(bins).fill(0);
    d.sorted.forEach((v) => counts[Math.min(bins - 1, Math.floor((v - d.min) / ((d.max - d.min) / bins)))]++);
    const top = Math.max(...counts);
    const tops = counts.flatMap((c, i) => (c === top ? [(i + 0.5) / bins] : []));
    const peak = tops.length > 1 ? 'nhiều cột cao ngang nhau' : tops[0] < 0.35 ? 'cột cao nhất ở bên trái' : tops[0] > 0.65 ? 'cột cao nhất ở bên phải' : 'cột cao nhất ở giữa';
    const cols = `${bins <= 3 ? 'Ít cột rộng' : bins >= 9 ? 'Nhiều cột hẹp' : 'Vài cột vừa phải'}, ${peak}${counts.includes(0) ? ', có khoảng trống' : ''}.`;
    const box = d.iqr / d.range < 0.3 ? 'Hộp hẹp, nửa giữa số liệu dồn sát nhau.' : d.iqr / d.range > 0.6 ? 'Hộp rộng, nửa giữa số liệu trải rộng.' : 'Hộp rộng vừa.';
    const gap = d.mean - d.median;
    const mean = Math.abs(gap) <= 0.15 * d.sd ? 'Trung bình nằm sát trung vị.' : `Trung bình lệch ${gap > 0 ? 'phải' : 'trái'} trung vị vì bị các giá trị ở phía đó kéo.`;
    const base = describe(statData({...p, add: 0}, s));
    const move = d.mean - base.mean;
    const added = !(p.add > 0) || !base.n ? '' : Math.abs(move) <= 0.2 * (base.sd || 1) ? ' Số thêm vào chỉ làm trung bình xê dịch ít.' : ` Số thêm vào kéo trung bình sang ${move > 0 ? 'phải' : 'trái'} ${Math.abs(move) > (base.sd || 1) ? 'rất mạnh' : 'rõ rệt'}.`;
    return `${cols} ${box} ${mean}${added}`;
  },

  MATH_APPROX_ERROR: (p, _t, s) => {
    const v = APPROX[s.c];
    const d = Math.round(p.d);
    const approx = Math.round(v * 10 ** d) / 10 ** d;
    const off = Math.abs(v - approx) * 10 ** d;
    const name: Record<string, string> = {pi: 'số pi', sqrt2: 'căn hai', e: 'số e', third: 'một phần ba', phi: 'tỉ lệ vàng'};
    const fine = d === 0 ? 'Quy tròn đến hàng đơn vị rất thô' : d <= 2 ? 'Quy tròn ít chữ số, còn khá thô' : d <= 4 ? 'Quy tròn khá mịn, sai số nhỏ' : 'Quy tròn rất mịn, sai số cực nhỏ';
    return `${fine}. Số gần đúng của ${name[s.c]} nằm bên ${approx > v ? 'phải' : 'trái'} giá trị đúng, ${off < 0.15 ? 'rất sát' : off > 0.35 ? 'gần sát mép khoảng cho phép' : 'cách một đoạn vừa'}. Khung nhìn phóng to theo số chữ số.`;
  },

  MATH_SEQUENCE_LAB: (p, _t, s) => {
    const N = Math.round(p.N);
    const many = N >= 20 ? 'Dãy chấm dày. ' : N <= 8 ? 'Chỉ vài chấm. ' : '';
    if (s.kind === 'lim') {
      const n0 = limitN(p.eps);
      const band = p.eps >= 0.5 ? 'rộng' : p.eps <= 0.15 ? 'hẹp' : 'vừa';
      const hit = n0 === 0 ? 'Mọi chấm đều đã nằm trong dải.' : n0 >= N ? 'Chưa chấm nào được vẽ lọt vào dải, cần thêm số hạng.' : 'Qua vạch đứng, mọi chấm đều lọt vào dải và không ra nữa.';
      return `${many}Các chấm leo dần lên gần mức 2. Dải quanh mức 2 ${band}. ${hit}`;
    }
    const u = p.u1;
    const r = p.r;
    const start = near(u, 0) ? 'trên trục' : u > 0 ? 'phía trên trục' : 'phía dưới trục';
    if (s.kind === 'csc')
      return `${many}Số hạng đầu ở ${start}. ${near(r, 0) ? 'Công sai bằng 0 nên các chấm nằm ngang, không đổi.' : `Các chấm thẳng hàng đi ${r > 0 ? 'lên' : 'xuống'} ${Math.abs(r) >= 1.5 ? 'dốc' : 'thoải'}, mỗi bước ${r > 0 ? 'thêm' : 'bớt'} một lượng như nhau.`}`;
    if (near(u, 0)) return 'Số hạng đầu bằng 0 nên nhân với bao nhiêu vẫn bằng 0, mọi chấm nằm trên trục.';
    const how = near(r, 0) ? 'Công bội bằng 0 nên sau chấm đầu, mọi chấm nằm trên trục.'
      : near(r, 1) ? 'Công bội bằng 1 nên các chấm nằm ngang, không đổi.'
      : near(r, -1) ? 'Các chấm nhảy qua lại hai bên trục với độ xa không đổi.'
      : r > 1 ? `Các chấm cong vọt ${u > 0 ? 'lên' : 'xuống'}, càng về sau càng xa trục.`
      : r > 0 ? 'Các chấm ở một phía và bám dần về trục, vì mỗi bước chỉ giữ lại một phần.'
      : r > -1 ? 'Các chấm nhảy qua lại hai bên trục, biên độ co dần về 0.'
      : 'Các chấm nhảy qua lại hai bên trục, mỗi lần một xa hơn.';
    return `${many}Số hạng đầu ở ${start}. ${how}`;
  },

  MATH_LIMIT_CONTINUITY: (p, _t, s) => {
    if (s.fn === 'step') return 'Đồ thị là hai đoạn ngang, bên trái thấp, bên phải cao, nhảy bậc tại 0. Hai phía tiến tới hai giá trị khác nhau nên không có giới hạn.';
    if (s.fn === 'inv') return 'Hai nhánh đồ thị cùng vọt lên cao khi lại gần 0 từ hai phía. Giá trị lớn vô hạn nên không có giới hạn hữu hạn, hàm gián đoạn tại đó.';
    const d = deltaFor(s.fn, p.eps);
    const band = p.eps >= 0.6 ? 'rộng' : p.eps <= 0.2 ? 'hẹp' : 'vừa';
    const width = d >= 2 ? 'rất rộng' : d >= 0.8 ? 'rộng' : d <= 0.2 ? 'rất hẹp' : 'vừa';
    const shape = LIM[s.fn].x0 ? 'Đồ thị là đường thẳng đi lên, thủng một lỗ tại chỗ x bằng 1.' : 'Đồ thị là gò tròn, đỉnh thủng một lỗ tại chỗ x bằng 0.';
    return `${shape} Dải sai số quanh giới hạn ${band}, dải giữ x tương ứng ${width}. Giới hạn vẫn có dù hàm không xác định ở đó.`;
  },

  MATH_SPACE_RELATIONS: (p, _t, s) => {
    const size = p.a <= 2 ? 'nhỏ' : p.a >= 4.5 ? 'lớn' : 'vừa';
    const head = `Hình lập phương cỡ ${size}.`;
    if (s.q === 'lineplane') return `${head} Đường chéo khối từ A chếch lên so với đáy một góc nhỏ hơn nửa góc vuông; hình chiếu của nó là đường chéo đáy. Cạnh dài ngắn thì góc vẫn vậy.`;
    if (s.q === 'planes') return `${head} Mặt tam giác đi qua đỉnh trên của A và đường chéo đáy BD dựng dốc hơn nửa góc vuông so với đáy. Đổi cạnh thì góc vẫn vậy.`;
    const dist = p.a <= 2 ? 'ngắn' : p.a >= 4.5 ? 'dài' : 'vừa phải';
    if (s.q === 'pointplane') return `${head} Từ A, đoạn vuông góc tới mặt chéo chạy theo đường chéo đáy và dừng ở giữa đáy. Khoảng cách ấy ${dist}, tỉ lệ với cạnh.`;
    return `${head} Đường chéo đáy AC và đường chéo khối BD phẩy chéo nhau, không cắt cũng không song song. Khoảng cách giữa chúng ${dist}, tỉ lệ với cạnh.`;
  },

  MATH_DERIVATIVE_LAB: (p, _t, s) => {
    const F = DERIV_FNS[s.fn];
    const m = (F.f(p.x0 + p.h) - F.f(p.x0)) / p.h;
    const df = F.df(p.x0);
    // góc trên màn hình, cùng thang với hình vẽ
    const ky = Math.min(33.6, 135 / Math.max(3.5, Math.abs(F.f(p.x0)) + 0.5, Math.abs(F.f(p.x0 + p.h)) + 0.5));
    const ang = (v: number) => (Math.atan((v * ky) / 56) * 180) / Math.PI;
    const gap = Math.abs(ang(m) - ang(df));
    const dir = (v: number) => (Math.abs(v) < 0.05 ? 'gần nằm ngang' : `dốc ${v > 0 ? 'lên' : 'xuống'}${Math.abs(ang(v)) > 60 ? ' rất đứng' : Math.abs(ang(v)) < 20 ? ' thoải' : ''}`);
    const far = p.h <= 0.15 ? 'sát nhau' : p.h >= 1 ? 'cách xa nhau' : 'khá gần nhau';
    const fit = gap < 3 ? 'gần trùng tiếp tuyến' : gap < 15 ? 'lệch tiếp tuyến một ít' : 'lệch hẳn so với tiếp tuyến';
    return `Hai điểm trên đồ thị ${far}. Tiếp tuyến ${dir(df)}, còn cát tuyến ${dir(m)}, ${fit}.`;
  },

  MATH_FUNCTION_STUDY: (p, _t, s) => {
    const step = Math.round(p.step);
    const rat = s.fn === 'rational';
    if (step <= 1) return rat ? 'Mới có bước tập xác định: hàm nhận mọi số trừ âm 1, vì ở đó mẫu bằng 0.' : 'Mới có bước tập xác định: hàm đa thức nhận mọi số thực.';
    const sign = rat ? 'đạo hàm luôn dương nên hàm tăng trên từng khoảng' : s.fn === 'cubic' ? 'đạo hàm bằng 0 tại âm 1 và 1' : 'đạo hàm bằng 0 tại âm 1, 0 và 1';
    if (step === 2) return `Đã tới bước đạo hàm: ${sign}.`;
    const way = rat ? 'hai mũi tên đều đi lên, đứt nhau ở âm 1' : s.fn === 'cubic' ? 'mũi tên đi lên, đi xuống rồi đi lên' : 'mũi tên đi xuống, lên, xuống rồi lên';
    if (step === 3) return `Bảng biến thiên đã hiện: ${way}.`;
    if (step === 4) return rat ? 'Đã thêm tiệm cận: một đường đứng tại âm 1 và một đường ngang tại mức 2.' : 'Bước tiệm cận cho thấy hàm đa thức không có đường tiệm cận nào.';
    return rat ? 'Đồ thị có hai nhánh cùng đi lên, nhánh trái ở trên mức 2, nhánh phải ở dưới, cả hai áp dần vào tiệm cận.'
      : s.fn === 'cubic' ? 'Đồ thị đi lên tới đỉnh ở âm 1, xuống đáy ở 1 vừa chạm trục ngang, rồi lại đi lên.'
      : 'Đồ thị hình chữ W đối xứng: hai đáy bằng nhau ở hai bên, một đỉnh thấp ở giữa nằm dưới trục ngang.';
  },

  MATH_INTEGRAL_AREA: (p, _t, s) => {
    const F = INT_FNS[s.fn];
    const n = Math.round(p.n);
    const I = F.F(F.hi) - F.F(F.lo);
    const e = (riemann(F, F.lo, F.hi, n, s.method) - I) / I;
    const curve: Record<string, string> = {sq: 'Đường cong đi lên ngày càng dốc.', sin1: 'Đường cong lượn lên, xuống sát trục rồi lên lại.', sqrt: 'Đường cong đi lên, dốc lúc đầu rồi thoải dần.', para: 'Đường cong là vòm úp xuống.'};
    const kind = s.method === 'trap' ? 'hình thang' : 'cột';
    const count = n === 1 ? `Chỉ 1 ${kind} phủ cả đoạn` : n <= 8 ? `Ít ${kind}, bề ngang rộng` : n >= 30 ? `Rất nhiều ${kind} mảnh` : `Số ${kind} vừa phải`;
    const fit = Math.abs(e) < 0.005 ? 'tổng diện tích gần khít phần dưới đường cong' : `tổng diện tích ${e > 0 ? 'thừa' : 'thiếu'} ${Math.abs(e) > 0.15 ? 'nhiều' : Math.abs(e) > 0.03 ? 'một phần' : 'một chút'} so với diện tích thật`;
    return `${curve[s.fn]} ${count}, ${fit}.`;
  },

  MATH_QUADRIC_SURFACES: (_p, _t, s) =>
    ({
      ellipsoid: 'Elipxoit là quả bầu dục khép kín, dài ngắn khác nhau theo ba trục. Lát cắt nào cũng là elip hoặc đường tròn.',
      hyper1: 'Hypeboloit một tầng thắt eo ở giữa, loe ra hai đầu như tháp làm nguội. Trên mặt cong ấy có những đường thẳng nằm trọn.',
      cone: 'Mặt nón gồm hai nón chụm đỉnh ở gốc, một mở lên, một mở xuống. Nó được tạo bởi các đường thẳng cùng đi qua đỉnh.',
      paraboloid: 'Paraboloit elip giống cái bát ngửa, đáy ở gốc tọa độ, càng lên cao miệng càng rộng. Lát cắt ngang là đường tròn.',
      saddle: 'Paraboloit hypebolic cong như yên ngựa: theo hướng này vồng lên, theo hướng kia võng xuống. Dù cong, nó vẫn dệt được bằng các đường thẳng.',
      mobius: 'Dải Möbius là băng giấy xoắn nửa vòng rồi nối kín. Đi dọc băng hết một vòng sẽ sang phía bên kia, nên nó chỉ có một mặt và một mép.',
    })[s.s] ?? '',
};
