import type {PresetSpec} from './types';

/**
 * Atlas cơ thể người: hệ thần kinh và toàn bộ cơ thể (các hệ cơ quan). Bản 3D dựng thủ tục trong `engines/families/Scenes3DBody.tsx`;
 * đường SVG ở đây là bản 2D dự phòng (máy không có WebGL).
 */
export const BODY_ANAT_PRESETS: Record<string, PresetSpec> = {
  BIO_NERVOUS_SYSTEM: {
    family: 'ANATOMY_FLOW',
    engine: 'BIOLOGY',
    title: 'Hệ thần kinh ở người',
    question: 'Trước khi lần theo xung thần kinh: em đoán chạm tay vào cốc nước nóng thì em rụt tay lại trước hay thấy nóng trước. Sau khi xem: ghi các bộ phận xung đi qua để tay rụt lại, và bộ phận nào làm em "biết" là nóng. Một bạn nói "mọi cử động đều do não ra lệnh" — mô phỏng em vừa xem bác bỏ thế nào?',
    keywords: /so do he than kinh|cau tao (?:cua )?he than kinh|than kinh trung uong va ngoai bien|nervous system/,
    examples: ['sơ đồ hệ thần kinh', 'cấu tạo hệ thần kinh', 'thần kinh trung ương và ngoại biên'],
    data: {
      viewBox: [340, 450],
      tour: ['brain', 'cerebellum', 'brainstem', 'spinal', 'nerves', 'ganglia'],
      flow: {
        label: 'Đường đi của xung thần kinh',
        color: '#F59E0B',
        d: 'M300 250 L250 205 L200 175 L172 170 V110 L170 70',
      },
      parts: [
        {
          id: 'brain', label: 'Đại não', d: 'M110 62 C110 18 230 18 230 62 C230 96 200 104 170 104 C140 104 110 96 110 62 Z', fill: '#F9C5C5', stroke: '#B45353', labelAt: [236, 40],
          title: 'Đại não',
          body: 'Phần lớn nhất của não, hai bán cầu; vỏ não là chất xám gấp nếp với các vùng cảm giác, vận động, thị giác, thính giác, ngôn ngữ. Trung khu của phản xạ có điều kiện và ý thức.',
          facts: [['Vỏ não', 'chất xám, 2–3 mm, nhiều khúc cuộn'], ['Bốn thùy', 'trán, đỉnh, thái dương, chẩm'], ['Chức năng', 'ý thức, tư duy, phản xạ có điều kiện']],
        },
        {
          id: 'cerebellum', label: 'Tiểu não', d: 'M186 100 a22 12 0 1 0 44 0 a22 12 0 1 0 -44 0 Z', fill: '#E9A6A6', stroke: '#9B3D3D', labelAt: [236, 110],
          title: 'Tiểu não',
          body: 'Nằm phía sau thân não: điều hòa, phối hợp cử động và giữ thăng bằng.',
          facts: [['Chức năng', 'thăng bằng, phối hợp cử động']],
        },
        {
          id: 'brainstem', label: 'Thân não', d: 'M166 100 h12 v26 h-12 Z', fill: '#D98C8C', stroke: '#8A3434', labelAt: [118, 122],
          title: 'Thân não',
          body: 'Gồm não giữa, cầu não, hành não: nối não với tủy sống, có trung khu hô hấp, tim mạch, phản xạ nuốt, ho, hắt hơi.',
          facts: [['Gồm', 'não giữa, cầu não, hành não'], ['Trung khu', 'hô hấp, tim mạch']],
        },
        {
          id: 'spinal', label: 'Tủy sống', d: 'M172 126 V330', stroke: '#F2B544', strokeWidth: 9, labelAt: [180, 300],
          title: 'Tủy sống',
          body: 'Dài ~50 cm trong ống xương sống. Chất xám ở giữa là trung khu phản xạ không điều kiện; chất trắng bao ngoài dẫn truyền xung lên não và từ não xuống.',
          facts: [['Dài', '≈ 50 cm'], ['Chất xám', 'trung khu phản xạ'], ['Chất trắng', 'đường dẫn truyền']],
        },
        {
          id: 'nerves', label: 'Dây thần kinh', d: 'M172 170 L120 205 L60 250 M172 170 L224 205 L300 250 M172 300 L140 360 L130 430 M172 300 L204 360 L214 430 M172 140 L130 150 M172 140 L214 150', stroke: '#F59E0B', strokeWidth: 3, labelAt: [250, 230],
          title: 'Dây thần kinh (bộ phận ngoại biên)',
          body: 'Bó sợi trục nối trung ương với mọi cơ quan: 12 đôi dây thần kinh não và 31 đôi dây thần kinh tủy. Sợi hướng tâm (cảm giác) mang xung vào, sợi li tâm (vận động) mang lệnh ra.',
          facts: [['Dây thần kinh não', '12 đôi'], ['Dây thần kinh tủy', '31 đôi'], ['Hai chiều', 'cảm giác vào, vận động ra']],
        },
        {
          id: 'ganglia', label: 'Hạch thần kinh', d: 'M158 190 a4 4 0 1 0 8 0 a4 4 0 1 0 -8 0 Z M158 220 a4 4 0 1 0 8 0 a4 4 0 1 0 -8 0 Z M158 250 a4 4 0 1 0 8 0 a4 4 0 1 0 -8 0 Z M178 190 a4 4 0 1 0 8 0 a4 4 0 1 0 -8 0 Z M178 220 a4 4 0 1 0 8 0 a4 4 0 1 0 -8 0 Z M178 250 a4 4 0 1 0 8 0 a4 4 0 1 0 -8 0 Z', fill: '#A78BFA', stroke: '#6D28D9', labelAt: [80, 220],
          title: 'Hạch thần kinh và hệ thần kinh sinh dưỡng',
          body: 'Chuỗi hạch giao cảm hai bên cột sống: điều khiển nội quan (tim, mạch, ruột, tuyến) không theo ý muốn. Giao cảm và đối giao cảm có tác dụng đối lập (tim đập nhanh / chậm).',
          facts: [['Giao cảm', 'tim nhanh, đồng tử giãn, tiêu hóa giảm'], ['Đối giao cảm', 'tim chậm, tiêu hóa tăng']],
        },
      ],
      note: 'Chạm một bộ phận để tô nổi và xem chức năng; chạm lần nữa (hoặc "Xem chi tiết") để mở riêng não hoặc lát cắt tủy sống.',
    },
  },
  BIO_BODY_SYSTEMS: {
    family: 'ANATOMY_FLOW',
    engine: 'BIOLOGY',
    title: 'Cơ thể người: các hệ cơ quan',
    question: 'Trước khi chạm từng hệ: em đoán khi chạy 100 m những hệ cơ quan nào cùng tăng hoạt động. Sau khi xem: ghi một việc mỗi hệ làm thêm và hệ nào điều khiển sự phối hợp giữa chúng. Một bạn nói "mỗi hệ cơ quan làm việc riêng, không phụ thuộc nhau" — mô phỏng em vừa xem bác bỏ thế nào?',
    keywords: /so do (?:cac )?he co quan|cac he co quan (?:trong|cua) co the|he co quan (?:o|cua) nguoi|human body systems/,
    examples: ['sơ đồ các hệ cơ quan', 'các hệ cơ quan trong cơ thể', 'hệ cơ quan ở người'],
    data: {
      viewBox: [340, 450],
      tour: ['nervous', 'circulatory', 'respiratory', 'digestive', 'excretory', 'endocrine', 'skeletal'],
      parts: [
        {
          id: 'skeletal', label: 'Hệ vận động', d: 'M170 30 a22 26 0 1 0 0.1 0 Z M170 82 V250 M120 100 H220 M120 100 L96 230 M220 100 L244 230 M140 250 H200 M146 250 L140 430 M194 250 L200 430', stroke: '#C9BFA8', strokeWidth: 6, labelAt: [250, 420],
          title: 'Hệ vận động (xương và cơ)',
          body: 'Bộ xương (≈ 206 xương) làm khung, bảo vệ nội quan (hộp sọ, lồng ngực) và cùng với cơ (≈ 600 cơ) giúp cơ thể vận động.',
          facts: [['Xương', '≈ 206'], ['Cơ', '≈ 600'], ['Chức năng', 'nâng đỡ, bảo vệ, vận động']],
        },
        {
          id: 'nervous', label: 'Hệ thần kinh', d: 'M152 42 a18 16 0 1 0 36 0 a18 16 0 1 0 -36 0 Z M170 60 V250', stroke: '#E0A030', strokeWidth: 4, fill: '#F9C5C5', labelAt: [196, 30],
          title: 'Hệ thần kinh',
          body: 'Não, tủy sống và dây thần kinh: thu nhận thông tin, xử lí và điều khiển, phối hợp hoạt động của mọi cơ quan.',
          facts: [['Gồm', 'não, tủy sống, dây thần kinh, hạch'], ['Vai trò', 'điều khiển, phối hợp']],
        },
        {
          id: 'circulatory', label: 'Hệ tuần hoàn', d: 'M176 134 a12 14 0 1 0 0.1 0 Z M176 148 V240 M176 160 L120 210 M176 160 L226 210', stroke: '#DC2626', strokeWidth: 3, fill: '#EF4444', labelAt: [232, 150],
          title: 'Hệ tuần hoàn',
          body: 'Tim và hệ mạch: vận chuyển O₂, chất dinh dưỡng, hormone tới tế bào và mang CO₂, chất thải đi.',
          facts: [['Gồm', 'tim, động mạch, tĩnh mạch, mao mạch'], ['Vai trò', 'vận chuyển các chất']],
        },
        {
          id: 'respiratory', label: 'Hệ hô hấp', d: 'M148 110 C128 116 126 170 140 180 C152 182 158 160 158 130 Z M192 110 C212 116 214 170 200 180 C188 182 182 160 182 130 Z', fill: '#FBC4D4', stroke: '#BE185D', labelAt: [40, 130],
          title: 'Hệ hô hấp',
          body: 'Đường dẫn khí và hai lá phổi: lấy O₂ vào máu, thải CO₂ ra ngoài.',
          facts: [['Gồm', 'mũi, họng, khí quản, phế quản, phổi'], ['Vai trò', 'trao đổi khí']],
        },
        {
          id: 'digestive', label: 'Hệ tiêu hóa', d: 'M150 190 C140 200 150 220 175 220 C195 220 200 200 190 190 Z M150 226 H196 V266 H150 Z', fill: '#F5B38A', stroke: '#B45309', labelAt: [40, 230],
          title: 'Hệ tiêu hóa',
          body: 'Ống tiêu hóa và tuyến tiêu hóa: biến đổi thức ăn thành chất đơn giản, hấp thụ vào máu, thải phần bã.',
          facts: [['Gồm', 'miệng → hậu môn; gan, tụy, tuyến nước bọt'], ['Vai trò', 'tiêu hóa, hấp thụ']],
        },
        {
          id: 'excretory', label: 'Hệ bài tiết', d: 'M140 210 a8 12 0 1 0 0.1 0 Z M200 210 a8 12 0 1 0 0.1 0 Z M142 234 L162 276 M200 234 L180 276 M160 280 a10 8 0 1 0 20 0 a10 8 0 1 0 -20 0 Z', stroke: '#7C3AED', strokeWidth: 3, fill: '#C4B5FD', labelAt: [228, 280],
          title: 'Hệ bài tiết (tiết niệu)',
          body: 'Hai quả thận lọc máu tạo nước tiểu, niệu quản dẫn xuống bàng quang, thải qua niệu đạo. Da và phổi cũng tham gia bài tiết.',
          facts: [['Gồm', 'thận, niệu quản, bàng quang, niệu đạo'], ['Vai trò', 'lọc máu, thải chất thải']],
        },
        {
          id: 'endocrine', label: 'Hệ nội tiết', d: 'M166 58 a4 4 0 1 0 8 0 a4 4 0 1 0 -8 0 Z M162 96 a8 5 0 1 0 16 0 a8 5 0 1 0 -16 0 Z M136 200 a5 4 0 1 0 10 0 a5 4 0 1 0 -10 0 Z M194 200 a5 4 0 1 0 10 0 a5 4 0 1 0 -10 0 Z', fill: '#34D399', stroke: '#047857', labelAt: [40, 96],
          title: 'Hệ nội tiết',
          body: 'Các tuyến tiết hormone thẳng vào máu: tuyến yên, tuyến giáp, tuyến tụy (đảo tụy), tuyến trên thận, tuyến sinh dục — điều hòa sinh trưởng, trao đổi chất, đường huyết.',
          facts: [['Tuyến yên', 'tuyến "chỉ huy"'], ['Tuyến giáp', 'thyroxine'], ['Đảo tụy', 'insulin, glucagon'], ['Trên thận', 'adrenaline']],
        },
      ],
      note: 'Chạm một hệ để tô nổi; chạm lần nữa (hoặc "Mở hệ này") để vào sơ đồ 3D của riêng hệ đó.',
    },
  },
};
