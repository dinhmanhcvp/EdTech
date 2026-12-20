# Đánh giá UX bảng tương tác theo từng tính năng

Cách làm: đóng vai giáo viên dùng thật từng tính năng trên trang bảng (`apps/teacher-board`, cổng 3001) ở khung 1920×1080 —
thao tác bằng chuột, chạm một ngón và chạm rộng (giả lập lòng bàn tay) qua CDP, chụp màn hình từng bước. Mỗi tính năng:
kịch bản dùng thử → quan sát → đã sửa (kèm test) → đề xuất phát triển. Làm và commit lần lượt từng tính năng.

---

## B01. Bút viết

**Kịch bản**: viết "y = x² + 1" bằng nét mặc định; chạm lại nút Bút để mở bảng màu, chọn đỏ + Đậm; viết "x = 2"; gạch chân nhanh
một nét dài; viết sát dải công cụ dưới; viết số 1 bằng một ngón tay; tì lòng bàn tay (vùng chạm 60 px) lên bảng.

**Quan sát**
1. Tì lòng bàn tay khi viết bằng ngón **vẫn vẽ ra nét**: chống tì tay chỉ hoạt động sau khi đã dùng bút cảm ứng, mà đa số bảng
   hồng ngoại ở trường chỉ có ngón.
2. Chạm ra ngoài để đóng bảng màu **để lại một chấm mực** trên bảng.
3. Chọn màu, chọn độ dày xong bảng chọn vẫn mở, phải chạm thêm một lần.
4. Độ dày mặc định 3,5 không trùng nút nào (Thanh 2,5 / Vừa 5 / Đậm 9) nên bảng chọn không tô nút nào; nét mảnh, nhìn từ cuối
   lớp trên bảng 75–86" khó đọc.
5. Nút "AI" nổi nằm **giữa vùng viết** (nét gạch chân chạy xuyên qua). Nguyên nhân: vị trí tính lúc dựng trang trên máy chủ (màn
   giả 1200×675), React giữ nguyên khi chạy trên bảng thật (cảnh báo hydration ở console).

**Đã sửa**
- `isPalmContact` (`SmartboardCanvas.tsx`): chạm cảm ứng rộng hơn 44 px (lòng / cạnh bàn tay) không vẽ; bảng không báo kích
  thước chạm (0–1 px) vẫn coi là ngón.
- Bảng chọn của dải công cụ đóng bằng sự kiện ở pha bắt và chặn cú chạm đó: chạm ra ngoài chỉ để đóng, không vẽ.
- Chọn độ dày thì bảng chọn tự đóng (chọn màu vẫn để mở để chọn tiếp độ dày).
- Độ dày mặc định = "Vừa" (5).
- Nút AI đo cửa sổ sau khi gắn: nằm đúng góc phải dưới, không che vùng viết.
- Test: `src/__tests__/uxPen.test.tsx`.

**Đề xuất phát triển**
- Bút theo người: bảng nhận diện bút (`pointerType=pen`) thì nhớ màu/độ dày riêng cho bút và cho ngón (ngón mặc định to hơn).
- Thanh màu nhanh 3 màu cố định (đen/xanh/đỏ) ngay trên dải công cụ — giáo viên đổi màu nhiều lần mỗi tiết, mở bảng chọn tốn 2 chạm.
- Độ dày theo thu phóng: khi phóng to bảng, nét giữ độ dày nhìn thấy trên màn hình (hiện nét to theo tỉ lệ).
- Hiệu chỉnh vùng chạm theo từng bảng (ngưỡng lòng bàn tay 44 px là mặc định; thêm thanh trượt trong Menu cho bảng có điểm chạm to).
- Chế độ "viết đẹp": làm mượt nét (đã có) + tự căn thẳng hàng chữ viết lệch khi giáo viên đứng nghiêng.

---

## B02. Bút dạ quang

**Kịch bản**: viết "y = x² + 1", chọn Dạ quang, tô qua nửa dòng (chụp lúc đang tô và sau khi nhả), tô đè lần hai, rồi khoanh vùng
dòng chữ như khi chuẩn bị bấm Trực quan / Chấm bài.

**Quan sát**
1. Vệt tô **phủ lên** chữ (vẽ sau, làm đục nét mực) thay vì nằm dưới như bút dạ thật.
2. Lúc đang tô là vàng nhạt đầu vuông, nhả tay thành vàng đậm đầu tròn — giáo viên thấy vệt "đổi màu".
3. Nghiêm trọng: khoanh vùng thì **vệt tô bị tính là chữ viết**: nhãn "12 nét" (10 nét chữ + 2 vệt), vùng chọn tô xanh đặc che
   hết chữ, máy đọc "y = x² + 1" thành "tix …1". Tô đánh dấu rồi bấm Trực quan / Chuyển LaTeX / Chấm bài sẽ ra kết quả sai.
4. Chỉ có một màu vàng, không chỉnh độ rộng.

**Đã sửa**
- Nét dạ quang có cờ `highlight` (`Stroke`); `isHighlight` nhận cả bản lưu cũ theo màu.
- Vẽ hai lượt: dạ quang trước (dưới mực), rồi mực. Vệt đang tô dùng đúng màu/nét như lúc nhả, chế độ trộn `multiply`.
- `sourceStrokes` (đầu vào chung của nhận dạng, chuyển LaTeX, chấm bài, trực quan, vẽ hình) bỏ nét dạ quang; nhãn số nét và
  đĩa AI đếm đúng chữ; phân loại ý định vùng khoanh không nhìn vệt tô. Vệt tô được chọn hiện xanh nhạt trong suốt, không che chữ.
- Test: `src/__tests__/uxHighlight.test.ts`.

**Đề xuất phát triển**
- 3 màu dạ quang (vàng / xanh lá / hồng) để phân loại: "ý chính", "lỗi hay gặp", "cần nhớ"; nhãn màu xuất ra Smart Notes cho học sinh.
- Dạ quang "thẳng": giữ nguyên hàng ngang khi tô qua một dòng (tự nắn thẳng nếu nét gần ngang), như thước.
- Dạ quang tự mờ (chế độ "laser"): vệt biến mất sau vài giây — để chỉ cho cả lớp nhìn mà không làm bẩn bảng.
- Khi chiếu trang tài nguyên (slide/đề), dạ quang tô lên trang và lưu theo trang để buổi sau mở lại vẫn còn.

---

## B03. Tẩy

**Kịch bản**: viết 4 dòng; chọn Tẩy rồi dùng ngón tay rê qua chữ x (tẩy tròn mặc định); chạm lại Tẩy, chọn "Lau bảng" + "Lớn",
lau một dải qua dòng 2; "Theo nét" chạm vào chữ y dòng 3; "Kéo vùng" kéo khung qua dòng 4; Ctrl+Z một lần. Lặp lại bằng chuột.

**Quan sát**
1. **Cú tẩy đầu tiên sau khi chọn Tẩy không xóa gì** (cả chuột lẫn ngón): nút Tẩy tự mở bảng kiểu/cỡ ngay lần chạm đầu (khác nút
   Bút), và cú chạm lên bảng chỉ để đóng bảng chọn. Lỗi lộ rõ hơn sau sửa đổi B01 (chạm ra ngoài không vẽ). Giáo viên tưởng tẩy hỏng.
2. Chọn kiểu/cỡ xong bảng chọn vẫn mở — lại mất một cú chạm.
3. Tẩy bằng ngón: vòng tẩy chỉ hiện khi rê chuột; nhấc ngón thì vòng tròn nằm lại trên bảng.
4. Bốn kiểu tẩy, Ctrl+Z lấy lại đều đúng; tẩy tròn cắt đúng phần nét trong vòng (phần còn lại giữ nguyên).

**Đã sửa**
- Nút Tẩy như nút Bút: chạm lần đầu là tẩy ngay; chạm lần nữa mới mở kiểu/cỡ. Chọn cỡ thì bảng chọn đóng.
- Nhấc ngón là bỏ vòng tẩy.
- Test: thêm vào `src/__tests__/uxPen.test.tsx`.

**Đề xuất phát triển**
- Tẩy bằng lòng bàn tay có chủ đích: áp cả bàn tay và **giữ yên ~0,4 s** rồi lau (phân biệt với tì tay lúc viết — B01 đang bỏ qua
  chạm rộng). Đây là thói quen lau bảng phấn, giáo viên không phải đổi công cụ.
- Hiển thị kiểu tẩy đang chọn ngay trên nút (Tròn / Lau / Nét / Vùng) như chấm màu của nút Bút.
- Tẩy thông minh theo dòng: chạm hai lần vào một dòng chữ → xóa cả dòng (gom nét theo hàng).
- Nhắc "Hoàn tác" ngay sau một lần tẩy lớn (lau nhiều hơn N nét): nút nổi 4 giây "Lỡ tay? Lấy lại".

---

## B04. Hoàn tác / làm lại, xóa bảng, tua lại

**Kịch bản**: viết 25 nét, bấm Hoàn tác tới khi nút tắt, bấm Làm lại tới hết; bấm Xóa (nút cạnh Nền); mở "Tua lại", phát và kéo thanh
thời gian; lặp lại với chuỗi viết → hoàn tác 2 → xóa → lấy lại.

**Quan sát**
1. Hoàn tác chỉ lùi được **21 bước** (viết 25 nét, hoàn tác hết vẫn còn 4 nét). Một tiết viết hàng trăm nét.
2. Bấm Xóa là sạch bảng, **không có báo hay lối lấy lại** ngay đó (dù Hoàn tác lấy lại được) — nút Xóa sát nút Nền, dễ chạm nhầm.
3. Nút "Tua lại · 160": 160 là số sự kiện ghi nội bộ, vô nghĩa với giáo viên.
4. Thanh tua lại nằm **dưới dải công cụ** (phần giữa bị che, không kéo được), đầu phải bị nút AI đè, và sau khi dời lên thì đè cột nút bên trái.
5. Phát lại mở đầu bằng **khoảng bảng trắng dài** (lúc chưa viết) và giữ nguyên mọi lúc giáo viên dừng giảng → xem lại mất thời gian,
   tưởng là hỏng.

**Đã sửa**
- `UNDO_DEPTH = 200` bước (mảng nét bất biến nên mỗi bước chỉ giữ tham chiếu).
- Xóa bảng hiện "Đã xóa bảng (N nét) · Lấy lại" 6 giây phía trên dải công cụ.
- Nút đổi thành "Tua lại bài giảng"; thanh tua lại nằm trên dải công cụ, chừa cột nút trái và nút AI.
- `compactJournal`: bản xem lại bỏ đoạn trắng đầu, rút khoảng nghỉ > 1,5 s về 1,5 s (nhịp trong một nét giữ nguyên).
- Test: `src/__tests__/uxUndo.test.ts`; cập nhật kỳ vọng nhãn nút ở `boardJournalWiring.test.tsx`.

**Đề xuất phát triển**
- Hoàn tác theo "đoạn": giữ nút Hoàn tác để lùi cả một cụm nét viết liền nhau (một dòng / một công thức) thay vì từng nét.
- Tua lại có mốc chương: mỗi lần Xóa bảng / sang trang / mở mô phỏng là một mốc bấm nhảy tới; xuất mốc cho học sinh xem lại ở app.
- Hiện trước ảnh nhỏ của từng mốc khi rê trên thanh thời gian (như YouTube).
- Thùng rác bảng: các bảng đã xóa trong tiết vào danh sách "Bảng đã xóa hôm nay", mở lại một bảng cũ thành trang mới.

---

## B05. Chèn chữ

**Kịch bản**: chọn Chữ, gõ 6 dòng tiêu biểu của một tiết: tiêu đề tiếng Việt, "F = m.a", câu dài thuần chữ, phương trình bậc hai,
"Ghi nhớ: v = v0 + at (m/s)", và dán nguyên một đề hình học dài; chạm lại vào dòng đầu để thử sửa; quay về Bút.

**Quan sát**
1. Chữ ngắn hiện phông có chân kiểu LaTeX, chữ dài hiện phông không chân → hai kiểu chữ trên cùng bảng.
2. Câu lẫn công thức bị coi cả câu là công thức: "Ghi nhớ :" giãn như quan hệ toán, "v0" không thành v₀, "(m/s)" in nghiêng như biến,
   các phần cách nhau quá rộng.
3. Mỗi khối chữ luôn có thanh kéo/sửa/xóa mờ phía trên (biểu tượng 12 px): học sinh nhìn thấy trên mọi dòng, và quá nhỏ để chạm trên bảng.
4. Chạm vào chữ đã gõ không sửa được (mở ô mới); phải nhắm vào nút bút chì nhỏ.
5. Dán đề hình học dài: bảng tự vẽ hình bên cạnh (tốt) nhưng hình tràn xuống dưới dải công cụ, nhãn "AI đã nhận ra" đè tên hình
   (ghi vào B14 Vẽ hình từ chữ).

**Đã sửa**
- Chữ thường (không có dấu hiệu công thức) hiện cùng phông với chữ dài.
- `typedToLatex`: chỉ số dưới cho đại lượng gõ liền số (v0, t1 — trừ phương trình hóa học), đơn vị trong ngoặc giữ chữ đứng,
  "nhãn:" là chữ, khoảng trắng cố định chỉ cạnh chữ (giữa các phần công thức để toán tự giãn). Trong lúc sửa đã bắt được và
  sửa một lỗi tự gây ra (hai lượt thay khoảng trắng sinh `\\` làm vỡ dòng).
- Thanh kéo/sửa/xóa chỉ hiện khi khối đang được chọn hoặc đang cầm công cụ Chọn/Chữ, nút to gấp đôi (chạm được bằng ngón).
- Test: `src/__tests__/uxText.test.ts`.

**Đề xuất phát triển**
- Chạm hai lần vào khối chữ để sửa ngay tại chỗ (không qua nút bút chì).
- Cỡ chữ 3 nấc (Tiêu đề / Thường / Chú thích) và căn theo dòng kẻ của nền ô vuông.
- Bàn phím trên bảng có hàng phím toán (², ₀, √, π, →, ⇌, °) — đa số bảng không có bàn phím rời và bàn phím ảo của hệ điều hành thiếu ký hiệu.
- Gõ bằng giọng nói vào ô chữ (đọc "vê bằng vê không cộng a tê" → v = v₀ + at), nối với B13.

## B06. Hình vẽ (công cụ Hình) + Trực quan hình học tự động

**Kịch bản**: mở Hình, vẽ lần lượt 6 hình (tròn, đoạn thẳng, mũi tên, chữ nhật, vuông, tam giác); bật "Trực quan hình học",
cầm Bút vẽ tay một tam giác rồi một đường tròn, dừng tay chờ bảng tự thành hình; đọc mọi nhãn/chú thích như học sinh ngồi cuối lớp.

**Quan sát**
1. Đường tròn của công cụ Hình lộ rõ ~25 cạnh đa giác (điểm cách nhau r/4) — trên bảng 86" nhìn như hình đa giác.
   Đường tròn nắn từ nét tay (bộ nhận dạng cũ) cũng thô và hở một khe ở điểm cuối.
2. Trực quan hình học nhận đúng "Tam giác ABC", "Đường tròn tâm O" (tốt), nhưng nhãn "✦ AI đã nhận ra: Hình phẳng · …" nằm đè lên
   thanh tiêu đề của hình (che nút ✎ Dụng cụ, ⤢, ×); "Hình phẳng ·" là chữ thừa.
3. Mỗi lần bảng tự thành hình, đĩa AI lớn bung ra góc phải (mở sẵn tầng Vẽ hình) — đang vẽ liên tục thì bị bật lên lặp lại.
4. Chú thích dưới hình nét tay ghi "Hình dựng từ đề · mở dụng cụ vẽ…" — sai nguồn (không có đề nào), chữ máy đánh 10 px không xuống dòng,
   tràn sang chú thích của hình bên cạnh.
5. (Phát hiện khi chạy cả bộ test) Sau B02, đếm "đang chọn" bỏ qua khối chữ → khoanh một dòng chữ "vẽ đường tròn ngoại tiếp…" rồi bấm
   Vẽ hình không còn chạy. Đã sửa: chỉ bỏ nét dạ quang, khối chữ/công thức vẫn tính; nhãn vùng chọn ghi "2 nét · 1 mục".

**Đã sửa**
- `circleStrokePoints` và bộ nắn nét tròn: mỗi đoạn ≤ 2,5 px (48–720 điểm), khép kín.
- Nhãn nhận dạng nổi phía trên thanh tiêu đề; chỉ nêu loại khi là "Hình không gian".
- Chế độ Trực quan (`convertSketchToFigure(..., live=true)`) không mở hub AI; bấm "Vẽ hình" trong hub vẫn mở tầng dụng cụ như cũ.
- Hình từ nét tay mang cờ `geo.fromInk` → chú thích "Kéo đỉnh để chỉnh · ✎ Dụng cụ: thêm điểm, đoạn"; chú thích dùng phông thường 11 px,
  xuống dòng trong bề rộng hình.
- Test: `src/__tests__/uxShape.test.ts`; sửa kỳ vọng `recognitionChipExtend`, `marqueeSelect` (chạm lại nút Bút giờ mở bảng màu — B01).

**Đề xuất phát triển**
- Đường tròn kéo từ tâm: hiện chấm tâm + đoạn bán kính và số đo r khi kéo; giữ Shift/hai ngón để vẽ theo khung như các hình khác.
- Hình vừa vẽ bằng công cụ Hình cũng nên thành đối tượng hình học (kéo đỉnh, đặt tên đỉnh) thay vì chỉ là nét mực.
- Trực quan: tùy chọn "chỉ gợi ý" — hiện bóng mờ của hình nhận được, chạm để chấp nhận, bỏ qua thì giữ nét tay (thầy cô đôi khi muốn hình tay).
- Gom "Gợi ý đường phụ" và chú thích vào một hàng để hình chiếm ít chiều cao hơn khi bảng có nhiều hình.

## B07. Dựng hình tự do (bộ dụng cụ hình học)

**Kịch bản**: Hình → "Dựng hình tự do"; như giáo viên dạy bài "đường tròn ngoại tiếp": đặt 3 điểm (cả một điểm ngoài khung hình),
nối thành tam giác bằng Đa giác, dựng Tròn 3 điểm, kẻ Trung trực, đo góc và độ dài, rồi kéo một đỉnh cho cả lớp thấy hình đổi theo.

**Quan sát**
1. Trang dựng trắng vẫn hiện "✦ AI đã nhận ra: Dựng hình tự do" (không có gì để nhận ra), chú thích "Hình dựng từ đề", và nút
   "Gợi ý đường phụ" (không có đề để gợi ý).
2. Chọn một dụng cụ thì đĩa AI thu lại (đúng), nhưng chạm lên bảng để dùng dụng cụ làm đĩa quên tầng: muốn đổi sang dụng cụ khác phải
   AI → Vẽ hình → Dựng → nhóm → dụng cụ = 5 chạm mỗi lần. Một bài dựng hình cần 6–10 lần đổi dụng cụ.
3. Kết quả đo (∠NMP = 23.4°) chỉ hiện ở chip chữ 12 px trên đầu bảng, cách hình nửa màn hình, biến mất khi đổi dụng cụ — học sinh
   không thấy; kéo đỉnh thì số đo không cập nhật. Dấu chấm thập phân (23.4) khác sách giáo khoa (23,4).
4. Dụng cụ cứ cầm mãi; chỉ bỏ được bằng nút × nhỏ trên chip. Còn cầm dụng cụ Đo thì kéo đỉnh bị hiểu là chọn điểm.
5. Tốt: đặt điểm ngoài khung thì hình tự nới rộng; đường tròn ngoại tiếp, trung trực giữ ràng buộc khi kéo đỉnh.

**Đã sửa**
- Trang dựng trắng: không hiện chip nhận dạng, không có "Gợi ý đường phụ", chú thích "Dựng tự do · chạm AI → Dựng để chọn dụng cụ · Esc: thôi dụng cụ".
- Đang cầm dụng cụ dựng/đo: chạm bảng chỉ thu đĩa, giữ nguyên tầng → mở lại thấy ngay các dụng cụ cùng nhóm (1 chạm để đổi).
- Dụng cụ Độ dài / Góc ghim số đo lên hình (cung góc + số, số độ dài cạnh đoạn), chữ cam viền trắng 14 px, tính lại khi kéo đỉnh
  (kéo P trên đường tròn: 23,4° → 20,3° ngay trên hình); đo lại đúng thứ đó lần nữa thì gỡ ghim. Lưu trong `scene.measures` nên
  đi cùng hoàn tác, nhật ký, tải xuống. Góc hẹp tự đẩy số ra xa đỉnh.
- Esc đặt dụng cụ xuống.
- Test: `src/__tests__/uxConstruct.test.tsx`.

**Đề xuất phát triển**
- Thanh "dụng cụ gần đây" (3–4 nút) cạnh hình khi đang dựng — đổi dụng cụ không cần mở đĩa.
- Đặt tên điểm theo thứ tự A, B, C… cho trang trắng (hiện nhảy M, N, P vì A, B đã có sẵn) và cho phép đổi tên bằng chạm giữ.
- Ghim cả diện tích/chu vi và kiểm chứng tính chất ("∠BAC + ∠ABC + ∠BCA = 180°" luôn đúng khi kéo) — biến bảng thành phòng thí nghiệm hình học.
- Độ dài trên trang trắng nên theo đơn vị ô lưới (cm) thay vì "a" (chỉ có nghĩa khi đề cho cạnh a).
- Hoạt họa từng bước dựng (thước–compa) khi giảng lại, nối với Tua lại bài giảng (B04).

## B08. Khoanh vùng + di chuyển nét

**Kịch bản**: viết "y = x + 1" và vẽ một tam giác; cầm Chọn, khoanh vòng quanh phương trình, kéo nó xuống dưới, chạm ra ngoài,
kéo khung quanh tam giác, bấm Delete rồi Ctrl+Z — như giáo viên dọn bảng để lấy chỗ trình bày tiếp.

**Quan sát**
1. Khoanh tam giác ngay sau phương trình: thẻ vẫn hiện "y = x + 1" và nhãn "Công thức STEM 98%" — kết quả của vùng CŨ dính sang vùng mới.
2. Mỗi lần kéo vùng chọn đi là bảng đọc lại chữ, gọi AI lại và hiện lại băng lỗi đỏ.
3. Băng lỗi đỏ (7 giây, mỗi lần khoanh): "Máy chủ AI chưa có khóa Gemini/OpenRouter (đặt GEMINI_API_KEYS trong services/ai-engine/.env…)" —
   hướng dẫn cho lập trình viên, giáo viên không làm gì được.
4. Khung chọn giữ nguyên hình chữ nhật tay kéo (rộng hơn nét nhiều); đĩa AI đặt theo nét nên đè lên khung; khoanh trúng chỗ trống vẫn để lại khung rỗng.
5. Kéo vùng chọn đi xa: đĩa AI và thẻ đọc chữ đứng lại chỗ cũ, đè lên tam giác.
6. Tên hình nhận được ("Tam giác đều ABC") hiện như công thức: chữ nghiêng tách rời, vỡ dấu. Nhãn "Đọc nhanh 99%" bị cắt còn "Đọc n…".
7. Tốt: Delete xóa vùng chọn, Ctrl+Z lấy lại; chạm một điểm ra ngoài là bỏ chọn.

**Đã sửa**
- Nhận dạng chạy theo TẬP nét được chọn (khóa theo id): đổi vùng thì xóa kết quả/chữ đã sửa của vùng cũ; chỉ kéo vùng thì không đọc lại.
- Thông báo AI chưa bật: một lần mỗi buổi, dạng thông tin, lời cho giáo viên ("…bảng đang tự đọc nét viết; chữ khó có thể sai, chạm Sửa chữ").
- Khung chọn ôm sát nội dung (tính cả khối chữ/công thức), không để khung rỗng.
- Đĩa AI đi theo vùng chọn khi kéo.
- Chữ tiếng Việt trong ô xem trước hiện như chữ; nhãn trạng thái "Đã đọc"/"AI đã đọc" (độ tin cậy để trong chú thích khi rê chuột);
  huy hiệu chỉ hiện khi thật sự đọc được chữ, ghi "Công thức"/"Bài làm" thay vì "Công thức STEM 98%".
- Test: `src/__tests__/uxLasso.test.tsx` (hỏng nếu bỏ phần xóa kết quả cũ); sửa kỳ vọng `hologramInteraction`.

**Đề xuất phát triển**
- Tay nắm co giãn / xoay ở góc khung chọn (phóng to công thức cho cả lớp nhìn), và "Nhân đôi" thả ngay cạnh thay vì chồng lên.
- Khoanh tự do đúng theo đường vòng (hiện chỉ lấy hình chữ nhật bao): chọn được một chữ trong dòng chữ dày.
- Chạm giữ một nét = chọn cả cụm (dòng/hình) theo khoảng cách, không cần đổi sang Chọn.
- Kéo vùng chọn ra mép bảng để chuyển sang trang sau.

## B09. Trực quan (nét viết → mô phỏng / đồ thị)

**Kịch bản**: viết tay "y = x + 1", mở đĩa AI và bấm Trực quan khi CHƯA khoanh (thói quen thường gặp: chọn việc trước, chọn vùng sau);
khoanh phương trình; sau đó gõ "con lắc đơn", khoanh, Trực quan — đọc các nhãn trong mô phỏng như học sinh lớp 11.

**Quan sát**
1. Bấm Trực quan khi chưa chọn: bảng cầm sẵn công cụ Chọn (tốt) nhưng hiện băng đỏ "Hãy kéo khung chọn… rồi chạm lại nút này" — khoanh xong
   phải mở đĩa và bấm lại (3 thao tác thừa); nét viết tiếp sau đó biến thành thao tác khoanh mà không có gì báo.
2. Đồ thị y = x + 1 dựng đúng, đặt gọn bên phải (tốt). Sau khi dựng, đĩa AI vẫn mở to giữa bảng; khi thu lại thì nút AI đứng đè lên
   chữ vừa khoanh ("con lắc đơn" bị che chữ "lắc").
3. Mô phỏng con lắc dùng nhãn kỹ thuật: "RK4 CON LẮC GÓC LỚN" (RK4 là tên phương pháp tính số), "KHÔNG GIAN PHA (PHASE PORTRAIT)";
   các mô phỏng khác: "(ARRHENIUS PROFILE)", "(PHASOR)" — chữ tiếng Anh thừa so với sách giáo khoa.
4. Dựng mô phỏng thứ hai thì mô phỏng thứ nhất mất (một mô phỏng mỗi lúc) — không có báo trước.

**Đã sửa**
- Bấm Trực quan khi chưa chọn: thông tin xanh "Khoanh quanh nét viết hoặc hình vẽ — khoanh xong bảng tự dựng mô phỏng"; bảng nhớ ý định,
  khoanh xong tự dựng (đổi sang công cụ khác thì bỏ ý định).
- Đĩa AI tự mở cho vùng khoanh sẽ tự thu khi vùng đó đã được dùng (đã dựng) hoặc bỏ chọn, và nút AI về góc quen thuộc; ngoại lệ:
  bảng vừa yêu cầu mở một tầng (vd tầng Vẽ hình sau khi dựng hình).
- Nhãn mô phỏng: "CON LẮC ĐƠN (GÓC LỆCH LỚN)", "ĐỒ THỊ PHA: GÓC LỆCH – TỐC ĐỘ GÓC", "GIẢN ĐỒ FRESNEL", "GIẢN ĐỒ NĂNG LƯỢNG HOẠT HÓA".
- Test: `src/__tests__/uxVisualize.test.tsx` (thông báo + công cụ Chọn); phần tự dựng sau khi khoanh kiểm chứng bằng Playwright (đồ thị y = x + 1).

**Đề xuất phát triển**
- Cho phép giữ 2 mô phỏng cạnh nhau (so sánh con lắc góc nhỏ/lớn) hoặc hỏi "Thay mô phỏng đang mở?" trước khi thay.
- Mô phỏng con lắc mở ở chế độ "cơ bản" (2 thanh trượt: chiều dài, góc thả) và nút "Nâng cao" mới hiện cản, pha ban đầu, đồ thị pha.
- Viết thêm tham số cạnh phương trình (vd "m = 2") rồi khoanh cả cụm → mô phỏng nhận đúng giá trị.
- Số thập phân trong mô phỏng dùng dấu phẩy như SGK (θ: −44,5°).

## B10. Chuyển LaTeX (nét viết → công thức sạch)

**Kịch bản**: viết tay hai dòng "y = x + 1" và "x + 2 = 1", khoanh cả hai, mở đĩa AI → Chuyển LaTeX; soát hộp thoại như giáo viên không rành
LaTeX, sửa dòng đọc sai, bấm Thay vào bảng, rồi Ctrl+Z để thử hoàn tác.

**Quan sát**
1. Thẻ khoanh vùng đọc đúng "y=x+1" nhưng hộp thoại (bộ đọc cục bộ) lại đọc "ti=x+1" — hai chỗ trên cùng một bảng cho hai kết quả.
2. Dù đọc sai vẫn hiện "tin cậy 99%" — giáo viên tin con số và bỏ qua bước soát.
3. Ghi chú khi AI tắt dùng chữ của lập trình viên ("Render…", "Ping & Cấu hình"); nút thử lại/cấu hình vô ích khi máy chủ chưa bật AI.
4. Hai dòng chuyển cùng lúc ra hai cỡ chữ khác nhau (theo độ cao nét tay từng dòng) — nhìn lộn xộn trên bảng.
5. Thay vào bảng và Ctrl+Z hoạt động đúng, vị trí công thức trùng chỗ nét cũ (tốt).

**Đã sửa**
- Nhãn trạng thái: "Máy tự đọc — soát lại từng dòng" khi đọc cục bộ, "AI đã đọc" khi có AI; phần trăm chỉ còn trong chú thích khi rê chuột.
- Ghi chú AI viết lại cho giáo viên: nêu rõ hay nhầm cặp chữ nào (y/t, z/2, x/×) và cách sửa; khi máy chủ chưa bật AI thì ẩn nút
  thử lại/cấu hình; các nút còn lại đổi tên "Kiểm tra kết nối", "Thử lại AI".
- Các dòng chuyển cùng lúc dùng chung cỡ chữ (trung vị; dòng có phân số/căn không tính vào trung vị).
- Test: `uxText.test.ts` — "B10: các dòng chuyển cùng lúc cùng cỡ chữ".

**Đề xuất phát triển**
- Dùng chung một bộ đọc cho thẻ khoanh và hộp thoại; khi hai cách đọc khác nhau, đưa cách còn lại vào "Có thể là" để chạm chọn.
- Cỡ chữ công thức bám theo chữ gõ/công thức đã có gần đó để cả trang đồng bộ.
- Bàn phím ký hiệu nhỏ (phân số, căn, mũ, ≤ ≥ ≠) cạnh ô sửa cho giáo viên không biết cú pháp LaTeX.
- Ghi nhớ các lỗi giáo viên hay sửa (vd "t" → "y") theo chữ viết của từng người để lần sau đọc đúng hơn.

## B11. Chấm bài trên bảng

**Kịch bản**: đóng vai giáo viên chữa bài học sinh ngay trên bảng (máy chủ chưa bật AI, như nhiều trường lúc đầu). Viết tay hai bài giải
của "2x + 1 = 3": bài sai (2x = 4 → x = 2) và bài đúng (2x = 2 → x = 1). Khoanh, chạm AI → Chấm bài, đọc dấu trên bảng, mở cửa sổ giải
thích từng bước.

**Quan sát**
1. Khi AI tắt, bảng KHÔNG đặt dấu nào lên bài làm (dấu chỉ vẽ theo kết quả đọc của AI); giáo viên phải nhìn sang cửa sổ ở góc phải màn
   hình mới biết dòng nào sai — học sinh cuối lớp không thấy gì trên bài.
2. Máy đã kiểm được phép biến đổi đúng nhưng vẫn để mọi bước "chưa kiểm" (chấm xám); bài đúng chỉ nhận câu chung chung "Bài làm hợp lý".
3. "Đáp án cuối chưa đúng" thực chất là suy đoán (có bước sai ⇒ đáp án sai), không phải máy so đáp số.
4. Lời giải thích lỗi chung chung ("Hai dòng này không cùng tập nghiệm…") — không nói cụ thể nghiệm nào.
5. Bộ đọc nét tay hay đọc x thành X → máy coi là hai biến khác nhau và bỏ kiểm bước đó.
6. Câu tóm tắt "Chưa gọi được AI; đây là phần máy đã kiểm chứng" khó hiểu với giáo viên.
7. Nhãn "◀ Sai ở bước 2" đặt bên phải bài làm, đúng chỗ nút AI và thẻ khoanh đứng → bị che mất nửa.

**Đã sửa**
- Dấu chấm bài vẽ theo đúng kết quả đọc đã dùng để chấm (AI hoặc bộ đọc cục bộ, theo vùng nét thật của từng dòng).
- Máy chủ (khi không có AI): bước suy ra tương đương từ bước trước → ✓ "máy kiểm chứng"; bước sau lỗi gốc mà vẫn suy đúng từ dòng sai →
  "Hệ quả"; đáp số cuối so bằng nghiệm của dòng đầu (khi dòng cuối có dạng x = số); lời giải thích nêu nghiệm cụ thể
  ("Dòng trên cho x = 1, còn dòng này cho x = 2"; "bị mất nghiệm" khi thiếu nghiệm); x/X đọc lẫn được coi là một biến.
  Phần có AI giữ nguyên.
- Thông báo sau khi chấm rõ ràng: "Máy kiểm: các bước biến đổi đúng, đáp số đúng." hoặc "Máy chưa thấy bước sai; N bước máy không tự kiểm
  được (để xám) — thầy cô xem lại."; câu tóm tắt khi AI tắt viết lại cho giáo viên.
- Nhãn lỗi đặt bên trái bài làm khi còn chỗ (bên phải là chỗ của nút AI); dấu ✓ to hơn để nhìn từ cuối lớp.
- Test: `uxGrade.test.tsx` (vùng dòng của bộ đọc cục bộ, vị trí nhãn), `test_grade_steps.py` (bước đúng/hệ quả/đáp số khi không có AI).

**Đề xuất phát triển**
- Cửa sổ giải thích mở cạnh dòng sai thay vì góc phải màn hình (bảng 2 m: giáo viên phải đi sang tận góc).
- Nút "Viết lời sửa lên bảng": chèn dòng đúng (màu xanh) ngay dưới dòng sai để chữa trước lớp.
- Cho giáo viên nhập nhanh "đề / đáp số" (dòng đầu của bài thường là đề) để máy chấm đáp số cả khi dòng cuối không ở dạng x = số.
- Chấm cả lớp: khoanh nhiều bài trên cùng bảng (mỗi bài một khung) → bảng tổng hợp lỗi hay gặp.

## B12. Hỏi đáp AI theo ngữ cảnh bảng

**Kịch bản**: giáo viên gõ đề "Cho tam giác ABC vuông tại A, AB = 6 cm, AC = 8 cm. Tính BC và diện tích tam giác ABC.", viết tay
"y = 2x + 1", mở đĩa AI → Hỏi đáp AI (máy chủ chưa bật AI). Chạm câu gợi ý, gõ "Tính BC", hỏi "Đồ thị y = 2x + 1 cắt trục hoành ở đâu?",
mở thẻ Gợi ý giải.

**Quan sát**
1. Câu gợi ý lạc đề: "Từ Tam giác ABC, thiết diện nào có diện tích lớn nhất?" (thiết diện chỉ có ở khối không gian) và
   "Giải thích ý nghĩa của Cho tam giác ABC vuông tại A, AB = 6 cm,." (đề bị coi là công thức, cắt cụt).
2. Khi AI tắt, mọi câu hỏi nhận cùng một câu trả lời "chưa thể trả lời câu hỏi mở … (cần khóa Gemini hoặc OpenRouter)" — kể cả câu
   tính toán chắc chắn như "Tính BC" (Pytago) hay giao điểm với trục hoành.
3. Đề gõ bị dựng lại như công thức KaTeX → chữ Việt vỡ ("Cho\ tam\ giác\ …"); bộ hiển thị chữ + công thức còn cắt giữa từ
   ("diện tích = 24" hiện thành "diện tí" + công thức "ch = 24").
4. Dòng nguồn lặp ý và dùng chữ kỹ thuật: "Chưa gọi được AI · chỉ đọc số đo trên bảng — Chưa gọi được mô hình AI; đây là phần đọc…".
5. Nét viết tay "y = 2x + 1" chưa được đọc nên AI chỉ thấy "10 nét chưa nhận dạng".
6. Thẻ Gợi ý giải nhận đúng đề từ bảng và dạng bài (tốt).

**Đã sửa**
- Ngữ cảnh: chữ gõ được đánh dấu là chữ (đề bài) — nhãn "¶ …", máy chủ đọc chữ thường thay vì LaTeX.
- Câu gợi ý lấy đúng các yêu cầu trong đề ("Tính BC và diện tích tam giác ABC?"); "thiết diện" chỉ cho khối không gian thật; công thức
  y = … gợi ý "cắt hai trục tọa độ ở đâu?", phương trình gợi ý "Giải phương trình …".
- Máy chủ khi AI tắt vẫn tự tính phần chắc chắn: tam giác vuông trong đề (cạnh còn lại theo Pytago, diện tích, chu vi, có đơn vị và
  các bước), giao điểm đồ thị y = f(x) với hai trục, nghiệm phương trình một ẩn — kể cả khi công thức nằm ngay trong câu hỏi.
  Câu hỏi mở: nói rõ AI chưa bật và liệt kê những gì máy tự tính được (không nhắc tên nhà cung cấp/khóa).
- Dòng nguồn: "Máy tự tính từ những gì có trên bảng (AI chưa bật)".
- MathText không bắt đầu công thức giữa một từ hoặc sau dấu "·" (sửa chung cho mọi thẻ dùng MathText).
- Test: `uxAsk.test.tsx`, `test_board_qa.py` (tam giác vuông, đồ thị, phương trình, câu hỏi mở).

**Đề xuất phát triển**
- Đọc nét viết tay (bộ đọc cục bộ) khi mở thẻ để AI thấy "y = 2x + 1" thay vì "N nét chưa nhận dạng".
- Nút "Viết lên bảng" dưới mỗi câu trả lời: chèn lời giải ngắn (các bước) cạnh đề.
- Thẻ hỏi đáp đang che hình bên phải: tự dời sang phía trống của bảng hoặc thu nhỏ khi giáo viên chạm vào bảng.
- Bộ máy tự tính mở rộng: hệ thức lượng trong tam giác vuông (đường cao AH, hình chiếu), định lí cosin, công thức Vật lí cơ bản
  (v = v0 + at, F = ma) khi đủ dữ kiện.

## B13. Giọng nói + khóa môn

**Kịch bản**: giáo viên chạm AI → Giọng nói để hỏi bằng lời; thử trên Chrome (có nhận giọng nói) và trên trình duyệt không hỗ trợ
(Firefox, nhiều bảng Android cũ); đóng thẻ hỏi đáp giữa chừng; sau đó khóa môn Hóa học bằng nút "Môn" rồi thu đĩa AI.

**Quan sát**
1. Trình duyệt không có nhận giọng nói: bảng GIẢ LẬP như vừa nghe "Vẽ đồ thị sin 2x" và tự dựng đồ thị y = 2sin(3x) — giáo viên không
   nói gì mà bảng tự vẽ thứ không ai yêu cầu (đoạn mã trình diễn còn sót).
2. Lỗi micro chỉ có một câu "Không thu được âm thanh. Đang nạp mẫu chuẩn." — không nói vì sao (chưa cấp quyền, không có micro, mất mạng)
   và "nạp mẫu chuẩn" là không có thật.
3. Chạm mic lần nữa hoặc đóng thẻ hỏi đáp chỉ đổi nút về "Giọng nói", phiên nghe vẫn chạy; nói sau đó vẫn bị nhận và thực thi.
   Không có hạn giờ: băng "Đang lắng nghe…" có thể treo mãi.
4. Yêu cầu vẽ bằng lời ("Vẽ đồ thị…") dựng mô phỏng nhưng thẻ hỏi đáp vẫn che bảng.
5. Khóa môn: mỗi chạm đổi môn theo vòng (Tự động → Toán → Lí → Hóa → Sinh), không báo gì; thu đĩa AI là không còn dấu hiệu nào cho biết
   bảng đang khóa môn — dễ quên và AI đọc sai ở tiết sau.

**Đã sửa**
- Bỏ giả lập: không có nhận giọng nói → "Trình duyệt này chưa nhận được giọng nói (dùng Chrome hoặc Edge). Thầy cô gõ câu hỏi vào ô Hỏi
  đáp nhé." và mở sẵn ô hỏi đáp.
- Lỗi theo nguyên nhân: chưa cấp quyền (hướng dẫn cho phép Micro), không nghe thấy, cần Internet, không có micro.
- Chạm mic lần nữa / đóng thẻ hỏi đáp dừng THẬT phiên nghe (`abort`); tự dừng sau 12 giây không nghe thấy gì; kết quả của phiên cũ bị bỏ.
- Lời yêu cầu vẽ đóng thẻ hỏi đáp để thấy kết quả; băng gợi ý nói rõ hai kiểu câu và cách dừng.
- Khóa môn: thông báo tác dụng ("bảng đọc ký hiệu, chấm bài và trả lời theo môn này…") và cách bỏ khóa; nút AI hiện tên môn (chữ cam)
  thay cho "Công cụ" khi đang khóa.
- Test: `uxVoice.test.tsx`.

**Đề xuất phát triển**
- Chọn môn bằng menu 5 ô (một chạm) thay vì vòng tuần tự; tự gợi ý khóa môn theo tiết đã ghép (môn của tiết học).
- Lệnh giọng nói điều khiển bảng: "trang sau", "hoàn tác", "xóa bảng", "phóng to hình" — rảnh tay khi đang cầm bút.
- Hiện chữ đang nghe tức thời (interim) để giáo viên biết bảng nghe đúng trước khi thực thi; cho sửa trước khi gửi.
- Nhận giọng nói ngoại tuyến (mô hình trên máy) cho trường mạng yếu.

## B14. Vẽ hình từ chữ / đề bài

**Kịch bản**: gõ ba đề thường gặp — tam giác vuông có đường cao, đường tròn với hai tiếp tuyến, hình chóp S.ABCD đáy vuông — rồi
làm như giáo viên quen tay: khoanh đề, chạm AI → Vẽ hình.

**Quan sát**
1. Gõ xong đề là bảng đã TỰ dựng hình bên phải (đúng: tam giác có H, đường tròn có hai tiếp tuyến MA/MB, hình chóp có nét khuất và
   trung điểm M) — tốt và nhanh.
2. Khoanh đề → Vẽ hình lại dựng BẢN THỨ HAI ngay trên chỗ đề, che mất đề bài; trên bảng có hai hình giống hệt nhau.
3. Mỗi thông báo (băng xanh/đỏ/giọng nói) chen vào luồng trang phía trên bảng → toàn bộ nét, chữ, hình trên bảng nhảy xuống ~42px rồi
   nhảy lên khi thông báo tắt (lỗi chung của mọi tính năng, thấy rõ khi đang viết).
4. Mở dụng cụ của hình (chọn hình → Vẽ hình) chỉ bật trạng thái sửa, đĩa AI không mở → giáo viên không thấy dụng cụ đâu.
5. Chú thích hình phẳng vẫn ghi "thiết diện" (chỉ có ở hình không gian).

**Đã sửa**
- Đề đã có hình: Vẽ hình không dựng bản thứ hai mà mở dụng cụ của chính hình đó, báo "Hình của đề này đã có trên bảng — đã mở dụng cụ
  của hình để vẽ thêm."
- Đĩa AI mở ở tầng Vẽ hình NGAY CẠNH hình được nhắm (`openAtPath.at`), không đè lên đề; áp dụng cả khi chọn hình rồi chạm Vẽ hình.
- Băng thông báo nổi trên bảng (vị trí cố định cũ), không còn đẩy bảng.
- Chú thích: hình phẳng "thêm điểm, đoạn, đường tròn"; hình không gian giữ "thiết diện".
- Test: `uxDrawText.test.tsx`.

**Đề xuất phát triển**
- Đề dài nhiều ý: dựng theo từng ý (phần a, b, c) với nút "Ý tiếp" ngay dưới hình, tô đậm phần đề đang dựng.
- Gõ thêm câu "Gọi I là trung điểm BC" bên dưới đề cũ → hỏi "Thêm vào hình đã có?" thay vì dựng hình mới.
- Cho chọn vị trí đặt hình (phải đề / dưới đề / trang mới) và cỡ hình (bảng phụ nhỏ cho học sinh cuối lớp vẫn thấy rõ).
- Nhận ký hiệu viết tay (ΔABC, ⊥, ∥, ∠) thành quan hệ trên hình.

## B15. Di chuyển, thu phóng bảng, đổi nền

**Kịch bản**: viết "y=x+1", phóng to hai nấc, Ctrl + bánh xe, chuyển Tay kéo bảng, cuộn bánh xe, chụm hai ngón trên màn cảm ứng,
"Vừa khung", đổi nền ba lần. Rồi kịch bản tiết dài: kéo dài trang ba lần, viết thêm một dòng ở cuối, bấm "Vừa khung" để cả lớp
nhìn lại toàn bộ bài.

**Quan sát**
1. Phóng/thu bằng nút, Ctrl + bánh xe, chụm hai ngón, kéo bằng Tay đều mượt, giữ đúng điểm dưới con trỏ / giữa hai ngón.
2. "Vừa khung" thực chất là "về 100% đầu trang": trên trang đã kéo dài, dòng viết ở cuối biến mất khỏi tầm nhìn — đúng lúc giáo viên
   muốn tổng kết cả bài.
3. Sau khi sửa để ôm nội dung, dòng cuối vẫn nằm SAU thanh công cụ dưới (dock che ~90px đáy khung).
4. Nút "Nền" không cho biết nền hiện tại là gì, phải bấm thử mới biết.
5. Một cú cuộn lớn với Ctrl (chuột cuộn tự do) nhảy 156% → 331%.
6. Kéo bằng Tay xong vẫn giữ Tay; viết tiếp phải nhớ chọn lại Bút (để đề xuất, chưa đổi vì có giáo viên muốn kéo nhiều lần liên tiếp).

**Đã sửa**
- "Vừa khung" (nút và Ctrl + 0) = xem hết nội dung đã viết: tính khung bao mọi nét/chữ/công thức, thu nhỏ tới 30% nếu cần, chừa dải
  trên (nút trang/zoom) và dải dưới (dock) để không dòng nào bị che. Thu nhỏ tối thiểu hạ từ 50% xuống 30%.
- Bấm vào số % = về 100% đầu trang (hành vi cũ, có chú thích).
- Nút nền ghi rõ "Nền ·chấm / ·ô / ·trơn", chú thích nói nền kế tiếp.
- Ctrl + bánh xe: mỗi sự kiện tối đa ~×1,2, không nhảy vọt.
- Test: `uxView.test.tsx`.

**Đề xuất phát triển**
- Nền "ô ly" kiểu vở học sinh tiểu học/THCS và nền toạ độ Oxy có số trục.
- Bản đồ thu nhỏ (minimap) ở góc cho trang dài, chạm để nhảy tới đoạn đó.
- Tuỳ chọn "Tay một lần": kéo xong tự về Bút; hoặc giữ Space/hai ngón để kéo tạm mà không đổi công cụ (đã có Space).
- Ghi nhớ khung nhìn từng trang khi chuyển trang qua lại.

## B16. Chèn ảnh + tải ảnh bảng

**Kịch bản**: viết "y=x" ở đầu bảng, Thêm → Chèn ảnh một đề bài chụp màn hình (có hình tam giác), viết đáp số đè lên; kéo dài trang
hai lần, cuộn xuống cuối, chèn thêm ảnh đề thứ hai; thử chọn nhầm tệp .txt; cuối tiết "Xuất ảnh" để gửi lớp.

**Quan sát**
1. Ảnh luôn đặt cố định ở đầu trang (y = 24): đè thẳng lên "y=x" đã viết, chữ viết tay và chữ in chồng nhau không đọc được.
2. Đang ở cuối trang mà chèn ảnh → ảnh rơi lên đầu trang (ngoài tầm nhìn), chồng khít lên ảnh trước; giáo viên tưởng bấm không ăn.
3. Chèn xong không có lời nào nói cách dời/đổi cỡ; thanh ⠿ − + × mờ 40%, chữ 11px — trên bảng tương tác gần như không thấy.
4. Tệp sai loại: báo rõ ràng bằng tiếng Việt (tốt).
5. Xuất ảnh: ảnh dài cả trang đã kéo dài (1800×2535) với nửa dưới trắng trơn; tên tệp `socratic-board-1796293663074.png` khó tìm;
   không có xác nhận đã tải; bảng "Thêm" vẫn mở che bảng.

**Đã sửa**
- Ảnh mới đặt trong phần bảng ĐANG NHÌN, vào dải trống đầu tiên không đè nét/chữ/ảnh có sẵn; cao quá khung nhìn thì thu lại; hết chỗ
  thì đặt đầu khung nhìn (vẫn thấy ngay). Hàm thuần `placeInView` + `strokeBoxes` (utils/boardImage.ts).
- Chèn xong báo: "kéo ⠿ trên góc ảnh để dời, −/+ đổi cỡ, viết đè lên ảnh như bình thường"; thanh công cụ ảnh rõ hơn (70%, 13px),
  nút × ghi "Xóa ảnh".
- Xuất ảnh: chỉ lấy tới hết phần đã viết (tối thiểu một màn), tên `bang-YYYY-MM-DD-HHMM.png`, báo đã tải, đóng bảng "Thêm".
  Ảnh chèn không còn bị vẽ chữ rỗng đè lên khi xuất.
- Test: `uxImage.test.ts`.

**Đề xuất phát triển**
- Cắt ảnh ngay trên bảng (kéo 4 cạnh) — chụp màn hình đề thường thừa lề, thanh công cụ.
- Kéo góc để đổi cỡ trực tiếp thay cho −/+; khoá ảnh làm nền để viết thoải mái không lỡ tay dời.
- Chụp ảnh từ điện thoại đã ghép (console) đẩy thẳng lên bảng: chụp vở học sinh đưa lên chữa.
- Xuất PDF nhiều trang (mọi trang bảng) và nút "Gửi cho lớp" đẩy ảnh vào Smart Notes / QR cuối tiết.

## B17. Mô phỏng + nửa bảng

**Kịch bản**: viết "y=x+1", khoanh, AI → Trực quan (đồ thị nổi trên bảng); kéo mô phỏng sang trái; Thêm → "Nửa bảng"; ghim sang
nửa bảng phải; viết "x=2" bên trái trong khi mô phỏng ở bên phải; đổi tỉ lệ; cho nổi lại trên bảng; phóng mô phỏng 120%.

**Quan sát**
1. Kéo ở mép trên mô phỏng không dời được (đó là ô nhập hàm); chỉ dời bằng sáu chấm nhỏ ở thanh dưới, trong khi chú thích hứa
   "chạm kéo bất cứ đâu trên hình".
2. Thêm → "Toàn bảng/Nửa bảng" khi mô phỏng đang nổi: không có gì xảy ra (chỉ đổi một biến tỉ lệ dùng ở chế độ ghim); nhãn lại ghi
   trạng thái ngược ("Toàn bảng" khi đang bật), và nút sáng sẵn dù chưa có mô phỏng.
3. Ghim sang nửa bảng: thanh đầu của khung mô phỏng (Nổi trên bảng / tỉ lệ / Đóng) nằm DƯỚI thanh Menu + dòng trạng thái góc phải —
   không bấm được; giáo viên bị kẹt ở chế độ ghim.
4. Vừa ghim xong, nửa bảng trái TRẮNG TRƠN: nét "y=x+1" biến mất cho tới khi viết nét kế tiếp (khung hẹp lại → trang cao hơn → canvas
   bị xóa mà không vẽ lại).
5. Nút tỉ lệ "50:50 / Tự do" chỉ đổi 50% ↔ 52% — không nhận ra khác biệt.
6. Bấm nút trong mô phỏng làm trình duyệt tự cuộn khung bảng (overflow-hidden) 591px → mọi nét lệch khỏi chỗ bút, mô phỏng trôi lên.
7. Thẻ "đang dựng" đầy chữ kỹ thuật: "AI Semantic Compiling (450ms)", "60FPS Studio Dock", "KaTeX Tokenized", "Socratic Cue Armed".
8. Khi ghim có hai nút "Đóng" (khung và bên trong mô phỏng) — để đề xuất gộp.

**Đã sửa**
- Nút "Nửa bảng" (Thêm) = ghim/thả thật: có mô phỏng thì chuyển nổi ↔ nửa bảng, sáng khi đang ghim; chưa có mô phỏng thì hướng dẫn
  "khoanh công thức/đề rồi chạm AI → Trực quan".
- Khung ghim lùi xuống dưới thanh góc phải (không còn bị che).
- Vẽ lại canvas khi chiều cao trang đổi → ghim/thả không làm mất nét.
- Tỉ lệ có ý nghĩa: "Chia đôi 50:50" ↔ "Bảng rộng hơn" (bảng 62% · mô phỏng 38%); nhãn đầu khung "Mô phỏng · nửa bảng phải / cột phải".
- Khung bảng luôn kéo về cuộn 0 nếu trình duyệt tự cuộn.
- Thẻ đang dựng nói tiếng Việt: "Đang dựng mô phỏng…", "Đã đọc công thức", "Có câu hỏi gợi mở"…
- Chú thích sáu chấm nói đúng cách dời.

**Đề xuất phát triển**
- Dời mô phỏng bằng cách kéo viền khung (cả bốn cạnh), không chỉ sáu chấm.
- Gộp hai nút Đóng; thêm "Thu nhỏ thành biểu tượng" để tạm cất mô phỏng mà không mất thông số.
- Kéo vạch chia giữa bảng và mô phỏng để chọn tỉ lệ tự do.
- Chụp trạng thái mô phỏng (thông số + hình) dán thành ảnh lên bảng để học sinh chép.

## B18. Smart Notes & QR cuối tiết

**Kịch bản**: cuối tiết bấm Thêm → "QR Notes" khi bảng còn trống; rồi gõ "Bài 1. Giải phương trình x^2 − 4 = 0", bấm lại, đóng
vai học sinh quét mã trên điện thoại (mở link /r/<mã> ở cỡ màn 390px).

**Quan sát**
1. Mã QR là hình SVG VẼ TAY (vài ô vuông) — điện thoại không quét được. Link `socratic.edu.vn/recap/12A1-09` cố định, không tồn tại;
   nút "Sao chép link" chép link giả đó.
2. Thông tin bịa: "12A1 • Tiết 3 KHTN", "Mô phỏng 60FPS: Đã đóng gói tương tác", "Socratic AI Tutor phân hóa (Chuẩn & Chuyên)";
   bảng trống vẫn hiện "Đồ thị & Dao động điều hòa" và gửi lên máy chủ một ghi chú với công thức mặc định `y = 2sin(3x)`.
3. Hệ thống ĐÃ có luồng thật (Vi bài giảng → đóng gói → /r/<mã>), nhưng nút QR trên dock không dùng nó.
4. Bảng "Thêm" vẫn mở phía sau cửa sổ QR; không đóng được bằng Esc / chạm nền.
5. Sau khi nối luồng thật: tiêu đề bài ra "Socratic STEM Lecture" (mặc định tiếng Anh của nhật ký bảng).
6. Trang học sinh hiện "x^2" thô ở tiêu đề.

**Đã sửa**
- Cửa sổ mới `RecapQrModal` ("QR xem lại tiết học"): đọc nhật ký bảng → vi bài giảng → gửi bản xem lại → mã QR THẬT trỏ tới
  `/r/<mã>`; link sao chép và "Xem như học sinh" mở đúng trang đó. Lớp/tên tiết lấy từ tiết đã ghép, không có thì để trống.
- Bảng trống: nói thẳng chưa có gì đọc được, hướng dẫn chuyển nét viết thành công thức hoặc dùng Xuất ảnh; máy chủ lỗi: báo lỗi
  + "Thử lại". Esc / chạm nền để đóng; bảng Thêm tự đóng.
- Ghi chú Smart Notes cho ứng dụng học sinh chỉ gửi khi có mô phỏng thật, đúng dữ liệu của mô phỏng (bỏ dữ liệu mặc định bịa).
- Nhật ký bảng không còn tiêu đề mặc định tiếng Anh → tiêu đề lấy từ mục đầu tiên trên bảng.
- Nút dock đổi tên "QR cuối tiết". Trang /r của học sinh hiển thị công thức trong tiêu đề.
- Test: `uxRecapQr.test.tsx`; cập nhật smartboard / ocrConfidenceAndDebrief.

**Đề xuất phát triển**
- Đưa ảnh chụp bảng (mỗi lần xóa bảng một ảnh) vào bản xem lại — bài giảng viết tay hiện chưa vào được QR.
- Hiện QR to toàn màn hình (chế độ chiếu) để cả lớp quét từ cuối phòng; đếm số học sinh đã mở.
- Cho giáo viên sửa nhanh tiêu đề và bỏ bớt phần trước khi gửi; thêm bài tập về nhà kèm theo.
- Bản xem lại hết hạn sau N ngày / chỉ học sinh trong lớp mở được (tùy chọn quyền riêng tư).

## B19. Lớp học trên bảng (QR vào lớp, bình chọn, thu bài)

**Kịch bản**: giáo viên bấm "Lớp học" → Tạo lớp; hai học sinh (điện thoại 390px) vào bằng mã, nhập tên An, Bình; giáo viên gửi câu hỏi
dự đoán, hai em chọn Tăng/Giảm, giáo viên công bố; mở thu bài "Giải x^2 − 4 = 0", An vẽ lời giải và nộp; giáo viên chiếu bài lên bảng;
kết thúc lớp.

**Quan sát**
1. Luồng chạy trọn vẹn và nhanh: mã 6 chữ to, QR phóng toàn màn được, danh sách học sinh, số đã trả lời, học sinh thấy "(bạn)" ở kết
   quả, thu bài có ẩn danh, kết thúc lớp báo đúng trên điện thoại.
2. Bình chọn DỰ ĐOÁN mà thanh phần trăm chạy trực tiếp trên màn chiếu: học sinh chưa chọn nhìn thấy số đông rồi chọn theo — mất ý
   nghĩa Socratic.
3. Mỗi câu hỏi phải gõ lại các lựa chọn (mặc định luôn "Tăng/Giảm/Không đổi"); không có mẫu nhanh Đúng/Sai, A–D.
4. Chiếu bài: bài sang trang mới nhưng không có dòng nào cho biết đây là bài nào, đề gì; thông báo "Đang chiếu Bài 1" bị băng
   "AI đọc chữ chưa bật" đè mất ngay (bài được chọn sẵn → bảng tự đọc chữ → báo lỗi AI một lần mỗi buổi đúng lúc này).
5. Học sinh: dòng "Chờ giáo viên bật mô phỏng…" vẫn chiếm chỗ đầu màn khi đang làm bình chọn/nộp bài (ghi lại cho B28).

**Đã sửa**
- Kết quả bình chọn ẩn khi đang mở (chỉ hiện "2/2 đã trả lời"), có "Hiện kết quả" cho giáo viên; công bố xong mới hiện thanh %.
- Mẫu lựa chọn nhanh: Tăng/Giảm/Không đổi · Đúng/Sai · A B C D · Hiểu/Chưa hiểu.
- Chiếu bài: thêm dòng tiêu đề "Bài 1 (ẩn danh) · Giải x² − 4 = 0" (đề hiển thị như công thức), bài lùi xuống dưới tiêu đề, chỉ nét
  của học sinh được chọn sẵn để chấm.
- Thông báo một-lần "AI đọc chữ chưa bật" không đè lên thông báo đang hiện (để lần sau).
- Test: `uxClassroom.test.tsx`.

**Đề xuất phát triển**
- Đặt câu hỏi dự đoán ngay từ mô phỏng đang mở ("Nếu tăng A thì biên độ…?") và tự gợi lựa chọn.
- Chiếu 2–4 bài cạnh nhau để so sánh cách giải; đánh dấu bài mẫu / bài có lỗi thường gặp.
- Lưu kết quả bình chọn vào báo cáo tiết (B27) — biết bao nhiêu em đổi ý sau khi xem mô phỏng.
- Điểm danh tự động từ danh sách vào lớp, nối với sổ điểm.

## B20. Ghép bảng với tiết (QR chờ ghép, mã)

**Kịch bản**: đóng vai "Cô Lan" (tài khoản trang quản lý, lớp 10A3, tiết "Hàm số bậc nhất"). Trên bảng đang có "y=x" của tiết tự do
trước; bấm "Ghép tiết" → bảng hiện mã chờ + QR; cô nhận bảng từ điện thoại (board-claim). Xem bảng sau ghép, bảng Lớp học khi ghép,
ngắt ghép; rồi ghép bằng mã gõ tay (thử mã sai trước); cuối cùng kết thúc tiết từ trang quản lý.

**Quan sát**
1. Ghép bằng QR: ~2 giây sau khi cô chọn tiết, bảng tự đóng cửa sổ, báo "Đã ghép với tiết … của Cô Lan", nút trái đổi thành
   "Cô Lan · Hàm số bậc nhất" (xanh). Mã sai báo rõ cách lấy mã mới. Kết thúc tiết ở trang quản lý → bảng tự dọn và báo. Tốt.
2. Bảng Lớp học khi đã ghép nói rõ lớp do cô điều khiển từ trang quản lý, hiện mã phòng của tiết — đúng vai.
3. MẤT NỘI DUNG: "y=x" đang trên bảng bị thay sạch khi ghép, không cách nào lấy lại. Cảnh báo chỉ hiện khi người đứng ở bảng tự mở
   cửa sổ ghép; ghép bằng điện thoại (hoặc bảng ở chế độ chờ ghép) thì không ai thấy.
4. Cột nút bên trái (Tài nguyên / Ghép tiết / Sinh đề / Thư viện / Vi bài giảng / Tua lại) bị hở một khoảng khi đã ghép (Thư viện tắt).

**Đã sửa**
- Trước khi bài của tiết thay vào, bảng tự do đang có nội dung được cất trên chính máy này (một bản, tối đa 12 giờ —
  `utils/prePairStash.ts`). Thông báo ghép nói rõ đã cất; ngắt ghép / hết tiết nhắc "chạm Ghép tiết → Khôi phục"; trong cửa sổ ghép có
  nút "Khôi phục bảng trước khi ghép" (hoàn tác được). Câu cảnh báo đổi theo.
- Test: `uxPair.test.ts`.

**Đề xuất phát triển**
- Đếm ngược thời hạn mã chờ (10 phút) và tự làm mới có hiệu ứng, để giáo viên không quét mã vừa hết hạn.
- Khi ghép, hiện tên giáo viên + tiết to giữa bảng vài giây (học sinh biết bảng đã sang tiết mới).
- Sắp lại cột nút trái theo nhóm (Tiết học · Bài liệu · Ôn lại) và không để hở khi một nút ẩn.
- Lịch tiết của phòng: bảng tự gợi ý tiết sắp diễn ra ở phòng này để giáo viên chỉ cần chạm xác nhận trên điện thoại.

## B21. Tài nguyên trên bảng (slide / phiếu / đề, giao QR, chữa bài)

**Kịch bản**: thầy Minh tải lên (trang quản lý) bộ slide 3 trang "Bài 3 — Hàm số bậc nhất" và "Phiếu luyện tập 1" (2 câu). Trên bảng:
mở Tài nguyên khi chưa ghép; ghép tiết; mở slide, lật trang, viết đè bằng Bút, lật bằng phím →, "Đưa trang này lên bảng"; mở phiếu,
"Giao bài" lấy QR, xem tiến độ từng câu.

**Quan sát**
1. Chưa ghép: báo rõ "Ghép bảng với tiết để mở tài nguyên". Đã ghép: danh sách theo Slide / Bài tập / Đề, có số trang. Tốt.
2. NGHIÊM TRỌNG: trình chiếu tài nguyên nằm DƯỚI thanh trang/zoom, Menu, dòng trạng thái, dock và nút AI của bảng — che mất tên bài,
   nút lật trang, phóng/thu và cả nút Đóng (✕). Giáo viên dùng chuột/bút không lật được slide và không thoát được trình chiếu
   (chỉ còn phím Esc / → mà ít ai biết).
3. Nút "Giao bài" chữ trắng trên nền trắng (hai lớp màu Tailwind đè nhau) → nhìn như một ô trống.
4. Tiến độ câu ghi "0 bài · đúng —%".
5. "Đưa trang này lên bảng" đóng trình chiếu, thêm trang mới nhưng không nói gì — giáo viên không biết trang đi đâu.
6. Lớp chưa có học sinh: có cảnh báo đúng chỗ (tốt). Phím → / PageDown lật slide được (hợp với bút trình chiếu).

**Đã sửa**
- Trình chiếu tài nguyên mở qua cổng ra `<body>` (createPortal) → nằm trên toàn bộ giao diện bảng; mọi nút bấm được.
- Nút "Giao bài (QR)" màu xanh rõ, đổi thành "Đang giao…" / "Đang giao bài".
- Tiến độ: "Chưa có bài nộp" / "N bài · đúng 70%" / "đúng — (câu tự luận, chấm tay)".
- Đưa trang lên bảng: báo "Đã đưa trang 3 lên bảng (trang 2/2) — viết đè thoải mái; lật trang ở góc trên trái để quay lại."

**Đề xuất phát triển**
- Chế độ trình chiếu toàn màn hình thật (ẩn mọi nút, chỉ còn số trang mờ) + bút laser.
- Ghi chú người dạy cho từng slide hiện trên điện thoại giáo viên (console), không lên màn chiếu.
- Mở tài nguyên ngay ở đúng trang đã dạy dở lần trước; đánh dấu trang đã chiếu.
- Từ tiến độ câu: chạm "Câu 2 · đúng 30%" → mở luôn 3 bài sai tiêu biểu để chữa.

## B22. Chuẩn bị của tiết (giáo án → trang bảng)

**Kịch bản.** Cô giáo soạn giáo án "Hàm số bậc nhất" gồm 3 phần (Khởi động: câu hỏi nhanh; Hình thành kiến thức: 2 công thức + mô phỏng; Luyện tập: 3 bài), gắn thêm slide và một mô phỏng vào tiết, rồi ghép bảng bằng mã chờ. Trên bảng cô mở "Chuẩn bị của tiết" và lần lượt: đưa một bài "Lên bảng", mở mô phỏng của giáo án, bấm "Dựng cả giáo án", lật trang, thu phóng bảng.

**Quan sát.**
- Khi ghép, bảng tự dựng 3 trang từ giáo án, đúng như mong muốn. Nhưng panel vẫn mời "Dựng cả giáo án thành trang bảng" bằng nút xanh to. Bấm vào là nhân đôi giáo án (3 → 6 trang) mà không có cảnh báo.
- Không có cách nhảy tới trang của một phần. Giữa tiết, muốn chuyển sang "Luyện tập" phải lật từng trang.
- Panel không cho biết đang dạy tới phần nào. Số phút của phần chỉ là chữ.
- **Lỗi lớn (ảnh hưởng mọi nút cột trái):**
  - Các bảng nổi (Ghép bảng, Tài nguyên, Chuẩn bị, Vi bài giảng, Tua lại, thanh lộ bước, bảng dựng hình…) nằm bên trong lớp bảng bị biến đổi.
  - Thu nhỏ bảng 33% thì các nút này co còn khoảng 10px và trôi vào giữa màn.
  - Đưa thêm một mục "Lên bảng" làm trang dài ra thì panel Chuẩn bị (neo theo đáy) tụt xuống 540px, đè lên dock.
- Câu hỏi nhanh của giáo án không thể bật bình chọn từ bảng (lớp đã ghép do trang quản lý điều khiển), nhưng panel không nói điều này.

**Đã sửa.**
- Đưa toàn bộ giao diện nổi ra khỏi lớp bảng (`board-stage`). Kiểm lại trên trình duyệt: zoom 33% thì nút vẫn 31px ở chỗ cũ; trang dài ra thì panel không xê dịch.
- Thêm `planSectionPages` / `currentSection` (utils/planPages.ts): tìm trang mang đầu mục của từng phần theo nội dung, nên vẫn đúng khi chèn hay xóa trang khác.
- Panel "Chuẩn bị của tiết":
  - Mỗi phần hiện số trang ("tr. 3"). Chạm tên phần để tới trang đó.
  - Phần đang dạy được tô xanh và gắn nhãn "đang dạy".
  - Khi giáo án đã có trên bảng: hiện "Giáo án đã ở trên bảng (trang 1–3)". Nút dựng chuyển thành nút phụ ở cuối panel và phải bấm hai lần mới thêm bản mới.
  - Câu hỏi nhanh ghi rõ "Gửi cho lớp bình chọn: từ điện thoại (trang quản lý → Lớp)".
- Test: `uxPrep.test.tsx`. Sửa `uxLasso.test.tsx` để kiểm đúng ý định ("x+1" của vùng cũ không sót lại) thay vì cấm mọi chữ "y". Bộ nhận dạng nét đọc ra `\infty`, có chữ y, nên test cũ hỏng.

**Đề xuất phát triển.**
1. Đồng hồ theo phần: dùng `minutes` để hiện thời gian còn lại của phần đang dạy, nhắc nhẹ khi quá giờ. Gửi tiến độ về điện thoại giáo viên.
2. Bật câu hỏi nhanh của giáo án ngay từ bảng, gửi yêu cầu lên trang quản lý để điện thoại xác nhận một chạm (không phá quy tắc "lớp do trang quản lý điều khiển").
3. Giữ `latex` của đề bài (máy chủ có gửi, `parsePrep` đang bỏ). Đề bài có công thức thì hiện bằng KaTeX thay vì chữ thường.
4. Giáo án được sửa trên trang quản lý (sự kiện `plan_updated`): báo "Giáo án có bản mới", cho dựng lại riêng phần thay đổi thay vì cả bài.
5. "Lên bảng" đặt bài tập với số thứ tự như trong giáo án ("Bài 2."), và cho chọn đặt vào trang của phần tương ứng.

## B23. Thư viện bài + Vi bài giảng

**Kịch bản.** Bảng chưa ghép. Giáo viên viết tay một dòng, mở "Thư viện bài" và lần lượt: lưu mà chưa đặt tên, đặt tên "Hàm số bậc nhất – tiết 1" ở thư mục "Toán 10", mở lại bài đang mở, nhân bản, xuất tệp, tìm "toan" và "ham so" (gõ không dấu như trên bàn phím ảo). Sau đó tải lại trang khi còn bản nháp. Tiếp theo gõ hai dòng bằng công cụ Chữ ("Hàm số bậc nhất", "y = 2x + 1 đồng biến vì a = 2 > 0"), mở "Vi bài giảng" và thử lần lượt: AI viết lời giảng (không có khóa), Tải về, Gửi cho học sinh, Đóng gói + QR.

**Quan sát.**
- Gõ "toan" hay "ham so" đều không ra bài nào. Tìm kiếm phân biệt dấu, trong khi bàn phím ảo trên bảng khó gõ dấu.
- Lưu khi để trống tên thì bài thành "Bài chưa đặt tên". Lưu vài lần là cả thư viện toàn tên giống nhau.
- Xuất tệp: tệp tải về tên "download", không có đuôi. Nguyên nhân: Chromium bỏ tên tệp có chữ có dấu.
- Khi đang có bản nháp, banner "Có bản nháp…" chiếm chỗ của nút "Thư viện bài". Giáo viên không mở được thư viện cho tới khi chọn Khôi phục hoặc Bỏ.
- Mở lại chính bài vừa lưu (bảng chưa đổi gì) vẫn hỏi "Bảng hiện tại sẽ bị thay".
- Vi bài giảng:
  - Chữ gõ thường bị đếm là "công thức" (2 công thức).
  - Mỗi dòng hiện hai lần: chữ thô, rồi bản KaTeX in nghiêng, chữ Việt bị vỡ.
  - Bảng chỉ có nét viết tay thì chỉ được báo "chưa có công thức", không chỉ cách chuyển nét viết thành công thức.
- Ổn: Gửi cho học sinh, Đóng gói + QR (mã QR thật), Tải Markdown. AI lỗi thì nói rõ "Dàn bài vẫn dùng được".

**Đã sửa.**
- `foldVi` và `searchLessons`: tìm không dấu, nhiều từ (mỗi từ phải có mặt).
- `suggestTitle`: tên trống thì lấy dòng chữ đầu tiên trên bảng, không có thì "Bài giảng dd/mm/yyyy". Ô tên hiện sẵn gợi ý "Để trống sẽ lưu là …".
- Tên tệp xuất bỏ dấu (`ham-so-bac-nhat-tiet-1.socrlesson.json`). Thẻ tải được gắn vào trang, URL được giữ 1 giây. Xuất xong báo đã xuất vào thư mục Tải về.
- Banner bản nháp hiện cùng nút Thư viện.
- Chỉ hỏi trước khi thay khi bảng có phần chưa lưu (so với lần lưu/mở gần nhất). Câu hỏi đổi thành "Bảng hiện tại có phần chưa lưu sẽ bị thay."
- Vi bài giảng:
  - Chữ gõ thường thành mục "¶ dòng chữ": không vẽ lại bằng KaTeX, thống kê tách riêng "N dòng chữ".
  - Công thức chỉ hiện bản KaTeX, mỗi dòng còn một lần.
  - Lời nhắc khi bảng trống chỉ cách chuyển nét viết thành công thức (khoanh lại → AI → Chuyển LaTeX).
- Test: `uxLibrary.test.ts`.

**Đề xuất phát triển.**
1. Khi bảng đã ghép, đồng bộ thư viện lên máy chủ theo tài khoản giáo viên. Hiện thư viện chỉ nằm trong trình duyệt của máy bảng, nên đổi phòng học là mất.
2. Thêm ảnh thu nhỏ trang đầu cho mỗi bài trong danh sách để nhận ra bài nhanh hơn đọc tên.
3. Tự lưu vào bài đang mở (không chỉ bản nháp), kèm lịch sử phiên bản ngắn: 5 bản gần nhất.
4. Vi bài giảng: chèn ảnh chụp từng trang bảng vào bản Markdown hoặc bản gửi học sinh. Khi đó nét viết tay chưa chuyển LaTeX vẫn đến được học sinh.
5. Gộp "QR cuối tiết" ở dock với "Đóng gói + QR" ở đây thành một luồng, tránh hai lối vào làm cùng một việc.

## B24. Sinh đề tương tự + giải hình (huấn luyện Socratic)

**Kịch bản.**
- Sinh đề: giáo viên gõ đề "Tìm a, b biết đồ thị y = ax + b đi qua A(1; 3) và B(2; 5)", bấm "Sinh đề". Lần 1 thử khi máy chủ không có khóa AI. Lần 2 cho máy chủ trả 2 đề (1 đề đã tính lại đáp số, 1 đề chưa kiểm chứng, 1 đề bị loại). Muốn chữa đề ngay trên bảng.
- Giải hình: AI → Vẽ hình → Gõ đề "Cho tam giác ABC cân tại A, M là trung điểm BC. Chứng minh AM ⊥ BC" → Vẽ lên bảng → "💡 Gợi ý đường phụ". Học sinh gõ bước "Tam giác ABM bằng tam giác ACM" rồi bấm Kiểm tra.

**Quan sát.**
- Sinh đề chỉ có "Tải bản in (HTML)" và "Tải Markdown". Không có cách đưa đề lên bảng, trong khi đó là việc giáo viên đứng lớp cần nhất: muốn chữa phải chép tay lại.
- "Đáp số: $a = 2, b = 2$" hiện thô cả dấu đô la (lời giải thì đã hiện công thức đẹp).
- Không có khóa AI: chỉ báo "Chưa gọi được mô hình AI.", không nói bật ở đâu.
- **Lỗi có sẵn trong bộ đọc mệnh đề hình học:**
  - Chữ "CM" (viết tắt "chứng minh") bị xóa ở mọi chỗ, không phân biệt hoa thường.
  - Vì vậy "tam giác ACM" thành "tam giác A", "CM ⊥ AB" mất đoạn CM, mọi tên điểm chứa "cm" đều hỏng.
- Câu học sinh viết nhiều nhất trong bài hình THCS là "Tam giác ABM bằng tam giác ACM". Bộ đọc không hiểu câu này nên chỉ báo "Chưa đọc được mệnh đề".
- Ổn: gợi ý theo mức (Polya), "Hỏi AI (Socratic)", nhận ra đề "cân tại A + trung điểm".

**Đã sửa.**
- `utils/boardProblem.ts`:
  - Đề chữ lẫn `$…$` thành các dòng KaTeX: chữ trong `\text{}`, công thức giữ nguyên.
  - Tự xuống dòng không cắt ngang công thức. Khoảng trắng sát công thức đưa ra ngoài thành `\ ` (KaTeX nuốt khoảng trắng trong `\text`, "b để" từng thành "bđể").
  - Dòng cách 2.4× cỡ chữ để thanh kéo/sửa của dòng dưới không đè dòng trên.
- Sinh đề:
  - Mỗi đề có nút "Lên bảng". Có thêm nút "Đưa cả N đề lên bảng".
  - Mỗi đề sang một trang mới ngay sau trang đang mở ("Câu N." in đậm, không kèm đáp số), chừa chỗ chữa bài. Kiểm giới hạn số trang.
- Đáp số hiện bằng `MathText`.
- Lỗi không có AI chỉ chỗ dán khóa: ô "Cần khóa Gemini" ở góc trên phải.
- `geoClaims`:
  - Bỏ lỗi ăn chữ "CM": chỉ coi là viết tắt khi là "CMR" hoặc "CM:". "Chứng minh/Tính/Tìm" phải đứng thành từ riêng.
  - Thêm mệnh đề `cong` (hai tam giác bằng nhau, đỉnh tương ứng theo thứ tự viết, kiểm bằng ba cặp cạnh): "ΔABM = ΔACM", "… bằng tam giác …", "hai tam giác … và … bằng nhau".
  - Có câu hỏi dẫn dắt riêng cho mệnh đề này (c.c.c / c.g.c / g.c.g, cạnh chung). Lời nhắc định dạng có thêm "ΔABM = ΔACM".
- Kiểm lại trên trình duyệt: bước "Tam giác ABM bằng tam giác ACM" được xác nhận "Đúng ở 9 vị trí kéo thử", kèm câu hỏi "vì sao".
- Test: `uxSimilar.test.tsx`. Bộ geo 404 test vẫn qua.

**Đề xuất phát triển.**
1. "Giao cho lớp" ngay từ Sinh đề: biến các đề đã kiểm chứng thành phiếu bài tập (có đáp số máy chấm) và hiện QR, nối vào luồng giao bài của B21.
2. Khi chữa đề trên bảng, thêm nút "Lộ đáp số / lời giải từng bước" (dùng cơ chế lộ bước kế ở thanh vàng) thay vì giáo viên phải mở lại panel.
3. Bộ đọc mệnh đề:
   - Tách riêng phần tiền xử lý thành từ điển có test: viết tắt, ký hiệu, cách viết của học sinh.
   - Ghi lại các câu "Chưa đọc được" (không kèm tên học sinh) để biết nên bổ sung dạng nào.
4. Mệnh đề bằng nhau hiện kiểm theo c.c.c bằng số. Có thể chỉ ra cặp cạnh hoặc góc tương ứng nào đang lệch khi học sinh viết sai thứ tự đỉnh (ví dụ ΔABM = ΔAMC).

## B25. Phòng thu nét viết + kịch bản mẫu

**Kịch bản.** Người quay video demo mở Thêm → "Phòng thu" và lần lượt: chọn kịch bản 4 (Toán), bật viền mờ, viết đè "y = x + 1", lưu bản viết, phát thử, tải lại trang để xem bản đã lưu còn không, rồi xóa để về nét mẫu.

**Quan sát.**
- Bấm "Phòng thu" xong, popover "Thêm" vẫn mở, đè lên bảng.
- Thuật ngữ khó hiểu: "Demo Studio", "One-Take Handwriting Recorder", "Phát thử (Test 0.8s)".
  - Thông báo ghi mã nội bộ: "Đã lưu vĩnh viễn nét viết thật cho Slot SCENE_4_MATH!", bằng font mono.
  - Hướng dẫn trên bảng nói bấm "[Lưu Vào Kịch Bản]", trong khi nút tên là "Lưu Bản Viết Này Vào Kịch Bản".
- "Khôi phục mẫu gốc" xóa ngay bản đã thu (cả trên máy chủ), không hỏi lại.
- Ổn: viền mờ đúng công thức của kịch bản; phát thử chạy đủ chuỗi (nét → khoanh → AI → mô phỏng); tải lại trang vẫn giữ bản đã lưu.

**Đã sửa.**
- Mở Phòng thu thì đóng popover "Thêm".
- Đổi chữ cho rõ việc:
  - Tiêu đề và nhãn: "Quay demo · Phòng thu nét viết", "Kịch bản", "Cần viết", "Nét của bạn ✓" / "Nét mẫu", "Phát thử", "Lưu bản viết này".
  - Dòng hướng dẫn nêu đủ các bước: chọn → viền mờ → viết → lưu → phát thử.
  - Hướng dẫn trên bảng khớp tên nút.
- Thông báo dùng tên môn và số nét ("Đã lưu bản viết cho kịch bản Toán học (9 nét)…"), font thường.
- "Về nét mẫu" phải bấm hai lần; lần đầu nút đỏ "Bấm lần nữa: xóa bản đã thu".

**Đề xuất phát triển.**
1. Hiện trước bản đã lưu (ảnh nhỏ nét viết) trên thẻ kịch bản, để biết đã thu đẹp chưa mà không phải phát thử.
2. Cảnh báo khi bản viết lệch nhiều so với viền mờ. Bảng có thể đọc nét để so với công thức của kịch bản. Tránh video có công thức khác với mô phỏng phía sau (thu "y = x + 1" nhưng mô phỏng là x³ − 3x).
3. Lưu nhiều bản cho một kịch bản và chọn bản đẹp nhất. Xuất/nhập bộ nét để chuyển giữa các máy quay.
4. Ẩn hẳn Phòng thu khỏi bảng dạy thật (chỉ hiện ở /demo hoặc khi bật chế độ quay), cho dock của giáo viên gọn hơn.

## B26. Chế độ "Gia sư Socratic 1:1" (Socratic workspace) trên bảng

**Kịch bản.** Giáo viên đứng ở bảng, viết vài nét rồi bấm phím như khi gõ hoặc dùng bàn phím ngoài: "v", "r", "2". Sau đó mở Menu → "02. Gia Sư Socratic 1:1" để tìm phần gia sư.

**Quan sát.**
- **Bẫy nghiêm trọng, phím tắt toàn trang:**
  - Bấm "v" hoặc "r" ở bất kỳ đâu ngoài ô nhập: cả bảng bị thay bằng màn hình gia sư demo.
  - Màn hình đó là bài cân bằng Fe + O₂ với sóng âm giả, lời thoại gõ dần và đáp án điền sẵn. Không có nút nào để quay về, trừ khi biết bấm phím số.
- Phím "1"–"4" ở bất kỳ đâu trên bảng làm bảng tự viết một kịch bản demo (vật lí / hóa / sinh / toán) rồi bật mô phỏng. Giáo viên lỡ bấm "2" là bảng hiện "N₂ + 3H₂ ⇌ 2NH₃" và mô phỏng phản ứng.
- Thẻ "02. Gia Sư Socratic 1:1" trong Menu là liên kết mở ứng dụng học sinh (Tính năng 2). Phần gia sư thật đã ở bên đó; màn hình trong bảng chỉ còn là bản demo cũ, chỉ vào được qua phím tắt bẫy trên.

**Đã sửa.**
- Bỏ phím tắt toàn trang 1–4 / R / V ở `app/page.tsx`.
- Phím 1–4 phát kịch bản demo chỉ khi đang mở Phòng thu (đúng như số in trên thẻ kịch bản của Phòng thu). Bỏ qua khi có Ctrl/⌘/Alt hoặc đang ở ô nhập, ô chọn, vùng sửa chữ. Dạy thật thì dùng nút kịch bản trong menu Thêm.
- Kiểm lại trên trình duyệt:
  - "v", "r", "2" không đổi gì; bảng vẫn hiện.
  - Mở Phòng thu rồi bấm "4" thì phát đúng kịch bản Toán.
- Liên kết "Gia Sư Socratic 1:1" mở ứng dụng học sinh (trả 200).
- Test: `uxHotkeys.test.tsx`.

**Đề xuất phát triển.**
1. Gỡ hẳn `SocraticWorkspaceMode` (859 dòng demo tĩnh: điểm Eureka, sóng âm giả) khỏi gói của bảng, vì không còn đường vào. Giữ bản thật ở ứng dụng học sinh. Gói tải lần đầu của bảng sẽ nhẹ hơn.
2. Khi giáo viên muốn giao gia sư cho lớp, thay liên kết trong Menu bằng một QR "Luyện với gia sư bài này": mở ứng dụng học sinh đúng bài, kèm đề đang trên bảng.
3. Nếu cần phím tắt cho người điều khiển demo, gom vào một chế độ "Điều khiển demo" bật có chủ đích (như /demo), có bảng phím hiện bằng "?".

## B27. Phân tích lớp + "Xuất bài giảng" ở thanh Menu

**Kịch bản.** Giáo viên gõ "Định luật Ôm: I = U / R" lên bảng, mở Menu và lần lượt:
- bấm "Xuất bài giảng" để phát QR cho lớp;
- bấm "03. Phân tích Lớp học & Smart Notes" để xem lớp mình đang yếu ở đâu.

**Quan sát.**
- **"Xuất bài giảng" là hộp QR giả:**
  - Mã QR là vài ô vuông SVG vẽ tay, không quét được.
  - Đường link `socratic.edu.vn/recap/vat-ly-12-rlc` không tồn tại. Nút sao chép chép đúng link đó.
  - "35 học sinh Lớp 12A1 đã sẵn sàng tải về" là số bịa. Bốn thẻ "nội dung đã đóng gói" cố định (RLC, ném xiên, Fe + O₂, ADN), không liên quan tới bảng.
  - Cùng lỗi với nút QR trên dock đã sửa ở B18, nhưng còn sót ở Menu.
- **"Phân tích lớp" mở ứng dụng học sinh `?tab=HEATMAP`, một ma trận mẫu trình bày như số liệu thật:**
  - Có "Dữ liệu thử sai tổng hợp từ 40 học sinh", tên học sinh cụ thể (Nguyễn Văn An, Trần Thị Bình…), "Cảnh báo điểm nghẽn: 72% kẹt ở cân bằng Oxi".
  - Giáo viên dễ tưởng là lớp mình. Học sinh cũng mở được bằng link.
- Trong khi đó phân tích thật đã có ở trang quản lý: `/desk` hiện bài đang nhận và kiến thức yếu theo bài nộp.
- Bảng vẫn render ẩn hai chế độ demo cũ (`SocraticWorkspaceMode` 859 dòng, `ClassTelemetryMode`). Sau B26 không còn đường vào.

**Đã sửa.**
- Nút Menu đổi tên thành "QR xem lại tiết". Bấm vào là phát sự kiện `OPEN_RECAP_QR`; bảng mở đúng hộp `RecapQrModal` thật của B18: đóng gói nội dung trên bảng, mã `/r/<mã>`. Đã gỡ hộp giả.
  - Kiểm lại trên trình duyệt: ra mã thật `localhost:3002/r/…`, "Bài: Định luật Ôm: I = U / R".
- "03. Phân tích lớp (Trang quản lý)" mở `<trang quản lý>/desk`. Chưa đăng nhập thì sang đăng nhập rồi quay lại `/desk`.
- Ứng dụng học sinh: tab HEATMAP có nhãn vàng "Dữ liệu minh họa, không phải lớp thật", kèm chỉ chỗ xem phân tích thật.
- Thôi render hai chế độ demo ẩn trong bảng (component vẫn giữ).
- Test: `uxAnalyticsLinks.test.tsx`.

**Đề xuất phát triển.**
1. Một thẻ nhỏ "Lớp đang yếu" ngay trên bảng khi đã ghép tiết: 2–3 kiến thức yếu nhất của lớp lấy từ `/desk`. Bấm vào đưa một bài luyện đúng chỗ đó lên bảng (nối với Sinh đề ở B24).
2. Sau mỗi bình chọn hoặc thu bài trên bảng, ghi kết quả vào phân tích lớp (theo `kcIds` của mục giáo án). Phân tích sẽ có dữ liệu ngay trong tiết, không chỉ từ bài về nhà.
3. Gỡ hẳn `TeacherHeatmap` và dữ liệu mẫu khỏi ứng dụng học sinh, hoặc chuyển sang trang giới thiệu (/pitch), vì học sinh không cần màn hình phân tích lớp.

## B28. Học sinh vào lớp trên điện thoại (/join)

**Kịch bản.** Giáo viên mở "Lớp học" trên bảng (1920×1080), tạo phòng, đọc mã. Học sinh dùng iPhone 13 mở `/join/<mã>`, nhập tên "Lan", vào lớp. Giáo viên gửi câu hỏi có công thức ("Nghiệm của $x^2-5x+6=0$ là?", đáp án `$x=2;\ x=3$`…). Học sinh chọn, giáo viên công bố. Giáo viên mở thu bài "Giải $x^2-5x+6=0$". Học sinh viết một nét, nộp. Giáo viên đóng thu bài, rồi kết thúc lớp.

**Quan sát.**
- Luồng chạy trọn vẹn: sĩ số 1, bình chọn 100%, "1/1 đã nộp", "Lớp học đã kết thúc".
- Thẻ "Chờ giáo viên bật mô phỏng trên bảng…" luôn chiếm nửa màn hình đầu, kể cả khi đang có câu hỏi hay đang thu bài. Câu hỏi bị đẩy xuống giữa màn hình. Khi đang thu bài, thứ tự là khung viết, thẻ chờ, rồi kết quả cũ.
- Vừa vào lớp mà không có mô phỏng, học sinh chỉ thấy lời chờ "mô phỏng" và không biết sẽ có câu hỏi hay bài nộp.
- Công thức hiện thô (`$x^2-5x+6=0$`, `$x=2;\ x=3$`) ở cả đề, câu hỏi, đáp án, kết quả, trên điện thoại lẫn bảng giáo viên. Dòng xác nhận lặp lại đáp án thô "Bạn đã chọn "$x=2;\ x=3$"".

**Đã sửa.**
- Thứ tự theo việc cần làm:
  1. Câu hỏi đang mở
  2. Thu bài đang mở
  3. Mô phỏng
  4. Thu bài đã đóng
  5. Kết quả bình chọn
- Thẻ chờ chỉ hiện khi chưa có gì. Lời chào theo tên: "Chào Lan, bạn đã vào lớp. Câu hỏi, bài cần nộp hoặc mô phỏng của giáo viên sẽ hiện ngay tại đây."
- `MathText` cho câu hỏi, đáp án, kết quả (/join), đề thu bài (SubmitPad), và câu hỏi, kết quả, đề trên bảng giáo viên (ClassroomPanel, SubmissionsSection).
- Xác nhận bình chọn là "✓ Đã gửi lựa chọn (ô màu xanh)…", không nhắc lại đáp án thô.
- Kiểm thử: `uxJoin.test.tsx`.

**Đề xuất phát triển.**
- Rung nhẹ hoặc chuông khi có câu hỏi hay thu bài mới (Vibration API), vì học sinh hay để điện thoại úp.
- Đếm ngược do giáo viên đặt cho câu hỏi. Hiện "Còn 20 giây" trên điện thoại và bảng.
- Cho học sinh chụp ảnh vở để nộp bên cạnh viết tay (đã có OCR ở console).
- Nhớ phòng: tải lại trang thì tự vào lại với tên đã lưu, không phải bấm "Vào lớp" lần nữa.
- Chế độ "giơ tay"/"em chưa hiểu" một chạm, gom thành con số ẩn danh trên bảng.

## B29. Phòng thực hành ảo (/lab)

**Kịch bản.** Giáo viên Công nghệ mở `/lab` (mặc định "Đấu điện 3 pha"). Bấm "Mở bảng điều khiển", đọc nhiệm vụ, dùng "Đấu mẫu: Sao", đóng aptomat. Thử "Ngắn mạch" rồi đóng aptomat. Gỡ dây, nối tay bằng chuột (bấm cọc L1 rồi cọc U1). Mở "Đổi bài", duyệt bốn môn, tìm "con lac" và "thấu kính", chọn một bài Hóa (Na/Mg với nước) và xem lại đường dẫn `?bai=`.

**Quan sát.**
- Cảnh 3D, nhãn cọc và hướng dẫn chuột rõ ràng.
- Đấu sao báo "chạy đúng định mức, mỗi cuộn nhận 220 V, vỏ máy đã nối đất". Ngắn mạch báo "aptomat nhảy" kèm lý do.
- Nối dây bằng chuột chạy ("Đã đấu 1 dây"). Đổi bài giữ đúng `?bai=`, tải lại vẫn đúng bài.
- Bảng điều khiển khi thu gọn vẫn để một tấm nền trắng 340×74 px trống ở góc phải. Nó che giá treo trong cảnh và trông như lỗi tải.
- Ô tìm bó trong môn đang mở. Đang ở tab Kĩ thuật gõ "con lac" chỉ thấy "Con lắc ngược", không biết Vật lí có "Con lắc đơn". Gõ tên bài môn khác thì báo "không có trong môn này" và bắt người dùng tự đoán môn.

**Đã sửa.**
- Bảng điều khiển thu gọn chỉ còn nút "Mở bảng điều khiển ▾" (có bóng), không còn nền. Mở ra vẫn như cũ. Thêm `data-testid="lab-panel"` và `data-open`.
- Tìm bài: kết quả môn đang mở xếp trước, sau đó là nhóm "Ở môn khác · N bài" (tối đa 12) có chấm màu và tên môn. Chạm vào là mở bài và đổi `?bai=`. Khi không môn nào có thì thông báo là "ở môn nào". Placeholder ghi rõ phạm vi.
- Kiểm thử: `uxLab.test.tsx`.

**Đề xuất phát triển.**
- Bộ thí nghiệm quang học (thấu kính hội tụ/phân kì, khúc xạ) đang thiếu trong danh sách Vật lí, trong khi đây là bài thực hành bắt buộc của chương trình.
- Nút "Chiếu lên bảng": mở bài lab trong nửa bảng (đã có `?nhung=1`) ngay từ thẻ dẫn trên bảng, thay vì mở tab mới.
- Ghi lại kết quả đo (bảng số liệu) để xuất cho học sinh làm báo cáo thực hành.
- Chế độ "học sinh làm, giáo viên xem": đồng bộ trạng thái thí nghiệm qua phòng học như mô phỏng ở B28.

## B30. Trang đứng riêng: /xem, /demo, /pitch

**Kịch bản.**
- `/xem`: học sinh trên iPhone 13 mở `/xem?id=PHYS_SHM`, đúng trang mà app học sinh nhúng ở tab "Học theo SGK". Thử thêm mã sai, mã trống và một bài thực hành (`PHYS_LAB_HOOKE`, phải chuyển sang `/lab`). Sau đó quét cả 127 mô phỏng không phải bài thực hành trong danh mục SGK ở bề rộng điện thoại, tìm phần tử tràn ngoài màn hình mà không nằm trong khung cuộn.
- `/demo`: người thuyết trình mở `/demo`, bấm H xem tên cảnh, Space để phát, rồi gõ sai `?scene=zz`.
- `/pitch`: chiếu bộ slide, sang slide 4, tải lại trang. Xem thêm trên điện thoại.

**Quan sát.**
- `/xem` trên điện thoại bị cắt mép trái. Khung mô phỏng căn giữa (`justify-center`) nên phần rộng hơn màn hình tràn đều hai bên. Mất chữ đầu ở "x = 6 cm · v…" và "Xem kết luận"; nút 3D/2D lệch.
- Hàng công thức đẩy nút α và nút sửa ra ngoài khung bị `overflow-hidden`. Bảng tuần hoàn (CHEM_PERIODIC_TABLE) tràn 125 px mỗi bên. Ô chọn ở CHEM_REDOX tràn 7 px. Ô số của thanh trượt bị đẩy ra ngoài.
- Sau khi hết tràn mới lộ ra lỗi chip "a ⇄ \alpha". Chip này đề nghị đổi chữ "a" trong tiêu đề `\text{Dao động điều hòa…}` thành α, và hiện hai lần giống hệt nhau.
- Mã `/xem` sai hoặc trống chỉ báo "Không tìm thấy mô phỏng """, không nói phải làm gì.
- `/demo?scene=zz` báo "Chưa có cảnh nào: chạy record.py…". Câu này sai: có 27 cảnh, chỉ là gõ nhầm mã.
- `/pitch` tải lại thì về slide 1. Chạm nửa trái/phải và phím mũi tên đều chạy; điện thoại hiện slide co lại kiểu letterbox, đọc được.

**Đã sửa.**
- Khung mô phỏng (`engine-canvas-container`) giới hạn con trực tiếp `[&>*]:min-w-0 [&>*]:max-w-full`. Một sửa cho mọi họ mô phỏng: SceneLab, bảng tuần hoàn…
- SceneLab `w-full min-w-0`. Hàng tiêu đề và công thức `min-w-0` và tự xuống dòng. TapAndSwapOCR co và xuống dòng.
- Thanh trượt StemModelEngines: input `min-w-0`, nhãn số `shrink-0`. Ô chọn và ô chữ của Controls `min-w-0`.
- Quét lại 127 mô phỏng ở 390 px: không còn phần tử nào tràn ra ngoài khung. Chỉ còn nhãn 3D sát mép cảnh bị khung cảnh cắt (xem đề xuất).
- `ocrConfusions`:
  - Mới có `maskTextRuns`: bỏ qua chữ trong `\text{…}`, `\mathrm{…}`, `\textbf{…}`, `\textit{…}`, `\operatorname{…}`.
  - Mỗi ký hiệu chỉ một chip.
  - `swapTokenInFormula` không đổi nhầm chữ nằm trong `\text`.
- `/xem` mã sai hoặc trống: "Mô phỏng này không còn hoặc đã đổi tên." hoặc "Chưa chọn mô phỏng nào.", kèm hướng dẫn quay lại danh sách (`xem-missing`).
- `/demo` lọc rỗng: liệt kê mã cảnh có sẵn kèm ví dụ đường dẫn (`demo-empty`). Chỉ khi không có cảnh nào mới nhắc ghi cảnh.
- `/pitch` ghi số slide lên `#n`. Tải lại hay gửi link vẫn mở đúng slide.
- Kiểm thử: `uxStandalone.test.tsx`.

**Đề xuất phát triển.**
- Kẹp nhãn 3D (VTCB, tên chất…) vào trong khung cảnh khi chiếu ra sát mép, hoặc ẩn bớt nhãn trên màn hình hẹp. Hiện các nhãn ở BIO_PEDIGREE, CHEM_ALKALI_EARTH… bị cắt nửa.
- `/xem` cho học sinh: ẩn công cụ của giáo viên (Swap OCR, sửa công thức, "Lớp học") bằng tham số `?hoc=1` mà app học sinh tự gắn.
- `/pitch`: vuốt trái/phải trên điện thoại, chế độ người thuyết trình (ghi chú, đồng hồ) ở cửa sổ thứ hai.
- Thêm phép quét tràn 390 px vào CI (script Playwright như B30) để mô phỏng mới không làm hỏng trải nghiệm điện thoại.

---

# Đợt C: xử lý các mục còn ghi nhận sau B01–B30

## C1. Thanh trạng thái AI (góc trên phải)

**Quan sát.** Thanh trạng thái dùng thuật ngữ của người lập trình: "Backend OK · Cần khóa Gemini", "5 engines", "Render ngủ / Ngoại tuyến", "Neural ONNX Offline", "AI Vision · Gemini 2.5", "⚡ 2 keys". Chú thích khi rê chuột ghi "Engine registrations", "Live classroom connections". Giáo viên không biết bảng còn dùng được gì hay phải làm gì.

**Đã sửa.** Thanh giờ nói theo việc giáo viên làm:
- "AI sẵn sàng".
- "Đọc chữ viết tay sẵn sàng · AI chưa có khóa" (màu hổ phách).
- "Chưa có khóa AI · chạm để thêm".
- "Đang kết nối máy chủ AI…" và "Máy chủ AI đang khởi động (30–60 giây)…".
- "Mất kết nối AI · bảng vẫn viết được".
- Bỏ ô đếm engines. Ô học sinh ghi "N HS", ô khóa ghi "⚡ N khóa". Chú thích khi rê chuột bằng tiếng Việt. Chữ trạng thái đổi từ phông mono sang phông thường cho dễ đọc.
- Lời nhắc ở "Bài tương tự" trỏ đúng nhãn mới.
- Kiểm thử: `uxHealthRail.test.tsx`.

**Đề xuất.** Hộp cài đặt AI (`AiBackendConfigModal`) vẫn là màn hình kỹ thuật (Tầng 1/2/3, Rate Limit). Nên tách thành hai lớp: "Dán khóa AI" cho giáo viên, phần chẩn đoán gập lại cho người phụ trách kỹ thuật.

## C2. Chuẩn bị của tiết giữ công thức của bài

**Kịch bản.** Thầy giáo Vật lí soạn giáo án "Chuyển động ném ngang" (qua API console) gồm:
- Bài 1 có công thức đi kèm `L = v_0\sqrt{\dfrac{2h}{g}}`.
- Bài 2 có số liệu trong `$…$`.
- Câu hỏi nhanh có `$h$`, `$L$`.

Thầy tạo tiết, ghép bảng, mở "Chuẩn bị của tiết", dựng trang bảng.

**Quan sát (trước khi sửa).**
- `parsePrep` bỏ trường `latex` của mục bài, nên công thức đi kèm biến mất cả ở bảng lẫn ở danh sách.
- Đề có `$v_0 = 10$` được gói nguyên vào `\text{…}`, nên trên bảng lộ dấu `$`.
- Danh sách trong bảng chuẩn bị cũng hiện `$…$` thô.

**Đã sửa.**
- `parsePrep` giữ `latex` (bỏ chuỗi rỗng). Kiểu `PrepPlanItem` có `latex?`.
- `planPages.itemBlocks`: đề có `$` thì dựng từng dòng bằng `problemStrokes` (dùng chung với "Bài tương tự" ở B24, nhãn `\textbf{Bài n.}`). Công thức đi kèm thành khối KaTeX riêng ngay dưới đề.
- PrepPanel: đề và câu hỏi nhanh dùng `MathText`, công thức đi kèm hiện bằng `MathView` (`prep-problem`).
- Trình duyệt: bảng có 3 khối KaTeX, không còn dấu `$`.
- Kiểm thử: `uxPrepLatex.test.tsx`.

**Đề xuất.** Đề dựng bằng KaTeX dùng phông có chân, chữ thường của bảng dùng phông không chân. Nên đưa chữ tiếng Việt trong đề về cùng phông với bảng (tách khối chữ và khối công thức trên cùng một dòng) cho đồng bộ.

## C3. Nhãn 3D ở mép cảnh

**Kịch bản.** Mở lại các mô phỏng B30 từng báo "nhãn bị cắt" (BIO_PEDIGREE, CHEM_ALKALI_EARTH, CHEM_ATOM_STRUCTURE, CHEM_REDOX, BIO_BIOMOLECULES, PHYS_FISSION_REACTOR) trên iPhone 13. Sau đó quét cả 127 mô phỏng SGK trên iPhone SE (320 px, màn hẹp nhất). Lần này chỉ đo nhãn đang hiện, so với khung cảnh chứa nó.

**Quan sát.**
- Không nhãn nào đang hiện bị tràn. Các "nhãn bị cắt" ở B30 là báo nhầm: phép quét đếm cả nhãn đang ẩn (opacity 0, chưa đặt chỗ).
- `layoutLabels` vốn đã kẹp nhãn vào khung, cách mép 4 px.
- Còn một lỗ hổng thật: nhãn rộng hơn chính khung cảnh. Hàm kẹp trái xong lại kẹp phải, đẩy nhãn lọt ra mép trái.

**Đã sửa.**
- Nhãn và nhãn chữ trơn có `max-w-[calc(100%-8px)]`, dài quá thì cắt bằng "…".
- Thẻ thông tin `max-w-[min(260px,calc(100%-8px))]`.
- Kiểm thử: `uxLabelEdge.test.ts` (kẹp ở mép, nhãn đúng bề rộng tối đa nằm trọn trong khung).

**Đề xuất.** Nhãn bị cắt "…" nên hiện đủ khi chạm vào (thẻ nổi), để học sinh trên điện thoại vẫn đọc được tên đầy đủ.

## C4. Mô phỏng ở chế độ học sinh (`/xem?hoc=1`, `/join`)

**Kịch bản.** Học sinh mở một mô phỏng từ tab "Học theo SGK" của app học sinh (trang `/xem` nhúng trên iPhone 13), rồi mở "Thêm".

**Quan sát (trước khi sửa).** Học sinh thấy toàn bộ công cụ của giáo viên:
- ô đổi phương án OCR "Swap" và nút sửa công thức (trên tiêu đề, vốn không phải công thức em viết);
- "Lớp học" (chữ to để chiếu cho cả lớp);
- trong "Thêm": "Mô hình Engine Chuẩn / Đồ họa AI Sinh động" (cần khóa AI) và "Smart Notes" (đóng gói bài giảng gửi sang app học sinh).

Màn `/join` của học sinh trong lớp cũng vậy.

**Đã sửa.**
- `SimulationWidget` có prop `student`: ẩn TapAndSwapOCR, nút "Lớp học", chọn đồ họa AI, nút Smart Notes. Giữ "Gợi ý Socratic", "Đặt lại", mức kiến thức "Chuẩn THPT / Chuyên sâu".
- `/xem` đọc `?hoc=1`. App học sinh (`SgkLibrary.itemHref`) luôn gắn `&hoc=1`. `/join` luôn ở chế độ học sinh.
- Giáo viên mở `/xem` không có tham số vẫn đủ công cụ.
- Kiểm thử: `uxStudentView.test.tsx`, `sgkLibrary.test.tsx` (student-app).

**Đề xuất.** Gợi ý thao tác trong cảnh 3D ghi "lăn để phóng" (cho chuột). Trên màn cảm ứng nên đổi thành "chụm hai ngón để phóng".

## C5. Dọn mã chế độ cũ

- Gỡ `components/modes/SocraticWorkspaceMode.tsx` (859 dòng demo tĩnh: điểm Eureka, sóng âm giả). Từ B26/B27 không còn đường nào vào và không còn file nào import.
- **Giữ nguyên có chủ đích:** `components/modes/ClassTelemetryMode.tsx` và `components/analytics/**` nằm trong danh sách "cấm sửa" của `.ai/HANDOFF.md`, thuộc luồng khác. Bảng không còn render chúng (B27), nhưng xóa file là việc của luồng sở hữu.
- **Lưu ý ranh giới:** B30 đã sửa `components/pitch/Deck.tsx`, thuộc phạm vi luồng video/slide (phần B của HANDOFF). Thay đổi chỉ thêm việc giữ số slide trên `#n` của đường dẫn, không đổi nội dung slide hay bản in PDF.

# Đợt D: ba mục còn lại sau đợt C

## D1. Gợi ý thao tác cảnh 3D trên màn cảm ứng

**Kịch bản.** Giáo viên đứng ở bảng tương tác, học sinh cầm điện thoại (iPhone 13), mở một cảnh 3D (`/xem?id=PHYS_LAB_HOOKE`).

**Quan sát (trước khi sửa).** Góc dưới cảnh luôn ghi "Kéo nền để xoay · lăn để phóng · …". Màn cảm ứng không có bánh xe chuột, nên người dùng không biết phải phóng to bằng cách nào. OrbitControls vốn đã hỗ trợ chụm hai ngón.

**Đã sửa.**
- `Stage3D` có hàm `stageHint(touch)`. Khi mở cảnh, nếu `matchMedia('(pointer: coarse)')` đúng thì dùng lời cho cảm ứng: "Vuốt để xoay · chụm hai ngón để phóng · kéo vật có chấm cam để thao tác".
- Lần chạm đầu tiên (`pointerType === 'touch'`) cũng chuyển sang lời cho cảm ứng. Dùng chuột thì chuyển lại "lăn chuột để phóng", hợp với bảng lai có cả chuột và cảm ứng.
- Đã kiểm tra trên trình duyệt: iPhone 13 hiện lời cho cảm ứng, máy bàn 1280×720 hiện lời cho chuột.
- Kiểm thử: `uxTouchHint.test.ts`.

## D2. Hộp "Khóa AI cho bảng"

**Kịch bản.** Giáo viên lần đầu mở bảng. Thanh trạng thái báo "Chưa có khóa AI · chạm để thêm", giáo viên chạm vào.

**Quan sát (trước khi sửa).** Hộp có tiêu đề "Kiểm tra & Cấu hình Bể Khóa AI (Multi-Key & OpenRouter)". Mở ra là ô "Backend URL", sau đó tới: hạn mức Free Tier, RPM, failover OpenRouter, "Thử Nhận Diện & Kiểm Tra Tự Động Xoay Key", "Cơ chế bảo vệ 3 tầng". Hộp không nói lấy khóa ở đâu, khóa để làm gì, hay không có khóa thì sao.

Khóa hiện ra rõ chữ trong một textarea, trong khi bảng thường đang chiếu cho cả lớp. Trên điện thoại, thanh công cụ trên cùng của bảng che phần đầu hộp.

**Đã sửa.**
- Lớp cho giáo viên gồm:
  - tiêu đề "Khóa AI cho bảng";
  - hai dòng nói rõ không có khóa vẫn làm được gì, có khóa làm thêm được gì;
  - ba bước lấy khóa, kèm liên kết tới trang lấy khóa của Google;
  - một ô "Khóa AI".
- Ô khóa ẩn ký tự (`type=password`), có nút "Hiện/Ẩn". Dòng trạng thái `keyHint` nói bằng lời thường: chưa có khóa, khóa quá ngắn, khóa không bắt đầu bằng "AIza", hoặc có nhiều khóa thì bảng tự đổi khóa.
- Nút chính là "Lưu khóa". Nút phụ là "Để sau", hoặc "Đóng" khi máy đã có khóa.
- Toàn bộ phần kỹ thuật được thu vào mục "Cài đặt nâng cao (dành cho kỹ thuật viên)", mặc định đóng. Phần này gồm: địa chỉ máy chủ và kiểm tra kết nối, ghi chú hạn mức, khóa OpenRouter, thử nhận dạng, cơ chế 3 tầng. Cách lưu và đồng bộ khóa lên máy chủ giữ nguyên.
- Hộp nổi trên thanh công cụ (z-[200]). Hàng địa chỉ máy chủ xuống dòng được nên không tràn ngang ở 390px.
- Đã kiểm tra trên trình duyệt: 1280×720 và iPhone 13, không còn tràn ngang khi mở phần nâng cao.
- Kiểm thử: `uxAiConfig.test.tsx`.

## D3. Bài thực hành quang học trong `/lab`

**Kịch bản.** Giáo viên Vật lí chuẩn bị tiết "Khúc xạ ánh sáng" và "Thực hành đo tiêu cự của thấu kính hội tụ" (KHTN 9, chương Ánh sáng). Giáo viên mở `/lab` và tìm "thấu kính", rồi "khúc xạ".

**Quan sát (trước khi sửa).** Cả hai lần tìm đều không có kết quả. 26 bài thực hành SGK Vật lí đều là cơ, nhiệt, điện, sóng. Bài quang học duy nhất là "Căn chỉnh laser" (thí nghiệm khám phá bằng gương phẳng), không đo được i, r hay f.

Bài SGK dựng trên bộ dụng cụ Blender (`public/models/bench-phys.glb`). Thư mục `public/**` nằm trong danh sách cấm sửa của HANDOFF, nên không thêm dụng cụ vào GLB được.

**Đã sửa.** Thêm hai bài, dựng bằng khung mô phỏng điều khiển tay (`HandsSims3D`). Cảnh 3D tạo hoàn toàn bằng hình khối nên không cần tệp mô hình mới.
- **Khúc xạ ánh sáng và phản xạ toàn phần** (`refraction`):
  - Dụng cụ: bảng chia độ tròn, khối bán trụ (khay: nước, thủy tinh, kim cương), laser chiếu vào tâm, pháp tuyến nét đứt, cung góc i và r.
  - Chiều "Không khí → khối": tia gãy lại gần pháp tuyến, bảng hiện sin i / sin r = n.
  - Chiều "Khối → không khí": tia ló gãy xa pháp tuyến và mờ dần. Tia phản xạ sáng dần theo công thức Fresnel.
  - Bài đạt khi tìm đúng góc mà tia ló vừa biến mất, lệch không quá 1,5°. Góc giới hạn: thủy tinh 41,8°, nước 48,8°, kim cương 24,4°.
- **Đo tiêu cự của thấu kính hội tụ** (`lens-focal`):
  - Dụng cụ: giá quang học có thước cm, vật sáng AB, thấu kính, màn chắn. Giá đặt chéo trên bàn để mặt màn quay về phía người nhìn.
  - Có ba tia đặc biệt và các tiêu điểm F, F′.
  - Ảnh trên màn là một mảng sáng nhòe; khi màn tới đúng chỗ ảnh, mảng co lại thành mũi tên ngược chiều rõ nét. Bảng báo "vệt sáng rộng … mm".
  - Ảnh nét (lệch không quá 1 cm) thì bảng tính f = d·d′/(d + d′).
  - Khay có thấu kính A, B, C (rìa mỏng, chưa biết f) và D (rìa dày, phân kì). Thấu kính D, hoặc vật đặt trong khoảng tiêu cự, không bao giờ cho ảnh trên màn; khi đó cảnh vẽ đường kéo dài của tia tới ảnh ảo.
- Cả hai bài nằm trong nhóm "Thực hành theo sách giáo khoa" của môn Vật lí. Mỗi bài có:
  - đầu bài ghi tên bài KHTN 9;
  - Tự tay thử / Em sẽ thấy / Kết luận;
  - tab Hướng dẫn 4 bước, mỗi bước có số liệu để học sinh tự kiểm tra.
- Phòng thực hành nói chung: tham số chọn bằng bộ phận hiện tên bộ phận (ví dụ "B (rìa mỏng)"), không hiện số. Hiện số sẽ lộ đáp án là tiêu cự cần đo.
- Đã kiểm tra trên trình duyệt:
  - tìm "thấu kính" và "khuc xa" đều ra bài;
  - "Đặt giá trị mẫu" thì đạt;
  - dịch màn thấy ảnh nhòe rồi nét, vật trong tiêu cự thì không có ảnh;
  - iPhone 13 không tràn ngang; không có lỗi console.
- Kiểm thử: `uxOptics.test.tsx` gồm số liệu Snell, góc giới hạn, Fresnel và 1/f = 1/d + 1/d′ so với SGK, danh mục, bảng điều khiển. Ngoài ra khung chung `handsSims.test.tsx` (mẫu đạt, khay chọn được) và `labManual.test.tsx`.

**Đề xuất.** Khi luồng sở hữu `public/**` cập nhật bộ GLB, có thể thay hình khối bằng mô hình dụng cụ thật (đèn laser, giá quang học). Logic bài không cần đổi.

# Đợt E: các đề xuất còn để ngỏ

## E1. Cảnh 3D trên điện thoại: nhãn bị ẩn, dải trạng thái, câu gợi ý

**Kịch bản.** Học sinh mở bài "Khúc xạ ánh sáng" trong `/lab` trên điện thoại 320 px.

**Quan sát (trước khi sửa).**
- C3 dự đoán nhãn dài sẽ bị cắt "…". Đo thật ở 320 px thì không nhãn nào bị cắt. Nhãn đè nhau thì `layoutLabels` **ẩn hẳn**: "Laser", "i = 30,0°", "Khối bán trụ thủy tinh" và các vật trên khay biến mất. Học sinh không có cách nào biết vật đó là gì.
- Dải trạng thái của phòng thực hành có bề rộng `calc(100vw-520px)`, bị âm khi màn dưới 520 px. Các thẻ dồn thành một cột chữ dọc ("khí → thủy tinh: i = 30,0°…" mỗi dòng một từ) che giữa cảnh.
- Câu gợi ý thao tác (D1) nằm góc phải dưới, chồng lên khung chú thích. Chữ sáng trên sàn sáng nên gần như không đọc được.

**Đã sửa.**
- **Chạm để xem tên:** chạm (không kéo) gần điểm neo của một nhãn đang bị ẩn vì chật (trong 32 px) thì tên hiện ngay trên ngón tay, tự ẩn sau 4 giây.
  - Hàm `nearestHiddenLabel` dùng cờ `data-crowd` mà bố cục đã đánh sẵn.
  - Nhãn bị cắt "…" thì chạm đúng nhãn đó cũng hiện toàn văn (`truncatedLabelAt`).
  - Nhãn vẫn không bắt chuột nên kéo xoay cảnh không bị chặn. Thẻ tên tự canh trái, giữa hoặc phải theo chỗ chạm để không tràn khung.
- **Dải trạng thái:** dưới `lg` là một dải ngang ngay dưới thẻ tên bài, bề rộng cả khung. Trên điện thoại chỉ giữ dòng trạng thái, vì các số đo đã có trên núm vặn và trong bảng điều khiển. Màn rộng giữ như cũ.
- **Câu gợi ý:** ở cảnh đầy khung, câu gợi ý nằm cùng cột, ngay dưới khung chú thích, có nền tối riêng.
- Đã kiểm tra trên trình duyệt:
  - 320 px: chạm quanh cảnh hiện đúng "Laser", "i = 30,0°", "Khối bán trụ thủy tinh";
  - dải trạng thái một dòng ở 320, 390 và 820 px, bốn thẻ ở 1280 px;
  - không tràn ngang, không lỗi console.
- Kiểm thử: `uxLabelTap.test.ts`.

## E2. Đề bài chữ lẫn công thức trên trang bảng dựng từ giáo án

**Vai giáo viên Vật lí 10.** Tôi dựng trang bảng từ giáo án "Ném ngang", rồi đứng cách bảng 3 m nhìn lại.
- "Bài 1" (chữ thường) dùng phông không chân của bảng. "Bài 2" lại có phần chữ bị KaTeX vẽ bằng phông có chân, to hơn khoảng 1,2 lần, nên hai bài trông như của hai người soạn.
- Bài 2 bị xuống dòng sớm, "m/s." rớt một mình xuống dòng hai.
- Câu hỏi nhanh để lộ nguyên dấu: "Câu hỏi: Nếu tăng $h$ lên 4 lần thì $L$…".

**Đã sửa.**
- Dòng đề bài có id riêng (`PROB_PREFIX` = `tex-prob-`). Ở các dòng này, lớp hiển thị cho phần chữ (`\text`, `\textbf`) dùng phông Plus Jakarta Sans của bảng và cỡ 1em. Công thức vẫn dùng phông toán của KaTeX.
- Hệ số ước lượng bề rộng (`widthOf`) được chỉnh lại theo bề rộng đo trên trình duyệt: chữ 0,52 em, công thức 0,5 em (trước là 0,62 và 0,75). Câu đề bài ví dụ giờ vừa một dòng.
- Câu hỏi nhanh và các phương án có `$…$` được dựng bằng KaTeX giống đề bài. Phương án chỉ có chữ thì giữ khối chữ thường.
- Đã kiểm tra trên trình duyệt ở 1920 px:
  - trang 3: Bài 1 và Bài 2 cùng phông, cùng cỡ, Bài 2 nằm trên một dòng;
  - trang 4: "Câu hỏi: Nếu tăng h lên 4 lần thì L…" không còn dấu $;
  - không lỗi console.
- Kiểm thử: `uxProbFont.test.ts`.

## E3. Nhãn trên giá quang học khi vật đặt sát thấu kính

**Vai học sinh lớp 9, bài "Đo tiêu cự".** Tôi kéo vật lại gần thấu kính (d ≈ 8 cm) để xem ảnh ảo.
- Nhãn "d = 8 cm" nằm ngay giữa vật và thấu kính, đè lên chữ F và hộp đèn.
- "Vật sáng AB" chồng sát dưới "Thấu kính B".
- Hai nhãn núm vặn dài ("Khoảng cách vật – thấu kính d: 7.8 cm", "Khoảng cách thấu kính – màn d′: 50.0 cm") đè lên nhau và lên chữ "Ổ lắp".
- Số đo màn ghi "màn: 50 cm", trong khi công thức lại dùng d′.

**Đã sửa.**
- **Thước đo:** d và d′ thành hai vạch kích thước có gạch đầu mút, nằm trước mép giá, thấp hơn trục chính. Chữ "d = … cm" và "d′ = … cm" đặt giữa mỗi vạch, nên vật ở sát thấu kính cũng không đè lên F, tia sáng hay vật.
- **Nhãn vật:** "Vật sáng AB" chuyển sang bên trái vật, ngang thân mũi tên, tách khỏi nhãn thấu kính phía trên.
- **Màn hẹp:** dưới 640 px không hiện chữ số đo trên thước, vì cả giá chỉ rộng khoảng 100 px. Vạch thước vẫn giữ; số đo đã có ở dòng chú thích dưới cảnh và trên núm vặn.
- **Núm vặn:** `SimParam` có thêm trường tùy chọn `short` (kí hiệu ngắn). Núm trong cảnh ghi "d = 7.8 cm", "d′ = 50.0 cm", "i = 30.0 °". Tên đầy đủ vẫn ở bảng điều khiển và dải trạng thái. Bài không khai `short` giữ nguyên như cũ.
- Đã kiểm tra trên trình duyệt:
  - 1280 px, d = 8 cm: không nhãn nào đè lên nhau;
  - 390 px: chỉ còn chạm mép dưới 10 %, trong mức cho phép của bộ xếp nhãn;
  - không lỗi console.
- Kiểm thử: `uxLensLabels.test.ts`.

# Đợt F — mô hình 3D cơ thể người (tim, tiêu hóa, hô hấp, mắt, tai, nephron)

## F1. Mô hình to, đậm, chú giải nổi ngay trên mô hình

**Vai giáo viên Sinh 8, "Trực quan" hệ tiêu hóa trên bảng.**
- Khung 3D chỉ chiếm nửa trái (cột phải là bảng thông tin), mô hình chỉ chiếm khoảng 1/3 khung.
- Vật liệu nhạt, trong như kính: phổi đặt độ đục 0,5; khi chọn một bộ phận thì mọi bộ phận khác chỉ còn 40 % độ đục, và bộ phận được chọn bị phủ màu cam làm bạc màu.
- Hạt thức ăn / khí nhỏ (0,1), lại bị cơ quan che khi đi bên trong.
- Muốn đọc thông tin phải nhìn qua lại giữa mô hình và cột bên phải.

**Đã sửa.**
- **Bố cục 3D:** mô hình chiếm cả bề ngang, cao `min(68vh, 620px)`. Các nút (Đi theo, Bộ phận tiếp, Ẩn đường chảy, Mặt ngoài/Bổ dọc, 3D/2D) gom thành một hàng gọn phía trên. Bản 2D giữ bố cục cũ.
- **Máy quay tự canh** theo hộp bao của mô hình (`fitBoxDistance`), canh lại khi khung đổi tỉ lệ nếu người dùng chưa phóng to/thu nhỏ. Bỏ sương mù sân khấu để mô hình không bạc màu.
- **Vật liệu và ánh sáng:**
  - độ đục tối thiểu 0,62 cho vật liệu trong suốt của mô hình;
  - đèn gắn vào máy quay và đèn viền, nên xoay tới mặt sau vẫn sáng rõ khối;
  - bộ phận được chọn giữ màu thật, có viền sáng nhẹ theo màu của chính nó;
  - các bộ phận khác mờ còn 0,32 và ngả xám, vẫn thấy vị trí.
- **Tương tác:** hạt to hơn, tự phát sáng, vẽ đè (thấy cả khi đi trong ống). Thêm vệt đường đi mờ cho trọn lộ trình. Khi đang xem một bộ phận thì hạt và vệt nhạt đi để không che bộ phận đó. Khi chưa chọn bộ phận nào, tên nhỏ hiện trên từng bộ phận.
- **Thẻ chú giải nổi** (`Kit.callout`, `placeCallout` trong `Stage3D`) gồm tên, mô tả và bảng enzyme/sản phẩm, đặt ngay cạnh bộ phận, có đường dẫn và chấm neo:
  - neo vào đỉnh lưới gần tâm bộ phận nhất, nên ruột hình chữ U không bị neo vào khoảng trống;
  - né cả mô hình nếu bên cạnh còn chỗ, không thì né bộ phận đang xem; cũng né chú thích và nút ở mép khung;
  - khi xoay: thẻ trượt mượt tới chỗ mới; điểm neo ở dải giữa khung thì thẻ giữ phía cũ, không lật qua lại; không bao giờ tràn khung; điểm neo ra ngoài khung thì ẩn đường dẫn;
  - chạm hoặc cuộn trong thẻ không xoay cảnh và không bỏ chọn;
  - khung hẹp hơn 520 px: thẻ thành tấm ở đáy khung, mô hình tự thu vào phần trống phía trên.
- Bản chữ của thẻ nằm trong `anatomy-info` (sr-only, aria-live) cho trình đọc màn hình.
- Đã kiểm tra trên trình duyệt:
  - 6 cảnh ở 1280 px; tiêu hóa ở 390 px;
  - xoay ngang 24 bước (đủ 360°), nghiêng 6 bước, phóng sát: thẻ luôn trong khung, 0 lần lật, đường dẫn luôn bắt đầu từ mép thẻ;
  - chạm vào thẻ không bỏ chọn;
  - không lỗi console.
- Kiểm thử: `uxOrganCallout.test.tsx`.

## F2. Thấu kính phân kì và tính chất các điểm đặc biệt

**Vai giáo viên Vật lí 11.** Tôi viết "thấu kính phân kì", "f = −20" hoặc "−1/f = 1/d − 1/d′" rồi bấm Trực quan.
- Lúc nào cũng ra thấu kính hội tụ; phép tính dùng f dương nên ảnh sai.
- Chỉ vẽ 2 tia, không có tia qua tiêu điểm. Ảnh ảo vẽ như ảnh thật, không có đường kéo dài.
- Không có 2F, 2F′ và O; không nói tính chất ảnh theo vùng đặt vật.
- Vật đặt xa (d = 350) thì ra ngoài khung.

**Đã sửa.**
- **Nhận dạng:** `legacyTemplates.DIVERGING` nhận "phân kì / phân kỳ / phan ki", "rìa dày", "kính cận", "f = −…", "−1/f", "D = −…". Mô phỏng có thêm thanh "Loại thấu kính (1 hội tụ · −1 phân kì)" để đổi qua lại ngay trên hình.
- **Logic thuần** `utils/thinLens.ts`:
  - `thinLensImage`: d′, k, thật/ảo, cùng/ngược chiều, lớn/nhỏ/bằng vật;
  - `lensCase`: vùng đặt vật (d > 2f, d = 2f, f < d < 2f, d = f, d < f; phân kì: mọi d), câu tính chất ảnh theo SGK và ứng dụng (máy ảnh, máy chiếu, photocopy, đèn pha, kính lúp, kính cận);
  - `principalRays`: ba tia đặc biệt, kèm đường kéo dài nét đứt khi ảnh ảo; với phân kì, tia song song có đường kéo dài qua F′;
  - `specialPoints`: tính chất của O, F, F′, 2F, 2F′ theo loại thấu kính.
- **Hình vẽ:**
  - thấu kính phân kì rìa dày, có kí hiệu mũi tên hai đầu (hội tụ hướng ra, phân kì hướng vào);
  - đánh dấu O, F, F′, 2F, 2F′;
  - ba tia màu riêng; ảnh thật nét liền, ảnh ảo nét đứt;
  - tự thu phóng để thấy cả vật, 2F, 2F′ và ảnh; vật và ảnh phóng đại cùng vừa khung;
  - thẻ trên cùng ghi loại thấu kính, vùng đặt vật, tính chất ảnh, f, d, d′, k và ứng dụng;
  - chú giải dưới đáy ghi tính chất ba điểm đặc biệt, màu trùng màu tia.
- Đã kiểm tra trên bảng 1920 px với 5 trường hợp: phân kì d = 200 và d = 60; hội tụ d = 150, d = 60 (kính lúp) và "−1/f = 1/d − 1/d′". Ba tia (hoặc đường kéo dài của chúng) gặp nhau đúng ở B′; không lỗi console.
- Kiểm thử: `uxLensDiverging.test.ts`.

# Đợt H — atlas cơ thể người: viết tên cơ quan nào cũng ra, từ cả hệ đến từng phần nhỏ

## H1. Gan, ruột, hệ thần kinh, cơ thể người không ra trực quan; không xem được chi tiết một cơ quan

**Vai giáo viên Sinh 8 (KHTN 8).** Tôi viết "dạ dày" thì được hệ tiêu hóa. Nhưng:
- viết "gan", "ruột", "ruột non", "phổi", "thận", "não", "tủy sống", "cơ thể người" thì không ra gì;
- viết "hệ thần kinh" thì ra **thấu kính** (bộ sửa chữ gần đúng coi "hethankinh" ≈ "thaukinh");
- đã ra hệ tiêu hóa thì không biết đang nói cơ quan nào, mọi cơ quan cùng một độ đậm;
- không có chỗ xem chi tiết một cơ quan (dạ dày: thượng vị, hạ vị, môn vị, dịch vị…).

**Đã sửa.**
- **Chỉ mục cơ quan** `utils/presets/bodyAtlas.ts` `matchOrgan`, gần 60 mẫu:
  - Viết tên một cơ quan thì mở sơ đồ 3D của **cả hệ chứa nó**, cơ quan đó được chọn sẵn qua `blueprint.meta.focus`. Cơ quan được chọn có màu đậm, tươi hơn và viền sáng nhịp nhàng; các phần khác ngả xám, mờ.
  - Viết tên một phần nhỏ ("môn vị", "dịch dạ dày", "thượng vị", "hạ vị", "tá tràng", "nhung mao", "tiểu thùy gan", "thùy trán", "chất xám", "rễ sau", "bàng quang"…) thì mở **thẳng khung chi tiết**, phần đó được chọn.
  - So khớp **có dấu** khi chữ viết có dấu, nên "gần đúng", "phơi nắng", "tại sao", "phôi thai", "than đá" không thành gan, phổi, tai, thận. Chữ không dấu ("gan", "da day", "he than kinh") vẫn nhận.
  - Bộ sửa gần đúng `matchViName` không "sửa" chữ có tên cơ quan thành tên mô phỏng khác.
  - Trang `/xem` nhận thêm `?q=<cơ quan>`, ví dụ `/xem?q=môn vị`.
- **Hai sơ đồ mới** (ANATOMY_FLOW, 3D dựng thủ tục trong `Scenes3DBody.tsx`, không thêm .glb):
  - `BIO_NERVOUS_SYSTEM`: bóng người với đại não, tiểu não, thân não, tủy sống, dây thần kinh (tay, chân, liên sườn, mặt) và chuỗi hạch giao cảm; hạt cam là xung thần kinh từ tay về tủy rồi lên não.
  - `BIO_HUMAN_BODY`: 7 hệ đặt đúng chỗ (thần kinh, tuần hoàn, hô hấp, tiêu hóa, bài tiết, nội tiết, vận động). Chạm một hệ thì tô cả hệ; chạm lại thì mở sơ đồ riêng của hệ đó. Hộp sọ chỉ có nửa sau nên không che não.
- **Khung chi tiết cơ quan:** chạm lại cơ quan đang chọn, hoặc bấm nút "🔍 Xem chi tiết: …" trên thanh công cụ hay ngay trong thẻ nổi (`CalloutInfo.action`), thì khung chỉ còn cơ quan đó, to, bổ ra. Có 8 cơ quan, dữ liệu trong `organDetail.ts`, hình trong `Scenes3DDetail.tsx`:

  | Cơ quan | Các phần |
  |---|---|
  | **Dạ dày** (bổ dọc) | tâm vị, đáy vị (thượng vị, túi khí), thân vị, hang vị (hạ vị), môn vị, niêm mạc và nếp gấp, lớp cơ 3 lớp, dịch vị (vũng dịch có bọt; lượng, pH, thành phần, protein → peptide) |
  | **Gan và túi mật** | thùy phải, thùy trái, túi mật, ống mật chủ, tĩnh mạch cửa, động mạch gan, tĩnh mạch gan; tiểu thùy gan lục giác phóng to với bộ ba cửa |
  | **Ruột non** | tá tràng chữ C (ống mật, ống tụy đổ vào), hỗng tràng, hồi tràng, mạc treo; lông ruột phóng to với mao mạch và mạch bạch huyết; hạt dưỡng chấp chạy dọc ruột |
  | **Ruột già** | manh tràng và ruột thừa, kết tràng lên, ngang, xuống, sigma (có túi phình), trực tràng, hậu môn |
  | **Phổi** | khí quản có vòng sụn, cây phế quản phân nhánh, phổi phải 3 thùy và phổi trái 2 thùy (có rãnh), màng phổi, động mạch và tĩnh mạch phổi, cơ hoành; chùm phế nang phóng to có lưới mao mạch |
  | **Thận** (bổ dọc) | vỏ thận, tháp thận, bể thận, niệu quản, động mạch và tĩnh mạch thận, một nephron, bao thận |
  | **Bộ não** (nghiêng trái) | 4 thùy tô 4 màu (khúc cuộn thật trên mặt), khe và rãnh, não trung gian, tiểu não, thân não |
  | **Tủy sống** (lát cắt ngang) | chất xám hình cánh bướm, chất trắng, ống tủy, rễ trước, rễ sau (có hạch), dây thần kinh tủy, màng tủy, đốt sống; hạt cam chạy theo cung phản xạ |

  Mỗi khung có: "▶ Lần lượt từng phần", "Phần tiếp ›", hàng nút tên phần (phần nằm sâu khó chạm trúng trên mô hình), thẻ nổi bám phần đang xem như đợt F, và bản chữ cho trình đọc màn hình. Máy không có WebGL thì có thẻ thông tin thay cho mô hình.
- **Đường dẫn** "‹ Quay lại · Cơ thể người › Hệ thần kinh › Bộ não": mỗi mục bấm được. Quay lại thì cơ quan đang chọn vẫn được giữ.
- **Đã thử trên bảng 1920 px.** Viết rồi bấm Trực quan: "dạ dày", "môn vị", "gan", "ruột non", "ruột già", "phổi", "thận", "não", "tủy sống", "cơ thể người", "hệ thần kinh". `/xem?q=…` ở 1280 px, và "môn vị" ở 390 px (thẻ thành tấm dưới đáy). Xoay 360°, nâng hạ góc nhìn và thu phóng hệ thần kinh, cơ thể người ở 1280 và 390 px: thẻ không tràn khung, không lật, đường dẫn luôn chạm thẻ. Không lỗi console.
- **Kiểm thử:**
  - `uxBodyAtlas.test.tsx`, 24 ca: định tuyến, so khớp có dấu, toàn vẹn đích, điều hướng hệ → cơ quan → quay lại, cơ thể → hệ → cơ quan.
  - `scenes3d.test.ts` chạy cả 8 khung chi tiết với mọi phần.
  - `presetRegistry` cập nhật theo hành vi mới: chạm lại cơ quan có khung riêng thì mở khung.

## H2. Dây thần kinh nhìn đơn giản, cơ bản quá; gộp với tập bản đồ 3D của nhánh main

- **Người dùng gặp:** viết "dây thần kinh" ra mô hình chỉ có 15 ống trơn to (dây lớn). Không có rễ tủy, không có nhánh ra ngón tay, ngón chân, mặt.
  Trong lúc đó nhánh main đã có tập bản đồ GLB riêng (bộ xương, não, hệ cơ, nội tạng, mạch, thần kinh), trùng mã `BIO_HUMAN_BODY` và trùng tên tệp với đợt H1.
- **Sửa:**
  - **Gộp:** module của đợt H1 đổi tên `organAtlas.ts`, `Scenes3DOrganSys.tsx`. Sơ đồ hệ cơ thể đổi mã `BIO_BODY_SYSTEMS`.
    Câu chung ("cơ thể người", "não", "hệ thần kinh", "bộ xương") mở tập bản đồ 3D của main. Câu "sơ đồ hệ thần kinh", "hệ cơ quan ở người", tên cơ quan tiêu hóa / hô hấp / thận, tên phần nhỏ vẫn mở atlas có khung chi tiết.
    Trong tập bản đồ 3D, chạm lại dạ dày, gan, ruột, phổi, thận, não, các thùy não, tủy sống cũng mở khung chi tiết của cơ quan đó.
  - **`engines/families/nerveTwigs.ts`:** mọc nhánh thủ tục trên mô hình dây lớn, toạ độ lấy đúng đường đi trong `tools/lab-models/body_systems.py`. Mỗi bộ phận gộp một lưới, gắn vào đúng bộ phận nên chạm nhánh là chọn dây đó và nhánh cùng sáng. Gồm:
    - 31 đôi rễ trước – rễ sau với hạch rễ sau, đuôi ngựa;
    - đám rối cánh tay 5 rễ → 3 thân → 3 bó, dây cơ bì, dây mũ, dây ngực dài;
    - dây ngón tay của dây giữa, trụ, quay;
    - nhánh bì của dây gian sườn;
    - các dây của đám rối thắt lưng (chậu – hạ vị, chậu – bẹn, sinh dục – đùi, bì đùi ngoài, dây bịt);
    - nhánh cơ của dây đùi và dây hiển;
    - rễ đám rối cùng, dây mông, dây bì đùi sau;
    - dây bắp chân, dây gan chân và dây ngón chân;
    - dây mác nông – sâu;
    - các dây thần kinh não (khứu giác, vận nhãn, sinh ba với ba nhánh, mặt với năm nhánh, tiền đình – ốc tai, thiệt hầu, hạ thiệt, phụ);
    - nhánh tim, phổi, dạ dày, quặt ngược của dây lang thang.
    Nhánh mang màu đỉnh của dây gốc, vì mô hình tô theo đỉnh; không có màu đỉnh thì ra đen.
  - Bộ phận "Dây thần kinh thị giác" đổi thành "Dây thần kinh não (12 đôi)", kèm bảng cảm giác / vận động / pha.
- **Đã thử trên bảng 1280 px:** toàn thân, cận tay, chân, đầu. Chọn đám rối cánh tay thì sáng cả rễ, thân, bó và dây cơ bì; chọn dây thần kinh não thì sáng các nhánh mặt. Không có lỗi trang.
- **Kiểm thử:** `uxBodyAtlas.test.tsx` có thêm ca H2: mọi bộ phận có nhánh là bộ phận thật, lưới đối xứng, có màu đỉnh, dây ngón xuống tới đầu ngón, nhánh chày tới ngón chân. Các ca định tuyến được cập nhật theo phân vai mới.

## H3. Gõ "tam giác ABC AH vuông góc BC" không ra hình; các ca hình cơ bản bằng ký hiệu

- **Người dùng gặp:**
  - gõ đề ngắn ("tam giác ABC AH vuông góc BC", "tam giác ABC, đường cao AH, MN//BC") không thấy hình, vì bảng chỉ tự vẽ với đề dài trên 70 ký tự;
  - khoanh đề rồi bấm Trực quan chỉ hiện lỗi "Đây là hình học: dùng Vẽ hình…", không vẽ gì;
  - nhiều cách viết cơ bản dựng sai hoặc không dựng:
    - `MN//BC` khi đề không nói M, N nằm ở đâu;
    - `ABC AH ⊥ BC` không có chữ "tam giác";
    - `\triangle{ABC}`, `\text{tam giác } ABC`, `\mathrm{tam\ giác}`, `\ ` trong LaTeX;
    - "vuông góc vs BC";
    - "AD là tia phân giác".
- **Sửa:**
  - `SmartboardCanvas.commitText`: mọi chữ gõ đọc được là hình học đều tự dựng hình bên cạnh, kể cả đề ngắn.
  - `handleVisualize`: đề hình học thì gọi luôn `handleDrawSelection`, nên Trực quan và Vẽ hình cho cùng kết quả. Nếu đề này đã có hình, bảng mở dụng cụ của hình đó thay vì vẽ chồng.
  - `geometryProblem.inferParallelSides`: "XY // cạnh của tam giác" mà X, Y chưa có chỗ thì đặt X, Y trên hai cạnh còn lại (MN // BC → M ∈ AB, N ∈ AC). Nếu một điểm đã nằm trên một cạnh thì đặt điểm kia lên cạnh còn lại. Điểm đã dùng ở đoạn khác của đề (VD "BD ⊥ AC" rồi KL "DE // BC") thì giữ nguyên.
  - `normalizeProblem` / `cleanHandwritten`:
    - bỏ `\mathrm{}`, `\text{}` và các khoảng `\ `, `\,`, `\quad` (không đụng `\\` xuống dòng);
    - hiểu `\triangle{ABC}` và `Δ{ABC}`;
    - hiểu "vs" là "với";
    - đề mở đầu bằng "ABC" kèm quan hệ (⊥, //, đường cao…) thì hiểu là tam giác ABC.
- **Đã thử trên bảng:** gõ "tam giác ABC AH vuông góc BC" thì hình hiện ngay, H là chân đường cao có dấu góc vuông. Gõ "tam giác ABC, đường cao AH, MN//BC" thì M ∈ AB, N ∈ AC, MN // BC. Bấm Trực quan sau đó mở dụng cụ của hình, không báo lỗi.
- **Kiểm thử:** `geoBasics.test.ts` có 85 cách viết cho các ca: đường cao, song song, đường cao + song song, trung tuyến, phân giác, tam giác thường / vuông / cân. Các cách viết gồm chữ thường, không dấu, viết tắt, ⊥ ∥ // ||, LaTeX, xuống dòng. Mỗi ca kiểm tra đúng tên điểm và đúng quan hệ hình học.

## H4. Xoay hình không gian (vẽ tay rồi Vẽ hình) chưa mượt, hơi giật

- **Người dùng gặp:** vẽ tay hình lập phương / hình chóp, bấm Vẽ hình, bật Xoay tự do rồi kéo xoay. Hình đi từng nấc, giật. Lúc bắt đầu xoay hình nhảy chỗ và co lại. Thanh tên hình phía trên và dòng chú thích phía dưới nhảy lên xuống theo từng bước kéo.
- **Nguyên nhân (đo bằng Playwright, CPU chậm 4×, mô phỏng máy bảng tương tác):**
  1. Mỗi lần con trỏ nhích, cả lớp nền canvas (lưới chấm + mọi nét mực + `drawImage` cỡ toàn bảng) bị vẽ lại, dù hình dựng là SVG riêng. Một bước kéo tốn trung vị 47 ms, p95 83 ms, tức chỉ khoảng 12–20 khung/giây.
  2. Bút / ngón tay báo 120–240 sự kiện mỗi giây, và sự kiện nào cũng dựng lại cả hình.
  3. Bật xoay thì hình chuyển sang khung cố định 300 px. Hình vẽ tay to (đã khớp cỡ nét) bị thu nhỏ và nhảy chỗ.
  4. Khung bao tính lại vừa khít hình ở mỗi bước, nên thanh tên hình và chú thích co giãn liên tục.
- **Sửa:**
  - `SmartboardCanvas`: lớp nền chỉ phụ thuộc `paintStrokes`, là các nét thật sự vẽ lên canvas (ảnh trang, nét mực), giữ nguyên mảng khi những nét này không đổi. Xoay, kéo đỉnh hay kéo hình dựng không còn vẽ lại cả bảng. Trung vị một bước kéo còn khoảng 8 ms.
  - `InlineShape`: gộp các sự kiện kéo xoay về một lần `onRotate` mỗi khung hình (`requestAnimationFrame`). Nhả tay thì áp ngay góc cuối rồi báo `onRotateEnd`.
  - `makeProjector().frame`: khung xoay cùng tâm, cùng cỡ với hình chiếu xiên SGK đang thấy, nên bật xoay hình không nhảy, không co. Lưới khai triển (`renderNet`) dùng cùng khung này.
  - `layoutGeo(…, keep)`: trong lúc kéo xoay khung chỉ nới ra, không co lại. Nhả tay thì bảng thu khung về vừa hình đúng một lần.
- **Đã thử trên bảng:**
  - Hình chóp gõ từ đề và hình lập phương vẽ tay.
  - Bật xoay: khung trước 478×478, sau 517×533. Hình giữ cỡ người vẽ, không thu về 300 px.
  - Trong 120 bước kéo, khung chỉ nới dần, không co giãn. Nhả tay thì khung về vừa hình.
  - Khung hình đều 16,7 ms, không có tác vụ dài.
- **Kiểm thử:** `geoRotateSmooth.test.tsx`:
  - tâm và cỡ khi bật xoay;
  - hình vẽ tay to không bị thu nhỏ;
  - xoay liên tục không nhảy;
  - `keep` chỉ nới ra;
  - nhiều sự kiện trong một khung chỉ ra một lần `onRotate`, nhả tay áp góc cuối;
  - chạm không kéo thì không xoay.

  `geoResearchTools`, `netUnfold` đổi điều kiện "trong khung 300×300" thành "trong vòng quét quanh tâm hình SGK".

## H5. Viết tay "//" hay bị nhận nhầm thành "||"

- **Người dùng gặp:** viết "MN // BC" bằng bút thì chữ nhận ra là "MN || BC", "MN 11 BC" hoặc "MN ii BC".
- **Nguyên nhân:**
  - **Bộ nhận dạng trên máy (`inkRecognizer`):** trước khi so mẫu, mọi kí hiệu được "dựng thẳng" (bù nghiêng tới 0,3) cho chữ viết nghiêng. Vì vậy một nét "/" thành nét đứng, khớp "|", "1", "l". Luật "nét đứng hẹp" (`isVerticalStem`) chỉ xét nét có thẳng không, không xét có đứng không. Đo được: hai nét nghiêng 0,15–0,5 luôn ra "11" / "ii"; chỉ khi nghiêng 0,6 trở lên mới ra "//".
  - **AI đọc chữ (Gemini):** lời nhắc không nói gì về kí hiệu hình học.
- **Sửa:**
  - `straightSlant`: đo nét thẳng thật (không cờ, không cong) và độ nghiêng gốc, trước khi dựng thẳng.
  - `slashPair`: hai nét thẳng cạnh nhau, cùng nghiêng (≥ 0,2, tức ~11°), cùng cỡ, chồng nhau theo chiều cao, khoảng cách nhỏ hơn chiều cao thì gộp thành một kí hiệu "//" trước khi so mẫu.
  - Một nét thẳng nghiêng ≥ 0,3 (~17°) ưu tiên "/" hơn "|", "1", "l", "I".
  - Hai nét đứng thẳng vẫn như cũ. Số "11" viết gần thẳng (nghiêng < 0,2) cũng không bị gộp.
  - `services/ai-engine/routers/recognize_ink.py`: lời nhắc nói rõ "hai nét XIÊN là //, không đọc thành ||, 11, ll; chỉ hai nét thẳng đứng mới là ||", giữ ⊥, △, ∠.
- **Đo lại:** hai nét nghiêng 0,2 → 1, có rung tay, đều ra "//". "MN//" giữa tên đoạn thẳng đọc đúng (trước đây "MN11", "MNii").
- **Kiểm thử:**
  - `inkRecognizer.test.ts`, mục H5: các độ nghiêng, nét rung, ngữ cảnh MN //, hai nét đứng không gộp.
  - `test_recognize_ink.py::test_prompt_keeps_handwritten_parallel_slashes`.

## Q1. Bảng ghi lại lúc mình làm được và lúc chưa làm được (càng dùng càng tốt)

- **Vấn đề:** bảng biết lúc mình thất bại ("Chưa nhận ra hình…", "Chưa hiểu yêu cầu…", phần đề không vẽ được, giáo viên phải bấm Sửa chữ, câu không khớp mô phỏng nào) nhưng không ghi lại gì, nên không biết sửa chỗ nào trước.
- **Sửa:**
  - Mỗi việc vẽ hình, thêm yêu cầu vào hình, đọc chữ viết tay, chọn mô phỏng ghi một sự kiện nhỏ (thành công hay chưa, phiên bản, môn, vài số đếm) và gửi theo lô lên hub.
  - Giáo viên chọn mức ở hộp Cài đặt AI:
    - *Ẩn danh* (mặc định): không có chữ;
    - *Kèm nội dung*: thêm đề hoặc câu bảng chưa hiểu và chữ đã sửa, đã lọc email, số điện thoại, đường dẫn;
    - *Không góp*.
  - Không bao giờ gửi tên học sinh, ảnh hay nét bút.
  - Console có trang **Chất lượng bảng** (`/chat-luong`): tỉ lệ thành công từng việc theo phiên bản, để thấy một bản sửa có làm bảng tốt lên thật không.
- **Kiểm thử:** `qualityEvents.test.tsx` (mức góp, lọc chữ, gửi lô, mất mạng, gắn vào luồng vẽ hình và chọn mô phỏng), `qualityPage.test.tsx`, `tests/test_hub_quality.py`.

## Q1b. Vào bảng phải nhập mã giáo viên

- **Yêu cầu:** web bảng chỉ mở khi nhập mã của một giáo viên (liên kết tài khoản trong CSDL); có sẵn mã demo.
- **Làm:**
  - Màn hình **Mã giáo viên** trước trang bảng và `/lab`: mã **6 chữ số**, 6 ô và bàn phím số lớn để bấm bằng tay trên bảng (gõ phím thật hoặc dán cũng được), đủ 6 số là tự mở. Mã sai: ô rung nhẹ, xóa, báo còn mấy lần thử (5 lần / 15 phút). Bảng nhớ phiên 30 ngày, mất mạng vẫn mở được.
  - Nút tên giáo viên ở góc dưới phải để khóa bảng hoặc đổi giáo viên.
  - Trang quản lý → Nhận bảng có thẻ **Mã vào bảng**: tạo mã, quên thì tạo mã mới (mã cũ hết hiệu lực).
  - Trang học sinh (`/xem`, `/join`) không hỏi mã.
  - Mã demo `000000` (máy chủ tự tạo tài khoản mẫu `co_minhanh`).
- **Đã thử trên bảng 1440 px:** mã sai → "Mã không đúng…"; nút mã demo → bảng mở, góc dưới phải hiện "Cô Minh Anh (tài khoản mẫu)"; tải lại trang vẫn mở; `/xem` không bị hỏi mã.
- **Kiểm thử:** `teacherCodeGate.test.tsx`, `boardCode.test.tsx` (console), `tests/test_board_code.py`.

## Q2. Bảng học theo từng giáo viên ngay trên máy

- **Vấn đề:** cùng một giáo viên viết "//" kiểu dựng đứng, lần nào bảng cũng đọc sai và lần nào cũng phải bấm Sửa chữ. Bảng mở nhầm mô phỏng thì lần sau vẫn mở nhầm.
- **Sửa:**
  - **Nhớ nét viết:** bấm *Sửa chữ* và gõ lại đúng thì bảng lưu nét của ký hiệu bị đọc sai làm mẫu riêng của giáo viên đó, kèm câu "Bảng đã nhớ cách viết của thầy cô". Lần sau bộ đọc ưu tiên mẫu này. Chỉ học khi khớp được từng ký tự, nên không học bừa.
  - **Nhớ mô phỏng:** sau mỗi lần bảng tự chọn mô phỏng có nút **Không phải mô hình này?**: gợi ý mô hình gần với câu đã viết, kèm ô tìm. Chọn mô hình khác thì bảng mở ngay, và lần sau viết đúng câu đó là mở luôn mô hình đã chọn. Lựa chọn này cũng ghi một sự kiện chất lượng để đội phát triển sửa bộ chọn chung.
  - Mọi thứ bảng học **chỉ lưu trên máy**, tách theo mã giáo viên đang mở bảng. Hộp Cài đặt AI hiện số mẫu đã học, có nút **Quên hết**.
- **Kiểm thử:** `personalLearning.test.tsx`:
  - nét lạ sau một lần sửa thì đọc ra đúng ký tự;
  - chỉ học khi khớp vị trí;
  - mẫu tách theo giáo viên;
  - nhớ mô hình theo câu (bỏ dấu, bỏ LaTeX);
  - trên bảng, chọn lại mô hình thì lần sau mở thẳng.

## V1. Nói đề → mô hình phải khớp thực tế (đòn bẩy và các mô hình tương tự)

- **Người dùng gặp:** nói "cánh tay đòn bên trái 50 cm, bên phải 80 cm, bên trái treo 10 kg, bên phải treo 50 kg". Bảng hiểu đúng số, nhưng hai vật treo **sát giữa thanh**, không ở hai đầu.
- **Nguyên nhân:** cả bản 2D lẫn 3D (chế độ mở mặc định) vẽ thanh dài cố định 8,8 m với 1 m = 1 đơn vị, nên 50 cm và 80 cm nằm sát điểm tựa. Thanh nghiêng thì quả cân có thể xuyên sàn.
- **Sửa đòn bẩy:**
  - thanh dài đúng d₁ + d₂ (tỉ lệ tự chọn), hai vật treo ở hai đầu, giá đỡ đứng đúng điểm tựa (lệch khi hai bên dài khác nhau), ghi d₁ / d₂ bằng cm hoặc m;
  - đầu nặng hạ xuống tới khi quả cân chạm sàn thì dừng, kèm chữ "đầu nặng hơn đã chạm sàn";
  - cỡ quả cân theo căn bậc ba khối lượng, nên 50 kg to rõ hơn 10 kg.
- **Quét tìm lỗi tương tự:** kéo mọi thanh trượt của mọi mô hình SCENE_LAB tới min / max để tìm hình tràn khung, hình không đổi theo số, hình "bão hòa". Đã sửa:
  - **Lò xo ghép:** đổi k₂ hầu như không thấy khác, quả cân 5 kg tràn khung. Nay 400 px/m, ghi Δl thật (29,4 cm và 13,1 cm), giãn quá dài thì "(hình thu nhỏ)".
  - **Thuyền qua sông:** sông 200 m tràn khung, mất bờ bên kia; dòng xiết thì mũi tên tràn mép.
  - **Chuyển động tròn:** r = 2 m tràn khung (cả 2D lẫn 3D); thêm thước 1 m.
  - **Con lắc Newton:** dây 60 cm thì đế tràn khung.
  - **Cảm ứng điện từ:** khung dây không đổi cỡ theo diện tích S.
- **Sửa giọng nói:** số có đơn vị mà mô hình không có thanh trượt trước đây bị bỏ lặng lẽ (ví dụ "con lắc lò xo 200 g, k = 50 N/m" vẫn để T = 2 s). Nay:
  - suy ra bằng công thức: T = 2π√(m/k) ≈ 0,40 s, T = 1/f, T = 2π√(l/g), T = 2πr/v;
  - không dùng được thì báo rõ;
  - "rơi tự do" không bị hiểu thành "tư độ".
- **Kiểm thử:** `voiceRealism.test.ts`, 17 ca.

## V2. Bản 3D cũng phải khớp thực tế (quét toàn bộ 46 cảnh 3D)

- **Cách quét:** mở từng mô hình ở chế độ 3D, đặt từng thanh trượt về nhỏ nhất và lớn nhất, đo phần vật thể chiếu ra ngoài khung và chụp ảnh từng trường hợp.
- **Lỗi tìm thấy và đã sửa:**
  - **Đòn bẩy 3D:**
    - một bên rất ngắn (10 cm) thì thanh trôi ra ngoài khung;
    - quả 100 kg có mũi tên trọng lực dài xuyên đáy khung.
    - Nay giữa thanh luôn ở giữa khung. Mũi tên đặt ở trọng tâm vật, dài theo tỉ lệ P₁ : P₂ và không xuyên sàn.
  - **Lò xo 3D ghép nối tiếp:** hai lò xo mềm kéo quả nặng xuyên xuống dưới sàn. Nay tổng độ giãn vẽ không vượt chiều cao giá, chú thích ghi "hình vẽ thu nhỏ" khi phải thu.
  - **Vệ tinh:** quỹ đạo không theo tỉ lệ thật (địa tĩnh 6,6 bán kính Trái Đất chỉ vẽ 3,4). Nay đúng tỉ lệ, cả hệ co lại cho vừa khung.
  - **Chuyển động tròn 3D:** r = 2 m thì quả cầu ra ngoài khung.
  - **Vectơ 3D:** vectơ tích có hướng [a, b] dài vượt khung. Nay cả hệ co theo vectơ dài nhất, giữ đúng tỉ lệ giữa các vectơ.
  - **Cấu tạo nguyên tử:** lớp M, N bị cắt.
  - **Máy Atwood, ống rơi tự do:** ròng rọc và đỉnh ống ở ngoài khung.
  - **Chuỗi polime dài:** tràn mép phải.
- **Sửa chung:** khung 3D của các mô hình trực quan **tự lùi máy quay** khi vật thể tràn khung, cả lúc mới mở lẫn sau mỗi lần đổi số hay đổi chế độ, rồi trở lại góc nhìn chuẩn khi vật nhỏ lại. Thầy cô tự xoay hay phóng thì máy quay theo thầy cô.
  - Không áp cho cảnh cố ý vượt khung: đường sức, quỹ đạo hạt, mặt phẳng trường, mặt bậc hai.
  - Không áp cho phòng thí nghiệm `/lab`.

## H6. Hóa học: viết vế trái là ra sản phẩm và thí nghiệm mô phỏng

- **Yêu cầu:** viết vế trước, viết thiếu, hoặc chỉ các chất chính của phương trình là tự có chất kết quả, thí nghiệm mô phỏng đi kèm, tính chất hóa học, màu sắc, tỏa nhiệt, kết tủa…
- **Trước đây:** bộ dự đoán chỉ có khoảng 10 luật; viết `Mg + HCl` hay `HCl + NaOH` (không có mũi tên) mở mô phỏng tốc độ phản ứng / chuẩn độ chứ không ra sản phẩm; chỉ có cân đĩa đếm nguyên tử.
- **Dữ liệu chất** (`utils/chemReact/substances.ts`): khoảng 180 chất viết tay (kim loại, phi kim, oxit, axit, hữu cơ…) cộng muối và hiđroxit sinh từ 17 cation × 14 anion theo bảng tính tan SGK. Mỗi chất có tên SGK 2018 và tên thường gọi, trạng thái, màu (cả màu dung dịch), mùi, tính tan, nhóm chất, tính chất riêng, cảnh báo, ΔfH° chuẩn; muối tan có ΔfH°(aq) = tổng ion.
- **Danh mục phản ứng** (`catalog.ts`): khoảng 500 phương trình THPT viết một dòng mỗi phản ứng, có điều kiện (đặc/loãng/nguội/t°/xúc tác/dư/điện phân), loại phản ứng, hiện tượng, gợi ý hình. Hệ số do máy cân bằng; dòng nào có nhiều cách cân bằng thì ghi sẵn hệ số. Bài kiểm tra soát bảo toàn nguyên tố từng dòng.
- **Luật tổng quát** (`rules.ts`) khi danh mục không có: trao đổi ion theo bảng tính tan (kết tủa, khí, nước, axit yếu), kim loại + axit/muối/phi kim/nước theo dãy hoạt động, oxit + nước/axit/bazơ, khử oxit bằng H₂/CO/C, hữu cơ theo nhóm chức (cháy, thế ankan, cộng anken/ankin, ancol, axit cacboxylic).
- **Đọc chữ** (`complete.ts`): công thức, tên tiếng Việt (gấp dấu, dài nhất trước; chặn "đồng phân", "đặc điểm"), chỗ trống `?`, điều kiện trong ngoặc, "X dư". Chấm điểm từng dòng danh mục: chất người viết phải có mặt, điều kiện mâu thuẫn bị loại, chất phải thêm (H₂O, O₂) bị trừ nhẹ. Các phương án cùng chất mà khác điều kiện thành nút chuyển.
- **Thí nghiệm** (`visual.ts` + `engines/reactionExperimentDraw.ts`): chọn dụng cụ (ống nghiệm, cốc, đốt trong bình khí, nung trên đèn cồn, điện phân, bình khí), suy ra màu dung dịch trước/sau, chất rắn tan, kết tủa và màu, khí và màu/mùi, kim loại bám, ngọn lửa, ánh sáng, khói, nhiệt kế (ΔH). Hoạt ảnh 5,5 s rồi giữ trạng thái cuối.
- **Giao diện** (`engines/ReactionStudio.tsx`): thay cân đĩa cũ khi phương trình có danh sách chất. Ba thẻ Thí nghiệm / Cân bằng / Tính chất; phương trình có điều kiện trên mũi tên, ΔH, nhãn "sản phẩm do bảng hoàn thành", "thêm H₂O cho đủ".
- **Định tuyến:** `Mg + HCl`, `HCl + NaOH` nay mở Phòng phản ứng (hướng dẫn đã sửa). Câu có số liệu nhiệt độ/nồng độ vẫn mở tốc độ phản ứng; "chuẩn độ" mở chuẩn độ; câu chữ thường cần động từ phản ứng và ít nhất hai chất (một chất chỉ khi nhiệt phân/đốt/lên men), nên "điện phân dung dịch NaCl", "phản ứng cộng HBr vào anken" vẫn mở mô phỏng chuyên đề.
- **Đã xem bằng mắt** (`/xem?q=…`): Cu + HNO₃ (đặc, loãng), CuSO₄ + NaOH, Fe + CuSO₄, đốt magie, nhiệt phân thuốc tím, sục CO₂ vào nước vôi trong, Na + H₂O, thẻ Tính chất của Fe.
- **Kiểm thử:** `chemReact.test.ts` (26 ca: dữ liệu, cân bằng toàn danh mục, màu, vế trái, điều kiện, viết thiếu, tiếng Việt, dư, luật tổng quát, hình thí nghiệm, ΔH, định tuyến); sửa `chemBalanceRoute.test.ts` theo hành vi mới.

## H7. Hóa học: ion thu gọn, phức chất SGK 2018, thí nghiệm 3D, polime và peptit

- **Yêu cầu:** làm nốt bốn phần còn thiếu của H6, cẩn thận không đụng các mô hình trực quan có sẵn của mô-đun Hóa.
- **Phương trình ion** (`utils/chemReact/ionic.ts`):
  - chất điện li mạnh tan (axit mạnh, kiềm, muối tan theo bảng tính tan, ion phức) viết ion;
  - kết tủa, khí, nước, axit yếu, oxit, kim loại, chất hữu cơ giữ phân tử; H₂SO₄ đặc giữ phân tử;
  - lược ion không tham gia, chia ước chung.
  - Khóa ion điện tích lớn hơn 1 có dấu cách ("Fe 3+", "SO4 2-") để không lẫn với chỉ số ("NH4+").
- **Phức chất ngoặc vuông:**
  - `parseFormula` đọc `[ ]` như ngoặc tròn;
  - danh mục vẫn viết NaAlO₂; kết quả đổi sang Na[Al(OH)₄], Na₂[Zn(OH)₄], Na[Cr(OH)₄]… rồi cân bằng lại (nước tự chuyển vế), cách viết cũ hiện bên dưới;
  - người viết cách mới vẫn tra được (đổi ngược trước khi tra);
  - phương trình hai vế do người viết thì giữ nguyên;
  - thêm phức amoniac của Cu, Zn, Ag (thuốc thử Tollens, AgCl tan trong NH₃).
- **Polime:**
  - hệ số `n`, `2n` trong danh mục, cân bằng theo một mắt xích; `(C2H4)n` đọc nguyên tử của mắt xích;
  - 12 phản ứng trùng hợp (PE, PP, PVC, PS, teflon, PMMA, PVAc, nitron, buna, isopren, buna-S, buna-N), mở vòng caprolactam, 5 phản ứng trùng ngưng (nilon-6, nilon-6,6, PET, novolac, poliglyxin), xenlulozơ trinitrat;
  - công thức cấu tạo `CH2=CH2`… đổi sang công thức phân tử trước khi đọc (để "=" không thành mũi tên).
- **Peptit:** Gly, Ala, Val, Gly-Gly, Gly-Ala, Ala-Gly, Gly-Ala-Gly (viết tắt nhận được); tạo và thủy phân (axit, kiềm), màu biure (tripeptit có, đipeptit không). Phản ứng nhận biết màu có cờ `test` (không phải "không phản ứng").
- **Hình:**
  - kiểu dụng cụ mới `poly`: hạt mắt xích nối thành mạch, nước tách ra khi trùng ngưng;
  - `engines/families/ReactionScene3D.tsx` dựng cả bảy kiểu dụng cụ bằng `Stage3D` (xoay, phóng, tự vừa khung). three.js chỉ tải khi bấm 3D.
- **Tránh va chạm với mô hình có sẵn:**
  - câu chữ chủ đề (trùng hợp, peptide, protein, amino acid, đẳng điện, xà phòng hóa, Markovnikov, điện phân…) không mở Phòng phản ứng;
  - chỉ dạng phương trình mới mở: có "+", "→", hệ số n hoặc công thức;
  - Phòng phản ứng có dòng **Xem thêm** dẫn sang mô hình chuyên đề tương ứng (`relatedModel`) thay vì làm lại;
  - bài kiểm tra liệt kê các câu chủ đề phải giữ nguyên đích.
- **Đã xem bằng mắt:**
  - 2D: BaCl₂ + Na₂SO₄ (khung ion), nilon-6, Gly + Ala, Al + NaOH (cách viết cũ);
  - 3D: Cu + HNO₃ đặc, đốt Mg, nhiệt phân KMnO₄, CuSO₄ + NaOH, trùng hợp etilen.
- **Kiểm thử:** `chemReact.test.ts` 38 ca; `guideExamples`, `presetRegistry`, `chemBalanceRoute` qua.
