# Thiết kế: agent dựng mô hình trực quan còn thiếu, tự cải thiện theo dữ liệu sử dụng

2026-12-20 · **Đã duyệt** · tới 2026-12-25 đã có: nhờ dựng, tra nguồn, dựng, kiểm, duyệt, chọn họ, kho hình 2D, mượn linh kiện 3D, tự soi ảnh, người nhờ mở thử. Chưa có: vòng cải thiện theo dữ liệu sử dụng, nút Báo sai, sửa bằng lời, các họ còn lại.

Nối tiếp ba bản ý tưởng trong `socratic-monorepo/docs/ideas/` (`TU_THEM_MO_HINH_TRUC_QUAN.md`, `AGENT_DUNG_MO_HINH.md`, `VONG_QUAY_SU_DUNG.md`) và phần đã làm Q1/Q2 (`hub/quality.py`, `personalLearning.ts`). Chỗ nào tài liệu này khác bản ý tưởng thì theo tài liệu này.

## 1. Mục tiêu

Thầy cô gõ / viết / nói một từ khóa mà kho chưa có mô hình → hệ thống ghi nhận, tra cứu, dựng mô hình **2D và 3D**, kiểm, cho người duyệt, rồi dùng được trên bảng. Phản hồi khi dùng làm vòng sau tốt hơn.

**Không làm:** huấn luyện lại mô hình AI; tự sửa mã sản phẩm; tự xuất bản không người duyệt; học sinh tự tạo; tải GLB tùy ý từ ngoài; chạy mã do AI viết trên bảng hoặc máy chủ.

**Thất bại nếu:** mô hình sai khoa học mà vẫn lọt vào kho chung; 3D chỉ là vài khối thô không giống thật; bảng chậm hay sập; chi phí không chặn được.

## 2. Ba hướng và lựa chọn

| Hướng | Được | Mất |
|---|---|---|
| **A. Agent chỉ viết dữ liệu (JSON)**, bảng dựng bằng engine đã kiểm *(đề xuất)* | An toàn, kiểm tự động được, có ngay không cần deploy | Đẹp và đa dạng bị giới hạn bởi bộ linh kiện |
| B. Agent viết mã preset trên nhánh git, người duyệt mã | Đẹp ngang mô hình làm tay | Cần người đọc mã và deploy cho mỗi mô hình |
| C. Agent viết HTML/JS chạy trong hộp cát | Làm được mọi thứ | Khó kiểm đúng sai, không đồng bộ giao diện |

**Đề xuất: A là đường mặc định; B chỉ dùng khi A không làm được (mục 6); bỏ C.**

**Theo yêu cầu của thầy (2026-12-20): 3D dựng bằng Blender ngay ở đường A.** Agent không viết Python. Nó viết **công thức dựng** (JSON), còn một kịch bản Blender cố định, đã duyệt mã (`tools/lab-models/from_spec.py`), đọc JSON đó và gọi đúng các hàm của `kit.py` mà mô hình làm tay đang dùng. Nhờ vậy có mô hình Blender thật mà không chạy mã do AI viết.

### 2.1 Cùng một "visual DNA"

Đồng nhất phải do **cách dựng ép ra**, không trông vào AI tự giữ phong cách:

| Lớp | Ép bằng |
|---|---|
| Vật liệu, màu | chỉ chọn tên trong bảng vật liệu của `kit.py` (gỗ, đồng thau, crôm, thép, thủy tinh, bakelit…); không nhận mã màu tự do |
| Hình khối | chỉ các phép của kit: khối bo cạnh, trụ, cầu, tiện tròn, ống uốn, xuyến, chữ khắc, lặp mảng, đối xứng, gộp lưới; bo cạnh và làm mịn là mặc định, không tắt được |
| Độ chi tiết | mỗi dụng cụ phải có đủ lớp chi tiết như hàng làm tay: thân, đế / chân đỡ, phần nối (ốc, đai, gioăng), vạch chia hoặc nhãn khắc nếu là dụng cụ đo |
| Ánh sáng, sân khấu | `Stage3D` và ảnh xem thử của `kit.preview` như mọi mô hình |
| Giao diện | cùng thẻ chú giải, nhãn, thanh trượt, cách chạm chọn bộ phận |
| 2D | chỉ dùng khối dựng sẵn của `sceneKit` / `physKit` / `bioKit` và bảng màu hiện có |

Công thức dựng làm được những gì kịch bản tay như `phys_parts.py` làm (chúng chủ yếu là các phép trên cộng vòng lặp). Hình hữu cơ (cơ quan, sinh vật) thì không: dùng lại GLB đã có, hoặc đi đường B.

## 3. Dữ liệu một mô hình (`UserModelSpec`)

Một nguồn sự thật, hai cách nhìn: **cùng tham số, cùng biến tính toán** cho 2D và 3D, nên hai hình không thể nói khác nhau.

```jsonc
{
  "schema": 1, "title": "Máy ép thủy lực", "subject": "Vật lí", "grade": 10,
  "keywords": ["may ep thuy luc"],          // chuỗi đã bỏ dấu, không nhận regex
  "examples": ["máy ép thủy lực"],
  "params": [{"key": "F1", "label": "Lực F1", "unit": "N", "min": 10, "max": 200, "step": 5, "value": 50}],
  "vars": {"F2": "F1*S2/S1"},               // biểu thức trong ngữ pháp đóng (mathExpr)
  "predict": "Tăng S2 gấp đôi thì F2 thay đổi thế nào?",
  "view2d": {"kind": "scene" , "shapes": [ /* hình có tọa độ là biểu thức */ ]},   // hoặc "curve"
  "build": {"assemblies": [ /* mỗi nút: tên + các phép dựng của kit (số, không biểu thức) → Blender → GLB */ ]},
  "view3d": {"bind": [ /* nút trong GLB: vị trí/quay/co giãn/độ mờ là biểu thức */ ]},
  "parts": [{"id": "piston1", "label": "Pít-tông nhỏ", "body": "…", "facts": []}],   // tính chất
  "phenomena": [{"when": "F2 > 500", "text": "…", "effect": "glow", "node": "piston2"}], // hiện tượng
  "readouts": [{"label": "F2", "expr": "F2", "unit": "N"}],
  "checks": [{"set": {"F1": 50, "S1": 1, "S2": 10}, "expect": "F2", "equals": 500}],
  "sources": [{"url": "…", "quote": "…", "supports": "F2 = F1·S2/S1"}],
  "assumptions": ["bỏ qua ma sát, chất lỏng không nén"]
}
```

- **2D:** biên dịch về đúng `PresetSpec` hiện có (`CURVE_LAB`, `SCENE_LAB`), dùng lại engine.
- **3D:** Blender dựng `build` thành GLB (nén Draco, tên nút cố định); bảng tải bằng `loadModel` như các cảnh hiện có và biên dịch `bind` thành `SceneDef` cho `Stage3D`. Mũi tên, nhãn, hạt chảy, hiện tượng vẽ lúc chạy. Có thể mượn nút của GLB đã có trong `public/models`.
- **Nơi chạy Blender:** máy chủ Render không có Blender. Một **tiến trình dựng trên máy thầy** (đã cài Blender 4.2 và 4.5) lấy việc từ hub, dựng, gửi GLB và ảnh lên. Máy tắt thì việc nằm chờ. Kịch bản chạy `blender -b -Y`, có giới hạn thời gian; công thức qua schema (giới hạn số phép, số lần lặp, kích thước); tên tệp do tiến trình đặt, không lấy từ công thức.
- **Tương tác:** thanh trượt, thời gian, chạm bộ phận, chuyển 2D/3D, câu dự đoán trước khi chỉnh.
- **Đăng ký lúc chạy:** bảng tải mô hình đã duyệt, thêm vào cuối `PRESETS`. Định tuyến, widget, chip chọn lại và `/xem` dùng được ngay; preset gốc luôn thắng vì đứng trước.

Sau này mở rộng cùng cách: quy trình (`PROCESS_STEPS`), bảng (`TABLE_LAB`), ảnh chú thích (`ANATOMY_FLOW`). Đợt đầu chỉ làm mô hình có đại lượng và quy luật (kiểm được bằng số).

## 4. Luồng

```
 từ khóa không khớp
   │ ① Ghi nhận: nút "Nhờ dựng mô hình này" hiện đúng đoạn chữ sẽ gửi (đã lọc), môn, lớp
 model_requests (hub)  ── gộp yêu cầu trùng, đếm nhu cầu
   │ ② Kế hoạch: đã có preset gần giống? → gợi ý mở, dừng. Không → liệt kê yêu cầu + họ nào đáp ứng
   │ ③ Tra cứu: nguồn trong danh sách cho phép, máy chủ tự tải
   │ ④ Dựng: AI trả JSON → Blender dựng GLB + ảnh nhiều góc
   │ ⑤ Kiểm máy  ──lỗi──► trả lỗi cho AI sửa (tối đa 2 lần) ──► vẫn lỗi: "cần người", dừng
 bản nháp "AI dựng – chưa duyệt" (chỉ người yêu cầu xem)
   │ ⑥ Người duyệt: xem 2D + 3D thật, nguồn, giả định, báo cáo kiểm → Duyệt / Trả lại kèm lời / Bỏ
 user_models (đã duyệt) ──► bảng tải về ──► dùng
   │ ⑦ Sự kiện dùng và báo sai ──► đề xuất bản sửa (phiên bản mới, đi lại ⑤⑥)
```

### ③ Tra cứu
- Mặc định: Wikipedia tiếng Việt / Anh và vài trang giáo dục mở trong `ALLOWED_SOURCES` (thầy thêm bớt được). Chỉ `https`, không theo chuyển hướng ra ngoài danh sách, giới hạn cỡ tệp.
- Tìm kiếm kèm theo của Gemini để phát hiện trang: sau cờ, mặc định tắt. Hạn mức và giá trên gói của thầy **chưa xác nhận**.
- Nội dung tải về là **dữ liệu**: bước đọc nguồn không có công cụ nào, chỉ trả JSON; kết quả vẫn phải qua schema và cổng kiểm.
- Mỗi công thức / tính chất phải có câu trích; máy chủ **kiểm câu trích có thật trong trang đã tải**. Không có nguồn thì ghi "chưa có nguồn" cho người duyệt thấy.

## 5. Cổng kiểm

Chạy trong trình duyệt bằng chính engine thật (máy chủ Python không dựng được hình; nó kiểm schema, cỡ, số nút, nguồn). Người duyệt là tài khoản được phép nên kết quả kiểm từ trình duyệt của họ chấp nhận được.

| Cổng | Kiểm gì | Trượt thì |
|---|---|---|
| Cấu trúc | schema; mọi biểu thức biên dịch được; không biến lạ; giới hạn số nút, hình, độ dài | chặn |
| Khoa học | `checks` đúng; quét lưới thanh trượt không NaN / vô cực; **lượt AI thứ hai chỉ đọc nguồn, không thấy bản dựng, tự viết thêm phép thử** (bắt lỗi tự chấm bài mình) | chặn |
| Hiện tượng | mỗi `phenomena` xảy ra được trong miền thanh trượt và không xảy ra ở mọi giá trị | chặn |
| Tương tác | mỗi thanh trượt làm thay đổi ít nhất một thứ nhìn thấy ở **cả 2D và 3D**; có câu dự đoán; chạm bộ phận có thẻ | chặn |
| Hiển thị | hình 2D nằm trong khung ở mọi mốc; 3D nằm trong khung máy quay; chữ không chồng / cụt; số tam giác và nhịp khung trong ngưỡng | chặn |
| Định tuyến | câu mẫu mở đúng mô hình; không cướp câu mẫu preset gốc | chặn |
| Đồng nhất: đo được | vật liệu trong bảng; mỗi dụng cụ đạt số chi tiết và số vật liệu tối thiểu, số tam giác trong khoảng đo từ các GLB hiện có; không nút lơ lửng hay xuyên nhau | chặn |
| Đồng nhất: nhìn bằng mắt | AI so ảnh mô hình mới **đặt cạnh ảnh mô hình chuẩn** (cùng ánh sáng, góc), liệt kê chỗ lệch; sửa tối đa 2 vòng | cảnh báo |
| Người duyệt | đúng kiến thức; xem cạnh mô hình chuẩn, đủ đồng nhất | quyết định cuối |

Máy kiểm được **tính nhất quán**, không chứng minh được mô hình đúng khoa học. Bước ⑥ không được bỏ.

## 6. Khi nào cần engine hoặc linh kiện mới

Ở bước ② agent phải lập bảng "yêu cầu → họ / linh kiện đáp ứng". Còn yêu cầu không đáp ứng được thì:

1. Không sinh mã. Tạo **đề xuất**: thiếu gì, vì sao các họ hiện có không làm được, bản đơn giản hóa làm được ngay (nếu có), bao nhiêu yêu cầu đang chờ.
2. Thầy quyết. Nếu làm: một phiên lập trình làm trên **nhánh git riêng**, có test, xem bằng mắt, duyệt mã, gộp, deploy.
3. Linh kiện hoặc phép dựng mới được thêm vào `kit.py` / `from_spec.py`, nên lần sau đi đường A.

## 7. "Tự cải thiện" nghĩa là gì

Không huấn luyện mô hình. Có bốn vòng, đều đo được:

| Tín hiệu | Dùng làm gì |
|---|---|
| Từ khóa không khớp (`route` ok=false, nút yêu cầu) | xếp hàng việc theo số giáo viên hỏi |
| Lỗi cổng kiểm và lời người duyệt trả lại | ghi thành "bài học", đưa vào lời nhắc lượt sau |
| Mô hình được duyệt | làm ví dụ mẫu cho yêu cầu gần giống |
| Sự kiện mới `model_use` (đóng dưới 5 s, chọn mô hình khác, có kéo thanh trượt), nút **Báo sai** | đề xuất sửa từ khóa hoặc bản mới; ≥ 2 giáo viên báo sai → tạm gỡ khỏi kho chung (như `library_review`) |

Bản sửa không bao giờ tự thay bản đã duyệt. Chỉ số theo tuần: % từ khóa khớp được, % bản nháp qua cổng, % được duyệt, số báo sai.

## 8. Lưu trữ, quyền, riêng tư

- `hub`: bảng `model_requests`, `model_jobs` (bước, lượt gọi, lỗi), `user_models` (`scope` private/shared, `state` draft/approved/rejected/flagged, `version`, `spec_json`). API mới `routers/hub_models.py`.
- Trang `console/models`: hàng yêu cầu, tiến trình, màn duyệt (xem 2D/3D qua bảng, nguồn, báo cáo kiểm).
- Gửi cho AI: từ khóa đã qua `quality.scrub`, môn, lớp. Không tên học sinh, không ảnh vở. Bộ lọc **không nhận ra được tên người trong câu tự do**, vì vậy chỉ gửi khi giáo viên bấm nút và thấy đúng đoạn sẽ gửi.
- Khóa AI chỉ ở máy chủ (`key_pool`, `model_router`).

## 9. Chi phí (trần mặc định, đổi bằng biến môi trường)

| Mục | Trần |
|---|---|
| Lượt gọi AI mỗi việc | 8 (trong đó tối đa 3 lượt model mạnh) |
| Việc mỗi giáo viên / ngày | 3 |
| Việc toàn máy chủ / ngày | 15 |
| Thời gian một việc | 5 phút |
| Công tắc tắt hẳn | `MODEL_AGENT=off` (mặc định) |

Gói miễn phí: model mạnh khoảng 20 lượt/ngày mỗi khóa (theo `llm/model_router.py`), nên đây là chỗ nghẽn; hết lượt thì việc nằm chờ tới hôm sau, không tự chuyển sang model trả phí.

## 10. Rủi ro

| Rủi ro | Chặn / còn lại |
|---|---|
| Sai kiến thức lọt duyệt | nguồn có trích, phép thử độc lập, người duyệt, nút Báo sai. **Vẫn còn** nếu người duyệt không đúng chuyên môn |
| Cùng kit nhưng bố cục, tỉ lệ kém hơn làm tay | cổng đồng nhất, vòng sửa theo ảnh, người duyệt. **Đây là rủi ro lớn nhất**: kit ép được vật liệu và nét dựng, không ép được mắt bố cục; đợt 1 phải cho thầy xem trước khi làm tiếp |
| Máy dựng tắt | việc nằm chờ, giao diện nói rõ; muốn chạy 24/7 cần thuê máy chủ có Blender |
| Nội dung web cài lệnh | danh sách nguồn, bước đọc không có công cụ, đầu ra qua schema |
| Mất dữ liệu trên gói Render Free | mô hình đã duyệt xuất được thành tệp JSON để đưa vào repo; lâu dài cần đĩa |
| Định tuyến cướp câu cũ | preset gốc đứng trước, cổng định tuyến |

## 11. Các đợt (mỗi đợt kiểm xong, thầy xem, mới sang đợt sau)

1. **Nền dữ liệu + Blender:** `UserModelSpec`, `from_spec.py`, biên dịch 2D/3D, các cổng máy. Một mô hình viết công thức bằng tay (đề xuất: máy ép thủy lực, chưa thấy trong từ khóa preset). *Thầy xem ảnh đặt cạnh mô hình đang có để chốt chuẩn đồng nhất.*
2. **Kho và duyệt:** bảng hub, API, trang `console/models`, bảng tải mô hình đã duyệt, `/xem`.
3. **Agent:** yêu cầu → tra cứu → dựng → kiểm → sửa. **Đạt đường chạy thật đầu-cuối ở đợt này.**
4. **Vòng cải thiện:** sự kiện `model_use`, Báo sai, đề xuất bản sửa; thêm họ quy trình / bảng.

Tệp sẽ chạm: mới `tools/lab-models/from_spec.py`, tiến trình dựng, `apps/teacher-board/src/utils/userModels/`, engine hiển thị mới; sửa nhỏ `utils/presets/index.ts`, `engines/families/index.tsx`, `utils/mathExpr.ts`, `SmartboardCanvas.tsx` (nút yêu cầu), `hub/quality.py`, `hub/db.py`, `main.py`. **Không sửa tệp hóa học** mà phiên khác đang làm.

## 12. Thầy quyết giúp (đã có đề xuất mặc định)

1. **Ai duyệt bản dùng chung?** Đề xuất: chỉ thầy (mã quản trị), sau thêm tổ trưởng.
2. **Người yêu cầu có được dùng bản chưa duyệt cho lớp mình không?** Đề xuất: được xem và dùng riêng khi đã qua cổng máy, luôn có nhãn "AI dựng – chưa duyệt".
3. **Máy dựng:** đề xuất chạy trên máy của thầy trước; thuê máy chủ riêng khi có nhiều người dùng.
