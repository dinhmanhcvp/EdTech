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
