/** Lí thuyết và công thức của các cảnh di truyền: chỉ công thức chữ, không thay số của đề. */
import {ft, t} from './dsl';
import type {Shape} from '../presets/types';
import type {Theory} from './types';

const row = (title: string, key: string, tex: string) => ({title, tex: `${t(key, tex)}`});

export const GENE_THEORIES: Record<string, Theory<Shape[]>> = {
  BIO_CYTOPLASMIC_INHERITANCE: {
    intro: 'Chọn cây làm mẹ ở ô "Cây làm mẹ". Lá của cây con do lục lạp nhận từ trứng của cây mẹ quyết định, bất kể cây bố.',
    lines: [
      {title: 'Quy luật di truyền theo mẹ', tex: `${t('rule', `\\text{lục lạp của con} = \\text{lục lạp của mẹ}`)}`},
      {title: 'Lai thuận ≠ lai nghịch', tex: `${t('rev', `\\text{♀A} \\times \\text{♂B} \\neq \\text{♀B} \\times \\text{♂A}`)}`},
    ],
    terms: {
      rule: ft('Con nhận lục lạp của mẹ', 'Gene ở ti thể và lục lạp nằm trong tế bào chất; hợp tử nhận gần như toàn bộ tế bào chất từ trứng, còn tinh trùng (hạt phấn) hầu như không đóng góp. Cây mẹ lá xanh hoặc lá trắng thì đời con giống hệt mẹ; cây mẹ lá đốm mang cả hai loại lục lạp nên đời con có nhiều kiểu lá.', ['egg']),
      rev: ft('Lai thuận và lai nghịch cho kết quả khác nhau', 'Đây là dấu hiệu nhận biết di truyền tế bào chất; với gene trong nhân thì lai thuận và lai nghịch cho kết quả giống nhau. Đổi cây mẹ ở ô chọn để thấy kết quả đổi theo mẹ.', ['mother']),
    },
    marks: {
      egg: () => [{t: 'rect', x: 180, y: 46, w: 140, h: 116, rx: 58, stroke: '#D9481C', sw: 3}],
      mother: () => [{t: 'rect', x: 26, y: 24, w: 108, h: 172, rx: 12, stroke: '#D9481C', sw: 3}],
    },
  },
  DRAWN_POLYGENE: {
    intro: 'Nhiều gene cùng góp vào một tính trạng, mỗi allele trội góp thêm một phần như nhau.',
    lines: [
      row('Số bậc kiểu hình với n cặp gene', 'bac', '2n + 1'),
      row('Phần của bậc có k allele trội, khi bố mẹ dị hợp mọi cặp', 'k', '\\dfrac{C_{2n}^{k}}{2^{2n}}'),
      row('Kiểu hình của cây có k allele trội', 'h', 'h = h_{\\min} + k \\cdot \\Delta'),
    ],
    terms: {
      bac: ft('Số bậc', 'Số allele trội đi từ không có cái nào tới có đủ cả hai chiếc ở mọi cặp gene.', []),
      k: ft('Đếm số cách gom', 'Có nhiều cách chọn chỗ đứng cho k allele trội trong các chỗ có thể, cách nào cũng dễ xảy ra như nhau.', []),
      h: ft('Cộng dồn', 'Lấy mức thấp nhất rồi thêm phần góp của từng allele trội.', []),
    },
    marks: {},
  },
  DRAWN_PAIRS: {
    intro: 'Các cặp gene nằm trên các cặp nhiễm sắc thể khác nhau thì phân li độc lập, tính riêng từng cặp rồi nhân.',
    lines: [
      row('Kiểu gene hoặc kiểu hình đang tìm', 'nhan', 'P = P_1 \\times P_2 \\times \\dots \\times P_n'),
      row('Số loại kiểu gene, kiểu hình', 'so', 'N = N_1 \\times N_2 \\times \\dots \\times N_n'),
      row('Từng cặp dị hợp lai với nhau', 'mot', 'Aa \\times Aa \\to \\tfrac14 AA : \\tfrac24 Aa : \\tfrac14 aa'),
      row('Từng cặp dị hợp lai với đồng hợp lặn', 'pt', 'Aa \\times aa \\to \\tfrac12 Aa : \\tfrac12 aa'),
    ],
    terms: {
      nhan: ft('Nhân xác suất', 'Kết quả ở cặp này không ảnh hưởng cặp kia nên các phần nhân với nhau.', []),
      so: ft('Nhân số loại', 'Đếm số loại ở từng cặp rồi nhân, không cộng.', []),
      mot: ft('Một cặp', 'Đọc thẳng từ khung lai của cặp đó.', []),
      pt: ft('Một bên chỉ góp allele lặn', 'Đời con chia đôi theo giao tử của bên dị hợp.', []),
    },
    marks: {},
  },
  DRAWN_GAMETE: {
    intro: 'Mỗi giao tử nhận một allele của mỗi cặp gene. Cơ thể có rất nhiều tế bào nên cho đủ loại, một tế bào thì không.',
    lines: [
      row('Cơ thể có n cặp gene dị hợp, phân li độc lập', 'co', '2^n \\text{ loại, mỗi loại } \\dfrac{1}{2^n}'),
      row('Một tế bào sinh tinh, không trao đổi chéo', 'tinh', '4 \\text{ tinh trùng, giống nhau từng đôi}'),
      row('Một tế bào sinh trứng', 'trung', '1 \\text{ trứng} + 3 \\text{ thể cực}'),
    ],
    terms: {
      co: ft('Cả cơ thể', 'Mỗi cặp dị hợp mở thêm một lần rẽ đôi. Cặp đồng hợp không làm tăng số loại.', []),
      tinh: ft('Một tế bào', 'Mỗi tế bào chỉ có một cách xếp hàng ở kì giữa I nên chỉ cho hai loại giao tử đối nhau.', []),
      trung: ft('Trứng', 'Ba tế bào nhỏ là thể cực, chỉ tế bào lớn thành trứng.', []),
    },
    marks: {},
  },
  DRAWN_POOL: {
    intro: 'Quần thể được mô tả bằng phần của ba kiểu gene và tần số hai allele. Kiểu giao phối và chọn lọc làm chúng đổi theo cách khác nhau.',
    lines: [
      row('Tần số allele', 'p', 'p_A = x_{AA} + \\dfrac{y_{Aa}}{2}, \\quad q_a = 1 - p_A'),
      row('Ngẫu phối', 'hw', 'p^2\\,AA : 2pq\\,Aa : q^2\\,aa'),
      row('Tự thụ phấn n thế hệ', 'tu', 'y_n = \\dfrac{y_0}{2^n}, \\quad x_n = x_0 + \\dfrac{y_0 - y_n}{2}'),
      row('Kiểu gene aa không để lại con, ngẫu phối', 'cl', 'q_n = \\dfrac{q_0}{1 + n\\,q_0}'),
      row('Nhóm máu', 'abo', 'A = p^2 + 2pr, \\quad B = q^2 + 2qr, \\quad AB = 2pq, \\quad O = r^2'),
    ],
    terms: {
      p: ft('Tần số allele', 'Cá thể dị hợp mang một nửa allele trội, một nửa allele lặn.', []),
      hw: ft('Cân bằng Hardy – Weinberg', 'Chỉ cần một thế hệ ngẫu phối là quần thể đạt cấu trúc này, nếu không có tác động khác.', []),
      tu: ft('Tự thụ phấn', 'Dị hợp giảm một nửa sau mỗi thế hệ, tần số allele không đổi.', []),
      cl: ft('Chọn lọc chống allele lặn', 'Chọn lọc chỉ loại được allele lặn khi nó ở trong cơ thể đồng hợp.', []),
      abo: ft('Ba allele', 'p, q, r là tần số các allele quy định nhóm A, nhóm B và nhóm O.', []),
    },
    marks: {},
  },
  DRAWN_POLY: {
    intro: 'Nhiễm sắc thể tương đồng nhiều hơn hai chiếc thì phải liệt kê mọi cách rút vào giao tử rồi mới gộp loại.',
    lines: [
      row('Thể tứ bội, giao tử lưỡng bội', 'tu', '\\text{số cách rút} = C_4^2'),
      row('Thể ba', 'ba', '\\text{giao tử } n \\text{ và giao tử } n + 1'),
      row('Đời con toàn allele lặn', 'lan', 'P = P(\\text{giao tử mẹ toàn lặn}) \\times P(\\text{giao tử bố toàn lặn})'),
    ],
    terms: {
      tu: ft('Rút hai trong bốn', 'Mỗi cách rút hai nhiễm sắc thể đều dễ xảy ra như nhau, loại giao tử có nhiều cách rút hơn thì nhiều hơn.', []),
      ba: ft('Chia ba chiếc cho hai cực', 'Một cực nhận một chiếc, cực kia nhận hai chiếc.', []),
      lan: ft('Kiểu hình lặn', 'Chỉ cần có một allele trội là cây đã mang tính trạng trội.', []),
    },
    marks: {},
  },
  DRAWN_KIDS: {
    intro: 'Mỗi lần sinh là một phép thử mới, kết quả không phụ thuộc các lần sinh trước.',
    lines: [
      row('Đúng k con trong n con có đặc điểm đang xét', 'nk', 'P = C_n^k\\,p^k\\,(1 - p)^{n - k}'),
      row('Ít nhất một con', 'it', 'P = 1 - (1 - p)^n'),
      row('Con trai hoặc con gái ở mỗi lần sinh', 'gt', 'p = \\tfrac12'),
    ],
    terms: {
      nk: ft('Phải kể mọi thứ tự sinh', 'Hệ số tổ hợp đếm số thứ tự sinh thỏa mãn; p là xác suất ở một lần sinh, tìm từ phép lai của bố mẹ.', []),
      it: ft('Tính phần ngược lại', 'Ngược với có ít nhất một là không có con nào.', []),
      gt: ft('Giới tính', 'Tinh trùng mang X và mang Y nhiều như nhau.', []),
    },
    marks: {},
  },
  DRAWN_DNA: {
    intro: 'Hai mạch bổ sung nhau nên biết tổng số và một loại nucleotide là suy ra được các loại còn lại.',
    lines: [
      row('Số nucleotide từng loại', 'nu', 'A = T, \\quad G = C, \\quad N = 2A + 2G'),
      row('Chiều dài gene', 'L', 'L = \\dfrac{N}{2} \\times 3{,}4\\ \\text{Å}'),
      row('Số liên kết hydrogen', 'H', 'H = 2A + 3G'),
      row('Số chu kì xoắn', 'C', 'C = \\dfrac{N}{20}'),
    ],
    terms: {
      nu: ft('Nguyên tắc bổ sung', 'A đối diện T, G đối diện C nên A cộng G bằng một nửa số nucleotide.', []),
      L: ft('Chiều dài', 'Tính theo một mạch: số cặp nhân với bề dày một cặp.', []),
      H: ft('Liên kết hydrogen', 'Cặp A-T có hai liên kết, cặp G-C có ba liên kết. Thay một cặp thì xét cặp cũ mất gì, cặp mới thêm gì.', []),
      C: ft('Chu kì xoắn', 'Mỗi vòng xoắn có mười cặp nucleotide.', []),
    },
    marks: {},
  },
  DRAWN_DOUBLE: {
    intro: 'Mỗi lần nhân đôi hay nguyên phân, số lượng gấp đôi lần trước.',
    lines: [
      row('Sau k lần, từ một phân tử hoặc một tế bào', 'k', '2^k'),
      row('Số nucleotide môi trường cung cấp', 'mt', 'N_{mt} = N\\,(2^k - 1)'),
      row('Số phân tử còn mang mạch ban đầu', 'cu', '\\text{bằng số mạch ban đầu}'),
      row('Số nhiễm sắc thể môi trường cung cấp khi nguyên phân', 'nst', '2n\\,(2^k - 1)'),
    ],
    terms: {
      k: ft('Lũy thừa của hai', 'Gấp đôi liên tiếp là nhân với hai nhiều lần, không phải cộng thêm hai.', []),
      mt: ft('Phần lấy từ môi trường', 'Tổng số ở mọi phân tử con trừ đi phần của phân tử ban đầu.', []),
      cu: ft('Bán bảo toàn', 'Hai mạch ban đầu không bị cắt nhỏ, mỗi mạch nằm trong một phân tử con.', []),
      nst: ft('Nguyên phân', 'Mỗi tế bào con giữ nguyên bộ nhiễm sắc thể như tế bào mẹ.', []),
    },
    marks: {},
  },
  DRAWN_NONDIS: {
    intro: 'Một cặp nhiễm sắc thể không tách nhau khi giảm phân làm giao tử thừa hoặc thiếu một chiếc.',
    lines: [
      row('Giao tử bất thường', 'gt', 'n + 1 \\text{ và } n - 1'),
      row('Hợp tử khi gặp giao tử bình thường', 'ht', '2n + 1 \\text{ (thể ba)}, \\quad 2n - 1 \\text{ (thể một)}'),
    ],
    terms: {
      gt: ft('Giao tử thừa, thiếu', 'Bên nào giữ cả hai chiếc thì thừa, bên còn lại thiếu.', []),
      ht: ft('Lệch bội', 'Chỉ một cặp bị đổi số lượng, các cặp khác vẫn đủ hai chiếc.', []),
    },
    marks: {},
  },
};
