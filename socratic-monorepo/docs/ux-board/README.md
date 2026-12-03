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
