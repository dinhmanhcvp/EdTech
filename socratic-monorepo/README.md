# Socratic Vision Board

Nền tảng dạy và học STEM cho THPT (Toán, Vật lí, Hóa học, Sinh học, thêm Kĩ thuật ở phòng thực hành). Giáo viên viết trên bảng, nét viết thành mô hình tương tác; học sinh làm bài, làm thí nghiệm ảo và tự học bằng câu hỏi gợi mở; trang quản lý nối giáo án, tiết dạy, chấm bài và báo cáo phụ huynh.

*Ngày hội nhà giáo sáng tạo 2026 — Sản phẩm tiêu biểu ứng dụng AI trong giáo dục*

Tài liệu này là đặc tả chức năng của mã nguồn hiện tại (soát ngày 23/12/2026, phiên bản khai báo 2.0.0). Phần nào chưa hoàn thiện hoặc chưa thử thật được ghi ở [mục 12](#12-giới-hạn-và-phần-chưa-kiểm-chứng).

## Mục lục

1. [Tổng quan](#1-tổng-quan)
2. [Chạy local](#2-chạy-local)
3. [Bảng tương tác](#3-bảng-tương-tác)
4. [Kho mô hình trên bảng](#4-kho-mô-hình-trên-bảng)
5. [Bảng phấn với khung cảm ứng](#5-bảng-phấn-với-khung-cảm-ứng)
6. [Phòng thực hành ảo `/lab`](#6-phòng-thực-hành-ảo-lab)
7. [Trang quản lý giáo viên](#7-trang-quản-lý-giáo-viên)
8. [Ứng dụng học sinh và phụ huynh](#8-ứng-dụng-học-sinh-và-phụ-huynh)
9. [AI Engine](#9-ai-engine)
10. [Kiến trúc, mã nguồn, hợp đồng dữ liệu](#10-kiến-trúc-mã-nguồn-hợp-đồng-dữ-liệu)
11. [Cấu hình, triển khai, kiểm thử](#11-cấu-hình-triển-khai-kiểm-thử)
12. [Giới hạn và phần chưa kiểm chứng](#12-giới-hạn-và-phần-chưa-kiểm-chứng)

---

## 1. Tổng quan

| Thành phần | Người dùng | Địa chỉ local | Mã nguồn |
|---|---|---|---|
| Bảng tương tác | Giáo viên, trên bảng lớp | http://localhost:3001 | `apps/teacher-board` |
| Phòng thực hành ảo | Giáo viên, học sinh | http://localhost:3001/lab | `apps/teacher-board` (cùng app với bảng) |
| Ứng dụng học sinh | Học sinh, phụ huynh (qua link) | http://localhost:3002 | `apps/student-app` |
| Trang quản lý | Giáo viên, máy tính hoặc điện thoại | http://localhost:3003 | `apps/teacher-console` |
| AI Engine | Ba ứng dụng trên gọi tới | http://localhost:8000 (`/docs`) | `services/ai-engine` |

**Vòng của một tiết học**

```text
Trang quản lý: soạn giáo án, học liệu, đề
      │  ghép bảng bằng QR
      ▼
Bảng: dạy, mở mô hình, giao bài QR, chữa bài ẩn danh
      │  gói cuối tiết + bài nộp
      ▼
App học sinh: xem lại, luyện chỗ yếu, vở ghi SGK
      │  kết quả học
      └──► Trang quản lý: sổ điểm, kiến thức yếu, đề xuất sửa giáo án ──► báo cáo phụ huynh
```

**Ba nguyên tắc thiết kế**

1. **Máy làm được thì không gọi AI.** Nhận dạng nét cơ bản, chọn mô hình, dựng hình, vẽ mô phỏng đều chạy trong trình duyệt. AI dùng cho đọc chữ viết tay khó, hỏi đáp, chấm lời giải, soạn nháp.
2. **AI trả dữ liệu, trình duyệt dựng hình.** Không gọi API sinh ảnh hay video.
3. **Gợi mở, không đưa đáp án cho học sinh.** Dự đoán trước, làm, đối chiếu rồi mới giải thích. Kết quả máy tính được (đại số, cân bằng hóa học) là căn cứ, AI không được lật lại.

---

## 2. Chạy local

Cần **Node 20 trở lên** và **Python 3.11 trở lên**. Các lệnh dưới đây chạy trong `socratic-monorepo/`.

```bash
npm install
cp apps/teacher-board/.env.example apps/teacher-board/.env.local
cp apps/student-app/.env.example apps/student-app/.env.local
npm run dev            # bảng 3001 (gồm /lab), app học sinh 3002, trang quản lý 3003
```

AI Engine, mở ở cửa sổ khác:

```bash
pip install -r services/ai-engine/requirements.txt
npm run dev:ai         # http://localhost:8000
```

- **Vào bảng:** bảng và `/lab` hỏi mã giáo viên 6 chữ số. Chạy local, AI Engine tự tạo mã dùng thử `000000`. Muốn chạy bảng không có máy chủ thì đặt `NEXT_PUBLIC_REQUIRE_TEACHER_CODE=0`.
- **Khóa AI:** không nằm trong repo và **không được commit**. Đặt trong `services/ai-engine/.env` (`GEMINI_API_KEYS`, `OPENROUTER_API_KEYS`; nhiều khóa ngăn bằng dấu phẩy) hoặc nhập ở hộp "Khóa AI cho bảng".
- **Không có AI Engine:** viết bảng, mô hình, dựng hình và phòng thực hành vẫn chạy. Đăng nhập, ghép tiết, giao và chấm bài, hỏi đáp AI thì cần máy chủ.
- **Camera tay ở `/lab`:** chỉ bật được trên `localhost` hoặc `https`; dùng Chrome hoặc Edge. Không có camera thì dùng chuột.
- **Thiết bị khác trong lớp:** thay `localhost` trong `.env.local` bằng IP của máy chạy AI Engine.
- **Dữ liệu mẫu** (lớp, giáo án, bài nộp): `python tools/demo-seed/seed_demo_account.py --api http://localhost:8000`.

---

## 3. Bảng tương tác

### 3.1 Viết và quản lý trang

| Nhóm | Chức năng |
|---|---|
| Bút | Màu, độ dày; dạ quang nằm dưới chữ và không bị nhận nhầm là nét viết; bỏ qua vết lòng bàn tay |
| Tẩy | Tẩy tròn, lau bảng, xóa theo nét, kéo vùng; mỗi kiểu bốn cỡ |
| Chọn | Khoanh vùng để di chuyển, xóa, nhân đôi, sửa chữ, che đáp án (cả tấm hoặc từng dòng) rồi mở dần |
| Chữ, ảnh | Gõ chữ hoặc công thức; chèn ảnh bằng tệp, dán hoặc kéo thả; tải ảnh bảng PNG |
| Trang | Nhiều trang, trang dài, thu phóng, di chuyển, toàn màn hình; nền chấm, ô vuông hoặc trơn |
| An toàn | Hoàn tác, làm lại; tự lưu bản nháp khoảng 20 giây một lần, khôi phục cả mô hình đang mở |

### 3.2 Đĩa AI

| Mục | Làm gì |
|---|---|
| **Trực quan** | Đổi phần đã khoanh (công thức, từ khóa, phương trình, đề bài, hình vẽ) thành mô hình. Có gợi ý "Không phải mô hình này?" để đổi |
| **Chuyển LaTeX** | Chữ viết tay thành công thức; ký tự máy phân vân hiện phương án để chạm đổi |
| **Chấm bài** | Chấm từng dòng, từng ý và cả bài cho Toán, Lí, Hóa, Sinh: dòng đúng có ✓, dòng sai có nút S; chạm S mở câu hỏi dẫn dắt, lí thuyết và công thức để tự sửa, không cho sẵn đáp số. Máy kiểm trước, AI đọc lập luận bổ sung sau |
| **Môn** | Tự động, hoặc khóa vào Toán, Lí, Hóa, Sinh để đọc đúng ngữ cảnh |
| **Giọng nói** | Đọc công thức, đọc nguyên đề Toán, Lí, Hóa, Sinh để dựng mô hình (mục 3.3, 3.4), đổi thanh trượt bằng lời, hỏi AI |
| **Hỏi đáp AI** | Trả lời theo đúng công thức, hình, số đo và mô hình đang có trên bảng; hỏi về hiện tượng, bài tập hay lí thuyết thì chỉ gợi mở, nhắc lí thuyết và cùng lắm là công thức, không giải hộ |
| **Vẽ hình** | Dựng hình từ đề hoặc từ nét vẽ (mục 3.3) |

Ngoài ra còn sinh đề tương tự, trong đó máy tính lại đáp số và loại đề tính sai.

Khi mở, mô hình tự chọn chỗ trống để không đè lên chữ đang có. Có thể kéo, phóng, ghim sang nửa bảng hoặc xem toàn màn hình.

### 3.3 Hình học

- **Từ đề bài:** đọc đề tiếng Việt viết đủ câu, tóm tắt bằng kí hiệu hoặc gõ không dấu; hình phẳng, đường tròn, hình không gian. Chạy trong trình duyệt, không cần AI.
- **Từ nét vẽ:** nét tay thành hình ngay tại chỗ, giữ dáng và tỉ lệ đã vẽ; vẽ thêm nét lên hình đã dựng.
- **Từ sơ đồ mạch điện:** vẽ tay mạch bất kì rồi bấm Trực quan, mạch ghép tự do chứ không theo mẫu có sẵn: pin, nguồn xoay chiều, điện trở, biến trở, chiết áp, nhiệt điện trở, quang điện trở, đèn, động cơ, cầu chì, khóa, ampe kế, vôn kế, điện kế, tụ, cuộn cảm, máy biến áp, điốt, LED; nét thành kí hiệu chuẩn, mô hình cùng bố cục mở bên cạnh, dòng điện chạy trên từng nhánh; chạm linh kiện để đổi số, chạm khóa để đóng, mở. Số ghi tay (R₁ = 20 Ω) do AI đọc; không có mạng thì dùng số mặc định.
- **Từ hình vẽ Lí, Hóa, Sinh:** khoanh hình vẽ tay rồi bấm Trực quan, nét thành hình gọn, mô hình chạy được mở bên cạnh theo đúng bố cục đã vẽ. Vật lí: đòn bẩy, mặt phẳng nghiêng, con lắc đơn, con lắc lò xo, vật trong chất lỏng, ròng rọc, thấu kính, gương phẳng, khúc xạ, đồ thị chuyển động, ống dây và lõi sắt, rơi tự do, ném, kéo vật trên sàn, va chạm, tổng hợp hai lực, vật treo hai dây, chuyển động tròn; ghép tự do: hệ vật nối dây và ròng rọc, nhiều lực, nhiều điện tích, quang hệ nhiều kính, tia sáng qua nhiều mặt. Hóa học: công thức khung hữu cơ (cả nhiều vòng benzene), công thức Lewis, vỏ nguyên tử, giản đồ năng lượng, điện phân, pin điện hóa. Sinh học: phả hệ, sơ đồ lai, vòng tuần hoàn, chuỗi và lưới thức ăn, đường tăng trưởng quần thể. Số ghi cạnh hình (2 kg, f = 15 cm) được điền vào mô hình; hình có hai cách hiểu thì bảng hỏi một chạm.
- **Dựng tự do:** điểm, đoạn, đường thẳng, tia, vectơ, trung trực, phân giác, song song, vuông góc, tiếp tuyến, đa giác, đường tròn; phép tịnh tiến, quay, vị tự, đối xứng.
- **Kéo đỉnh giữ tính chất:** vuông góc, bằng nhau, song song, tiếp xúc được giữ khi kéo.
- **Số đo trên hình:** đề cho độ dài, bán kính hay đường kính nào thì hình đúng tỉ lệ và ghi đúng số, đơn vị ấy (kể cả "AB = 2x"); đề không cho thì không ghi. Nhận từ đề gõ, lời nói và số viết tay cạnh hình.
- **Xem từng phần** của đề, đo độ dài và góc, hoàn tác riêng cho hình.
- **Hình không gian:** xoay, tô màu mặt, nét khuất, thể tích và diện tích, cắt thiết diện, khai triển thành lưới phẳng.
- **Gợi ý giải:** bốn mức câu hỏi, gợi ý đường phụ, kiểm tra mệnh đề bằng số trên chính hình (không phải chứng minh).
- **Xuất TikZ** để dán vào LaTeX, kèm đường tròn và số đo.

Cách viết đề và ví dụ: [`docs/HUONG_DAN_VIET_DE_TRUC_QUAN.md`](../docs/HUONG_DAN_VIET_DE_TRUC_QUAN.md).

### 3.4 Đọc đề Lí, Hóa, Sinh là có mô hình

Giáo viên đọc đề bằng lời, gõ đề, hoặc khoanh đề trên bảng. Bảng hiểu tình huống, lấy số liệu của đề và mở đúng mô hình. Chạy trong trình duyệt, không gọi AI (giọng nói cần nhận dạng tiếng nói của trình duyệt hoặc AI Engine). Hình học có cho độ dài thì vẽ đúng tỉ lệ, ghi số đo kèm đơn vị trên cạnh; đề không cho thì không ghi.

- **Nói đến đâu, hình hiện đến đó:** giáo viên nhắc tới vật, dụng cụ nào (ô tô, thấu kính, điện trở, ống nghiệm, đinh sắt, châu chấu…) thì hình vật ấy hiện ngay trên bàn kèm số vừa đọc. Đủ để biết tình huống thì các vật ghép thành mô hình; số đọc sau vào thẳng mô hình đang chạy, không dựng lại từ đầu, chỗ giáo viên đã chỉnh giữ nguyên. Lời giảng, lời dặn lớp không mở gì.
- **Đọc như người nói:** "một mét hai", "không phẩy hai", "âm ba micro cu lông", "54 km/h"; tự đổi đơn vị. Tên chất cũ và mới đều hiểu, chữ hiện ra theo chương trình 2018.
- **Nói liền cả tiết:** dựng xong micro còn nghe, nút tròn đổi đỏ và chạm một lần là tắt. "bài tiếp theo…" bỏ đề cũ, câu hỏi sang Hỏi đáp, lời nói với lớp bỏ qua, "tắt mic đi" thì tắt. Rời tab hoặc sang trang thì bảng tự tắt micro và báo.
- **Báo lại đã đọc gì:** "Đã dựng theo đề: 2 kg · 30° · 0,2", số nào của đề mô hình không dùng cũng nói rõ để giáo viên soát.
- **Chỉ giúp hiểu, không giải hộ:** mô hình chạy đúng hiện tượng, có mũi tên, đồ thị, chuyển động, nhưng mọi số đề không cho đều hiện "?" ở hình, ô số đo, thanh trượt, tab Lý thuyết và cả lời mô tả đọc thành tiếng. Công thức vẫn hiện. Đề hỏi "X là nguyên tố nào" thì vẽ một nguyên tử khác làm ví dụ; đề hỏi kiểu gene của bố mẹ thì hai thẻ đặt sẵn chỉ là một cách thử, học sinh đổi thẻ tới khi có đứa con như đề. Giáo viên kéo một thanh trượt thì số vừa đặt hiện ra, số tính được vẫn che. Mở cùng mô hình bằng tên hay bằng nét vẽ thì không che.

| Môn | Dạng đề đọc được |
|---|---|
| Vật lí | Mặt phẳng nghiêng, kéo vật, rơi, ném, chuyển động nhiều chặng, hai xe gặp nhau hoặc đuổi nhau, đòn bẩy, ròng rọc, hệ vật nối dây, vật trong chất lỏng, va chạm, tổng hợp lực, chuyển động tròn, vận tốc tương đối, lò xo, con lắc, sóng, giao thoa, mạch điện một chiều và xoay chiều (cả mạch cầu, mạch gọi tên theo nút, nhiều nguồn song song), điện tích, tụ điện, nam châm điện, thanh dẫn trượt trong từ trường, hiện tượng quang điện, thấu kính, gương, khúc xạ, lăng kính, khí, nhiệt, phóng xạ |
| Hóa học | Cấu tạo nguyên tử, công thức Lewis, chất hữu cơ, phản ứng (kèm khối lượng, thể tích, nồng độ đề cho), điện phân, pin, cân bằng, năng lượng phản ứng, pH |
| Sinh học | Phép lai một và nhiều cặp gene, tương tác gene, tính trạng nhiều gene cộng gộp, allele gây chết, gene trên X, trên Z, trên Y, ngoài nhân, biểu hiện theo giới, nhóm máu, trội không hoàn toàn, liên kết và hoán vị gene, giao tử, thể tứ bội, lệch bội, xác suất sinh con, phả hệ tới năm đời, quần thể ngẫu phối, tự phối và có chọn lọc, cấu trúc gene và đột biến thay, thêm, mất một cặp nucleotide, nhân đôi DNA, nguyên phân, chuỗi và lưới thức ăn, tăng trưởng quần thể, giới hạn sinh thái, phiên mã và dịch mã |

Đề mà sản phẩm phụ thuộc tỉ lệ số mol (CO₂ với dung dịch kiềm…) thì bảng không chọn hộ: hiện lượng chất đề cho và để học sinh lập tỉ lệ rồi chọn trường hợp. Hỏi đáp AI và gợi ý giải trên mô hình dựng từ đề cũng không nói ra số mà mô hình đang che; lời giải mẫu chỉ có khi học sinh chủ động xin.

Chưa đọc: liên kết ba gene, hai gene cùng nằm trên X, bài phải đi vòng (xe tới nơi rồi quay lại).

### 3.5 Hóa học trên bảng

- Viết vế trái, viết thiếu sản phẩm hoặc viết tên chất: bảng hoàn thành và cân bằng phương trình, nêu điều kiện, hiện tượng, phương án khác.
- Phòng phản ứng 2D và 3D: dụng cụ, màu, kết tủa, khí; xem trước, diễn biến, sau.
- Phương trình ion đầy đủ và thu gọn, phức chất theo SGK 2018, polime, peptit, thẻ tính chất của chất.

### 3.6 Trong lớp

- **Ghép bảng với tiết:** quét QR trên bảng bằng điện thoại, hoặc nhập mã; bảng nạp sẵn những gì đã chuẩn bị.
- **Tài nguyên:** mở slide, phiếu, đề; phóng to, viết đè, lưu nét theo trang.
- **Giao bài bằng QR**, xem tiến độ nộp, chọn bài **ẩn danh** để chữa trên bảng.
- **Phòng học trực tiếp:** học sinh vào `/join/<mã>`, thấy mô hình đồng bộ, được giao quyền điều khiển, bình chọn, nộp bài vẽ tay.
- **Khung sư phạm** chèn một chạm: Polya, POE, CER, phiếu ra cửa 3-2-1, tiến trình tiết, câu hỏi Bloom.
- **Chuẩn bị và lưu:** thư viện bài (nối kho của giáo viên khi đã ghép tiết), giáo án thành trang bảng, đóng gói dữ liệu cuối tiết.
- **Tổng kết cuối tiết một chạm:** đọc lại toàn bộ phần đã viết trong tiết, kể cả phần đã lau; phần trọng tâm thầy cô khoanh đứng đầu kèm kiến thức đi cùng.
- **Bài kiểm tra 5 đến 10 phút theo lối Socratic:** lấy từ ngân hàng câu hỏi soạn sẵn cho từng mô hình, bám Chương trình GDPT 2018, không tốn phí AI; có câu đúng/sai bốn ý, câu phản biện, và câu sâu cho phần thầy cô khoanh trọng tâm; thầy cô xem trước và bỏ câu không ưng; học sinh quét QR làm bài, có mô hình 2D để thử ngay trong câu, có phím kí hiệu và công thức trên điện thoại; sai thì nhận câu dẫn từng bước kèm lí thuyết rồi thử lại; bảng hiện số đếm cả lớp và câu, ý nên chữa lại.
- **Tua lại bài giảng**, tạo vi bài giảng có dàn bài, sơ đồ và lời giảng; xuất tệp `.socr`; QR để học sinh xem lại tiết.
- **Đọc cho học sinh khiếm thị:** trên màn hình chỉ có nút đọc; ấn vào thì máy tả mô hình đang có gì, hiện tượng ra sao và phần vừa thay đổi. Chỗ còn lại hiện lí thuyết liên quan và công thức.
- **AI và giọng nói điều khiển mô hình:** câu trả lời nhắc tới phần nào thì phần đó nổi lên trên hình (ví dụ thiết diện ABC′D′ của hình hộp); nói "tăng chiều dài dây", "chạy", "chạy chậm lại", "đặt lại" là mô hình làm theo. Câu nào bảng chưa hiểu mà đang có mô hình hoặc hình vẽ thì nhờ AI viết lại thành lệnh quen thuộc; không có AI Engine thì bảng chỉ gợi ý câu nên nói. Lời giảng bài không được coi là lệnh.
- **Học theo giáo viên:** nét viết và lựa chọn mô hình đã sửa được nhớ ngay trên máy.

### 3.7 Các trang khác của ứng dụng bảng

| Đường dẫn | Dùng để |
|---|---|
| `/join/<mã>` | Học sinh vào phòng học |
| `/xem?id=<mã mô hình>` hoặc `/xem?q=<câu>` | Xem một mô hình riêng, không có bảng |
| `/khung`, `/khung/in` | Hiệu chỉnh khung cảm ứng, in dải nút |
| `/chieusau` | Thử camera chiều sâu |
| `/voice-bench` | Đo độ đúng của nhận giọng nói trên thiết bị |
| `/demo`, `/pitch` | Phát cảnh quay sẵn, slide giới thiệu |

---

## 4. Kho mô hình trên bảng

Bảng có **138 mô hình soạn theo bài học** (danh mục đầy đủ gồm 225 mục, 87 mục còn lại thuộc `/lab`), cùng các **mô hình lõi** ở cuối mục này.

| Môn | Số mô hình | Nội dung chính |
|---|---:|---|
| Toán | 22 | Hàm số bậc hai, mũ và lôgarit, tối ưu, lãi kép, đường tròn lượng giác, giải tam giác, vectơ phẳng và Oxyz, conic, tập hợp, tổ hợp, thống kê, dãy số, giới hạn, đạo hàm, khảo sát hàm số, tích phân, quan hệ không gian, mặt bậc hai, xác suất |
| Vật lí | 35 | Chuyển động, rơi tự do, lực, moment, định luật Newton, lò xo, áp suất chất lỏng, năng lượng, va chạm, dao động, sóng, khí và chuyển thể, điện trường, mạch điện, dao động kí, từ trường, cảm ứng, nam châm điện, máy biến áp, giao thoa, sóng điện từ, tán xạ α, phóng xạ, phân hạch |
| Hóa học | 24 | Cấu hình electron, liên kết, bảng tuần hoàn, oxi hóa – khử, năng lượng và tốc độ phản ứng, cân bằng, pH, điện phân, dãy điện hóa, phức chất, hữu cơ, phổ IR/MS, chất béo, carbohydrate, amino acid, polymer, chưng cất dầu mỏ, lò cao |
| Sinh học | 57 | Tế bào, màng, enzyme, hô hấp, quang hợp, thần kinh, miễn dịch, hormone, nguyên phân, giảm phân, sao chép, phiên mã, dịch mã, đột biến, di truyền, phả hệ, tiến hóa, quần thể, hệ sinh thái; tập bản đồ cơ thể người 3D (xương, não, cơ, nội tạng, mạch máu, thần kinh) chạm chọn từng bộ phận |

**Mỗi mô hình thường có:** thanh trượt và số đo sống, tab Lý thuyết với công thức chạm vào được (giải thích đại lượng và làm nổi phần tương ứng trên hình), câu hỏi gợi mở, điều khiển bằng chuột, chạm, giọng nói. Nhiều mô hình có cả bản 2D và 3D.

**Mô hình lõi:** đồ thị nhiều hàm, sóng lượng giác, conic, bảng biến thiên, quy hoạch tuyến tính, boxplot, cobweb, khối đa diện, khối tròn xoay; ném xiên, con lắc đơn và kép, mặt phẳng nghiêng, thấu kính, RLC, giao thoa sóng nước, nhiễu xạ, Coriolis, đồ thị p–V; phân tử VSEPR, mạng tinh thể, trường tinh thể, S<sub>N</sub>2, cyclohexane, Le Chatelier, pin Daniell; quang hợp, chu kì tim, DNA, Punnett, Hardy–Weinberg, operon Lac, thẩm thấu, khí khổng, chuỗi truyền electron, Lotka–Volterra, truyền tin tế bào.

**Thêm mô hình còn thiếu:** giáo viên gửi yêu cầu từ bảng → AI chọn kiểu mô hình hợp nhất (cảnh thí nghiệm 2D và 3D, đồ thị, hoặc chuỗi bước), học theo hai mô hình gần nhất đã có, tra nguồn được phép rồi viết mô hình bằng **dữ liệu**, không viết mã; hình ghép từ kho hình 2D vẽ sẵn và linh kiện 3D của các mô hình làm tay → máy kiểm tra và chụp ảnh, AI tự soi ảnh rồi sửa → người đã nhờ mở thử trên bảng của mình → người giữ mã quản trị duyệt → mọi bảng tải về. Cần tiến trình dựng Blender riêng (`tools/lab-models/model_worker.py`).

---

## 5. Bảng phấn với khung cảm ứng

Khung cảm ứng hồng ngoại gắn trên bảng phấn, hình chiếu ở màn riêng bên cạnh. Bật và hiệu chỉnh tại `/khung`.

- **Phấn hay tay:** phân biệt theo cỡ vết chạm và thời gian giữ; tay tì khi viết không điều khiển mô hình.
- **Tay điều khiển mô hình:** mỗi hình vẽ có vật để cầm ngay trên nét phấn (lõi sắt, quả nặng, linh kiện mạch điện, cây nến, đường đồ thị, nguyên tử, loài trong lưới thức ăn). Đặt tay lên vật nào thì cầm đúng vật đó và kéo theo hướng tự nhiên của nó; ra ngoài vật thì rê để đổi đại lượng đang chọn. Dấu tay hiện trên màn chiếu.
- **Dải nút dán mép bảng:** Trực quan, Hoàn tác, Xóa phần vừa viết, Hỏi AI, Trang mới, Tay điều khiển. In tại `/khung/in`.
- **Chỉ vẽ, đặt tay, lau:** đặt tay yên trên hình vừa vẽ là mô hình mở và tự chạy; cầm vật thì dừng, buông tay thì chạy tiếp; vẽ thêm nét thì mô hình đổi theo; lau hết hình thì mô hình tự cất.
- **Trực quan không cần khoanh:** lấy phần vừa viết, đặt mô hình cạnh chữ và giữ nguyên nét phấn. Hình có nhiều cách hiểu thì chạm Trực quan lần nữa để đổi.
- **Khoanh tròn, bảng tự hiểu ý:** khoanh hình dựng được thì mở mô hình; khoanh chữ, công thức hay hình đã mở thì đánh dấu trọng tâm cho phần tổng kết. Khoanh hai vòng luôn là trọng tâm; khoanh lại là đổi ý.
- **Khung bên chỉ để đọc:** hiện giá trị, số đo, lý thuyết; nút cần dùng nằm ngay dưới hình.

Phần cứng đã đo tín hiệu: XS Technology VG-32B-100P. Đề xuất thiết kế: [`docs/BANG_PHAN_DE_XUAT_THIET_KE.md`](../docs/BANG_PHAN_DE_XUAT_THIET_KE.md).

---

## 6. Phòng thực hành ảo `/lab`

Phòng 3D gồm **128 bài**. Mở thẳng một bài bằng `/lab?bai=<mã>`.

| Môn | Theo SGK | Khám phá | Ví dụ |
|---|---:|---:|---|
| Vật lí | 26 | 11 | Đo gia tốc rơi tự do, định luật II Newton, Boyle, Charles, Ohm, nạp tụ RC, khúc xạ, tiêu cự; cân dòng điện, hiệu ứng quang điện, tán xạ Rutherford |
| Hóa học | 33 | 6 | Tốc độ phản ứng, nhận biết ion, tráng bạc, chuẩn độ thuốc tím; hóa học tự do với chất và dụng cụ trên kệ, NO₂ ⇌ N₂O₄ |
| Sinh học | 28 | 7 | Co nguyên sinh, enzyme, sắc kí, tách DNA, hô hấp hạt, mổ ếch, cá, tim lợn; điện di, phẫu thuật tim, nội soi, ảnh CT/MRI |
| Kĩ thuật | – | 17 | Đấu điện ba pha, lắp động cơ, robot, drone, máy tính; con lắc ngược, PID, FOC, SLAM |

**Điều khiển**

- Hai tay qua webcam thường, nhận dạng ngay trên máy; hoặc chuột (nhấn giữ là chụm tay).
- Chỉnh độ nhạy chụm cho từng người. Camera chiều sâu là phần thêm, không bắt buộc.
- Cầm thẳng dụng cụ: rót, khuấy, nối dây, vặn ốc, cắt, khâu; vật tự khớp vào chỗ khi tới gần.

**Học như làm thí nghiệm thật**

- Dự đoán → làm → đối chiếu. Phải làm đủ bước mới tính là đạt, số liệu lấy từ dụng cụ.
- Tab Hướng dẫn nêu mục tiêu, dụng cụ, các bước, an toàn. Hóa có thẻ thông tin ngay trên chai và ống nghiệm.
- Làm sai có hậu quả nhìn thấy (cháy, bắn, sôi trào, tràn) và phải xử lí đúng dụng cụ, đúng thứ tự.
- **Phiếu thực hành** gồm dự đoán, việc đã làm, bảng số liệu, kết quả tính: xem, in, hoặc nộp vào vở ghi khi mở từ app học sinh. Dữ liệu do "thao tác mẫu" sinh ra được ghi rõ là không phải học sinh làm.

---

## 7. Trang quản lý giáo viên

| Khu vực | Trang | Chức năng |
|---|---|---|
| Làm việc | Hôm nay | Ba trạng thái: trước giờ học, đang dạy, sau giờ học; kịch bản tiết, bài chờ, điểm nghẽn của lớp |
| | Mọi lớp của tôi | Tổng quan mọi lớp, giao một bài cho nhiều lớp, tạo phiếu luyện theo chỗ yếu |
| | Nhận bảng | Quét QR hoặc nhập mã để ghép bảng với tiết; tạo và đổi mã vào bảng |
| Soạn & dạy | Tiết dạy | Chuẩn bị tài nguyên, mô phỏng, đề thu bài; khi dạy thì điều khiển bảng từ điện thoại, bình chọn, thu bài; xem lại tiết |
| | Giáo án | Soạn theo mục, giữ các phiên bản; bắt đầu từ 8 giáo án mẫu, AI soạn nháp hoặc trang trắng; AI đề xuất sửa theo kết quả lớp; xuất Word theo Công văn 5512, in, tạo slide |
| | Bài soạn trên bảng | Quản lý bài đã lưu từ bảng |
| Học liệu & đề | Thư viện học liệu | 12 cuốn (4 môn × lớp 10–12), 66 bài: tóm tắt, công thức, lỗi hay gặp, mô phỏng liên quan; giáo viên duyệt hoặc báo sai |
| | Kho bài tập & đề | 184 câu soạn sẵn; ghép phiếu hoặc đề, AI sinh thêm câu, xuất Word kèm đáp án, biểu điểm, bảng đặc tả |
| | Tài liệu của tôi | Tải lên slide, phiếu, đề; tách câu, soạn đáp án và biểu điểm |
| | Mô phỏng, Kho mô hình | Tìm và gắn mô phỏng vào tiết; duyệt mô hình mới (cần mã quản trị) |
| Lớp | Chấm bài | Hộp chấm gộp mọi lớp, phím tắt, chụp vở bằng điện thoại, chấm theo lô bằng phiếu có QR, gợi ý điểm của AI |
| | Sổ điểm | Theo lượt giao, thang 10; loại đánh giá thường xuyên, giữa kỳ, cuối kỳ |
| | Lớp & học sinh | Mã đăng nhập học sinh, link phụ huynh, mức nắm kiến thức, vở ghi SGK và phiếu thực hành |
| | Quyền riêng tư | Bật AI theo từng lớp, xuất hoặc xóa dữ liệu học sinh, nhật ký, xóa ảnh cũ |
| Mở bằng đường dẫn | `/chat-luong`, `/pilot` | Tỉ lệ bảng làm đúng theo từng việc; thời gian làm việc và góp ý của đợt thử nghiệm |

**Loại câu hỏi:** trắc nghiệm, đúng/sai nhiều ý, trả lời ngắn, tự luận, câu mở.

**Duyệt hàng loạt theo AI** mặc định bị khóa. Chỉ mở khi AI đạt ngưỡng trên ít nhất 200 bài thật (`tools_library/ai_eval.py`) hoặc quản trị chủ động bật.

---

## 8. Ứng dụng học sinh và phụ huynh

| Tab hoặc trang | Chức năng |
|---|---|
| **Lớp của em** | Đăng nhập bằng mã; bài được giao, hạn nộp, điểm, phần chữa của thầy cô; tài nguyên và bài học từ các tiết đã dạy; luyện theo chỗ yếu và ôn cách quãng |
| **Học theo SGK** | 215 mục theo mục lục SGK Kết nối tri thức lớp 10–12: 133 mô phỏng, 82 bài thực hành. Viết dự đoán mới mở thí nghiệm, sau đó viết kết quả của chính em; lưu vào vở để giáo viên đọc |
| **Gia sư** | Giải từng bước, bước sau khóa tới khi xong bước trước; chặn dán; bàn phím toán; dụng cụ trực quan để tự tìm lỗi; kiểm tra hiểu bài bằng nói, chữ hoặc sắp xếp ý |
| **Tự học** | Bài học trò chuyện dựng từ nội dung bảng của lớp, luyện tập và theo dõi tiến độ |
| **Vở ghi** | Ghi chú và công thức của tiết |
| `/a/<mã>` | Làm bài được giao: trả lời trên máy hoặc chụp vở, xác nhận chữ máy đọc được rồi nộp; mất mạng thì bài chờ gửi lại |
| `/r/<mã>` | Xem lại cả tiết từ QR cuối giờ, không cần đăng nhập |
| `/parent/<mã bí mật>` | Báo cáo tuần cho phụ huynh, viết bằng lời đơn giản, chỉ so con với chính con tuần trước |

Câu luyện tập không lấy từ đề kiểm tra hoặc lượt giao còn mở của lớp để tránh lộ đề.

---

## 9. AI Engine

FastAPI, lưu SQLite và thư mục ảnh. Danh sách đầy đủ, kèm tham số: mở `http://localhost:8000/docs`.

| Nhóm | Đường dẫn chính | Việc |
|---|---|---|
| Bảng | `/api/v1/canvas/*` | `compile-lasso`, `recognize-ink`, `ask-board`, `grade-steps`, `similar-problems`, `lesson-notes`, cài khóa AI |
| Giọng nói | `/api/v1/stt/status`, WS `/ws/stt` | Nhận giọng nói dự phòng; bảng dùng bộ nhận giọng có sẵn của Chrome trước, không cần khóa |
| Viết lại lời nói | `/api/v1/canvas/voice-rephrase` | Câu bảng chưa hiểu → lệnh quen thuộc theo mô hình hoặc hình đang mở |
| Phòng học | `/api/v1/rooms`, WS `/ws/rooms/{room_id}` | Đồng bộ mô hình, quyền điều khiển, bình chọn, nộp bài |
| Trang quản lý | `/api/v1/console/*` | Tài khoản, lớp, bài soạn, tiết, mã vào bảng |
| Ghép bảng | `/api/v1/board/*` | Mở khóa, ghép, ảnh chụp trạng thái, giáo án, gói tiết |
| Hub | `/api/v1/hub/*` | Học sinh, giáo án, bài tập, lượt giao, bài nộp, thư viện, sổ điểm, luyện tập, vở ghi, chỉ số, phụ huynh, quyền riêng tư, kho mô hình |
| Học sinh | `/api/v1/student/*`, `/api/v1/companion/*` | Bài học từ tiết, gia sư, chấm bước, xem lại tiết |
| Hệ thống | `/health`, `/health/ready`, `/ping`, `/api/v1/plot` | Tình trạng máy chủ, đồ thị SVG |

**Cách chấm và gợi ý**

1. Máy kiểm trước: SymPy cho đại số, đếm nguyên tử cho phương trình hóa học.
2. Khớp mẫu câu gợi mở có sẵn. Mặc định so theo từ khóa; ChromaDB chỉ dùng khi bật `ENABLE_HEAVY_LOCAL_MODELS`.
3. Gọi AI khi hai bước trên chưa đủ: bể khóa Gemini trước, OpenRouter dự phòng, tự đổi khóa khi hết lượt. Hết cách thì báo rõ là chưa có AI, không bịa nội dung.

**Theo dõi việc học:** kết quả bài làm cập nhật mức nắm từng kiến thức (Bayesian Knowledge Tracing), dùng cho phiếu luyện, chỉ số lớp và báo cáo phụ huynh.

**Bảo vệ dữ liệu**

- Ở production, gửi bài làm cho AI mặc định **tắt**; giáo viên bật theo lớp sau khi có đồng ý. Không gửi tên học sinh cho AI.
- Ảnh vở tự xóa sau 180 ngày (`PHOTO_RETENTION_DAYS`).
- Giáo viên chỉ thấy lớp của mình. Đáp án không gửi xuống bảng hay app học sinh trước khi được mở.
- Mã vào bảng chỉ lưu bản băm, giới hạn 5 lần sai trong 15 phút mỗi địa chỉ.
- Endpoint gọi AI có giới hạn tần suất; ghi khóa AI qua API bị tắt ở production.

---

## 10. Kiến trúc, mã nguồn, hợp đồng dữ liệu

```text
socratic-monorepo/
├── apps/
│   ├── teacher-board/        Next.js 14: bảng, /lab, /khung, /xem, /join…
│   │   ├── public/models/    mô hình 3D (.glb) dựng bằng Blender
│   │   └── src/
│   │       ├── components/   bảng, thanh công cụ, phòng học, tài nguyên
│   │       ├── engines/      mô hình; families/ gồm khung mô hình và phòng thực hành
│   │       ├── hooks/        nhật ký bảng, kết nối phòng học
│   │       └── utils/        nhận dạng, hình học, presets, formulas, chemReact, voice, lab
│   ├── teacher-console/      Next.js 14: trang quản lý
│   └── student-app/          Next.js 14: học sinh, phụ huynh
├── packages/
│   ├── types/                hợp đồng dữ liệu dùng chung (TypeScript + Zod)
│   └── ui/                   thành phần giao diện dùng chung
├── services/
│   ├── ai-engine/            FastAPI: routers, hub, llm, symbolic, cache, store
│   └── api-gateway/          Express + Socket.IO, mới là khung
├── tools/                    dựng mô hình 3D, dữ liệu mẫu, quét lỗi giao diện
├── docs/ux-board/            nhật ký rà trải nghiệm từng tính năng của bảng
└── e2e/                      kiểm thử xuyên ứng dụng
```

**Công nghệ:** Next.js 14, React 18, TypeScript, Tailwind, three.js, KaTeX, MediaPipe (nhận bàn tay); Python, FastAPI, SymPy, OpenCV, SQLite.

**Ranh giới:** ba app không nhập mã của nhau, chỉ trao đổi qua AI Engine và dùng chung `packages/types`. Đổi hợp đồng thì sửa type, schema, nơi dùng và `INTERFACES.md` trong cùng một lần.

Hợp đồng trung tâm là `SimulationBlueprint` (`packages/types/src/simulation.ts`), dữ liệu để bảng dựng một mô hình:

```json
{
  "engine": "PHYSICS",
  "templateId": "PHYS_PROJECTILE",
  "recognizedLatex": "y = x\\tan\\alpha - \\frac{g x^2}{2 v_0^2 \\cos^2\\alpha}",
  "parameters": [
    { "key": "v0", "label": "Vận tốc đầu (v₀)", "unit": "m/s", "defaultValue": 22, "min": 5, "max": 50, "step": 1 }
  ],
  "socraticQuestion": "Góc ném nào cho tầm xa lớn nhất? Vì sao?",
  "curriculumLevel": "THPT_STANDARD"
}
```

| Tài liệu | Nội dung |
|---|---|
| [`.ai/ARCHITECTURE.md`](../.ai/ARCHITECTURE.md) | Ranh giới module, quy tắc phụ thuộc |
| [`.ai/INTERFACES.md`](../.ai/INTERFACES.md) | Hợp đồng dữ liệu và API |
| [`.ai/HANDOFF.md`](../.ai/HANDOFF.md) | Nhật ký thay đổi, việc còn dở |
| [`DEPLOY.md`](DEPLOY.md) | Triển khai và xử lí sự cố |
| [`docs/ux-board/README.md`](docs/ux-board/README.md) | Rà từng tính năng của bảng |

---

## 11. Cấu hình, triển khai, kiểm thử

### Biến môi trường chính

| Nơi đặt | Biến | Ý nghĩa |
|---|---|---|
| Ba app | `BACKEND_URL`, `NEXT_PUBLIC_BACKEND_URL` | Địa chỉ AI Engine |
| Bảng | `STUDENT_ZONE_URL`, `CONSOLE_ZONE_URL` | Gộp ba app vào một link |
| Bảng | `NEXT_PUBLIC_REQUIRE_TEACHER_CODE`, `NEXT_PUBLIC_DEMO_BOARD_CODE` | Tắt cổng mã; hiện nút dùng thử |
| AI Engine | `GEMINI_API_KEYS`, `OPENROUTER_API_KEYS`, `VISION_PROVIDER` | Khóa AI và thứ tự dùng |
| AI Engine | `STUDENT_CONTEXT_SECRET` | Khóa ký phiên, ít nhất 32 ký tự; **bắt buộc ở production** |
| AI Engine | `SOCRATIC_DB_PATH`, `STUDENT_CONTEXT_DB` | Nơi lưu dữ liệu bền |
| AI Engine | `ADMIN_TOKEN`, `CORS_ORIGINS`, `STUDENT_APP_URL`, `DEMO_BOARD_CODE` | Quản trị, nguồn được gọi, link giao bài, mã dùng thử |

Không đặt khóa AI trong biến `NEXT_PUBLIC_*`: giá trị đó lộ cho mọi người mở trang, và bản build trên Vercel sẽ dừng.

### Triển khai

Ba app chạy trên Vercel, AI Engine trên Render (`render.yaml`). Khi gộp một link, bảng ở `/`, phòng thực hành ở `/lab`, app học sinh ở `/app`, trang quản lý ở `/console`. Dùng thật cần gắn đĩa bền; gói miễn phí **mất dữ liệu** khi máy chủ khởi động lại. Từng bước: [`DEPLOY.md`](DEPLOY.md).

### Kiểm thử

```bash
npm test                                             # vitest: ba app, packages, e2e
cd apps/teacher-board && WALK=0/7 npx vitest run chalkWalk   # vẽ, đặt tay, kéo từng vật cầm (phần 0 đến 6)
cd services/ai-engine && python -m pytest tests -q   # AI Engine
npx tsc --noEmit -p apps/teacher-board               # kiểm tra kiểu, đổi tên app khi cần
```

---

## 12. Giới hạn và phần chưa kiểm chứng

**Chưa thử trong điều kiện thật**

- Khung cảm ứng: đã đo tín hiệu và viết thử trên khung thật; phần tay cầm vật, dải nút và khung chỉ đọc mới thử bằng tín hiệu giả lập.
- `/lab`: các thao tác mới chưa có người thật làm trước webcam; chưa đo độ mượt trên máy yếu, chưa xem bố cục trên điện thoại.
- Giọng đọc tiếng Việt cần giọng có sẵn trong trình duyệt hoặc Windows; chưa nghe thử trên máy có giọng này.
- Chưa có số đo chính thức về độ trễ, độ chính xác nhận dạng, chi phí AI trong lớp thật.

- Đọc đề bằng giọng nói: đã cho bộ nhận giọng của Chrome nghe đề đọc bằng giọng máy, chưa đọc qua micro thật trong lớp ồn.

**Giới hạn hiện tại**

- Khung cảm ứng: hai người cầm được hai vật cùng lúc (tay cách nhau từ khoảng một phần mười bề ngang bảng); mới thử bằng tín hiệu giả lập. Mô hình 3D nhận một tay mỗi lúc.
- Với đề yêu cầu vẽ công thức cấu tạo, sơ đồ phả hệ hay lưới thức ăn, chính mô hình là hình cần vẽ, nên chỉ nên mở sau khi học sinh đã tự vẽ.
- Đọc chữ viết tay khó, hỏi đáp và soạn nháp phụ thuộc khóa AI còn hạn mức.
- Mô hình phục vụ dạy học, có giả định đơn giản hóa; không thay phần mềm mô phỏng chuyên ngành hay huấn luyện y khoa.
- Phòng học trực tiếp giữ trong bộ nhớ một tiến trình: mất khi máy chủ khởi động lại, chưa chạy nhiều máy chủ. Giới hạn cài đặt là 300 phòng, 120 học sinh mỗi phòng, chưa thử tải.
- Chưa có chế độ cài đặt ngoại tuyến: phải có mạng để mở trang lần đầu.
- `api-gateway` và `docker-compose.yml` chưa dùng được: gateway chỉ trả dữ liệu mẫu, hai dịch vụ chưa có Dockerfile, chưa có gì nối vào PostgreSQL. Bản đang chạy không cần chúng.
- Kho bài tập còn mỏng (184 câu cho 12 cuốn), nên cần giáo viên duyệt và bổ sung.
