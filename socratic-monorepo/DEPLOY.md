# Triển khai bản web: Vercel (ba giao diện) + Render (máy chủ AI)

```
Bảng ở lớp ──► Vercel  socratic-board    (bảng chiếu, Next.js)         ─┐
Điện thoại GV ► Vercel  socratic-console  (trang quản lý giáo viên)     ├─► Render socratic-ai-engine (FastAPI + SQLite + ảnh)
Học sinh ────► Vercel  socratic-student  (ứng dụng học sinh)            ─┘   ◄── trình duyệt gọi THẲNG (REST + WebSocket)
```

**Tóm tắt phương án** (chi tiết từng bước bên dưới):

| Thành phần | Nơi chạy | Gói đề xuất | Vì sao |
|---|---|---|---|
| Máy chủ AI `services/ai-engine` | Render, Singapore | **Thử nghiệm**: Free. **Dùng thật ở trường**: Starter + **Disk 1 GB** gắn `/var/data` | Free ngủ sau 15 phút và **mất dữ liệu** (tài khoản, giáo án, kho, bài nộp, ảnh vở) mỗi lần khởi động lại. Phòng học, mã ghép giữ trong bộ nhớ nên chỉ chạy **một** máy (không bật nhiều instance) |
| Bảng `apps/teacher-board` | Vercel, `sin1` | Hobby (phi thương mại) / Pro | Tệp tĩnh + mô hình 3D qua CDN; camera tay cần https |
| Trang quản lý `apps/teacher-console` | Vercel, `sin1` | như trên | Giáo viên dùng trên điện thoại: nhận bảng bằng QR, điều khiển bảng, chấm vở bằng camera |
| App học sinh `apps/student-app` | Vercel, `sin1` | như trên | Mở bằng QR giao bài, chụp vở nộp bài |
| Tên miền (khuyên dùng) | DNS của trường | — | `board.`, `console.`, `hocsinh.`, `api.` cùng một tên miền: QR ngắn, dễ đặt CORS. Đặt tên có chữ `board`/`console` thì bảng tự đoán được địa chỉ trang quản lý |

Khi trường cần dữ liệu ở trong nước hoặc không có internet ổn định: chạy cả bốn thành phần trên **một máy chủ trong mạng LAN** (`npm run build && npm start` cho ba app + `uvicorn` cho máy chủ AI, xem mục 10); bảng và điện thoại dùng địa chỉ IP LAN.

## 0. Vì sao bản web vẫn mượt như chạy cục bộ

| Việc | Chạy ở đâu | Ghi chú |
|---|---|---|
| Viết/vẽ, nhận dạng chữ viết tay (bộ cục bộ), định tuyến 42 mô phỏng, mô phỏng, hình học, vẽ hình từ đề, tua lại bài giảng | **Trong trình duyệt** | Không phụ thuộc mạng; giống hệt local |
| Đồ thị (matplotlib), Vision đọc chữ, chấm bài, Lớp học realtime | Render | Một chặng từ trình duyệt tới Render; Singapore gần Việt Nam |

Những thay đổi đã làm để bản web không chậm hơn local:

- **Trình duyệt gọi thẳng Render** (biến `NEXT_PUBLIC_BACKEND_URL` tự lấy từ `BACKEND_URL`): bỏ một chặng proxy của Vercel và giới hạn 30 giây của rewrite. Rewrite còn lại chỉ là đường dự phòng.
- **Hết mọi lời gọi tới `127.0.0.1`** trong mã giao diện (trước đây còn 14 chỗ). Trên web công khai Chrome sẽ hỏi quyền "truy cập thiết bị trong mạng nội bộ" nếu trang gọi `127.0.0.1`; nay mọi địa chỉ đi qua `apiBase()` (`src/utils/apiBase.ts`).
- **Khởi động nóng + nén gzip** trên Render: lời gọi đầu tiên không bị giật vì nạp thư viện nặng; JSON/SVG lớn nén nhỏ hơn nhiều.
- **WebSocket Lớp học chạy được**: `requirements.txt` trước đây chỉ có `uvicorn` trơn nên WebSocket trả 404 trên Render; nay dùng `uvicorn[standard]`.
- **Region Singapore** cho cả Render (`render.yaml`) lẫn hàm của Vercel (`vercel.json`).

Tối ưu tải cho phòng thực hành `/lab` (3D):

- **Mô hình Blender nén Draco**: 13 tệp `public/models/*.glb` từ 25 MB còn 6,7 MB (nhỏ hơn 73 %). `kit.export_glb` (`tools/lab-models/kit.py`) tự nén; muốn xuất không nén để gỡ lỗi: `NO_DRACO=1`. Cảnh giải nén bằng `DRACOLoader` với bộ giải nén ở `public/draco` (cùng nguồn, không phụ thuộc CDN ngoài). Dựng lại mô hình: chạy các kịch bản trong `tools/lab-models/` như hướng dẫn ở đầu từng tệp.
- **Cache dài hạn**: `/models/*` và `/draco/*` gửi `Cache-Control: immutable` (1 năm); địa chỉ mô hình có `?v=<mã commit>` (`NEXT_PUBLIC_ASSET_V` lấy từ `VERCEL_GIT_COMMIT_SHA`), nên mỗi lần deploy trình duyệt tải bản mới, các lần mở sau thì lấy từ bộ nhớ đệm.
- **Chất lượng thích nghi** (`Stage3D.tsx`): máy chạy dưới ~30 khung/giây thì tự hạ độ phân giải từng bậc rồi tắt bóng đổ; lựa chọn nhớ trong phiên.
- **Camera**: `Permissions-Policy` của bảng giáo viên cho phép `camera=(self)` (trước đó `camera=()` chặn camera tay trên bản deploy). Camera chỉ chạy trên `https` (Vercel có sẵn) hoặc `localhost`.
- Kích thước đã đo (`next build`, trước đợt tối ưu này): `/lab` 431 kB, bảng `/` 965 kB tải lần đầu. Đợt tối ưu sau đó: **bảng mẫu nét viết tay `inkGlyphs.json` (640 kB, 162 kB nén, hơn 1/6 gói đầu) chuyển thành `import()` động** (nạp ngay khi trình duyệt chạy xong gói chính, không chặn vẽ trang; mã nguồn trong gói đầu giảm 2865 → 2231 kB theo đồ thị `import` tĩnh); `three` không nằm trong gói đầu của bảng (đã kiểm). Chưa đo lại bằng `next build` thật sau thay đổi này. Chia nhỏ tiếp các panel trong `SmartboardCanvas.tsx` chỉ bớt khoảng 35–40 kB nén và buộc sửa nhiều test, nên chưa làm.
- **Bỏ KaTeX từ CDN** trong `layout.tsx` (CSS chặn vẽ trang + một script bên thứ ba, bản 0.16.8 lệch với gói npm 0.19 mà mã thực sự dùng): `globals.css` đã nhập CSS từ gói npm.
- **Render**: `--timeout-keep-alive 75` (tránh 502 do bộ cân tải cắt kết nối giữ sống); đồ thị `/api/v1/plot` có cache LRU 256 mục và `Cache-Control: public, max-age=3600` (đo cục bộ: lần lặp lại 100–260 ms → 0–16 ms); thanh trạng thái gọi thẳng Render trước, rewrite của Vercel (treo tới 30 s khi Render ngủ) chỉ còn là đường dự phòng.

Đã kiểm chứng trong môi trường Python **sạch chỉ cài `requirements.txt`** (giả lập Render, chạy `APP_ENV=production`, không có tệp `.env`): khởi động tới `/health` trong 1,7 giây; đồ thị lần đầu 0,22 giây; gzip hoạt động; CORS cho `*.vercel.app` và chặn tên miền lạ; ghi khóa AI qua API bị tắt; giới hạn tần suất trả 429 đúng; tạo phòng và nối WebSocket giáo viên thành công. Đây là giả lập trên máy bạn, **chưa phải bản chạy thật trên Render/Vercel**: hãy làm bước 4 (kiểm tra) sau khi deploy.

---

## 1. Chuẩn bị (một lần)

1. Tài khoản GitHub (repo `github.com/dinhmanhcvp/EdTech`), [Render](https://render.com), [Vercel](https://vercel.com); đăng nhập bằng GitHub.
2. Đẩy mã lên GitHub (chỉ phần đã **commit** mới được triển khai):
   ```bash
   git status
   git push origin main
   ```
   Đừng `git add` video/slide (`*.mp4`, `*.mov`, `*.pptx`): GitHub từ chối tệp > 100 MB. Khóa AI thật nằm trong `services/ai-engine/.env` và `apps/teacher-board/.env.local`; hai tệp này đã được `.gitignore` bỏ qua và **không** được triển khai. Khóa phải nhập lại trên Render (bước 2).

## 2. Render: máy chủ AI

1. Render Dashboard → **New +** → **Blueprint** → chọn repo → Render đọc `render.yaml` và tạo dịch vụ **socratic-ai-engine** (region Singapore).
2. Điền các biến hỏi khi tạo (có thể sửa sau trong *Environment*):

   | Biến | Giá trị | Ghi chú |
   |---|---|---|
   | `OPENROUTER_API_KEYS` | `sk-or-v1-…` | **Bắt buộc cho AI Vision**. Nhiều khóa ngăn bằng dấu phẩy để tự xoay vòng |
   | `VISION_PROVIDER` | `auto` (đã đặt sẵn) | Gemini trước, OpenRouter dự phòng; `openrouter` hoặc `gemini` để chỉ dùng một bên |
   | `GEMINI_API_KEYS` | `AQ.…1,AQ.…2` | Nhiều khóa, mỗi khóa một dự án Google; `GEMINI_RPM_PER_KEY` (mặc định 8) giữ mỗi khóa dưới hạn mức |
   | `OPENROUTER_VISION_MODELS` | để trống | Tùy chọn. Mặc định thử lần lượt `google/gemini-2.5-flash`, `google/gemini-2.5-flash-lite`, `qwen/qwen3-vl-30b-a3b-instruct`, `openai/gpt-4o-mini`, rồi `google/gemma-4-31b-it:free` |
   | `CORS_ORIGINS` | để trống lúc đầu | Điền sau bước 4 (ba địa chỉ Vercel) |
   | `STUDENT_CONTEXT_SECRET` | Render tự sinh | **Bắt buộc**: thiếu thì mọi `/api/v1/hub/*` (giáo án, kho, chấm bài, app học sinh) trả 503 `hub_secret_not_configured` |
   | `STUDENT_APP_URL` | địa chỉ app học sinh (bước 3) | Đường dẫn/QR giao bài `…/a/<mã>`; điền sau khi có địa chỉ Vercel |
   | `ADMIN_TOKEN` | Render tự sinh | Ghi khóa AI qua API (mục 6) và xem báo cáo thử nghiệm của mọi giáo viên (`GET /api/v1/hub/pilot/report/all`, tiêu đề `X-Admin-Token`) |
   | `AI_STUDENT_DATA_DEFAULT` | để trống (= tắt) | AI đọc ảnh vở / chấm từng bước mặc định **TẮT** ở production; giáo viên bật cho từng lớp ở trang **Quyền riêng tư** sau khi có đồng ý của phụ huynh / nhà trường. `on` = bật sẵn mọi lớp (chỉ dùng khi trường đã có văn bản đồng ý chung) |
   | `AI_BATCH_APPROVE` / `AI_EVAL_RESULT` | để trống (= khóa) | Nút "duyệt hàng loạt theo gợi ý AI" bị khóa cho tới khi AI chấm đạt ngưỡng trên ≥ 200 bài thật (`python tools_library/ai_eval.py`). Đạt thì trỏ `AI_EVAL_RESULT` tới tệp kết quả, hoặc `AI_BATCH_APPROVE=on` để tự chịu trách nhiệm |
   | `PILOT_MODE` | để trống (= bật) | Đo thời gian việc + nút Góp ý cho đợt thử với giáo viên; `off` để tắt |

   Đã đặt sẵn trong `render.yaml`: `APP_ENV=production`, `CORS_ORIGIN_REGEX` (cho mọi `*.vercel.app`), `RATE_LIMIT_PER_MIN=90`, `PYTHON_VERSION=3.12.8`.
3. Chờ build (vài phút) tới **Live**. Mở `https://<tên>.onrender.com/health` phải thấy `"status":"healthy"`, `"deploy": {"hub_secret_ok": true, …}` và `"gemini_configured":true` nếu đã nhập khóa. **Ghi lại địa chỉ này** (không có `/` cuối).

### Dữ liệu bền (bắt buộc khi dùng thật)

Tài khoản giáo viên, lớp, tiết, giáo án, kho tài nguyên (ảnh trang), bài nộp và ảnh vở nằm trong hai tệp SQLite + thư mục ảnh cạnh tệp hub. Gói Free không có đĩa bền: **mỗi lần máy chủ ngủ dậy hoặc deploy lại, mọi thứ này mất**. Khi đưa vào dùng:

1. Render → dịch vụ → *Settings → Instance Type* → **Starter** (hoặc cao hơn).
2. *Disks* → **Add Disk**: mount path `/var/data`, 1 GB (đủ cho vài nghìn trang ảnh; tăng sau được). Hoặc bỏ dấu `#` ở khối `disk:` trong `render.yaml`.
3. *Environment*: `SOCRATIC_DB_PATH=/var/data/console.db`, `STUDENT_CONTEXT_DB=/var/data/student_context.sqlite3` (có sẵn dạng chú thích trong `render.yaml`).
4. Kiểm tra `/health` → `deploy.data_paths_configured: true` và hai đường dẫn bắt đầu bằng `/var/data`.
5. Sao lưu: Render chụp đĩa hằng ngày; muốn tự giữ thêm, tải hai tệp `.db`/`.sqlite3` qua *Shell* định kỳ.

Đĩa gắn vào **một** instance: không bật autoscale / nhiều instance (phòng học realtime, mã ghép bảng cũng đang giữ trong bộ nhớ của một tiến trình).

## 3. Vercel: ba dự án giao diện

Làm **ba lần**, mỗi lần một dự án (cùng repo, khác thư mục gốc): **Add New… → Project → Import** repo `EdTech`.

| | Dự án 1: bảng | Dự án 2: trang quản lý | Dự án 3: ứng dụng học sinh |
|---|---|---|---|
| Tên gợi ý | `socratic-board` | `socratic-console` | `socratic-student` |
| Root Directory | `socratic-monorepo/apps/teacher-board` | `socratic-monorepo/apps/teacher-console` | `socratic-monorepo/apps/student-app` |
| Include source files outside of the Root Directory | **Bật** (dùng `packages/types`, `packages/ui`) | **Bật** | **Bật** |
| `BACKEND_URL` | địa chỉ Render (bước 2) | địa chỉ Render | địa chỉ Render |
| Biến liên kết chéo | `NEXT_PUBLIC_CONSOLE_URL` = dự án 2 (**QR "Nhận bảng" trên bảng mở trang này**), `NEXT_PUBLIC_STUDENT_URL` = dự án 3 | `NEXT_PUBLIC_BOARD_URL` = dự án 1, `NEXT_PUBLIC_STUDENT_APP_URL` = dự án 3 (link phụ huynh) | `NEXT_PUBLIC_TEACHER_URL` = dự án 1 |

Lệnh cài đặt/build đã nằm trong `vercel.json`, không cần sửa. Biến liên kết chéo được nhúng lúc build: điền sau khi cả ba dự án đã có địa chỉ rồi bấm **Redeploy** từng dự án. Thiếu `NEXT_PUBLIC_CONSOLE_URL` thì bảng đoán bằng cách đổi chữ `board` trong tên miền thành `console` (đúng với tên gợi ý ở trên).

> Build sẽ **dừng ngay với thông báo rõ** nếu thiếu `BACKEND_URL` hoặc nếu có biến `NEXT_PUBLIC_GEMINI_API_KEY` (biến `NEXT_PUBLIC_*` bị nhúng vào mã gửi cho mọi người truy cập nên lộ khóa). Khóa AI chỉ đặt trên Render.

## 3b. Mã giáo viên vào bảng và tài khoản demo

Bảng (`/` và `/lab`) hỏi **mã giáo viên** trước khi mở; trang học sinh (`/xem`, `/join`, `/demo`, `/pitch`) không hỏi.

- Mỗi giáo viên tạo mã ở **trang quản lý → Nhận bảng → Mã vào bảng** (6 chữ số, bấm trên bàn phím số của bảng; máy chủ không cấp mã quá dễ đoán như 111111, 123456). Máy chủ chỉ giữ bản băm nên mã đầy đủ chỉ hiện lúc vừa tạo; quên mã thì tạo mã mới, mã cũ hết hiệu lực và bảng đang mở bằng mã cũ phải nhập lại.
- Bảng nhớ phiên 30 ngày trên máy (mất mạng giữa giờ vẫn dùng được). Nút tên giáo viên ở góc dưới phải = **khóa bảng / đổi giáo viên**. Mỗi địa chỉ chỉ được sai 5 lần / 15 phút (429); toàn máy chủ quá 300 lần sai / 15 phút thì mọi lần thử bị làm chậm 1 giây (chống dò bằng nhiều IP).
- **Tài khoản demo** (đặt trên Render, *Environment*):

  | Biến | Gợi ý | Ghi chú |
  |---|---|---|
  | `DEMO_BOARD_CODE` | `000000` | Máy chủ tự tạo tài khoản `co_minhanh` gắn mã này mỗi lần khởi động (CSDL gói Free mất khi ngủ dậy nên tạo lại tự động). **Trường dùng thật: để trống** |
  | `DEMO_TEACHER_PASSWORD` | `Demo-2026-kesach` (mặc định) | Mật khẩu đăng nhập trang quản lý của `co_minhanh`; trùng `tools/demo-seed` để nạp dữ liệu mẫu được |

  Muốn có cả lớp, giáo án, bài nộp mẫu: `python tools/demo-seed/seed_demo_account.py --api https://<tên>.onrender.com` (ghi `tools/demo-seed/ACCOUNT.md`).
- **Trên Vercel (dự án bảng)**, tùy chọn: `NEXT_PUBLIC_DEMO_BOARD_CODE=000000` hiện nút "Dùng thử bằng mã demo" ngay trên màn hình nhập mã (mã sẽ công khai cho ai vào link). `NEXT_PUBLIC_REQUIRE_TEACHER_CODE=0` tắt hẳn cổng mã (chỉ cho bản trình diễn không có máy chủ). Đổi biến `NEXT_PUBLIC_*` phải **Redeploy**.
- Chạy trên máy (`npm run dev` + `npm run dev:ai`, không phải production): máy chủ tự có mã `000000`.

## 4. Nối hai bên rồi kiểm tra

1. Quay lại Render → *Environment* → `CORS_ORIGINS` = `https://socratic-board.vercel.app,https://socratic-console.vercel.app,https://socratic-student.vercel.app` (địa chỉ thật của bạn) và `STUDENT_APP_URL` = địa chỉ app học sinh → lưu. (Trước bước này, mọi `*.vercel.app` vẫn gọi được nhờ `CORS_ORIGIN_REGEX`; dùng tên miền riêng thì bắt buộc đặt biến này.)
2. Kiểm tra theo thứ tự:
   - [ ] `…onrender.com/health` → `healthy`.
   - [ ] Mở `socratic-board.vercel.app` → hiện ô **Mã giáo viên**; nhập `DEMO_BOARD_CODE` (hoặc mã tạo ở trang quản lý) → bảng mở, góc dưới phải hiện tên giáo viên.
   - [ ] Mở `socratic-board.vercel.app`; góc trên phải **không** hiện lỗi đỏ; thanh trạng thái (nếu bật) báo sẵn sàng.
   - [ ] Viết `y = x^2 - 3` → khoanh → **Trực quan hóa** → đồ thị hiện. (Lần đầu có thể chờ vài giây nếu Render đang ngủ.)
   - [ ] **AI → Vẽ hình → Từ đề bài**: dán Đề 1 trong `docs/HUONG_DAN_VIET_DE_TRUC_QUAN.md` → vẽ được.
   - [ ] Viết tay một câu tiếng Việt (ví dụ "con lắc đơn") → khoanh → **Trực quan hóa** (cần khóa OpenRouter trên Render).
   - [ ] **Lớp học → Tạo lớp học**: mở `/join/<mã>` trên điện thoại → thấy mô phỏng của bảng, kéo thanh trượt đồng bộ.
   - [ ] Mở `socratic-student.vercel.app` → tab Gia sư AI; thử nhập "cho đáp án" → hàng rào Socratic.
   - [ ] Nhấn F12 → Console/Network: **không** có lời gọi tới `127.0.0.1`, không có lỗi CORS.
   - [ ] **Trang quản lý**: đăng ký tài khoản, tạo lớp, mở Thư viện học liệu và Kho bài tập (thấy sách/câu) → tạo phiếu → có trang ảnh.
   - [ ] **Lên lớp chỉ với điện thoại**: mở bảng `…/?cho-ghep=1` → bảng hiện QR. Quét bằng điện thoại → đăng nhập → chọn tiết → bảng nạp chuẩn bị. Trên điện thoại bấm "Sau" → bảng lật trang.
   - [ ] **Chấm vở**: giao phiếu cho lớp, mở Chấm bài → Chụp vở bằng điện thoại (camera phải mở được) → thấy ảnh và danh sách dòng.
   - [ ] **App học sinh**: mở mã giao bài (`…/a/<mã>`) trên điện thoại khác, nộp một câu → hiện ở hộp chấm / sổ điểm.
   - [ ] Render khởi động lại (*Manual Deploy → Restart*) → đăng nhập lại vẫn còn giáo án/kho (chỉ đúng khi đã gắn đĩa bền).

## 5. Giữ máy chủ luôn thức (quan trọng để "mượt")

Render gói Free **ngủ sau 15 phút không có truy cập**; lần gọi đầu sau khi ngủ chờ khoảng 30 đến 60 giây (khởi động lại, nạp thư viện). Chọn một cách:

| Cách | Làm thế nào | Đánh đổi |
|---|---|---|
| **A. Gói trả phí của Render** (khuyên dùng khi trình chiếu/thi) | Render → dịch vụ → *Settings → Instance Type* → chọn gói starter trở lên | Có phí; không ngủ; nhiều RAM hơn (xem mục OCR bên dưới). Xem giá hiện hành ở trang giá của Render |
| **B. Gọi `/ping` định kỳ** (miễn phí) | Đã có `.github/workflows/keepalive.yml` (gọi `/ping`, thử lại 3 lần): đặt biến kho `RENDER_URL` (GitHub → Settings → Secrets and variables → Actions → **Variables**). **Nên thêm UptimeRobot hoặc cron-job.org gọi `https://<tên>.onrender.com/ping` mỗi 5 phút** (miễn phí, chạy đều hơn) | Lịch của GitHub Actions hay trễ hoặc bỏ nhịp, nên một mình nó không đủ giữ máy chủ thức; cũng tự tắt nếu kho không hoạt động 60 ngày |
| **C. Đánh thức thủ công** | Trước buổi trình chiếu 5 phút, mở `…onrender.com/health` | Dễ quên |

Ngoài ra: giao diện gọi `/ping` NGAY khi HTML được phân tích (trước khi tải xong gói JS) cùng với `preconnect` tới Render, nên máy chủ ngủ bắt đầu thức dậy song song với việc tải trang; thanh trạng thái hiện "Máy chủ AI đang thức dậy (30–60 s)…" khi chờ quá 3 giây và thử lại mỗi 4 giây tới khi thông. `/ping` chỉ trả `{"ok":true}` (không đụng bể khóa AI như `/health`).

**Muốn hết hẳn độ trễ khi trình chiếu/thi: nâng Render lên gói starter** (cách A). Mọi cách trên chỉ giảm khả năng gặp máy chủ ngủ, không loại bỏ hẳn; gói Free còn rất ít CPU nên lời gọi nặng (đồ thị, Vision) vẫn chậm hơn máy cục bộ.

**OCR thần kinh (RapidOCR/ONNX) và ChromaDB** không cài mặc định vì nặng (gói Free chỉ 512 MB RAM). Hệ quả: nhận dạng ảnh không có khóa OpenRouter kém hơn máy của bạn (máy bạn đang có RapidOCR). Việc chính (chữ → công thức, vẽ tay → khối, định tuyến mô phỏng, hình học, đề viết tay qua OpenRouter) chạy trong trình duyệt hoặc qua Gemini nên không bị ảnh hưởng. Nếu cần OCR đầy đủ, dùng gói Render ≥ 2 GB RAM và đổi lệnh build thành `pip install -r requirements-edge.txt`.

**AI (Vision, hỏi đáp, gia sư): bể khóa Gemini trước, OpenRouter dự phòng.** Đặt `GEMINI_API_KEYS` (nhiều khóa ngăn bằng dấu phẩy, **mỗi khóa từ một dự án Google khác nhau** vì hạn mức tính theo dự án) và `OPENROUTER_API_KEYS` làm dự phòng. Mỗi khóa Gemini bị giữ dưới `GEMINI_RPM_PER_KEY` lượt mỗi phút (mặc định 8, hạ xuống nếu hay gặp 429), hết lượt thì chuyển khóa khác rồi OpenRouter nên lúc quay video không bị ngắt. **Điều phối theo RPD (`llm/model_router.py`)**: model RPD lớn được dành cho Vision, hỏi đáp và gia sư; model RPD nhỏ chỉ đỡ khi model lớn đã dùng 90% lượt trong ngày (bộ đếm riêng cho từng cặp khóa + model, đặt lại lúc nửa đêm giờ Thái Bình Dương). Trong cùng model, khóa dùng ít nhất trong ngày được chọn trước để chia đều. Hạn mức thật từng model đặt bằng `GEMINI_MODEL_LIMITS=model:rpm:rpd,...` lấy từ trang Rate limit của AI Studio; chưa đặt thì dùng số giả định (2.5-flash 10/20 theo xác nhận của chủ dự án, 2.5-flash-lite 15/1000, còn lại 10/250) và tự học `quotaValue` từ lỗi 429. Xem trạng thái ở `/health` → `runtime.model_quota`. Hết hạn mức theo ngày (Google báo "PerDay") thì cặp khóa + model đó nghỉ tới nửa đêm Thái Bình Dương. Model mặc định đã đo thật ngày 2026-10-29: Vision `gemini-3-flash-preview` (1,5 đến 4,5 s, tắt suy nghĩ), hỏi đáp `gemini-3.5-flash` (~2,7 s); đổi bằng `GEMINI_VISION_MODELS` và `GEMINI_QA_MODELS`. Mã model OpenRouter đã đối chiếu với danh mục công khai ngày 2026-10-28, giá và độ trễ có thể đổi. Người dùng cũng có thể tự nhập khóa riêng trong hộp thoại *Kết nối AI* (chỉ lưu trong trình duyệt của họ, không bị tính vào giới hạn tần suất của máy chủ).

## 6. Bảo mật bản công khai

- **Khóa AI chỉ đặt trên Render.** Điểm cuối ghi khóa AI vào máy chủ (`/api/v1/canvas/settings/keys`) bị **tắt** ở `APP_ENV=production` (trả `status: disabled`); ai cũng gọi được web công khai nên không thể để họ ghi đè khóa dùng chung. Muốn ghi qua API: gửi tiêu đề `X-Admin-Token: <ADMIN_TOKEN>`.
- **Giới hạn tần suất**: `POST …/recognize-ink` và `POST …/compile-lasso` tối đa `RATE_LIMIT_PER_MIN` (mặc định 90) lần mỗi phút mỗi IP, vượt thì trả 429 kèm `Retry-After`. Các lớp học đông dùng chung một IP (mạng trường) vẫn thoải mái vì các điểm cuối của học sinh không bị giới hạn.
- **CORS**: đặt `CORS_ORIGINS` chính xác khi dùng tên miền riêng; `CORS_ORIGIN_REGEX` mặc định cho mọi `*.vercel.app` (siết lại thành tiền tố dự án của bạn nếu muốn).
- **Khóa ký phiên hub** `STUDENT_CONTEXT_SECRET` (Render tự sinh, ≥ 32 ký tự): ai có khóa này ký được phiên giáo viên/học sinh. Không đưa ra ngoài; đổi khóa = mọi người đăng nhập lại.
- **Dữ liệu**: tài khoản, giáo án, kho, bài nộp, ảnh vở lưu trong SQLite + thư mục ảnh (bền khi gắn đĩa, xem "Dữ liệu bền"). Phòng học realtime, mã ghép bảng, mã chờ QR nằm trong bộ nhớ: mất khi máy chủ khởi động lại (bảng tự xin mã mới; tiết đang dạy bấm "Mở lại phòng").
- Khóa từng được dán vào chat hoặc tệp tạm thì nên **tạo khóa mới** và thu hồi khóa cũ.

## 7. Giới hạn cần biết

| Vấn đề | Chi tiết |
|---|---|
| Vercel Hobby | Chỉ cho dự án **phi thương mại** |
| Lưu nét viết mẫu | Điểm cuối `user-ink` của Next ghi vào đĩa; Vercel chỉ đọc nên lưu lên máy chủ không được. Ứng dụng vẫn lưu trong trình duyệt (localStorage) |
| Tải trang đầu | Trang bảng giáo viên khoảng 630 kB mã (đã nén còn khoảng 1/3), tải một lần rồi được cache vĩnh viễn theo phiên bản. Gói đầu đã bớt bảng mẫu nét viết (xem mục 0). Muốn nhẹ hơn nữa: `utils/presets` và `utils/lab` (khoảng 680 kB mã nguồn, dữ liệu định tuyến mô phỏng) đang nằm trong gói đầu vì nhận dạng chạy đồng bộ; tách chúng cần đổi các điểm gọi sang bất đồng bộ |
| Font | Tải từ Google Fonts; cần có mạng khi mở lần đầu |
| WebSocket qua Vercel | Không chuyển tiếp được; Lớp học luôn nối thẳng Render (đã xử lý) |

## 8. Cập nhật, quay lui

- `git push origin main`: Render chỉ build lại khi mã máy chủ đổi (`buildFilter`), Vercel build lại giao diện.
- Đổi `BACKEND_URL` hoặc biến `NEXT_PUBLIC_*`: *Vercel → Deployments → ⋯ → Redeploy* (biến được nhúng lúc build).
- Quay lui: Vercel → Deployments → chọn bản cũ → **Promote to Production**; Render → *Events/Deploys* → **Rollback**.

## 9. Xử lý sự cố

| Triệu chứng | Nguyên nhân thường gặp | Cách sửa |
|---|---|---|
| Vercel build dừng: "Thiếu biến BACKEND_URL" | Chưa đặt biến trước khi build | Thêm `BACKEND_URL`, Redeploy |
| Vercel build dừng: "Không đặt khóa AI bằng NEXT_PUBLIC_*" | Có biến `NEXT_PUBLIC_GEMINI_API_KEY` | Xóa biến; đặt khóa trên Render |
| Vercel: `Module not found: @socratic/types` | Chưa bật "Include source files outside of the Root Directory" hoặc sai Root Directory | Settings → General sửa lại, Redeploy |
| Trang mở được nhưng tính năng AI báo lỗi mạng | Render đang ngủ; hoặc lỗi CORS | Mở `/health` của Render chờ ~1 phút; kiểm tra `CORS_ORIGINS`/Console |
| Console: "blocked by CORS policy" | Địa chỉ Vercel chưa nằm trong `CORS_ORIGINS` và không khớp regex | Thêm đúng địa chỉ (có `https://`, không có `/` cuối) |
| Lớp học: "Không nối được" | Thiếu `uvicorn[standard]` (đã sửa), hoặc `BACKEND_URL` sai/đổi mà chưa Redeploy | Kiểm tra `…/health`; Redeploy Vercel |
| Gọi AI trả 429 | Vượt `RATE_LIMIT_PER_MIN` từ một IP | Chờ theo `Retry-After`, hoặc tăng biến; hoặc nhập khóa riêng trong hộp thoại Kết nối AI |
| "AI Vision chưa dùng được" | Thiếu/sai khóa, hết hạn mức, hoặc Render đang ngủ | Kiểm tra `OPENROUTER_API_KEYS` (và số dư credit) trong Render → Environment; xem Logs |
| Nút "Mở ứng dụng học sinh" dẫn tới `#` | Chưa đặt `NEXT_PUBLIC_STUDENT_URL` | Đặt biến, Redeploy |
| Render: "No open ports detected" | Start Command không dùng `$PORT` | Dùng đúng lệnh trong `render.yaml` |
| Render build: không tìm thấy phiên bản Python | `PYTHON_VERSION` không có | Đặt `3.12.8` hoặc xóa biến |

## 10. Thử cục bộ giống hệt môi trường thật

```bash
# Terminal 1: máy chủ AI ở chế độ production (không đọc .env của bạn nếu đã đổi tên nó)
cd socratic-monorepo/services/ai-engine
pip install -r requirements.txt
APP_ENV=production CORS_ORIGINS=http://localhost:3001 uvicorn main:app --port 8000
# Windows: thêm  --loop asyncio:SelectorEventLoop  (vòng lặp mặc định ngừng nhận kết nối sau lỗi WinError 64 khi một máy ngắt mạng giữa chừng)

# Terminal 2: giao diện đã build
cd socratic-monorepo/apps/teacher-board
BACKEND_URL=http://127.0.0.1:8000 npm run build && npm run start      # http://localhost:3001
```
Lưu ý: tệp `.env` cục bộ chỉ điền những biến chưa có (biến môi trường thật luôn thắng), nên `APP_ENV=production` ở dòng lệnh có hiệu lực kể cả khi `.env` ghi `APP_ENV=local`.
