import type {PresetSpec} from './types';
import {industrialItems, organicItems, scienceItems} from './hoaFlowArt';

export const HOA_FLOW_PRESETS: Record<string, PresetSpec> = {
  CHEM_INDUSTRIAL_PROCESS: {
    family: 'PROCESS_STEPS',
    engine: 'CHEMISTRY',
    title: 'Sản xuất sulfuric acid theo phương pháp tiếp xúc',
    question: 'Trước khi bấm qua các công đoạn: em đoán vì sao người ta không hấp thụ SO₃ trực tiếp bằng nước? Sau khi đi hết: ghi điều kiện từng công đoạn em đọc được và chỗ em đoán sai. Bạn em nói "tăng nhiệt độ thật cao cho phản ứng nhanh là tốt nhất" — với phản ứng toả nhiệt 2SO₂ + O₂ ⇌ 2SO₃, em phản biện thế nào?',
    keywords: /san xuat (?:sulfuric acid|h2so4|axit sunfuric)|phuong phap tiep xuc|oleum|san xuat am(?:oniac|monia)|san xuat (?:axit nitric|nitric acid)|quy trinh san xuat acid/,
    examples: ['sản xuất sulfuric acid', 'phương pháp tiếp xúc', 'oleum', 'quy trình sản xuất acid'],
    data: {
      viewBox: [640, 280],
      hold: {name: 'nguyên tử S', token: 'S', path: [[112, 76], [272, 76], [446, 150], [538, 234], [480, 64]]},
      steps: [
        {title: 'Đốt nguyên liệu lấy SO₂', body: 'Đốt lưu huỳnh (hoặc quặng pyrite FeS₂) trong không khí khô: S + O₂ → SO₂. Khí được làm sạch bụi và hơi nước để không làm hỏng xúc tác.'},
        {title: 'Oxi hóa SO₂ thành SO₃', body: '2SO₂ + O₂ ⇌ 2SO₃ (ΔH < 0) ở 450–500 °C, xúc tác V₂O₅. Nhiệt độ vừa phải giữ tốc độ đủ nhanh mà cân bằng vẫn thuận lợi cho SO₃.'},
        {title: 'Hấp thụ SO₃ bằng H₂SO₄ 98 %', body: 'SO₃ được hấp thụ vào H₂SO₄ đặc tạo oleum H₂SO₄·nSO₃. Không dùng nước vì SO₃ + H₂O tỏa nhiều nhiệt, tạo sương mù acid khó thu hồi.'},
        {title: 'Pha loãng oleum', body: 'Pha oleum với lượng nước thích hợp để được H₂SO₄ có nồng độ mong muốn: H₂SO₄·nSO₃ + nH₂O → (n + 1)H₂SO₄.'},
        {title: 'Sản phẩm và tuần hoàn', body: 'Thu được H₂SO₄ 98 % dùng làm phân bón, hóa chất, ắc quy. Khí SO₂ chưa chuyển hóa được dẫn trở lại tháp tiếp xúc để tăng hiệu suất.'},
      ],
      items: industrialItems(),
      note: 'Sơ đồ rút gọn năm bước. Hiệu suất chuyển SO₂ thành SO₃ cao nhờ xúc tác V₂O₅ và nhiều tầng làm nguội.',
    },
  },

  CHEM_ORGANIC_REACTIONS: {
    family: 'PROCESS_STEPS',
    engine: 'CHEMISTRY',
    title: 'Cộng HBr vào propene theo quy tắc Markovnikov',
    question: 'Trước khi xem cơ chế: em đoán HBr cộng vào propene cho sản phẩm chính nào? Sau khi xem: ghi carbocation trung gian em thấy và chỗ em đoán sai. Một bạn thuộc quy tắc Markovnikov nhưng không giải thích được — độ bền carbocation em vừa xem giúp em giải thích thế nào?',
    keywords: /quy tac markovnikov|markovnikov|phan ung cong (?:hbr|vao (?:anken|alkene)|hydrogen halide)|carbocation|phan ung the va cong|phan ung ester? hoa|phan ung trung hop (?:anken|alkene)/,
    examples: ['quy tắc Markovnikov', 'phản ứng cộng HBr vào alkene', 'carbocation'],
    data: {
      viewBox: [640, 280],
      hold: {name: 'phân tử HBr', token: 'HBr', path: [[400, 60], [250, 70], [110, 72], [110, 130], [180, 200]]},
      steps: [
        {title: 'Chất tham gia', body: 'Propene CH₃–CH=CH₂ có liên kết đôi giàu electron π; HBr là tác nhân electrophile (H⁺ mang điện dương).'},
        {title: 'Hai hướng cộng H⁺', body: 'H⁺ có thể gắn vào C1 (tạo cation bậc II ở C2) hoặc vào C2 (tạo cation bậc I ở C1). Hai cation có độ bền khác nhau.'},
        {title: 'Cation bậc II bền hơn', body: 'Nhóm alkyl đẩy electron làm bền carbocation: bậc III > bậc II > bậc I, nên đường đi qua cation bậc II được ưu tiên.'},
        {title: 'Br⁻ tấn công cation', body: 'Anion Br⁻ cộng vào cation bậc II tạo 2-bromopropane CH₃–CHBr–CH₃, sản phẩm chính.'},
        {title: 'Quy tắc Markovnikov', body: 'Trong phản ứng cộng HX vào alkene bất đối, H gắn vào C mang nhiều H hơn, X gắn vào C mang ít H hơn. Sản phẩm phụ 1-bromopropane chỉ chiếm rất ít.'},
      ],
      items: organicItems(),
      note: 'Quy tắc Markovnikov là hệ quả của độ bền carbocation trung gian. Các phản ứng đặc trưng khác: thế (alkane + Cl₂, ánh sáng), cộng (alkene + H₂, Br₂), ester hóa (acid + alcohol ⇌ ester + H₂O, H₂SO₄ đặc).',
    },
  },

  CHEM_SCIENCE_PROCESS: {
    family: 'PROCESS_STEPS',
    engine: 'CHEMISTRY',
    title: 'Quy trình nghiên cứu khoa học trong hóa học',
    question: 'Trước khi xem các bước: em tự viết giả thuyết cho câu hỏi "nhiệt độ ảnh hưởng thế nào tới thời gian tan của viên sủi". Sau khi đi hết: ghi biến độc lập, biến phụ thuộc, biến cần giữ nguyên trong thiết kế của em. Bạn em đo ở nước nóng bằng cốc to, nước lạnh bằng cốc nhỏ — thí nghiệm đó sai ở đâu?',
    keywords: /quy trinh nghien cuu khoa hoc|phuong phap nghien cuu hoa hoc|gia thuyet khoa hoc|bien so doc lap|thiet ke thi nghiem|bao cao ket qua nghien cuu/,
    examples: ['quy trình nghiên cứu khoa học', 'phương pháp nghiên cứu hóa học', 'giả thuyết khoa học', 'thiết kế thí nghiệm'],
    data: {
      viewBox: [640, 280],
      hold: {name: 'mũi tên', item: 'cur', path: [[108, 132], [313, 132], [518, 132], [518, 262], [313, 262], [108, 262]]},
      steps: [
        {title: 'Đặt vấn đề', body: 'Từ quan sát: viên sủi tan nhanh hơn trong nước nóng. Câu hỏi nghiên cứu: nhiệt độ ảnh hưởng thế nào đến tốc độ phản ứng?'},
        {title: 'Đưa ra giả thuyết', body: 'Giả thuyết: nhiệt độ càng cao thì tốc độ phản ứng càng lớn vì va chạm hiệu quả nhiều hơn. Giả thuyết phải kiểm chứng được.'},
        {title: 'Thiết kế thí nghiệm', body: 'Biến độc lập: nhiệt độ nước. Biến phụ thuộc: thời gian tan hết. Giữ cố định: khối lượng viên, thể tích nước, khuấy.'},
        {title: 'Thu thập dữ liệu', body: 'Lặp lại mỗi mức nhiệt độ ít nhất ba lần, ghi bảng số liệu kèm đơn vị, tính giá trị trung bình và sai số.'},
        {title: 'Phân tích và kết luận', body: 'Vẽ đồ thị thời gian theo nhiệt độ, đối chiếu giả thuyết; nếu số liệu ủng hộ thì kết luận, nếu không thì điều chỉnh giả thuyết.'},
        {title: 'Trình bày và công bố', body: 'Viết báo cáo nêu mục tiêu, phương pháp, kết quả, hạn chế; để người khác kiểm chứng lại được.'},
      ],
      items: scienceItems(),
      note: 'Quy trình lặp lại: kết quả có thể đặt ra câu hỏi mới. An toàn thí nghiệm (kính, găng, thông gió) luôn được đánh giá ở bước thiết kế.',
    },
  },

  CHEM_SEPARATION: {
    family: 'ANATOMY_FLOW',
    engine: 'CHEMISTRY',
    title: 'Chưng cất phân đoạn dầu mỏ và các phương pháp tách chất',
    question: 'Trước khi đi theo tháp chưng cất: em đoán xăng hay dầu mazut thu được ở đỉnh tháp? Sau khi xem: ghi khoảng nhiệt độ sôi từng phân đoạn em đọc được và chỗ em đoán sai. Một bạn nói "chưng cất tách được từng chất tinh khiết ra khỏi dầu mỏ" — vì sao gọi là phân đoạn?',
    keywords: /chung cat (?:phan doan )?dau mo|thap chung cat|phan doan dau mo|phuong phap tach chat|chiet\b|ket tinh\b|sac ky|cracking|crackinh|tach chat ra khoi hon hop/,
    examples: ['chưng cất phân đoạn dầu mỏ', 'tháp chưng cất', 'phương pháp tách chất', 'cracking'],
    data: {
      viewBox: [520, 420],
      tour: ['furnace', 'residue', 'mazut', 'diesel', 'kerosene', 'gasoline', 'lpg'],
      flow: {label: 'Dầu thô đi vào rồi hơi bay lên', color: '#EA580C', d: 'M80 345 H230 M280 380 V50'},
      parts: [
        {id: 'furnace', label: 'Lò nung', d: 'M30 300 H130 V390 H30 Z', fill: '#FCA5A5', stroke: '#B91C1C', labelAt: [30, 292], title: 'Lò nung', body: 'Dầu thô được đun nóng tới khoảng 350–400 °C, hóa hơi phần lớn rồi đưa vào gần đáy tháp.', facts: [['Nhiệt độ', '≈ 350–400 °C']]},
        {id: 'lpg', label: 'Khí (LPG)', d: 'M220 40 H340 V90 H220 Z', fill: '#BFDBFE', stroke: '#1D4ED8', labelAt: [350, 70], title: 'Khí đốt, LPG', body: 'C₁–C₄, nhiệt độ sôi dưới 40 °C, ra ở đỉnh tháp.', facts: [['Số C', 'C₁–C₄'], ['Sôi', '< 40 °C'], ['Dùng', 'khí đốt, nguyên liệu hóa dầu']]},
        {id: 'gasoline', label: 'Xăng', d: 'M220 90 H340 V150 H220 Z', fill: '#BBF7D0', stroke: '#15803D', labelAt: [350, 125], title: 'Phân đoạn xăng', body: 'C₅–C₁₀, nhiệt độ sôi 40–180 °C. Dùng làm nhiên liệu động cơ xăng; chất lượng đo bằng chỉ số octane.', facts: [['Số C', 'C₅–C₁₀'], ['Sôi', '40–180 °C']]},
        {id: 'kerosene', label: 'Dầu hỏa', d: 'M220 150 H340 V210 H220 Z', fill: '#FEF08A', stroke: '#A16207', labelAt: [350, 185], title: 'Phân đoạn dầu hỏa (kerosene)', body: 'C₁₀–C₁₆, sôi 180–250 °C; nhiên liệu máy bay phản lực, đèn dầu.', facts: [['Số C', 'C₁₀–C₁₆'], ['Sôi', '180–250 °C']]},
        {id: 'diesel', label: 'Diesel', d: 'M220 210 H340 V270 H220 Z', fill: '#FDBA74', stroke: '#C2410C', labelAt: [350, 245], title: 'Phân đoạn diesel', body: 'C₁₄–C₂₀, sôi 250–350 °C; nhiên liệu cho động cơ diesel; đo bằng chỉ số cetane.', facts: [['Số C', 'C₁₄–C₂₀'], ['Sôi', '250–350 °C']]},
        {id: 'mazut', label: 'Mazut', d: 'M220 270 H340 V325 H220 Z', fill: '#D6D3D1', stroke: '#57534E', labelAt: [350, 302], title: 'Phân đoạn mazut', body: 'C₂₀–C₇₀, sôi trên 350 °C; nhiên liệu đốt lò, tàu biển; còn được cracking để tạo xăng và nguyên liệu hóa dầu.', facts: [['Số C', 'C₂₀–C₇₀'], ['Sôi', '> 350 °C'], ['Xử lí', 'cracking tạo hydrocarbon nhẹ']]},
        {id: 'residue', label: 'Cặn (bitum)', d: 'M220 325 H340 V380 H220 Z', fill: '#78716C', stroke: '#1C1917', labelAt: [350, 360], title: 'Cặn chưng cất, bitum', body: 'Hydrocarbon rất nặng không bay hơi; dùng làm nhựa đường, được chưng cất chân không để lấy thêm dầu nhờn.', facts: [['Dùng', 'nhựa đường, dầu nhờn']]},
      ],
      note: 'Quy tắc chung: nhiệt độ sôi giảm từ đáy lên đỉnh tháp, nên chất nhẹ lên cao. Các phương pháp tách khác: chiết (dựa vào độ tan), kết tinh (độ tan thay đổi theo nhiệt độ), sắc kí (tốc độ di chuyển khác nhau).',
    },
  },

  CHEM_METALLURGY: {
    family: 'ANATOMY_FLOW',
    engine: 'CHEMISTRY',
    title: 'Lò cao luyện gang: các vùng phản ứng',
    question: 'Trước khi đi theo lò cao: em đoán chất nào trực tiếp khử iron oxide ở phần lớn lò? Sau khi xem: ghi các vùng nhiệt độ và phản ứng em đọc được, chỗ em đoán sai. Bạn em nói "đá vôi cho vào để cung cấp carbon" — vai trò thật của đá vôi em thấy trong mô phỏng là gì?',
    keywords: /lo cao|luyen gang|luyen thep|san xuat gang|tach kim loai|an mon dien hoa|hop kim|quang sat|khu oxi(?:t|de) kim loai/,
    examples: ['lò cao luyện gang', 'sản xuất gang', 'luyện thép', 'ăn mòn điện hóa'],
    data: {
      viewBox: [520, 440],
      tour: ['charge', 'zone1', 'zone2', 'zone3', 'combustion', 'hearth'],
      flow: {label: 'Nguyên liệu đi xuống, khí CO đi lên', color: '#EA580C', d: 'M230 50 V360 M290 380 V60'},
      parts: [
        {id: 'charge', label: 'Cửa nạp liệu', d: 'M200 20 H320 V60 H200 Z', fill: '#E7E5E4', stroke: '#44403C', labelAt: [330, 44], title: 'Cửa nạp liệu', body: 'Nạp từ trên xuống: quặng sắt (Fe₂O₃, Fe₃O₄), than cốc và đá vôi. Khí lò (CO, CO₂, N₂) thoát ra ở đỉnh và được tận dụng.', facts: [['Nguyên liệu', 'quặng sắt, than cốc, đá vôi']]},
        {id: 'zone1', label: 'Vùng 200–700 °C', d: 'M185 60 H335 V140 H185 Z', fill: '#FDE68A', stroke: '#A16207', labelAt: [345, 104], title: 'Vùng 200–700 °C', body: 'CO khử iron oxide bậc cao: 3Fe₂O₃ + CO → 2Fe₃O₄ + CO₂.', facts: [['Phản ứng', '3Fe₂O₃ + CO → 2Fe₃O₄ + CO₂']]},
        {id: 'zone2', label: 'Vùng 700–1000 °C', d: 'M170 140 H350 V215 H170 Z', fill: '#FDBA74', stroke: '#C2410C', labelAt: [358, 180], title: 'Vùng 700–1000 °C', body: 'Fe₃O₄ + CO → 3FeO + CO₂. Đá vôi phân hủy: CaCO₃ → CaO + CO₂.', facts: [['Phản ứng', 'Fe₃O₄ + CO → 3FeO + CO₂'], ['Đá vôi', 'CaCO₃ → CaO + CO₂']]},
        {id: 'zone3', label: 'Vùng 1000–1500 °C', d: 'M155 215 H365 V290 H155 Z', fill: '#FCA5A5', stroke: '#B91C1C', labelAt: [372, 256], title: 'Vùng 1000–1500 °C', body: 'FeO + CO → Fe + CO₂. Tạo xỉ: CaO + SiO₂ → CaSiO₃ (xỉ nổi trên gang lỏng).', facts: [['Phản ứng', 'FeO + CO → Fe + CO₂'], ['Xỉ', 'CaO + SiO₂ → CaSiO₃']]},
        {id: 'combustion', label: 'Vùng cháy ≈ 1800 °C', d: 'M170 290 H350 V350 H170 Z', fill: '#EF4444', stroke: '#7F1D1D', labelAt: [358, 322], title: 'Vùng cháy', body: 'Không khí nóng thổi vào đốt than cốc: C + O₂ → CO₂; rồi CO₂ + C → 2CO tạo chất khử CO.', facts: [['Phản ứng', 'C + O₂ → CO₂; CO₂ + C → 2CO']]},
        {id: 'hearth', label: 'Nồi lò, gang lỏng', d: 'M190 350 H330 V395 H190 Z', fill: '#9CA3AF', stroke: '#1F2937', labelAt: [340, 376], title: 'Nồi lò', body: 'Gang lỏng (Fe với 2–5 % C) chảy xuống đáy, xỉ nhẹ hơn nổi lên trên; cả hai được tháo ra qua lỗ riêng.', facts: [['Gang', '2–5 % C'], ['Tháo', 'gang và xỉ qua hai lỗ riêng']]},
      ],
      note: 'Khử iron oxide bằng CO là phản ứng chủ yếu trong lò cao; thép được luyện từ gang bằng cách oxi hóa bớt carbon và tạp chất. Ăn mòn điện hóa của sắt xảy ra khi có cặp Fe–C hoặc Fe–kim loại yếu hơn trong dung dịch điện li.',
    },
  },
};
