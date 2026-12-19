# Càng dùng càng tốt: thiết kế các vòng quay sử dụng

*Bản ý tưởng, 2026-12-19. Đi cùng [TU_THEM_MO_HINH_TRUC_QUAN.md](TU_THEM_MO_HINH_TRUC_QUAN.md) và [AGENT_DUNG_MO_HINH.md](AGENT_DUNG_MO_HINH.md).*

## 1. Nguyên tắc

"Càng nhiều người dùng càng tốt" **không tự xảy ra** chỉ vì gom nhiều dữ liệu. Nhiều nhà phân tích cảnh báo:

- dữ liệu càng nhiều thì mỗi phần thêm vào càng ít giá trị, còn chi phí làm sạch lại tăng;
- chỉ có "hiệu ứng quy mô" chứ chưa chắc là hiệu ứng mạng thật ([a16z – The Empty Promise of Data Moats](https://a16z.com/the-empty-promise-of-data-moats/), [V7 – data moats](https://www.v7labs.com/blog/data-moats-a-guide)).

Vì vậy mỗi vòng quay dưới đây phải trả lời được bốn câu:

1. **Tín hiệu gì** sinh ra tự nhiên khi giáo viên làm việc (không bắt họ làm thêm)?
2. Tín hiệu đó **sửa cái gì cụ thể** trong sản phẩm?
3. **Ai** biến tín hiệu thành cải tiến: tự động, agent, hay người duyệt?
4. **Đo** thế nào để biết nó thật sự tốt lên?

Ưu tiên vòng quay mà **người dùng sau được lợi trực tiếp từ việc người dùng trước làm**: mô hình, sửa lỗi, đề, bài giảng do người khác tạo. Đó là hiệu ứng mạng thật, khó bị sao chép hơn "có nhiều dữ liệu".

## 2. Hiện trạng: sản phẩm đang làm rơi tín hiệu

Bảng đã *nhận ra* lúc mình thất bại, nhưng không ghi lại gì để học:

| Chỗ thất bại trên bảng | Hiện nay | Bỏ phí |
|---|---|---|
| "Chưa nhận ra hình trong vùng khoanh…" (`handleDrawSelection`) | Chỉ hiện lỗi | Đề / nét vẽ mà bộ đọc hình học chưa hiểu |
| "Chưa hiểu yêu cầu này…" (thêm yêu cầu vào hình) | Chỉ hiện lỗi | Câu yêu cầu dựng hình mới |
| `scene.ignored` (phần đề không vẽ được) | Hiện "Đã vẽ hình; …" | Đúng mệnh đề còn thiếu trong bộ đọc |
| Nút **Sửa chữ** (AI / bộ đọc tay đọc sai) | Sửa rồi thôi | Cặp (nét, chữ đúng): dữ liệu vàng cho nhận dạng chữ viết |
| Gõ hoặc viết tên mô phỏng không khớp preset nào | Rơi về AI hoặc báo không có | Danh sách mô hình còn thiếu, xếp theo nhu cầu thật |
| Giáo viên mở mô phỏng rồi tắt ngay, hoặc chọn mô phỏng khác | Không ghi | Định tuyến sai |
| Giáo viên sửa tay hình dựng (kéo đỉnh, đổi nhãn) | Không ghi | Bố cục mặc định chưa đẹp hoặc chưa đúng |

Hạ tầng ghi sự kiện đã có một phần: `hub/pilot.py` (`record`, `feedback`, `report`) cho thử nghiệm với giáo viên, `learning_events` và mastery cho học sinh. **Chưa có** luồng sự kiện chất lượng của bảng.

## 3. Bảy vòng quay đề xuất

### V1. Đề hình học không hiểu → bộ đọc hình học tốt lên

- **Tín hiệu:** đề làm `parseRichestGeometry` trả null, phần `ignored`, câu "Chưa hiểu yêu cầu", và hình giáo viên phải sửa tay nhiều sau khi dựng.
- **Biến thành cải tiến:**
  - Hằng tuần, agent gom nhóm các mẫu thất bại theo dạng câu (vd. "AH ⊥ BC tại H" viết kiểu mới).
  - Agent đề xuất bản vá cho `geometryProblem.ts` kèm ca kiểm mới.
  - Người duyệt bấm nhận.
  - Mỗi lỗi đã gặp thành **một dòng test vĩnh viễn**, giống `geoBasics.test.ts` (85 cách viết) của đợt H3.
- **Đo:** tỉ lệ đề vẽ được ngay lần đầu; số phần `ignored` trung bình.

### V2. Mỗi lần "Sửa chữ" → nhận dạng chữ viết tay tốt lên

- **Tín hiệu:** cặp (nét bút đã chuẩn hóa, chữ hoặc LaTeX đúng sau khi sửa). Kèm cái máy đã đọc sai.
- **Biến thành cải tiến:**
  1. **Ngay cho người đó:** học thói quen viết của từng giáo viên (vd. cô A viết "//" rất dựng, thầy B viết "1" có cờ). Bộ mẫu cá nhân trên máy, không cần server.
  2. **Cho mọi người:** những lỗi lặp lại ở nhiều giáo viên thì thêm mẫu vào `inkGlyphs.json` hoặc thêm luật như `slashPair` (đợt H5); và làm ví dụ few-shot trong lời nhắc của AI đọc chữ.
- **Đo:** tỉ lệ phải bấm Sửa chữ trên 100 lần nhận dạng; các cặp nhầm hay gặp nhất ("//"→"11", "z"→"2"…).

### V3. Yêu cầu không có mô hình → kho mô hình lớn lên đúng chỗ cần

- **Tín hiệu:** câu gõ hoặc viết không khớp preset (đã bỏ tên học sinh), kèm môn và lớp.
- **Biến thành cải tiến:**
  - Bảng xếp hạng "mô hình được hỏi nhiều mà chưa có".
  - Agent dựng mô hình (tài liệu AGENT) ưu tiên từ đầu bảng.
  - Bản được duyệt thành preset hoặc mô hình chung, và **từ đó ai hỏi câu đó cũng có ngay**.
- **Đo:** tỉ lệ yêu cầu khớp được mô hình; thời gian từ lúc một nhu cầu xuất hiện tới lúc có mô hình.

### V4. Hành vi sau khi mở → định tuyến chính xác hơn

- **Tín hiệu ngầm:**
  - mở rồi tắt dưới 5 giây;
  - chọn chip khác;
  - "Không phải cái này";
  - ở lại lâu và kéo thanh trượt (tín hiệu tốt).
- **Biến thành cải tiến:**
  - Thêm từ khóa hoặc câu mẫu cho preset (mỗi câu mẫu đã có test tự động trong `guideExamples`).
  - Khi đủ dữ liệu: một bộ xếp hạng nhẹ học từ lượt chọn, đứng sau các regex hiện có. Regex vẫn là "luật cứng" đã kiểm, bộ xếp hạng chỉ sắp thứ tự gợi ý.
- **Đo:** tỉ lệ "mở đúng ngay lần đầu" (không đổi sang mô hình khác trong 30 giây).

### V5. Giáo viên tạo và tùy biến → người sau dùng lại (hiệu ứng mạng thật)

- **Tín hiệu:** mô hình người dùng tạo, bản "của tôi" tùy biến từ preset, đề, phiếu, kịch bản tiết dạy.
- **Biến thành cải tiến:**
  - Kho chung theo môn và bài SGK.
  - Xếp hạng theo **số giáo viên khác đã dùng trong lớp thật** (khó gian lận hơn lượt thích).
  - "Nhân bản & sửa" giữ cây nguồn gốc, ghi công người tạo.
  - Bản tùy biến được nhiều người dùng trở thành mặc định mới của preset gốc. Ví dụ: 30 giáo viên cùng đặt giá trị đầu của b = 0,1 thì đổi giá trị đầu.
- **Đo:** tỉ lệ tiết dạy dùng ít nhất một nội dung do *giáo viên khác* tạo; số lần dùng lại trung bình mỗi mô hình.

### V6. Dữ liệu học của học sinh → mô hình và câu hỏi Socratic dạy tốt hơn

- **Tín hiệu:** đã có `learning_events`, mastery (BKT), câu trả lời trước và sau khi dùng mô phỏng, câu dự đoán sai phổ biến.
- **Biến thành cải tiến:**
  - Với mỗi mô hình: "em dự đoán gì trước khi kéo" sai nhiều nhất ở đâu.
  - Từ đó viết lại câu hỏi Socratic, thêm "Em sẽ thấy" nhắm đúng hiểu lầm.
  - Gợi ý cho giáo viên: "lớp như lớp em hay nhầm X, mô hình này giúp".
- **Đo:** mức tăng mastery của kĩ năng liên quan sau khi dùng mô hình, so với lớp không dùng. Đây là chỉ số "sản phẩm tốt lên" quan trọng nhất về giáo dục.

### V7. Agent dựng mô hình tự giỏi lên

- **Tín hiệu:**
  - phiếu yêu cầu;
  - số vòng tự sửa;
  - lỗi kiểm hay gặp;
  - chỗ giáo viên "sửa bằng lời" sau khi giao;
  - bản giáo viên chấp nhận và bản bị bỏ.
- **Biến thành cải tiến:**
  - Bộ phận 3D đạt chất lượng thành hàm kit mới (thư viện kĩ năng kiểu SceneCraft ([arXiv 2403.01248](https://arxiv.org/html/2403.01248v1))).
  - Bản được chấp nhận thành ví dụ few-shot.
  - Lỗi lặp lại thành một phép kiểm tự động mới.
- **Đo:** % phiếu đạt tiêu chí ≤ 3 vòng; thời gian trung vị; tỉ lệ giáo viên giữ bản AI dựng.

## 4. Cơ chế chung cho cả bảy vòng

```
Bảng / console / app HS
   │  sự kiện chất lượng (nhỏ, đã ẩn danh, có đồng ý)
   ▼
hub: quality_events ──► gom nhóm hằng ngày / tuần ──► "hộp việc cải tiến"
   (kiểu, nội dung đã làm sạch,        │                 ├─ tự động: thêm câu mẫu, mẫu nét cá nhân, đổi giá trị đầu
    phiên bản, môn, lớp; KHÔNG tên HS) │                 ├─ agent: đề xuất bản vá + test mới
                                       │                 └─ người duyệt: nhận / bỏ
                                       ▼
                          bảng chỉ số "càng dùng càng tốt" (mục 6)
```

- **Mỗi cải tiến đi kèm test.** Lỗi đã sửa thì không quay lại. Bộ test lớn dần theo mức sử dụng; đây là tài sản khó sao chép nhất.
- **Đóng vòng với người dùng:** báo cho giáo viên "Đề em viết hôm thứ Ba giờ đã vẽ được" hoặc "Mô hình em đề nghị đã có". Người dùng thấy đóng góp của mình có tác dụng thì đóng góp nhiều hơn. Đây là một vòng quay riêng về tâm lí.
- **Cờ phiên bản:** mỗi sự kiện ghi phiên bản bảng, để so trước và sau một cải tiến.

## 5. Quyền riêng tư và lòng tin (bắt buộc, không phải tùy chọn)

- Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 và Nghị định 356/2025 có hiệu lực từ 01/01/2026 ([FPF](https://fpf.org/wp-content/uploads/2026/01/January-2026-FPF-Issue-Brief-Making-Sense-of-Vietnams-Latest-Data-Protection-and-Governance-Regime-1.pdf), [PwC](https://www.pwc.com/vn/en/publications/legal-news-brief/250811-personal-data-protection-law.html)). Cần mục đích rõ, đồng ý, và quyền rút lại.
- **Giáo viên bật hoặc tắt** "Góp dữ liệu để cải thiện" ở Cài đặt (P1 đã có màn hình đồng ý và ẩn tên, nên dùng lại). Mặc định chỉ góp *sự kiện chất lượng ẩn danh*. Nét bút và nội dung đề chỉ góp khi bật.
- **Không bao giờ** gửi tên học sinh, ảnh vở có tên, hay dữ liệu học sinh lên AI hoặc kho chung. Câu gõ được lọc tên riêng trước khi lưu.
- Học thói quen chữ viết của từng giáo viên (V2) **lưu trên máy** của họ; chỉ mẫu lỗi chung, đã gộp mới lên server.
- Dữ liệu học sinh (V6) chỉ dùng ở dạng **tổng hợp theo lớp hoặc theo mô hình**, ngưỡng tối thiểu (vd. ≥ 10 học sinh) mới hiển thị.
- Công khai một trang "Dữ liệu của bạn giúp sản phẩm thế nào", kèm số liệu thật.

## 6. Bảng chỉ số "càng dùng càng tốt"

Theo dõi theo tuần, tách theo phiên bản:

| Chỉ số | Vòng |
|---|---|
| % đề hình học vẽ được ngay lần đầu | V1 |
| Lần bấm Sửa chữ / 100 lần nhận dạng | V2 |
| % yêu cầu khớp được mô hình | V3 |
| % "mở đúng ngay lần đầu" | V4 |
| % tiết dùng nội dung của giáo viên khác | V5 |
| Mức tăng mastery sau khi dùng mô hình | V6 |
| % phiếu agent đạt ≤ 3 vòng; thời gian trung vị | V7 |
| Số test hồi quy (tăng dần) và số lỗi "đã sửa lại tái xuất hiện" (phải = 0) | Tất cả |

Một vòng quay chỉ được coi là **đang quay** khi chỉ số của nó tốt lên theo số người dùng, không chỉ theo thời gian.

## 7. Thứ tự làm

| Đợt | Nội dung | Vì sao trước |
|---|---|---|
| Q1 (1 tuần) | `quality_events` ở hub + ghi 4 chỗ thất bại của bảng (mục 2) + công tắc đồng ý + trang chỉ số đơn giản | Rẻ, mở mắt ngay, chưa cần AI |
| Q2 (1–2 tuần) | V2 cá nhân (mẫu nét trên máy) + V4 câu mẫu / từ khóa từ hành vi | Giáo viên thấy tốt lên ngay trong vài ngày |
| Q3 (2 tuần) | V1 + V3: "hộp việc cải tiến" + agent đề xuất bản vá kèm test, người duyệt | Biến lỗi thật thành test vĩnh viễn |
| Q4 | V5 kho chung + V7 (sau khi có module tự thêm mô hình và agent) | Hiệu ứng mạng thật giữa giáo viên |
| Q5 | V6 khi đủ dữ liệu học sinh tổng hợp | Cần quy mô và ngưỡng riêng tư |

## 8. Cần anh/chị quyết

1. Mặc định **"Góp dữ liệu" bật hay tắt** (chỉ phần ẩn danh), khi giáo viên mới đăng kí?
2. Ai là **người duyệt** hộp việc cải tiến: anh/chị, hay một nhóm giáo viên nòng cốt (có thể trả công hoặc ghi công)?
3. Có muốn **ghi công công khai** người đóng góp (tên trên mô hình, bảng vinh danh) để kích thích V5 không?

## 9. Nguồn

- [a16z – The Empty Promise of Data Moats](https://a16z.com/the-empty-promise-of-data-moats/) · [V7 Labs – data moats](https://www.v7labs.com/blog/data-moats-a-guide) · [Platforms – The data moats fallacy](https://platforms.substack.com/p/the-data-moats-fallacy)
- [SceneCraft (thư viện kĩ năng tự lớn dần)](https://arxiv.org/html/2403.01248v1)
- [FPF – Vietnam data protection regime 01/2026](https://fpf.org/wp-content/uploads/2026/01/January-2026-FPF-Issue-Brief-Making-Sense-of-Vietnams-Latest-Data-Protection-and-Governance-Regime-1.pdf) · [PwC – Luật BVDLCN](https://www.pwc.com/vn/en/publications/legal-news-brief/250811-personal-data-protection-law.html)
