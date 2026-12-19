# Module "Tự thêm mô hình trực quan": brainstorming và nghiên cứu

*Bản nháp ý tưởng, 2026-12-19. Chưa có mã nào thay đổi theo tài liệu này.*

> Phần "agent tự dựng mô hình từ yêu cầu (kể cả 3D Blender)": xem [AGENT_DUNG_MO_HINH.md](AGENT_DUNG_MO_HINH.md).

## 1. Bài toán

**Hôm nay**, thêm một mô hình trực quan mới là việc của lập trình viên:

1. Viết một `PresetSpec` bằng TypeScript trong `apps/teacher-board/src/utils/presets/<họ>.ts`.
   Trong đó có **hàm** (`fn: (x, p) => …`, `draw: (p, t, s) => Shape[]`, `readouts`), một **regex** từ khóa và các câu mẫu.
2. Với 3D, dựng mô hình bằng script Blender trong `tools/lab-models/*.py`, xuất `.glb` vào `public/`.
3. Chạy kiểm thử (định tuyến câu mẫu, catalog), build, deploy.

Hiện có khoảng 320 preset trong 9 họ engine: CURVE_LAB, ANATOMY_FLOW, PROCESS_STEPS, FEEDBACK_SYSTEM, SCENE_LAB, TRIAL_LAB, TABLE_LAB, CHEM_BENCH, PHYS_BENCH. Có 27 tệp GLB.

**Nút thắt.** Spec chứa *mã* nên không lưu được thành dữ liệu, không gửi qua mạng an toàn, và giáo viên không tự sửa được. Mỗi mô hình mới phải qua tay lập trình viên và một lần deploy.

**Mục tiêu.** Giáo viên (không biết lập trình) tạo được trong 5–15 phút một mô hình mới:

- trông và dùng như mô hình có sẵn;
- mở được trên bảng, `/xem`, điện thoại học sinh;
- gõ hoặc viết tên thì bảng tự mở;
- lưu, sửa, chia sẻ được;
- **không làm bảng chậm, sập hay mất an toàn**.

## 2. Người dùng và tình huống

| Ai | Muốn gì | Ví dụ |
|---|---|---|
| Giáo viên Lí | Đồ thị có thanh trượt từ công thức của mình | "Dao động tắt dần x = A·e^(−bt)·cos(ωt), cho chỉnh b" |
| Giáo viên Sinh | Hình có chú thích, chạm vào từng phần | Ảnh tế bào trong SGK → chấm nhãn từng bào quan |
| Giáo viên Sinh / Hóa | Quá trình nhiều bước có hoạt cảnh | Chu trình Krebs, các kì nguyên phân |
| Giáo viên Hóa / Địa | Bảng tra cứu tô màu theo thuộc tính | Bảng các tỉnh theo dân số, dãy hoạt động kim loại |
| Giáo viên Toán | Thí nghiệm xác suất | Gieo 2 xúc xắc, tổng bằng 7 |
| Giáo viên Sinh / Lí | Mô hình 3D tìm được trên mạng hoặc tự quét | Mô hình động cơ, tim, phân tử, hiện vật bảo tàng |
| Giáo viên rành công nghệ | Mô phỏng tự do bằng mã (thường do AI viết) | Mô phỏng mạch RLC có dao động kí |
| Tổ chuyên môn / trường | Kho chung đã duyệt | Cả tổ Sinh dùng chung bộ mô hình lớp 10 |

## 3. Các hướng tiếp cận (brainstorm)

### Hướng A: "Điền vào khuôn". Mô hình là DỮ LIỆU trên các họ engine có sẵn

Định nghĩa `UserModelSpec`: bản **thuần JSON** của `PresetSpec`. Mọi chỗ đang là hàm thì thay bằng **chuỗi biểu thức**, biên dịch lúc chạy bằng bộ phân tích an toàn.

- **CURVE_LAB:** `curves[].expr = "A*exp(-b*x)*cos(w*x)"`. Tham số tự nhận ra để sinh thanh trượt; `mathExpr.ts` đã làm việc này.
- **SCENE_LAB:** hình vẽ là danh sách `Shape`, tọa độ là biểu thức theo `p`, `t` (`{"t":"circle","cx":"200+80*cos(w*t)",…}`). Thêm vài khối dựng sẵn (trục tọa độ, lò xo, mũi tên lực, vật nặng) gọi theo tên, giống `sceneKit.ts`.
- **ANATOMY_FLOW:** tải ảnh lên (hoặc vẽ đường bao) rồi bấm lên ảnh để đặt nhãn, vùng chạm, nội dung từng phần, thứ tự "đi theo".
- **PROCESS_STEPS, TABLE_LAB, TRIAL_LAB, FEEDBACK_SYSTEM:** vốn gần như dữ liệu sẵn, chỉ cần form.

*Ưu:*

- An toàn tuyệt đối: không có mã lạ, chỉ có biểu thức trong ngữ pháp đóng.
- Đẹp và đồng bộ ngay, vì dùng chung engine: cùng thanh trượt, cùng chế độ học sinh, chia sẻ được.
- Lưu, so sánh và duyệt được như dữ liệu.

*Nhược:* bị giới hạn trong 9 khuôn. Mô hình thật sự mới lạ thì không làm được.

### Hướng B: "Nói cho AI". AI sinh ra DỮ LIỆU của hướng A, không sinh mã

Giáo viên mô tả bằng lời, hoặc chụp hình SGK, hoặc khoanh đề trên bảng. AI chọn khuôn và trả về `UserModelSpec` (JSON theo schema). Hệ thống kiểm schema, chạy thử, cho giáo viên xem trước và sửa bằng chính form của hướng A.

- Đây là điểm cân bằng tốt nhất: dễ như "nhờ AI làm", nhưng đầu ra vẫn là dữ liệu đã kiểm, an toàn như hướng A.
- Nghiên cứu gần đây cho thấy LLM tạo được mô phỏng vật lí dùng được nhưng **thường cần người sửa** ([arXiv 2412.07482](https://arxiv.org/html/2412.07482v1)). Cũng có hệ thống biến hình tĩnh trong sách thành mô phỏng tương tác ([Augmented Physics, UIST 2024](https://arxiv.org/html/2405.18614v2)). Vì vậy bước **xem trước + sửa + kiểm tự động** là bắt buộc, không phải tùy chọn.
- Server đã có hạ tầng gọi Gemini / OpenRouter (`llm/`, `key_pool`) và quy ước khóa AI không đặt ở client.

### Hướng C: "Mô hình 3D của tôi". Tải GLB lên rồi chú thích

Ba nguồn mô hình:

1. Tải tệp `.glb` / `.gltf` lên.
2. Tìm trong kho Creative Commons (Sketchfab Download API có hàng trăm nghìn mô hình CC, phần lớn là CC BY nên **bắt buộc ghi tác giả, giấy phép**, và người dùng phải đăng nhập Sketchfab ([hướng dẫn](https://sketchfab.com/developers/download-api/guidelines), [điều khoản API](https://sketchfab.com/developers/terms))).
3. Sinh từ ảnh bằng API ảnh→3D (Tripo, Meshy, Hunyuan3D đều xuất GLB; giá khoảng vài xu đến 0,1 USD một mô hình theo các trang tổng hợp, cần kiểm lại ([so sánh](https://www.3daistudio.com/blog/best-3d-model-generation-apis-2026), [Meshy](https://www.meshy.ai/th/tutorials/api-quickstart-image-to-3d), [Hunyuan3D trên fal](https://fal.ai/models/fal-ai/hunyuan3d-v3/image-to-3d/api))).

Sau đó dùng **trình chú thích**:

- bấm lên mặt lưới để đặt điểm nhãn;
- chọn nút (node) để gom nhóm bộ phận;
- đặt các hướng nhìn, nội dung từng bộ phận, câu đố "chỉ đúng bộ phận".

Kết quả chính là `AtlasSpec` đã có (`model`, `groups`, `views`, `hidden`, `xray`, `modes`, `flows`), dùng lại nguyên giao diện atlas của `AnatomyFlow`.

*Phải có đường ống kiểm tệp:*

- giới hạn dung lượng;
- chạy [Khronos glTF‑Validator](https://docs.vulkan.org/tutorial/latest/Advanced_glTF/Tooling_Production_Pipeline/03_validation.html) ở server;
- chặn URI ngoài;
- tối ưu bằng `gltf-transform` (meshopt / Draco, nén texture);
- tự host bộ giải nén thay vì tải từ CDN.

Lí do: mô hình nén nhỏ có thể phình ra hàng trăm MB khi giải nén và làm sập trình duyệt máy yếu ([three.js forum](https://discourse.threejs.org/t/wasm-memory-access-out-of-bounds-using-dracoloader-on-mobile-browsers/22930)). Bản port TypeScript của validator cũng khuyên giới hạn kích thước và số lượt kiểm song song ([SECURITY.md](https://raw.githubusercontent.com/decentraland/gltf-validator-ts/HEAD/SECURITY.md)).

### Hướng D: "Mã tự do". HTML/JS chạy trong hộp cát (cho người dùng nâng cao)

Một tệp HTML (thường do AI viết, như các nghiên cứu "MicroSims" ([arXiv 2511.19864](https://arxiv.org/html/2511.19864v1))) chạy trong `iframe sandbox="allow-scripts"`, **không** có `allow-same-origin`:

- trang con có origin `null`, không đọc được cookie, localStorage hay DOM của bảng;
- nếu bật cả hai cờ thì mã bên trong có thể tự gỡ sandbox ([web.dev](https://web.dev/articles/sandboxed-iframes?hl=en), [MDN CSP sandbox](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy/sandbox)).

Nên phục vụ từ **một tên miền riêng** (vd. `sim.<domain>`) kèm CSP chặt (không mạng ngoài, `connect-src 'none'`). Bảng chỉ nói chuyện với mô phỏng qua `postMessage` theo một giao thức nhỏ: `setParam`, `getState`, `ready`, `resize`.

*Ưu:* làm được mọi thứ.

*Nhược:*

- không đồng bộ giao diện;
- khó kiểm đúng sai khoa học;
- vòng lặp vô hạn treo được tab (chỉ treo khung, nhưng vẫn khó chịu);
- **phải duyệt trước khi chia sẻ ra ngoài lớp của chính người tạo**.

Phương án thay hoặc bổ sung: chạy logic trong QuickJS‑WASM để giới hạn thời gian và bộ nhớ. Thư viện này có nhưng chưa được kiểm toán chính thức, nên chỉ coi là lớp phòng thủ thêm ([quickjs-emscripten](https://github.com/justjake/quickjs-emscripten)).

### Hướng E: "Nhúng tài nguyên ngoài". Thắng nhanh

Dán link GeoGebra, PhET, Desmos, YouTube, mô hình Sketchfab thì thành một "thẻ nhúng" trên bảng, cũng trong iframe sandbox.

- GeoGebra có sẵn nhúng iframe, JavaScript API và kho hàng triệu applet. Nhưng chất lượng không đều ([GeoGebra embedding](https://wiki.geogebra.org/en/Reference:GeoGebra_Apps_Embedding)), và dùng API chịu ràng buộc giấy phép của GeoGebra.
- PhET Studio cho giáo viên ẩn/hiện điều khiển, đặt điều kiện ban đầu rồi lưu thành phiên bản riêng ([PhET-iO features](https://phet-io.colorado.edu/io-features)). Đây chính là mô hình "tùy biến thay vì tạo mới" mà hướng A nên học theo.

*Ưu:* rẻ, có ngay.

*Nhược:* phụ thuộc mạng và bên thứ ba; không có thanh trượt hay Socratic của mình; không định tuyến từ chữ viết.

### Hướng F: "Tùy biến mô hình có sẵn" (kiểu PhET Studio)

Từ một preset có sẵn, giáo viên bấm **"Tạo bản của tôi"**:

- đổi giá trị đầu, khóa hoặc ẩn thanh trượt;
- đổi nhãn, câu hỏi Socratic, "Tự tay thử / Em sẽ thấy";
- thêm từ khóa gọi riêng.

Bản lưu chỉ là phần chênh lệch (`baseId` + `overrides`). Đây là việc nhỏ nhất mà phần lớn giáo viên thật sự cần, nên làm trước cả hướng A.

## 4. So sánh

| | F Tùy biến | A Khuôn | B AI → khuôn | C 3D + chú thích | D Mã tự do | E Nhúng |
|---|---|---|---|---|---|---|
| Ai dùng được | Mọi GV | Mọi GV | Mọi GV | GV khá | GV rành CN | Mọi GV |
| Độ phủ ý tưởng | Thấp | Trung bình | Trung bình–cao | Cao (3D) | Rất cao | Cao |
| An toàn | Rất cao | Rất cao | Rất cao | Cao (có đường ống) | Trung bình | Trung bình |
| Đồng bộ giao diện | ✔ | ✔ | ✔ | ✔ | ✘ | ✘ |
| Định tuyến từ chữ viết | ✔ | ✔ | ✔ | ✔ | ✔ (theo tên) | ✔ (theo tên) |
| Công làm (ước) | 1–2 tuần | 3–5 tuần | +2–3 tuần trên A | 3–4 tuần | 2–3 tuần | 1 tuần |
| Kiểm đúng sai | Dễ | Dễ (tự động) | Dễ (tự động) | Trung bình | Khó | Không |

**Đề xuất: F → A → B là xương sống.** C là tính năng "wow" thứ hai. D và E bật sau, có cờ tính năng, chỉ trong phạm vi lớp mình cho tới khi được duyệt.

## 5. Kiến trúc đề xuất

```
          ┌──────────── Trình tạo (wizard) ────────────┐
 Mô tả /  │ 1 chọn khuôn hoặc "bản của tôi" từ preset  │
 ảnh SGK ─┤ 2 điền form  ◄──  AI sinh UserModelSpec    │
 / khoanh │ 3 xem trước trực tiếp (chính engine thật)  │
 bảng     │ 4 Socratic: câu hỏi, Tự tay thử, Em sẽ thấy│
          │ 5 từ khóa + câu mẫu                        │
          │ 6 KIỂM TỰ ĐỘNG  →  lưu nháp / chia sẻ      │
          └───────────────┬────────────────────────────┘
                          │ JSON (có version)
                ┌─────────▼──────────┐   tài sản: ảnh, GLB đã tối ưu
                │ hub: user_models   │── (kho tệp, có hash, giới hạn cỡ)
                │ owner, scope, state│
                │ spec, version, lic │── library_review: báo lỗi, duyệt
                └─────────┬──────────┘
                          │ tải theo tài khoản / trường / công khai
        ┌─────────────────▼─────────────────────────────┐
        │ Bảng: REGISTRY = PRESETS (tĩnh) ∪ USER_MODELS │
        │  matchPresetId → khớp preset gốc trước, rồi   │
        │  "Mô hình của tôi"; compileSpec() → PresetSpec│
        │  → engines/families (không đổi)                │
        └───────────────────────────────────────────────┘
```

### 5.1 Hợp đồng dữ liệu `UserModelSpec`

Hợp đồng đặt ở một tệp **mới** (vd. `packages/types/src/userModel.ts`, hoặc trong app nếu chưa muốn chia sẻ), vì `packages/types/src/index.ts` thuộc danh sách không được sửa. Kiểm bằng `zod`, đã có trong monorepo.

```jsonc
{
  "schema": 1,
  "kind": "CURVE_LAB",            // hoặc SCENE_LAB / ANATOMY_FLOW / … / OVERRIDE / ATLAS3D / SANDBOX / EMBED
  "baseId": null,                  // OVERRIDE: mã preset gốc
  "title": "Dao động tắt dần",
  "engine": "PHYSICS",
  "level": "THPT_STANDARD",
  "question": "Trước khi kéo b: …",
  "keywords": ["dao dong tat dan", "tat dan"],   // CHUỖI đã bỏ dấu, không phải regex
  "examples": ["dao động tắt dần"],
  "data": {
    "xLabel": "t (s)", "yLabel": "x (cm)",
    "xRange": [0, 10], "yRange": ["-A", "A"],      // số hoặc biểu thức
    "params": [{"key": "b", "label": "Hệ số cản", "min": 0, "max": 2, "step": 0.05, "value": 0.3}],
    "curves": [{"id": "x", "label": "x(t)", "color": "#2459C9", "expr": "A*exp(-b*x)*cos(w*x)"}],
    "readouts": [{"label": "Biên độ sau 5 s", "expr": "A*exp(-5*b)", "unit": "cm", "digits": 2}]
  },
  "source": {"license": "own", "credit": ""}
}
```

`compileSpec(user) → PresetSpec`:

- mỗi chuỗi biểu thức thành closure qua **`utils/mathExpr.ts`**, bộ phân tích tự viết, cây cú pháp có danh sách hàm cố định, không `eval`, không truy cập thuộc tính;
- từ khóa thành regex được tạo **bằng mã** từ chuỗi đã escape. Không bao giờ nhận regex do người dùng viết, để tránh ReDoS.

### 5.2 Bộ biểu thức

Mở rộng `mathExpr.ts`:

- so sánh và điều kiện: `if(c, a, b)`, `min`, `max`, `clamp`, `step`;
- hằng vật lí (`g`, `c`, `h`, `e`…);
- `mod`, `floor`, `round`;
- biến hệ thống `t`, và `s.<chọn>` cho lựa chọn.

**Không dùng thư viện ngoài để đánh giá biểu thức.**

- `expr-eval` có CVE 2025 (prototype pollution / thực thi mã) chưa vá dứt điểm ở gói gốc ([NVD CVE-2025-13204](https://nvd.nist.gov/vuln/detail/cve-2025-13204), [CERT VU#263614](https://kb.cert.org/vuls/id/263614)).
- `mathjs` vừa có lỗi thoát sandbox phải vá ở 15.2.0 ([mathjs security](https://mathjs.org/docs/expressions/security.html), [GHSA](https://dev.to/cverports/ghsa-jvff-x2qm-6286-ghsa-jvff-x2qm-6286-arbitrary-javascript-execution-via-sandbox-bypass-in-1bbi)).

Ngữ pháp đóng của mình (không vòng lặp, không định nghĩa hàm, không chuỗi, không thuộc tính) loại bỏ cả lớp lỗi đó. Còn lại chỉ cần giới hạn độ dài biểu thức và số điểm lấy mẫu mỗi khung.

### 5.3 Lưu trữ và chia sẻ (hub)

Bảng `user_models`:

- `id`, `owner_id`, `scope` ∈ {private, class, school, public}, `state` ∈ {draft, published, flagged, archived};
- `version` và `parent_id` (khi "nhân bản & sửa" bản của người khác);
- `spec_json`, `assets[]` (hash, cỡ, kiểu);
- `license`, `credit`, `created_at`, `updated_at`.

Chia sẻ:

- chia sẻ **ngoài lớp mình** thì qua `library_review` (P10 đã có luồng duyệt và báo lỗi);
- mỗi lần sửa tạo version mới; lớp đang dùng giữ bản cũ cho tới khi giáo viên cập nhật.

### 5.4 Trên bảng và trên điện thoại học sinh

- `REGISTRY` gộp preset tĩnh với mô hình người dùng tải lúc đăng nhập. Lưu bộ đệm IndexedDB để chạy được khi mất mạng trong lớp.
- **Định tuyến:**
  - preset gốc thắng mặc định, để câu cũ không bị cướp;
  - mô hình của chính giáo viên thắng nếu từ khóa khớp *chính xác hơn*;
  - luôn hiện chip "Mô hình của tôi: …" cho chọn tay.
- `/xem?m=<id>` cho học sinh: spec JSON được gửi qua phòng học như blueprint, nên điện thoại dựng lại bằng cùng engine.

### 5.5 Kiểm tự động trước khi lưu

Tái dùng tinh thần các test preset hiện có, nhưng chạy ngay trong trình duyệt:

1. Schema hợp lệ. Mọi biểu thức biên dịch được. Không có biến lạ.
2. Quét lưới thanh trượt (vd. 5 giá trị mỗi tham số × vài thời điểm): không NaN hay vô cực ở readout; đường cong không trống; hình SCENE nằm trong khung.
3. Mỗi câu mẫu phải mở đúng mô hình, và **không** cướp câu mẫu của preset gốc. Nếu trùng thì cảnh báo, gợi ý từ khóa khác.
4. Màu đủ tương phản trên nền bảng. Chữ không tràn.
5. 3D: tệp đã qua validator; số tam giác, texture và bộ nhớ ước tính dưới ngưỡng máy bảng.
6. Socratic: phải có câu hỏi dự đoán trước khi kéo. AI có thể gợi ý.

## 6. Trình tạo: trải nghiệm từng bước

1. **Bắt đầu từ đâu?** "Từ mô hình có sẵn" (F) · "Từ khuôn trống" (A) · "Mô tả cho AI" (B) · "Mô hình 3D" (C) · "Dán link" (E).
2. **Chia đôi màn hình:** form bên trái, xem trước thật bên phải; đổi tới đâu thấy tới đó.
3. **Biểu thức:** gõ như trên bảng (`x²`, `√`, `\frac`). Hiện LaTeX ngay dưới ô. Tự sinh thanh trượt cho tham số mới.
4. **Viết tay:** khoanh công thức trên bảng → "Tạo mô hình từ đây" → điền sẵn CURVE_LAB.
5. **Chú thích ảnh hoặc 3D:** chạm để đặt nhãn, kéo để chỉnh, đặt tên nhóm, kiểm "chỉ đúng bộ phận".
6. **Hoàn tất:** đặt tên, từ khóa (gợi ý tự động), câu mẫu, phạm vi chia sẻ, ghi nguồn và giấy phép.

## 7. Rủi ro và cách chặn

| Rủi ro | Chặn |
|---|---|
| XSS qua chữ, đường SVG, nhãn | Render bằng React (không `innerHTML`). `path.d` kiểm regex chỉ cho lệnh SVG và số. URL ảnh chỉ từ kho tài sản của mình. |
| Biểu thức làm treo, ReDoS | Ngữ pháp đóng, giới hạn độ dài và số mẫu. Từ khóa không phải regex. |
| GLB "bom" bộ nhớ, tệp độc | Giới hạn cỡ, validator ở server, tối ưu lại, chặn URI ngoài, tự host decoder. |
| Mã tự do (D) | Origin riêng, `sandbox` không `allow-same-origin`, CSP chặn mạng, chỉ `postMessage`. Mặc định chỉ trong lớp người tạo; chia sẻ phải duyệt. |
| Sai kiến thức, gây hiểu lầm | Kiểm tự động. Nút "Báo sai" cho giáo viên và học sinh. Duyệt khi công khai. Hiện tên người tạo và "chưa duyệt". |
| Bản quyền ảnh, mô hình | Bắt buộc khai nguồn và giấy phép. Hiện ghi công CC BY như Sketchfab yêu cầu. Gỡ theo yêu cầu. |
| Cướp định tuyến của preset gốc | Thứ tự ưu tiên, kiểm câu mẫu chéo, chip chọn tay. |
| Dữ liệu cá nhân | Spec không chứa dữ liệu học sinh. Gửi AI chỉ nội dung bài, không tên học sinh (đúng quy ước hiện tại). Từ 01/01/2026 Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 và Nghị định 356/2025 có hiệu lực, cần ghi trong chính sách quyền riêng tư ([FPF brief](https://fpf.org/wp-content/uploads/2026/01/January-2026-FPF-Issue-Brief-Making-Sense-of-Vietnams-Latest-Data-Protection-and-Governance-Regime-1.pdf), [PwC](https://www.pwc.com/vn/en/publications/legal-news-brief/250811-personal-data-protection-law.html)). |
| Chi phí AI hoặc API 3D | Hạn mức theo tài khoản. Bộ đệm theo mô tả. AI chỉ chạy ở server bằng khóa server (không `NEXT_PUBLIC_*`). |

## 8. Lộ trình đề xuất

| Đợt | Nội dung | Kết quả nhìn thấy |
|---|---|---|
| M0 (1 tuần) | `UserModelSpec` + `compileSpec` cho CURVE_LAB và OVERRIDE. Mở rộng `mathExpr`. Kiểm tự động. Lưu `localStorage` tạm. | Giáo viên tạo đồ thị có thanh trượt và "bản của tôi" trên máy mình |
| M1 (2 tuần) | Hub `user_models` + API. Registry trên bảng, định tuyến, `/xem?m=`, bộ đệm offline. | Mở bằng chữ viết, học sinh xem trên điện thoại |
| M2 (2–3 tuần) | Khuôn TABLE / PROCESS / TRIAL / ANATOMY (ảnh + nhãn). Trình tạo hai cột. | Phủ phần lớn nhu cầu Sinh, Hóa, Địa, Toán |
| M3 (2 tuần) | AI → spec (server, schema, sửa lỗi theo kết quả kiểm). "Tạo từ vùng khoanh". | "Mô tả là có mô hình" |
| M4 (3–4 tuần) | 3D: tải lên, validator, tối ưu, trình chú thích → ATLAS3D. Nguồn Sketchfab CC tùy chọn. | Mô hình 3D tự thêm có nhãn, nhóm, đố |
| M5 (2 tuần) | SCENE_LAB dạng dữ liệu (hình + biểu thức + khối dựng sẵn) | Mô phỏng chuyển động tự tạo |
| M6 (tùy chọn) | Nhúng (E) và mã tự do trong sandbox (D), có cờ tính năng và duyệt | Người dùng nâng cao |

## 9. Câu hỏi cần anh/chị quyết

1. **Ai được tạo?** Chỉ giáo viên, hay cả học sinh (dự án học tập; EjsS cũng dùng cho học sinh tự làm mô phỏng ([EjsS](https://um.es/fem/EjsWiki/Main/WhatIsEJS)))?
2. **Phạm vi chia sẻ mặc định:** riêng tư, hay cả trường? Ai duyệt bản công khai: tổ trưởng, hay đội ngũ của anh/chị?
3. Có chấp nhận **mã tự do (D)** không, hay giữ triết lý "chỉ dữ liệu" cho an toàn tuyệt đối?
4. **3D:** cho tải GLB tự do, hay chỉ qua nguồn đã kiểm (Sketchfab CC, API ảnh→3D có hạn mức)?
5. **Hạ tầng lưu tệp** cho ảnh và GLB: thư mục server hiện tại, hay kho đối tượng (S3 hoặc tương đương)?
6. Mô hình người dùng có được dùng làm **dữ liệu cải thiện AI định tuyến** (vd. "nhiều GV tạo mô hình X, nên đưa vào preset gốc") không?

## 10. Nguồn

- Bảo mật biểu thức: [mathjs security](https://mathjs.org/docs/expressions/security.html) · [mathjs GHSA sandbox bypass](https://dev.to/cverports/ghsa-jvff-x2qm-6286-ghsa-jvff-x2qm-6286-arbitrary-javascript-execution-via-sandbox-bypass-in-1bbi) · [NVD CVE-2025-13204 (expr-eval)](https://nvd.nist.gov/vuln/detail/cve-2025-13204) · [CERT VU#263614](https://kb.cert.org/vuls/id/263614)
- Hộp cát: [web.dev sandboxed iframes](https://web.dev/articles/sandboxed-iframes?hl=en) · [MDN CSP sandbox](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy/sandbox) · [quickjs-emscripten](https://github.com/justjake/quickjs-emscripten)
- 3D: [Khronos glTF‑Validator](https://docs.vulkan.org/tutorial/latest/Advanced_glTF/Tooling_Production_Pipeline/03_validation.html) · [gltf-validator-ts SECURITY](https://raw.githubusercontent.com/decentraland/gltf-validator-ts/HEAD/SECURITY.md) · [Draco trên mobile](https://discourse.threejs.org/t/wasm-memory-access-out-of-bounds-using-dracoloader-on-mobile-browsers/22930) · [Sketchfab Download API guidelines](https://sketchfab.com/developers/download-api/guidelines) · [Sketchfab API terms](https://sketchfab.com/developers/terms) · [So sánh API ảnh→3D 2026](https://www.3daistudio.com/blog/best-3d-model-generation-apis-2026) · [Meshy API](https://www.meshy.ai/th/tutorials/api-quickstart-image-to-3d) · [Hunyuan3D v3 (fal)](https://fal.ai/models/fal-ai/hunyuan3d-v3/image-to-3d/api)
- Công cụ tham khảo: [PhET-iO / Studio](https://phet-io.colorado.edu/io-features) · [GeoGebra embedding](https://wiki.geogebra.org/en/Reference:GeoGebra_Apps_Embedding) · [EjsS](https://um.es/fem/EjsWiki/Main/WhatIsEJS)
- AI tạo mô phỏng: [arXiv 2412.07482](https://arxiv.org/html/2412.07482v1) · [Augmented Physics](https://arxiv.org/html/2405.18614v2) · [MicroSims arXiv 2511.19864](https://arxiv.org/html/2511.19864v1) · [ChatGPT tool arXiv 2508.13011](https://arxiv.org/pdf/2508.13011)
- Pháp lí: [FPF issue brief 01/2026](https://fpf.org/wp-content/uploads/2026/01/January-2026-FPF-Issue-Brief-Making-Sense-of-Vietnams-Latest-Data-Protection-and-Governance-Regime-1.pdf) · [PwC: Luật BVDLCN](https://www.pwc.com/vn/en/publications/legal-news-brief/250811-personal-data-protection-law.html)
