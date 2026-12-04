# Kịch bản thử nghiệm trang quản lý giáo viên với giáo viên thật (2 tuần)

Mục tiêu: có **số đo** thay cho cảm nhận — mỗi việc lặp lại mất bao lâu khi làm tay so với khi dùng hệ thống, việc nào giáo viên bỏ dở,
AI giúp được tới đâu. Mọi quyết định ưu tiên sau đợt này dựa trên số liệu ở đây.

## 1. Người tham gia và điều kiện

- 3–5 giáo viên, cùng trường, **ít nhất 2 môn** (ví dụ Toán, Vật lí), mỗi người dạy ≥ 3 lớp; có cả giáo viên trên 45 tuổi.
- Nhà trường đồng ý bằng văn bản; phụ huynh các lớp tham gia ký phiếu đồng ý (mẫu ở mục 6) **trước khi bật AI** cho lớp
  (trang Quyền riêng tư → ghi căn cứ đồng ý). Lớp chưa có phiếu: vẫn dùng được, chỉ tắt AI đọc bài làm.
- Máy chủ có đĩa bền (DEPLOY.md mục "Dữ liệu bền") và sao lưu hằng ngày (`tools_library/backup_db.py`). `PILOT_MODE=on` (mặc định).

## 2. Buổi 0 — đo mốc làm tay (60 phút / giáo viên)

Người hướng dẫn bấm giờ, giáo viên làm **bằng cách quen thuộc của mình** (Word, giấy, Excel):

| Việc | Ghi lại |
|---|---|
| Soạn một giáo án 45 phút cho bài sắp dạy | phút |
| Ra một phiếu 10 câu (có đáp án) | phút |
| Chấm 10 bài tự luận một câu (vở thật) | phút, điểm từng bài (để đối chiếu AI ở mục 4) |
| Nhập điểm một bài kiểm tra của một lớp vào sổ điểm điện tử | phút |

## 3. Hai tuần dùng thật

- Ngày 1: hướng dẫn 30 phút (đăng nhập, Nhận bảng bằng QR, Mọi lớp, Chấm bài). Không hướng dẫn thêm sau đó: chỗ nào phải hỏi là chỗ phải sửa.
- Hệ thống tự ghi thời gian các việc (`plan_create`, `slides_make`, `compose_sheet`, `grade_one`, `review_one`, `pair_board`,
  `assign_many`, `gradebook_export`) — không ghi bài làm, không ghi tên học sinh. Giáo viên xem số của mình ở trang `/pilot`.
- Nút **Góp ý** ở góc màn hình: khuyến khích gửi ngay khi bực mình.
- Người hướng dẫn dự **2 tiết / giáo viên**: ghi lại mọi lần giáo viên phải cầm laptop, phải hỏi, hoặc bỏ dở.

## 4. Đo chất lượng AI chấm bài (song song)

Gom ≥ 200 bài vở thật (đã có phiếu đồng ý) kèm điểm giáo viên chấm tay, chạy `tools_library/ai_eval.py` (xem hướng dẫn trong tệp):
độ trùng điểm, sai số trung bình, kappa, độ trễ. **Chỉ bật "Duyệt theo gợi ý AI" hàng loạt khi đạt ngưỡng** ghi trong tệp đó.

## 5. Kết thúc — phỏng vấn + khảo sát (30 phút / giáo viên)

- Bảng SUS 10 câu (thang 1–5) bằng tiếng Việt; câu hỏi mở: "Việc nào nhanh hơn rõ rệt? Việc nào chậm hơn làm tay? Bỏ tính năng nào cũng không tiếc?"
- Lấy báo cáo tổng: `GET /api/v1/hub/pilot/report/all` (tiêu đề `X-Admin-Token`).

**Tiêu chí thành công** (đặt trước, không sửa sau): trung vị `plan_create` ≤ 50 % thời gian làm tay; `grade_one` ≤ 60 %; `pair_board` ≤ 60 giây;
không giáo viên nào phải mang laptop tới lớp ở tuần 2; SUS ≥ 68.

## 6. Mẫu phiếu đồng ý của phụ huynh (rút gọn)

> Tôi là phụ huynh của em …………… lớp …… Tôi đã được thông báo: bài làm của con (ảnh vở, lời giải) có thể được gửi tới dịch vụ trí tuệ nhân tạo
> ở nước ngoài để đọc chữ và gợi ý chấm điểm; **không gửi họ tên**; giáo viên luôn duyệt điểm cuối cùng; ảnh tự xóa sau 180 ngày; tôi có quyền
> xin xem, xin xóa dữ liệu của con hoặc rút lại đồng ý bất cứ lúc nào qua giáo viên chủ nhiệm.
> ☐ Đồng ý   ☐ Không đồng ý          Ngày …/…/…… Ký tên ……………
