import type {GeoScene} from '../utils/geometryProblem';
import type {GeoHeard} from '../utils/voice/geoSpeech';

export type Case = [setup: string[], say: string, check: (h: GeoHeard | null, base: GeoScene) => boolean];

const TRI = 'cho tam giác ABC';
const RIGHT = 'cho tam giác ABC vuông tại A AB bằng 3 AC bằng 4';
const SQ = 'cho hình vuông ABCD';
const CHOP = 'cho hình chóp S.ABCD đáy là hình vuông SA vuông góc với đáy';
type V = readonly number[];
const d = (a: V, b: V) => Math.hypot(...a.map((x, i) => x - b[i]));
const dot = (s: GeoScene, a: string, b: string, c: string) => {
  const [p, q, r] = [a, b, c].map((n) => s.pts[n]);
  return p.reduce((t, x, i) => t + (x - q[i]) * (r[i] - q[i]), 0) / d(p, q) / d(r, q);
};
const isMid = (s: GeoScene | undefined, m: string, a: string, b: string) => !!s?.pts[m] && d(s.pts[m], s.pts[a].map((x, i) => (x + s.pts[b][i]) / 2)) < 1e-6;
const has = (s: GeoScene | undefined, a: string, b: string) => !!s && [...s.edges, ...s.aux].some((e) => (e[0] === a && e[1] === b) || (e[0] === b && e[1] === a));
const perp = (s: GeoScene | undefined, at: string, a: string, b: string) => !!s?.pts[at] && Math.abs(dot(s, a, at, b)) < 1e-6;
const equi = (s: GeoScene | undefined) => !!s && Math.abs(d(s.pts.A, s.pts.B) - d(s.pts.B, s.pts.C)) < 1e-6 && Math.abs(d(s.pts.A, s.pts.B) - d(s.pts.A, s.pts.C)) < 1e-6;
const ratio = (s: GeoScene | undefined, a: string, b: string, c: string, e: string, r: number) => !!s && Math.abs(d(s.pts[a], s.pts[b]) / d(s.pts[c], s.pts[e]) - r) < 1e-3;
const untouched = (h: GeoHeard | null) => h === null;
const q = (setup: string[], say: string): Case => [setup, say, untouched];

export const CASES: Record<string, Case[]> = {
  'tự sửa': [
    [[TRI, 'M là trung điểm AB'], 'không phải điểm M mà là điểm N', (h) => isMid(h?.scene, 'N', 'A', 'B') && !h!.scene.pts.M],
    [[TRI, 'M là trung điểm AB'], 'đổi tên M thành N', (h) => isMid(h?.scene, 'N', 'A', 'B') && !h!.scene.pts.M],
    [[TRI, 'M là trung điểm AB'], 'sửa M thành N đi', (h) => isMid(h?.scene, 'N', 'A', 'B') && !h!.scene.pts.M],
    [[TRI, 'M là trung điểm AB'], 'à nhầm trung điểm BC cơ', (h) => isMid(h?.scene, 'M', 'B', 'C')],
    [[TRI, 'M là trung điểm AB'], 'không phải trung điểm AB mà là trung điểm AC', (h) => isMid(h?.scene, 'M', 'A', 'C')],
    [[TRI, 'M là trung điểm AB', 'nối M với C'], 'M là trung điểm của BC chứ không phải AB', (h) => isMid(h?.scene, 'M', 'B', 'C') && has(h!.scene, 'M', 'C')],
    [[RIGHT], 'sai rồi vuông tại B', (h) => perp(h?.scene, 'B', 'A', 'C')],
    [['cho tam giác ABC vuông tại A'], 'không phải vuông tại A vuông tại C cơ', (h) => perp(h?.scene, 'C', 'A', 'B')],
    [[RIGHT, 'M là trung điểm AB'], 'AB bằng 5 chứ không phải 3', (h) => ratio(h?.scene, 'A', 'B', 'A', 'C', 5 / 4) && isMid(h!.scene, 'M', 'A', 'B')],
    [[RIGHT, 'kẻ đường cao AH'], 'đổi AB thành 5', (h) => ratio(h?.scene, 'A', 'B', 'A', 'C', 5 / 4) && perp(h!.scene, 'H', 'A', 'B') === true],
    [[RIGHT], 'à không AC bằng 6', (h) => ratio(h?.scene, 'A', 'B', 'A', 'C', 3 / 6)],
    [[RIGHT], 'không phải 3 mà là 6', (h) => ratio(h?.scene, 'A', 'B', 'A', 'C', 6 / 4)],
    [[TRI, 'kẻ đường cao AH', 'M là trung điểm AB'], 'bỏ đường cao đi', (h) => !!h?.scene.pts.M && !h.scene.pts.H],
    [[TRI, 'M là trung điểm AB'], 'xóa điểm M', (h) => !!h && !h.scene.pts.M && !!h.scene.pts.A],
    [[TRI, 'M là trung điểm AB'], 'bỏ cái vừa vẽ', (h) => h?.act?.do === 'undo'],
    [[TRI, 'M là trung điểm AB'], 'thôi bỏ cái vừa rồi đi', (h) => h?.act?.do === 'undo'],
    [[TRI, 'M là trung điểm AB'], 'sai rồi quay lại như cũ', (h) => h?.act?.do === 'undo'],
    [[TRI, 'M là trung điểm AB', 'nối M với C'], 'vẽ lại từ đầu', (h) => !!h && !h.scene.pts.M && !!h.scene.pts.C],
    [['cho tam giác ABC cân tại A', 'M là trung điểm BC'], 'không phải tam giác cân tam giác đều', (h) => equi(h?.scene) && isMid(h!.scene, 'M', 'B', 'C')],
    [['cho tam giác ABC cân tại A'], 'à nhầm tam giác đều cơ', (h) => equi(h?.scene)],
    [[TRI, 'nối A với M'.replace('nối A với M', 'M là trung điểm BC'), 'nối A với M'], 'bỏ đoạn AM đi', (h) => !!h && !has(h.scene, 'A', 'M') && !!h.scene.pts.M],
    [[SQ, 'nối A với C'], 'không phải A C mà là B D', (h) => has(h?.scene, 'B', 'D') && !has(h!.scene, 'A', 'C')],
    [[SQ, 'M là trung điểm AB', 'nối M với C'], 'nhầm rồi nối M với D cơ', (h) => has(h?.scene, 'M', 'D') && !has(h!.scene, 'M', 'C')],
    [[TRI, 'kẻ đường cao từ A'], 'ý tôi là đường cao từ B', (h) => !!h && h.done.length + (h.scene.aux.length ? 1 : 0) > 0 && h.scene.aux.some((e) => e.includes('B')) && !h.scene.aux.some((e) => e.includes('A'))],
    [[TRI, 'kẻ đường cao AH'], 'sửa đường cao thành trung tuyến', (h) => isMid(h?.scene, 'H', 'B', 'C')],
  ],
  'nghe nhầm tên': [
    [[TRI, 'M là trung điểm AB'], 'nối N với C', (h) => has(h?.scene, 'M', 'C')],
    [[TRI], 'M là trung điểm AP', (h) => isMid(h?.scene, 'M', 'A', 'B')],
    [[SQ], 'nối T với B', (h) => has(h?.scene, 'B', 'D')],
    [[SQ], 'nối a với đê', (h) => has(h?.scene, 'A', 'D')],
    [[TRI], 'M là trung điểm a bê', (h) => isMid(h?.scene, 'M', 'A', 'B')],
    [[TRI], 'M là trung điểm ab', (h) => isMid(h?.scene, 'M', 'A', 'B')],
    [[TRI], 'mờ là trung điểm bờ xê', (h) => isMid(h?.scene, 'M', 'B', 'C')],
    [[SQ], 'nối bê đê', (h) => has(h?.scene, 'B', 'D')],
    [[SQ], 'nối đ với bê', (h) => has(h?.scene, 'B', 'D')],
    [[TRI], 'kẻ đường cao từ a', (h) => !!h && h.scene.aux.length > 0],
    [['cho hình lăng trụ tam giác ABC.A\'B\'C\''], 'nối a với bê phẩy', (h) => has(h?.scene, 'A', "B'")],
    [[TRI], 'xóa điểm P', (h) => !!h && h.missed.length > 0 && !!h.scene.pts.B],
    [[TRI, 'M là trung điểm AB'], 'xóa điểm N', (h) => !!h && !h.scene.pts.M],
  ],
  'lệnh có lời đệm': [
    [[TRI, 'M là trung điểm AB'], 'nào bây giờ nối giúp cô M với C cái nhé', (h) => has(h?.scene, 'M', 'C')],
    [[TRI, 'M là trung điểm AB'], 'ừm nối M với C đi em', (h) => has(h?.scene, 'M', 'C')],
    [[TRI, 'M là trung điểm AB'], 'thử nối M với C xem nào', (h) => has(h?.scene, 'M', 'C')],
    [[TRI], 'bây giờ kẻ cho thầy cái đường cao từ A xuống nhá', (h) => !!h && h.scene.aux.length > 0],
    [[TRI], 'cho hình to lên một tí đi', (h) => h?.act?.do === 'zoom'],
    [[TRI], 'phóng to hình lên giúp cô', (h) => h?.act?.do === 'zoom'],
    [[CHOP], 'xoay cái hình này sang trái một chút nhé', (h) => h?.act?.do === 'turn'],
    [[TRI], 'dời hình sang phải giùm cái', (h) => h?.act?.do === 'move'],
    [[TRI], 'đẩy nó qua bên phải xíu', (h) => h?.act?.do === 'move'],
    [[SQ], 'nối hộ mình A với C coi', (h) => has(h?.scene, 'A', 'C')],
    [[SQ], 'rồi ha nối A với C luôn hỉ', (h) => has(h?.scene, 'A', 'C')],
    [[CHOP], 'quay hình ni qua phải chút xíu', (h) => h?.act?.do === 'turn'],
  ],
  'chưa hiểu phải nêu mẫu': [
    [[TRI], 'nối A với chỗ đó đó', (h) => !!h && h.missed.some((x) => /Thử nói:/.test(x))],
    [[TRI], 'kẻ cái đường lằng nhằng qua A', (h) => !!h && h.missed.some((x) => /Thử nói:/.test(x))],
    [[TRI], 'vẽ thêm cái chi đó ở cạnh BC', (h) => !!h && h.missed.some((x) => /Thử nói:/.test(x))],
  ],
  'không phản ứng': [
    q([TRI], 'sai rồi các em ơi làm lại bài đi'),
    q([TRI], 'à nhầm hôm qua cô giao bài trang 20'),
    q([TRI], 'không phải thế đâu các em'),
    q([RIGHT], 'bạn nào làm ra 5 chứ không phải 3 thì giơ tay'),
    q([TRI, 'M là trung điểm AB'], 'các em nhìn lên bảng điểm M ở đâu'),
    q([TRI], 'trật tự nào bạn Nam ngồi xuống'),
    q([TRI], 'hôm nay chúng ta học bài tam giác bằng nhau'),
    q([TRI], 'các em chép đề vào vở'),
    q([TRI], 'tam giác này có ba cạnh ba góc'),
    q([SQ], 'đường chéo của hình vuông thì bằng nhau và vuông góc với nhau'),
    q([TRI], 'ai xung phong lên bảng kẻ cho cô'),
    q([TRI], 'sửa bài tập về nhà nào'),
    q([TRI], 'bỏ sách giáo khoa ra'),
    q([TRI], 'đổi chỗ cho bạn bên cạnh'),
    q([TRI], 'em nào nhầm thì sửa lại nhé'),
    q([RIGHT], 'cô nói lại là 3 bình phương cộng 4 bình phương'),
  ],

  // bộ viết sau khi sửa xong, chưa nhìn khi sửa: số đo lần chấm đầu
  'mới: sửa': [
    [[TRI, 'N là trung điểm AC'], 'không phải N mà là K', (h) => isMid(h?.scene, 'K', 'A', 'C') && !h!.scene.pts.N],
    [[TRI, 'M là trung điểm AB'], 'nhầm rồi trung điểm AC cơ', (h) => isMid(h?.scene, 'M', 'A', 'C')],
    [[TRI, 'M là trung điểm AB'], 'à không phải là trung điểm BC', (h) => isMid(h?.scene, 'M', 'B', 'C')],
    [[RIGHT], 'AC bằng 8 chứ không phải 4', (h) => ratio(h?.scene, 'A', 'B', 'A', 'C', 3 / 8)],
    [[RIGHT], 'sửa lại AB bằng 6', (h) => ratio(h?.scene, 'A', 'B', 'A', 'C', 6 / 4)],
    [[RIGHT], 'thay 4 bằng 5', (h) => ratio(h?.scene, 'A', 'B', 'A', 'C', 3 / 5)],
    [[RIGHT], 'à nhầm AB bằng 8 cơ', (h) => ratio(h?.scene, 'A', 'B', 'A', 'C', 2)],
    [[TRI, 'M là trung điểm AB', 'nối M với C'], 'xóa đoạn MC đi', (h) => !!h && !has(h.scene, 'M', 'C')],
    [[TRI, 'kẻ trung tuyến AM'], 'bỏ trung tuyến đi', (h) => !!h && !h.scene.pts.M],
    [[TRI, 'kẻ trung tuyến AM'], 'không phải trung tuyến mà là đường cao', (h) => perp(h?.scene, 'M', 'A', 'B')],
    [[TRI, 'M là trung điểm AB'], 'ôi sai rồi bỏ cái vừa vẽ đi em', (h) => h?.act?.do === 'undo'],
    [[TRI, 'M là trung điểm AB'], 'làm lại từ đầu', (h) => !!h && !h.scene.pts.M && !!h.scene.pts.A],
    [['cho tam giác ABC đều'], 'không phải tam giác đều mà là tam giác cân tại A', (h) => !!h && !equi(h.scene) && Math.abs(d(h.scene.pts.A, h.scene.pts.B) - d(h.scene.pts.A, h.scene.pts.C)) < 1e-6],
    [['cho hình chữ nhật ABCD'], 'à nhầm hình vuông cơ', (h) => !!h && Math.abs(d(h.scene.pts.A, h.scene.pts.B) - d(h.scene.pts.B, h.scene.pts.C)) < 1e-6],
    [[CHOP, 'M là trung điểm SB'], 'M là trung điểm SC chứ không phải SB', (h) => isMid(h?.scene, 'M', 'S', 'C')],
    [[SQ, 'nối A với C'], 'sai rồi nối B với D', (h) => has(h?.scene, 'B', 'D') && !has(h!.scene, 'A', 'C')],
    [[TRI, 'M là trung điểm AB'], 'đổi điểm M thành điểm I', (h) => isMid(h?.scene, 'I', 'A', 'B')],
    [[TRI, 'M là trung điểm AB'], 'ý cô là N chứ không phải M', (h) => isMid(h?.scene, 'N', 'A', 'B')],
  ],
  'sau bước tự sửa của điều phối': [
    [[RIGHT], 'AB bằng 5', (h) => ratio(h?.scene, 'A', 'B', 'A', 'C', 5 / 4)],
    [[RIGHT], 'AC bằng 8', (h) => ratio(h?.scene, 'A', 'B', 'A', 'C', 3 / 8)],
  ],
  'mới: tên, lời đệm, chưa hiểu': [
    [[TRI, 'N là trung điểm AB'], 'nối M với C', (h) => has(h?.scene, 'N', 'C')],
    [[SQ], 'nối a xê', (h) => has(h?.scene, 'A', 'C')],
    [[SQ], 'M là trung điểm cê đê', (h) => isMid(h?.scene, 'M', 'C', 'D')],
    [[TRI], 'em ơi nối giùm thầy trung điểm AB với C', (h) => !!h && h.scene.aux.length > 0],
    [[TRI], 'ờ kẻ hộ cô đường trung tuyến từ B cái', (h) => !!h && h.scene.aux.length > 0],
    [[TRI], 'thu nhỏ hình lại một chút nhé', (h) => h?.act?.do === 'zoom'],
    [[CHOP], 'nào xoay hình sang phải coi', (h) => h?.act?.do === 'turn'],
    [[SQ], 'dịch cái hình xuống dưới tí nha', (h) => h?.act?.do === 'move'],
    [[SQ], 'nối A với cái điểm kia kìa', (h) => !!h && h.missed.some((x) => /Thử nói:/.test(x))],
    [[TRI], 'vẽ cái gì đó từ B xuống dưới ấy', (h) => !!h && h.missed.some((x) => /Thử nói:/.test(x))],
  ],
  'mới: không phản ứng': [
    q([TRI], 'sai rồi em ngồi xuống đi'),
    q([TRI], 'không phải bạn mà là tổ 2 trực nhật'),
    q([TRI], 'à nhầm tiết này là tiết toán'),
    q([TRI, 'M là trung điểm AB'], 'bạn nào cho cô biết M là gì'),
    q([RIGHT], 'đổi vở cho nhau chấm bài'),
    q([RIGHT], 'thay vì tính AB các em tính BC trước'),
    q([SQ], 'xóa bảng giúp cô cái nào'),
    q([SQ], 'làm lại bài này vào vở'),
    q([SQ], 'các em quay lại nhìn cô này'),
    q([TRI], 'ý cô là các em phải đọc kĩ đề'),
    q([TRI], 'không được nói chuyện riêng nữa'),
    q([TRI], 'nhầm chỗ nào thì gạch đi viết lại'),
  ],
};
