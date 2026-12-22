# Đo thử camera chiều sâu Intel RealSense D435i (22/12/2026)

Thiết bị thầy có trong tay là **D435i**, không phải D405 như bản thiết kế Hộp AR (`THIET_KE_CHI_TIET_PHAN_CUNG_HOP_AR_VA_GANG_TAY_CAM_GIAC.md`).
Mọi số dưới đây đo bằng **Chrome thường, không cài SDK, không cài driver riêng**, qua trang thử `http://localhost:3001/chieusau`.

## 1. Windows nhận gì

| Giao diện USB | Windows hiện là | Đọc từ trình duyệt? |
|---|---|---|
| `VID_8086 PID_0B3A MI_00` | Camera "Intel RealSense Depth Camera 435i Depth" | **Có**: Z16 → Chrome coi là video Y16 |
| `MI_03` | Camera "… 435i RGB" | **Có**: như webcam thường (tối đa 1920×1080, 60 hình/giây) |
| `MI_05` | HID Sensor Collection V2 (IMU: gia tốc + con quay) | Không (cần SDK) |
| Ảnh hồng ngoại trái/phải (Y8) | nằm trong `MI_00` | Không: Chrome chỉ chọn Z16 |

- Cắm cổng **USB 3** (đường ACPI `…#ACPI(SS01)`, xHCI cổng 13). Dùng driver UVC sẵn của Windows; **không cần** cài gì thêm để có RGB + độ sâu.
- Chrome 159 thấy 4 camera: Integrated Camera, OBS Virtual Camera, D435i Depth, D435i RGB.
- Khả năng luồng độ sâu Chrome báo: rộng ≤ 1280, cao ≤ 720, nhịp ≤ 300 hình/giây.

## 2. Đọc độ sâu trong trình duyệt

- Vẽ video độ sâu lên canvas 2D chỉ còn 8 bit. Cách đúng (đã làm ở `utils/depthCam.ts`): tải video vào kết cấu `R32F` của WebGL2, nhân 65535, mã hóa lại thành 2 byte, `readPixels`.
- Kiểm thật: byte thấp khác 0 ở mọi khung → **đủ 16 bit**. Đơn vị mặc định của camera là 1 mm/đơn vị (chưa so thước, xem mục 5).
- Mở đồng thời độ sâu 848×480 @ 30 và RGB 640×480 @ 30: **chạy ổn, 30–31 hình/giây**, máy không nóng.

## 3. Số đo

| Đại lượng | Kết quả | Ghi chú |
|---|---|---|
| Chế độ đo chính | 848×480 @ 30 hình/giây | chế độ khuyến nghị của hãng cho độ chính xác |
| Bàn tay **gần nhất còn số** | **≈ 20 cm** (đọc được 200–230 mm liên tục, 65–80 % ảnh còn số) | khớp ngưỡng tối thiểu ~19,5 cm của dòng D435 ở 848×480 |
| Gần hơn ~18 cm | ảnh độ sâu sập: phần lớn ảnh **đen** (1–20 % còn số), số còn lại kẹt ở ~167 mm là **số giả** | phải coi là "mất độ sâu", không được dùng |
| Nhiễu trên lòng bàn tay đứng yên, 32–38 cm | **0,4–2,7 mm** (độ lệch chuẩn theo thời gian, ô 11×11 điểm, 30 khung) | 22 lần đo tự động lúc tay yên; phần lớn ≤ 1,5 mm |
| Nhiễu khi tay đang di chuyển | 11–35 mm | là chuyển động thật, không phải nhiễu cảm biến |
| Vùng lỗ trên bàn tay đứng yên | 0–12 % | mép ngón và mép trái ảnh (dải mù của camera hai mắt) |
| Trễ trong trình duyệt | 3–5 ms từ lúc Chrome nhận khung đến lúc đọc xong độ sâu | **chỉ là cận dưới**: chưa tính thời gian phơi sáng + truyền USB (cần đồng hồ ngoài để đo) |

Dữ liệu thô của lần đo: `GET /api/chieusau-log` (giữ trong bộ nhớ máy chủ, mất khi tắt bảng).

## 4. So với D405 trong thiết kế Hộp AR

| | D405 (thiết kế) | D435i (đang có) |
|---|---|---|
| Gần nhất | ~7 cm | **~20 cm** ở 848×480 (độ phân giải thấp hơn thì gần hơn, đang chờ đo) |
| Hợp cự ly | 7–50 cm | 20 cm – vài mét |
| RGB ↔ độ sâu | cùng cảm biến, khớp sẵn | **hai cảm biến khác nhau**, trường nhìn khác (RGB hẹp hơn), lệch nhau ~1,5 cm → phải ánh xạ |
| IMU | không | có (cần SDK) |

**Kết luận tạm:** D435i **không hợp** cho camera đặt sát trong lòng Hộp AR nhìn xuống vật cách 10–12 cm. D435i **hợp** khi đặt xa hơn: trên giá cao ≥ 35–40 cm nhìn xuống bàn thí nghiệm, hoặc trước mặt học sinh như webcam (tay cách 30–70 cm, đúng tư thế hiện nay của `/lab`). Ở cự ly đó nhiễu trên tay chỉ cỡ 1–2 mm, tốt hơn nhiều so với `z` tương đối của bộ nhận tay hiện dùng.

## 5. Chưa đo được (cần thầy)

1. **Độ phân giải thấp (640×480, 424×240) có cho tay gần hơn không**: lần thử tự động bị một tab cũ giữ camera ở 848×480 nên mọi chế độ khác đều báo lỗi. Đóng các tab `/chieusau` cũ, mở một tab, chọn `424x240@30`, đưa tay lại gần.
2. **Độ đúng tuyệt đối**: đặt thước, so số "Tại điểm chuột" với khoảng cách thật ở 30 / 50 / 100 cm.
3. Trễ đầu-cuối (vẫy tay trước đồng hồ bấm giây và quay chậm): chưa làm.
4. IMU, ảnh hồng ngoại, bật/tắt máy chiếu tia: cần SDK `pyrealsense2` (chưa cài, chờ thầy đồng ý).

## 6. Đề xuất dùng độ sâu cho `/lab` (A + B + C đã làm ngày 22/12 — `utils/lab/hands/depthHands.ts`, `handsKit.ts`; D chưa làm)

Nguyên tắc chung cho mọi hướng: webcam thường vẫn là chuẩn tối thiểu. Ô "Cam chiều sâu" chỉ hiện khi Chrome thấy một camera tên có chữ "Depth"; tắt ô đó (hoặc rút camera) thì `/lab` chạy y như bây giờ. Bộ nhận tay vẫn chạy trên ảnh RGB của D435i (đã là một webcam thường); độ sâu chỉ thêm số mm cho các điểm khớp.

**Việc nền, hướng nào cũng cần — ánh xạ điểm RGB → điểm độ sâu.** Hai cảm biến lệch nhau và khác trường nhìn. Không cài SDK thì tự hiệu chỉnh một lần: thầy giơ bàn tay mở ở ~40 cm trong 2 giây, máy dò hệ số co + độ lệch sao cho 21 điểm khớp của bộ nhận tay rơi đúng vào khối "vật gần nhất" của ảnh độ sâu; lưu vào trình duyệt. Sai số thị sai còn lại (~17 điểm ảnh ở 40 cm) được sửa theo khoảng cách. Lấy độ sâu tại mỗi khớp bằng trung vị ô 5×5, bỏ số < 20 cm (số giả).

| Hướng | Làm gì | Lợi cho học sinh | Công | Rủi ro |
|---|---|---|---|---|
| **A. Nhón chính xác** | Nhón = khoảng cách 3D thật (mm) giữa đầu ngón cái và ngón trỏ, thay tỉ lệ 2D `pinchRatio` | Hết nhón nhầm khi hai ngón chồng nhau trong ảnh (nhìn nghiêng); cầm / thả dụng cụ chắc hơn | nhỏ | thấp |
| **B. Nghiêng cổ tay thật** | `palmRoll` dùng hiệu độ sâu mm giữa khớp ngón trỏ và ngón út, thay `z` tương đối đang phải lọc rất mạnh | Rót ống nghiệm, nghiêng bình nhạy và không trễ (bỏ được bộ lọc z chậm) | nhỏ | thấp |
| **C. Nhấc vật theo độ cao** | Lấy mặt bàn / tư thế nghỉ làm mốc 0; tay tiến lại gần camera (hoặc nhấc khỏi bàn nếu camera nhìn xuống) = nhấc vật lên trong cảnh 3D | Thao tác 3 chiều thật: nhấc ống nghiệm lên rồi đặt vào giá, cắm pipet xuống | vừa | phải chọn tư thế đặt camera (trước mặt hay trên giá nhìn xuống) |
| **D. Che khuất tay / vật** | Mặt nạ tay theo độ sâu từng điểm ảnh; điểm tay gần hơn dụng cụ thì che dụng cụ, ngược lại dụng cụ che tay | Cảnh như cầm thật (ngón tay vòng ra sau ống nghiệm) | lớn | cần ánh xạ từng điểm ảnh khá chuẩn; ở 20 cm trở xuống mất độ sâu |

Gợi ý thứ tự: **A + B trước** (nhỏ, lợi ngay, dùng chung việc nền), rồi **C** khi thầy chốt cách đặt camera, **D** để sau cùng. Nếu thầy đồng ý cài SDK `pyrealsense2` thì việc nền chính xác hơn (lấy thông số hiệu chỉnh nhà máy một lần, lưu vào cấu hình), nhưng không bắt buộc.

## 7. Khi đã lắp camera nhìn từ trên xuống: các bước thử A + B

Đã làm sẵn theo số đo ở mục 3 (bỏ số < 19,5 cm, ô lấy mẫu 5×5 nghiêng về phía trước, khớp đo hỏng dùng số của bộ nhận tay dời về cùng gốc).

1. **Độ cao giá:** ống kính cách mặt bàn **≥ 50 cm**, để tay nhấc cao 20–25 cm vẫn còn cách camera ≥ 25 cm. Mặt có chữ RealSense nhìn thẳng xuống.
2. Cắm USB 3, đóng mọi tab `/chieusau`. Mở `/chieusau` một lần, xem bàn tay có màu đỏ/cam (gần) trên nền bàn xanh/tím (xa) rồi đóng tab.
3. Mở `/lab`, chọn bài có rót (bàn hóa), bấm "Bật camera tay", chọn camera **"…435i RGB"**, bật "Lật trái–phải / trên–dưới" cho đúng chiều như trước, tích **"Cam chiều sâu"**.
4. **Hiệu chỉnh:** đặt MỘT bàn tay mở, lòng úp, giữa khung, cao hơn mặt bàn 10–15 cm, giữ yên ~2 giây đến khi hiện "Đang đo độ sâu tay". Không có tay thứ hai hay vật khác cao hơn bàn tay trong khung.
5. **Thử A (nhón):** cầm ống nghiệm, nhón lúc nhìn nghiêng (hai ngón chồng nhau trên ảnh nhưng chưa chạm): không được cầm nhầm.
6. **Thử B (nghiêng):** cầm lọ, xoay cổ tay để rót: lọ phải nghiêng theo ngay, không trễ; tay đặt phẳng thì lọ đứng.
   (Trước đây góc nghiêng cổ tay bị TẮT cho mọi bài vì webcam thường quá nhiễu; nay tự bật cho riêng bàn tay đang được camera chiều sâu đo.)
6b. **Thử C (nhấc):** ở bàn hóa, nhón cầm lọ / ống rồi nâng tay lên phía camera: vật nâng lên trong cảnh (bỏ 15 mm rung đầu, 100 mm tay ≈ 0,5 đơn vị cảnh, tối đa 1); hạ tay thì vật hạ, nhả thì về độ cao thường. Đã gắn cho mọi vật CẦM ĐI ĐƯỢC: bàn hóa (lọ, ống, cốc), các thao tác hóa (`HandsChemOps3D`: chai, bình, giẻ, mẩu chất…), va chạm (đĩa, vật cản), lắp ráp, kĩ thuật (`HandsEngOps2/3D`), thẻ lắp vào ổ (`handsOps`). KHÔNG gắn: tay kéo để chỉnh số (thanh trượt, núm, kẹp quang học, cân), dao / kẹp phẫu thuật và tua vít (cần chạm đúng mặt mô / đầu vít). Bài mới: vật đang cầm dùng `P.carry(ptr, h)` thay `P.onPlane(ndc, h)`.
7. Nếu rót / nhón sai: bấm "Hiệu chỉnh lại", làm lại bước 4. Vẫn sai thì tắt ô "Cam chiều sâu": mọi thứ trở về như webcam thường.

Khi chạy bản dev, `/lab` tự gửi về `GET /api/chieusau-log` (`lab: true`): hiệu chỉnh đã lưu, độ cao tay `z` (mm), nhón 2D so với 3D, góc nghiêng, số khớp đo được.
