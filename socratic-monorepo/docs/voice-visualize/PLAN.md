# Trực quan hóa bằng giọng nói (realtime)

Thầy nói đề vật lí → mô hình dựng dần ngay lúc nói. Ví dụ: "đòn bẩy có cánh tay đòn là 50 cm và 80 cm với hai vật lần lượt là 10 kg và 50 kg" → đòn bẩy hiện ra khi nghe chữ "đòn bẩy", d₁ = 0,5 m khi nghe "50 cm", d₂ = 0,8 m, m₁ = 10 kg, m₂ = 50 kg, đòn nghiêng theo.

## Quyết định đã chốt
- Thiết bị: bảng tương tác Android, Chrome, có mạng.
- Cách 3: khuôn nhận giọng đổi được nhà cung cấp; thử so sánh trên giọng thật rồi mới chọn nhà chính; luôn có đường lui.
- Nhà cung cấp làm sẵn: (a) Chrome Web Speech (mặc định, miễn phí, là đường lui); (b) Soniox `stt-rt-v6` qua cầu nối WebSocket của AI Engine (khóa API không rời máy chủ). Google Chirp 3 để sau, thêm bằng cùng khuôn.
- Phần HIỂU câu chạy trên bảng bằng luật, không gọi AI mỗi từ. Chỉ gọi lại luồng Trực quan/Hỏi đáp cũ khi luật không nhận ra mô hình.

## Nguyên tắc chống lỗi
1. **Thuần hàm, chạy lại toàn bộ**: `interpretSpeech(transcript)` luôn tính lại từ toàn bộ chữ của đoạn đang nói → không có trạng thái tích lũy để lệch. Cùng chữ vào thì cùng kết quả ra.
2. **Không đoán**: số nào không gán được vai (không rõ của vật nào) thì bỏ qua và nói rõ; không tự điền số mặc định thay số thầy nói.
3. **Không cắt số lặng lẽ**: số vượt thang thanh trượt thì báo "x vượt thang a–b", không nhét vào.
4. **Đơn vị**: đổi về đơn vị của mô hình (cm→m, g→kg); đơn vị lạ thì không gán.
5. **Chữ tạm (interim) có thể đổi**: "năm" rồi "năm mươi". Áp có làm mượt (≤ 1 lần/khung hình), chữ chốt (final) luôn ghi đè.
6. **Đường lui**: server STT lỗi/chưa cấu hình/mất mạng → chuyển Chrome Web Speech, báo một dòng. Không treo "Đang nghe".
7. **Dừng thật**: chạm mic lần nữa hoặc đóng thẻ → đóng micro, đóng WebSocket, hủy hẹn giờ.
8. **Chi phí có trần** (cầu nối): tối đa 2 phiên đồng thời, mỗi phiên ≤ 10 phút, tổng ≤ `STT_DAILY_MINUTES` phút/ngày (mặc định 600), khóa chưa đặt thì trả 4503.

## Kiến trúc
```
mic ─▶ SttProvider (chrome | server) ─onPartial/onFinal(text)─▶ interpretSpeech ─▶ {templateId, params, notes, warnings}
                                                                  │                     │
                                          makePresetBlueprint(templateId) ◀──────────────┘
                                          voiceParamBus.publish(templateId, params) ─▶ SceneLab.onSet (kẹp theo thanh trượt)
```
Tệp mới (teacher-board/src/utils/voice/): `viNumber.ts` (số/đơn vị tiếng Việt), `speechQuantities.ts` (tìm đại lượng + đơn vị), `speechModels.ts` (bảng mô hình: đòn bẩy trước), `voiceParamBus.ts`, `stt/{types,chromeProvider,serverProvider,pcmWorklet}.ts`.
Phía máy chủ: `routers/stt_ws.py` (`GET /api/v1/stt/status`, `WS /ws/stt`), nhà cung cấp khác thêm bằng một lớp.

## Các bước (mỗi bước kết thúc bằng test xanh)
1. **Số tiếng Việt** `viNumber.ts`: chữ số, "năm mươi", "hai mươi lăm", "một trăm", "rưỡi", "không phẩy năm", "hai chấm năm", "0,5", "1.200"; đơn vị cm/mét/m/kg/gam/g và các cách đọc ("xen ti mét", "ki lô gam"). Test bảng ≥ 40 ca.
2. **Đại lượng** `speechQuantities.ts`: danh sách {giá trị, đơn vị, loại: dài/khối lượng, vị trí}. Test: số dính đơn vị "80cm", nhiều số một câu, số không đơn vị.
3. **Mô hình đòn bẩy** `speechModels.ts`: nhận "đòn bẩy / moment lực / cánh tay đòn"; gán d₁,d₂ theo thứ tự nói, m₁,m₂ theo thứ tự nói; từ "trái/phải/thứ nhất/thứ hai/vật A/B" đổi vai; chỉ lấy phần sau lần nhắc mô hình cuối; mở rộng thang m (0–100 kg) và d (0,1–4 m) trong preset. Test: câu mẫu của thầy từng chữ một (cắt dần chữ) – kết quả không bao giờ ném lỗi, không gán sai vai.
4. **Cầu nối tham số** `voiceParamBus.ts` + `SceneLab` nghe cầu nối (phát lại giá trị đang chờ khi cảnh vừa mở, sau khi mở bài mới thì xóa). Test: publish trước/sau khi mount, kẹp thang.
5. **Khuôn nhận giọng** `stt/types.ts` + `chromeProvider.ts` (continuous, interim, tự khởi động lại khi Chrome ngắt, bỏ lặp) + `serverProvider.ts` (AudioWorklet → PCM16 mono 16 kHz, khung 100 ms, hàng đợi khi WS chưa mở) + bộ quản lý đường lui. Test với WebSocket/SpeechRecognition giả.
6. **Cầu nối máy chủ** `routers/stt_ws.py`: kiểm trần, mở WS tới `wss://stt-rt.soniox.com/transcribe-websocket`, gửi cấu hình (model `stt-rt-v6`, `pcm_s16le`, 16000, 1 kênh, `language_hints:["vi"]`, `context.terms` từ vựng vật lí), chuyển tiếp âm thanh nhị phân, chuyển `tokens` về bảng dạng `{type:"partial"|"final", text}`, kết thúc bằng khung rỗng, đóng sạch khi một đầu rớt. Test pytest với Soniox giả.
7. **Nối vào bảng** `SmartboardCanvas.handleVoiceDictation`: dùng khuôn mới; khi chữ nhận ra mô hình thì mở bài + áp tham số realtime, hiện dải "Đang nghe: …" kèm số đã hiểu; khi chốt mà không nhận ra mô hình thì chạy đường cũ (Hỏi đáp / Trực quan). Giữ nguyên `uxVoice.test.tsx`.
8. **Công cụ so sánh** trang `/voice-bench` trên chính bảng: 20 câu đọc to → đúng số/đơn vị, thời gian tới chữ đầu và tới đủ số đúng, cho từng nhà cung cấp. (Đổi so với kế hoạch đầu: không dùng WAV + dòng lệnh vì Chrome không chạy được ngoài trình duyệt, mà so sánh công bằng cần cùng một giọng, cùng một thiết bị.)
9. **Kiểm toàn bộ** + cập nhật `.ai/HANDOFF.md`, `.ai/INTERFACES.md`.

## Trạng thái (2026-12-14)
Bước 1–9 đã làm cho đòn bẩy (2026-12-13) và mở rộng sang mọi mô hình có thanh trượt (2026-12-14); xem `.ai/HANDOFF.md` hai mục này cho kết quả kiểm và danh sách chưa kiểm.

## Chưa làm / không đảm bảo
- Số liệu độ chính xác tiếng Việt của Soniox/Chirp là của nhà cung cấp; chưa có phép đo độc lập → bước 8 mới là căn cứ.
- Mô hình có thanh trượt (87 mô hình: SCENE_LAB, CURVE_LAB, FEEDBACK_SYSTEM, TRIAL_LAB) nhận số bằng `speechGeneric.ts`, tự suy ra từ nhãn + đơn vị của thanh trượt (không cần viết tay từng mô hình); đòn bẩy giữ riêng vì có từ chỉ bên trái/phải. Thêm mô hình có thanh trượt mới thì được nhận tự động, `voiceGeneric.test.ts` kiểm cả vòng nói-đọc-áp cho từng mô hình.
- Chuỗi bước (PROCESS_STEPS, 13 mô hình) nói được từ 2026-12-16: "bước 3", tên bước, "bước tiếp/trước", "tự chạy/tạm dừng" (`speechSteps.ts`). Giải phẫu (ANATOMY_FLOW, 21) và bảng tra (TABLE_LAB, 6) nói được từ 2026-12-16 (`speechPick.ts`: chọn bộ phận/ô theo tên, đi theo, ẩn/hiện nhóm, tô màu). Còn PHYS_BENCH, CHEM_BENCH (85 bài thực hành) chỉ mở theo tên; dụng cụ, công tắc chưa nói được.
- Lời tự sửa ("10 kg à nhầm 12 kg", "12 kg chứ không phải 10 kg") hiểu được từ 2026-12-16 (`corrections.ts`).
- Cấu hình thật (`SONIOX_API_KEY` trên Render, `NEXT_PUBLIC_BACKEND_URL` đã có) do thầy đặt; chưa thử trên bảng Android thật.
