/** Đề tự đặt theo lối thầy cô đọc trên lớp (số bằng chữ hoặc chữ số như máy nhận giọng nói trả về), kèm mô hình phải mở và số phải đúng. */
export interface Case {
  say: string;
  /** templateId phải mở; nhiều mô hình cùng đúng thì ngăn bằng | */
  id: string;
  /** trích trong JSON của mô hình: `num` của hình, thanh trượt đặt sẵn, hoặc giá trị linh kiện theo tên */
  num?: Record<string, number>;
  /** chuỗi phải có trong JSON của `meta` (kiểu gene, tên loài, công thức…) */
  has?: string[];
}
export const MECHANICS: Case[] = [
  {say: 'Một vật khối lượng 2 kg trượt không vận tốc đầu trên mặt phẳng nghiêng góc 30 độ so với phương ngang, hệ số ma sát trượt là 0,2. Lấy g bằng 10 m/s bình phương. Tính gia tốc của vật.', id: 'DRAWN_INCLINE', num: {m: 2, al: 30, mu: 0.2}},
  {say: 'Một vật trượt không ma sát từ đỉnh dốc dài 5 m, cao 3 m. Tính vận tốc của vật ở chân dốc', id: 'DRAWN_INCLINE', num: {len: 5, mu: 0, al: 36.9}},
  {say: 'Kéo một thùng hàng nặng 10 kg trên sàn nằm ngang bằng một lực 40 niu tơn, hệ số ma sát trượt giữa thùng và sàn là không phẩy hai. Tính gia tốc của thùng.', id: 'DRAWN_PUSH', num: {m: 10, F: 40, mu: 0.2}},
  {say: 'Thả rơi tự do một vật từ độ cao 45 m so với mặt đất, lấy g = 10 m/s². Tính thời gian rơi.', id: 'DRAWN_FALL', num: {h: 45}},
  {say: 'Một hòn đá được ném theo phương ngang từ độ cao 20 m với vận tốc đầu 15 m/s. Tính tầm xa.', id: 'DRAWN_THROW', num: {h: 20, v: 15, a: 0}},
  {say: 'Một quả bóng được đá xiên lên với vận tốc 20 mét trên giây hợp với phương ngang một góc 45 độ. Tìm độ cao cực đại.', id: 'DRAWN_THROW', num: {v: 20, a: 45, h: 0}},
  {say: 'Một con lắc đơn có chiều dài 1 mét 2, dao động tại nơi có gia tốc trọng trường 9,8 m/s², kéo lệch góc 6 độ rồi thả nhẹ. Tính chu kì.', id: 'DRAWN_PENDULUM', num: {l: 1.2, a0: 6, g: 9.8}},
  {say: 'Con lắc lò xo gồm vật nhỏ khối lượng 100 gam gắn vào lò xo nhẹ có độ cứng 40 N/m, dao động điều hòa với biên độ 5 cm. Tính tốc độ cực đại của vật.', id: 'DRAWN_SPRING', num: {m: 0.1, k: 40, A: 5}},
  {say: 'Hai bạn ngồi trên bập bênh. Bạn thứ nhất nặng 30 kg ngồi bên trái cách trục quay 1 m, bạn thứ hai nặng 40 kg ngồi bên phải. Hỏi bạn thứ hai phải ngồi cách trục bao nhiêu để bập bênh cân bằng?', id: 'DRAWN_LEVER', num: {d0: 1}},
  {say: 'Hai vật khối lượng m1 bằng 3 kg và m2 bằng 2 kg treo ở hai đầu một sợi dây vắt qua ròng rọc cố định. Tính gia tốc của mỗi vật và lực căng dây.', id: 'DRAWN_PULLEY', num: {m1: 3, m2: 2}},
  {say: 'Dùng một ròng rọc động để kéo một vật nặng 20 kg lên cao. Lực kéo dây là bao nhiêu?', id: 'DRAWN_PULLEY', num: {m1: 20}, has: ['movable']},
  {say: 'Vật A khối lượng 2 kg đặt trên mặt bàn nằm ngang nối với vật B khối lượng 1 kg bằng dây vắt qua ròng rọc ở mép bàn, vật B treo thẳng đứng. Hệ số ma sát giữa A và bàn là 0,1. Tính gia tốc của hệ.', id: 'DRAWN_RIG', num: {m1: 2, m2: 1, mu: 0.1}},
  {say: 'Một khối gỗ thể tích 200 cm³ có khối lượng riêng 600 kg/m³ được thả vào nước có khối lượng riêng 1000 kg/m³. Tính phần thể tích gỗ chìm trong nước.', id: 'DRAWN_BUOY', num: {rho: 600, rhoL: 1000, V: 200}},
  {say: 'Một viên bi khối lượng 200 g chuyển động với vận tốc 5 m/s đến va chạm vào viên bi thứ hai khối lượng 300 g đang đứng yên. Sau va chạm hai viên dính vào nhau. Tính vận tốc chung.', id: 'DRAWN_COLLIDE', num: {m1: 0.2, m2: 0.3, v1: 5, v2: 0, e: 0}},
  {say: 'Cho hai lực đồng quy có độ lớn F1 = 6 N, F2 = 8 N hợp với nhau một góc 90 độ. Tìm độ lớn của hợp lực.', id: 'DRAWN_FORCES', num: {F1: 6, F2: 8, a: 90}},
  {say: 'Một ô tô chuyển động tròn đều trên đường tròn bán kính 50 cm, mỗi vòng hết 2 giây. Tính tốc độ góc và gia tốc hướng tâm.', id: 'DRAWN_ORBIT', num: {r: 0.5, T: 2}},
  {say: 'Một ô tô bắt đầu chuyển động nhanh dần đều từ trạng thái nghỉ, sau 10 giây đạt vận tốc 20 m/s, rồi chạy đều trong 20 giây, sau đó hãm phanh chậm dần đều và dừng lại sau 5 giây. Tính quãng đường xe đi được.', id: 'DRAWN_MOTION', num: {X: 35, Y: 20}},
  {say: 'Một sợi dây đàn hồi dài 60 cm hai đầu cố định có sóng dừng với 3 bụng sóng, tần số 50 Hz. Tính tốc độ truyền sóng trên dây.', id: 'PHYS_WAVE_MECH', num: {n: 3}, has: ['standing']},
  {say: 'Trong thí nghiệm I-âng về giao thoa ánh sáng, hai khe cách nhau 1 mm, màn cách hai khe 2 m, ánh sáng có bước sóng 0,6 micro mét. Tính khoảng vân.', id: 'PHYS_YOUNG_INTERFERENCE', num: {a: 1, D: 2, lam: 600}},
  {say: 'Chất phóng xạ có chu kì bán rã 8 ngày, ban đầu có 100 g. Sau 24 ngày còn lại bao nhiêu gam?', id: 'PHYS_RADIOACTIVE_DECAY'},
];
export const ELECTRIC: Case[] = [
  {say: 'Cho mạch điện gồm R1 = 10 ôm nối tiếp R2 = 20 ôm, đặt vào hai đầu đoạn mạch hiệu điện thế 12 V. Tính cường độ dòng điện chạy qua mạch.', id: 'PHYS_CIRCUIT_SKETCH', num: {R1: 10, R2: 20}, has: ['"value":12']},
  {say: 'Hai điện trở R một bằng 6 ôm và R hai bằng 12 ôm mắc song song vào nguồn điện có hiệu điện thế 24 vôn. Tính cường độ dòng điện qua mỗi điện trở.', id: 'PHYS_CIRCUIT_SKETCH', num: {R1: 6, R2: 12}},
  {say: 'Cho mạch điện gồm R1 nối tiếp với cụm R2 song song R3, biết R1 = 4 Ω, R2 = 6 Ω, R3 = 12 Ω, nguồn có suất điện động 12 V, điện trở trong 1 Ω. Ampe kế đo dòng điện mạch chính. Tìm số chỉ ampe kế.', id: 'PHYS_CIRCUIT_SKETCH', num: {R1: 4, R2: 6, R3: 12}, has: ['ammeter', '"r":1']},
  {say: 'Một bóng đèn ghi 6 V 3 W mắc nối tiếp với một biến trở vào nguồn 9 V. Phải điều chỉnh biến trở bằng bao nhiêu để đèn sáng bình thường?', id: 'PHYS_CIRCUIT_SKETCH', has: ['lamp', '"u":6', '"p":3', 'rheostat']},
  {say: 'Đặt điện áp xoay chiều 220 V tần số 50 Hz vào hai đầu đoạn mạch gồm điện trở 100 Ω, cuộn cảm thuần 0,318 H và tụ điện 31,8 µF mắc nối tiếp. Tính cường độ dòng điện hiệu dụng.', id: 'PHYS_CIRCUIT_SKETCH', has: ['"ac"', 'inductor', 'capacitor', '"f":50']},
  {say: 'Hai điện tích điểm q1 = 2 micro cu lông và q2 = âm 3 micro cu lông đặt cách nhau 30 cm trong chân không. Tính lực tương tác giữa chúng.', id: 'PHYS_ELECTRIC_FIELD|DRAWN_CHARGES', num: {q1: 2, q2: -3, d: 0.3}},
  {say: 'Ba điện tích bằng nhau q = 2 µC đặt tại ba đỉnh của một tam giác đều cạnh 10 cm. Tính lực điện tác dụng lên mỗi điện tích.', id: 'DRAWN_FIELD', num: {q1: 2, q2: 2, q3: 2, d: 10}},
  {say: 'Vật sáng AB cao 2 cm đặt vuông góc với trục chính của một thấu kính hội tụ có tiêu cự 20 cm, cách thấu kính 30 cm. Xác định vị trí và tính chất của ảnh.', id: 'DRAWN_LENS', num: {d: 30, f: 20, h: 2}},
  {say: 'Đặt vật AB trước thấu kính phân kì tiêu cự f bằng âm 15 cm một khoảng 30 cm. Vẽ ảnh của vật.', id: 'DRAWN_LENS', num: {d: 30, f: 15}, has: ['"sign":-1']},
  {say: 'Hai thấu kính hội tụ có tiêu cự f1 = 20 cm và f2 = 10 cm đặt đồng trục cách nhau 60 cm. Vật AB đặt trước thấu kính thứ nhất 30 cm. Xác định ảnh cuối cùng.', id: 'DRAWN_BENCH', num: {d: 30, f1: 20, f2: 10, a1: 60}},
  {say: 'Chiếu một tia sáng từ không khí vào nước với góc tới 45 độ, chiết suất của nước là 1,33. Tính góc khúc xạ.', id: 'DRAWN_REFRACTION', num: {i: 45, n1: 1, n2: 1.33}},
  {say: 'Chiếu tia sáng từ thủy tinh có chiết suất 1,5 ra không khí. Tính góc giới hạn phản xạ toàn phần.', id: 'DRAWN_REFRACTION', num: {n1: 1.5, n2: 1}},
  {say: 'Tia sáng chiếu tới gương phẳng với góc tới 35 độ. Góc tạo bởi tia tới và tia phản xạ là bao nhiêu?', id: 'DRAWN_MIRROR', num: {i: 35}},
  {say: 'Một lăng kính có góc chiết quang 60 độ, chiết suất 1,5. Chiếu tia sáng tới mặt bên với góc tới 45 độ. Tính góc lệch của tia sáng.', id: 'DRAWN_PATH', num: {A: 60, n: 1.5, i: 45}},
  {say: 'Một ống dây có 500 vòng, dòng điện 2 A chạy qua. Đưa một lõi sắt vào trong lòng ống dây thì từ trường thay đổi thế nào?', id: 'PHYS_ELECTROMAGNET|DRAWN_SOLENOID', num: {N: 500, I: 2}},
  {say: 'Máy biến áp có cuộn sơ cấp 1000 vòng, cuộn thứ cấp 100 vòng, điện áp hai đầu cuộn sơ cấp là 220 V. Tính điện áp hai đầu cuộn thứ cấp để hở.', id: 'PHYS_CIRCUIT_SKETCH', has: ['transformer']},
  {say: 'Tụ điện có điện dung 20 µF được tích điện dưới hiệu điện thế 100 V. Tính điện tích và năng lượng của tụ.', id: 'PHYS_CAPACITOR', num: {C: 20}},
];
export const CHEM_LIFE: Case[] = [
  {say: 'Điện phân dung dịch đồng sunfat với điện cực trơ, cường độ dòng điện 5 A trong thời gian 16 phút. Tính khối lượng đồng bám vào cathode.', id: 'CHEM_ELECTROLYSIS|DRAWN_ELECTROLYSIS', num: {I: 5, tm: 16}, has: ['CuSO4']},
  {say: 'Cho pin điện hóa gồm điện cực kẽm nhúng trong dung dịch kẽm sunfat và điện cực đồng nhúng trong dung dịch đồng sunfat, nối với nhau bằng cầu muối. Tính suất điện động chuẩn của pin.', id: 'DRAWN_GALVANIC', has: ['Zn', 'Cu']},
  {say: 'Phản ứng có năng lượng hoạt hóa 80 kJ/mol và biến thiên enthalpy bằng âm 40 kJ/mol. Vẽ giản đồ năng lượng.', id: 'DRAWN_ENERGY', num: {Ea: 80, dH: -40}},
  {say: 'Nguyên tử natri có số hiệu nguyên tử là 11. Viết cấu hình electron và xác định vị trí trong bảng tuần hoàn.', id: 'DRAWN_BOHR', num: {z: 11, e: 11}},
  {say: 'Nguyên tử của nguyên tố X có tổng số hạt proton, neutron, electron là 34, trong đó số hạt mang điện nhiều hơn số hạt không mang điện là 10. Xác định X.', id: 'DRAWN_BOHR', num: {z: 6}},
  {say: 'Cho phân tử amoniac NH3. Vẽ công thức Lewis và cho biết dạng hình học của phân tử.', id: 'DRAWN_LEWIS|DRAWN_MOLE', has: ['NH3']},
  {say: 'Cho 6,5 gam kẽm tác dụng với dung dịch axit clohiđric dư. Tính thể tích khí hiđro thoát ra.', id: '*', has: ['Zn', 'HCl']},
  {say: 'Đốt cháy hoàn toàn 5,6 gam sắt trong khí clo. Tính khối lượng muối thu được.', id: '*', has: ['Fe', 'Cl']},
  {say: 'Nhỏ từ từ dung dịch natri hiđroxit vào dung dịch đồng hai sunfat. Nêu hiện tượng xảy ra.', id: '*', has: ['NaOH', 'CuSO4']},
  {say: 'Viết công thức cấu tạo của toluene và cho biết công thức phân tử.', id: 'DRAWN_ORGANIC'},
  {say: 'Tổng hợp ammonia từ nitrogen và hydrogen là phản ứng thuận nghịch tỏa nhiệt. Khi tăng nhiệt độ thì cân bằng chuyển dịch theo chiều nào?', id: '*'},
  {say: 'Cho lai cây đậu hạt vàng trơn dị hợp hai cặp gene AaBb với nhau. Xác định tỉ lệ kiểu hình ở đời con.', id: 'DRAWN_CROSS', has: ['"genes":2']},
  {say: 'Ở đậu Hà Lan, gene A quy định hoa đỏ trội hoàn toàn so với gene a quy định hoa trắng. Cho cây hoa đỏ dị hợp lai với cây hoa trắng. Tìm tỉ lệ kiểu gene, kiểu hình đời con.', id: 'DRAWN_CROSS', has: ['"genes":1', 'Aa', 'aa']},
  {say: 'Bệnh mù màu do gene lặn nằm trên nhiễm sắc thể X quy định. Người mẹ bình thường mang gene bệnh lấy chồng bình thường. Tính xác suất sinh con trai bị bệnh.', id: 'DRAWN_CROSS', has: ['"mode":"x"']},
  {say: 'Bố nhóm máu A, mẹ nhóm máu B sinh con nhóm máu O. Xác định kiểu gene của bố mẹ.', id: 'DRAWN_CROSS', has: ['"mode":"abo"']},
  {say: 'Trong một gia đình, bố mẹ đều bình thường sinh được một con gái bị bệnh bạch tạng và một con trai bình thường. Vẽ sơ đồ phả hệ và xác định gene gây bệnh trội hay lặn.', id: 'DRAWN_PEDIGREE'},
  {say: 'Cho chuỗi thức ăn gồm cỏ, châu chấu, ếch, rắn, đại bàng. Nếu rắn bị tiêu diệt thì số lượng các loài khác thay đổi thế nào?', id: '*', has: ['ếch', 'rắn']},
  {say: 'Trên một đồng cỏ có cỏ là thức ăn của thỏ và châu chấu, châu chấu là thức ăn của gà, thỏ và gà là thức ăn của cáo. Vẽ lưới thức ăn.', id: 'DRAWN_WEB', has: ['thỏ', 'gà', 'cáo']},
  {say: 'Một quần thể có 50 cá thể tăng trưởng trong môi trường có sức chứa 1000 cá thể, tốc độ tăng trưởng 0,5. Khi nào quần thể tăng nhanh nhất?', id: 'DRAWN_GROWTH', num: {N0: 50, K: 1000, r: 0.5}},
  {say: 'Một quần thể ngẫu phối có tần số allele A là 0,6 và allele a là 0,4. Tính tần số các kiểu gene khi quần thể cân bằng.', id: '*'},
];
