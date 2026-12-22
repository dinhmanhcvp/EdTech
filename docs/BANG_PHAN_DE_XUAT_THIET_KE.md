# Bảng phấn + khung cảm ứng: chức năng nào khó dùng và đề xuất thiết kế

Ngày 21/12/2026. Dựa trên số đo khung hồng ngoại thật (VG-32B-100P) và các lần thử trên bảng.

## Đặc điểm của bảng phấn khác bảng thông minh

| Bảng thông minh | Bảng phấn + khung |
|---|---|
| Nút, menu hiện ngay dưới tay | Mặt bảng trống, nút chỉ thấy trên màn chiếu bên cạnh |
| Nhấc bút là ngắt nét | Khung chỉ thấy vật trong một lớp tia sát mặt bảng: phải nhấc phấn 1–2 cm |
| Tẩy số là tẩy luôn hình | Lau bảng thật thì nét số trên màn chiếu vẫn còn |
| Bàn phím ảo gõ được | Không gõ được trên bảng phấn |
| Phân biệt bút và tay nhờ bút riêng | Chỉ phân biệt được theo cỡ vết: phấn 1 px, ngón 4–8 px, bàn tay khoảng 63 px |

Nguyên tắc chung: **thầy không phải quay sang nhìn màn chiếu để bấm**. Lệnh hay dùng phải nằm cố định trên mặt bảng phấn. Lệnh ít dùng thì làm bằng giọng nói hoặc chuột / laptop.

## Đã làm trong phiên này

1. **Nút Trực quan dán trên bảng** (giấy hoặc nam châm): chạm nhanh là Trực quan **phần vừa viết**, không cần khoanh. Trượt nút đi thì vị trí nút đi theo.
2. **Bàn tay điều khiển mô hình**:
   - **Mô hình có bộ chọn riêng** (SceneLab, đồ thị, điều hòa ngược, thử ngẫu nhiên): chọn đại lượng trong ô "Tay trên bảng phấn điều khiển".
   - **Mọi mô phỏng khác:** tay kéo thanh trượt vừa chạm gần nhất.
3. **Chống nhầm**:
   - Tì tay khi đang viết không làm mô hình bị kéo theo.
   - Thêm hoặc nhấc ngón không làm vị trí tay nhảy.
   - Điểm kẹt của khung bị bỏ sau 3 giây.
   - Có nhiều mô phỏng thì chỉ mô phỏng chạm gần nhất nhận tay.
4. **Nam châm điện + lõi sắt**: bàn tay rê ngang là kéo lõi sắt, có đường sức, lực hút, cực N/S đổi theo chiều dòng điện và độ bão hòa.

## Đề xuất (chưa làm, cần thầy chọn)

### A. Dải nút dán mép bảng: ĐÃ LÀM (21/12). In ở `/khung/in`, đặt ở `/khung` → “Đặt dải nút”
Mở rộng nút Trực quan thành 4–5 ô in sẵn dán ở mép dưới khung: **Trực quan · Hoàn tác · Xóa phần vừa viết · Hỏi AI · Trang mới**.
- **Đặt vị trí:** ở `/khung`, chạm giữ từng ô, giống cách đặt nút Trực quan hiện nay.
- **Lý do:** tay quen vị trí sau vài buổi, không phải nhìn màn chiếu. Mã đã có sẵn cơ chế (`cfg.button`), chỉ cần đổi thành danh sách ô.
- **Rủi ro:** viết sát mép dưới có thể chạm nhầm. Chỉ tính là bấm khi chạm nhanh (dưới 0,9 giây) và không rê.

### B. Lau bảng thật thì xóa luôn nét trên màn: cần đo trước
Đồ lau bảng là vết rất to, rê qua rê lại. Nếu khung báo cỡ đồ lau khác hẳn bàn tay (ví dụ trên 100 px so với khoảng 63 px), coi "vết rất to + rê qua lại" là lau và xóa nét số dưới đường lau.
- **Cần đo:** đặt đồ lau lên khung ở `/khung` → "Đo vết tay / vật".
- **Nếu cỡ đồ lau trùng với bàn tay:** dùng ô "Xóa phần vừa viết" ở dải nút (A) thay thế.

### C. Chọn đại lượng cho tay mà không cần chuột
Màn chiếu khớp 1:1 với bảng sau hiệu chỉnh, nên chạm vào chỗ trên bảng ứng với thanh trượt (nhìn màn chiếu để ngắm) là chọn thanh đó. Bộ điều khiển chung đã chạy theo cách này. Còn ô chọn của SceneLab vẫn phải dùng chuột. Hai cách để thầy chọn:
- **C1 (đơn giản) — ĐÃ LÀM (22/12):** chạm vào thanh trượt trên màn là đổi luôn đại lượng tay điều khiển, giống bộ chung.
- **C2:** tay đặt ở nửa trên bảng điều khiển đại lượng thứ nhất, nửa dưới điều khiển đại lượng thứ hai.

### D. Gõ chữ / công thức
Không gõ trên bảng phấn. Dùng **giọng nói** (đã có) hoặc **điện thoại ghép đôi** (đã có BYOD). Đề xuất thêm ô "Hỏi AI" ở dải nút (A): chạm vào thì bật micro hỏi về phần vừa viết.

### E. Thẻ chọn mô hình khi AI đưa nhiều lựa chọn — ĐÃ LÀM (22/12)
Thẻ trên màn chiếu nhỏ, chạm trên bảng khó trúng. Khi bật chế độ bảng phấn, **phóng thẻ to 1,8 lần** và cho **chạm giữ 0,5 giây** mới chọn, để tránh chọn nhầm lúc tay lướt qua. Đang giữ thì ô có viền vàng; nhấc ra trước 0,5 giây là không chọn. Áp dụng cho thẻ chọn mô hình, "Hình giống" và lựa chọn đọc chữ.

### F. Nhấc phấn không ngắt nét
Đây là giới hạn vật lý của khung, phần mềm không sửa được. Có hai cách:
- **Lắp khung sát mặt bảng** (khe dưới 5 mm) để lớp tia thấp hơn.
- **Thầy tập nhấc phấn 1–2 cm** giữa hai nét.

Đo độ cao lớp tia ở `/khung`: đưa phấn từ từ ra xa mặt bảng, xem tới đâu thì vết biến mất.

## Thứ tự đề nghị
A (dải nút) → B (đo đồ lau rồi quyết) → C1 → E. D và F không cần viết thêm mã.
