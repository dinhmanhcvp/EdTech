/**
 * Hướng dẫn thí nghiệm chi tiết cho MỌI bài trong phòng thực hành `/lab`: mục tiêu, từng bước (làm gì + vì sao), và kết luận.
 * Hiện ở tab "Hướng dẫn" của bảng điều khiển. Lời giải thích viết theo kiến thức phổ thông và theo đúng mô hình của từng bài;
 * số liệu trong các bài là mô phỏng, không phải số đo thật.
 */
import {SIM_BY_ID} from './sims';
import {OPS, knobParams} from './sims/ops';
import {fmt, type SimSpec} from './sims/types';
import {DISSECTIONS, TOOL_NAME, type DStep} from './dissect';

export interface ManualStep {
  /** việc cần làm, nói bằng thao tác trên dụng cụ */
  do: string;
  /** vì sao làm vậy / điều sẽ thấy và cách hiểu */
  why: string;
  /** từng động tác theo thứ tự: chụm vào đâu, đưa tay đi đâu, buông khi nào */
  how?: string[];
  /** điều phải nhìn thấy khi làm đúng (để tự kiểm tra trước khi sang bước sau) */
  see?: string;
}
export interface Manual {
  goal: string;
  /** dụng cụ trên bàn, nằm ở đâu và điều khiển bằng động tác nào; bỏ trống thì suy ra từ khai báo thao tác của bài (`toolsOf`) */
  tools?: string[];
  steps: ManualStep[];
  conclude: string;
}
const st = (d: string, why: string, how?: string[], see?: string): ManualStep => ({do: d, why, how, see});

/** Cách dùng tay chung cho mọi bài: đọc một lần trước khi làm. */
export const BASICS: string[] = [
  'Bật camera ở tab Thao tác (nút "Bật camera"). Camera đặt cố định phía trên, nhìn thẳng xuống mặt bàn; hai bàn tay hiện ngay trong phòng thí nghiệm.',
  'Vòng tròn trắng giữa đầu ngón cái và ngón trỏ là con trỏ. Đưa con trỏ tới vật: vật viền sáng và hiện tên nghĩa là cầm được.',
  'CẦM: chụm ngón cái với ngón trỏ. GIỮ: vẫn chụm và di chuyển bàn tay. BUÔNG: tách hai ngón ra.',
  'RÓT: cầm lọ (chụm), mang tới trên miệng dụng cụ rồi giữ yên: lọ tự nghiêng và rót; giữ càng lâu càng được nhiều, nhấc lọ ra hoặc buông tay là ngừng. Không cần xoay cổ tay (webcam thường không đo được độ xoay của cổ tay).',
  'NÚT − / +: giữ ngón tay (không cần chụm) trên nút đỏ − hoặc xanh + để đổi giá trị; giữ lâu thì đổi nhanh dần. Mỗi núm xoay có cặp nút ngay cạnh; các bài thao tác trực tiếp có dải nút ở mép trước bàn.',
  'SỰ CỐ: làm sai như ngoài đời (chập mạch, đấu quá áp, rót nước vào acid đặc, đun chất dễ cháy, đổ hóa chất ra bàn, quá nhiệt, quá tải…) thì thí nghiệm xảy ra hậu quả: tia lửa, cháy, nổ, vũng acid loang, hơi nước nóng, có âm thanh; thẻ đỏ ở góc trên bên trái giải thích chuyện gì xảy ra, ngoài đời sẽ ra sao và cách tránh. Bấm “Đã hiểu” để đóng hoặc “Làm lại thí nghiệm”.',
  'Bấm nút trên bảng bên phải: đưa con trỏ tới nút (nút có viền cam) rồi chụm một lần.',
  'Tay ra sát mép thì mép màn hình sáng vàng: đưa tay vào giữa. Tay bị che dưới nửa giây thì vật đang cầm vẫn được giữ.',
  'Không có camera: dùng chuột (nhấn giữ = chụm, thả = buông) hoặc các thanh trượt ở tab Thao tác.',
];

/** Dụng cụ và cách điều khiển của một bài: lấy phần viết tay nếu có, không thì suy ra từ tham số và khai báo thao tác (`OPS`) của bài. */
export function toolsOf(id: string): string[] {
  const own = MANUAL[id]?.tools;
  if (own) return own;
  const spec = SIM_BY_ID[id];
  if (!spec) return [];
  const range = (p: SimSpec['params'][number]) => `${fmt(p, p.min)} đến ${fmt(p, p.max)}`;
  const ops = OPS[id];
  if (!ops) return [...spec.params.map((p) => `Con trượt "${p.label}" (trên ray ở mép bàn bên trái): chụm vào con trượt màu vàng và kéo dọc ray; khoảng chỉnh ${range(p)}.`), 'Số đo hiện tại của từng đại lượng nằm trên dải ô ở đầu màn hình.'];
  const out = knobParams(spec, ops).map((p, i) => `Núm xoay "${p.label}" (núm thứ ${i + 1} từ trái sang, hàng núm phía trước): chụm vào núm rồi đưa tay vòng quanh núm để xoay; hoặc đặt ngón tay lên nút tròn đỏ "−" / xanh "+" ngay trước núm và giữ (giữ lâu đổi nhanh dần). Khoảng chỉnh ${range(p)}.`);
  for (const g of ops.picks) out.push(`Khay "${g.title}" (trên bàn, gần bạn): gồm ${g.options.map((o) => o.label).join(', ')}. Chụm để cầm một vật, đưa tới đúng chỗ của nó trên thiết bị rồi buông, tới gần thì vật tự khớp vào; buông ra ngoài thì vật về khay. Vật đang lắp để lại một chỗ trống trong khay.`);
  const acts = ops.actions ?? [];
  const start = acts.find((a) => a.id === 'start');
  const stop = acts.find((a) => a.id === 'stop');
  if (start && stop) out.push(`Công tắc dao (bên phải bàn): chụm vào đầu cần gạt màu cam, gạt sang phải để "${start.label}", gạt về trái để "${stop.label}"; đèn báo sáng xanh khi công tắc đang đóng.`);
  for (const a of acts) if (!(start && stop) || (a !== start && a !== stop)) out.push(`Cần "${a.label}" (bên phải bàn): chụm vào tay nắm, kéo về bên trái cho dây cao su giãn rồi buông tay.`);
  out.push('Số đo hiện tại của từng đại lượng nằm trên dải ô ở đầu màn hình; dòng chữ ở góc dưới bên trái mô tả điều đang xảy ra.');
  return out;
}

export const MANUAL: Record<string, Manual> = {
  // ------------------------------------------------------------------ Vật lí
  balance: {
    goal: 'Xác định chiều của lực từ lên dây dẫn mang dòng điện và đo cảm ứng từ B của nam châm điện bằng cân dòng điện.',
    tools: [
      'Cân dòng điện ở giữa bàn: đòn cân, khung dây 200 vòng treo ở đầu phải, nam châm điện ở hai bên, lực kế ở đầu trái và kính lúp phóng đại phần khung dây.',
      'Bàn điều khiển (phía trước): công tắc K ở giữa (gạt để đóng hoặc ngắt dòng), hai công tắc "Đảo chiều" ở hai bên (dòng qua khung và dòng qua nam châm), hai núm biến trở (dòng khung và dòng nam châm) và cuốn sổ ghi số đo.',
      'Chọn thí nghiệm ở đầu bảng bên phải: thí nghiệm 1 xác định chiều lực, thí nghiệm 2 đo B. Có nút "Làm lại" và nút xem mẫu từng bước.',
      'Mọi công tắc, núm biến trở và cuốn sổ đều có nút tương ứng ở tab Thao tác để dùng khi chưa có camera.',
    ],
    steps: [
      st('Quan sát bố trí: khung dây 200 vòng treo ở đầu phải đòn cân, cạnh đáy nằm ngang trong khe nam châm; đầu trái móc vào lực kế.', 'Chỉ cạnh đáy nằm trong từ trường nên lực từ lên khung chính là lực lên cạnh này; đòn cân truyền lực đó sang lực kế để đọc.', ['Chưa chạm vào gì, nhìn kính lúp ở phía trên để thấy cạnh đáy khung giữa hai cực nam châm.', 'Nhìn đầu trái đòn cân móc vào lực kế.'], 'Đòn cân nằm ngang; công tắc K còn mở.'),
      st('Khi công tắc K còn mở, đọc số chỉ ban đầu của lực kế (0,100 N).', 'Lực kế được căng sẵn để đo được cả lực hướng lên lẫn hướng xuống. Lực từ = số chỉ lúc có dòng trừ số chỉ ban đầu.', ['Nhìn kim và thang đọc của lực kế.', 'Ghi số chỉ ban đầu.'], 'Lực kế chỉ 0,100 N.'),
      st('Đóng công tắc K, nhìn đòn cân và kính lúp.', 'Có dòng qua khung thì cạnh đáy chịu lực từ F = N·B·I·L. Đòn cân dao động vài nhịp rồi dừng ở vị trí cân bằng mới.', ['Chụm vào cần công tắc K ở giữa bàn điều khiển và gạt sang vị trí đóng.', 'Chờ vài giây cho đòn cân dừng, rồi đọc lực kế.'], 'Đòn cân nghiêng và dao động vài nhịp rồi dừng; số chỉ lực kế đổi khác 0,100 N; có mũi tên lực ở kính lúp.'),
      st('Lần lượt gạt hai công tắc "Đảo chiều".', 'Mỗi lần đảo chiều I hoặc B thì lực đổi chiều; đảo cả hai thì lực giữ nguyên. Kiểm tra bằng quy tắc bàn tay trái trong kính lúp.', ['Gạt công tắc "Đảo chiều" bên phải (dòng qua khung); đọc lực kế.', 'Gạt lại về vị trí cũ rồi gạt công tắc "Đảo chiều" bên trái (dòng qua nam châm); đọc lực kế.', 'Gạt cả hai cùng lúc và đọc lại.'], 'Một công tắc đảo: lực đổi chiều (số chỉ lực kế nằm bên kia 0,100 N). Cả hai cùng đảo: lực trở về như ban đầu.'),
      st('Chọn thí nghiệm 2 và đo F theo I.', 'F tỉ lệ thuận với I khi B không đổi. Đo nhiều điểm rồi lấy độ dốc đường F theo I sẽ chính xác hơn một điểm, vì lực kế chỉ chia tới 0,005 N.', ['Chọn "thí nghiệm 2" ở bảng. Giữ núm biến trở nam châm cố định.', 'Chụm vào núm biến trở khung và xoay, hoặc giữ nút "+" / "−" cạnh núm, tới dòng khoảng 0,2 A; chờ cân đứng yên.', 'Chụm vào cuốn sổ để ghi. Lặp lại với 0,4 · 0,6 · 0,8 A.'], 'Mỗi lần ghi, cuốn sổ có thêm một dòng (I, F); các điểm nằm gần một đường thẳng đi qua gốc.'),
      st('Đọc B ở ô kết quả: B = (độ dốc F/I) / (N·L) với N = 200, L = 8 cm.', 'Từ F = N·B·I·L suy ra F/I = N·B·L. Đây chính là cách định nghĩa cảm ứng từ: lực trên một đơn vị dòng điện và chiều dài.', ['Nhìn ô kết quả sau khi đã ghi đủ điểm.', 'Tự kiểm tra lại: lấy hai điểm bất kì trong sổ, chia F cho I rồi chia tiếp cho N·L.'], 'Ô kết quả hiện B ước lượng từ độ dốc; hai cách tính cho kết quả gần nhau.'),
      st('Tăng biến trở nam châm rồi đo lại; thử cho cả hai dòng thật lớn.', 'B của nam châm điện tăng theo dòng qua nó nên độ dốc F/I tăng. Dòng quá lớn làm lực vượt thang 0,5 N của lực kế: số đọc khi đó không dùng được.', ['Xoay núm biến trở nam châm lên một nấc, đo lại hai ba điểm.', 'Tăng cả hai dòng thật lớn và nhìn lực kế.'], 'Độ dốc F/I lớn hơn; khi dòng quá lớn lực kế chạm thang tối đa và báo vượt thang.'),
    ],
    conclude: 'Lực từ lên dây dẫn vuông góc với cả dòng điện và từ trường, có độ lớn F = B·I·L cho mỗi vòng dây. Đo F theo I cho ra B.',
  },
  refraction: {
    goal: 'Đo góc tới và góc khúc xạ để thấy sin i / sin r không đổi (định luật khúc xạ), rồi tìm góc giới hạn phản xạ toàn phần của khối bán trụ.',
    tools: [
      'Bảng tròn chia độ (giữa bàn): khối bán trụ đặt đúng tâm, nét đứt xanh là pháp tuyến 0°.',
      'Đèn laser (thân đen ở mép bảng chia độ): chụm vào thân đèn và dời quanh bảng để đổi góc tới. Chỉnh tinh: vẫn cầm đèn, giữ tay yên và miết ngón cái dọc ngón trỏ.',
      'Đưa đèn sang nửa vòng phía mặt phẳng của khối thì tia đi từ không khí vào khối; sang nửa vòng phía mặt cong thì tia đi từ khối ra không khí.',
      'Khay "Khối bán trụ" (gần bạn): Nước, Thủy tinh, Kim cương. Cầm một khối đặt vào giữa bảng chia độ rồi buông.',
    ],
    steps: [
      st('Lắp khối thủy tinh, chọn chiều tia "Không khí → khối", để góc tới 30°.', 'Tia laser đi tới tâm mặt phẳng của khối bán trụ. Đường pháp tuyến (nét đứt) vuông góc với mặt phẳng tại tâm; mọi góc đều đo từ pháp tuyến.', ['Khối thủy tinh đã đặt sẵn; nếu đang là khối khác thì cầm khối "Thủy tinh" trong khay đặt vào giữa bảng chia độ.', 'Chụm vào đèn laser, dời quanh bảng cho đèn ở phía mặt phẳng của khối.', 'Dừng khi số đo i trên bảng là 30°.'], 'Tia khúc xạ trong khối gãy lại gần pháp tuyến: r ≈ 19,5°.'),
      st('Đổi góc tới (20°, 40°, 60°), mỗi lần ghi i và r rồi tính sin i / sin r.', 'Tỉ số sin i / sin r giữ nguyên dù góc tới thay đổi: đó là nội dung định luật khúc xạ, và tỉ số chính là chiết suất của thủy tinh so với không khí.', ['Dời đèn laser tới góc cần đo; miết ngón cái để chỉnh từng phần mười độ.', 'Đọc i và r trên bảng chia độ rồi ghi vào vở.'], 'Ba lần đo đều cho sin i / sin r ≈ 1,50.'),
      st('Chuyển chiều tia sang "Khối → không khí" và tăng dần góc tới.', 'Tia đi theo bán kính qua mặt cong nên không bị gãy ở đó; nó chỉ gãy ở mặt phẳng, lần này gãy xa pháp tuyến (r > i). Góc tới càng lớn, tia ló càng sát mặt phân cách và mờ đi, tia phản xạ sáng dần.', ['Cầm đèn laser dời vòng sang phía mặt cong của khối.', 'Dời đèn xa dần pháp tuyến từng chút, theo dõi tia ló ra không khí.'], 'Ở i = 30° thì r ≈ 48,6°; ở i = 40° thì r ≈ 74,6°.'),
      st('Tìm đúng góc tia ló vừa biến mất, rồi thử khối nước và kim cương.', 'Khi r chạm 90° thì không còn tia ló: góc tới lúc đó là góc giới hạn, sin i_gh = 1/n. Chiết suất càng lớn, góc giới hạn càng nhỏ; kim cương lấp lánh vì ánh sáng dễ bị phản xạ toàn phần bên trong.', ['Dời đèn quanh chỗ tia ló vừa tắt, lệch không quá 1,5°.', 'Đổi khối sang "Nước" rồi "Kim cương", tìm lại góc giới hạn.'], 'Thủy tinh i_gh ≈ 41,8°, nước ≈ 48,8°, kim cương ≈ 24,4°; trạng thái chuyển sang "Đạt".'),
    ],
    conclude: 'Ánh sáng gãy khúc khi đi qua mặt phân cách hai môi trường, với sin i / sin r = n₂/n₁ không đổi. Đi từ môi trường chiết quang hơn ra kém chiết quang hơn với i ≥ i_gh (sin i_gh = 1/n) thì toàn bộ ánh sáng phản xạ lại: phản xạ toàn phần, nguyên lí của sợi quang.',
  },
  'lens-focal': {
    goal: 'Nhận biết thấu kính hội tụ và đo tiêu cự của nó bằng cách tạo ảnh thật rõ nét trên màn: f = d·d′/(d + d′).',
    tools: [
      'Giá quang học có thước (giữa bàn): thấu kính đứng yên ở giữa, vật sáng AB bên trái, màn chắn bên phải.',
      'Vật sáng AB: chụm vào đế và dời dọc giá để đổi khoảng cách d. Màn chắn: chụm vào màn và dời dọc giá để đổi d′. Chỉnh tinh: vẫn cầm, giữ tay yên và miết ngón cái dọc ngón trỏ.',
      'Khay "Thấu kính" (gần bạn): bốn kính A, B, C (rìa mỏng) và D (rìa dày). Cầm một kính đặt vào chân đỡ ở giữa giá rồi buông.',
    ],
    steps: [
      st('Lắp thấu kính B, đặt vật sáng cách thấu kính 30 cm.', 'Thấu kính rìa mỏng (phần giữa dày hơn rìa) là thấu kính hội tụ. Vật đặt ngoài khoảng tiêu cự thì thấu kính cho ảnh thật, hứng được trên màn.', ['Kính B đã lắp sẵn; nếu đang là kính khác thì cầm kính B trong khay đặt vào chân đỡ ở giữa giá.', 'Chụm vào vật sáng AB, dời ra xa thấu kính tới khi nhãn báo d = 30 cm.'], 'Ba tia sáng từ đầu vật đi qua thấu kính, gặp nhau ở phía bên kia.'),
      st('Dịch màn tới khi hứng được ảnh rõ nét nhất.', 'Màn chỉ trùng chỗ các tia gặp nhau ở một vị trí; lệch khỏi đó thì mỗi điểm của vật thành một vệt sáng, ảnh nhòe. Vệt sáng nhỏ nhất là ảnh nét.', ['Chụm vào màn chắn, dời dọc giá; gần tới chỗ nét thì miết ngón cái để dịch từng milimét.', 'Theo dõi dòng "vệt sáng rộng … mm": dịch theo chiều làm số này nhỏ đi.'], 'Ảnh nét, ngược chiều, cao bằng vật khi màn cách thấu kính 30 cm; tính được f = 30·30/60 = 15 cm.'),
      st('Đo lại ở hai vị trí vật khác (ví dụ 20 cm và 45 cm) rồi lấy trung bình f.', 'Mỗi cặp (d, d′) cho một giá trị f; lấy trung bình nhiều lần đo để giảm sai số đọc thước. Vật lại gần tiêu điểm thì ảnh xa hơn và lớn hơn vật.', ['Đặt d = 20 cm, dịch màn tới khi nét rồi ghi d′.', 'Đặt d = 45 cm, làm lại.'], 'd = 20 cm cho d′ ≈ 60 cm (ảnh lớn gấp 3); d = 45 cm cho d′ ≈ 22,5 cm (ảnh nhỏ bằng nửa); cả hai đều ra f ≈ 15 cm.'),
      st('Đặt vật trong khoảng tiêu cự, rồi thử thấu kính D (rìa dày).', 'Vật trong khoảng tiêu cự: chùm ló loe ra, chỉ có ảnh ảo (kính lúp). Thấu kính rìa dày là thấu kính phân kì: luôn cho ảnh ảo, nhỏ hơn vật, nên màn không bao giờ hứng được ảnh.', ['Dời vật sáng lại gần, cách kính B 10 cm, rồi dịch màn khắp giá.', 'Cầm kính D (rìa dày) đặt vào chân đỡ và dịch màn lần nữa.'], 'Cả hai trường hợp đều chỉ thấy vệt sáng loe rộng, không có ảnh trên màn.'),
    ],
    conclude: 'Thấu kính hội tụ cho ảnh thật, ngược chiều khi vật ở ngoài khoảng tiêu cự, với 1/f = 1/d + 1/d′. Đo d và d′ khi ảnh nét để tính f = d·d′/(d + d′); khi d = d′ = 2f ảnh cao bằng vật. Thấu kính phân kì và vật trong khoảng tiêu cự chỉ cho ảnh ảo.',
  },
  collision: {
    goal: 'Kiểm chứng định luật bảo toàn động lượng và xem động năng thay đổi thế nào theo loại va chạm.',
    tools: [
      'Băng đệm khí (giữa bàn): hai xe trượt, xe 1 màu xanh bên trái tì vào lò xo bắn, xe 2 màu cam đứng giữa băng.',
      'Giá quả cân (phía trước, bên trái): các quả cân đĩa 100 g. Chụm vào một quả để cầm, đưa tới trên xe rồi buông; mỗi xe chở tối đa 4 quả. Muốn bớt thì chụm vào quả cân trên xe, đưa ra ngoài rồi buông.',
      'Ba miếng đệm (phía trước, bên phải): đất sét (e = 0), cao su (e = 0,5), lò xo thép (e = 1). Cầm một miếng đưa tới xe rồi buông để gắn vào đầu xe 2.',
      'Đuôi xe 1 (đầu sát lò xo): chụm vào đây và kéo sang trái để nén lò xo; nén càng sâu thì vận tốc bắn càng lớn (0,2 đến 1,0 m/s). Buông tay thì xe được chốt giữ.',
      'Nút thả xe (góc trái phía trước): xanh = bấm để thả xe; sau khi chạy xong nút chuyển đỏ = bấm để đưa xe về vạch.',
      'Hai cổng quang điện bắc ngang băng: nhãn phía trên hiện vận tốc xe vừa đi qua và chiều đi.',
    ],
    steps: [
      st('Chuẩn bị va chạm đàn hồi với hai xe bằng nhau.', 'Đệm lò xo thép cho va chạm gần đàn hồi hoàn toàn (e = 1): cơ năng không bị mất vào biến dạng.', ['Nhìn nhãn trên hai xe: mỗi xe đang 0,2 kg (thân xe 0,1 kg và một quả cân).', 'Chụm vào miếng đệm "Lò xo thép" ở phía trước bên phải, đưa tới xe 2 rồi buông tay.', 'Kiểm tra dòng chữ cuối màn hình: "đệm lò xo thép (e = 1)".'], 'Miếng đệm màu bạc bay tới gắn vào đầu xe 2, phía quay về xe 1.'),
      st('Chọn vận tốc bắn rồi thả xe.', 'Băng đệm khí khử ma sát nên trong lúc va chạm hệ hai xe gần như kín: tổng động lượng trước và sau bằng nhau.', ['Chụm vào đuôi xe 1 (đầu sát lò xo), kéo sang trái tới khi nhãn báo v₁ khoảng 0,60 m/s, rồi buông tay.', 'Bấm nút xanh "Bấm: thả xe" ở góc trái phía trước.', 'Theo dõi nhãn "Cổng 1" (vận tốc xe 1 trước va chạm) và "Cổng 2" (vận tốc xe 2 sau va chạm).'], 'Xe 1 lao tới, chạm xe 2 rồi DỪNG HẲN; xe 2 chạy đi với đúng vận tốc cũ của xe 1 và dừng ở cuối băng.'),
      st('Đọc kết quả và kiểm tra hai định luật.', 'Hai xe bằng nhau va chạm đàn hồi thì "đổi vận tốc" cho nhau: cả động lượng lẫn động năng đều bảo toàn.', ['Đọc hai dòng chữ cuối màn hình: v₁′, v₂′, phần động năng mất và hai giá trị động lượng trước / sau.', 'So sánh: động lượng trước = sau; động năng mất 0 %.', 'Bấm nút (đã chuyển đỏ) để đưa hai xe về vạch.'], 'v₁′ = 0,00 m/s, v₂′ = 0,60 m/s; động năng mất 0 %.'),
      st('Làm lại với va chạm mềm.', 'Va chạm mềm (e = 0): hai xe dính nhau. Động lượng vẫn bảo toàn nhưng động năng mất (1 − e²)·m₂/(m₁ + m₂), biến thành nhiệt và biến dạng.', ['Cầm miếng "Đất sét" gắn vào xe 2 (miếng lò xo tự về chỗ cũ).', 'Bấm nút xanh để thả xe với cùng vận tốc.', 'Đọc lại kết quả ở cuối màn hình.'], 'Hai xe dính nhau đi cùng vận tốc 0,30 m/s; động năng mất 50 % nhưng động lượng trước và sau vẫn bằng nhau.'),
      st('Đổi khối lượng: xe nhẹ đâm xe nặng, rồi xe nặng đâm xe nhẹ.', 'Tỉ số khối lượng quyết định xe 1 bật lại, dừng hay đi tiếp; trong mọi trường hợp m₁v₁ = m₁v₁′ + m₂v₂′.', ['Gắn lại đệm lò xo thép. Cầm thêm hai quả cân ở giá đặt lên xe 2 (xe 2 thành 0,4 kg), thả xe và quan sát.', 'Đưa xe về vạch. Chuyển hai quả cân đó sang xe 1 (chụm vào quả cân trên xe 2, đưa sang xe 1 rồi buông), thả xe lần nữa.'], 'Xe nhẹ đâm xe nặng: xe 1 bật ngược lại (cổng 1 hiện mũi tên ←). Xe nặng đâm xe nhẹ: cả hai cùng đi tới, xe 2 nhanh hơn.'),
    ],
    conclude: 'Động lượng luôn bảo toàn khi không có ngoại lực; động năng chỉ bảo toàn trong va chạm đàn hồi.',
  },
  thomson: {
    goal: 'Đo tỉ số điện tích trên khối lượng e/m của electron như J. J. Thomson.',
    steps: [
      st('Đặt điện áp gia tốc và hiệu điện thế hai bản, để dòng cuộn dây bằng 0.', 'Electron được gia tốc tới vận tốc v với eU = ½mv². Điện trường giữa hai bản kéo chùm tia lệch về một phía.', ['Nhìn hàng núm phía trước: từ trái sang là "Hiệu điện thế hai bản" (U), "Dòng điện cuộn dây" (I), "Điện áp gia tốc" (Ua).', 'Giữ U = 200 V, Ua = 3000 V, I = 0 A (đây cũng là giá trị ban đầu).', 'Đọc dòng chữ cuối màn hình.'], 'Chùm tia lệch khoảng 10,7 mm về phía lực điện; từ trường B = 0.'),
      st('Tăng dòng điện cuộn Helmholtz.', 'Cuộn dây tạo từ trường đều vuông góc với chùm tia; lực từ evB ngược chiều lực điện eE nên chùm tia bị kéo trở lại.', ['Đặt ngón tay lên nút "+" tròn xanh ngay trước núm "Dòng điện cuộn dây" và giữ (giữ lâu thì đổi nhanh dần); hoặc chụm vào núm rồi đưa tay vòng quanh núm.', 'Nhả tay khi I khoảng 0,5 A rồi xem độ lệch.'], 'Độ lệch nhỏ dần; ở I = 1 A tia đã bị kéo quá tay, lệch khoảng 2,8 mm sang phía lực từ.'),
      st('Chỉnh tinh tới khi chùm tia đi thẳng.', 'Khi đó eE = evB nên v = E/B: ta biết vận tốc mà không cần biết e hay m.', ['Đặt ngón tay lên nút "−" hoặc "+" của núm dòng điện, giữ thật ngắn rồi nhả; lặp lại từng nhịp nhỏ.', 'Dừng khi dòng chữ báo độ lệch dưới 0,5 mm (I khoảng 0,79 A).'], 'Dòng chữ báo "Chùm tia đi thẳng"; B khoảng 0,62 mT; v = 3,25·10⁷ m/s.'),
      st('Đọc e/m rồi đổi điện áp gia tốc và cân bằng lại.', 'Thay v = E/B vào eU = ½mv² được e/m = E²/(2U·B²) ≈ 1,76·10¹¹ C/kg, không đổi với mọi điện áp: mọi electron giống hệt nhau.', ['Đọc e/m ở cuối màn hình và ô kết quả ở tab Thao tác.', 'Chỉnh núm "Điện áp gia tốc" lên 4000 V: tia lệch lại.', 'Chỉnh dòng I về khoảng 0,68 A cho tia đi thẳng và đọc lại e/m.'], 'e/m vẫn khoảng 1,76·10¹¹ C/kg dù Ua đổi; dòng cân bằng giảm vì electron nhanh hơn thì cần từ trường nhỏ hơn.'),
    ],
    conclude: 'Cân bằng lực điện và lực từ cho phép đo vận tốc, từ đó suy ra e/m của electron.',
  },
  eddy: {
    goal: 'Thấy dòng điện xoáy Foucault hãm chuyển động của nam châm và điều gì quyết định lực hãm.',
    tools: [
      'Ống kim loại dài 1 m kẹp thẳng đứng trên giá (giữa bàn); vẽ trong suốt để thấy nam châm bên trong.',
      'Nam châm trụ (đỏ – xanh, trên bàn cạnh ống): chụm để cầm, đưa lên miệng ống rồi buông cho rơi. Thời gian rơi 1 m hiện ở góc dưới bên trái.',
      'Khay "Vật liệu ống": Chì, Đồng thau, Nhôm, Đồng. Khay "Bề dày thành (mm)": 0,5 đến 5. Khay "Rãnh xẻ dọc": Nguyên, Xẻ nửa, Xẻ hết. Cầm mẫu đưa tới ống rồi buông để thay ống.',
    ],
    steps: [
      st('Lắp ống đồng, thành dày, không xẻ rãnh rồi thả nam châm.', 'Nam châm rơi làm từ thông qua từng vòng của thành ống biến thiên, sinh dòng điện xoáy. Theo định luật Lenz dòng này chống lại chuyển động.', ['Cầm mẫu "Đồng" ở khay "Vật liệu ống", đưa tới ống trên giá rồi buông.', 'Làm tương tự: "3" ở khay bề dày thành (mm), "Nguyên" ở khay "Rãnh xẻ dọc".', 'Cầm nam châm trên bàn, đưa lên miệng ống rồi buông tay; đọc thời gian rơi 1 m ở góc dưới bên trái.'], 'Nam châm trôi xuống rất chậm, mất khoảng 15 giây; vận tốc giới hạn khoảng 6,6 cm/s; ô kết quả báo "Đạt".'),
      st('Đổi sang ống nhôm, đồng thau, chì có cùng bề dày.', 'Kim loại dẫn điện kém hơn cho dòng xoáy yếu hơn nên lực hãm nhỏ hơn, nam châm rơi nhanh hơn.', ['Đặt bề dày 1 mm. Lắp ống "Nhôm", thả nam châm và đọc thời gian rơi.', 'Lắp ống "Đồng thau" rồi "Chì", đọc lại.'], 'Nhôm 1 mm: khoảng 3 giây. Chì 1 mm: khoảng 0,6 giây, gần như rơi tự do.'),
      st('Đổi bề dày thành ống.', 'Thành dày cho dòng xoáy chạy qua tiết diện lớn hơn (điện trở nhỏ hơn) nên hãm mạnh hơn.', ['Lắp ống "Đồng", lần lượt lắp bề dày 0,5, 1, 2, 3, 5 mm.', 'Ghi thời gian rơi sau mỗi lần.'], 'Thành càng dày thì nam châm càng rơi chậm.'),
      st('Lắp ống xẻ rãnh dọc.', 'Rãnh cắt đứt đường đi khép kín của dòng xoáy quanh ống: gần như không còn lực hãm, nam châm rơi gần như tự do.', ['Lắp ống "Đồng" 3 mm, mẫu rãnh "Xẻ hết", rồi thả nam châm lần nữa.', 'Thử thêm "Xẻ nửa" và so sánh.'], 'Xẻ hết: thời gian rơi chỉ còn khoảng 0,45 giây dù là ống đồng dày; xẻ nửa: nằm giữa hai mức.'),
    ],
    conclude: 'Lực hãm từ tỉ lệ với độ dẫn điện, bề dày và vận tốc; nam châm nhanh chóng đạt vận tốc giới hạn. Đây là nguyên lí phanh từ của tàu cao tốc.',
  },
  photo: {
    goal: 'Kiểm chứng phương trình Einstein về hiệu ứng quang điện và đo hằng số Planck.',
    steps: [
      st('Lắp tấm cathode Cs và đèn tím; để điện áp hãm bằng 0.', 'Photon tím có năng lượng hf lớn hơn công thoát A của Cs nên electron bật ra, có dòng quang điện.', ['Cầm tấm "Cs" ở khay "Tấm cathode", đưa vào cathode trong ống chân không rồi buông.', 'Cầm kính lọc "Tím" ở khay "Đèn chiếu", đưa tới trước đèn rồi buông.', 'Kiểm tra núm "Điện áp hãm" đang ở 0 V.'], 'Đèn sáng tím; dòng quang điện còn 100 %; năng lượng photon hf khoảng 3,10 eV.'),
      st('Tăng điện áp hãm tới khi dòng vừa về 0.', 'Điện áp hãm đẩy electron quay lại cathode. Dòng tắt khi e·U_h bằng động năng cực đại: e·U_h = hf − A.', ['Giữ ngón tay trên nút "+" của núm "Điện áp hãm" và theo dõi dòng chữ "Dòng quang điện còn … %".', 'Khi gần tới 0 thì nhả tay và chỉnh từng nhịp ngắn bằng nút "+" / "−".', 'Ghi U_h khi dòng đúng bằng 0.'], 'Dòng tắt ở U_h khoảng 1,15 V (= 3,10 − 1,95).'),
      st('Đổi sang đèn lam, lục, vàng rồi lặp lại.', 'Tần số thấp hơn cho U_h nhỏ hơn. U_h theo f là đường thẳng có độ dốc h/e: từ đó tính ra h.', ['Đổi sang kính lọc "Lam", tìm lại U_h; làm tiếp với "Lục", "Vàng".', 'Ghi bốn cặp (f, U_h). Đèn có f: Vàng 5,2 · Lục 5,7 · Lam 6,5 · Tím 7,5 (đơn vị 10¹⁴ Hz).'], 'U_h lần lượt khoảng 0,20 · 0,41 · 0,74 · 1,15 V: các điểm nằm trên một đường thẳng, mỗi 10¹⁴ Hz tăng thêm 0,41 V (h/e).'),
      st('Thử đèn đỏ, hoặc đổi cathode sang Zn hay Cu.', 'Khi hf < A không electron nào bật ra dù ánh sáng mạnh đến đâu: ánh sáng trao năng lượng theo từng photon, không cộng dồn.', ['Lắp đèn "Đỏ" với cathode "Cs" và đọc dòng chữ cuối màn hình.', 'Vặn núm "Cường độ sáng" lên 100 %: chùm sáng dày hơn nhưng vẫn không có electron nào.', 'Lắp lại đèn "Tím", vặn cường độ lên xuống: số electron đổi theo, còn U_h cần thì không đổi.', 'Lắp cathode "Zn" rồi thử "Tím", sau đó thử "UV".'], 'Đèn đỏ với Cs: "Không có electron bật ra: tần số dưới giới hạn quang điện" (f₀ = 4,72·10¹⁴ Hz). Zn có A = 4,3 eV nên cả đèn tím (3,10 eV) và UV (4,14 eV) đều không đủ.'),
    ],
    conclude: 'Năng lượng ánh sáng đến theo từng lượng tử hf. Có tần số giới hạn f₀ = A/h, và h đo được từ độ dốc U_h theo f.',
  },
  rutherford: {
    goal: 'Hiểu vì sao thí nghiệm tán xạ hạt α dẫn tới mẫu nguyên tử có hạt nhân.',
    steps: [
      st('Lắp lá vàng (Au), để tham số va chạm b lớn rồi quan sát quỹ đạo.', 'Hạt bay xa hạt nhân chỉ chịu lực đẩy Coulomb rất yếu nên gần như đi thẳng: nguyên tử hầu hết là khoảng trống.', ['Cầm khung lá "Au" ở khay "Lá kim loại", đưa tới giá đỡ trước nguồn hạt α rồi buông.', 'Hàng núm phía trước từ trái sang: "Động năng hạt α", "Tham số va chạm b". Để động năng 5 MeV, b khoảng 300 fm.', 'Đọc góc lệch ở cuối màn hình.'], 'Hạt α gần như đi thẳng, chỉ lệch khoảng 8,7°.'),
      st('Giảm dần b.', 'Càng bay sát hạt nhân lực đẩy càng mạnh, góc lệch θ tăng theo tan(θ/2) = d/(2b), với d là khoảng cách gần nhất khi bắn trực diện.', ['Giữ ngón tay trên nút "−" của núm "Tham số va chạm b" (thang đo chia theo logarit nên mỗi nhịp đổi nhiều ở giá trị lớn).', 'Dừng ở b khoảng 100 fm và đọc góc lệch.'], 'Góc lệch tăng lên khoảng 25,6°.'),
      st('Giảm b tới khi hạt bật ngược (θ > 90°).', 'Chỉ xảy ra khi b < d/2, cỡ vài chục fm, trong khi nguyên tử rộng 100 000 fm. Vì thế chỉ khoảng một trên vài chục nghìn hạt bật ngược.', ['Tiếp tục giữ nút "−" tới b khoảng 10 fm.', 'Đọc dòng chữ cuối màn hình về khoảng cách gần nhất d và tỉ lệ hạt bật ngược.'], 'Hạt bật ngược, lệch khoảng 133°; d = 45,5 fm; ước tính một trên khoảng 26 000 hạt bật ngược. Ô kết quả báo "Đạt".'),
      st('Đổi lá kim loại sang Al, hoặc tăng động năng hạt α.', 'Điện tích hạt nhân nhỏ hơn hoặc hạt nhanh hơn thì bị lệch ít hơn: lực là lực Coulomb giữa hai điện tích dương.', ['Giữ b = 10 fm. Đổi sang khung lá "Al" và so góc lệch.', 'Đặt lại "Au", tăng núm "Động năng hạt α" lên 10 MeV và so lại.'], 'Nhôm (Z = 13): chỉ lệch khoảng 41° và d chỉ còn 7,5 fm. Tăng động năng thì hạt tiến sát hạt nhân hơn nên d giảm.'),
    ],
    conclude: 'Điện tích dương và gần hết khối lượng nguyên tử dồn vào một hạt nhân rất nhỏ ở tâm.',
  },
  optics: {
    goal: 'Dùng định luật phản xạ để dẫn tia laser vòng qua vật cản vào đúng trục đầu thu.',
    tools: [
      'Nguồn laser (bên trái) bắn tia ngang; vách đen chắn đường thẳng; đầu thu là một ống ở bên phải, chỉ nhận tia đi gần song song với trục ống.',
      'Ba gương phẳng nằm sẵn ở phía trước bàn (Gương 1, 2, 3). Chụm vào THÂN gương để dời gương tới chỗ khác trên bàn.',
      'Núm vàng ở đầu mỗi gương: chụm vào núm rồi đưa tay vòng quanh gương để xoay góc gương. Gương xoay góc α thì tia phản xạ quay 2α nên phải xoay nhẹ tay.',
      'Bảng bên phải: mỗi gương có bốn nút xoay −1°, −0,1°, +0,1°, +1° để chỉnh tinh; nút "Xếp mẫu 3 gương" xem đáp án mẫu; nút "Làm lại" trả ba gương về vị trí đầu.',
    ],
    steps: [
      st('Xác định đường tia từ laser và vị trí vách đen chắn đường thẳng tới đầu thu.', 'Ánh sáng truyền thẳng nên muốn tới đầu thu phải đổi hướng tia bằng gương.', ['Nhìn tia laser đi thẳng từ nguồn tới vách đen.', 'Nhìn vị trí và hướng miệng ống của đầu thu, nghĩ xem tia phải đi theo đường gấp khúc nào.', 'Đọc dòng "Tia chưa tới đầu thu" ở bảng.'], 'Tia dừng ở vách đen; chưa gương nào được chạm (nhãn "tia chưa chạm").'),
      st('Đặt gương thứ nhất vào đường tia.', 'Tại gương, góc phản xạ bằng góc tới (đo so với pháp tuyến của gương).', ['Chụm vào thân gương 1, kéo ra giữa đường tia (phía trước vách) rồi buông.', 'Nhìn nhãn "góc tới" của gương 1 ở bảng: số xuất hiện nghĩa là tia đã chạm gương.'], 'Tia gãy khúc tại gương 1 và đi theo hướng mới; bảng ghi "Gương 1: góc tới …°".'),
      st('Xoay gương để tia phản xạ đi tới gương kế tiếp.', 'Xoay gương một góc α thì tia phản xạ quay 2α: phải xoay rất nhẹ tay.', ['Chụm vào núm vàng ở đầu gương 1.', 'Đưa tay vòng quanh gương từ từ cho tới khi tia nhắm vào vị trí định đặt gương 2; buông tay.', 'Chụm vào thân gương 2, kéo tới đúng điểm tia đang chiếu rồi buông.'], 'Tia phản xạ lần hai tại gương 2; bảng ghi "tia phản xạ 2 lần".'),
      st('Đặt gương cuối để tia vào miệng ống thu rồi chỉnh tinh.', 'Đầu thu chỉ nhận tia đi gần song song với trục ống, giống ghép tia vào sợi quang.', ['Dời gương cuối tới chỗ tia chiếu tới và xoay bằng núm vàng sao cho tia hướng vào miệng ống.', 'Mở tab Thao tác, bấm các nút ±0,1° của gương cuối cho tới khi dòng trạng thái báo lệch trục dưới 6°.', 'Muốn thử thách: chỉ dùng hai gương, đưa gương còn lại ra ngoài đường tia.'], 'Dòng trạng thái đổi sang "Đạt với … gương: đầu thu nhận đủ tín hiệu"; tia sáng bừng ở miệng ống.'),
    ],
    conclude: 'Hai gương là đủ để chỉnh cả vị trí lẫn hướng của một tia: đây là cách căn chỉnh quang học trong phòng thí nghiệm thật.',
  },
  shock: {
    goal: 'Quan sát sóng xung kích xuất hiện khi dòng khí vượt tốc độ âm thanh.',
    steps: [
      st('Lắp mũi nêm nhọn và để số Mach dưới 1.', 'Dưới âm, nhiễu áp suất truyền ngược dòng được nên dòng khí "biết trước" vật cản và uốn êm quanh nó.', ['Cầm mũi nêm "15°" trong khay, đưa vào chỗ đặt mẫu của ống khí động rồi buông.', 'Núm "Số Mach" đang ở 0,8 (giá trị ban đầu).', 'Đọc dòng chữ cuối màn hình.'], 'Dòng chữ báo "Dưới âm: chưa có sóng xung kích"; không có đường sóng nào trên hình.'),
      st('Tăng số Mach lên trên 1.', 'Nhiễu không còn chạy kịp lên phía trước, dồn lại thành mặt sóng xiên bám vào mũi nêm; góc Mach μ = arcsin(1/M).', ['Đặt ngón tay lên nút "+" của núm "Số Mach" và giữ cho tới khi M khoảng 2.', 'Nhả tay, đọc góc sóng và áp suất.'], 'Xuất hiện sóng xiên khoảng 45° với áp suất sau sóng gấp khoảng 2,2 lần; góc Mach μ = 30°.'),
      st('Tăng tiếp tới Mach 3 và đọc tỉ số áp suất.', 'Sóng nghiêng sát vào thân hơn, áp suất sau sóng tăng vọt theo p₂/p₁ = 1 + 2γ/(γ + 1)·(M²sin²β − 1).', ['Giữ nút "+" tới M khoảng 3, nhả tay.', 'So góc sóng và tỉ số áp suất với bước trước.'], 'Sóng xiên nghiêng còn khoảng 32° (sát mũi hơn); áp suất tăng lên khoảng 2,8 lần.'),
      st('Lắp mũi nêm tù (35°, 45°).', 'Mỗi số Mach chỉ bẻ được dòng tới một góc tối đa. Vượt quá thì sóng tách khỏi mũi thành sóng cung, lực cản và nhiệt tăng mạnh.', ['Giữ Mach = 3. Đổi sang mũi nêm "25°" và đọc kết quả.', 'Đặt tiếp "45°".'], 'Mũi 45° ở Mach 3: dòng chữ báo "Sóng TÁCH khỏi mũi (sóng cung): mũi quá tù so với số Mach này"; sóng cung nằm phía trước mũi.'),
    ],
    conclude: 'Trên Mach 1 khí bị nén đột ngột qua sóng xung kích; hình dạng mũi quyết định sóng bám hay tách.',
  },
  matterwave: {
    goal: 'Thấy phân tử lớn C₆₀ cũng giao thoa như sóng và vì sao va chạm làm mất giao thoa.',
    steps: [
      st('Hạ áp suất khí dư xuống thấp rồi chờ vài trăm phân tử rơi lên màn.', 'Từng phân tử rơi ở một chỗ ngẫu nhiên, nhưng gộp lại thành vân sáng tối: mỗi phân tử đi qua nhiều khe như một sóng.', ['Hàng núm phía trước từ trái sang: "Nhiệt độ lò", "Áp suất khí dư". Giá trị ban đầu của áp suất là cao nhất (10⁻⁶ mbar): chưa thấy vân.', 'Giữ ngón tay trên nút "−" của núm "Áp suất khí dư" tới khoảng 10⁻⁸ mbar rồi nhả.', 'Chờ khoảng 10 giây, nhìn màn đầu dò ở bên phải (nhìn từ trên).'], 'Các chấm xanh rơi dần lên màn và tập trung thành các vạch song song sáng tối xen kẽ; độ tương phản khoảng 78 %.'),
      st('Tăng nhiệt độ lò.', 'Phân tử nhanh hơn có bước sóng de Broglie λ = h/(mv) ngắn hơn nên các vân sít lại.', ['Giữ nút "+" của núm "Nhiệt độ lò" tới khoảng 1100 K, nhả tay.', 'Chờ màn thu lại (đổi thông số thì màn bị xóa) và so khoảng cách giữa hai vân.'], 'λ giảm từ 3,41 pm xuống 3,08 pm; khoảng cách vân thu lại từ 42,6 µm còn 38,5 µm.'),
      st('Lắp phân tử nặng hơn (C₇₀, C₈₄).', 'Khối lượng lớn hơn cũng làm λ ngắn lại: vật càng nặng tính sóng càng khó thấy.', ['Cầm lọ "C₈₄" ở khay "Phân tử", đưa tới lò bay hơi rồi buông.', 'Đặt lại nhiệt độ lò 900 K, chờ màn thu lại.'], 'λ còn khoảng 2,88 pm; vân sít hơn nữa (khoảng cách vân 36 µm).'),
      st('Tăng dần áp suất khí dư.', 'Mỗi va chạm với phân tử khí để lộ đường đi của C₆₀ (một phép "đo"), làm mất kết hợp: vân mờ dần thành vệt đều.', ['Giữ nút "+" của núm "Áp suất khí dư" từ 10⁻⁸ lên 10⁻⁶ mbar.', 'Chờ màn thu lại và nhìn độ rõ của vân.'], 'Vân mờ dần; ở 10⁻⁶ mbar độ tương phản về 0 % và dòng chữ báo "Khí dư làm phân tử mất kết hợp".'),
    ],
    conclude: 'Mọi vật chất đều có tính sóng; ta không thấy ở vật lớn vì λ quá nhỏ và vì môi trường liên tục làm mất kết hợp.',
  },
  ligo: {
    goal: 'Tìm tín hiệu sóng hấp dẫn chìm trong nhiễu bằng phương pháp lọc khớp mẫu.',
    steps: [
      st('Nhìn dải dữ liệu trên cùng khi chưa chỉnh gì.', 'Tín hiệu yếu hơn nhiễu nên mắt thường không thấy được.', ['Nhìn ba dải trên mặt bàn: trên cùng là dữ liệu cảm biến, giữa là dạng sóng mẫu, dưới cùng là đầu ra bộ lọc.', 'Đọc dòng chữ cuối màn hình: giá trị ρ và ngưỡng 8.'], 'Dải dữ liệu chỉ là đường ngoằn ngoèo nhiễu; đầu ra bộ lọc thấp hơn đường ngưỡng đỏ (ρ nhỏ hơn 8).'),
      st('Chỉnh khối lượng hai lỗ đen để đổi dạng sóng mẫu.', 'Hai lỗ đen quay quanh nhau càng lúc càng nhanh trước khi sáp nhập; tần số tăng dần ("chirp") phụ thuộc khối lượng.', ['Hàng núm phía trước từ trái sang: "Khối lượng lỗ đen 1", "Khối lượng lỗ đen 2", "Mức nhiễu".', 'Giữ nút "+" của núm lỗ đen 1 tới khoảng 36 M☉, rồi núm lỗ đen 2 tới khoảng 29 M☉.', 'Quan sát dải giữa (sóng mẫu) đổi dạng và đỉnh ở dải dưới.'], 'Dải sóng mẫu có dạng "chirp" dao động nhanh dần rồi tắt; đỉnh của đầu ra bộ lọc cao lên.'),
      st('Chỉnh tới khi đỉnh đầu ra vượt ngưỡng ρ = 8.', 'Nhân dữ liệu với mẫu rồi cộng dồn: nhiễu ngẫu nhiên tự triệt tiêu, còn tín hiệu khớp mẫu thì cộng lên thành đỉnh.', ['Hạ núm "Mức nhiễu" xuống khoảng 1,5 bằng nút "−".', 'Chỉnh tinh hai núm khối lượng (từng nhịp ngắn) cho tới khi dòng chữ đổi.'], 'Dòng chữ báo "Phát hiện: ρ = 16,0 vượt ngưỡng 8"; ô kết quả báo "Đạt".'),
      st('Thử cặp 40 và 26 khối lượng Mặt Trời thay cho 36 và 29; rồi tăng mức nhiễu.', 'Hai cặp có cùng khối lượng chirp nên đỉnh gần như nhau: đó là đại lượng đo chính xác nhất. Nhiễu lớn hơn làm ρ giảm.', ['Chỉnh lỗ đen 1 lên 40, lỗ đen 2 xuống 26 và so ρ.', 'Đặt lại 36 và 29, giữ nút "+" của núm "Mức nhiễu" lên 4 rồi đọc ρ.'], 'Cặp 40 + 26: khối lượng chirp 27,9 (so với 28,1) và ρ vẫn bằng 16,0. Nhiễu 4: ρ chỉ còn 6,0, dưới ngưỡng.'),
    ],
    conclude: 'Biết trước dạng sóng cần tìm cho phép rút tín hiệu ra khỏi nhiễu mạnh hơn nó nhiều lần.',
  },
  bec: {
    goal: 'Làm lạnh đám nguyên tử tới khi ngưng tụ Bose–Einstein xuất hiện.',
    steps: [
      st('Quan sát ảnh đám nguyên tử ở nhiệt độ ban đầu.', 'Trên nhiệt độ tới hạn T_c đám khí là một đám mây nhiệt rộng, mật độ dạng chuông.', ['Nhìn bảng ảnh hấp thụ nằm trên mặt bàn (nhìn từ trên): các chấm cam là nguyên tử.', 'Hàng núm phía trước từ trái sang: "Nhiệt độ đám khí", "Số nguyên tử", "Tần số bẫy".', 'Đọc dòng chữ cuối màn hình: T/T_c.'], 'Đám chấm cam rộng và thưa; T/T_c khoảng 3,8; ngưng tụ 0 %.'),
      st('Giảm nhiệt độ qua T_c.', 'Dưới T_c một đỉnh hẹp và đặc mọc lên giữa đám mây: các nguyên tử dồn vào cùng trạng thái lượng tử thấp nhất.', ['Giữ ngón tay trên nút "−" của núm "Nhiệt độ đám khí" (thang chia theo logarit).', 'Nhả tay ở 300 nK rồi đọc, sau đó giảm tiếp xuống khoảng 150 nK.'], 'Ở 300 nK vẫn là đám nhiệt (T/T_c = 1,14). Ở 150 nK xuất hiện lõi hẹp ở giữa và đỉnh nhọn trên đường mật độ.'),
      st('Tiếp tục làm lạnh tới khi hơn nửa số nguyên tử ngưng tụ.', 'Tỉ lệ ngưng tụ N₀/N = 1 − (T/T_c)³ với khí lí tưởng trong bẫy điều hòa.', ['Giữ nút "−" tới 150 nK rồi tới 50 nK.', 'Đọc phần trăm ngưng tụ ở mỗi mức.'], 'T_c khoảng 264 nK. 150 nK: ngưng tụ 82 %. 50 nK: 99 % và lõi hầu như chiếm hết.'),
      st('Đổi số nguyên tử và tần số bẫy.', 'T_c tỉ lệ với ω·N^(1/3): bẫy chặt hơn hoặc nhiều nguyên tử hơn thì ngưng tụ ở nhiệt độ cao hơn.', ['Giữ nhiệt độ 150 nK. Tăng núm "Tần số bẫy" lên 300 Hz và núm "Số nguyên tử" lên 10⁶.', 'Đọc T_c mới ở dòng chữ cuối màn hình.'], 'T_c tăng lên khoảng 1350 nK nên T/T_c chỉ còn 0,11: gần như toàn bộ nguyên tử đã ngưng tụ.'),
    ],
    conclude: 'Ở nhiệt độ đủ thấp các boson cùng chiếm một trạng thái lượng tử và hành xử như một sóng vật chất khổng lồ.',
  },

  // ------------------------------------------------------------------ Hóa học
  chem: {
    goal: 'Tự do tiến hành phản ứng với các chất trên kệ, quan sát hiện tượng và viết phương trình.',
    tools: [
      'Kệ hóa chất (phía sau): chai hóa chất theo từng nhóm; dãy thẻ trước kệ chọn nhóm (acid, base, muối, kim loại, hữu cơ…). Đưa tay tới một chai để đọc tên, tính chất vật lí và hóa học ngay trên chai.',
      'Giá ống nghiệm và cốc thủy tinh (giữa bàn): chụm vào ống để nhấc ra thùng thải khi muốn đổ bỏ.',
      'Kính bảo hộ (gần bạn, góc phải): chạm vào để đeo.',
      'Đèn cồn (bên phải): cầm đưa tới dưới ống rồi buông, ống được kẹp lên và đun; cầm đèn ra để ngừng. Nhiệt kế (gần bạn): cắm vào ống để đọc nhiệt độ.',
      'Nút cao su có ống dẫn khí (gần bạn, bên trái): đậy nút vào ống sinh khí, cắm đầu ống dẫn vào ống kia, khí tự sục qua.',
      'Bát thải (phía sau, bên phải): đổ bỏ ống nghiệm vào đây.',
      'Góc an toàn (phía sau, bên phải): bình CO₂, vòi rửa mắt, NaHCO₃, dung dịch citric acid loãng và khăn. Có sự cố thì cầm đúng thứ cần dùng theo thẻ hướng dẫn hiện ra.',
      'Thẻ trên ống (hiện khi đưa tay tới hoặc khi vừa có phản ứng) ghi thể tích, nhiệt độ, pH, chất bên trong, hiện tượng và phương trình.',
    ],
    steps: [
      st('Đeo kính bảo hộ trước khi lấy hóa chất.', 'Quy tắc an toàn đầu tiên của phòng thí nghiệm; bài sẽ ghi lại vi phạm nếu quên.', ['Đưa tay tới kính bảo hộ ở góc phải gần bạn và chụm một lần.', 'Nhìn đầu màn hình: "Đã đeo kính bảo hộ".'], 'Kính rời khỏi bàn; từ giờ giọt bắn bị kính chặn lại.'),
      st('Chọn nhóm chất và ống nghiệm.', 'Chất được xếp theo nhóm (acid, base, muối, kim loại, hữu cơ…) như kệ hóa chất thật.', ['Chạm một thẻ ở dãy trước kệ để đổi nhóm, ví dụ "Muối".', 'Chạm vào chai "AgNO₃ 0,1 M" và đọc thẻ tính chất ngay trên chai.', 'Chọn một ống nghiệm còn trống trên giá.'], 'Kệ hiện các chai của nhóm vừa chọn; thẻ ghi tính chất vật lí (màu, tan, nhiệt độ sôi…) và các phản ứng của chất.'),
      st('Rót chất vào ống.', 'Lượng rót quyết định chất nào dư, chất nào hết; rót từ từ để thấy hiện tượng xuất hiện dần.', ['Chụm vào chai "AgNO₃ 0,1 M" và kéo lên trên miệng ống nghiệm; chai nghiêng khi đã đúng chỗ.', 'Vẫn chụm và giữ khoảng 1–2 giây rồi nhả để dừng.', 'Lặp lại với chai "NaCl 0,1 M" vào cùng ống.'], 'Cho NaCl vào AgNO₃: dung dịch đục ngay rồi có kết tủa trắng AgCl lắng xuống đáy; phương trình Ag⁺ + Cl⁻ → AgCl↓ hiện trên ống.'),
      st('Quan sát hiện tượng và phương trình.', 'Mỗi dấu hiệu ứng với một loại phản ứng: kết tủa (trao đổi ion), sủi khí, đổi màu chỉ thị (acid–base), nóng lên (tỏa nhiệt).', ['Nhìn ống: màu dung dịch, lớp kết tủa, bọt khí.', 'Đọc nhiệt độ, pH và hiện tượng trên thẻ của ống.', 'Thử ống khác: cho Na₂CO₃ rồi HCl và nhìn bọt khí.'], 'Na₂CO₃ + HCl: sủi bọt CO₂ mạnh, bọt dâng lên trong ống; có chỉ thị phenolphthalein thì màu hồng mất khi pH giảm.'),
      st('Đun nóng hoặc dẫn khí khi cần.', 'Nhiều phản ứng chỉ xảy ra khi đun; dẫn khí sang ống thứ hai để nhận biết khí sinh ra.', ['Cầm đèn cồn đưa tới ống rồi buông; sôi mạnh thì cầm đèn ra ngay.', 'Cầm nút cao su đậy vào ống sinh khí, rồi cầm đầu ống dẫn cắm vào ống chứa nước vôi trong.'], 'Ống nóng lên, nhãn nhiệt độ tăng; khí CO₂ dẫn sang làm nước vôi trong đục (CaCO₃).'),
      st('Đổ bỏ khi xong.', 'Không đổ hóa chất thừa trở lại chai và không trộn bừa các chất thải.', ['Chụm vào ống nghiệm, kéo tới bát thải rồi buông.'], 'Ống trống rỗng, nhật kí ghi đã đổ bỏ.'),
    ],
    conclude: 'Mở thẻ của từng chất để xem các phản ứng đặc trưng và nút "Thử với" các chất làm cặp.',
  },
  chlorine: {
    goal: 'Tìm ra chất thật sự tẩy màu trong nước chlorine.',
    tools: [
      'Bình điều chế (bên trái): KMnO₄ trong bình tam giác, HCl đặc trong phễu nhỏ giọt. Chụm và GIỮ vào khóa phễu màu xanh để nhỏ acid; giữ càng lâu khí chlorine trong bình thu càng đậm (tới 100 %).',
      'Bình rửa khí (giữa đường ống): đang lắp bình H₂SO₄ đặc màu hổ phách, làm khô khí. Bình còn lại (nước, màu xanh) để ở phía trước; cầm nó đặt vào giữa đường ống rồi buông để đổi.',
      'Bình thu khí (bên phải): khí chlorine màu vàng lục, đậm dần theo nồng độ.',
      'Mảnh vải màu hồng: chụm để cầm, thả vào bình thu khí thì đồng hồ bắt đầu chạy; đưa ra ngoài rồi buông thì thay bằng mảnh vải mới.',
    ],
    steps: [
      st('Thử với khí chlorine KHÔ.', 'Khí Cl₂ khô không làm mất màu vải dù để lâu: bản thân phân tử Cl₂ không phải là chất tẩy màu.', ['Kiểm tra bình giữa đường ống là bình "H₂SO₄ đặc (làm khô khí)".', 'Chụm và giữ khóa phễu xanh khoảng 3 giây cho khí chlorine đậm lên (nhìn màu vàng lục trong bình thu).', 'Nếu vải đang ở ngoài: chụm vào mảnh vải, đưa tới trên bình thu khí rồi buông.', 'Chờ 10 giây, đọc nhãn phía trên mảnh vải.'], 'Nhãn báo "mất 0 % màu"; vải vẫn hồng đậm.'),
      st('Đổi sang khí chlorine ẨM.', 'Cl₂ tác dụng với nước: Cl₂ + H₂O ⇌ HCl + HClO. Chỉ khi có nước mới sinh ra HClO.', ['Chụm vào bình "Nước (khí ẩm)" ở phía trước, đưa tới giữa đường ống (chỗ bình H₂SO₄ đang đứng) rồi buông.', 'Chụm vào mảnh vải, đưa ra ngoài bình rồi buông để lấy mảnh vải mới.', 'Thả mảnh vải mới vào bình thu khí.'], 'Trong bình xuất hiện các giọt hơi nước li ti; vải nhạt màu dần ngay trong vài giây đầu.'),
      st('Tẩy trắng hoàn toàn.', 'HClO là chất oxi hóa mạnh, phá vỡ phân tử chất màu. Nồng độ chlorine và thời gian tiếp xúc càng lớn thì tẩy càng nhanh.', ['Giữ khóa phễu cho tới khi nhãn báo khí chlorine 100 %.', 'Để vải trong bình tới khi nhãn báo mất trên 95 % màu.', 'Mở tab Thao tác để xem ô kết quả báo "Đạt".'], 'Vải chuyển từ hồng sang trắng ngà trong khoảng 2 đến 4 giây.'),
    ],
    conclude: 'Tác nhân tẩy màu là acid hipoclorơ HClO chứ không phải Cl₂ khô. Chlorine rất độc: ngoài đời phải làm trong tủ hút.',
  },
  alkali: {
    goal: 'So sánh mức độ hoạt động của các kim loại kiềm khi tác dụng với nước.',
    tools: [
      'Năm lọ kim loại ngâm dầu (hàng phía trước): Li, Na, K, Rb, Cs. Chụm để cầm một lọ, đặt lên tấm cắt màu trắng rồi buông: thỏi kim loại trên tấm cắt đổi sang kim loại đó.',
      'Tấm cắt có thước mm (bên trái): chụm vào con dao và kéo dọc thỏi kim loại để chọn cỡ mẩu từ 1 đến 20 mm.',
      'Mẩu kim loại (phần sáng màu bên trái lưỡi dao): chụm để cầm, đưa tới trên chậu nước rồi buông.',
      'Chậu thủy tinh (bên phải): nước có sẵn phenolphthalein, không màu khi chưa có kiềm.',
    ],
    steps: [
      st('Thả một mẩu sodium nhỏ.', 'Na nhẹ hơn nước nên nổi, phản ứng tỏa nhiệt làm nó nóng chảy thành giọt tròn chạy trên mặt nước: 2Na + 2H₂O → 2NaOH + H₂↑.', ['Nhìn nhãn trên tấm cắt: đang là Na. Nếu không, cầm lọ "Na" đặt lên tấm cắt.', 'Chụm vào con dao, kéo tới vạch 4 mm rồi buông.', 'Chụm vào mẩu kim loại vừa cắt, đưa tới trên chậu nước rồi buông tay.'], 'Mẩu sodium vo tròn, chạy vòng quanh mặt nước khoảng 7 giây rồi tan hết; không có lửa.'),
      st('Nhìn màu dung dịch sau phản ứng.', 'NaOH là base mạnh nên phenolphthalein chuyển hồng (pH trên 8,2).', ['Chờ mẩu kim loại tan hết.', 'Đọc dòng chữ cuối màn hình và giá trị pH ở tab Thao tác.'], 'Nước trong chậu chuyển sang hồng; pH khoảng 11.'),
      st('Đi lần lượt từ Li tới Cs với cùng cỡ mẩu 4 mm.', 'Đi xuống nhóm IA, electron ngoài cùng càng xa hạt nhân càng dễ nhường nên phản ứng mãnh liệt dần.', ['Cầm lọ "Li" đặt lên tấm cắt (chậu được thay nước mới), thả mẩu 4 mm, quan sát.', 'Làm tương tự với K, rồi Rb, rồi Cs.', 'Ghi lại mức độ của từng kim loại.'], 'Li: sủi bọt êm. Na: chạy trên mặt nước. K: khí H₂ bốc cháy với ngọn lửa tím. Rb và Cs: nổ.'),
      st('Tăng cỡ mẩu sodium.', 'Mẩu lớn tỏa nhiều nhiệt hơn mức nước kịp tản đi, khí H₂ bốc cháy rồi nổ, bắn kiềm nóng. Vì thế trong thực tế chỉ dùng mẩu bằng hạt đậu xanh.', ['Đặt lại lọ "Na" lên tấm cắt.', 'Kéo dao tới 10 mm, thả mẩu; rồi kéo tới 20 mm, thả mẩu.'], 'Mẩu 10 mm: H₂ cháy với ngọn lửa vàng. Mẩu 20 mm: nổ.'),
    ],
    conclude: 'Tính khử của kim loại kiềm tăng dần từ Li tới Cs; luôn dùng mẩu nhỏ và đứng xa.',
  },
  no2: {
    goal: 'Kiểm chứng nguyên lí Le Chatelier với cân bằng 2NO₂ (nâu đỏ) ⇌ N₂O₄ (không màu).',
    tools: [
      'Xi-lanh thủy tinh nằm ngang (giữa bàn): chứa hỗn hợp khí; chấm nâu là NO₂, chấm trắng là N₂O₄.',
      'Cán pít-tông (đĩa trắng ở đầu bên phải): chụm vào và đẩy sang trái để nén (tới 5 atm), kéo sang phải để giãn (tới 0,5 atm).',
      'Bể nước bao quanh xi-lanh: màu bể đổi từ xanh (lạnh) sang cam (nóng); nhãn phía trước ghi nhiệt độ.',
      'Cốc "Nước đá" và cốc "Nước sôi" (phía trước): chụm để cầm, đưa tới trên bể thì cốc tự nghiêng và rót; giữ càng lâu nhiệt độ đổi càng nhiều (khoảng 25 °C mỗi giây).',
    ],
    steps: [
      st('Quan sát trạng thái ban đầu ở 25 °C, 1 atm.', 'Hỗn hợp cân bằng có cả NO₂ nâu đỏ và N₂O₄ không màu nên ống màu nâu vừa.', ['Chưa chạm vào gì. Đọc dòng chữ cuối màn hình: phần trăm NO₂ và N₂O₄.', 'Nhìn tỉ lệ chấm nâu và chấm trắng trong xi-lanh.'], 'Khoảng 30 % số phân tử là NO₂.'),
      st('Đun nóng rồi làm lạnh bể nước.', 'Chiều tạo N₂O₄ tỏa nhiệt (ΔH = −57 kJ). Đun nóng thì cân bằng dịch về chiều thu nhiệt, tạo NO₂ (đậm màu); làm lạnh thì về N₂O₄ (nhạt màu).', ['Chụm vào cốc "Nước sôi", đưa tới trên bể và giữ cho tới khi nhãn bể báo khoảng 80 °C, rồi đưa cốc ra và buông.', 'Quan sát màu xi-lanh.', 'Chụm vào cốc "Nước đá", giữ trên bể tới khi nhãn báo 0 °C.'], 'Ở 80 °C ống nâu đậm, chấm nâu chiếm đa số. Ở 0 °C ống nhạt hẳn.'),
      st('Nén khí bằng pít-tông.', 'Chiều tạo N₂O₄ giảm số mol khí (2 → 1) nên tăng áp suất đẩy cân bằng về phía N₂O₄.', ['Chụm vào đĩa trắng ở đầu cán pít-tông.', 'Đẩy từ từ sang trái tới khi nhãn báo khoảng 3 atm, rồi buông tay.'], 'Cột khí ngắn lại; phần trăm NO₂ giảm, số chấm nâu ít đi.'),
      st('Kết hợp lạnh và nén để hầu hết NO₂ thành N₂O₄.', 'Số nguyên tử không đổi, chỉ tỉ lệ giữa hai dạng phân tử thay đổi theo điều kiện. Ống vẫn còn nâu vì khí bị nén đặc lại: màu theo nồng độ NO₂, không theo phần trăm.', ['Giữ bể ở 0 °C và pít-tông ở khoảng 3 atm.', 'Đọc phần trăm NO₂: phải dưới 10 %.', 'Mở cửa sổ vi mô (nút kính lúp) để đếm hạt.'], 'NO₂ còn dưới 10 %; tab Thao tác báo "Đạt".'),
    ],
    conclude: 'Hệ cân bằng dịch chuyển theo chiều chống lại tác động bên ngoài (nhiệt độ, áp suất).',
  },
  titration: {
    goal: 'Chuẩn độ HCl bằng NaOH và hiểu bước nhảy pH quanh điểm tương đương.',
    tools: [
      'Giá sắt kẹp buret (bên trái): buret chia vạch chứa NaOH; bên dưới là bình tam giác có 20 mL HCl 0,1 M và vài giọt phenolphthalein.',
      'Khóa buret (tay vặn xanh ngay trên đầu vòi): chụm rồi nhả thật nhanh = một giọt 0,05 mL; chụm và GIỮ quá nửa giây = chảy thành dòng, giữ lâu chảy nhanh dần (tới 4 mL mỗi giây).',
      'Ba chai NaOH (phía trước, bên trái): 0,05 M, 0,1 M, 0,2 M. Cầm một chai đưa lên miệng buret rồi buông để rót đầy; buret trở về 0 mL và bình tam giác được thay mẻ acid mới.',
      'Bảng đường cong pH (bên phải): chấm cam là trạng thái hiện tại; đường ngang là pH 7.',
    ],
    steps: [
      st('Nạp NaOH 0,1 M vào buret.', 'Điểm tương đương là khi số mol OH⁻ thêm vào bằng số mol H⁺ ban đầu: V = n(HCl)/C(NaOH) = 2 mmol / 0,1 M = 20 mL.', ['Chụm vào chai "NaOH 0,1 M", đưa lên miệng buret (nhãn "Rót NaOH vào đây").', 'Khi chai nghiêng thì buông tay.', 'Đọc dòng chữ cuối màn hình: "0,00 mL NaOH 0,100 M".'], 'Cột dung dịch trong buret đầy; chấm cam nằm ở góc trái dưới của đường cong (pH = 1).'),
      st('Nhỏ nhanh tới khoảng 18 mL.', 'Xa điểm tương đương còn nhiều H⁺ dư nên pH tăng rất chậm.', ['Chụm vào khóa buret và giữ; dòng chảy nhanh dần.', 'Theo dõi số mL ở cuối màn hình; nhả tay khi tới khoảng 17 đến 18 mL.'], 'Cột NaOH trong buret hạ xuống; pH mới lên khoảng 2,3; dung dịch vẫn không màu.'),
      st('Nhỏ từng giọt quanh 20 mL.', 'Gần điểm tương đương H⁺ gần cạn, một giọt base đổi nồng độ H⁺ hàng nghìn lần; pH là lôgarit nên nhảy từ 4 lên 10.', ['Chụm rồi nhả khóa thật nhanh: mỗi lần thêm 0,05 mL.', 'Sau mỗi giọt nhìn màu bình tam giác và chấm cam trên đường cong.', 'Dừng ngay khi dung dịch vừa chuyển hồng.'], 'Từ 19,95 đến 20,05 mL chấm cam nhảy vọt từ pH 4 lên pH 10; dung dịch chuyển hồng.'),
      st('Đọc kết quả.', 'Phenolphthalein đổi màu ở pH 8,2, nằm trong bước nhảy nên sai số nhỏ hơn một giọt.', ['Đọc thể tích NaOH đã dùng ở cuối màn hình.', 'Mở tab Thao tác: ô kết quả báo "Đạt" nếu lệch không quá 0,1 mL so với 20,00 mL.', 'Nếu nhỏ quá tay: rót lại chai NaOH vào buret để làm lại từ đầu.'], 'Dừng ở 20,00 ± 0,10 mL.'),
      st('Làm lại với NaOH 0,2 M.', 'Nồng độ base gấp đôi thì thể tích cần dùng giảm một nửa: V = 2 mmol / 0,2 M = 10 mL.', ['Cầm chai "NaOH 0,2 M" rót vào buret.', 'Dự đoán điểm tương đương rồi chuẩn độ như trên.'], 'Dung dịch chuyển hồng ở khoảng 10 mL.'),
    ],
    conclude: 'Chất chỉ thị đổi màu trong khoảng bước nhảy pH cho biết điểm kết thúc chuẩn độ.',
  },
  bz: {
    goal: 'Quan sát một phản ứng hóa học tự dao động và tìm điều kiện để nó dao động.',
    tools: [
      'Cốc BZ trên máy khuấy từ (bên trái): màu dung dịch đổi đỏ ↔ xanh theo mức oxi hóa của chất xúc tác ferroin; đồ thị biên độ vẽ phía sau bên phải.',
      'Bốn lọ thuốc thử ở hàng trước: acid malonic (tăng f), sodium bromate (giảm f), H₂SO₄ loãng (giảm ε, khâu tự xúc tác nhanh hơn), nước cất (tăng ε). Chụm vào lọ, mang tới trên miệng cốc rồi giữ yên để rót (lọ tự nghiêng); giữ càng lâu f hay ε đổi càng nhiều, nhấc lọ ra hoặc buông tay thì ngừng. Số đọc cộng dồn theo thời gian giữ nên tay run không làm giật.',
      'Bảng điều khiển bên phải vẫn có hai thanh trượt f (0,2 đến 4) và ε (0,02 đến 0,2, thang logarit) làm bản dự phòng khi không có camera.',
    ],
    steps: [
      st('Nhìn bình ở giá trị f ban đầu.', 'Dung dịch dừng ở một màu: hệ đang ở trạng thái dừng bền.', ['Chưa chạm vào gì, nhìn bình và đọc dòng chữ cuối màn hình.'], 'Dòng chữ báo "Không dao động: dung dịch dừng ở một màu" (f = 3,5, biên độ 0).'),
      st('Kéo f về quanh 1.', 'Màu bắt đầu đổi đỏ ↔ xanh tuần hoàn. Chất xúc tác ferroin bị oxi hóa rồi khử luân phiên vì có khâu tự xúc tác và khâu ức chế chậm.', ['Chụm vào lọ sodium bromate, mang tới trên miệng cốc rồi giữ yên cho tới khi nhãn trên cốc báo f khoảng 1,0 (mất khoảng 5 giây).', 'Chờ vài giây và nhìn màu cốc.'], 'Màu đổi qua lại tuần hoàn (chu kì khoảng 4,8 đơn vị thời gian); ô kết quả báo "Đạt".'),
      st('Quét f từ nhỏ tới lớn và ghi hai bờ của khoảng dao động.', 'Dao động chỉ tồn tại trong một khoảng f; ngoài khoảng đó trạng thái dừng bền trở lại.', ['Rót tiếp sodium bromate cho f xuống 0,3 và đọc kết quả.', 'Rót acid malonic để f tăng từng chút, dừng mỗi lần chừng 0,3 đơn vị, ghi nơi bắt đầu và nơi hết dao động.'], 'Ở f = 0,3 và f = 3,5 màu đứng yên; chỉ trong khoảng giữa mới có dao động.'),
      st('Đổi tỉ lệ thời gian ε.', 'ε cho biết khâu tự xúc tác nhanh hơn khâu ức chế bao nhiêu: nó đổi hình dạng xung và chu kì.', ['Giữ f = 1, rót H₂SO₄ loãng để ε nhỏ đi (về khoảng 0,02), rồi rót nước cất để ε lớn lên (về khoảng 0,2).', 'So hình dạng xung và chu kì trên đồ thị.'], 'ε nhỏ thì xung nhọn và dài; ε lớn thì dao động gần hình sin hơn và ngắn lại.'),
    ],
    conclude: 'Phản ứng xa cân bằng có phản hồi dương và phản hồi âm trễ có thể tự dao động, giống đồng hồ sinh học.',
  },

  // ------------------------------------------------------------------ Sinh học
  gel: {
    goal: 'Tách các đoạn DNA theo kích thước bằng điện di và so mẫu hiện trường với hai nghi phạm.',
    steps: [
      st('Lắp gel agarose 1 % và đặt hiệu điện thế khoảng 100 V.', 'DNA mang điện âm do nhóm phosphate nên chạy từ cực âm (giếng) về cực dương.', ['Cầm khay gel "1" ở khay "Gel agarose (%)", đặt vào bể điện di rồi buông.', 'Núm "Hiệu điện thế" ở hàng phía trước: giữ ở 100 V (giá trị ban đầu). Thời gian không có núm: đồng hồ chỉ chạy khi bật nguồn.', 'Nhìn bốn làn: Thang chuẩn, Hiện trường, Nghi phạm 1, Nghi phạm 2, mẫu đều nằm ở các giếng phía cực âm.'], 'Cả bốn làn còn nằm sát giếng; thời gian chạy đang 0 phút.'),
      st('Bật nguồn cho gel chạy và nhìn các vạch tách ra.', 'Gel là một mạng lưới: đoạn ngắn luồn qua nhanh hơn đoạn dài nên đi xa hơn.', ['Gạt công tắc dao (bên phải bàn) sang phải để bật nguồn: đèn xanh trên bộ nguồn sáng, đồng hồ "Thời gian chạy" tự đếm.', 'Tới khoảng 10 phút thì gạt công tắc về trái để tắt nguồn.', 'Nhìn các vạch rời giếng chạy về cực dương, nhãn số cặp base nằm cạnh thang chuẩn.'], 'Sau 10 phút các vạch đã tách nhưng 600 và 900 cặp base mới cách nhau khoảng 0,21 cm: chưa đủ rõ.'),
      st('Dừng đúng lúc: 600 và 900 tách rõ mà 100 chưa ra khỏi gel.', 'Chạy quá ngắn thì các vạch còn chồng nhau; quá dài thì đoạn nhỏ trôi mất.', ['Bật nguồn chạy tiếp, tắt khi đồng hồ tới khoảng 27 phút.', 'Thử để chạy hết 60 phút để thấy hậu quả; bật nguồn lại (hoặc lắp gel khác) là tra mẫu mới, đồng hồ về 0.'], 'Ở 27 phút ô kết quả báo "Đạt: các vạch tách rõ". Ở 60 phút vạch 100 cặp base biến mất khỏi gel: "Chạy quá lâu".'),
      st('So vạch của từng làn với thang chuẩn.', 'Thang chuẩn cho biết độ dài từng đoạn. Hai mẫu cùng người sẽ có vạch trùng nhau hoàn toàn.', ['Nhìn nhãn số cặp base của thang chuẩn.', 'Dùng mắt kẻ ngang từ vạch hiện trường sang hai làn nghi phạm.'], 'Hiện trường có hai vạch 1500 và 600 cặp base, trùng hoàn toàn với Nghi phạm 2; Nghi phạm 1 có vạch 900 thay cho 600.'),
      st('Đổi sang gel 2 % và chạy lại.', 'Gel đặc hơn làm mọi đoạn chậm lại nhưng tách tốt hơn các đoạn ngắn.', ['Đặt khay gel "2" vào bể điện di: gel mới, đồng hồ về 0.', 'Bật nguồn, chạy lại đúng 27 phút rồi tắt.'], 'Các vạch đi gần giếng hơn (chậm hơn): vạch 600 và 900 mới cách nhau khoảng 0,29 cm, chưa đạt tiêu chí; cần chạy lâu hơn.'),
    ],
    conclude: 'Điện di biến khác biệt về độ dài DNA thành khác biệt về vị trí vạch: cơ sở của giám định ADN.',
  },
  morgan: {
    goal: 'Tính tần số hoán vị gen từ phép lai phân tích ruồi giấm và hiểu vai trò của cỡ mẫu.',
    steps: [
      st('Đếm 20 ruồi con và xem bốn khay kiểu hình.', 'Ruồi cái F1 dị hợp hai cặp gen lai với đực đồng hợp lặn: kiểu hình ruồi con cho biết trực tiếp loại giao tử của mẹ.', ['Cầm lọ ruồi "20" ở khay "Số ruồi con đếm", đưa tới chỗ đếm rồi buông (đây cũng là giá trị ban đầu).', 'Nhìn bốn khay: Xám dài, Đen cụt, Xám cụt ✱, Đen dài ✱ (✱ là tái tổ hợp).', 'Đọc số con ở nhãn trên mỗi khay và dòng chữ cuối màn hình.'], 'Số con rất ít và các khay không cân đối; f ước lượng dao động mạnh quanh 17 %, sai số chuẩn lớn.'),
      st('Tính f = số ruồi ở hai khay tái tổ hợp chia cho tổng số.', 'Nếu hai gen phân li độc lập thì bốn lớp bằng nhau (f = 50 %). Hai lớp tái tổ hợp ít hơn hẳn chứng tỏ hai gen liên kết.', ['Cộng số con ở hai khay có dấu ✱ rồi chia cho tổng số con.', 'So với giá trị f mà dòng chữ cuối màn hình báo.'], 'Với 500 con: xám dài 199, đen cụt 219, xám cụt 45, đen dài 37 nên f = (45 + 37)/500 = 16,4 %.'),
      st('Tăng số ruồi lên 500, 2000, 5000.', 'Sai số chuẩn của f giảm theo 1/√N. Với 20 con f lệch rất nhiều; vì thế Morgan phải đếm hàng nghìn con.', ['Lần lượt đưa các lọ "500", "2000", "5000" tới chỗ đếm.', 'Đọc "f = … ± …" sau mỗi lần.'], 'Sai số chuẩn giảm: 500 con ±1,7 %; 2000 con khoảng ±0,8 %; 5000 con còn nhỏ hơn. Dưới 1 % thì ô kết quả báo "Đạt".'),
      st('Đổi sang cặp gen khác (khoảng cách khác).', 'Hai gen càng xa nhau trên nhiễm sắc thể càng dễ có trao đổi chéo ở giữa: 1 % hoán vị = 1 cM.', ['Giữ 5000 con. Ở khay "Cặp gen theo dõi (cM)" chọn lọ ruồi khác: mỗi lọ là một cặp gen có khoảng cách khác nhau.', 'Đưa lọ "36" tới chỗ đếm rồi đọc f; thử tiếp lọ "1.5" và lọ "50".'], 'Lọ 36 cM: f xấp xỉ 36 %, hai khay tái tổ hợp tiến sát hai khay còn lại. Lọ 1,5 cM: gần như không có ruồi tái tổ hợp. Lọ 50 cM: bốn khay bằng nhau như phân li độc lập.'),
    ],
    conclude: 'Tần số hoán vị đo khoảng cách tương đối giữa các gen: đây là cách lập bản đồ di truyền đầu tiên.',
  },
  tweezers: {
    goal: 'Kéo dãn một phân tử DNA bằng kẹp quang học và đo tính đàn hồi của nó.',
    tools: [
      'Sợi DNA λ dài 16,5 µm căng giữa hai hạt nhựa: một hạt dính ở bề mặt (đầu cố định), hạt kia nằm trong bẫy laser.',
      'Điểm sáng dưới vật kính (tâm bẫy laser): chụm vào đó rồi kéo sang phải để kéo dãn sợi DNA. Thanh trượt "Vị trí tâm bẫy" ở tab Thao tác đặt tâm bẫy chính xác hơn.',
      'Đồ thị lực – độ giãn (ở bảng): đường xám là đường lí thuyết, chấm cam là trạng thái hiện tại, đường đỏ đứt là mức 65 pN.',
      'Nút "Ghi điểm" lưu một điểm đo (có nhiễu giả lập 5 %) và nút "Khớp P" ước lượng độ dài bền P từ các điểm đã ghi.',
    ],
    steps: [
      st('Kéo chậm tâm bẫy.', 'Hạt nhựa bị giữ trong bẫy kéo theo đầu sợi DNA; hạt lệch khỏi tâm bẫy bao nhiêu thì lực bấy nhiêu.', ['Chụm vào điểm sáng hội tụ dưới vật kính.', 'Kéo từ từ sang phải khoảng một phần ba chiều dài rồi giữ yên tay.', 'Đọc nhãn lực và độ giãn ở bảng.'], 'Lực rất nhỏ (dưới 1 pN) khi sợi mới được duỗi thẳng; chấm cam trên đồ thị bắt đầu đi lên.'),
      st('Ghi ít nhất 6 điểm ở các độ giãn khác nhau khi lực còn nhỏ.', 'Ở lực nhỏ DNA như một cuộn chỉ rối: kéo thẳng nó là chống lại chuyển động nhiệt (đàn hồi entropy), mô tả bằng mô hình chuỗi mềm.', ['Kéo tâm bẫy tới một độ giãn rồi bấm "Ghi điểm" ở tab Thao tác.', 'Kéo thêm một đoạn nhỏ, bấm "Ghi điểm" lần nữa; làm ít nhất 6 lần, tất cả trước vùng lực lớn.', 'Nhìn các chấm xanh trên đồ thị nằm sát đường xám.'], 'Đồ thị có ít nhất 6 chấm xanh; dòng trạng thái báo số điểm "trong vùng chuỗi mềm".'),
      st('Khớp độ dài bền P.', 'Độ dài bền P ≈ 50 nm cho biết DNA cứng tới mức nào: trên đoạn ngắn hơn P nó gần như thẳng.', ['Bấm "Khớp P" ở tab Thao tác.', 'Đọc giá trị P ở dòng trạng thái.'], 'P khớp được khoảng 40–60 nm (xấp xỉ 50 nm).'),
      st('Kéo tiếp qua mức 65 pN.', 'Lực không tăng nữa dù sợi dài thêm gần gấp đôi: chuỗi xoắn kép bị duỗi ra thành một dạng khác (quá kéo giãn).', ['Chụm vào điểm sáng hội tụ, kéo tiếp sang phải tới khi chấm cam chạm đường đỏ đứt 65 pN và đi tiếp.', 'Nhìn đồ thị: lực gần như nằm ngang trong một đoạn dài.'], 'Dòng trạng thái ghi "đã vượt vùng quá kéo giãn"; kết hợp với P hợp lệ thì ô kết quả báo "Đạt".'),
    ],
    conclude: 'Đường lực – độ giãn của một phân tử tiết lộ cấu trúc của nó. Điểm ghi có nhiễu đo giả lập 5 %.',
  },

  // ------------------------------------------------------------------ Kĩ thuật – Công nghệ
  'three-phase': {
    goal: 'Đấu động cơ không đồng bộ ba pha vào lưới 380 V đúng kiểu, an toàn.',
    tools: [
      'Thanh cái lưới 3 pha (phía sau): ba cọc L1, L2, L3 và thanh nối đất PE. Hộp đấu dây động cơ (giữa bàn): sáu cọc U1, V1, W1 và W2, U2, V2, cùng bu lông vỏ máy.',
      'Aptomat (bên phải): chụm vào cần gạt để đóng hoặc cắt. Động cơ chỉ chạy khi aptomat đóng.',
      'Dây điện: chụm vào một cọc, kéo sang cọc khác rồi buông để nối. Chụm vào hạt trắng ở giữa dây để gỡ dây đó.',
      'Bảng bên phải: nhãn động cơ (Δ/Y 220/380 V hoặc Δ/Y 380/660 V), nút "Đóng aptomat", "Gỡ hết dây" và ba nút "Đấu mẫu" (Sao, Tam giác, Ngắn mạch) để xem đáp án.',
    ],
    steps: [
      st('Kiểm tra aptomat đang CẮT trước khi chạm vào bất kì dây nào.', 'Không bao giờ đấu dây khi mạch có điện; bài sẽ chặn và nhắc nếu vi phạm.', ['Nhìn cần aptomat ở bên phải: phải đang ở vị trí cắt.', 'Đọc dòng trạng thái: "Aptomat đang cắt: an toàn để đấu dây".'], 'Không có cảnh báo; số dây đã đấu là 0.'),
      st('Đọc nhãn động cơ: Δ/Y 220/380 V nghĩa là mỗi cuộn dây chịu 220 V.', 'Lưới 380 V là điện áp giữa hai dây pha. Đấu sao thì mỗi cuộn nhận 380/√3 ≈ 220 V, đúng định mức.', ['Ở bảng bên phải, bấm nhãn "Δ/Y 220/380 V" cho động cơ này.', 'Suy ra: lưới 380 V thì phải đấu sao (Y).'], 'Nhãn được chọn đổi sang màu đậm; chưa có dây nào.'),
      st('Nối ba pha vào ba đầu U1, V1, W1.', 'Ba đầu cuộn dây nối vào ba pha lệch nhau 120° tạo ra từ trường quay.', ['Chụm vào cọc L1, kéo tới cọc U1 rồi buông.', 'Chụm vào cọc L2, kéo tới cọc V1; chụm vào L3, kéo tới W1.'], 'Ba dây hiện ra; số dây đã đấu là 3.'),
      st('Nối tắt ba đầu còn lại U2–V2–W2 (đấu sao).', 'Đây là điểm trung tính của cách đấu sao. Nếu nhãn là 380/660 V thì phải đấu tam giác để mỗi cuộn nhận 380 V.', ['Chụm vào cọc U2, kéo tới cọc V2; chụm vào V2, kéo tới W2.', 'Nếu nối nhầm thì chụm vào hạt trắng giữa dây đó để gỡ.'], 'Số dây đã đấu là 5.'),
      st('Nối vỏ máy với dây bảo vệ PE.', 'Nếu cách điện hỏng, dòng rò chạy theo dây đất thay vì qua người.', ['Chụm vào bu lông vỏ máy, kéo tới thanh PE rồi buông.'], 'Số dây đã đấu là 6; vỏ máy đã nối đất.'),
      st('Đóng aptomat và đọc kết quả.', 'Đấu sai kiểu gây quá áp (cháy cuộn) hoặc thiếu áp (yếu, nóng); đổi chỗ hai dây pha làm từ trường quay ngược nên động cơ đảo chiều.', ['Chụm vào cần aptomat, gạt sang vị trí đóng.', 'Đọc dòng trạng thái ở bảng bên phải.', 'Cắt aptomat, đổi chỗ hai dây pha (ví dụ nối L1 vào V1 và L2 vào U1) rồi đóng lại để thử.'], 'Báo "Đấu sao (Y): chạy đúng định mức"; động cơ quay thuận. Sau khi đổi hai pha động cơ quay ngược chiều.'),
    ],
    conclude: 'Kiểu đấu sao hay tam giác chọn theo điện áp định mức của cuộn dây so với điện áp lưới; luôn nối đất vỏ máy.',
  },
  motor: {
    goal: 'Tháo rời rồi lắp lại động cơ điện bằng dụng cụ đúng cỡ để hiểu cấu tạo, thứ tự và cách dùng cảo.',
    tools: [
      'Động cơ điện ba pha (phía sau bàn) đang lắp hoàn chỉnh; trên mặt trên của mỗi chi tiết có các đầu vít, bu-lông (hình tròn hoặc lục giác sáng bạc).',
      'Hộp dụng cụ (phía trước bàn, trên tấm gỗ): tua vít chữ thập PH2, tua vít dẹt, tuýp 10 và tuýp 13 có cần tự động, kìm mở phe, cảo ba chấu, chìa lục giác 4 mm, cờ lê vòng miệng. Rê con trỏ tới một dụng cụ để hiện tên.',
      'Cầm dụng cụ: chụm vào tay cầm. Đưa mũi dụng cụ tới đầu vít (mũi tự khớp nếu ĐÚNG dụng cụ; sai thì có lời nhắc và tính một lần sai). Vặn: giữ yên mũi trên đầu vít khoảng nửa giây thì tự vặn (nới hay siết do trạng thái con vít); vẽ vòng tròn quanh đầu vít (NGƯỢC chiều kim đồng hồ để nới, THUẬN để siết) thì vặn nhanh hơn. Không cần xoay cổ tay. Dùng chuột thì giữ nút trên đầu vít.',
      'Khay từ (góc phải trước): vít, bu-lông đã tháo nằm ở đây; nhãn ghi số vít đang nằm ngoài.',
      'Sau khi nới HẾT vít của một chi tiết mới nhấc được chi tiết đó: chụm vào chi tiết, kéo ra khay rồi buông. Lắp lại thì đưa chi tiết về chỗ bóng mờ, rồi siết đủ vít.',
      'Bảng bên phải: số vít đang siết, thẻ dụng cụ đang cầm, danh sách hộp dụng cụ; có hai nút "Nới hết / Siết hết vít (xem mẫu)" làm lối tắt khi chưa có camera.',
    ],
    steps: [
      st('Mở hộp đấu dây: nới vít nắp bằng tua vít dẹt.', 'Hộp đấu dây che sáu đầu dây U1 V1 W1 / W2 U2 V2; vít rãnh thẳng cần tua vít dẹt vừa rãnh, dùng sai cỡ làm toét đầu vít.', ['Chụm vào tua vít dẹt (tay cầm xanh dương) ở hộp dụng cụ.', 'Đưa mũi tới từng đầu vít trên nắp hộp đấu dây (2 con); mũi tự khớp, thẻ dụng cụ hiện "Đang nới vít rãnh thẳng…".', 'Giữ mũi trên đầu vít (hoặc vẽ vòng tròn ngược chiều kim đồng hồ quanh nó cho nhanh) tới khi con vít nhô lên và biến mất, nhãn khay từ tăng 1.', 'Nới hết 2 con rồi buông tua vít; chụm vào Nắp hộp đấu dây, kéo ra khay.'], 'Vít nhô lên khỏi mặt nắp khi quay; nhãn "Khay từ: n/18 vít đã tháo" tăng; nắp hộp nhấc ra được.'),
      st('Tháo nắp che quạt và quạt (tua vít PH2, kìm mở phe).', 'Nắp che quạt bắt bằng 4 vít chữ thập M5; quạt giữ trên đuôi trục bằng một vòng hãm (phe) phải mở bằng kìm mở phe chuyên dụng.', ['Đặt tua vít dẹt về giá, cầm tua vít chữ thập PH2 (cán đỏ), nới 4 vít nắp che quạt; thử cầm nhầm tua vít dẹt trước để thấy lời nhắc.', 'Kéo Nắp che quạt ra khay.', 'Cầm kìm mở phe, đưa mũi tới phe ở đuôi trục, giữ yên để mở phe rồi nhấc Quạt làm mát ra.'], 'Cầm sai dụng cụ: lời nhắc nêu đúng tên dụng cụ cần và số lần sai thứ tự tăng. Đúng dụng cụ: vít nhô lên, chi tiết nhấc được.'),
      st('Tháo nắp máy sau bằng tuýp 13 theo đường chéo.', 'Bốn bu-lông xuyên M8 (đầu 13) ép hai nắp máy vào thân stato; nới theo đường chéo để nắp không bị vênh và ổ bi không kẹt.', ['Cầm tuýp 13 có cần tự động (cần đỏ).', 'Nới con 1, rồi con 3 (đối diện), con 2, con 4: bài nhắc nếu sai thứ tự đường chéo.', 'Kéo Nắp máy sau ra khay.'], 'Nới con sai lượt: có lời nhắc "con kế tiếp là con số …". Đủ 4 con thì nắp máy sau nhấc ra được.'),
      st('Rút ổ bi và puli bằng cảo ba chấu.', 'Ổ bi và puli ép chặt trên trục (lắp dôi): gõ búa làm hỏng ổ bi, phải dùng cảo. Cảo chụm ba chấu vào vành rồi vặn trục vít cái để kéo từ từ.', ['Cầm cảo ba chấu (tay vặn chữ T màu cam).', 'Đưa mũi trục vít cái tới tâm Ổ bi sau, giữ yên mũi (hoặc vẽ vòng tròn ngược chiều kim đồng hồ) vài nhịp cho tới khi ổ bi tuột ra, rồi kéo ra khay.', 'Làm tương tự với Puli.'], 'Thanh trục vít cái của cảo xoay, chi tiết tuột khỏi trục, nhãn khay từ không đổi vì cảo không có vít rời.'),
      st('Tháo nắp máy trước (tuýp 13), ổ bi trước (cảo), rồi rút rôto.', 'Rôto lồng sóc đi qua lỗ nắp máy sau: phải mở hai nắp máy và rút hai ổ bi trước khi rôto ra được.', ['Nới 4 bu-lông nắp máy trước bằng tuýp 13 theo đường chéo, kéo Nắp máy trước ra khay.', 'Dùng cảo rút Ổ bi trước.', 'Chụm vào Rôto lồng sóc (không có vít) và kéo ra khay.'], 'Stato trống ở giữa bàn; cả 9 chi tiết nằm trên khay.'),
      st('Lắp lại và siết đủ vít.', 'Lắp ngược thứ tự tháo; mỗi chi tiết đặt vào chỗ bóng mờ rồi siết đủ bu-lông / vít, theo đường chéo với nắp máy. Ổ bi và puli ép vào chỗ nên không cần siết lại.', ['Đặt Rôto, ổ bi trước, nắp máy trước vào đúng vị trí rồi siết 4 bu-lông bằng tuýp 13 theo đường chéo.', 'Tiếp tục lắp ổ bi sau, nắp máy sau, quạt (đóng phe bằng kìm), nắp che quạt (4 vít PH2), puli, nắp hộp đấu dây (vít dẹt).', 'Kiểm tra bảng: "Vít, bu-lông đang siết" phải bằng tổng số.'], 'Khi mọi chi tiết đã lắp và mọi vít đã siết, trạng thái báo "Hoàn thành" và động cơ chạy thử.'),
    ],
    conclude: 'Thứ tự tháo lắp đi theo quan hệ "chi tiết nào giữ chi tiết nào"; dụng cụ đúng cỡ và siết theo đường chéo bảo vệ chi tiết và giữ động cơ chạy êm.',
  },
  engine: {
    goal: 'Tháo rời và lắp lại động cơ đốt trong 4 kì bằng dụng cụ đúng cỡ: nới đều theo đường chéo, siết nắp máy bằng cờ lê lực.',
    tools: [
      'Động cơ xăng một xi-lanh đang lắp hoàn chỉnh; vít và bu-lông là các đầu tròn hoặc lục giác sáng bạc trên mặt trên từng chi tiết.',
      'Hộp dụng cụ (phía trước bàn): tua vít PH2 và dẹt, tuýp 10 và tuýp 13 có cần tự động, tuýp bugi, cờ lê lực, kìm mở phe, cờ lê vòng miệng. Rê con trỏ tới dụng cụ để hiện tên; mỗi dụng cụ ghi cỡ vít nó dùng.',
      'Chụm vào tay cầm để cầm dụng cụ; đưa mũi tới đầu vít thì mũi tự khớp nếu đúng dụng cụ. Vặn: giữ yên mũi trên đầu vít thì tự vặn; vẽ vòng tròn quanh đầu vít (ngược chiều kim đồng hồ để nới, thuận để siết) thì nhanh hơn; không cần xoay cổ tay. Chuột: giữ nút trên đầu vít.',
      'Bu-lông nắp máy và chân xi-lanh phải nới và siết theo đường chéo (con 1, 3, 2, 4); nắp máy tháo bằng tuýp 13 nhưng siết lại bằng cờ lê lực (kêu "cạch" khi đủ lực).',
      'Khay từ: vít đã tháo nằm ở đây. Chi tiết chỉ nhấc được khi mọi vít giữ nó đã nới hết; chụm vào chi tiết, kéo ra khay.',
    ],
    steps: [
      st('Tháo nắp dàn cò và bugi.', 'Nắp dàn cò che trục cam, bắt bằng 4 vít chữ thập; bugi ren M10 nằm sâu trong lỗ nên cần tuýp bugi dài ôm sứ cách điện, không dùng kìm hay cờ lê thường.', ['Cầm tua vít chữ thập PH2, nới 4 vít nắp dàn cò, kéo nắp ra khay.', 'Đặt PH2 về giá, cầm tuýp bugi (tay quay chữ T), đưa mũi tới bugi và giữ yên (hoặc vẽ vòng tròn ngược chiều kim đồng hồ) tới khi bugi tuột ra.'], 'Nắp dàn cò nhấc ra, thấy trục cam; bugi nằm trên khay (không có vít rời).'),
      st('Tháo trục cam và cụm xu-páp.', 'Trục cam giữ bằng hai gối đỡ bu-lông M6 (đầu 10). Sau khi gỡ trục cam mới tới cụm xu-páp.', ['Cầm tuýp 10 có cần tự động, nới 2 bu-lông gối trục cam.', 'Kéo Trục cam ra khay, rồi kéo Cụm xu-páp ra khay.'], 'Nếu cầm tuýp 13 thì có lời nhắc "không vừa bu-lông M6": dùng tuýp 10.'),
      st('Nới nắp máy theo đường chéo bằng tuýp 13.', 'Nắp máy ép gioăng kín buồng cháy bằng 4 bu-lông: nới và siết theo đường chéo để nắp không vênh, gioăng không rò khí.', ['Cầm tuýp 13 (cần đỏ) từ hộp dụng cụ.', 'Nới bu-lông theo thứ tự ngược với thứ tự siết (1, 3, 2, 4): bài báo con kế tiếp nếu sai lượt.', 'Kéo Nắp máy ra khay.'], 'Mỗi lượt đúng, bu-lông nhô lên và biến mất, nhãn khay từ tăng; nắp máy nhấc ra khi đủ 4 con.'),
      st('Tháo xi-lanh, pít-tông, thanh truyền.', 'Xi-lanh bắt chân bằng 4 bu-lông M6; chốt pít-tông giữ bằng hai phe; đầu to thanh truyền bắt bằng hai bu-lông M6.', ['Dùng tuýp 10 nới 4 bu-lông chân xi-lanh theo đường chéo, kéo Xi-lanh ra khay.', 'Cầm kìm mở phe, mở 2 phe chốt pít-tông rồi kéo Pít-tông ra khay.', 'Dùng tuýp 10 nới 2 bu-lông đầu to, kéo Thanh truyền ra khay.'], 'Trục khuỷu lộ ra, bánh đà còn gắn.'),
      st('Tháo bánh đà bằng cờ lê vòng miệng.', 'Bánh đà giữ bằng một đai ốc lộ ra ngoài, vặn bằng cờ lê vòng miệng đúng cỡ.', ['Cầm cờ lê vòng miệng (nằm phẳng trên giá), đưa miệng tới đai ốc bánh đà.', 'Giữ yên miệng cờ lê (hoặc vẽ vòng tròn ngược chiều kim đồng hồ) nhiều nhịp (đai ốc ren thuận cần vặn lâu hơn vít nhỏ), rồi kéo Bánh đà và Trục khuỷu ra khay.'], 'Cả 10 chi tiết nằm trên khay; khay từ đầy vít.'),
      st('Lắp lại, siết nắp máy bằng cờ lê lực.', 'Nắp máy là mối ghép quan trọng: siết bằng cờ lê lực theo đường chéo và dừng khi nghe "cạch" để đủ lực mà không làm biến dạng nắp.', ['Lắp từ trong ra ngoài: trục khuỷu, bánh đà (siết đai ốc), thanh truyền, pít-tông (đóng phe), xi-lanh.', 'Lắp nắp máy; cầm cờ lê lực siết con 1, 3, 2, 4; mỗi con tới khi có thông báo "Cạch!".', 'Lắp cụm xu-páp, trục cam, bugi, nắp dàn cò; siết đủ vít.'], 'Dòng trạng thái báo "Hoàn thành", động cơ nổ máy và thấy bốn kì.'),
    ],
    conclude: 'Dụng cụ đúng cỡ, nới và siết theo đường chéo, và cờ lê lực cho mối ghép quan trọng là ba quy tắc cơ bản của tháo lắp động cơ.',
  },
  robot: {
    goal: 'Lắp cánh tay robot bằng dụng cụ đúng cỡ rồi điều khiển đầu gắp bằng động học ngược.',
    tools: [
      'Các chi tiết nằm trên khay: servo đế, mâm xoay, servo vai, cánh tay dưới, servo khuỷu, cánh tay trên, tay kẹp, bo mạch điều khiển, pin.',
      'Hộp dụng cụ (phía trước bàn): tua vít chữ thập PH1 và PH2, chìa lục giác 2,5 và 4 mm, tua vít dẹt, tuýp 10. Servo và bo mạch dùng vít M3 chữ thập nhỏ (PH1); các khâu nhôm dùng vít lục giác chìm M5 (chìa 4 mm).',
      'Chụm vào chi tiết, kéo tới bóng mờ của nó để đặt vào chỗ; chi tiết vừa đặt thì vít còn lỏng (ô xanh hiện ở chỗ cần siết).',
      'Cầm dụng cụ đúng cỡ, đưa mũi tới ô xanh, giữ yên mũi (hoặc vẽ vòng tròn THUẬN chiều kim đồng hồ quanh ô xanh) để siết; chuột thì giữ nút. Khi đã siết đủ mọi vít, tay robot hoạt động.',
      'Chụm vào tay kẹp rồi kéo trên mặt bàn để điều khiển đầu gắp sau khi lắp xong.',
    ],
    steps: [
      st('Lắp servo đế và mâm xoay, siết vít.', 'Servo đế bắt xuống đế bằng 4 vít M3; mâm xoay bắt lên trục servo bằng 4 vít lục giác chìm M5. Chọn đúng dụng cụ cho từng loại vít.', ['Chụm vào Servo đế, kéo tới bóng mờ của nó trên đế rồi buông.', 'Cầm tua vít PH1, siết 4 vít M3 (ô xanh); sai dụng cụ (PH2) sẽ có lời nhắc.', 'Đặt Mâm xoay lên, cầm chìa lục giác 4 mm và siết 4 vít.'], 'Ô xanh biến thành đầu vít khi siết xong; số vít đang siết trên bảng tăng.'),
      st('Lắp servo vai, cánh tay dưới, servo khuỷu.', 'Mỗi khâu gắn lên khâu trước: phải siết xong khâu dưới mới lắp tiếp khâu trên (thứ tự kèm điều kiện thực tế).', ['Lắp Servo vai và siết 4 vít PH1.', 'Lắp Cánh tay dưới và siết 2 vít lục giác 4 mm.', 'Lắp Servo khuỷu và siết 4 vít PH1.'], 'Nếu đặt chi tiết sai thứ tự: lời nhắc cần lắp chi tiết nào trước.'),
      st('Lắp cánh tay trên, tay kẹp, bo mạch và pin.', 'Cánh tay trên bắt bằng vít lục giác M5; tay kẹp và bo mạch bằng vít chữ thập M3. Pin gắn bằng dây dán nên không có vít.', ['Lắp Cánh tay trên, siết 2 vít bằng chìa 4 mm.', 'Lắp Tay kẹp, siết 2 vít PH1.', 'Lắp Bo mạch, siết 4 vít PH1; đặt Pin vào chỗ.'], 'Dòng trạng thái báo "Hoàn thành"; mọi vít đã siết.'),
      st('Điều khiển đầu gắp bằng động học ngược.', 'Bộ điều khiển giải bài toán động học ngược: từ vị trí (x, y) mong muốn tính ra góc từng khớp.', ['Chụm vào tay kẹp rồi kéo trên mặt bàn.', 'Kéo ra xa dần để thấy giới hạn tầm với.'], 'Tay máy uốn theo; khi duỗi thẳng thì đầu gắp dừng ở biên.'),
    ],
    conclude: 'Động học thuận tính vị trí từ góc khớp; động học ngược tính góc khớp từ vị trí. Lắp đúng thứ tự, đúng dụng cụ, siết đủ là điều kiện để cánh tay chính xác.',
  },
  drone: {
    goal: 'Lắp drone bốn cánh bằng dụng cụ đúng cỡ và hiểu cách nó bay và chuyển hướng.',
    tools: [
      'Các chi tiết trên khay: khung chữ X, hai động cơ quay thuận, hai động cơ quay ngược, mạch điều tốc (ESC), mạch điều khiển bay, bộ thu sóng, pin LiPo, cánh quay thuận, cánh quay ngược.',
      'Hộp dụng cụ (phía trước bàn): tua vít PH1 và PH2, chìa lục giác 2,5 mm và 4 mm, cờ lê vòng miệng, tua vít dẹt. Vít động cơ là vít chữ thập M3 (PH1); khung và mạch bay dùng vít lục giác chìm M3 (chìa 2,5 mm); đai ốc cánh dùng cờ lê vòng miệng.',
      'Đặt chi tiết vào chỗ bóng mờ, rồi cầm dụng cụ đúng cỡ siết các ô xanh; giữ yên mũi trên ô xanh (hoặc vẽ vòng tròn thuận chiều kim đồng hồ); chuột thì giữ nút.',
      'Khi lắp xong và siết đủ, drone cất cánh; chụm vào drone rồi kéo để dẫn nó đi.',
    ],
    steps: [
      st('Lắp khung và các động cơ.', 'Hai cặp động cơ đối diện quay ngược chiều nhau để mô-men xoắn triệt tiêu, thân không tự xoay.', ['Đặt Khung chữ X vào chỗ bóng mờ, siết 4 vít lục giác M3 bằng chìa 2,5 mm.', 'Đặt hai Động cơ quay thuận, siết mỗi con 4 vít PH1.', 'Đặt hai Động cơ quay ngược, siết bằng PH1.'], 'Vít xuất hiện ở các ô xanh khi siết; dùng PH2 thì lời nhắc nêu đúng PH1.'),
      st('Lắp mạch điều tốc, mạch bay, bộ thu, pin.', 'Mạch bay bắt qua cột đệm bằng vít lục giác M3; mạch điều tốc, bộ thu và pin cố định bằng dây rút hoặc dây dán nên không có vít.', ['Đặt Mạch điều tốc, Bộ thu sóng, Pin vào vị trí.', 'Đặt Mạch điều khiển bay, siết 4 vít bằng chìa lục giác 2,5 mm.'], 'Số vít đang siết trên bảng tăng; thứ tự sai thì có lời nhắc.'),
      st('Gắn cánh sau cùng và siết đai ốc bằng cờ lê.', 'Cánh gắn cuối cùng để an toàn. Cánh thuận lắp vào động cơ thuận: lắp nhầm thì lực đẩy hướng xuống, drone lật ngay khi cất cánh.', ['Đặt Cánh quay thuận lên động cơ thuận, Cánh quay ngược lên động cơ ngược.', 'Cầm cờ lê vòng miệng, đưa miệng tới từng đai ốc (2 con mỗi cặp) và giữ yên (hoặc vẽ vòng tròn thuận chiều kim đồng hồ).'], 'Dòng trạng thái báo "Hoàn thành" và drone cất cánh.'),
      st('Dẫn drone đi.', 'Muốn bay ngang, drone nghiêng thân: lực nâng có thành phần nằm ngang, gia tốc a = g·tanθ.', ['Chụm vào drone, kéo sang một bên rồi giữ.'], 'Thân drone nghiêng về hướng bay; thả tay thì drone trở về thăng bằng.'),
    ],
    conclude: 'Drone điều khiển bằng cách đổi tốc độ từng động cơ. Lắp đúng thứ tự và siết đúng dụng cụ, đặc biệt là cánh thuận / ngược, quyết định chuyến bay đầu tiên có thành công.',
  },
  pc: {
    goal: 'Lắp ráp một máy tính để bàn đúng thứ tự và đúng dụng cụ.',
    tools: [
      'Các linh kiện trên khay: bo mạch chủ, CPU, tản nhiệt CPU, RAM, SSD M.2, card đồ họa, bộ nguồn, cáp nguồn, nắp kính.',
      'Hộp dụng cụ (phía trước bàn): tua vít chữ thập PH1 (vít M2 nhỏ của SSD) và PH2 (vít M3 của bo mạch, nguồn, tản nhiệt, thùng máy), tua vít dẹt, chìa lục giác, tuýp 10. Vít máy tính là vít chữ thập nên không cần chìa hay tuýp.',
      'Đặt linh kiện vào chỗ bóng mờ trong thùng máy, rồi cầm tua vít đúng cỡ siết các ô xanh; giữ yên mũi trên ô xanh (hoặc vẽ vòng tròn thuận chiều kim đồng hồ); chuột thì giữ nút.',
      'Tản nhiệt và nguồn bắt nhiều vít: siết theo đường chéo để lực ép đều lên CPU và thùng máy.',
    ],
    steps: [
      st('Lắp bo mạch chủ và CPU.', 'Bo mạch chủ bắt lên các chân đỡ bằng vít, không để mặt sau chạm vỏ thùng (chập mạch). CPU đặt đúng góc có dấu tam giác, không dùng lực.', ['Đặt Bo mạch chủ vào chỗ bóng mờ, cầm tua vít PH2 và siết 6 vít.', 'Đặt CPU vào đế (không có vít).'], 'Số vít đang siết trên bảng là 6; dùng PH1 sẽ có lời nhắc nêu đúng PH2.'),
      st('Lắp tản nhiệt, RAM, SSD.', 'Tản nhiệt ép keo tản nhiệt vào CPU: siết 4 vít theo đường chéo. Khe M.2 nằm dưới card đồ họa nên SSD phải lắp trước card.', ['Đặt Tản nhiệt CPU, siết 4 vít PH2 theo đường chéo (1, 3, 2, 4).', 'Đặt hai thanh RAM (ấn tới khi lẫy khoá).', 'Đặt SSD M.2, đổi sang tua vít PH1 và siết 1 vít M2.'], 'Siết sai đường chéo: lời nhắc con kế tiếp. SSD chỉ siết được bằng PH1.'),
      st('Lắp card đồ họa, bộ nguồn, cáp, nắp kính.', 'Card đồ họa cần thanh chắn bắt vít; bộ nguồn bắt vào thùng bằng 4 vít; nắp kính đậy sau cùng.', ['Đặt Card đồ họa, siết 2 vít PH2.', 'Đặt Bộ nguồn, siết 4 vít theo đường chéo.', 'Đặt Cáp nguồn rồi Nắp kính; siết 4 vít tai hồng.'], 'Dòng trạng thái báo "Hoàn thành": quạt quay, đèn sáng, máy khởi động.'),
    ],
    conclude: 'Thứ tự lắp theo nguyên tắc: thứ nằm dưới và bị che lắp trước. Dụng cụ đúng cỡ và siết đều tay (theo đường chéo) bảo vệ linh kiện đắt tiền.',
  },
  cartpole: {
    goal: 'Giữ con lắc ngược đứng thẳng bằng điều khiển phản hồi.',
    tools: [
      'Xe chạy trên ray (giữa bàn) mang một cột có bản lề ở đáy; khối lượng xe và cột, chiều dài cột ghi ở cuối bảng.',
      'Con chạy xanh kẹp trên ray: chụm vào con chạy rồi kéo để dời vị trí mong muốn của xe khi bộ điều khiển đang BẬT. Khi bộ điều khiển TẮT thì chụm vào xe và kéo xe bằng tay.',
      'Tab Thao tác: hộp "Bộ điều khiển phản hồi", bốn thanh trượt kx, kv, kθ, kω, nút "Đẩy cột" và nút "Làm lại"; dòng trạng thái ghi thời gian cột đã đứng.',
    ],
    steps: [
      st('Để bộ điều khiển bật và dời xe.', 'Bộ điều khiển đo góc cột và vị trí xe rồi tự đẩy xe về phía cột đang đổ để đỡ nó.', ['Đảm bảo hộp "Bộ điều khiển phản hồi" đang được chọn.', 'Chụm vào con chạy xanh trên ray và kéo chậm sang trái hoặc phải rồi buông.', 'Nhìn dòng trạng thái "Đứng … s".'], 'Xe đi theo con chạy xanh trong khi cột vẫn đứng; bộ đếm thời gian đứng tăng.'),
      st('Đẩy cột một cái.', 'Hệ chịu được nhiễu vì lực điều khiển u = kx·(x − x_ref) + kv·v + kθ·θ + kω·ω luôn kéo sai lệch về 0.', ['Bấm nút "Đẩy cột" ở tab Thao tác.', 'Nhìn cột nghiêng rồi được xe đỡ trở lại.'], 'Cột lắc nhẹ rồi lại đứng; đứng đủ 10 giây thì báo "Đạt".'),
      st('Giảm dần kθ rồi kω.', 'kθ là "độ cứng" đỡ cột, kω là giảm chấn. Thiếu kθ cột đổ; thiếu kω cột lắc ngày càng mạnh.', ['Kéo thanh trượt kθ giảm dần rồi bấm "Đẩy cột" sau mỗi lần.', 'Đặt lại kθ, rồi giảm kω và so cách cột dao động.'], 'kθ quá thấp: dòng trạng thái báo "Cột đã ngã". kω quá thấp: cột dao động ngày càng rộng.'),
      st('Tắt bộ điều khiển và tự giữ cột.', 'Con người phản ứng chậm (khoảng 0,2 s) nên rất khó: vị trí thẳng đứng là cân bằng không bền.', ['Bỏ chọn hộp "Bộ điều khiển phản hồi".', 'Chụm vào xe và kéo qua lại để đỡ cột.', 'Bấm "Làm lại" khi cột đổ.'], 'Cột đổ rất nhanh nếu tay không đủ nhanh; điều này cho thấy vì sao cần bộ điều khiển.'),
    ],
    conclude: 'Một hệ không bền có thể được giữ ổn định nhờ phản hồi đủ nhanh và đủ mạnh.',
  },
  differential: {
    goal: 'Hiểu bộ vi sai chia chuyển động cho hai bánh xe và vì sao cần khoá vi sai.',
    tools: [
      'Cầu xe đặt trên giá (giữa bàn): hai bánh xe, hai bán trục, vỏ vi sai màu cam mang vành chậu, hai bánh răng hành tinh màu đỏ có vạch trắng, trục các-đăng dẫn động từ phía sau.',
      'Ba tấm mặt đường (phía trước, bên trái): Bùn, Sỏi, Nhựa khô. Chụm để cầm một tấm, đưa tới dưới bánh trái rồi buông.',
      'Cần khóa vi sai (phía trước, giữa): chụm vào núm đỏ, gạt sang phải = KHÓA, sang trái = MỞ.',
      'Vô lăng (phía trước, bên phải): chụm vào vành và đưa tay vòng ngược chiều kim đồng hồ để đánh lái sang trái (bán kính cua từ 100 m xuống 4 m); vòng ngược lại để trả lái.',
    ],
    steps: [
      st('Cho xe đi thẳng trên đường tốt.', 'Đi thẳng thì hai bánh quay cùng tốc độ, bánh răng hành tinh chỉ quay theo vỏ chứ không tự xoay quanh trục của nó.', ['Chụm vào tấm "Nhựa khô", đưa tới dưới bánh trái rồi buông.', 'Kiểm tra cần khóa đang ở MỞ và vô lăng thẳng (vạch đỏ ở đỉnh).', 'Nhìn vạch trắng trên bánh răng hành tinh màu đỏ.'], 'Nhãn hai bánh cùng ghi ×1,00; vạch trắng trên bánh răng hành tinh không xoay.'),
      st('Đánh lái vào cua.', 'Bánh ngoài đi quãng đường dài hơn nên phải quay nhanh hơn. Bánh răng hành tinh tự xoay để bù; trung bình hai bánh vẫn bằng tốc độ vỏ vi sai.', ['Chụm vào vành vô lăng.', 'Đưa tay vòng ngược chiều kim đồng hồ tới khi dòng chữ cuối màn hình báo bán kính cua khoảng 5 m.', 'Buông tay và so sánh nhãn hai bánh.'], 'Bánh trái (phía trong) chậm lại còn khoảng ×0,84, bánh phải nhanh lên khoảng ×1,16; bánh răng hành tinh xoay đều.'),
      st('Cho bánh trái sa lầy.', 'Vi sai mở chia mô-men đều: bánh trong bùn bám được bao nhiêu thì bánh kia cũng chỉ nhận bấy nhiêu.', ['Trả lái về thẳng (vòng tay theo chiều kim đồng hồ tới 100 m).', 'Cầm tấm "Bùn" đặt dưới bánh trái.'], 'Bánh trái quay tít ×2,00, bánh phải đứng yên ×0,00; dòng chữ báo "xe sa lầy".'),
      st('Khóa vi sai để thoát lầy.', 'Hai bán trục bị nối cứng, bánh còn bám đường nhận đủ mô-men để kéo xe ra.', ['Chụm vào núm đỏ của cần khóa.', 'Gạt sang phải tới chữ KHÓA rồi buông.'], 'Hai bánh cùng quay ×1,00; dòng chữ báo "Vi sai KHÓA · xe chạy"; tab Thao tác báo "Đạt".'),
      st('Thử vào cua khi đang khóa.', 'Khóa thì hai bánh buộc quay cùng tốc độ dù quãng đường khác nhau: lốp bị trượt, mòn nhanh và khó lái. Vì vậy chỉ khóa khi sa lầy.', ['Giữ cần ở KHÓA, đánh vô lăng sang trái.', 'So sánh nhãn hai bánh với bước 2, rồi gạt cần về MỞ.'], 'Dù vào cua, hai bánh vẫn ×1,00; bánh răng hành tinh không xoay.'),
    ],
    conclude: 'Vi sai cho hai bánh quay khác tốc độ khi vào cua; khoá vi sai chỉ dùng khi một bánh mất độ bám.',
  },
  pid: {
    goal: 'Chỉnh bộ điều khiển PID để xe hai bánh tự đứng thẳng.',
    tools: [
      'Xe hai bánh tự cân bằng (giữa bàn): thân nhiều tầng, hai bánh có nan hoa; phía sau là bảng góc nghiêng θ theo thời gian (5 giây) với một chấm trắng chạy theo.',
      'Bộ điều khiển PID (phía trước, bên trái): ba núm từ trái sang: "Tỉ lệ P" (K_p), "Tích phân I" (K_i), "Vi phân D" (K_d). Chụm vào núm rồi đưa tay vòng quanh núm cùng chiều kim đồng hồ để tăng, ngược chiều để giảm (chuột: kéo vòng quanh núm); hoặc giữ ngón tay trên nút tròn "−" / "+" ở mép trước bàn.',
      'Cần "Đẩy xe" (phía trước, bên phải): chụm vào tay nắm màu cam, kéo về bên trái cho dây cao su giãn rồi buông: xe bị đẩy lệch và mô phỏng chạy lại.',
    ],
    steps: [
      st('Đặt K_i = K_d = 0, tăng dần K_p rồi đẩy xe.', 'K_p nhỏ hơn khoảng 33 thì lực đỡ nhỏ hơn mô-men trọng lực: xe ngã. Lớn hơn thì xe không ngã nhưng lắc mãi.', ['Trên bộ điều khiển PID, giữ núm K_i và K_d ở 0 (vặn hết ngược chiều kim đồng hồ).', 'Chụm vào tay nắm của cần "Đẩy xe", kéo về bên trái cho dây cao su giãn rồi buông: mô phỏng chạy lại.', 'Chụm vào núm K_p, vòng tay cùng chiều kim đồng hồ tới khoảng 60 rồi buông, và đẩy xe lại.'], 'Với K_p = 5: xe ngã (dòng chữ "Xe ngã"). Với K_p = 60: xe đứng nhưng lắc mãi với biên độ khoảng ±26°.'),
      st('Thêm K_d.', 'Thành phần vi phân phản ứng theo tốc độ nghiêng, như một giảm chấn: dao động tắt dần.', ['Chụm vào núm K_d, vòng tay cùng chiều kim đồng hồ tới khoảng 8 rồi buông.', 'Kéo cần "Đẩy xe" và buông; nhìn đồ thị góc nghiêng.'], 'Dao động co lại còn khoảng ±3°.'),
      st('Nhìn đồ thị góc nghiêng sau vài giây.', 'Xe đứng nhưng còn nghiêng một góc nhỏ không đổi vì trọng tâm lệch: chỉ P và D không khử được sai số tĩnh.', ['Nhìn đường xanh lá trên bảng góc theo thời gian (5 giây) so với đường zero.', 'Đọc dòng chữ cuối màn hình.'], 'Đường góc không về đúng 0 mà nằm lệch nhẹ; dòng chữ báo xe còn lắc vài độ.'),
      st('Thêm K_i.', 'Thành phần tích phân cộng dồn sai số theo thời gian, nên chừng nào còn lệch nó còn tăng lực cho tới khi độ lệch về 0.', ['Chụm vào núm K_i, vòng tay cùng chiều kim đồng hồ tới khoảng 40 rồi buông.', 'Kéo cần "Đẩy xe", buông và chờ đồ thị chạy hết 5 giây.'], 'Đường góc quay về đúng 0°; ô kết quả báo "Đạt: xe đứng vững, lệch cuối 0,00°" (bộ hệ số mẫu K_p 60, K_i 40, K_d 8).'),
    ],
    conclude: 'P phản ứng theo sai số hiện tại, D theo xu hướng, I theo sai số tích lũy: ba thành phần bù cho nhau.',
  },
  turbine: {
    goal: 'Vận hành động cơ phản lực micro theo chu trình Brayton trong giới hạn an toàn.',
    tools: [
      'Động cơ cắt bổ (giữa bàn), từ trái sang phải: bánh công tác máy nén li tâm, ống lửa của buồng đốt, đĩa tuabin, ống phun. Một trục nối máy nén với tuabin.',
      'Cần ga (phía trước, bên phải): chụm vào tay nắm màu cam. Kéo hết về phía mình = CẮT nhiên liệu (máy tắt). Đẩy ra xa = khởi động rồi tăng ga từ 10 đến 100 %.',
      'Van nhiên liệu (phía trước, giữa): chụm vào tay van đỏ và đưa tay vòng quanh nó. Vòng ngược chiều kim đồng hồ để mở (hỗn hợp giàu hơn), cùng chiều để khép; từ 6 đến 35 g nhiên liệu trên mỗi kg không khí.',
    ],
    steps: [
      st('Khởi động máy.', 'Máy nén hút và nén không khí, buồng đốt cấp nhiệt, khí nóng giãn nở qua tuabin và ống phun tạo lực đẩy. Tuabin chỉ lấy vừa đủ công để kéo máy nén qua trục chung.', ['Chụm vào tay nắm cần ga.', 'Đẩy cần ra xa khỏi chữ CẮT một đoạn ngắn rồi buông.', 'Quan sát trục và hai bánh cánh.'], 'Máy nén và tuabin cùng quay nhanh dần; ống lửa sáng đỏ; luồng phụt màu cam hiện ra sau ống phun.'),
      st('Tăng ga dần.', 'Lưu lượng khí và tỉ số nén tăng theo vòng quay nên lực đẩy tăng.', ['Chụm lại vào cần ga, đẩy dần về phía chữ TỐI ĐA.', 'Dừng ở vài mức (30 %, 60 %, 100 %) và đọc lực đẩy ở cuối màn hình.'], 'Luồng phụt dài ra; lực đẩy tăng theo mức ga.'),
      st('Làm nghèo hỗn hợp cho tới khi tắt lửa.', 'Hỗn hợp quá nghèo không giữ được ngọn lửa: buồng đốt tắt, lực đẩy về 0 dù máy còn quay theo quán tính.', ['Chụm vào tay van đỏ.', 'Đưa tay vòng cùng chiều kim đồng hồ tới khi nhãn van báo dưới 9 g/kg.'], 'Ống lửa tối đi, luồng phụt biến mất; dòng chữ báo "Tắt lửa".'),
      st('Làm giàu hỗn hợp tới sát giới hạn nhiệt.', 'Nhiệt độ trước tuabin càng cao thì lực đẩy càng lớn, nhưng vượt 1100 °C thì cánh tuabin mềm ra và biến dạng.', ['Để ga 100 %. Vòng tay van ngược chiều kim đồng hồ từ từ.', 'Theo dõi nhiệt độ trước tuabin ở cuối màn hình; dừng khi còn dưới 1100 °C (khoảng 22 g/kg).', 'Thử mở quá tay để thấy cảnh báo, rồi khép lại.'], 'Dưới giới hạn: luồng phụt cam, tab Thao tác báo "Đạt". Vượt giới hạn: luồng phụt đỏ, báo cánh tuabin quá nhiệt.'),
      st('Tắt máy đúng cách.', 'Cắt nhiên liệu thì ngọn lửa tắt ngay, nhưng rô-to có quán tính nên quay chậm dần chứ không dừng lập tức.', ['Chụm vào cần ga, kéo hết về phía mình tới chữ CẮT.'], 'Dòng chữ báo "Đang giảm tốc…"; trục quay chậm dần rồi dừng.'),
    ],
    conclude: 'Lực đẩy của động cơ phản lực bị giới hạn bởi nhiệt độ mà cánh tuabin chịu được.',
  },
  foc: {
    goal: 'Điều khiển động cơ đồng bộ nam châm vĩnh cửu vượt tốc độ định mức bằng cách làm yếu từ thông.',
    tools: [
      'Động cơ PMSM (bên trái): stato 12 răng quấn dây đồng, rô-to nam châm hai cực N (đỏ) và S (xanh).',
      'Đồ thị dòng d–q (giữa bàn): vòng tròn là giới hạn của bộ nghịch lưu; mũi tên cam là dòng điện (i_d, i_q), mũi tên xanh lá là điện áp cần có. Chụm vào núm cam ở đầu mũi tên dòng rồi kéo: sang trái = i_d âm, lên trên = i_q lớn; chạm vòng tròn là 100 A.',
      'Núm "Tốc độ" (phía trước, dưới động cơ): chụm vào núm rồi vòng tay cùng chiều kim đồng hồ để tăng, từ 1000 đến 15 000 vòng/phút.',
      'Contactor (phía trước, bên phải): chụm vào đầu cần gạt màu cam, gạt sang trái tới chữ BẬT = đóng điện (đèn xanh), gạt sang phải = cắt nguồn.',
    ],
    steps: [
      st('Đóng điện và tăng i_q với i_d = 0.', 'Trong hệ trục quay theo rô-to, i_q vuông góc với từ thông nam châm nên sinh mô-men: T tỉ lệ với i_q.', ['Chụm vào đầu cần gạt contactor, gạt sang trái tới chữ BẬT rồi buông; đèn báo sáng xanh.', 'Chụm vào núm cam ở đầu mũi tên dòng trên đồ thị d–q, kéo thẳng lên tới khoảng 40 % bán kính (i_q ≈ 40 A, mũi tên nằm trên trục dọc nên i_d = 0) rồi buông.', 'Đọc dòng chữ cuối màn hình.'], 'Rô-to quay; dòng chữ báo "12,0 N·m ở 6000 vòng/phút"; hai mũi tên dòng điện và điện áp nằm trong vòng tròn.'),
      st('Tăng tốc độ và nhìn mũi tên điện áp.', 'Sức phản điện động ω·λ tăng theo tốc độ; tới lúc mũi tên điện áp chạm vòng giới hạn của bộ nghịch lưu thì không tăng tốc được nữa.', ['Chụm vào núm "Tốc độ", vòng tay cùng chiều kim đồng hồ tới 12 000 vòng/phút rồi buông.', 'Nhìn mũi tên xanh lá (điện áp) so với vòng tròn giới hạn.'], 'Mũi tên điện áp chui ra ngoài vòng; dòng chữ báo "Thiếu điện áp: cần 271 V, nghịch lưu chỉ có 202 V".'),
      st('Đưa i_d về phía âm.', 'Dòng i_d âm tạo từ thông ngược với nam châm, trừ bớt sức phản điện động: điện áp cần giảm xuống, động cơ chạy tiếp được.', ['Chụm vào núm cam ở đầu mũi tên dòng.', 'Kéo sang trái tới khoảng 80 % bán kính (i_d ≈ −80 A), giữ độ cao như cũ (i_q ≈ 40 A) rồi buông.', 'Nhìn lại mũi tên điện áp.'], 'Mũi tên điện áp rút lại vào trong vòng; điện áp cần giảm từ 271 V xuống còn khoảng 131 V (v_q).'),
      st('Giữ dòng tổng dưới 100 A và mô-men trên 12 N·m ở 12 000 vòng/phút.', 'Dòng tổng là tổng vectơ của i_d và i_q: dùng nhiều i_d để yếu từ thì còn ít chỗ cho i_q sinh mô-men.', ['Đọc dòng tổng và mô-men ở cuối màn hình.', 'Nếu dòng tổng vượt 100 A, kéo mũi tên dòng xuống một chút; nếu mô-men dưới 12 N·m thì kéo lên.', 'Gạt contactor sang phải để cắt nguồn khi xong.'], 'Ô kết quả báo "Đạt: 15,8 N·m ở 12 000 vòng/phút" với dòng tổng khoảng 89 A.'),
    ],
    conclude: 'Tách dòng thành thành phần sinh mô-men và thành phần từ thông cho phép điều khiển động cơ xoay chiều như động cơ một chiều.',
  },
  stirling: {
    goal: 'Tìm cách tăng công suất của động cơ Stirling.',
    tools: [
      'Động cơ Stirling kiểu alpha (giữa bàn): xi-lanh nóng có chụp đồng (phía sau), xi-lanh lạnh có cánh tản nhiệt (phía trước), hai pít-tông nối vào hai chốt khuỷu lệch nhau 90°, bánh đà bên phải.',
      'Đèn khò (bên trái xi-lanh nóng): chụm vào bình gas xanh và kéo lại gần chụp đồng để nung nóng hơn (tới 800 °C), kéo ra xa để nguội bớt (300 °C).',
      'Bơm tay (phía trước, bên phải): chụm vào cán chữ T, kéo lên hết rồi ấn xuống hết; mỗi nhát tăng áp suất khoảng 60 % (tối đa 100 bar).',
      'Đồng hồ áp suất (cạnh bơm): chụm và GIỮ vào đồng hồ để mở van xả, áp suất tụt dần về 1 bar.',
      'Bốn bình khí (phía trước): không khí, N₂, He, H₂. Cầm một bình đặt vào cổng nạp khí cạnh đồng hồ áp suất rồi buông; khí cũ được xả và áp suất về 1 bar.',
      'Bảng chu trình P–V (phía trước, bên trái): chấm cam chạy quanh vòng theo góc quay của trục.',
    ],
    steps: [
      st('Quan sát máy chạy ở điều kiện ban đầu.', 'Khí được nung ở xi-lanh nóng, giãn nở sinh công, rồi bị nén ở xi-lanh lạnh. Diện tích vòng P–V là công mỗi chu trình.', ['Chưa chạm vào gì. Nhìn hai pít-tông: pít-tông nóng luôn đi trước pít-tông lạnh một phần tư vòng.', 'Nhìn chấm cam chạy quanh vòng P–V.', 'Đọc công suất ở cuối màn hình.'], 'Công suất chỉ khoảng 11 W với không khí ở 1 bar, 400 °C.'),
      st('Nung nóng hơn.', 'Chênh lệch nhiệt độ lớn hơn thì vòng P–V rộng hơn; hiệu suất tối đa là 1 − T_lạnh/T_nóng.', ['Chụm vào bình gas xanh của đèn khò.', 'Kéo sang phải, lại gần chụp đồng, tới khi nhãn báo 800 °C.'], 'Chụp đồng đỏ rực; vòng P–V cao lên; công suất tăng khoảng gấp rưỡi.'),
      st('Bơm thêm khí.', 'Nhiều khí hơn trong cùng thể tích thì áp suất mọi điểm của chu trình cao hơn: công tỉ lệ thuận với áp suất nạp.', ['Chụm vào cán bơm, kéo lên hết, ấn xuống hết.', 'Lặp lại khoảng 10 nhát; nhìn kim đồng hồ sau mỗi nhát.', 'Dừng khi đồng hồ báo 100 bar.'], 'Kim đồng hồ quay dần sang phải; công suất tăng gần 100 lần so với 1 bar.'),
      st('Đổi khí công tác.', 'Khí nhẹ (He, H₂) dẫn nhiệt tốt và ít nhớt nên kịp nhận và nhả nhiệt khi máy chạy nhanh.', ['Cầm bình "He" đặt vào cổng nạp khí (áp suất về 1 bar), bơm lại tới 100 bar, đọc công suất.', 'Làm tương tự với bình "H₂".'], 'Cùng 100 bar và 800 °C: He cho công suất gần gấp đôi không khí, H₂ cao nhất; bánh đà quay nhanh hơn.'),
      st('Xả khí và kiểm tra lại quan hệ với áp suất.', 'Công suất tỉ lệ với áp suất nạp nên xả khí thì công suất giảm theo.', ['Chụm và giữ vào đồng hồ áp suất khoảng 1 giây, rồi nhả.', 'Đọc áp suất và công suất mới.'], 'Áp suất giảm còn khoảng một phần mười thì công suất cũng giảm còn khoảng một phần mười.'),
    ],
    conclude: 'Công suất Stirling tăng theo áp suất nạp, chênh lệch nhiệt độ và khả năng trao đổi nhiệt của khí công tác.',
  },
  harmonic: {
    goal: 'Hiểu cách bộ truyền bánh răng sóng đạt tỉ số truyền rất lớn trong một cấp.',
    tools: [
      'Bộ truyền Harmonic Drive (giữa bàn): vành cứng răng trong, bánh mềm (vòng xanh lá biến dạng thành elip) và bộ tạo sóng hình elip màu đồng ở giữa; chấm trắng là trục đầu ra.',
      'Khay "Bánh mềm" (phía trước, bên trái): sáu bánh 120, 160, 200, 240, 300, 320 răng. Chụm để cầm một bánh, thả vào tâm vành cứng rồi buông (nhấp nhanh cũng chọn được); bánh đang lắp nằm sáng ở tâm vành.',
      'Bảng động cơ dẫn động (phía trước, bên phải): núm "Tốc độ động cơ" (500 đến 6000 vòng/phút) và núm "Mô-men tải" (0 đến 150 %). Chụm vào núm rồi vòng tay cùng chiều kim đồng hồ để tăng.',
    ],
    steps: [
      st('Quan sát ba bộ phận: bộ tạo sóng hình elip, bánh mềm và vành cứng.', 'Bộ tạo sóng ép bánh mềm thành elip nên nó ăn khớp với vành cứng ở hai đầu trục dài.', ['Nhìn vành cứng (vòng kim loại xám), bánh mềm (vòng xanh lá biến dạng thành elip) và bộ tạo sóng (đĩa đồng ở giữa).', 'Nhìn chấm trắng ở đầu ra: nó quay chậm hơn nhiều.'], 'Bánh mềm bị ép thành elip và ăn khớp với vành cứng ở hai đầu; chấm trắng đầu ra quay ngược chiều.'),
      st('Xoay tốc độ động cơ và nhìn chấm trắng đầu ra.', 'Bánh mềm ít hơn vành cứng 2 răng. Mỗi vòng của bộ tạo sóng, bánh mềm chỉ lùi 2 răng: tỉ số truyền = số răng bánh mềm / 2.', ['Chụm vào núm "Tốc độ động cơ", vòng tay cùng chiều kim đồng hồ tới khoảng 3000 vòng/phút rồi buông.', 'Đọc dòng chữ cuối màn hình: tỉ số truyền và tốc độ đầu ra.'], 'Với bánh mềm 200 răng: tỉ số 100:1, đầu ra 30 vòng/phút; chấm trắng quay chậm hơn 100 lần.'),
      st('Lắp bánh mềm nhiều răng hơn để tăng tỉ số truyền.', 'Tốc độ ra = tốc độ vào / tỉ số truyền, quay ngược chiều.', ['Chụm vào vật "300" ở khay "Bánh mềm", đưa vào tâm vành cứng rồi buông (bánh "320" cho tỉ số 160:1: khi đó chỉnh tốc độ 3200).', 'Giữ tốc độ động cơ khoảng 3000 vòng/phút và đọc dòng chữ.'], 'Tỉ số 150:1, đầu ra khoảng 20 vòng/phút; ô kết quả báo kết quả so với yêu cầu của bài.'),
      st('Tăng mô-men tải quá 130 % danh định.', 'Bánh mềm biến dạng quá mức và nhảy qua răng vành cứng (trượt răng), làm hỏng bộ truyền.', ['Chụm vào núm "Mô-men tải", vòng tay cùng chiều kim đồng hồ tới khoảng 140 % rồi buông.', 'Nhìn màu bánh mềm và dòng chữ cuối màn hình.'], 'Bánh mềm đổi sang màu đỏ; dòng chữ báo "TRƯỢT RĂNG: quá tải, bánh mềm nhảy qua răng vành cứng".'),
    ],
    conclude: 'Chênh lệch 2 răng giữa bánh mềm và vành cứng tạo tỉ số truyền hàng trăm lần, không có độ rơ: lí do nó được dùng ở khớp robot.',
  },
  fatigue: {
    goal: 'Dự đoán tuổi thọ của chi tiết có vết nứt dưới tải lặp lại.',
    tools: [
      'Mẫu thử tấm kim loại (giữa bàn) kẹp trong hai ngàm; vết nứt đỏ bắt đầu từ mép trái, đầu vết nứt là chấm cam.',
      'Khay "Vật liệu" (phía trước, bên trái): Nhôm, Thép, Titan. Cầm một vật thả lên mẫu hoặc nhấp nhanh để chọn.',
      'Khay "Vết cắt ban đầu (mm)" (phía trước, giữa): 0,5; 1; 2; 3; 5. Cầm một vật thả vào mép trái mẫu (nơi vết nứt bắt đầu) hoặc nhấp nhanh để chọn.',
      'Núm "Δσ" (phía trước, bên phải): biên độ ứng suất tải lặp từ 50 đến 300 MPa; chụm vào núm rồi vòng tay cùng chiều kim đồng hồ để tăng.',
    ],
    steps: [
      st('Lắp tấm nhôm với vết nứt 2 mm, đặt biên độ ứng suất 200 MPa.', 'Mỗi chu kì tải vết nứt dài thêm một chút: da/dN = C·ΔK³, với ΔK = Y·Δσ·√(πa) tăng theo chiều dài vết nứt.', ['Chụm vào vật "Nhôm" ở khay "Vật liệu", thả lên mẫu rồi buông.', 'Chụm vào vật "2" ở khay "Vết cắt ban đầu", thả vào mép trái mẫu rồi buông.', 'Chụm vào núm "Δσ", vòng tay tới 200 MPa rồi buông.'], 'Vết nứt đỏ lan dần trên tấm; dòng chữ báo ΔK ban đầu khoảng 17,8 MPa√m.'),
      st('Theo dõi tới lúc gãy.', 'Vết nứt bò rất chậm lúc đầu rồi tăng tốc. Khi ΔK đạt độ dai phá hủy K_IC thì gãy giòn đột ngột.', ['Nhìn đường nứt đỏ lan dần trên tấm và đầu vết nứt (chấm cam) to dần; mỗi 7 giây cảnh chạy lại từ đầu.', 'Đọc dòng chữ cuối màn hình khi tấm tách đôi (GÃY GIÒN) để lấy tuổi thọ.'], 'Nhôm 7075-T6 gãy sau khoảng 5 541 chu kì khi vết nứt dài khoảng 5,3 mm (K đạt K_IC = 29).'),
      st('Giảm biên độ ứng suất.', 'Tuổi thọ tỉ lệ nghịch với lập phương của ứng suất: giảm tải một nửa thì sống lâu ít nhất 8 lần.', ['Chụm vào núm "Δσ", vòng tay ngược chiều kim đồng hồ tới 100 MPa rồi buông.', 'Đọc số chu kì tới lúc gãy.'], 'Gãy sau khoảng 79 000 chu kì, hơn 14 lần so với 200 MPa.'),
      st('Lắp tấm titan và vết nứt ban đầu 0,5 mm.', 'Vật liệu có K_IC cao và tốc độ nứt thấp chịu lâu hơn; phát hiện vết nứt khi còn nhỏ cho thêm rất nhiều chu kì.', ['Chụm vào vật "Titan" thả lên mẫu; chụm vào vật "0.5" thả vào mép trái mẫu.', 'Vặn núm "Δσ" xuống 80 MPa và đọc kết quả; thử lại với Δσ = 200 MPa.'], 'Ti-6Al-4V, 80 MPa, vết nứt 0,5 mm: gãy sau khoảng 2 010 000 chu kì, ô kết quả báo "Đạt". Ở 200 MPa chỉ còn khoảng 126 000 chu kì.'),
    ],
    conclude: 'Phần lớn tuổi thọ mỏi nằm ở giai đoạn vết nứt còn nhỏ, nên kiểm tra định kì để phát hiện sớm là quan trọng nhất.',
  },
  quadruped: {
    goal: 'Tìm điều kiện để robot bốn chân không trượt và không lật khi bị đạp ngang.',
    tools: [
      'Robot bốn chân (giữa bàn) trên sàn thử; mũi tên đỏ là lực đạp.',
      'Khay "Tấm sàn" (phía trước, bên trái): Băng, Ướt, Gỗ, Nhám. Cầm một tấm đưa tới dưới chân robot rồi buông (nhấp nhanh cũng chọn được); mặt sàn đổi đúng theo tấm vừa trải.',
      'Núm "Chiều cao thân" (phía trước, giữa): từ 0,15 đến 0,45 m; chụm vào núm rồi vòng tay cùng chiều kim đồng hồ để nâng cao.',
      'Búa đạp (phía trước, bên phải): chụm vào tay nắm màu cam, kéo về bên trái; càng kéo xa lực càng lớn (tối đa 200 N); buông tay thì búa đập vào robot.',
    ],
    steps: [
      st('Đặt mặt sàn "Băng" rồi đạp.', 'Chân chỉ truyền được lực ngang tối đa μ·m·g. Trên băng μ rất nhỏ nên robot trượt.', ['Chụm vào tấm "Băng" ở khay "Tấm sàn", đưa tới dưới chân robot rồi buông.', 'Núm "Chiều cao thân" để 0,40 m.', 'Chụm vào tay nắm búa đạp, kéo khoảng một phần ba hành trình (lực khoảng 60 N) rồi buông.'], 'Robot bị đạp trượt đi; dòng chữ báo "Trượt chân: lực ngang vượt nón ma sát" (không trượt chỉ tới 6 N).'),
      st('Đổi mặt sàn sang "Nhám" và đạp lại với thân cao.', 'Không trượt nữa nhưng robot lật: lực đạp tạo mô-men F·h quanh hàng chân bên kia, lớn hơn mô-men giữ m·g·w.', ['Đưa tấm "Nhám" tới dưới chân robot rồi buông.', 'Kéo búa đạp khoảng một phần ba hành trình rồi buông.'], 'Robot đứng yên chân nhưng bị lật; dòng chữ báo "Lật: trọng tâm bị đẩy ra ngoài đa giác đỡ" (ngưỡng lật 44 N).'),
      st('Hạ thấp trọng tâm rồi đạp lại.', 'Cánh tay đòn h ngắn lại nên mô-men lật nhỏ đi, trọng tâm còn nằm trong đa giác đỡ.', ['Chụm vào núm "Chiều cao thân", vòng tay ngược chiều kim đồng hồ tới khoảng 0,25 m rồi buông.', 'Kéo búa đạp khoảng một phần ba hành trình rồi buông.'], 'Robot trụ vững trước lực 60 N; ô kết quả báo "Đạt". Ngưỡng lật tăng lên khoảng 70 N.'),
      st('Tăng lực đạp tới khi robot thua.', 'Giới hạn là giá trị nhỏ hơn trong hai ngưỡng: trượt (μ·m·g) và lật (m·g·w/h).', ['Kéo búa đạp tới hết hành trình (lực khoảng 200 N) rồi buông.'], 'Robot thua ở ngưỡng nhỏ hơn trong hai ngưỡng; dòng chữ báo nguyên nhân (trượt hoặc lật).'),
    ],
    conclude: 'Bộ điều khiển giỏi đến đâu cũng phải nằm trong nón ma sát và đa giác đỡ; robot thật còn bước chân ra để mở rộng đa giác đỡ.',
  },
  surgery: {
    goal: 'Giảm run tay của bác sĩ xuống mức khâu được mạch máu 1 mm qua robot phẫu thuật.',
    tools: [
      'Cần điều khiển của bác sĩ và bộ đẩy ống thông ở đầu mạch máu (bên trái bàn); đường xanh nhạt là tay run, đường cam là đầu kim.',
      'Bảng điều khiển cần (phía trước, bên trái): núm "Tỉ lệ thu nhỏ" (1:1 đến 10:1) và núm "Bộ lọc run" (0 đến 100 %). Chụm vào núm rồi vòng tay cùng chiều kim đồng hồ để tăng.',
      'Khay "Đường truyền" (phía trước, giữa): Cáp quang (20 ms), bộ phát Wi-Fi (60 ms), điện thoại 4G (120 ms), chảo vệ tinh (200 ms). Cầm một thiết bị cắm vào cổng của bộ đẩy ống thông (đầu trái mạch máu) hoặc nhấp nhanh để chọn.',
    ],
    steps: [
      st('Nhìn hai đường khi chưa bật gì.', 'Tỉ lệ 1:1 thì mọi rung động của tay truyền nguyên sang dụng cụ.', ['Nhìn đường tay bác sĩ run và đường đầu kim bên cạnh.', 'Đọc dòng chữ cuối màn hình: độ lệch của đầu kim.'], 'Ở K = 1, bộ lọc 0 %, đường truyền cáp quang: đầu kim lệch 0,600 mm (run 0,500 mm cộng trễ 0,100 mm).'),
      st('Tăng tỉ lệ thu nhỏ chuyển động.', 'Tay đi 10 mm thì đầu kim đi 1 mm: cả chuyển động chủ ý lẫn run đều nhỏ đi K lần.', ['Chụm vào núm "Tỉ lệ thu nhỏ" trên bảng điều khiển cần, vòng tay cùng chiều kim đồng hồ tới 10 : 1 rồi buông.', 'Đọc lại độ lệch đầu kim.'], 'Độ lệch giảm còn khoảng 0,060 mm: nhỏ hơn 10 lần.'),
      st('Tăng bộ lọc khử run.', 'Run sinh lí nằm ở dải 8–12 Hz, nhanh hơn chuyển động chủ ý nên lọc bỏ được mà không ảnh hưởng thao tác.', ['Chụm vào núm "Bộ lọc run", vòng tay cùng chiều kim đồng hồ tới khoảng 80 % rồi buông.', 'Đọc dòng chữ cuối màn hình.'], 'Run còn lại chỉ 0,010 mm; đầu kim lệch 0,020 mm và ô kết quả báo "Đạt".'),
      st('Đổi đường truyền từ cáp quang sang 4G rồi vệ tinh.', 'Độ trễ làm đầu kim luôn đi sau ý định của tay; trễ lớn thì sai lệch tăng và vòng điều khiển dễ mất ổn định.', ['Cầm điện thoại "4G" ở khay "Đường truyền", đưa tới cổng bộ đẩy ống thông rồi buông; đọc độ lệch.', 'Cắm tiếp chảo "Vệ tinh" và đọc lại.'], 'Với vệ tinh (200 ms) độ lệch tăng lên khoảng 0,110 mm dù run đã bị lọc: phần trễ chiếm đa số.'),
    ],
    conclude: 'Thu nhỏ chuyển động và lọc run cho độ chính xác vượt bàn tay người; độ trễ mạng là giới hạn của phẫu thuật từ xa.',
  },
  slam: {
    goal: 'Hiểu vì sao bản đồ của robot bị trôi và cách đóng vòng lặp sửa nó.',
    tools: [
      'Bản đồ (giữa bàn): đường xanh là quỹ đạo thật, đường cam là quỹ đạo ước lượng, chấm xanh lá là điểm đặc trưng; xe lidar chạy quanh.',
      'Công tắc "Đóng vòng lặp" (phía trước, bên phải): chụm vào đầu cần gạt màu cam, gạt sang trái tới chữ BẬT, sang phải là TẮT.',
      'Bộ xử lí bản đồ (phía trước, bên phải khay đĩa): núm "Chiều dài vòng" (10 đến 200 m) và núm "Điểm đặc trưng" (20 đến 500, thang logarit). Chụm vào núm rồi vòng tay cùng chiều kim đồng hồ để tăng.',
      'Khay "Đĩa đo góc bánh xe" (phía trước, bên trái): Tốt, Khá, Kém, Rất kém; đĩa càng nhiều vạch đo càng chính xác. Cầm một đĩa thả vào trục ở góc trái bản đồ hoặc nhấp nhanh để chọn.',
    ],
    steps: [
      st('Để "Đóng vòng lặp" tắt và xem sai số sau một vòng chạy.', 'Robot ước lượng vị trí bằng cách cộng dồn quãng đường bánh xe; sai số nhỏ mỗi bước cộng lại thành trôi lớn.', ['Kiểm tra công tắc "Đóng vòng lặp" đang ở TẮT (cần gạt về bên phải).', 'Chụm vào đĩa "Kém" ở khay "Đĩa đo góc bánh xe", thả vào trục ở góc trái bản đồ; núm "Chiều dài vòng" để 100 m.', 'Nhìn đường cam (quỹ đạo ước lượng) so với đường thật.'], 'Quỹ đạo ước lượng không khép kín: sai số cuối vòng 3,00 m sau 100 m.'),
      st('Lắp cảm biến bánh xe tốt hơn, rồi kéo dài vòng chạy.', 'Độ trôi giảm nhưng không bao giờ về 0, và luôn tăng theo quãng đường.', ['Chụm vào đĩa "Tốt", thả vào trục ở góc trái bản đồ rồi buông: đọc sai số (0,50 m).', 'Đặt lại "Kém"; chụm vào núm "Chiều dài vòng", vòng tay tới 200 m rồi buông và đọc lại.'], 'Cảm biến tốt: sai số cuối vòng giảm xuống 0,50 m. Vòng dài gấp đôi: sai số cũng gấp đôi (6,00 m).'),
      st('Bật "Đóng vòng lặp".', 'Khi nhận ra đã quay về chỗ cũ, robot có thêm một ràng buộc: điểm đầu và điểm cuối trùng nhau. Tối ưu lại cả quỹ đạo sẽ chia đều sai số.', ['Chụm vào đầu cần gạt "Đóng vòng lặp", gạt sang trái tới chữ BẬT rồi buông; đèn báo sáng xanh.', 'Đọc lại sai số cuối vòng.'], 'Quỹ đạo được kéo khép lại; sai số cuối vòng giảm mạnh so với khi tắt.'),
      st('Tăng số điểm đặc trưng nhận lại.', 'Càng nhiều điểm khớp giữa hai lần nhìn thì ràng buộc càng chắc, sai số còn lại càng nhỏ.', ['Chụm vào núm "Điểm đặc trưng", vòng tay cùng chiều kim đồng hồ tới khoảng 500 (thang logarit) rồi buông.', 'Đọc dòng chữ cuối màn hình.'], 'Với 500 điểm: sai số cuối vòng chỉ còn khoảng 0,06 m và ô kết quả báo "Đạt".'),
    ],
    conclude: 'Cộng dồn chuyển động luôn trôi; phải có mốc bên ngoài (nhận lại cảnh cũ) để sửa.',
  },
};

/** Hướng dẫn các bài mổ / quan sát cấu tạo (Sinh) sinh từ khai báo bài trong `dissect.ts`: mỗi bước một động tác bằng tay. */
const DISSECT_HOW: Record<DStep['kind'], (s: DStep) => string[]> = {
  pin: () => ['Lấy kim ghim ở khay dụng cụ bên phải: đưa tay tới kim rồi chụm một lần, kim ở lại trong tay.', 'Đưa kim tới gần chỗ cần ghim (đèn đang rọi): mũi kim tự hút vào chỗ, chụm một lần để cắm kim.'],
  cut: (s) => [`Lấy ${s.kind === 'cut' ? TOOL_NAME[s.tool].toLowerCase() : 'dao'} ở khay dụng cụ: chụm một lần, không cần giữ.`, 'Đặt lưỡi vào đầu vạch bút và giữ chụm.', 'Kéo tay dọc vạch chấm tới cuối: lưỡi tự bám đường, lệch nhẹ vẫn cắt đúng; buông giữa chừng thì chụm lại ở chỗ đang dừng.'],
  open: () => ['Lấy kẹp ở khay dụng cụ bằng một lần chụm.', 'Kẹp vào mép lớp (lớp sáng viền), kéo tay ra xa quá nửa đường rồi buông: lớp tự lật hẳn.'],
  drop: (s) => ['Lấy ống nhỏ giọt ở khay dụng cụ bằng một lần chụm.', `Đưa ống lên trên ${s.kind === 'drop' ? 'cơ quan cần nhỏ' : 'mẫu'}, chụm một lần để nhỏ một giọt ${s.kind === 'drop' ? s.drug : ''}.`],
  name: () => ['Đưa tay (không cần dụng cụ) tới từng cơ quan: thẻ tên và chức năng hiện ngay trên cơ quan.', 'Giữ yên tay chừng 1 giây hoặc chụm một lần để gọi tên; cơ quan đã gọi tên có nhãn ✓.'],
};
MANUAL['soft-tissue'] = {
  goal: 'Tập các thao tác ngoại khoa cơ bản trên khối mô ba lớp mô phỏng vật lý: rạch vào sâu từng lớp, vén mô bằng hai tay, tìm mạch máu, cầm máu (đốt điện, kẹp mạch), hút máu đọng và khâu đóng vết mổ.',
  tools: [
    'Khối mô trên bàn: da (trên, dai và căng sẵn), mỡ vàng (mềm, dễ tách), cơ đỏ (có thớ dọc). Trong lớp mỡ có một động mạch (đỏ) và một tĩnh mạch (xanh tím) chạy dọc khối.',
    'Khay bên phải: dao mổ, kẹp phẫu tích, banh, ống hút, dao đốt điện, kẹp mạch, kim chỉ. Mỗi tay cầm một dụng cụ: chụm vào dụng cụ trên khay để đổi; cũng chọn được bằng nút ở tab Thao tác.',
    'Chuột dùng dụng cụ của tay 1. Tay 2 thường cầm banh hoặc kẹp để vén mép vết mổ.',
  ],
  steps: [
    st('Rạch da', 'Da căng sẵn nên vừa rạch qua, hai mép tự banh ra; lớp mỡ vàng lộ ở đáy.', ['Tay 1 cầm dao mổ.', 'Chụm trên mặt da và kéo một đường dài.'], 'Đường rạch có mép da hồng, đáy vàng.'),
    st('Vào lớp mỡ và vén mép', 'Mỗi nhát chỉ cắt một lớp; rạch lại cùng đường để vào sâu. Banh giữ mép để thấy đáy hốc.', ['Rạch lại theo đúng đường cũ.', 'Tay 2 cầm banh: chụm vào mép vết mổ, kéo sang bên rồi buông, banh ở lại.'], 'Hốc mổ sâu hơn, một mép bị banh kéo căng.'),
    st('Bóc tách lộ mạch', 'Mạch nằm trong lớp mỡ: rạch nông dần và vén để thấy mà không cắt trúng.', ['Rạch tiếp từng nhát nông dọc hốc.', 'Kéo vén mỡ bằng kẹp; kéo quá mạnh thì mô rách (bảng báo đỏ).'], 'Thấy ống mạch đỏ / tím trong đáy hốc.'),
    st('Cầm máu', 'Mao mạch rỉ máu ở mỗi nhát vào mỡ và cơ; đốt điện làm đông. Động mạch đứt thì phun theo nhịp tim, đốt không đủ, phải kẹp.', ['Dao đốt: giữ chụm trên chỗ rỉ máu.', 'Nếu đứt mạch: kẹp mạch chụm một lần ở đầu mạch.'], 'Bảng "Đang chảy" về "không".'),
    st('Hút sạch máu đọng', 'Máu đọng ở đáy hốc che mất mạch và mép; hút sạch mới khâu được.', ['Ống hút: giữ chụm trên vũng máu.'], 'Máu đọng hốc mổ < 5 mL.'),
    st('Khâu đóng', 'Mỗi mũi xuyên qua hai mép rồi thắt lại, kéo hai mép khép sát.', ['Tay 1 cầm kim chỉ.', 'Chụm một lần ở mép bên này, một lần ở mép đối diện; làm ít nhất 3 mũi dọc vết mổ.'], 'Các mũi chỉ tím ngang vết mổ, mép khép lại.'),
  ],
  conclude: 'Mỗi lớp mô có tính chất cơ học riêng: da dai và căng (vết rạch tự há), mỡ mềm dễ tách và dễ rách, cơ có thớ. Thao tác đúng là rạch từng lớp, vén vừa lực, cầm máu ngay (đốt mao mạch, kẹp động mạch), giữ trường mổ sạch rồi khâu khép mép.',
};
MANUAL['med-imaging'] = {
  goal: 'Đọc ảnh CT / MRI ba chiều: xem đồng bộ ba lát cắt chuẩn (ngang, đứng ngang, đứng dọc) và khối 3D tái tạo, chỉnh cửa sổ đậm độ, đo kích thước tổn thương (mm) và thể tích (cm³), xuất số đo.',
  tools: [
    'Bốn ô ảnh: lát ngang (trên trái), khối 3D (trên phải), lát đứng ngang (dưới trái), lát đứng dọc (dưới phải). Dấu chữ thập xanh trên mỗi lát là vị trí của hai lát kia.',
    'Dữ liệu: phantom ngực tổng hợp mở sẵn (có một khối u ~13 mm ở phổi phải, bên trái ảnh); nút "Mở tệp" đọc NIfTI (.nii, .nii.gz) hoặc nhiều tệp DICOM không nén của cùng một chuỗi ảnh.',
    'Bàn tay qua camera: con trỏ vàng là điểm giữa đầu ngón cái và ngón trỏ, chụm = bấm, giữ chụm và kéo = kéo. Chọn công cụ ở bảng bên phải.',
  ],
  steps: [
    st('Cuộn lát cắt và đặt dấu chữ thập', 'Ba lát cắt vuông góc nhau cho biết chính xác vị trí một cấu trúc trong không gian ba chiều.', ['Chọn "Cuộn lát".', 'Chụm vào một điểm trên một ô: hai ô kia nhảy tới lát đi qua điểm đó.', 'Giữ chụm và kéo lên / xuống để lướt qua các lát của ô đó.'], 'Số lát ở góc ô thay đổi; mặt cắt tương ứng trong khối 3D dời theo.'),
    st('Chỉnh cửa sổ đậm độ', 'CT đo đậm độ theo đơn vị Hounsfield (không khí −1000, nước 0, xương +400 trở lên); mắt chỉ phân biệt được vài chục mức xám nên phải chọn "cửa sổ" cho mô cần xem.', ['Bấm một cửa sổ có sẵn: Phổi, Mô mềm, Xương, Mạch.', 'Hoặc chọn "Độ tương phản" rồi chụm kéo: ngang đổi độ rộng, dọc đổi mức.'], 'Cửa sổ Phổi thấy rõ nhu mô và khối u; cửa sổ Xương làm nổi cột sống và xương sườn.'),
    st('Đo đường kính khối u', 'Kích thước tổn thương (mm) là tiêu chí chính để theo dõi và phân loại.', ['Chọn "Đo khoảng cách".', 'Chụm một lần ở mép này, một lần ở mép đối diện của khối u.'], 'Đường vàng và số mm hiện trên ảnh và trong danh sách đo.'),
    st('Phân vùng và tính thể tích', 'Loang từ một điểm qua các voxel cùng khoảng đậm độ: đếm voxel nhân thể tích một voxel ra cm³.', ['Chọn "Phân vùng".', 'Chụm một lần vào giữa khối u.', 'Nếu báo tràn ra mô xung quanh: kéo thanh khoảng đậm độ nhỏ lại rồi chụm lại.'], 'Khối u tô đỏ trên ba lát, hiện khối đỏ trong ô 3D, thể tích cm³ và kích thước hộp bao.'),
    st('Xoay khối 3D và xuất số đo', 'Khối tái tạo (bề mặt da hoặc xương + tổn thương) cho thấy quan hệ không gian của tổn thương với cấu trúc quanh nó.', ['Chọn "Xoay 3D", chụm kéo trên ô 3D (chuột thì kéo trực tiếp).', 'Đổi bề mặt Da / Xương / Tắt.', 'Bấm "Xuất số đo (JSON)".'], 'Tệp JSON chứa kích thước voxel, các khoảng cách và thể tích vùng phân đoạn.'),
  ],
  conclude: 'Ảnh cắt lớp là khối số đo đậm độ trong không gian: đọc theo ba mặt phẳng vuông góc, chọn cửa sổ phù hợp với mô cần xem, và mọi số đo (mm, cm³) đều quy về kích thước voxel. Phân vùng theo đậm độ chỉ là bước khởi đầu; không dùng để chẩn đoán.',
};
MANUAL['heart-surgery'] = {
  goal: 'Làm một ca mổ tim thật — bắc cầu động mạch vành (động mạch ngực trong trái nối vào động mạch liên thất trước) trên máy tim phổi nhân tạo — theo đúng trình tự phòng mổ và đọc tuần hoàn thay đổi trên monitor; ngoài ra xem cấu tạo tim bằng mặt cắt, bóc lớp, và tập mở màng ngoài tim.',
  tools: [
    'Tim nằm ngửa trong khoang ngực đã banh, mặt trước hướng lên; khay Mayo bên phải có dao mổ, kẹp cầm máu, ống hút, kim khâu.',
    'Monitor gây mê ở góc dưới phải: điện tim, sóng mạch, sóng CO₂, nhịp tim, huyết áp, SpO₂, EtCO₂, thân nhiệt, lượng máu mất; bíp theo từng nhịp, tiếng trầm dần khi SpO₂ giảm (bấm "Tắt tiếng" nếu cần).',
    'Hai góc nhìn: Trường mổ (như phẫu thuật viên) và Toàn phòng (bàn mổ, đèn mổ, máy gây mê, cột truyền, bàn dụng cụ).',
    'Bốn nút chế độ ở tab Thao tác: Ca mổ bắc cầu mạch vành (mặc định), Mở màng ngoài tim, Cắt lớp, Bóc lớp. Mọi dụng cụ và lớp đều có nút tương ứng để dùng khi chưa có camera.',
    'Ca bắc cầu: xương ức đã mở, màng ngoài tim đã treo bằng chỉ; khay bên phải có dao mổ 11, kẹp động mạch chủ, ống thông, kìm kẹp kim. Việc của kíp (heparin, chạy máy, sốc điện, cai máy, protamine, đo lưu lượng) là nút ở bảng điều khiển; bảng còn hiện ACT, lưu lượng máy, đồng hồ chạy máy và kẹp động mạch chủ.',
  ],
  steps: [
    st('Ca bắc cầu 1: bảng kiểm kíp tim, heparin, chờ ACT ≥ 480 giây', 'Máu chạm ống nhựa của máy tim phổi sẽ đông ngay; chống đông toàn thân là điều kiện bắt buộc trước khi đặt ống.', ['Đánh dấu đủ năm mục bảng kiểm.', 'Bấm "Tiêm heparin", chờ ACT lên đủ (chữ xanh).'], 'Đặt ống khi ACT chưa đủ bị báo lỗi.'),
    st('Ca bắc cầu 2: đặt ống động mạch chủ rồi ống nhĩ phải, lên máy', 'Máu tĩnh mạch được dẫn ra máy qua ống nhĩ phải, làm giàu O₂ rồi trả về qua ống động mạch chủ: máy thay tim và phổi.', ['Lấy ống thông ở khay, chụm vào giữa vòng chỉ túi trên động mạch chủ, rồi vòng chỉ túi ở tiểu nhĩ phải.', 'Bấm "Lên máy tim phổi".'], 'Huyết áp thành đường gần phẳng (dòng liên tục), máy thở ngừng, phổi xẹp nằm yên, EtCO₂ về 0; đường ống đỏ lên vì có máu.'),
    st('Ca bắc cầu 3: kẹp động mạch chủ, truyền dung dịch liệt tim', 'Kẹp cô lập tim khỏi vòng tuần hoàn của máy; dung dịch potassium lạnh vào động mạch vành làm tim ngừng ở thì tâm trương, cơ tim chịu thiếu máu được lâu hơn.', ['Lấy kẹp động mạch chủ, kẹp giữa ống và gốc động mạch chủ (chỗ đèn rọi).', 'Lấy ống thông, chụm và GIỮ ở gốc động mạch chủ cho tới khi tim ngừng.'], 'Nhịp chậm dần rồi điện tim thành đường thẳng; tim mềm, đứng yên. Kẹp khi chưa lên máy là lỗi nặng.'),
    st('Ca bắc cầu 4: mở động mạch liên thất trước sau chỗ hẹp, khâu nối', 'Miệng nối phải nằm SAU mảng xơ vữa (vàng) để máu từ cầu nối tới được cơ tim thiếu máu; khâu vắt đều, xuyên đủ lớp thì miệng nối không hẹp, không rò.', ['Dao 11: đặt vào chỗ đèn rọi, chụm rồi kéo dọc động mạch.', 'Kìm kẹp kim: chụm lần lượt đúng 8 điểm sáng quanh miệng mở, từ gót qua mũi về gót.'], 'Cầu nối (đỏ, có cuống mỡ vàng) hạ dần xuống miệng nối theo từng mũi.'),
    st('Ca bắc cầu 5a: đuổi khí khỏi tim trước khi thả kẹp', 'Mở mạch và khâu nối làm lọt khí vào tim; còn khí mà thả kẹp thì bọt khí trôi vào động mạch vành và não, gây thiếu máu cơ tim, đột quỵ.', ['Lấy ống thông, chụm và GIỮ ở kim gốc động mạch chủ.'], 'Bọt khí sủi lên từ kim, phần trăm khí còn lại giảm về 0; thả kẹp khi còn khí bị báo lỗi.'),
    st('Ca bắc cầu 5: thả kẹp, sốc điện, thở lại và cai máy', 'Máu ấm vào lại động mạch vành rửa trôi dung dịch liệt tim; tim thường rung thất lúc này nên cần sốc điện trong 10–20 J. Phổi phải thở lại trước khi tim tự bơm.', ['Dùng kẹp chạm vào kẹp đang đặt để mở.', 'Bấm "Sốc điện trong 20 J".', 'Bấm "Thở lại, cai máy".'], 'Monitor hiện rung thất (sóng hỗn loạn, VF) rồi về nhịp xoang; huyết áp đập trở lại, phổi phồng xẹp theo máy thở.'),
    st('Ca bắc cầu 6: rút ống tĩnh mạch, protamine, rút ống động mạch, đo lưu lượng cầu nối', 'Rút ống tĩnh mạch trước để còn đường lên máy lại nếu cần; protamine đảo ngược heparin để cầm máu; đo lưu lượng xác nhận miệng nối thông trước khi đóng ngực.', ['Ống thông chạm ống ở nhĩ phải để rút.', 'Bấm "Tiêm protamine".', 'Ống thông chạm ống ở động mạch chủ để rút.', 'Bấm "Đo lưu lượng cầu nối".'], 'Lưu lượng ≥ 20 mL/phút và PI ≤ 5 là miệng nối tốt; mũi khâu lệch làm lưu lượng giảm.'),
    st('Ca bắc cầu 7: đóng ngực — dẫn lưu, dây điện cực, đếm, chỉ thép, khâu da, bảng kiểm cuối', 'Ống dẫn lưu tránh máu đọng quanh tim gây chèn ép; dây điện cực cho phép tạo nhịp nếu dẫn truyền chậm sau mổ; đếm đủ mới được đóng xương ức; chỉ thép giữ hai nửa xương ức liền lại.', ['Ống thông: đặt dưới tim rồi trước tim, theo chỗ đèn rọi.', 'Kìm kẹp kim: khâu dây điện cực vào mặt thất phải (chỗ đèn rọi).', 'Bấm "Đếm đủ gạc, kim, dụng cụ".', 'Kìm kẹp kim: với mỗi sợi chỉ thép chụm mép xương ức phải rồi mép trái (5 sợi).', 'Kìm kẹp kim: khâu trong da 6 mũi dọc đường giữa từ trên xuống (chụm đúng điểm sáng); đủ mũi thì băng vết mổ.', 'Đánh dấu bảng kiểm trước khi rời phòng.'], 'Banh ngực được tháo, hai nửa xương ức trượt khép lại che tim, chỉ thép xoắn ở đường giữa; hai ống dẫn lưu và dây điện cực đi ra da dưới vết mổ; dịch máu trong ống dẫn lưu đỏ dần, bảng điều khiển ghi số mL.'),
    st('Cắt lớp: chọn hướng mặt cắt (Bốn buồng, Ngang, Dọc) rồi dời mặt cắt qua tim', 'Nắp lát cắt tô kín phần cơ bị cắt nên thấy thật độ dày thành: thất trái dày gấp ~3 lần thất phải, vách liên thất ngăn hoàn toàn hai thất.', ['Xòe bàn tay trước camera: đưa ngang để dời mặt cắt, đưa lên / xuống để nghiêng mặt cắt.', 'Chụm một lần để khóa lát cắt rồi bỏ tay ra quan sát; chụm lần nữa để mở khóa.', 'Chuột hoặc ngón tay: kéo trên tim.'], 'Mặt cắt hồng có vân cơ, bốn khoang sẫm là lòng bốn buồng; chỉ vào lát cắt để đọc tên vùng.'),
    st('Bóc lớp: màng ngoài tim → mạch vành → thành trước → bốn van', 'Mỗi lớp bóc ra nằm tách rời bên cạnh (xem tách rời); lớp ngoài chưa bóc thì chưa chạm được lớp trong, đúng trình tự giải phẫu từ ngoài vào.', ['Chụm vào lớp ngoài cùng (lớp sáng viền), kéo tay ra xa quá một phần ba đường rồi buông: lớp tự bay ra.', 'Kéo lớp vừa bóc về phía tim để lắp lại.'], 'Sau thành trước thấy lòng bốn buồng; bốn van tách ra cuối cùng.'),
    st('Phẫu thuật: làm hai chặng đầu của bảng kiểm an toàn', 'Bảng kiểm An toàn Phẫu thuật của WHO buộc cả kíp xác nhận đúng người bệnh, đúng vị trí và các nguy cơ trước khi gây mê và trước khi rạch.', ['Đọc và đánh dấu từng mục "Trước khi gây mê".', 'Đánh dấu tiếp từng mục "Trước khi rạch".'], 'Hết bảng kiểm mới rạch được.'),
    st('Phẫu thuật 1: lấy dao mổ, rạch màng ngoài tim theo vạch chấm', 'Đường rạch chạy dọc thất phải, song song và cách xa rãnh liên thất trước, nơi động mạch liên thất trước nằm.', ['Đưa tay tới dao trên khay Mayo, chụm một lần để cầm.', 'Đặt lưỡi vào đầu vạch bút, chụm rồi kéo dọc vạch tới cuối: lưỡi bám đường, mép màng tách ra.', 'Đi lệch sang rãnh giữa hai thất là chạm vùng cấm.'], 'Màng ngoài tim hé ra theo đường rạch, dịch vàng trong chảy ra khoang ngực.'),
    st('Nếu dao chạm động mạch vành: đổi sang kẹp cầm máu, kẹp đúng chỗ máu phun', 'Máu phun theo nhịp tim; mất máu làm tim đập nhanh bù và huyết áp tụt dần trên monitor. Kẹp đúng điểm thì máu ngừng và sinh hiệu ổn định lại.', ['Lấy kẹp cầm máu ở khay.', 'Đưa kẹp tới đúng chỗ máu phun rồi chụm một lần.'], 'Tia máu ngừng, monitor hết báo "Đang chảy".'),
    st('Hút sạch máu và dịch trong trường mổ', 'Trường mổ sạch mới nhìn rõ đường rạch để khâu.', ['Lấy ống hút ở khay.', 'Đưa đầu hút xuống vũng dịch quanh tim, chụm và giữ cho tới khi vũng cạn.'], 'Vũng dịch nhỏ dần rồi biến mất.'),
    st('Lấy hết gạc và đếm trước khi đóng', 'Gạc sót trong cơ thể là sai sót nghiêm trọng nhưng phòng được: số gạc lấy ra phải bằng số đã mở.', ['Chỉ vào từng miếng gạc trong khoang rồi chụm một lần (hoặc bấm "Lấy một miếng gạc").', 'Bấm "Xác nhận đếm đủ".'], 'Còn gạc thì báo đếm lệch và chưa cho khâu.'),
    st('Khâu đóng màng ngoài tim dọc đường rạch', 'Khâu vắt từ đầu tới cuối đường rạch, các mũi chéo đều nhau.', ['Lấy kim khâu ở khay.', 'Đặt kim vào đầu đường rạch, chụm rồi kéo dọc đường rạch tới cuối.'], 'Mũi chỉ tím chạy hết đường rạch, mép màng khép lại.'),
    st('Hoàn tất chặng cuối của bảng kiểm', 'Trước khi rời phòng, kíp xác nhận tên phẫu thuật, số đếm, bệnh phẩm và điểm cần theo dõi sau mổ.', ['Đánh dấu từng mục "Trước khi rời phòng".'], 'Hiện nhận xét ca mổ: thời gian, máu mất, biến chứng, đếm gạc.'),
  ],
  conclude: 'Bắc cầu động mạch vành đưa máu đi vòng qua chỗ hẹp: máy tim phổi tạm thay tim và phổi để tim được làm ngừng an toàn trong lúc khâu nối. Tim có màng ngoài tim bọc ngoài, mạch vành nuôi cơ tim, thành cơ dày mỏng khác nhau theo áp lực mỗi buồng phải tạo, và bốn van giữ máu một chiều. Phẫu thuật phải theo đúng mốc giải phẫu: chạm động mạch vành gây chảy máu nhanh, cơ thể bù bằng tăng nhịp tim cho tới khi huyết áp không giữ được nữa.',
};
MANUAL.laparo = {
  goal: 'Làm quen kỹ năng nền của phẫu thuật nội soi: nhìn qua màn hình, điều khiển dụng cụ dài qua điểm tựa ở thành bụng, phối hợp hai tay, và tự đánh giá bằng chỉ số thao tác.',
  tools: [
    'Khung hình là ống soi nhìn vào ổ bụng; nguồn sáng đi cùng ống soi nên giữa sáng, mép tối.',
    'Hai dụng cụ dài đi qua hai trocar: tay trái viền xanh, tay phải viền vàng. Tay sang phải thì mũi sang trái, tay đưa ra xa thì mũi về gần.',
    'Webcam: mỗi bàn tay một dụng cụ, chụm để kẹp. Chuột: phím Space đổi tay; ở bước cần giữ vật, bấm một lần để khóa kẹp, bấm lần nữa để nhả.',
  ],
  steps: [
    st('Định vị hai tay', 'Hiệu ứng điểm tựa làm chuyển động của mũi ngược với tay; não cần luyện để quen.', ['Nhìn màu mục tiêu đang sáng để biết dùng tay nào.', 'Đưa mũi dụng cụ tới mục tiêu rồi chụm một lần.'], 'Mục tiêu biến mất và mục tiêu tiếp theo sáng lên.'),
    st('Chuyển vòng qua hai tay', 'Chuyển vật giữa hai dụng cụ rèn phối hợp hai tay và ước lượng độ sâu trên màn hình phẳng.', ['Tay trái chụm vào một vòng đỏ và giữ.', 'Đưa vòng ra giữa, tay phải chụm vào vòng, rồi tay trái nhả.', 'Đưa tới chốt vàng và nhả tay phải.'], 'Đủ 6 vòng trên chốt vàng.'),
    st('Kẹp và cắt ống', 'Ống phải được kéo căng và kẹp đủ trước khi cắt; cắt khi chưa kẹp đủ gây rò và chảy máu.', ['Tay trái kẹp ống ở chỗ đèn rọi, kéo nhẹ cho căng.', 'Tay phải chọn kìm đặt clip, chụm ở từng vạch vàng.', 'Đổi sang kéo, chụm ở đoạn giữa hai nhóm clip.'], 'Ống tách đôi, hai đầu đều có clip.'),
    st('Xử lí mô mềm và chảy máu', 'Mô lún khi ấn, đi theo khi kẹp và đàn hồi khi buông; kéo quá xa làm rách mô. Móc đốt có khói và để lại vết cháy; chạm động mạch thì chảy máu, chạm ống thì gây bỏng.', ['Kẹp vào túi mật hoặc ống và kéo vừa lực.', 'Nếu máu chảy: tay phải chọn móc đốt, giữ chụm vào đúng chỗ chảy tới khi ngừng.'], 'Máu ngừng chảy, ô "Máu mất" không tăng nữa.'),
    st('Ca cắt túi mật: sáu chặng', 'Mở màng phúc mạc để thấy riêng ống và động mạch trước khi kẹp là cách giảm nguy cơ cắt nhầm đường mật. Sau khi cắt hai cấu trúc này, túi mật được bóc khỏi giường gan.', ['Móc đốt: giữ chụm, quét vùng giữa ống và động mạch tới khi mở đủ.', 'Tay trái giữ ống; đặt 3 clip rồi cắt ống.', 'Đặt 3 clip lên động mạch rồi cắt.', 'Tay trái kéo túi mật, móc đốt quét dọc dải mô nối, không lấn sang gan.'], 'Túi mật rời khỏi giường gan, không còn điểm chảy máu.'),
    st('Đọc điểm và tập lại', 'Tiến bộ thể hiện ở thời gian ngắn hơn, đường đi gọn hơn và ít lỗi hơn.', ['Xem điểm thời gian, tiết kiệm đường đi và an toàn.', 'Bấm "Tập lại bài này" để cải thiện phần thấp nhất.'], 'Đạt từ 70/100 và không có lỗi cắt khi thiếu clip.'),
  ],
  conclude: 'Phẫu thuật nội soi giảm tổn thương thành bụng nhưng khó hơn mổ mở: nhìn gián tiếp, chuyển động đảo chiều và phối hợp hai tay đều cần luyện tập có đo lường. Bài này chỉ tập kỹ năng nền, không thay thế đào tạo y khoa.',
};
for (const d of DISSECTIONS)
  MANUAL[d.id] = {
    goal: d.goal,
    tools: [
      'Khay mổ phủ sáp ở giữa bàn; mẫu nằm sẵn trên khay.',
      'Khay dụng cụ bên phải: dao mổ, kéo, kẹp, kim ghim, ống nhỏ giọt. Chụm một lần để cầm, chụm lại vào khay để đặt xuống; cũng chọn được bằng các nút ở tab Thao tác.',
      'Đèn rọi sáng hơn ở chỗ làm của bước hiện tại, và mũi dụng cụ đúng loại tự khớp vào khi tới gần; dòng chữ góc dưới nói việc cần làm và dụng cụ cần cầm.',
    ],
    steps: d.steps.map((s) => ({do: s.do, why: s.why, how: DISSECT_HOW[s.kind](s), see: s.see})),
    conclude: d.conclude,
  };
