import type {AnatomyData, AnatomyPart, AtlasSpec} from './types';

/**
 * TẬP BẢN ĐỒ GIẢI PHẪU 3D (bộ xương, não, hệ cơ, cơ thể người…): mỗi mô hình là một preset họ ANATOMY_FLOW có thêm `atlas`.
 * Hình 2D dự phòng KHÔNG viết tay: đường bao từng bộ phận lấy từ tệp JSON do kịch bản Blender ghi (`tools/lab-models/body_kit.py`,
 * bao lồi hình chiếu mặt trước / mặt bên), nên bản 2D luôn khớp mô hình 3D.
 */
export type Outline = Record<string, {hulls: number[][][]; c: number[]; box: number[][]}>;
/** một bộ phận: [id (= hậu tố tên nút GLB), tên ngắn, mô tả, các dòng số liệu] */
export type AtlasRow = [id: string, label: string, body: string, facts?: [string, string][]];
export interface AtlasGroup {
  id: string;
  label: string;
  fill: string;
  stroke: string;
  rows: AtlasRow[];
}
export interface AtlasFrame {
  viewBox: [number, number];
  /** px trên một đơn vị mô hình; gốc (ox, oy) là chỗ điểm (0, 0) của hình chiếu */
  scale: number;
  ox: number;
  oy: number;
}

const r1 = (v: number) => Math.round(v * 10) / 10;

export function atlasData(outline: Outline, groups: AtlasGroup[], spec: Omit<AtlasSpec, 'groups'>, frame: AtlasFrame, extra: Pick<AnatomyData, 'tour' | 'note'> = {}): AnatomyData {
  const X = (x: number) => r1(frame.ox + x * frame.scale);
  const Y = (y: number) => r1(frame.oy - y * frame.scale);
  const parts: AnatomyPart[] = [];
  for (const g of groups) {
    for (const [id, label, body, facts] of g.rows) {
      const o = outline[id];
      const d = o ? o.hulls.filter((h) => h.length >= 3).map((h) => `M${h.map(([x, y]) => `${X(x)} ${Y(y)}`).join(' L')} Z`).join(' ') : '';
      // bộ phận không có trong tệp đường bao (mô hình chưa dựng lại) vẫn có một chấm để bản 2D không vỡ
      parts.push({id, label, d: d || `M${X(0) - 3} ${Y(0)} a3 3 0 1 0 6 0 a3 3 0 1 0 -6 0 Z`, fill: g.fill, stroke: g.stroke, strokeWidth: 1, labelAt: o ? [Math.min(frame.viewBox[0] - 96, X(o.box[1][o.hulls.length > 1 ? 0 : 0]) + 6), Y(o.c[1]) + 4] : [X(0), Y(0)], title: label, body, facts});
    }
  }
  return {viewBox: frame.viewBox, parts, atlas: {...spec, groups: groups.map((g) => ({id: g.id, label: g.label, ids: g.rows.map((r) => r[0])}))}, ...extra};
}

const BONE = {fill: '#EDE3CB', stroke: '#8C7B5A'};

export const SKELETON_GROUPS: AtlasGroup[] = [
  {
    id: 'skull', label: 'Xương đầu', ...BONE,
    rows: [
      ['frontal', 'Xương trán', 'Tạo nên trán và trần hai hốc mắt, che phía trước thùy trán của não. Nối với hai xương đỉnh bằng đường khớp vành (khớp bất động).', [['Số lượng', '1'], ['Loại khớp', 'Bất động (đường khớp răng cưa)']]],
      ['parietal', 'Xương đỉnh', 'Hai xương dẹt lớn tạo nên vòm và hai bên hộp sọ. Hai xương gặp nhau ở đường khớp dọc giữa đỉnh đầu.', [['Số lượng', '2'], ['Vai trò', 'Bảo vệ não']]],
      ['occipital', 'Xương chẩm', 'Tạo nên phía sau và đáy hộp sọ. Có lỗ chẩm lớn để tủy sống nối với não; hai lồi cầu chẩm khớp với đốt sống cổ thứ nhất (đốt đội), nhờ đó đầu gật được.', [['Số lượng', '1'], ['Chi tiết', 'Lỗ chẩm, lồi cầu chẩm']]],
      ['temporal', 'Xương thái dương', 'Nằm hai bên đầu, quanh tai. Bên trong chứa tai giữa và tai trong (ba xương con, ốc tai, ống bán khuyên); phía dưới có ổ khớp cho xương hàm dưới.', [['Số lượng', '2'], ['Chứa', 'Cơ quan thính giác và thăng bằng']]],
      ['sphenoid', 'Xương bướm', 'Xương hình con bướm nằm ở nền sọ, nối với hầu hết các xương sọ khác; ở thái dương chỉ lộ ra một cánh nhỏ. Hố yên của xương bướm là chỗ nằm của tuyến yên.', [['Số lượng', '1'], ['Chi tiết', 'Hố yên chứa tuyến yên']]],
      ['zygomatic', 'Xương gò má', 'Tạo nên gò má và thành ngoài hốc mắt; cung gò má là chỗ bám của cơ nhai.', [['Số lượng', '2']]],
      ['nasal', 'Xương mũi', 'Hai xương nhỏ tạo nên sống mũi; phần còn lại của mũi ngoài là sụn nên không còn trên bộ xương.', [['Số lượng', '2']]],
      ['maxilla', 'Xương hàm trên', 'Mang hàm răng trên, tạo nên sàn hốc mắt, thành hốc mũi và vòm miệng cứng. Hai xương hàm trên dính liền với sọ, không cử động.', [['Số lượng', '2'], ['Mang', '16 răng hàm trên']]],
      ['mandible', 'Xương hàm dưới', 'Xương DUY NHẤT của sọ cử động được: khớp với xương thái dương (khớp thái dương – hàm) để nhai, nói. Mang hàm răng dưới.', [['Số lượng', '1'], ['Loại khớp', 'Động'], ['Mang', '16 răng hàm dưới']]],
      ['teeth', 'Răng', 'Người trưởng thành có 32 răng: mỗi nửa hàm 2 răng cửa (cắt), 1 răng nanh (xé), 2 răng tiền hàm và 3 răng hàm (nghiền). Men răng là mô cứng nhất cơ thể.', [['Răng sữa', '20'], ['Răng vĩnh viễn', '32'], ['Lớp ngoài', 'Men răng']]],
    ],
  },
  {
    id: 'spine', label: 'Cột sống', ...BONE,
    rows: [
      ['cervical', 'Đốt sống cổ (C1–C7)', '7 đốt sống nhỏ, linh hoạt nhất. Đốt đội (C1) đỡ hộp sọ cho đầu gật; đốt trục (C2) có mỏm răng làm trục cho đầu quay. Đoạn cổ cong ưỡn ra trước.', [['Số đốt', '7'], ['Đoạn cong', 'Ưỡn ra trước']]],
      ['thoracic', 'Đốt sống ngực (T1–T12)', '12 đốt sống, mỗi đốt khớp với một đôi xương sườn; mỏm gai dài chúc xuống. Đoạn ngực cong lồi ra sau.', [['Số đốt', '12'], ['Khớp với', '12 đôi xương sườn']]],
      ['lumbar', 'Đốt sống thắt lưng (L1–L5)', '5 đốt sống to và khỏe nhất vì chịu gần hết trọng lượng nửa thân trên. Đoạn thắt lưng cong ưỡn ra trước; ngồi sai tư thế lâu dễ đau và thoát vị đĩa đệm ở đây.', [['Số đốt', '5'], ['Đặc điểm', 'Thân đốt to nhất']]],
      ['disc', 'Đĩa đệm (đĩa gian đốt)', 'Đĩa sụn sợi nằm giữa hai thân đốt sống: vòng sợi bên ngoài, nhân nhầy bên trong. Đĩa đệm giảm chấn động và cho cột sống cúi, ngửa, xoay. Cột sống là khớp bán động.', [['Loại khớp', 'Bán động'], ['Cấu tạo', 'Vòng sợi + nhân nhầy']]],
      ['sacrum', 'Xương cùng', '5 đốt sống cùng dính liền thành một khối hình tam giác, khớp với hai xương chậu tạo thành khung chậu vững chắc truyền trọng lượng xuống hai chân.', [['Số đốt', '5 (dính liền)']]],
      ['coccyx', 'Xương cụt', '4–5 đốt nhỏ dính nhau ở tận cùng cột sống: di tích của đuôi ở tổ tiên động vật có xương sống, là một cơ quan thoái hóa.', [['Số đốt', '4–5 (dính liền)'], ['Ý nghĩa tiến hóa', 'Cơ quan thoái hóa']]],
    ],
  },
  {
    id: 'thorax', label: 'Lồng ngực', ...BONE,
    rows: [
      ['sternum', 'Xương ức', 'Xương dẹt ở giữa ngực gồm cán ức, thân ức và mũi ức. Trong xương ức có tủy đỏ tạo máu. Khi ép tim ngoài lồng ngực, đặt tay ở nửa dưới xương ức.', [['Ba phần', 'Cán, thân, mũi ức'], ['Chứa', 'Tủy đỏ tạo máu']]],
      ['ribs_true', 'Xương sườn thật (đôi 1–7)', '7 đôi sườn trên, mỗi xương nối TRỰC TIẾP với xương ức bằng một sụn sườn riêng. Khi hít vào, cơ liên sườn ngoài co nâng các xương sườn lên, lồng ngực nở ra.', [['Số đôi', '7'], ['Nối với xương ức', 'Trực tiếp qua sụn sườn']]],
      ['ribs_false', 'Xương sườn giả (đôi 8–10)', '3 đôi sườn có sụn không tới xương ức mà bám vào sụn của xương sườn phía trên, tạo thành bờ sườn.', [['Số đôi', '3'], ['Nối với xương ức', 'Gián tiếp']]],
      ['ribs_floating', 'Xương sườn cụt (đôi 11–12)', '2 đôi sườn ngắn, đầu trước tự do trong thành bụng, không nối với xương ức. Chúng che phía sau hai quả thận.', [['Số đôi', '2'], ['Đầu trước', 'Tự do']]],
      ['cartilage', 'Sụn sườn', 'Các thanh sụn trong nối xương sườn với xương ức. Sụn đàn hồi nên lồng ngực co giãn được theo nhịp thở và chịu được va đập.', [['Loại mô', 'Sụn trong'], ['Vai trò', 'Đàn hồi khi thở']]],
    ],
  },
  {
    id: 'arm', label: 'Xương chi trên', ...BONE,
    rows: [
      ['clavicle', 'Xương đòn', 'Xương dài cong hình chữ S nối xương ức với xương bả vai, chống đỡ cho vai dang rộng. Là xương hay gãy nhất khi ngã chống tay.', [['Số lượng', '2'], ['Thuộc', 'Đai vai']]],
      ['scapula', 'Xương bả vai', 'Xương dẹt hình tam giác áp vào mặt sau lồng ngực. Ổ chảo của nó khớp với chỏm xương cánh tay tạo thành khớp vai, khớp linh hoạt nhất cơ thể.', [['Số lượng', '2'], ['Khớp vai', 'Khớp động (chỏm – ổ chảo)']]],
      ['humerus', 'Xương cánh tay', 'Xương dài của cánh tay: đầu trên có chỏm cầu khớp với xương bả vai, đầu dưới khớp với xương trụ và xương quay ở khuỷu. Thân xương rỗng chứa tủy.', [['Loại xương', 'Xương dài'], ['Dài khoảng', '30–33 cm']]],
      ['ulna', 'Xương trụ', 'Xương cẳng tay ở phía ngón út. Mỏm khuỷu của nó là chỗ nhô ở khuỷu tay; khớp khuỷu chỉ gập – duỗi theo một chiều (khớp bản lề).', [['Vị trí', 'Phía ngón út'], ['Khớp khuỷu', 'Khớp bản lề']]],
      ['radius', 'Xương quay', 'Xương cẳng tay ở phía ngón cái. Xương quay xoay quanh xương trụ khi ta sấp, ngửa bàn tay; bắt mạch cổ tay là bắt động mạch chạy trên đầu dưới xương quay.', [['Vị trí', 'Phía ngón cái'], ['Cử động', 'Sấp – ngửa bàn tay']]],
      ['carpals', 'Xương cổ tay', '8 xương ngắn xếp hai hàng, trượt nhẹ lên nhau nên cổ tay vừa linh hoạt vừa chịu lực tốt.', [['Số xương mỗi tay', '8'], ['Loại xương', 'Xương ngắn']]],
      ['metacarpals', 'Xương bàn tay', '5 xương đốt bàn tạo nên lòng bàn tay. Đốt bàn ngón cái khớp kiểu yên ngựa nên ngón cái đối diện được với bốn ngón kia: đặc điểm giúp người cầm nắm và lao động.', [['Số xương mỗi tay', '5'], ['Đặc điểm', 'Ngón cái đối diện các ngón']]],
      ['phalanges_hand', 'Xương đốt ngón tay', 'Mỗi ngón có 3 đốt, riêng ngón cái có 2 đốt: 14 đốt mỗi bàn tay. Các khớp đốt ngón là khớp bản lề.', [['Số đốt mỗi tay', '14'], ['Ngón cái', '2 đốt']]],
    ],
  },
  {
    id: 'leg', label: 'Xương chi dưới', ...BONE,
    rows: [
      ['hip', 'Xương chậu', 'Mỗi xương chậu do ba xương cánh chậu, xương ngồi và xương mu dính lại. Hai xương chậu cùng xương cùng tạo thành khung chậu đỡ nội tạng; ổ cối sâu khớp với chỏm xương đùi. Khung chậu nữ rộng và nông hơn nam.', [['Gồm', 'Cánh chậu, ngồi, mu'], ['Thuộc', 'Đai hông']]],
      ['femur', 'Xương đùi', 'Xương dài, to và khỏe nhất cơ thể. Chỏm cầu khớp với ổ cối tạo khớp háng; cổ xương đùi là chỗ hay gãy ở người già loãng xương.', [['Dài khoảng', '43–48 cm (≈ 1/4 chiều cao)'], ['Đặc điểm', 'Xương dài nhất']]],
      ['patella', 'Xương bánh chè', 'Xương vừng lớn nhất, nằm trong gân cơ tứ đầu đùi ở trước khớp gối: bảo vệ khớp và làm tăng lực duỗi gối. Gõ vào gân dưới bánh chè gây phản xạ đầu gối.', [['Loại xương', 'Xương vừng'], ['Liên quan', 'Phản xạ đầu gối']]],
      ['tibia', 'Xương chày', 'Xương cẳng chân to ở phía trong, chịu gần hết trọng lượng cơ thể. Mặt trước nằm ngay dưới da (ống quyển); đầu dưới tạo mắt cá trong.', [['Vị trí', 'Phía trong cẳng chân'], ['Vai trò', 'Chịu lực chính']]],
      ['fibula', 'Xương mác', 'Xương mảnh ở phía ngoài cẳng chân, hầu như không chịu trọng lượng mà là chỗ bám của cơ; đầu dưới tạo mắt cá ngoài giữ vững khớp cổ chân.', [['Vị trí', 'Phía ngoài cẳng chân']]],
      ['tarsals', 'Xương cổ chân', '7 xương, trong đó xương gót to nhất chịu lực khi đứng và xương sên khớp với xương chày. Các xương xếp thành vòm bàn chân giúp giảm chấn động khi đi, chạy.', [['Số xương mỗi chân', '7'], ['Lớn nhất', 'Xương gót']]],
      ['metatarsals', 'Xương bàn chân', '5 xương đốt bàn cùng xương cổ chân tạo vòm bàn chân. Bàn chân hình vòm, xương gót phát triển là đặc điểm thích nghi với đứng thẳng và đi bằng hai chân.', [['Số xương mỗi chân', '5']]],
      ['phalanges_foot', 'Xương đốt ngón chân', '14 đốt mỗi bàn chân: ngón cái 2 đốt, các ngón khác 3 đốt. Ngón chân ngắn, ngón cái không đối diện các ngón khác (khác với bàn tay).', [['Số đốt mỗi chân', '14']]],
    ],
  },
];

const CORTEX = {fill: '#E3B8AA', stroke: '#8E5F58'};
const DEEP = {fill: '#EADCC8', stroke: '#8C7B5A'};

export const BRAIN_GROUPS: AtlasGroup[] = [
  {
    id: 'cerebrum', label: 'Đại não (vỏ não)', ...CORTEX,
    rows: [
      ['frontal', 'Thùy trán', 'Phần trước rãnh trung tâm. Điều khiển vận động có ý thức (vùng vận động), lập kế hoạch, ra quyết định, kiềm chế hành vi; vùng Broca (thường ở bán cầu trái) điều khiển việc nói.', [['Chức năng chính', 'Vận động, tư duy, ngôn ngữ nói'], ['Ranh giới', 'Trước rãnh trung tâm']]],
      ['parietal', 'Thùy đỉnh', 'Sau rãnh trung tâm. Nhận cảm giác từ da và cơ (đau, nóng lạnh, xúc giác, vị trí cơ thể), giúp định hướng trong không gian.', [['Chức năng chính', 'Cảm giác thân thể'], ['Ranh giới', 'Sau rãnh trung tâm']]],
      ['temporal', 'Thùy thái dương', 'Nằm dưới rãnh bên, ngang tai. Vùng thính giác, hiểu tiếng nói (vùng Wernicke); mặt trong có hồi hải mã liên quan trí nhớ.', [['Chức năng chính', 'Nghe, hiểu ngôn ngữ, trí nhớ']]],
      ['occipital', 'Thùy chẩm', 'Phía sau cùng của đại não. Vùng thị giác: xung thần kinh từ võng mạc theo dây thần kinh thị giác về đây mới thành hình ảnh; ngã đập gáy có thể "nổ đom đóm mắt".', [['Chức năng chính', 'Thị giác']]],
    ],
  },
  {
    id: 'inner', label: 'Não trung gian và cấu trúc giữa', ...DEEP,
    rows: [
      ['callosum', 'Thể chai', 'Bó khoảng 200 triệu sợi thần kinh (chất trắng) nối hai bán cầu đại não, cho hai bán cầu trao đổi thông tin. Chỉ thấy khi bổ dọc não.', [['Cấu tạo', 'Chất trắng'], ['Vai trò', 'Nối hai bán cầu']]],
      ['thalamus', 'Đồi thị', 'Trạm trung chuyển: hầu hết đường cảm giác (trừ khứu giác) đều dừng ở đồi thị trước khi lên vỏ não.', [['Thuộc', 'Não trung gian']]],
      ['hypothalamus', 'Vùng dưới đồi', 'Trung khu điều hòa thân nhiệt, đói no, khát, và điều khiển tuyến yên: cầu nối giữa hệ thần kinh và hệ nội tiết. Tiết ADH giữ nước cho cơ thể.', [['Thuộc', 'Não trung gian'], ['Điều hòa', 'Thân nhiệt, nước, nội tiết']]],
      ['pituitary', 'Tuyến yên', 'Tuyến nội tiết nhỏ bằng hạt đậu nằm trong hố yên của xương bướm, treo dưới vùng dưới đồi. Tiết hormone tăng trưởng (GH) và các hormone điều khiển tuyến giáp, tuyến trên thận, tuyến sinh dục.', [['Khối lượng', '≈ 0,5 g'], ['Hormone', 'GH, TSH, ACTH, FSH, LH…']]],
      ['pineal', 'Tuyến tùng', 'Tuyến nội tiết nhỏ tiết melatonin khi trời tối, điều hòa nhịp thức – ngủ.', [['Hormone', 'Melatonin']]],
    ],
  },
  {
    id: 'stem', label: 'Thân não, tiểu não, tủy sống', ...DEEP,
    rows: [
      ['midbrain', 'Não giữa', 'Phần trên của thân não: trung khu của phản xạ định hướng với ánh sáng, âm thanh (quay đầu, co đồng tử).', [['Thuộc', 'Thân não']]],
      ['pons', 'Cầu não', 'Phần phình giữa thân não, nối đại não với tiểu não và hành não; tham gia điều hòa nhịp thở.', [['Thuộc', 'Thân não']]],
      ['medulla', 'Hành não', 'Phần dưới cùng của thân não, nối với tủy sống. Chứa trung khu hô hấp và tim mạch: tổn thương hành não có thể chết ngay.', [['Thuộc', 'Thân não'], ['Trung khu', 'Hô hấp, tuần hoàn']]],
      ['cerebellum', 'Tiểu não', 'Nằm sau thân não, dưới thùy chẩm. Điều hòa, phối hợp các cử động phức tạp và giữ thăng bằng. Mặt cắt có hình "cây sống" của chất trắng.', [['Chức năng', 'Phối hợp vận động, thăng bằng'], ['Khi tổn thương', 'Đi loạng choạng, run tay']]],
      ['spinal', 'Tủy sống', 'Nằm trong ống xương sống, dài khoảng 45 cm, từ hành não tới đốt thắt lưng I–II. Trung khu của các phản xạ không điều kiện (rụt tay, đầu gối) và đường dẫn truyền giữa não với cơ thể; phát ra 31 đôi dây thần kinh tủy.', [['Dài khoảng', '45 cm'], ['Dây thần kinh tủy', '31 đôi']]],
    ],
  },
];

export const ORGAN_GROUPS: AtlasGroup[] = [
  {id: 'skin', label: 'Vỏ cơ thể (trong mờ)', fill: '#F3E3D3', stroke: '#C9A98C', rows: [['skin', 'Cơ thể', 'Hình dáng cơ thể để định vị các cơ quan bên trong. Tắt nhóm này để nhìn rõ nội tạng.']]},
  {
    id: 'nervous', label: 'Hệ thần kinh', fill: '#E3B8AA', stroke: '#8E5F58',
    rows: [
      ['brain', 'Não', 'Nằm trong hộp sọ, nặng khoảng 1,3–1,4 kg: trung ương điều khiển mọi hoạt động có ý thức, cảm giác, trí nhớ, cảm xúc và nhiều phản xạ. Viết "não" để mở mô hình não chi tiết.', [['Khối lượng', '≈ 1,3–1,4 kg'], ['Tiêu thụ', '≈ 20 % oxygen của cơ thể']]],
      ['spinal', 'Tủy sống', 'Nằm trong ống xương sống, nối não với cơ thể qua 31 đôi dây thần kinh tủy; trung khu của các phản xạ không điều kiện.', [['Dài khoảng', '45 cm']]],
    ],
  },
  {
    id: 'respiratory', label: 'Hệ hô hấp', fill: '#F2B9C4', stroke: '#B0566B',
    rows: [
      ['trachea', 'Khí quản', 'Ống dẫn khí dài khoảng 10–12 cm, có 15–20 vòng sụn hình chữ C giữ cho ống luôn mở; lớp lông rung và chất nhầy quét bụi ra ngoài.', [['Vòng sụn', '15–20, hình chữ C']]],
      ['lung', 'Hai lá phổi', 'Phổi phải ba thùy, phổi trái hai thùy (nhường chỗ cho tim). Mỗi phổi có hàng trăm triệu phế nang, tổng diện tích trao đổi khí khoảng 70–80 m². Viết "phổi" để mở mô hình hệ hô hấp.', [['Phổi phải / trái', '3 thùy / 2 thùy'], ['Phế nang', '≈ 700 triệu']]],
      ['diaphragm', 'Cơ hoành', 'Tấm cơ hình vòm ngăn khoang ngực với khoang bụng. Khi hít vào cơ hoành co, hạ xuống, thể tích lồng ngực tăng, không khí tràn vào phổi.', [['Hít vào', 'Co, hạ xuống'], ['Thở ra', 'Dãn, nâng lên']]],
    ],
  },
  {
    id: 'circulatory', label: 'Hệ tuần hoàn và bạch huyết', fill: '#E58B86', stroke: '#9B2E2E',
    rows: [
      ['heart', 'Tim', 'Khối cơ rỗng to bằng nắm tay, nằm giữa hai lá phổi, mỏm tim lệch trái. Bốn ngăn; mỗi phút bơm khoảng 5 lít máu. Viết "tim" để mở mô hình tim bổ dọc.', [['Khối lượng', '≈ 300 g'], ['Lưu lượng lúc nghỉ', '≈ 5 lít/phút']]],
      ['aorta', 'Động mạch chủ', 'Động mạch lớn nhất: từ tâm thất trái đi lên, uốn thành cung rồi chạy dọc trước cột sống xuống bụng, chia hai động mạch chậu. Mang máu giàu oxygen đi nuôi cơ thể.', [['Đường kính', '≈ 2,5 cm'], ['Máu', 'Đỏ tươi, giàu O₂']]],
      ['vena_cava', 'Tĩnh mạch chủ', 'Tĩnh mạch chủ trên (từ đầu, tay) và tĩnh mạch chủ dưới (từ bụng, chân) đưa máu nghèo oxygen về tâm nhĩ phải.', [['Máu', 'Đỏ thẫm, nghèo O₂'], ['Đổ về', 'Tâm nhĩ phải']]],
      ['spleen', 'Lách', 'Cơ quan bạch huyết lớn nhất, nằm bên trái dưới cơ hoành, sau dạ dày: lọc máu, phá hủy hồng cầu già, dự trữ máu và là nơi tế bào lympho hoạt động.', [['Vị trí', 'Trên trái ổ bụng'], ['Vai trò', 'Lọc máu, miễn dịch']]],
    ],
  },
  {
    id: 'digestive', label: 'Hệ tiêu hóa', fill: '#EBB7A6', stroke: '#A0624F',
    rows: [
      ['esophagus', 'Thực quản', 'Ống cơ dài khoảng 25 cm nằm sau khí quản; nhu động đẩy viên thức ăn từ họng xuống dạ dày trong vài giây.', [['Dài khoảng', '25 cm']]],
      ['stomach', 'Dạ dày', 'Túi cơ hình chữ J ở trên trái ổ bụng, chứa được khoảng 1–1,5 lít. Co bóp nhào trộn thức ăn với dịch vị (HCl, pepsin) để tiêu hóa một phần protein.', [['Dịch vị', 'pH ≈ 2'], ['Enzyme', 'Pepsin']]],
      ['liver', 'Gan', 'Cơ quan nội tạng lớn nhất (≈ 1,5 kg), nằm dưới cơ hoành bên phải. Tiết mật nhũ tương hóa lipid, dự trữ glycogen, khử độc, tổng hợp protein huyết tương.', [['Khối lượng', '≈ 1,5 kg'], ['Tiết', 'Mật']]],
      ['gallbladder', 'Túi mật', 'Túi nhỏ dưới gan dự trữ và cô đặc mật; khi có thức ăn chứa lipid xuống tá tràng thì co lại đẩy mật vào ruột.', [['Dung tích', '≈ 50 mL']]],
      ['pancreas', 'Tụy', 'Tuyến pha: phần ngoại tiết tiết dịch tụy chứa đủ enzyme tiêu hóa tinh bột, protein, lipid; phần nội tiết (đảo tụy) tiết insulin và glucagon điều hòa đường huyết.', [['Ngoại tiết', 'Dịch tụy'], ['Nội tiết', 'Insulin, glucagon']]],
      ['smallint', 'Ruột non', 'Dài khoảng 6 m, cuộn khúc giữa ổ bụng. Nơi hoàn tất tiêu hóa và hấp thụ gần hết chất dinh dưỡng nhờ nếp gấp, lông ruột và vi nhung mao (diện tích hàng trăm m²).', [['Dài khoảng', '6 m'], ['Vai trò', 'Tiêu hóa và hấp thụ chính']]],
      ['largeint', 'Ruột già', 'Dài khoảng 1,5 m, chạy khung quanh ruột non: hấp thụ lại nước và muối khoáng, vi khuẩn lên men chất xơ, tạo và thải phân qua trực tràng.', [['Dài khoảng', '1,5 m'], ['Vai trò', 'Hấp thụ nước, thải phân']]],
    ],
  },
  {
    id: 'urinary', label: 'Hệ bài tiết và tuyến nội tiết', fill: '#D9A441', stroke: '#8C5A1E',
    rows: [
      ['kidney', 'Hai quả thận', 'Hình hạt đậu, nằm hai bên cột sống sát thành lưng, thận phải thấp hơn thận trái một chút. Mỗi quả có khoảng 1 triệu nephron; mỗi ngày lọc khoảng 180 lít dịch, tạo 1,5 lít nước tiểu. Viết "nephron" để xem đơn vị thận.', [['Nephron mỗi quả', '≈ 1 triệu'], ['Nước tiểu', '≈ 1,5 lít/ngày']]],
      ['ureter', 'Niệu quản', 'Hai ống cơ dài 25–30 cm, nhu động đưa nước tiểu từ bể thận xuống bàng quang.', [['Dài khoảng', '25–30 cm']]],
      ['bladder', 'Bàng quang', 'Túi cơ chứa nước tiểu trong khung chậu; khi chứa khoảng 200–300 mL thì có cảm giác buồn tiểu. Nước tiểu ra ngoài qua niệu đạo.', [['Buồn tiểu khi', '≈ 200–300 mL']]],
      ['adrenal', 'Tuyến trên thận', 'Úp trên cực mỗi quả thận. Phần tủy tiết adrenaline (tim đập nhanh, tăng đường huyết khi căng thẳng); phần vỏ tiết cortisol, aldosterone.', [['Hormone', 'Adrenaline, cortisol, aldosterone']]],
      ['thyroid', 'Tuyến giáp', 'Hình cánh bướm ôm trước khí quản ở cổ. Tiết thyroxine (cần iodine) điều hòa trao đổi chất và sinh trưởng; thiếu iodine gây bướu cổ.', [['Hormone', 'Thyroxine (T4), T3'], ['Thiếu iodine', 'Bướu cổ']]],
    ],
  },
];

const MUSCLE = {fill: '#D8756B', stroke: '#8E2A24'};
export const MUSCLE_GROUPS: AtlasGroup[] = [
  {id: 'bones', label: 'Bộ xương (nền)', fill: '#EDE3CB', stroke: '#8C7B5A', rows: [['bones', 'Bộ xương', 'Cơ bám vào xương bằng gân; khi cơ co, xương được kéo quanh khớp như một đòn bẩy. Viết "bộ xương" để mở mô hình từng xương.']]},
  {
    id: 'head', label: 'Cơ đầu, cổ, thân', ...MUSCLE,
    rows: [
      ['masseter', 'Cơ cắn', 'Cơ nhai khỏe nhất, kéo xương hàm dưới lên để cắn và nghiền thức ăn.', [['Động tác', 'Khép hàm']]],
      ['scm', 'Cơ ức đòn chũm', 'Chạy chéo từ xương ức và xương đòn lên mỏm chũm sau tai: co một bên thì quay đầu sang bên đối diện, co cả hai bên thì cúi đầu.', [['Động tác', 'Quay, cúi đầu']]],
      ['pectoralis', 'Cơ ngực lớn', 'Cơ hình quạt phủ ngực, bám vào xương cánh tay: khép và đưa cánh tay ra trước (động tác ôm, chống đẩy).', [['Động tác', 'Khép cánh tay']]],
      ['rectus', 'Cơ thẳng bụng', 'Hai dải cơ dọc trước bụng, chia múi bởi các vách gân ("cơ sáu múi"): gập thân, ép các tạng trong ổ bụng khi thở ra mạnh, ho, rặn.', [['Động tác', 'Gập thân']]],
      ['oblique', 'Cơ chéo bụng ngoài', 'Thành bên của bụng, thớ chạy chéo: xoay và nghiêng thân, cùng cơ thẳng bụng tạo thành bụng bảo vệ nội tạng.', [['Động tác', 'Xoay, nghiêng thân']]],
      ['trapezius', 'Cơ thang', 'Cơ rộng hình thang ở gáy và lưng trên: nâng, hạ và khép xương bả vai, ngửa đầu. Ngồi cúi lâu hay mỏi ở cơ này.', [['Động tác', 'Nâng vai, ngửa đầu']]],
      ['latissimus', 'Cơ lưng rộng', 'Cơ rộng nhất cơ thể, phủ lưng dưới, bám vào xương cánh tay: kéo cánh tay xuống và ra sau (bơi, kéo xà).', [['Động tác', 'Kéo tay xuống, ra sau']]],
    ],
  },
  {
    id: 'arm', label: 'Cơ tay', ...MUSCLE,
    rows: [
      ['deltoid', 'Cơ delta', 'Cơ hình tam giác trùm khớp vai: dang cánh tay. Là chỗ thường tiêm bắp.', [['Động tác', 'Dang tay']]],
      ['biceps', 'Cơ nhị đầu cánh tay', 'Mặt trước cánh tay, có hai đầu bám: co thì GẬP khuỷu tay ("con chuột"). Hoạt động đối kháng với cơ tam đầu: cơ này co thì cơ kia dãn.', [['Động tác', 'Gập cẳng tay'], ['Đối kháng', 'Cơ tam đầu']]],
      ['triceps', 'Cơ tam đầu cánh tay', 'Mặt sau cánh tay, có ba đầu bám: co thì DUỖI khuỷu tay.', [['Động tác', 'Duỗi cẳng tay'], ['Đối kháng', 'Cơ nhị đầu']]],
      ['forearm', 'Cơ cẳng tay', 'Nhiều cơ nhỏ gập, duỗi cổ tay và ngón tay; gân dài của chúng chạy qua cổ tay tới các đốt ngón.', [['Động tác', 'Gập, duỗi cổ tay và ngón tay']]],
    ],
  },
  {
    id: 'leg', label: 'Cơ chân', ...MUSCLE,
    rows: [
      ['gluteus', 'Cơ mông lớn', 'Cơ to và khỏe, duỗi đùi ra sau và giữ thân thẳng đứng: rất phát triển ở người do đi bằng hai chân.', [['Động tác', 'Duỗi đùi']]],
      ['quadriceps', 'Cơ tứ đầu đùi', 'Bốn đầu cơ ở mặt trước đùi, chung một gân bọc xương bánh chè: DUỖI gối (đá bóng, đứng lên). Cơ khỏe nhất cơ thể.', [['Động tác', 'Duỗi cẳng chân'], ['Gân', 'Qua xương bánh chè']]],
      ['hamstrings', 'Cơ đùi sau', 'Nhóm cơ mặt sau đùi: GẬP gối và duỗi háng, đối kháng với cơ tứ đầu.', [['Động tác', 'Gập cẳng chân']]],
      ['adductors', 'Cơ khép đùi', 'Mặt trong đùi: khép hai đùi lại với nhau.', [['Động tác', 'Khép đùi']]],
      ['gastrocnemius', 'Cơ bụng chân', 'Hai bụng cơ ở bắp chân: kiễng gót, đẩy cơ thể khi đi, chạy, nhảy. Chuột rút hay gặp ở cơ này.', [['Động tác', 'Kiễng gót']]],
      ['tibialis', 'Cơ chày trước', 'Dọc mặt trước ngoài xương chày: nâng mũi bàn chân lên khi bước.', [['Động tác', 'Gập mu bàn chân']]],
      ['achilles', 'Gân gót (gân Achilles)', 'Gân to và khỏe nhất cơ thể, nối cơ bụng chân với xương gót. Gân không co được mà truyền lực của cơ tới xương.', [['Nối', 'Cơ bụng chân – xương gót']]],
    ],
  },
];

const BASE: AtlasGroup = {id: 'frame', label: 'Vỏ cơ thể và bộ xương (mờ)', fill: '#F3E3D3', stroke: '#C9A98C', rows: [['skin', 'Cơ thể', 'Hình dáng cơ thể (trong mờ) để định vị mạch máu và dây thần kinh bên trong.'], ['bones', 'Bộ xương', 'Bộ xương làm mốc: mạch máu và dây thần kinh lớn thường chạy dọc theo xương, trong rãnh giữa các cơ.']]};
const ART = {fill: '#E58B86', stroke: '#9B2E2E'};
const VEIN = {fill: '#8FA8E0', stroke: '#2E4C9B'};
export const VESSEL_GROUPS: AtlasGroup[] = [
  BASE,
  {
    id: 'heart', label: 'Tim và mạch phổi', ...ART,
    rows: [
      ['heart', 'Tim', 'Cái bơm của hệ tuần hoàn, bóp khoảng 70 lần mỗi phút lúc nghỉ. Nửa trái bơm máu đỏ tươi vào động mạch chủ (vòng tuần hoàn lớn), nửa phải bơm máu đỏ thẫm lên phổi (vòng tuần hoàn nhỏ).', [['Nhịp lúc nghỉ', '60–80 lần/phút'], ['Mỗi lần bóp', '≈ 70 mL mỗi tâm thất']]],
      ['pulmonary', 'Động mạch phổi', 'Từ tâm thất phải chia hai nhánh lên hai lá phổi. Là động mạch DUY NHẤT mang máu nghèo oxygen (đỏ thẫm) — động mạch là mạch đi TỪ tim, không phải mạch chứa máu đỏ tươi.', [['Máu', 'Nghèo O₂'], ['Thuộc', 'Vòng tuần hoàn nhỏ']]],
      ['pulm_veins', 'Tĩnh mạch phổi', 'Bốn tĩnh mạch đưa máu đã nhận oxygen ở phổi về tâm nhĩ trái: tĩnh mạch duy nhất mang máu đỏ tươi.', [['Máu', 'Giàu O₂'], ['Đổ về', 'Tâm nhĩ trái']]],
    ],
  },
  {
    id: 'arteries', label: 'Động mạch (máu đi từ tim)', ...ART,
    rows: [
      ['aorta', 'Động mạch chủ', 'Động mạch lớn nhất (≈ 2,5 cm): đi lên, uốn thành cung, chạy dọc trước cột sống xuống bụng rồi chia hai động mạch chậu. Thành dày, đàn hồi, chịu huyết áp cao nhất.', [['Huyết áp', '≈ 120/80 mmHg'], ['Vận tốc máu', '≈ 0,3–0,5 m/s']]],
      ['carotid', 'Động mạch cảnh', 'Hai động mạch ở cổ đưa máu lên não và mặt. Bắt mạch cảnh ở bên cổ, cạnh khí quản.', [['Nuôi', 'Não, mặt']]],
      ['arm_arteries', 'Động mạch chi trên', 'Động mạch dưới đòn → nách → cánh tay; ở khuỷu chia động mạch quay (phía ngón cái, chỗ bắt mạch cổ tay) và động mạch trụ. Đo huyết áp bằng vòng bít quấn quanh động mạch cánh tay.', [['Bắt mạch', 'Động mạch quay ở cổ tay']]],
      ['renal', 'Động mạch thận', 'Hai nhánh ngắn từ động mạch chủ bụng vào thận: mỗi phút khoảng 1/5 lượng máu tim bơm đi qua thận để được lọc.', [['Lưu lượng', '≈ 1,2 lít/phút']]],
      ['leg_arteries', 'Động mạch chi dưới', 'Động mạch chậu → đùi (bắt mạch ở bẹn) → khoeo (sau gối) → chày trước và chày sau xuống bàn chân.', [['Bắt mạch', 'Bẹn, khoeo, mu bàn chân']]],
    ],
  },
  {
    id: 'veins', label: 'Tĩnh mạch (máu về tim)', ...VEIN,
    rows: [
      ['vena_cava', 'Tĩnh mạch chủ', 'Tĩnh mạch chủ trên nhận máu từ đầu, cổ, tay; tĩnh mạch chủ dưới nhận máu từ bụng, chân; cả hai đổ vào tâm nhĩ phải. Huyết áp ở đây gần bằng 0.', [['Đổ về', 'Tâm nhĩ phải'], ['Huyết áp', 'Gần 0 mmHg']]],
      ['jugular', 'Tĩnh mạch cảnh', 'Đưa máu từ não và mặt về tĩnh mạch chủ trên.', [['Nhận máu từ', 'Não, mặt']]],
      ['arm_veins', 'Tĩnh mạch chi trên', 'Chạy kèm động mạch cùng tên. Tĩnh mạch nông ở khuỷu tay là chỗ thường lấy máu xét nghiệm.', [['Lấy máu', 'Tĩnh mạch khuỷu']]],
      ['leg_veins', 'Tĩnh mạch chi dưới', 'Tĩnh mạch sâu chạy kèm động mạch. Trong lòng có VAN một chiều; cơ bắp chân co ép tĩnh mạch đẩy máu ngược trọng lực về tim ("bơm cơ").', [['Có', 'Van một chiều'], ['Đẩy máu về nhờ', 'Co cơ, van, hít thở']]],
      ['saphenous', 'Tĩnh mạch hiển lớn', 'Tĩnh mạch nông dài nhất cơ thể, từ mắt cá trong lên bẹn. Van hỏng làm tĩnh mạch giãn ngoằn ngoèo (giãn tĩnh mạch chân).', [['Dài', 'Dài nhất cơ thể']]],
    ],
  },
  {id: 'organs', label: 'Cơ quan', fill: '#C26A5E', stroke: '#7A2E25', rows: [['kidney', 'Thận', 'Lọc máu tạo nước tiểu; nhận máu qua động mạch thận.', [['Lọc', '≈ 180 lít dịch/ngày']]]]},
];
const NERVE = {fill: '#F2D06B', stroke: '#9B7412'};
export const NERVE_GROUPS: AtlasGroup[] = [
  BASE,
  {
    id: 'cns', label: 'Thần kinh trung ương', fill: '#E3B8AA', stroke: '#8E5F58',
    rows: [
      ['brain', 'Não', 'Trung ương xử lí thông tin, điều khiển hoạt động có ý thức. Viết "não" để mở mô hình não chi tiết.', [['Nơ-ron', '≈ 86 tỉ']]],
      ['cerebellum', 'Tiểu não', 'Nằm sau thân não, dưới thùy chẩm: phối hợp cử động và giữ thăng bằng.', [['Vị trí', 'Sau thân não']]],
      ['spinal_cord', 'Tủy sống', 'Nằm trong ống xương sống, từ hành não tới ngang đốt thắt lưng I–II (dưới đó là "đuôi ngựa"). Trung khu của phản xạ không điều kiện, đường dẫn truyền lên não và xuống cơ.', [['Dài', '≈ 45 cm'], ['Dây thần kinh tủy', '31 đôi']]],
    ],
  },
  {
    id: 'pns_up', label: 'Dây thần kinh: đầu, thân, tay', ...NERVE,
    rows: [
      ['cranial', 'Dây thần kinh não (12 đôi)', 'Mười hai đôi dây đi thẳng từ não ra, không qua tủy sống. Trên mô hình: I khứu giác (lên mũi), II thị giác (từ võng mạc về não, mắt nối trực tiếp với não qua dây này), III–IV–VI vận nhãn, V sinh ba (ba nhánh: mắt, hàm trên, hàm dưới — cảm giác mặt, cơ nhai), VII mặt (năm nhánh tỏa như chân ngỗng ra các cơ nét mặt), VIII tiền đình – ốc tai (nghe, thăng bằng), IX thiệt hầu và XII hạ thiệt (lưỡi), XI phụ (cơ cổ, vai); X lang thang là dây riêng bên dưới.', [['Số đôi', '12'], ['Cảm giác', 'I, II, VIII'], ['Vận động', 'III, IV, VI, XI, XII'], ['Pha', 'V, VII, IX, X']]],
      ['vagus', 'Dây thần kinh lang thang (X)', 'Dây thần kinh não dài nhất, đi xuống ngực và bụng; thuộc hệ đối giao cảm: làm tim đập chậm, tăng tiêu hóa.', [['Hệ', 'Đối giao cảm']]],
      ['brachial_plexus', 'Đám rối thần kinh cánh tay', 'Các rễ thần kinh tủy cổ C5–T1 đan nhau ở nách rồi chia thành các dây thần kinh của tay.', [['Rễ', 'C5–T1']]],
      ['radial_n', 'Dây thần kinh quay', 'Vòng sau xương cánh tay rồi xuống cẳng tay: điều khiển cơ duỗi khuỷu, cổ tay, ngón tay.', [['Điều khiển', 'Duỗi tay']]],
      ['median_n', 'Dây thần kinh giữa', 'Chạy giữa cánh tay và cẳng tay, qua ống cổ tay: điều khiển phần lớn cơ gập ngón, cảm giác ngón cái – trỏ – giữa.', [['Bệnh hay gặp', 'Hội chứng ống cổ tay']]],
      ['ulnar_n', 'Dây thần kinh trụ', 'Đi sau mỏm trên lồi cầu trong ở khuỷu ("chỗ tê tê" khi va khuỷu tay) xuống ngón út.', [['Chi phối cảm giác', 'Ngón út, nửa ngón nhẫn']]],
      ['intercostal', 'Dây thần kinh gian sườn', '11 đôi chạy dọc bờ dưới xương sườn: điều khiển cơ liên sườn khi thở và cảm giác thành ngực.', [['Số đôi', '11']]],
    ],
  },
  {
    id: 'pns_low', label: 'Dây thần kinh chân', ...NERVE,
    rows: [
      ['lumbar_plexus', 'Đám rối thắt lưng', 'Rễ thần kinh tủy thắt lưng đan nhau, chia ra dây thần kinh đùi.', [['Rễ', 'L1–L4']]],
      ['femoral_n', 'Dây thần kinh đùi', 'Mặt trước đùi: điều khiển cơ tứ đầu đùi, là đường ly tâm của phản xạ đầu gối.', [['Liên quan', 'Phản xạ đầu gối']]],
      ['sciatic_n', 'Dây thần kinh hông (tọa)', 'Dây thần kinh to và dài nhất cơ thể (to cỡ ngón tay), từ mông xuống mặt sau đùi; trên khoeo chia hai nhánh chày và mác. Đau dây thần kinh tọa lan từ mông xuống chân.', [['Đường kính', '≈ 1–2 cm'], ['Đặc điểm', 'Dài nhất cơ thể']]],
      ['tibial_n', 'Dây thần kinh chày', 'Nhánh của dây hông xuống mặt sau cẳng chân và gan bàn chân: điều khiển cơ bụng chân (kiễng gót).', [['Điều khiển', 'Cơ bụng chân']]],
      ['peroneal_n', 'Dây thần kinh mác', 'Vòng quanh cổ xương mác (dễ bị chèn khi ngồi vắt chân lâu) xuống mặt trước cẳng chân và mu bàn chân: nâng mũi bàn chân.', [['Điều khiển', 'Nâng mũi bàn chân']]],
    ],
  },
];
