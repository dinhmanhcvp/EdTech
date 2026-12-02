import type {PresetSpec} from './types';
import {BRAIN_GROUPS, MUSCLE_GROUPS, ORGAN_GROUPS, SKELETON_GROUPS, atlasData, type Outline} from './bodyAtlas';
import brainOutline from '../../data/body/brain.json';
import musclesOutline from '../../data/body/muscles.json';
import organsOutline from '../../data/body/organs.json';
import skeletonOutline from '../../data/body/skeleton.json';

/**
 * CƠ THỂ NGƯỜI 3D (KHTN 8, Sinh học 11): mỗi mô hình là một tập bản đồ nhiều bộ phận nhỏ chạm chọn được.
 * Mô hình dựng bằng `tools/lab-models/body_*.py` → `public/models/body-*.glb`; đường bao bản 2D ở `src/data/body/*.json`.
 */
const VIEWS: [string, number, number][] = [['Trước', 0, 6], ['Trái', 90, 6], ['Sau', 180, 6], ['Phải', -90, 6]];

export const BODY_PRESETS: Record<string, PresetSpec> = {
  BIO_SKELETON: {
    family: 'ANATOMY_FLOW',
    engine: 'BIOLOGY',
    title: 'Bộ xương người 3D',
    question:
      'Trước khi xem: em đoán cơ thể người trưởng thành có khoảng bao nhiêu xương và xương nào dài nhất? Sau khi xem: chạm lần lượt hộp sọ, cột sống, khớp gối: ba chỗ ấy thuộc loại khớp bất động, bán động hay động, dấu hiệu nào trên mô hình cho em biết? Bạn em nói "xương sườn nào cũng nối với xương ức" — những xương nào trên mô hình bác bỏ câu đó?',
    keywords: /bo xuong|he xuong|khung xuong|xuong nguoi|^(?:xuong|cac xuong|bo xuong 3d)$|hop so|xuong so|cot song|dot song|long nguc|xuong suon|xuong chau|xuong dui|xuong (?:canh tay|cang tay|ban tay|ban chan|cang chan|don|ba vai|uc|ham)|he van dong|cac loai khop|khop xuong/,
    examples: ['bộ xương người', 'hệ xương', 'xương', 'cột sống', 'hộp sọ', 'xương đùi', 'các loại khớp'],
    data: atlasData(
      skeletonOutline as unknown as Outline,
      SKELETON_GROUPS,
      {model: '/models/body-skeleton.glb', prefix: 'sk', dist: 12.5, target: [0, 3.5, 0], tall: true, tone: 0.6, views: VIEWS, hint: 'Rê để xem tên, chạm để chọn một xương; kéo nền để xoay, lăn để phóng to vào chi tiết nhỏ'},
      {viewBox: [360, 460], scale: 60, ox: 180, oy: 440},
      {
        tour: ['frontal', 'mandible', 'cervical', 'thoracic', 'ribs_true', 'sternum', 'lumbar', 'hip', 'femur', 'patella', 'tibia', 'tarsals', 'scapula', 'humerus', 'radius', 'carpals'],
        note: 'Người trưởng thành có 206 xương, chia ba phần: xương đầu, xương thân (cột sống, lồng ngực) và xương chi. Ba loại khớp: bất động (hộp sọ), bán động (cột sống), động (vai, gối, khuỷu). Mô hình dựng theo số đo nhân trắc người cao 1,75 m; hai bên trái – phải của cùng một xương được chọn chung.',
      },
    ),
  },
  BIO_BRAIN: {
    family: 'ANATOMY_FLOW',
    engine: 'BIOLOGY',
    title: 'Não người 3D',
    question:
      'Trước khi xem: em đoán phần não nào giúp em giữ thăng bằng khi đi xe đạp, phần nào giữ cho tim vẫn đập khi em ngủ? Sau khi xem: bấm "Bổ dọc" rồi chỉ thể chai, đồi thị, tuyến yên: ba cấu trúc ấy nằm thế nào so với nhau? Bạn em nói "não chỉ là một khối, vùng nào cũng làm mọi việc" — người bị tổn thương riêng thùy chẩm hay riêng tiểu não cho thấy điều gì?',
    keywords: /nao bo|bo nao|nao nguoi|^(?:nao|nao 3d)$|dai nao|tieu nao|than nao|hanh nao|vo nao|ban cau nao|thuy (?:tran|dinh|cham|thai duong)|the chai|vung duoi doi|tuyen yen|he than kinh trung uong|tuy song/,
    examples: ['não', 'não bộ', 'đại não', 'tiểu não', 'bán cầu não', 'thùy trán', 'hệ thần kinh trung ương'],
    data: atlasData(
      brainOutline as unknown as Outline,
      BRAIN_GROUPS,
      {
        model: '/models/body-brain.glb', prefix: 'br', dist: 9.5, target: [0, -0.3, 0],
        views: [['Trái', 90, 8], ['Trước', 0, 8], ['Phải', -90, 8], ['Sau', 180, 8], ['Trên', 90, 78]],
        modes: [{id: 'whole', label: 'Nguyên vẹn'}, {id: 'cut', label: 'Bổ dọc', hideSuffix: 'R'}],
        hint: 'Rê để xem tên, chạm để chọn; bấm "Bổ dọc" rồi nhìn từ bên Phải để thấy thể chai, đồi thị, tuyến yên',
      },
      {viewBox: [360, 330], scale: 72, ox: 180, oy: 130},
      {tour: ['frontal', 'parietal', 'occipital', 'temporal', 'cerebellum', 'midbrain', 'pons', 'medulla', 'spinal'], note: 'Não người nặng khoảng 1,3–1,4 kg, gồm đại não (hai bán cầu, vỏ não nhiều nếp cuộn làm tăng diện tích tới khoảng 2 200 cm²), não trung gian, thân não và tiểu não. Hình dựng bằng mô hình, nếp cuộn chỉ gần đúng; ranh giới thùy theo rãnh trung tâm và rãnh bên.'},
    ),
  },
  BIO_HUMAN_BODY: {
    family: 'ANATOMY_FLOW',
    engine: 'BIOLOGY',
    title: 'Cơ thể người 3D: các cơ quan nội tạng',
    question:
      'Trước khi xem: em hãy đặt tay lên chỗ em nghĩ là gan, dạ dày, hai quả thận của mình. Sau khi xem: tắt lần lượt từng hệ cơ quan, cơ quan nào nằm trong khoang ngực, cơ quan nào trong khoang bụng, cái gì ngăn hai khoang ấy? Bạn em nói "tim nằm hẳn bên trái ngực, thận nằm phía trước bụng" — nhìn mô hình từ phía Trước và phía Sau thì câu nào sai, sai ở đâu?',
    keywords: /co the nguoi|cac he co quan|noi tang|cac co quan trong co the|giai phau nguoi|^(?:co the|nguoi|than nguoi)(?: 3d)?$|khoang nguc|khoang bung|o bung|he bai tiet|bang quang|nieu quan|la lach|tuyen giap|tuyen tren than|he noi tiet|cac tuyen noi tiet/,
    examples: ['cơ thể người', 'các hệ cơ quan', 'nội tạng', 'giải phẫu người', 'hệ bài tiết', 'bàng quang', 'hệ nội tiết'],
    data: atlasData(
      organsOutline as unknown as Outline,
      ORGAN_GROUPS,
      {model: '/models/body-organs.glb', prefix: 'bd', dist: 12.5, target: [0, 3.9, 0], tall: true, xray: true, ghost: ['skin'], views: VIEWS, hint: 'Rê để xem tên, chạm để chọn một cơ quan; bật tắt từng hệ cơ quan ở danh sách; nhìn từ phía Sau để thấy thận, lách, tủy sống'},
      {viewBox: [360, 460], scale: 60, ox: 180, oy: 440},
      {tour: ['brain', 'trachea', 'lung', 'heart', 'diaphragm', 'liver', 'stomach', 'pancreas', 'smallint', 'largeint', 'kidney', 'ureter', 'bladder'], note: 'Phổi, tim, cơ hoành, gan, dạ dày, ruột lấy từ bộ giải phẫu mở Z-Anatomy / BodyParts3D (CC BY-SA 4.0); các cơ quan còn lại và vỏ cơ thể dựng bằng mô hình theo số đo người 1,75 m. Vị trí theo tư thế giải phẫu: bên trái của người nằm ở bên phải màn hình khi nhìn từ phía trước.'},
    ),
  },
  BIO_MUSCLES: {
    family: 'ANATOMY_FLOW',
    engine: 'BIOLOGY',
    title: 'Hệ cơ người 3D',
    question:
      'Trước khi xem: khi em gập khuỷu tay, cơ nào co và cơ nào dãn? Sau khi xem: chạm cơ nhị đầu rồi cơ tam đầu, nhìn chỗ hai cơ bám vào xương: vì sao một cơ không thể tự làm cả hai việc gập và duỗi? Bạn em nói "cơ đẩy xương đi" — cấu tạo cơ và gân trên mô hình cho thấy cơ chỉ làm được gì?',
    keywords: /he co\b|he co nguoi|cac co (?:cua )?(?:co the|nguoi)|^(?:co|co bap|bap thit|cac co)(?: nguoi| 3d)?$|co nhi dau|co tam dau|co tu dau|co delta|co nguc|co bung|co van|su co co|co va xuong|co doi khang|gan achilles/,
    examples: ['hệ cơ', 'cơ bắp', 'cơ nhị đầu', 'cơ tam đầu', 'sự co cơ', 'cơ đối kháng'],
    data: atlasData(
      musclesOutline as unknown as Outline,
      MUSCLE_GROUPS,
      {model: '/models/body-muscles.glb', prefix: 'ms', dist: 12.5, target: [0, 3.5, 0], tall: true, views: VIEWS, hint: 'Rê để xem tên, chạm để chọn một cơ; nhìn từ phía Sau để thấy cơ thang, cơ lưng rộng, cơ mông, cơ bụng chân'},
      {viewBox: [360, 460], scale: 60, ox: 180, oy: 440},
      {tour: ['deltoid', 'biceps', 'triceps', 'pectoralis', 'rectus', 'quadriceps', 'hamstrings', 'gastrocnemius', 'achilles'], note: 'Cơ thể người có khoảng 600 cơ vân; mô hình chỉ dựng 18 nhóm cơ lớn ở lớp nông, hình dạng giản lược. Cơ chỉ KÉO (co ngắn lại) nên luôn làm việc theo cặp đối kháng: gập – duỗi, khép – dang.'},
    ),
  },
};
