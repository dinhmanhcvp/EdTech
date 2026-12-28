import {describe, it, expect} from 'vitest';
import {matchInstantStemBlueprint} from '../components/canvas/SmartboardCanvas';

const id = (s: string) => matchInstantStemBlueprint(s)?.templateId ?? null;

/** chữ thầy cô viết hằng ngày: không câu nào được mở mô hình */
const PLAIN = [
  // lời dặn, lời phê
  'Nộp bài trước thứ sáu nhé', 'Trình bày sạch sẽ, đáng khen', 'Cần cẩn thận khi tính toán', 'Em nào quên vở thì báo cô', 'Giữ trật tự trong giờ học',
  'Lần sau nhớ làm đủ bài', 'Tổ hai trực nhật hôm nay', 'Cả lớp chú ý lên bảng', 'Phát biểu rất hay, tuyên dương em', 'Chép bài vào vở cẩn thận',
  // tên người
  'Trần Thị Hồng', 'Lê Văn Thận', 'Phạm Gia Huy', 'Nguyễn Thị Phương Thảo', 'Hoang Minh Duc', 'Bui Thi Ngoc Anh',
  // tục ngữ
  'Có công mài sắt có ngày nên kim', 'Gần mực thì đen, gần đèn thì sáng', 'Tốt gỗ hơn tốt nước sơn', 'Lửa thử vàng gian nan thử sức', 'Uống nước nhớ nguồn', 'Kiến tha lâu cũng đầy tổ', 'Chị ngã em nâng', 'an qua nho ke trong cay',
  // văn
  'Mặt trời xuống biển như hòn lửa', 'Trái tim người lính lái xe', 'Cây tre Việt Nam', 'Bến quê và những chiếc lá', 'Người lái đò sông Đà', 'Đất nước của nhân dân', 'Tiếng gà trưa bên xóm nhỏ',
  // sử, địa
  'Chiến thắng Điện Biên Phủ năm 1954', 'Hai Bà Trưng khởi nghĩa', 'Bác Hồ đọc Tuyên ngôn độc lập', 'Nước Âu Lạc của An Dương Vương', 'Sông Mê Kông chảy qua nhiều nước', 'Khí hậu nhiệt đới gió mùa', 'Vịnh Hạ Long có nhiều đảo đá', 'Tây Nguyên trồng nhiều cây cà phê',
  // tiếng Anh, môn học
  'good morning everyone', 'open your books please', 'my family has four people', 'what is your name', 'Giáo dục thể chất', 'Hoạt động ngoại khóa', 'Sinh hoạt lớp cuối tuần',
  // bấm bừa
  'asdfgh', 'qwerty uiop', 'zzzzzz', 'kkkkkkkk', 'hjkl hjkl',
  // không dấu
  'hom nay lop minh rat ngoan', 'mai nho mang theo may tinh', 'co giao chu nhiem moi', 'ban can su lop bao cao si so', 'chuc mung sinh nhat em', 'ngay mai kiem tra mieng',
];

/** gọi tên mô hình: ra đúng mô hình (đúng dấu, không dấu) */
const NAMES: [string, string][] = [
  ['quang hợp', 'BIO_PHOTOSYNTHESIS'], ['con lắc đơn', 'PHYS_PENDULUM'], ['con lac don', 'PHYS_PENDULUM'], ['Con lắc kép', 'PHYS_DOUBLE_PENDULUM'],
  ['giao thoa sóng', 'PHYS_RIPPLE_TANK'], ['giao thoa song nuoc', 'PHYS_RIPPLE_TANK'], ['khí khổng', 'BIO_STOMATA_GAS'], ['khi khong', 'BIO_STOMATA_GAS'],
  ['thấu kính hội tụ', 'PHYS_OPTICS_LENS'], ['thau kinh', 'PHYS_OPTICS_LENS'], ['mặt phẳng nghiêng', 'PHYS_INCLINED'], ['tim', 'BIO_HEART_CIRCULATION'],
  ['gan', 'BIO_DIGESTIVE_SYSTEM'], ['thận', 'BIO_NEPHRON'], ['cấu tạo của gan', 'BIO_DIGESTIVE_SYSTEM'], ['chức năng của thận', 'BIO_NEPHRON'],
  ['phổi', 'BIO_RESPIRATORY_SYSTEM'], ['cân bằng phương trình', 'CHEM_BALANCE_SCALE'], ['nước', 'CHEM_BALANCE_SCALE'], ['mạng tinh thể', 'CHEM_CRYSTAL_LATTICE'],
  ['lực Coriolis', 'PHYS_CORIOLIS_FORCE'], ['bang punnett', 'BIO_PUNNETT_SQUARE'],
];
/** sai một chữ cái: đúng mô hình hoặc không mở */
const TYPOS: [string, string][] = [
  ['quang hơp', 'BIO_PHOTOSYNTHESIS'], ['con lắk đơn', 'PHYS_PENDULUM'], ['giao thoa sónh', 'PHYS_RIPPLE_TANK'], ['nhiễu xa ánh sáng', 'PHYS_FRAUNHOFER_DIFF'],
  ['mặt phẳng nghiêmg', 'PHYS_INCLINED'], ['chu trình Carnoy', 'PHYS_GAS_STATE_PV'], ['lực ma sát trượy', 'PHYS_INCLINED'], ['hô hấp tế bàk', 'BIO_CELL_RESPIRATION'],
  ['mach dien xoay chieo', 'PHYS_RLC_PHASOR'], ['thí nghiệm lựd ma sát trượt', 'PHYS_LAB_FRICTION'], ['truong tinh tha', 'CHEM_CFT_COMPLEX_3D'],
];

describe('chữ thường không được mở mô hình', () => {
  for (const s of PLAIN) it(s, () => expect(id(s)).toBeNull());
});
describe('tên mô hình mở đúng', () => {
  for (const [s, want] of NAMES) it(s, () => expect(id(s)).toBe(want));
  for (const [s, want] of TYPOS) it(`sai chữ: ${s}`, () => expect([null, want]).toContain(id(s)));
});
