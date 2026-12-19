# Agent dựng mô hình trực quan: từ yêu cầu tới mô hình tương tác (kể cả 3D Blender)

*Bản ý tưởng, 2026-12-19. Bổ sung cho [TU_THEM_MO_HINH_TRUC_QUAN.md](TU_THEM_MO_HINH_TRUC_QUAN.md): tài liệu đó lo phần "mô hình là dữ liệu"; tài liệu này lo phần "ai làm ra dữ liệu đó".*

## 1. Ý tưởng một câu

Giáo viên chỉ viết **đầu vào** (hiện tượng, lớp, ảnh tham khảo nếu có) và **đầu ra mong muốn** (học sinh chỉnh được gì, phải thấy gì). Agent làm thay đúng phần việc lập trình viên đang làm bằng tay:

- đọc 320 preset và bộ dựng sẵn để tìm cái gần nhất;
- dựng mô hình khoa học (công thức, quy luật);
- sinh mô hình tương tác;
- nếu cần thì viết kịch bản Blender ra GLB;
- **tự kiểm, tự sửa**;
- đưa giáo viên bản xem trước trong vài chục giây tới vài phút.

## 2. Vì sao khả thi: sản phẩm đã có sẵn "bộ đồ nghề" cho agent

| Việc lập trình viên đang làm | Thứ có sẵn agent dùng lại |
|---|---|
| Chọn họ engine, viết `PresetSpec` | 9 họ engine, khoảng 320 preset làm ví dụ mẫu (truy hồi few-shot) |
| Vẽ cảnh 2D | `sceneKit.ts`, `bioKit.ts`, `physKit.ts`, `hoaApparatus.ts` |
| Dựng 3D | `tools/lab-models/kit.py` (vật liệu, khối bo cạnh, tiện tròn, chữ khắc, ống uốn, `export_glb`, `preview`), `body_kit.py`, các kịch bản bộ phận, 27 tệp GLB có sẵn (bench, board-parts, cơ thể…) |
| Giao diện 3D tương tác | `Stage3D`, `AtlasSpec` (nhóm, hướng nhìn, xray, dòng chảy, đố) |
| Biểu thức an toàn | `utils/mathExpr.ts` |
| Kiểm chất lượng | Test câu mẫu → preset, catalog, kiểm số học; phía server có SymPy |
| Gọi mô hình AI | `services/ai-engine/llm/` (key pool, model router, Gemini / OpenRouter, ảnh) |

Nghiên cứu 2024–2026 cho thấy hướng "AI viết mã Blender + tự xem ảnh render để sửa" đã chạy được:

- **SceneCraft:** agent lập đồ thị cảnh, sinh mã Blender, mô hình đa phương thức soi ảnh render để sửa, và tự tích lũy thư viện kĩ năng ([arXiv 2403.01248](https://arxiv.org/html/2403.01248v1)).
- **LL3M:** nhiều agent cùng viết mã Blender theo ba pha: sinh, tự phê bình, người dùng tinh chỉnh. Có kho tra cứu API Blender (BlenderRAG). Mã đầu ra dễ đọc, sửa được ([arXiv 2508.08228](https://arxiv.org/abs/2508.08228), [mã nguồn](https://github.com/threedle/ll3m)).
- **BlenderAlchemy:** sửa cảnh bằng tìm kiếm và đánh giá trên ảnh. Tác giả lưu ý tỉ lệ sửa đúng thấp vì "sửa đúng" rất hiếm, nên **thư viện hàm dựng sẵn quan trọng hơn mã tự do** ([arXiv 2404.17672](https://arxiv.org/html/2404.17672v1)).
- **BlenderGym:** bộ đo chuẩn cho các hệ này ([arXiv 2504.01786](https://arxiv.org/html/2504.01786v1)).
- Giới làm công cụ cũng rút ra cùng bài học: để AI **gọi công cụ có tham số kiểm được** thay vì tự ứng biến mã Blender ([blender-ai-mcp](https://mcpservers.org/ko/servers/patrykiti/blender-ai-mcp), [BlenderMCP](https://github.com/ahujasid/blender-mcp)).

Lợi thế lớn nhất của dự án: **không bắt agent dựng từ con số 0.** Nó lắp ghép từ kit và preset đã kiểm, nên nhanh hơn và đúng hơn nhiều so với các hệ tổng quát kể trên.

## 3. Đầu vào: "Phiếu yêu cầu"

Giáo viên gõ tự do. Agent hỏi lại tối đa 2–3 câu nếu thiếu, rồi chốt phiếu:

```yaml
hiện tượng: Con lắc lò xo dao động tắt dần trong dầu
lớp / môn: 12 · Vật lí · Dao động cơ
tham chiếu: [ảnh hình 3.2 SGK]           # tùy chọn
học sinh chỉnh: [khối lượng m, độ cứng k, hệ số cản b]
học sinh thấy:
  - vật nặng dao động thật (3D), lò xo co giãn
  - đồ thị x(t) vẽ dần theo thời gian, đường bao biên độ giảm
  - số đọc: chu kì, biên độ sau 5 s
tiêu chí đúng (agent tự kiểm):
  - b = 0 thì biên độ không đổi
  - tăng b thì biên độ giảm nhanh hơn
  - chu kì ≈ 2π√(m/k) khi b nhỏ
câu hỏi Socratic: dự đoán khi tăng b thì chu kì đổi thế nào?
```

"Tiêu chí đúng" là mấu chốt. Nó biến "đầu ra mong muốn" của giáo viên thành **phép thử chạy được**, nên agent biết khi nào mình xong và giáo viên tin được kết quả.

## 4. Quy trình của agent

```
 Phiếu yêu cầu
      │
 ① HIỂU & LẬP KẾ HOẠCH ── truy hồi: preset gần nhất, kit 2D/3D, GLB có sẵn
      │   quyết định cấp độ L0…L3 (mục 5)
 ② MÔ HÌNH KHOA HỌC ───── phương trình / quy luật dạng biểu thức;
      │   SymPy kiểm thứ nguyên, trường hợp đặc biệt, tiêu chí đúng
 ③ SINH ─────────────────┬─ 2D: UserModelSpec (JSON)
      │                   └─ 3D: kịch bản Blender CHỈ gọi hàm kit (+ bpy giới hạn)
      │                        → chạy Blender headless trong hộp cát → GLB + ảnh xem trước
 ④ TỰ KIỂM & TỰ SỬA ──── kiểm máy: schema, NaN, tiêu chí đúng, câu mẫu, glTF validator, ngân sách tam giác
      │   kiểm mắt: render 3–4 góc → mô hình nhìn ảnh so với phiếu + ảnh SGK → danh sách lỗi
      │   ↺ sửa, tối đa N vòng (N = 3–5)
 ⑤ GIAO ──────────────── bản xem trước thật trên bảng + "phiếu giải thích"
      │   (giả định, công thức, giới hạn, nguồn); giáo viên sửa bằng lời: "lò xo dài hơn"
 ⑥ LƯU & HỌC ─────────── user_models; bản được dùng nhiều → đề xuất thành preset chính thức
```

### Công cụ agent được gọi

Agent dùng công cụ, không phải sinh văn bản tự do:

| Công cụ | Việc |
|---|---|
| `search_presets(query)` | Truy hồi preset và kit gần nhất (embedding trên title, keywords, examples, mô tả họ) |
| `read_preset(id)` | Đọc spec mẫu để bắt chước |
| `compile_spec(spec)` | Biên dịch `UserModelSpec`, trả lỗi cụ thể |
| `run_checks(spec, criteria)` | Quét tham số, kiểm tiêu chí đúng, câu mẫu, NaN, khung hình |
| `sympy_check(expr, facts)` | Thứ nguyên, giới hạn, đạo hàm, so công thức SGK |
| `blender_build(script)` | Chạy Blender headless (`-b -Y`) trong container không mạng, giới hạn thời gian. Trả GLB, nhật kí, số tam giác |
| `render_views(glb, views)` | Ảnh xem trước nhiều góc (Blender hoặc three.js headless) |
| `critique(images, brief, ref)` | Mô hình nhìn ảnh, trả danh sách lỗi có mức độ |
| `gltf_validate(glb)` | Khronos glTF‑Validator + tối ưu bằng `gltf-transform` |

## 5. Bốn cấp đầu ra: agent luôn chọn cấp THẤP NHẤT đáp ứng được phiếu

| Cấp | Agent làm gì | Thời gian ước | Ví dụ |
|---|---|---|---|
| **L0 Dùng lại / tùy biến** | Tìm preset có sẵn, đổi tham số, nhãn, câu hỏi (OVERRIDE) | 5–15 s | "Giới hạn sinh thái của cá rô phi" |
| **L1 Dữ liệu 2D** | Viết `UserModelSpec` cho một trong 9 họ | 20–60 s | Dao động tắt dần (đồ thị), chu trình Krebs (các bước), bảng tính chất |
| **L2 Dữ liệu 3D** | Ghép GLB có sẵn, hoặc sinh GLB mới bằng kit Blender + **cảnh 3D dạng dữ liệu** (mục 6) | 1–4 phút | Con lắc lò xo 3D, ròng rọc, mặt phẳng nghiêng, phân tử, máy biến áp |
| **L3 Mã mới trong hộp cát** | Engine tương tác hoàn toàn mới (HTML/JS) trong iframe sandbox | 2–6 phút, cần duyệt khi chia sẻ | Trò chơi mô phỏng hệ sinh thái nhiều loài |

Với hình **hữu cơ phức tạp** (tim, tế bào, côn trùng): kit Blender hình học khó đạt độ giống. Agent có ba đường:

- ghép từ GLB cơ thể có sẵn;
- gọi API ảnh→3D (Tripo, Meshy, Hunyuan3D xuất GLB, khoảng 1–3 phút) rồi tự đặt nhãn trên mặt lưới;
- nếu chất lượng không đạt, báo thẳng "bản nháp, nên để nhóm nội dung làm tinh".

## 6. Mảnh còn thiếu để 3D tương tác không cần mã: họ `SCENE3D` dạng dữ liệu

Hiện các cảnh 3D tương tác (`Scenes3D*.tsx`, `Hands*3D.tsx`) đều là **mã**. Để agent sinh được 3D *tương tác* chỉ bằng dữ liệu, cần thêm một họ engine mới. Engine này đọc GLB và **ràng buộc nút → biểu thức**:

```jsonc
{
  "kind": "SCENE3D",
  "model": "asset:spring-pendulum.glb",        // GLB do agent dựng, nút đặt tên cố định
  "camera": {"dist": 6, "target": [0, 1, 0], "views": [["Chính diện", 0, 0.2]]},
  "params": [{"key": "b", "label": "Hệ số cản", "min": 0, "max": 1, "step": 0.05, "value": 0.2}],
  "time": {"max": 20, "autoplay": true},
  "vars": {"x": "A*exp(-b*t/(2*m))*cos(sqrt(k/m)*t)"},   // mô hình khoa học
  "bind": [
    {"node": "mass",   "position.y": "1.2 - x"},
    {"node": "spring", "scale.y": "(1.2 - x)/1.2"},
    {"node": "oil",    "material.opacity": "0.3 + b*0.5"}
  ],
  "parts": [{"node": "mass", "label": "Vật nặng m", "body": "…"}],
  "plot": {"x": "t", "y": "x", "envelope": "A*exp(-b*t/(2*m))"},
  "readouts": [{"label": "Chu kì", "expr": "2*pi*sqrt(m/k)", "unit": "s"}]
}
```

- **An toàn:** biểu thức chạy qua `mathExpr`. Nút chỉ được đổi vị trí, quay, phóng và độ mờ.
- **Tương tác:** thanh trượt, thời gian, chạm vào bộ phận (dùng lại `Stage3D`, `AtlasSpec`).
- Agent chỉ phải sinh **GLB có tên nút đúng** + **JSON ràng buộc**. Đây là việc hẹp, kiểm được tự động: nút nào trong `bind` mà không có trong GLB thì báo lỗi ngay.

## 7. Kiểm để tin được (không chỉ "trông đẹp")

1. **Kiểm số:** tiêu chí đúng của phiếu thành phép thử. Ví dụ: chạy mô phỏng với b = 0 và b = 0,5 rồi so biên độ. Thứ nguyên bằng SymPy.
2. **Kiểm hình:**
   - render nhiều góc, mô hình nhìn ảnh so với phiếu và ảnh SGK;
   - phát hiện vật xuyên nhau, sai tỉ lệ, nhãn che, màu khó nhìn trên nền bảng (giống vòng tự phê bình của SceneCraft / LL3M).
3. **Kiểm kĩ thuật:**
   - glTF‑Validator;
   - ≤ ngân sách tam giác và texture của máy bảng;
   - tên nút khớp `bind`;
   - câu mẫu mở đúng mô hình, không cướp preset gốc.
4. **Kiểm sư phạm:** có câu dự đoán trước khi chỉnh; "Em sẽ thấy" khớp với cái mô hình thật sự cho thấy.
5. **Minh bạch:** "phiếu giải thích" luôn đi kèm, gồm giả định, công thức, phạm vi đúng và chỗ đã đơn giản hóa. Nhãn "AI dựng – chưa duyệt" cho tới khi giáo viên hoặc tổ duyệt.

## 8. An toàn khi agent chạy mã

- **Blender:** Python trong Blender không bị giới hạn gì; tệp `.blend` còn có thể tự chạy script ([Blender manual: Scripting & Security](https://docs.blender.org/manual/en/4.5/advanced/scripting/security.html)). Vì vậy:
  - chạy `blender -b -Y` (tắt tự chạy);
  - trong container riêng, **không mạng**, người dùng không phải root;
  - thư mục vào chỉ đọc, thư mục ra giới hạn dung lượng;
  - giới hạn thời gian và bộ nhớ;
  - kịch bản chỉ được `from kit import *` và một danh sách `bpy` cho phép, kiểm bằng phân tích AST trước khi chạy (cấm `os`, `subprocess`, `open`, `socket`, `__import__`).
- **L3 (mã web):** iframe `sandbox="allow-scripts"` không `allow-same-origin`, origin riêng, CSP chặn mạng ([web.dev](https://web.dev/articles/sandboxed-iframes?hl=en)).
- **AI:** chạy ở server bằng khóa server; không gửi tên hay dữ liệu học sinh; hạn mức lượt dựng theo tài khoản.

## 9. "Thời gian ngắn nhất": làm sao cho nhanh

- **Truy hồi trước, sinh sau:** phần lớn yêu cầu rơi vào L0/L1 nên xong trong dưới 1 phút.
- **Song song:** trong lúc agent viết mô hình khoa học, Blender đã dựng phần tĩnh (khung, giá, bàn thí nghiệm) từ kit.
- **Xem trước sớm:** hiện bản 2D hoặc bản 3D thô ngay. Bản đẹp hơn cập nhật dần trong khi giáo viên đã dùng được.
- **Bộ đệm theo phiếu:** cùng hiện tượng và cùng yêu cầu thì trả ngay bản đã dựng (sau khi đã duyệt).
- **Kho bộ phận lớn dần:** mỗi bộ phận 3D agent dựng đạt chất lượng (lò xo, ròng rọc, cốc, đèn, nam châm…) được lưu thành hàm kit mới, nên lần sau nhanh hơn. Đây chính là "thư viện kĩ năng" của SceneCraft.
- **Mô hình AI theo việc:** mô hình nhanh, rẻ để truy hồi và lập kế hoạch; mô hình mạnh để viết mã 3D và tự phê bình; mô hình nhìn ảnh để soi render.

## 10. Thành thật về giới hạn

- Mô hình cơ học, điện, quang, hóa có quy luật rõ: **làm tốt**, vì kiểm bằng số được.
- Giải phẫu và sinh học hình thái chi tiết: **bản nháp nhanh**, chưa bằng hàng làm tay (như atlas GLB hiện tại). Cần duyệt.
- Hiện tượng chưa có quy luật đơn giản (thời tiết, hệ sinh thái phức tạp): agent nên chọn mô hình đơn giản hóa và **nói rõ là đơn giản hóa**.
- Tỉ lệ đạt yêu cầu ngay lần đầu sẽ không phải 100%. Vòng tự kiểm và nút "sửa bằng lời" là bắt buộc. Cần đo trên một bộ đề chuẩn (xem mục 11).

## 11. Lộ trình gợi ý

| Đợt | Nội dung | Đo bằng |
|---|---|---|
| A0 (1 tuần) | Bộ đề chuẩn: 40 phiếu yêu cầu thật của giáo viên, chia đều L0–L2, kèm tiêu chí đúng | Thước đo cho mọi đợt sau |
| A1 (2 tuần) | `UserModelSpec` + `compileSpec` + `run_checks` (nền của tài liệu kia, mục M0–M1) | Spec tay qua được kiểm |
| A2 (2 tuần) | Agent L0/L1: truy hồi preset, sinh spec, vòng tự sửa theo lỗi kiểm; giao diện "phiếu yêu cầu → xem trước → sửa bằng lời" | % phiếu L0/L1 đạt tiêu chí ≤ 3 vòng, thời gian trung vị |
| A3 (2–3 tuần) | Họ `SCENE3D` dạng dữ liệu (ràng buộc nút → biểu thức) trên `Stage3D` | Dựng tay lại 3 cảnh 3D cũ chỉ bằng JSON |
| A4 (3 tuần) | Dịch vụ Blender trong hộp cát + `blender_build` / `render_views` / `critique`; agent L2 chỉ dùng kit | % phiếu L2 đạt, thời gian, số tam giác |
| A5 (tùy chọn) | API ảnh→3D cho hình hữu cơ; L3 mã trong sandbox; lưu bộ phận tốt thành kit mới | Chất lượng theo đánh giá của giáo viên |

## 12. Cần anh/chị quyết thêm

1. **Ngân sách AI mỗi lượt dựng:** lượt 3D có thể tốn vài chục nghìn token và vài lần gọi mô hình nhìn ảnh. Có giới hạn lượt theo giáo viên không?
2. **Máy chạy Blender:** server hiện tại (cần cài Blender, CPU đủ mạnh) hay một dịch vụ riêng có hàng đợi?
3. **Bản AI dựng hiện cho học sinh ngay, hay phải qua giáo viên bấm "duyệt" trước?**
4. Có muốn agent được **dùng API ảnh→3D trả phí** cho hình hữu cơ không?

## 13. Nguồn

- SceneCraft: [arXiv 2403.01248](https://arxiv.org/html/2403.01248v1) · LL3M: [arXiv 2508.08228](https://arxiv.org/abs/2508.08228), [GitHub](https://github.com/threedle/ll3m) · BlenderAlchemy: [arXiv 2404.17672](https://arxiv.org/html/2404.17672v1) · BlenderGym: [arXiv 2504.01786](https://arxiv.org/html/2504.01786v1) · L3GO: [arXiv 2402.09052](https://arxiv.org/pdf/2402.09052) · BlenderRAG: [arXiv 2605.00632](https://arxiv.org/pdf/2605.00632) · SimWorlds: [arXiv 2607.01766](https://arxiv.org/pdf/2607.01766)
- Công cụ: [BlenderMCP](https://github.com/ahujasid/blender-mcp) · [blender-ai-mcp](https://mcpservers.org/ko/servers/patrykiti/blender-ai-mcp) · [Blender: Scripting & Security](https://docs.blender.org/manual/en/4.5/advanced/scripting/security.html)
- AI tạo mô phỏng giáo dục: [arXiv 2412.07482](https://arxiv.org/html/2412.07482v1) · [Augmented Physics](https://arxiv.org/html/2405.18614v2)
- Hộp cát web: [web.dev sandboxed iframes](https://web.dev/articles/sandboxed-iframes?hl=en)
