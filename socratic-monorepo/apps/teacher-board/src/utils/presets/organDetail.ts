/**
 * Khung chi tiết của từng cơ quan (atlas cơ thể người): chạm một cơ quan trong sơ đồ cả hệ → khung chỉ còn cơ quan đó, phóng to, bổ ra,
 * chạm từng phần nhỏ để xem cấu tạo và chức năng. Nội dung theo KHTN 8 (Sinh học cơ thể người) và Sinh học 11.
 * Hình 3D dựng thủ tục trong `engines/families/Scenes3DDetail.tsx` (mỗi phần một lưới cùng id).
 */
export interface DetailPart {
  id: string;
  /** tên ngắn hiện trên mô hình */
  label: string;
  title: string;
  body: string;
  facts?: [string, string][];
}
export interface OrganDetailData {
  title: string;
  /** câu hướng dẫn ngắn dưới tiêu đề */
  lead: string;
  parts: DetailPart[];
  tour: string[];
  note?: string;
}

export const ORGAN_DETAIL: Record<string, OrganDetailData> = {
  stomach: {
    title: 'Dạ dày',
    lead: 'Dạ dày bổ dọc (nửa trước được cắt bỏ để thấy bên trong): chạm từng phần để xem cấu tạo, dịch vị và cách thức ăn được biến đổi.',
    parts: [
      {id: 'cardia', label: 'Tâm vị', title: 'Tâm vị (cửa vào)', body: 'Chỗ thực quản đổ vào dạ dày, có cơ thắt tâm vị. Cơ này mở khi nuốt và đóng lại để dịch vị không trào ngược lên thực quản (trào ngược gây ợ nóng).', facts: [['Vị trí', 'nối thực quản – dạ dày'], ['Cơ thắt', 'chống trào ngược dịch vị']]},
      {id: 'fundus', label: 'Đáy vị', title: 'Đáy vị (phình vị) — phần trên, vùng thượng vị', body: 'Phần phình tròn cao nhất, nằm trên mức tâm vị, thường chứa một túi khí nuốt vào. Cùng với thân vị là nơi chứa tạm thức ăn và tiết phần lớn dịch vị.', facts: [['Vùng', 'thượng vị (trên rốn, dưới mũi ức)'], ['Chứa', 'khí, thức ăn mới vào'], ['Tuyến', 'tiết HCl, pepsinogen']]},
      {id: 'body', label: 'Thân vị', title: 'Thân vị', body: 'Phần lớn nhất của dạ dày, giữa đáy vị và hang vị. Thành có nhiều tuyến vị: tế bào viền tiết HCl, tế bào chính tiết pepsinogen, tế bào cổ tuyến tiết chất nhầy.', facts: [['Bờ cong nhỏ', 'phía phải, ngắn'], ['Bờ cong lớn', 'phía trái, dài'], ['Dung tích dạ dày', '≈ 1–1,5 L (giãn được tới ~3 L)']]},
      {id: 'antrum', label: 'Hang vị', title: 'Hang vị — phần dưới (hạ vị)', body: 'Phần ngang, hẹp dần về môn vị. Co bóp mạnh nhất ở đây: nghiền, trộn thức ăn với dịch vị thành dịch sệt (vị trấp). Tế bào G ở hang vị tiết hormone gastrin kích thích tiết dịch vị.', facts: [['Co bóp', 'mạnh nhất, nghiền trộn'], ['Hormone', 'gastrin']]},
      {id: 'pylorus', label: 'Môn vị', title: 'Môn vị (cửa ra)', body: 'Cửa nối dạ dày với tá tràng, có cơ thắt môn vị dày. Cơ mở từng chút một để đẩy từng lượng nhỏ vị trấp xuống ruột non, phù hợp với tốc độ tiêu hóa ở ruột.', facts: [['Nối với', 'tá tràng'], ['Cơ thắt', 'điều hòa lượng thức ăn xuống ruột']]},
      {id: 'mucosa', label: 'Niêm mạc, nếp gấp', title: 'Niêm mạc và các nếp gấp', body: 'Lớp trong cùng nhăn thành nhiều nếp gấp dọc (giãn ra khi dạ dày đầy). Niêm mạc có hàng triệu tuyến vị và được phủ một lớp chất nhầy kiềm bảo vệ, không bị HCl và pepsin tự tiêu hóa.', facts: [['Bảo vệ', 'lớp chất nhầy + HCO₃⁻'], ['Khi hỏng', 'viêm, loét dạ dày (vi khuẩn H. pylori, thuốc giảm đau…)']]},
      {id: 'muscle', label: 'Lớp cơ', title: 'Thành dạ dày: 4 lớp, lớp cơ dày', body: 'Từ ngoài vào trong: màng bọc (thanh mạc), lớp cơ, lớp dưới niêm mạc, lớp niêm mạc. Lớp cơ rất dày gồm ba lớp: cơ dọc, cơ vòng và cơ chéo, co bóp theo nhiều hướng để nhào trộn thức ăn.', facts: [['Lớp cơ', 'dọc · vòng · chéo'], ['Tiêu hóa cơ học', 'co bóp, nhào trộn']]},
      {id: 'juice', label: 'Dịch vị', title: 'Dịch vị (dịch dạ dày)', body: 'Mỗi ngày tiết khoảng 1,5–2,5 lít, rất acid (pH ≈ 1,5–2). Gồm nước, HCl, enzyme pepsin (dạng pepsinogen được HCl hoạt hóa), chất nhầy. Pepsin cắt protein thành các chuỗi peptide ngắn; HCl diệt khuẩn và tạo môi trường cho pepsin.', facts: [['Lượng', '1,5–2,5 L/ngày'], ['pH', '≈ 1,5–2'], ['Thành phần', 'nước, HCl, pepsin, chất nhầy'], ['Protein →', 'peptide']]},
    ],
    tour: ['cardia', 'fundus', 'body', 'mucosa', 'juice', 'antrum', 'pylorus', 'muscle'],
  },
  liver: {
    title: 'Gan và túi mật',
    lead: 'Gan nhìn từ trước, hơi nghiêng: chạm thùy gan, mạch máu, đường mật và tiểu thùy gan phóng to bên cạnh.',
    parts: [
      {id: 'right', label: 'Thùy phải', title: 'Thùy gan phải', body: 'Gan là cơ quan nội tạng lớn nhất (≈ 1,5 kg), nằm dưới cơ hoành bên phải. Thùy phải lớn hơn thùy trái rất nhiều.', facts: [['Khối lượng gan', '≈ 1,4–1,6 kg'], ['Vị trí', 'dưới cơ hoành, bên phải ổ bụng']]},
      {id: 'left', label: 'Thùy trái', title: 'Thùy gan trái', body: 'Ngăn với thùy phải bởi dây chằng liềm; chồm sang trái, nằm trên dạ dày.', facts: [['Ngăn cách', 'dây chằng liềm']]},
      {id: 'gall', label: 'Túi mật', title: 'Túi mật', body: 'Túi hình quả lê dưới thùy phải, chứa và cô đặc dịch mật do gan tiết ra. Khi thức ăn béo xuống tá tràng, túi mật co bóp đẩy mật xuống ruột.', facts: [['Dung tích', '≈ 30–50 mL'], ['Bệnh hay gặp', 'sỏi mật']]},
      {id: 'duct', label: 'Ống mật chủ', title: 'Đường mật và dịch mật', body: 'Mật đi từ gan theo ống gan, qua ống túi mật, rồi theo ống mật chủ đổ vào tá tràng (cùng chỗ với ống tụy). Muối mật nhũ tương hóa lipid thành giọt nhỏ để lipase tác dụng; mật không chứa enzyme.', facts: [['Lượng mật', '≈ 0,5–1 L/ngày'], ['Tác dụng', 'nhũ tương hóa lipid'], ['Màu', 'sắc tố mật (từ hồng cầu già)']]},
      {id: 'portal', label: 'Tĩnh mạch cửa', title: 'Tĩnh mạch cửa gan', body: 'Đưa máu từ ruột (giàu chất dinh dưỡng vừa hấp thụ) về gan. Gan giữ lại, chuyển hóa và khử độc trước khi máu về tim: điều hòa đường huyết (dự trữ glycogen), tổng hợp protein huyết tương.', facts: [['Mang', 'máu giàu dinh dưỡng từ ruột'], ['Chiếm', '≈ 75 % máu tới gan']]},
      {id: 'artery', label: 'Động mạch gan', title: 'Động mạch gan', body: 'Mang máu giàu O₂ từ động mạch chủ bụng nuôi tế bào gan.', facts: [['Mang', 'máu giàu O₂'], ['Chiếm', '≈ 25 % máu tới gan']]},
      {id: 'vein', label: 'Tĩnh mạch gan', title: 'Tĩnh mạch gan → tĩnh mạch chủ dưới', body: 'Máu đã qua gan (đã lọc, chuyển hóa) đổ về tĩnh mạch chủ dưới rồi về tim.', facts: [['Đổ vào', 'tĩnh mạch chủ dưới']]},
      {id: 'lobule', label: 'Tiểu thùy gan', title: 'Tiểu thùy gan (phóng to)', body: 'Đơn vị cấu tạo của gan, hình lục giác: tế bào gan xếp thành dãy tỏa từ tĩnh mạch trung tâm; ở các góc là bộ ba cửa (nhánh tĩnh mạch cửa, động mạch gan, ống mật). Tế bào gan tiết mật, dự trữ glycogen, khử độc (rượu, thuốc, NH₃ → urê).', facts: [['Hình', 'lục giác, ≈ 1 mm'], ['Chức năng tế bào gan', 'tiết mật, dự trữ glycogen, khử độc, tạo urê']]},
    ],
    tour: ['right', 'left', 'portal', 'artery', 'lobule', 'vein', 'duct', 'gall'],
  },
  small: {
    title: 'Ruột non',
    lead: 'Ruột non dài 5–6 m, cuộn trong ổ bụng: tá tràng hình chữ C, hỗng tràng, hồi tràng; bên cạnh là một đoạn niêm mạc phóng to với lông ruột.',
    parts: [
      {id: 'duodenum', label: 'Tá tràng', title: 'Tá tràng', body: 'Đoạn đầu (~25 cm) hình chữ C ôm lấy đầu tụy. Nhận vị trấp từ dạ dày, dịch mật (ống mật chủ) và dịch tụy (ống tụy) đổ vào cùng một chỗ.', facts: [['Dài', '≈ 25 cm'], ['Nhận', 'mật, dịch tụy, vị trấp']]},
      {id: 'jejunum', label: 'Hỗng tràng', title: 'Hỗng tràng', body: 'Khoảng 2/5 phần sau tá tràng, thành dày, nhiều nếp gấp và lông ruột: nơi tiêu hóa và hấp thụ mạnh nhất.', facts: [['Chiếm', '≈ 2/5 phần còn lại'], ['Đặc điểm', 'nhiều nếp gấp, hấp thụ mạnh']]},
      {id: 'ileum', label: 'Hồi tràng', title: 'Hồi tràng', body: 'Phần cuối (≈ 3/5), đổ vào manh tràng của ruột già qua van hồi manh tràng. Hấp thụ muối mật và vitamin B12.', facts: [['Chiếm', '≈ 3/5'], ['Hấp thụ đặc biệt', 'vitamin B12, muối mật']]},
      {id: 'villi', label: 'Lông ruột', title: 'Lông ruột và vi nhung mao (phóng to)', body: 'Niêm mạc gấp nếp, trên nếp có lông ruột (≈ 1 mm), mỗi tế bào trên lông ruột lại có vi nhung mao: diện tích hấp thụ ≈ 250–300 m². Trong mỗi lông ruột có mao mạch máu (nhận đường đơn, amino acid) và mạch bạch huyết (nhận lipid).', facts: [['Diện tích', '≈ 250–300 m²'], ['Mao mạch máu', 'đường đơn, amino acid → tĩnh mạch cửa'], ['Mạch bạch huyết', 'lipid (glycerol, acid béo)']]},
      {id: 'juice', label: 'Dịch ruột, dịch tụy, mật', title: 'Các dịch tiêu hóa ở ruột non', body: 'Dịch tụy (amylase, lipase, trypsin, chymotrypsin), dịch ruột (maltase, lactase, sucrase, peptidase) và mật cùng tác dụng trong môi trường kiềm nhẹ: biến đổi hoàn toàn tinh bột, protein, lipid thành chất đơn giản hấp thụ được.', facts: [['Tinh bột →', 'glucose'], ['Protein →', 'amino acid'], ['Lipid →', 'glycerol + acid béo'], ['pH', 'kiềm nhẹ ≈ 7,5–8']]},
      {id: 'mesentery', label: 'Mạc treo', title: 'Mạc treo ruột', body: 'Màng giữ các quai ruột non vào thành bụng sau, chứa mạch máu, mạch bạch huyết và dây thần kinh đi tới ruột.', facts: [['Chứa', 'mạch máu, bạch huyết, thần kinh']]},
    ],
    tour: ['duodenum', 'juice', 'jejunum', 'villi', 'ileum', 'mesentery'],
  },
  large: {
    title: 'Ruột già',
    lead: 'Ruột già (≈ 1,5 m) như một khung bao quanh ruột non: chạm từng đoạn từ manh tràng đến hậu môn.',
    parts: [
      {id: 'cecum', label: 'Manh tràng', title: 'Manh tràng và ruột thừa', body: 'Đoạn đầu của ruột già, nhận thức ăn từ hồi tràng qua van hồi manh tràng (ngăn trào ngược). Ruột thừa là ống nhỏ cụt treo ở manh tràng, có mô bạch huyết; viêm ruột thừa cần mổ cấp cứu.', facts: [['Van hồi manh tràng', 'một chiều'], ['Ruột thừa', '≈ 8–10 cm, mô bạch huyết']]},
      {id: 'ascending', label: 'Kết tràng lên', title: 'Kết tràng lên', body: 'Đi lên dọc bên phải ổ bụng. Hấp thụ phần lớn nước và muối khoáng còn lại, dịch lỏng đặc dần.', facts: [['Hấp thụ', 'nước, muối khoáng']]},
      {id: 'transverse', label: 'Kết tràng ngang', title: 'Kết tràng ngang', body: 'Vắt ngang dưới gan và dạ dày. Vi khuẩn có lợi ở ruột già lên men chất xơ, tổng hợp vitamin K và một số vitamin nhóm B.', facts: [['Vi khuẩn có lợi', 'lên men chất xơ, tạo vitamin K, B']]},
      {id: 'descending', label: 'Kết tràng xuống', title: 'Kết tràng xuống và kết tràng sigma', body: 'Đi xuống bên trái rồi uốn hình chữ S (sigma) trước khi vào trực tràng. Thành có các bướu phình (túi kết tràng) do dải cơ dọc ngắn hơn ống ruột.', facts: [['Hình dạng', 'túi phình, dải cơ dọc']]},
      {id: 'rectum', label: 'Trực tràng', title: 'Trực tràng', body: 'Đoạn thẳng cuối (~12 cm), chứa phân. Phân đầy làm căng thành trực tràng gây phản xạ đại tiện.', facts: [['Dài', '≈ 12 cm'], ['Phản xạ', 'đại tiện khi căng']]},
      {id: 'anus', label: 'Hậu môn', title: 'Ống hậu môn', body: 'Có cơ thắt trong (cơ trơn, tự động) và cơ thắt ngoài (cơ vân, theo ý muốn), giữ phân và thải phân ra ngoài.', facts: [['Cơ thắt trong', 'không theo ý muốn'], ['Cơ thắt ngoài', 'theo ý muốn']]},
    ],
    tour: ['cecum', 'ascending', 'transverse', 'descending', 'rectum', 'anus'],
  },
  lungs: {
    title: 'Hai lá phổi và cây phế quản',
    lead: 'Phổi nhìn từ trước, nửa trước bỏ đi để thấy cây phế quản; bên cạnh là một chùm phế nang phóng to có mao mạch bao quanh.',
    parts: [
      {id: 'trachea', label: 'Khí quản', title: 'Khí quản', body: 'Ống dài ~10–12 cm, có 15–20 vòng sụn hình chữ C giữ ống luôn mở; niêm mạc có lông rung và chất nhầy giữ, quét bụi ra ngoài.', facts: [['Vòng sụn', '15–20, hình chữ C'], ['Niêm mạc', 'lông rung + chất nhầy']]},
      {id: 'bronchi', label: 'Phế quản', title: 'Phế quản và tiểu phế quản', body: 'Khí quản chia hai phế quản gốc, rồi phân nhánh khoảng 20 lần (cây phế quản) thành tiểu phế quản không còn sụn, tận cùng ở các túi phế nang.', facts: [['Phân nhánh', '≈ 20–23 bậc'], ['Tiểu phế quản', 'không còn sụn, có cơ trơn']]},
      {id: 'rightLung', label: 'Phổi phải', title: 'Phổi phải: 3 thùy', body: 'Phổi phải to hơn, có 3 thùy (trên, giữa, dưới) ngăn bởi các rãnh liên thùy.', facts: [['Số thùy', '3']]},
      {id: 'leftLung', label: 'Phổi trái', title: 'Phổi trái: 2 thùy', body: 'Phổi trái nhỏ hơn, chỉ có 2 thùy, có chỗ lõm (khuyết tim) dành chỗ cho tim.', facts: [['Số thùy', '2'], ['Khuyết tim', 'chỗ cho tim']]},
      {id: 'pleura', label: 'Màng phổi', title: 'Màng phổi', body: 'Hai lớp màng (lá thành dính vào lồng ngực, lá tạng bọc phổi), giữa là khoang có chút dịch: giảm ma sát và giúp phổi giãn theo lồng ngực khi thở.', facts: [['Cấu tạo', 'hai lá, giữa có dịch']]},
      {id: 'alveoli', label: 'Phế nang', title: 'Phế nang (phóng to)', body: 'Túi khí nhỏ thành mỏng một lớp tế bào, bao quanh bởi lưới mao mạch dày đặc. O₂ khuếch tán từ phế nang vào máu, CO₂ đi ngược lại, theo chênh lệch phân áp.', facts: [['Số lượng', '300–700 triệu'], ['Diện tích', '≈ 70–100 m²'], ['Trao đổi khí', 'khuếch tán']]},
      {id: 'vessels', label: 'Mạch phổi', title: 'Động mạch phổi và tĩnh mạch phổi', body: 'Động mạch phổi (xanh) mang máu nghèo O₂ từ tâm thất phải tới mao mạch phế nang; tĩnh mạch phổi (đỏ) đưa máu giàu O₂ về tâm nhĩ trái.', facts: [['Động mạch phổi', 'máu nghèo O₂'], ['Tĩnh mạch phổi', 'máu giàu O₂']]},
      {id: 'diaphragm', label: 'Cơ hoành', title: 'Cơ hoành', body: 'Vòm cơ ngăn ngực và bụng. Hít vào: cơ hoành co, dẹt xuống, lồng ngực rộng ra, khí tràn vào phổi; thở ra: cơ dãn, vòm nhô lên.', facts: [['Hít vào', 'co, hạ xuống'], ['Thở ra', 'dãn, nhô lên']]},
    ],
    tour: ['trachea', 'bronchi', 'rightLung', 'leftLung', 'alveoli', 'vessels', 'pleura', 'diaphragm'],
  },
  kidney: {
    title: 'Quả thận (bổ dọc)',
    lead: 'Thận bổ dọc: vỏ thận, tủy thận với các tháp thận, bể thận, niệu quản và mạch thận. Mỗi thận có khoảng 1 triệu nephron.',
    parts: [
      {id: 'cortex', label: 'Vỏ thận', title: 'Vỏ thận', body: 'Lớp ngoài, màu đỏ nâu, chứa cầu thận và ống lượn của các nephron: nơi lọc máu tạo nước tiểu đầu.', facts: [['Chứa', 'cầu thận, nang Bowman, ống lượn'], ['Lọc', '≈ 180 L nước tiểu đầu/ngày']]},
      {id: 'medulla', label: 'Tủy thận', title: 'Tủy thận (tháp thận)', body: 'Lớp trong gồm 8–18 tháp thận hình nón, chứa quai Henle và ống góp: tái hấp thu nước, cô đặc nước tiểu. Đỉnh tháp (nhú thận) đổ nước tiểu vào đài thận.', facts: [['Số tháp', '8–18'], ['Chức năng', 'cô đặc nước tiểu']]},
      {id: 'pelvis', label: 'Bể thận', title: 'Đài thận và bể thận', body: 'Các đài thận hứng nước tiểu từ nhú thận, gom lại thành bể thận hình phễu rồi đổ vào niệu quản.', facts: [['Nước tiểu chính thức', '≈ 1,5 L/ngày']]},
      {id: 'ureter', label: 'Niệu quản', title: 'Niệu quản → bàng quang', body: 'Ống dài ~25–30 cm, nhu động đẩy nước tiểu từ bể thận xuống bàng quang; bàng quang chứa tạm rồi thải qua niệu đạo.', facts: [['Dài', '≈ 25–30 cm'], ['Bàng quang', 'chứa ≈ 300–500 mL']]},
      {id: 'artery', label: 'Động mạch thận', title: 'Động mạch thận', body: 'Nhánh của động mạch chủ bụng, đưa máu tới thận để lọc: khoảng 1/5 lượng máu tim bơm ra mỗi phút đi qua thận.', facts: [['Lưu lượng', '≈ 1,2 L/phút (~20 % cung lượng tim)']]},
      {id: 'vein', label: 'Tĩnh mạch thận', title: 'Tĩnh mạch thận', body: 'Máu đã lọc sạch chất thải rời thận về tĩnh mạch chủ dưới.', facts: [['Đổ vào', 'tĩnh mạch chủ dưới']]},
      {id: 'nephron', label: 'Nephron', title: 'Nephron (đơn vị chức năng)', body: 'Mỗi thận có khoảng 1 triệu nephron, mỗi nephron gồm cầu thận + nang Bowman (ở vỏ) và ống thận (ống lượn gần, quai Henle, ống lượn xa) đổ vào ống góp. Lọc → tái hấp thu → tiết thêm.', facts: [['Số lượng', '≈ 1 triệu/thận'], ['Ba giai đoạn', 'lọc, tái hấp thu, tiết']]},
      {id: 'capsule', label: 'Bao thận', title: 'Bao xơ và lớp mỡ quanh thận', body: 'Bao xơ mỏng bọc ngoài vỏ thận; ngoài cùng là lớp mỡ đệm giữ thận ở vị trí và chống va đập.', facts: [['Vị trí thận', 'hai bên cột sống, ngang đốt ngực XII – thắt lưng III']]},
    ],
    tour: ['capsule', 'cortex', 'nephron', 'medulla', 'pelvis', 'ureter', 'artery', 'vein'],
  },
  brain: {
    title: 'Bộ não',
    lead: 'Não nhìn nghiêng từ bên trái: bốn thùy của đại não, tiểu não và thân não nối xuống tủy sống. Chạm từng vùng để xem chức năng.',
    parts: [
      {id: 'frontal', label: 'Thùy trán', title: 'Thùy trán', body: 'Phía trước rãnh trung tâm: suy nghĩ, lập kế hoạch, ra quyết định, tính cách; có vùng vận động (điều khiển cử động có ý thức) và vùng vận động ngôn ngữ (vùng Broca, nói).', facts: [['Vùng vận động', 'cử động theo ý muốn'], ['Vùng Broca', 'nói'], ['Chức năng cao', 'tư duy, kế hoạch']]},
      {id: 'parietal', label: 'Thùy đỉnh', title: 'Thùy đỉnh', body: 'Sau rãnh trung tâm: vùng cảm giác thân thể (xúc giác, nóng lạnh, đau), định hướng không gian.', facts: [['Vùng cảm giác', 'xúc giác, nhiệt, đau'], ['Khác', 'định hướng không gian']]},
      {id: 'temporal', label: 'Thùy thái dương', title: 'Thùy thái dương', body: 'Dưới rãnh bên: vùng thính giác, vùng hiểu tiếng nói và chữ viết (vùng Wernicke), trí nhớ.', facts: [['Vùng thính giác', 'nghe'], ['Vùng Wernicke', 'hiểu tiếng nói']]},
      {id: 'occipital', label: 'Thùy chẩm', title: 'Thùy chẩm', body: 'Phía sau cùng của đại não: vùng thị giác, nhận và phân tích hình ảnh từ mắt.', facts: [['Vùng', 'thị giác']]},
      {id: 'cerebellum', label: 'Tiểu não', title: 'Tiểu não', body: 'Nằm sau thân não, dưới thùy chẩm: điều hòa, phối hợp các cử động phức tạp và giữ thăng bằng cơ thể (say rượu làm tiểu não bị ảnh hưởng nên đi loạng choạng).', facts: [['Chức năng', 'thăng bằng, phối hợp cử động']]},
      {id: 'brainstem', label: 'Thân não', title: 'Thân não (não giữa, cầu não, hành não)', body: 'Nối đại não với tủy sống; có trung khu điều khiển các hoạt động sống: hô hấp, tim mạch, nuốt, ho, hắt hơi (hành não). Tổn thương hành não rất nguy hiểm.', facts: [['Gồm', 'não giữa, cầu não, hành não'], ['Trung khu', 'hô hấp, tim mạch, phản xạ nuốt']]},
      {id: 'diencephalon', label: 'Não trung gian', title: 'Não trung gian (đồi thị, vùng dưới đồi)', body: 'Nằm sâu giữa hai bán cầu: đồi thị là trạm chuyển tiếp cảm giác; vùng dưới đồi điều hòa thân nhiệt, đói khát, nội tiết (qua tuyến yên).', facts: [['Vùng dưới đồi', 'thân nhiệt, đói khát, nội tiết'], ['Tuyến yên', 'treo dưới vùng dưới đồi']]},
      {id: 'sulcus', label: 'Khe, rãnh', title: 'Khe, rãnh và khúc cuộn não', body: 'Vỏ não là lớp chất xám dày 2–3 mm, gấp nếp thành nhiều khúc cuộn, rãnh: diện tích tới ~2 300 cm². Rãnh trung tâm ngăn thùy trán – thùy đỉnh, rãnh bên ngăn thùy thái dương.', facts: [['Vỏ não', 'chất xám, dày 2–3 mm'], ['Diện tích', '≈ 2 300 cm²'], ['Số nơron', '≈ 86 tỉ (cả não)']]},
    ],
    tour: ['frontal', 'parietal', 'temporal', 'occipital', 'sulcus', 'diencephalon', 'cerebellum', 'brainstem'],
  },
  spinal: {
    title: 'Tủy sống (lát cắt ngang)',
    lead: 'Một đoạn tủy sống nằm trong đốt sống, lát cắt ngang ở trên: chất xám hình cánh bướm ở giữa, chất trắng bao ngoài, rễ trước và rễ sau tạo nên dây thần kinh tủy.',
    parts: [
      {id: 'gray', label: 'Chất xám', title: 'Chất xám (hình chữ H)', body: 'Ở giữa, hình cánh bướm: gồm thân nơron. Là căn cứ (trung khu) của các phản xạ không điều kiện như phản xạ đầu gối, rụt tay khi chạm vật nóng.', facts: [['Thành phần', 'thân nơron'], ['Chức năng', 'trung khu phản xạ không điều kiện']]},
      {id: 'white', label: 'Chất trắng', title: 'Chất trắng', body: 'Bao quanh chất xám: gồm sợi trục có bao myelin, tạo các đường dẫn truyền lên (cảm giác) não và xuống (vận động) từ não.', facts: [['Thành phần', 'sợi trục có myelin'], ['Chức năng', 'dẫn truyền lên và xuống']]},
      {id: 'dorsal', label: 'Rễ sau', title: 'Rễ sau (rễ cảm giác) và hạch rễ sau', body: 'Mang xung cảm giác từ cơ quan thụ cảm vào tủy; thân nơron cảm giác nằm trong hạch rễ sau (chỗ phình). Cắt rễ sau: mất cảm giác vùng đó.', facts: [['Dẫn', 'xung cảm giác (hướng tâm)']]},
      {id: 'ventral', label: 'Rễ trước', title: 'Rễ trước (rễ vận động)', body: 'Mang xung vận động từ tủy ra cơ. Cắt rễ trước: vẫn cảm giác được nhưng không cử động được vùng đó.', facts: [['Dẫn', 'xung vận động (li tâm)']]},
      {id: 'nerve', label: 'Dây thần kinh tủy', title: 'Dây thần kinh tủy', body: 'Rễ trước và rễ sau nhập lại thành dây thần kinh pha. Có 31 đôi dây thần kinh tủy chui ra qua lỗ giữa các đốt sống.', facts: [['Số đôi', '31'], ['Loại', 'dây pha (cảm giác + vận động)']]},
      {id: 'canal', label: 'Ống tủy', title: 'Ống tủy trung tâm', body: 'Ống nhỏ ở giữa chất xám, chứa dịch não tủy, thông với các não thất.', facts: [['Chứa', 'dịch não tủy']]},
      {id: 'meninges', label: 'Màng tủy', title: 'Màng tủy', body: 'Ba lớp màng bọc tủy (màng cứng, màng nhện, màng nuôi); giữa màng nhện và màng nuôi có dịch não tủy đệm, bảo vệ tủy.', facts: [['Ba lớp', 'màng cứng · màng nhện · màng nuôi']]},
      {id: 'vertebra', label: 'Đốt sống', title: 'Đốt sống (cột sống)', body: 'Tủy sống dài khoảng 45 cm nằm trong ống sống, đi từ đốt sống cổ I tới đốt thắt lưng II, được cột sống bảo vệ.', facts: [['Dài tủy', '≈ 45 cm'], ['Từ', 'đốt cổ I → thắt lưng II']]},
    ],
    tour: ['vertebra', 'meninges', 'white', 'gray', 'canal', 'dorsal', 'ventral', 'nerve'],
  },
};
