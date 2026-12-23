# Vẽ tay → mô hình trực quan, đợt 1: mạch điện

Người dùng duyệt hướng làm ngày 23/12/2026 ("Làm mạch điện trước", "hoạt động ở trên board"). Chỉ làm trên bảng (`/`) và chế độ bảng phấn, không đụng `/lab`.

## Vì sao

Giáo viên Lí hằng ngày vẽ sơ đồ mạch lên bảng. Bảng đang đọc sơ đồ đó thành "hình chữ nhật" (thử ngày 23/12 với nét giả lập). Mô hình có sẵn `PHYS_DC_CIRCUIT` chỉ có hai cách mắc cố định, không phải mạch thầy cô vừa vẽ.

## Phải đạt

1. Vẽ sơ đồ, khoanh, bấm Trực quan (bảng phấn: chạm nút Trực quan) → mạch chạy được, **đúng số linh kiện, cách mắc và bố cục đã vẽ**.
2. Kí hiệu nhận được: nguồn (một hay nhiều pin), điện trở (hộp hoặc zigzag), biến trở, đèn ⊗, khóa K, ampe kế, vôn kế, tụ điện. Hai đầu dây để hở trong mạch không có nguồn là hai đầu A, B đặt hiệu điện thế.
3. Nối tiếp, song song, hỗn hợp, mạch cầu: máy tính bằng phương pháp điện thế nút, không theo mẫu.
4. Chạm linh kiện → chỉnh số của nó; chạm khóa → đóng, mở. Có số đo I, U, P từng linh kiện, sơ đồ mắc dạng `R₁ nt (R₂ ∥ R₃)`, cảnh báo hở mạch và đoản mạch.
5. Bảng tương tác: nét tay thay bằng kí hiệu gọn ngay tại chỗ. Bảng phấn: giữ nguyên nét. Vẽ thêm linh kiện rồi Trực quan lại → tính lại cả mạch.
6. Chữ ghi cạnh linh kiện ("R₁ = 10 Ω") được đọc làm tên và giá trị khi bộ đọc chữ đọc được; không đọc được thì dùng giá trị mặc định.
7. Hình hình học không bị nhận nhầm thành mạch. Máy phân vân thì đưa hai lựa chọn "Mạch điện / Hình khác".

## Không làm đợt này

Xoay chiều, cuộn cảm, điốt, quá trình nạp tụ theo thời gian (tụ coi như đã nạp đầy), bản 3D, mô hình trong `/lab`.

## Cách đã cân nhắc

| Cách | Được / mất |
|---|---|
| **Máy đọc nét thành danh sách linh kiện + dây, rồi tính mạch (chọn)** | Đúng mạch đã vẽ, chạy không cần mạng; phải viết bộ đọc nét |
| AI nhìn ảnh rồi mở mô hình có sẵn | Nhanh, nhưng mô hình không giống hình đã vẽ |
| Bảng kí hiệu kéo thả | Chắc chắn nhất, nhưng giáo viên phải bỏ thói quen vẽ |

## Cấu trúc

- `utils/circuit/netlist.ts`: kiểu `Circuit` (linh kiện có hai đầu, dây là đường gấp khúc trùng tọa độ ở nút) và bộ giải.
- `utils/circuit/sketchCircuit.ts`: nét → `Circuit | null`, kèm mức chắc chắn; và nét gọn thay nét tay.
- `utils/circuit/scene.ts`: `Circuit` → `SceneData`, dùng lại `SceneLab` (thanh trượt, số đo, đọc cho HS khiếm thị, bảng phấn).
- `SceneData.tap` (mới, tùy chọn): chạm vào hình → chọn linh kiện hoặc bật tắt khóa.
- Mã mô hình `PHYS_CIRCUIT_SKETCH`, dữ liệu nằm trong `blueprint.meta.circuit` nên lưu nháp và mở lại được.

## Kiểm

Kiểm thử bộ giải với bài có đáp số; kiểm thử bộ đọc nét với nhiều cách vẽ có rung tay; kiểm thử hình hình học không bị bắt nhầm; vẽ thử trên bảng thật trong trình duyệt.
