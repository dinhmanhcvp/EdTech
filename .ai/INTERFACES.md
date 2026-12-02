# Shared Interfaces and Contracts

Canonical source: `socratic-monorepo/packages/types/src/index.ts`, re-exported by the package barrel. Do not duplicate these definitions inside apps or services.

## Feature 1 Contracts (Bảng Tương Tác Thông Minh Trên Lớp)

- `SimulationBlueprint`, `SimParamConfig`, `EngineType`, `CurriculumLevel`, and `TemplateId` in `packages/types/src/simulation.ts` describe the interactive STEM simulation payload consumed by teacher-board engines and widgets.
- `SimulationBlueprintSchema` and `SimParamConfigSchema` in `packages/types/src/schemas.ts` validate the runtime payload.
- `UnifiedLassoResponse`, `OCRResult`, `SimulationBlueprintCore`, and `SocraticCue` in `packages/types/src/index.ts` describe the lasso-to-simulation and handwriting recognition response.
- `CanvasStrokePoint`, `CanvasStroke`, and `CanvasState` define the drawing and temporal scene chunking state used by teacher-board.
- `SandboxEvent` defines variable synchronization events over realtime channels.

## Feature 2 Contracts (Gia Sư AI Socratic & Nền Tảng Tự Học Sau Giờ Học)

- `SocraticStepEvaluation`, `StepStatus`, `VerificationSource`, `ErrorCategory`, and `VisualDebuggerConfig` define companion evaluation and visual debugger results (Chemical Balance, Force Polygon, Extrema Tangent, Osmosis Pressure).
- `User`, `ScaffoldingStep`, `SocraticSession`, and `KnowledgeHeatmapNode` define student session, BKT state, and teacher heatmap data.
- `SocraticStepEvaluationSchema` is the runtime validator for evaluation responses.

## Canvas and realtime

- `CanvasStrokePoint`, `CanvasStroke`, and `CanvasState` define the shared drawing state used by teacher-board and the realtime gateway.
- `SandboxEvent` defines variable synchronization events over Socket.IO.
- `StrokePointSchema`, `StrokeSchema`, and `CanvasStateSchema` validate serialized canvas state.

## Teacher console (tài khoản, tiết học, ghép bảng) — `routers/console.py`, `store/console_db.py`
- Lưu trữ SQLite (`SOCRATIC_DB_PATH`, mặc định `services/ai-engine/.data/console.db`, đã nằm trong .gitignore). Mọi truy vấn có `teacher_id`: giáo viên khác nhận 404. Mật khẩu scrypt + muối; mã đăng nhập chỉ lưu băm SHA-256, hạn 14 ngày. `CONSOLE_INVITE_CODE` (tùy chọn) bắt buộc mã mời khi đăng ký.
- REST `/api/v1/console/*` (Bearer): `register|login|logout|me`, `classes`, `lessons` (pages = danh sách trang, JSON mờ), `periods` (+ `/start` → `{pairCode, roomId}`, `/live` → thông tin nối WebSocket, `/end`, `/record`).
- Bảng chung `/api/v1/board/*` (`X-Board-Token`): `POST /pair {code, previous_board_token}` (mã 6 ký tự dùng một lần, sống 10 phút; nếu bảng còn gắn tiết khác thì tiết đó được khép và cất riêng), `GET /resume` (làm mới trang giữa tiết), `PUT /snapshot` (ảnh chụp bảng theo tiết; 410 = tiết đã hết), `GET /status`, `POST /lessons` (lưu bảng vào kho của giáo viên đang dạy).
- WebSocket `/ws/rooms/{id}?role=console&token=` cho trang quản lý (tối đa 3 kết nối) cùng `role=teacher` của bảng. Phòng do tiết mở là `managed`: tên học sinh và bài nộp (kèm tên) chỉ gửi cho `console`; bảng chỉ nhận sĩ số và `SHOW_SUBMISSION{label,strokes}` (ẩn danh) sau lệnh `SHOW{studentId,label}` của console; `CLOSE` bị từ chối (`use_console`), đóng phòng chỉ qua `/end`. `TEACHER_STATUS` cũng gửi cho console.
- Ngữ cảnh tiết (`lesson`: tên, mục tiêu, lớp) đi kèm BoardContext cho `ask-board`; prompt chỉ dùng nó để điều chỉnh giọng/độ sâu.

## Classroom: thu bài làm vẽ tay (BYOD)
- WebSocket `/ws/rooms/{id}` (`routers/classroom_ws.py`) thêm: giáo viên `COLLECT_START{prompt}` / `COLLECT_END`; học sinh `SUBMIT{strokes:[{p:[[x,y]..], c:'#rrggbb', w}]}` (chỉ khi đang thu; tọa độ ở không gian bảng 1200×675; tối đa 200 nét, 3000 điểm, 1500 điểm/nét để một thông điệp luôn < 70 000 ký tự). Máy chủ trả `COLLECT{prompt,open}` cho mọi người, `SUBMIT_ACK{rev}` cho học sinh, `SUBMISSION{studentId,name,rev,at,strokes}` CHỈ cho giáo viên (học sinh không thấy bài của nhau). `STATE` của giáo viên mang `collect` và `submissions` nên nối lại không mất bài. Nộp lại thay bài cũ (`rev` tăng); đợt `COLLECT_START` mới xóa bài đợt trước; học sinh nối lại (id mới, cùng tên, id cũ đã rời) thay bài cũ thay vì hiện hai bài. Lỗi: `no_open_collect`, `bad_submission`. Client: `utils/submissionInk.ts`, `components/classroom/SubmitPad.tsx` (học sinh), `SubmissionsSection.tsx` (giáo viên).

## Similar problems (sinh đề tương tự)
- `POST /api/v1/canvas/similar-problems` (`services/ai-engine/routers/similar_problems.py`): nhận `{source (3–2500 ký tự), count 1–8, level same|harder|easier, subject_hint?}`, khóa AI qua tiêu đề như ask-board. Trả `{problems:[{statement, steps[], answer_text, unit, status: verified|unverified, computed}], dropped, source, model, note?}`. Máy tính lại `answer_expr` (SymPy, chỉ tên hàm trong danh sách cho phép, có thời hạn) và so với `answer_value`: khớp = `verified`, không có biểu thức = `unverified` (vẫn trả, gắn nhãn), lệch = loại và đếm vào `dropped`. Chỉ kiểm phép tính, không kiểm lập luận. Không có AI: `problems = []`, không bịa đề. Client: `utils/similarProblems.ts`; xuất HTML (MathML) và Markdown.

## Lesson notes (lời giảng cho vi bài giảng)
- `POST /api/v1/canvas/lesson-notes` (`services/ai-engine/routers/lesson_notes.py`): nhận `{title, subject_hint?, sections:[{title, moments:[{kind,label,detail,t}]}]}` (≤12 phần, ≤12 mục/phần), khóa AI qua tiêu đề `x-gemini-api-key` / `x-openrouter-api-key` như ask-board. Trả `{notes:{summary, narrations[i], key_points, review_questions}|null, source: gemini|openrouter|offline, model, note?}`. `notes = null` khi không có AI: KHÔNG sinh lời giảng cục bộ. Lời nhắc cấm thêm số liệu/kiến thức ngoài dàn bài; kết quả được lọc theo chỉ số phần và độ dài. Client: `utils/lessonNotes.ts`, dùng trong `MicroLessonPanel`.

## Board Q&A (hỏi đáp hiểu ngữ cảnh bảng)
- `POST /api/v1/canvas/ask-board` (`services/ai-engine/routers/board_qa.py`), bị giới hạn tần suất như `recognize-ink`.
- Vào: `{question ≤ 600, context: BoardContext, history ≤ 6 lượt {q,a}, subject_hint?}`; khóa AI qua tiêu đề `x-gemini-api-key` / `x-openrouter-api-key`.
- `BoardContext` (`apps/teacher-board/src/utils/boardContext.ts`): `items[]` (formula | plane | solid | ink; số đo hình theo TÊN: `sides_named`, `angles_named`), `selection.item_ids`, `simulation {templateId, params hiện tại, parameters, meta}`, `subject`.
- Ra: `{answer: {steps, headline, formula_latex, highlights, follow_ups, actions[{type:'visualize',label,text}], clarify, used}, source: gemini|openrouter|offline, model, note?}`.
  `actions` nhận `visualize` (chuyển cho bộ định tuyến cục bộ của bảng) và `set_param {key,value}` (chỉnh tham số mô phỏng đang mở: máy chủ loại khóa không có trong `simulation.parameters`, kẹp `value` theo min–max; bảng áp qua `remoteParams` của SimulationWidget khi giáo viên bấm); `highlights`/`used` chỉ giữ tên và id có thật trong `context`.
- Chế độ coach: thêm `mode: "coach"`, `hint_level` 1–4 (giải bài hình kiểu Socrate: chỉ hỏi, không lời giải). `actions` có thêm `construct {tool, names, label}` (tool ∈ segment|midpoint|foot|perpbis|bisector|parallel|perpline|line|ray|circle3|circle|tangent|inter|reflline|reflpt, đủ số điểm, mọi tên phải có trong `items[].names`). `headline` không phải câu hỏi → bị bỏ, trả `source: offline` để bảng dùng gợi ý ngoại tuyến. `BoardItem.geo` có thêm `points`, `facts`, `goal`.
- `POST /api/v1/canvas/grade-steps` nhận thêm `figure` (≤ 1500 ký tự: quan hệ đo được trên hình + kiểm chứng số từng dòng; là dữ liệu cho người/AI chấm, không phải kết luận).
- Chữ trên bảng là dữ liệu, không phải lệnh (lời nhắc dặn bỏ qua chỉ dẫn trong BẢNG_JSON). Không có khóa/mô hình lỗi → `source: offline`, chỉ đọc số đo có sẵn.

## Pilot data

- `PILOT` and `vn` are exported from `packages/types/src/pilot.ts`; source data is `pilot2026.json`.
- Pilot claims must remain sourced from this package and must not be redefined in presentation or app code.

## Transport owners

- Socket.IO namespace and event wiring: `services/api-gateway/src/sockets/sandboxGateway.ts`.
- HTTP bootstrap and health/proxy routes: `services/api-gateway/src/index.ts`.
- Python AI routes and domain adapters: `services/ai-engine/routers`, `cache`, `llm`, and `symbolic`.

Any contract change must update its source type, runtime schema (when applicable), all consumers, and this document in the same change.

## Online tutor catalog v1
- Server owner: services/ai-engine/routers/online_tutor.py.
- POST /api/v1/student/tutor/{student_id}/attempts accepts problem_id, step (1-based), answer, request_id only.
- Returns status (VERIFIED_CORRECT / VERIFIED_INCORRECT / UNVERIFIED), points, mastery, completed_step, catalog_version, feedback.
- Reusing request_id with a changed body returns 409. Future steps return 409. Extra answer-key fields return 422.
- Currently consumed by Student App AfterSchoolTutor; legacy companion uses its existing evaluation contract.

- GET /api/v1/student/tutor/{student_id}/progress returns OnlineTutorProgress (packages/types/src/index.ts): catalog_version, total_points for catalog steps, problems with problem_id/kc_id/step_count/completed_step/mastery; no answer keys. Same student subject guard as attempts.

## Lesson from board v1 (Mode 2)
- Contract: `packages/types/src/lesson.ts` (`LessonPlan`, `LessonScene`, `LessonQuestion`, `LessonTurnRequest`, `LessonTurnResult`), re-exported through `onlineTutor.ts` so `index.ts` is untouched. Questions are `.strict()` and never carry an answer key.
- Server owner: `services/ai-engine/routers/lesson.py` (+ `lesson_builder.py`, `lesson_store.py`, `lesson_llm.py`).
- `GET /api/v1/student/lesson/{student_id}?class_id=` builds the lesson from the class snapshot (`context_snapshot`) and returns the public plan. A scene's `latex` is empty until its COMPUTE question is solved.
- `POST /api/v1/student/lesson/{student_id}/turn` takes `lesson_id, scene_id, question_id, kind (ANSWER|HINT|CHAT), message (<=400), request_id`; extra fields -> 422. Returns `text/event-stream`: `event: token` chunks then one `event: done` with `LessonTurnResult`. Same `request_id` + same body replays; changed body -> 409. Unknown lesson/question -> 404. Student role is bound to its own `student_id` (403).
- Grading is server-side (`online_tutor.verdict`): 20 points once per COMPUTE question; unparseable -> `UNVERIFIED`, 0 points. The LLM (Gemini via `llm.key_pool`) only words the reply; leaks are filtered and a canned reply covers every failure (`source: FALLBACK`).

## Classroom snapshot v1 (Mode 1 -> Mode 2)
- Contract: `ClassroomSnapshotSchema` / `ClassroomBoardSnapshotSchema` in `packages/types/src/lesson.ts` (re-exported through `onlineTutor.ts`). Producer: Teacher Board `utils/classroomSnapshot.ts` (`buildClassroomSnapshot`, `publishClassroomSnapshot`), triggered by the "Gửi cho học sinh" button of `MicroLessonPanel`. Consumer: `services/ai-engine/lesson_builder.py` (and the Student App workbench, which reads the same shape).
- `PUT /api/v1/student/snapshot` body `{class_id, snapshot}` (teacher/admin role; max 40 `boardSnapshots`, else 422). Teacher Board sends `Authorization: Bearer $NEXT_PUBLIC_TEACHER_CONTEXT_TOKEN` when that variable is set; with `STUDENT_CONTEXT_REQUIRE_AUTH=true` the token is required.
- Mapping: one micro-lesson section -> one `boardSnapshot` (`id` `sec-N`, `latex` = first formula of the section or empty, `note` = AI narration if the teacher pressed "AI viết lời giảng", else a plain list of the figures/simulations shown, `subject` inferred per section because the journal header only says `STEM`). `summary`, `keyPoints`, `reviewQuestions` are present only when the teacher generated AI notes.
- Mode 2 turns a section with a `latex` into a COMPUTE question (key kept server-side); each `reviewQuestions` entry becomes a free-form EXPLAIN_BACK question spread round-robin over the scenes. `sessionId` is `lesson-<yyyymmdd>-<hash of title>`, so republishing the same lesson the same day keeps the same lesson id (and its solved questions); a different title or day starts a new lesson.
- Student App reads class `12A1` (the `class_id` default); Teacher Board publishes to `12A1`. There is no class selection yet.

## Hub v1 (tam giác: portal giáo viên · bảng lớp · Socratic app)
- Spec: `docs/superpowers/specs/2026-10-29-tam-giac-he-thong-design.md`. Server: `services/ai-engine/hub/*` + `routers/hub_*.py`, tiền tố `/api/v1/hub`. Hợp đồng TS: `packages/types/src/hub.ts` (import `@socratic/types/src/hub` cho tới khi barrel `index.ts` được phép thêm dòng export). Bản Python: `hub/schemas.py`.
- Token: HMAC `security.issue_token`, vai trò `teacher` (8 giờ), `student` (8 giờ), `board` (subject = id tiết, 12 giờ, hết hiệu lực khi tiết đóng). Hub LUÔN kiểm `Authorization: Bearer`, kể cả khi `STUDENT_CONTEXT_REQUIRE_AUTH=false`; production với secret mặc định/ngắn → 503 `hub_secret_not_configured`. Phụ huynh dùng token ngẫu nhiên trong URL. Tài nguyên của giáo viên khác → 404.
- Đăng nhập: `POST /auth/teacher {teacherId, pin}` (5 lần sai/60 s → 429), `POST /auth/student {loginCode}`.
- Đỉnh 1 (teacher): `GET /me/teacher`, `GET|POST /classes/{cid}/students {names[]}`, `POST /students/{sid}/parent-link`, `GET|POST /plans {body}`, `GET /plans/{pid}`, `PUT /plans/{pid} {body, baseVersion}` (409 `version_conflict`; body không đổi → giữ version; đáp án đề bài máy không chấm được → 422 `answer_not_gradable`).
- Cạnh 1↔2: `POST /pairings {boardId?}` → `{code, boardId, boardSecret, expiresAt}` (120 s); bảng mở `GET /stream/pairing/{code}` với `Authorization: Board-Secret <secret>` (401/410); điện thoại `POST /pairings/{code}/claim {classId, planId}` (teacher; 410 khi hết hạn/đã dùng) → luồng chờ nhận `paired` (có `boardToken`, giáo án đã bỏ đáp án). Bảng: `GET /stream/board` (`plan_updated`, `session_closed`), `GET /sessions/{sid}/plan`. Lời giảng AI: `POST /api/v1/canvas/lesson-notes` nhận thêm `teacher_context` (= `boardContext` của giáo án).
- Cạnh 2→3: `POST /sessions/{sid}/package {requestId, package: KnowledgePackage kp/2}` (board; bọc `ClassroomSnapshot` v1 + `sections[{boardSnapshotId, planSectionId, kcIds}]`, `polls`, `usedItemIds`); cùng `requestId` → kết quả cũ; khác sau khi đóng → 409; > 256 KB → 413; `planId`/`planVersion`/phần/KC không khớp giáo án của tiết → 422. Hub đóng tiết và ghi snapshot cho lớp, giữ `sessionId` của bảng (luồng Mode 2 cũ vẫn chạy không cần token hub).
- Đỉnh 3: `GET /me/lessons` (student) liệt kê tiết đã có gói; bài học dùng route Mode 2 `GET /api/v1/student/lesson/{student_id}?session_id=<sid>` (bắt buộc token student của hub; `lesson_id` dạng `hub:<sid>:<student>`, không đụng bài học cũ của lớp) và `POST .../turn`. Câu hỏi từ giáo án: đề bài có đáp án → COMPUTE, poll có đáp án đúng → PREDICT (đáp án chỉ ở máy chủ). Mỗi lượt ANSWER/HINT của tiết hub → `learning_events` + BKT `mastery` + `metric_delta`.
- Cạnh 3→1: `GET /classes/{cid}/metrics`, `GET /classes/{cid}/students/{sid}/metrics`, `GET /plans/{pid}/sections/{secid}/metrics?classId=`, `GET /stream/teacher` (`metric_delta`). AI đề xuất: `POST /plans/{pid}/sections/{secid}/suggestions {classId}` (tối đa 3, đã kiểm schema; không có AI → `[]`, `source: offline`), `POST /plans/{pid}/suggestions/{sgid}/apply` → version mới (`reason: suggestion:<id>`).
- Cạnh 3→phụ huynh: `GET /parent/{token}/report` (không đăng nhập; chốt tuần trước kiểu lazy; `Referrer-Policy: no-referrer`), `POST /students/{sid}/reports` (teacher, chốt tuần hiện tại). Tuần ISO giờ VN.
- Vở ghi "Học theo SGK" (2026-11-18): học sinh `GET /me/notebook` → `{entries: NotebookEntry[]}`, `PUT /me/notebook/{itemKey} {prediction ≤ 2000, result ≤ 2000, done}` (itemKey `^[A-Z0-9_]{3,64}$` = mã preset/bài lab; ghi đè theo thời điểm máy chủ); giáo viên `GET /classes/{cid}/notebook` → `{entries: ClassNotebookEntry[]}` (thêm `studentId`, `studentName`; mới nhất trước, ≤ 500; lớp người khác → 404). Bảng `notebook_entries`. TS: `NotebookEntrySchema`, `ClassNotebookEntrySchema` trong `packages/types/src/hub.ts`.
- Luồng sự kiện: `text/event-stream`, mỗi sự kiện `data: <json>`, nhịp `: ping` 15 s; client đọc bằng `fetch` để gửi header (không dùng EventSource với token trên URL). Một tiến trình, bus trong bộ nhớ.


## Assignments v1 (bài tập / đề trong tiết: QR, ảnh vở, OCR có xác nhận, chữa trên bảng)
- Spec `docs/superpowers/specs/2026-10-29-bai-tap-trong-tiet-design.md`. Máy chủ `services/ai-engine/hub/assignments/*` + `routers/hub_assignments.py`, `hub_runs.py`, `hub_files.py` (tiền tố `/api/v1/hub`). Hợp đồng TS `packages/types/src/assignments.ts` (import `@socratic/types/src/assignments`).
- Danh tính: hub nhận **phiên console** (`Authorization: Bearer <token console>`) như giáo viên hub (`ct-…`, tạo lần đầu, không đăng nhập PIN được) và **`X-Board-Token`** của tiết console đang live. Lớp console ↔ lớp hub: `POST /console/classes/{consoleClassId}/link` → `{hubClassId}`; danh sách học sinh/mã/link phụ huynh dùng route hub có sẵn (`/classes/{hubClassId}/students`).
- Soạn (giáo viên): `GET /assignments?subject=&q=` (ngân hàng), `POST /assignments {title, subject, kind, source}` (nháp trống), `POST /assignments/upload` (multipart `file` PDF ≤ 20 trang hoặc `files` ảnh; ≤ 15 MB; 413/415/422), `POST /assignments/{id}/extract` (AI đề xuất câu, không lưu; `{questions: [], source: "offline"}` khi không có AI), `POST /assignments/quick-key {text}` (`1B 2C 3: x=2 4: tự luận 5= 12`), `GET|PUT /assignments/{id} {body, baseVersion}` (422 schema/đáp án không chấm được, 409 `version_conflict`). Câu: `choice|short|essay|open`; `answer` chỉ ở máy chủ.
- Bảng (`X-Board-Token`): `GET /board/assignments`, `GET /board/assignments/{id}` (công khai + trang), `POST /board/assignments/{id}/questions {question}` (version mới), `POST /board/runs {assignmentId}` → `{runId, code, url, classHasStudents}` (409 `period_has_no_class`), `POST /board/runs/{id}/close`, `GET /board/runs/{id}/progress`, `GET /board/runs/{id}/submissions?questionId=&status=` (ẩn danh "Bài n"), `GET /board/submissions/{id}`, `POST /board/runs/{id}/show {submissionId}`, `PUT /board/submissions/{id}/correction {strokes}` (≤ 200 nét, tọa độ 0–1 theo ảnh), `GET /board/stream` (kênh `cboard:{periodId}`: `progress`, `show_submission`). Bảng không bao giờ nhận tên hay id học sinh.
- Giáo viên: `POST /runs {assignmentId, classId}`, `GET /runs?classId=`, `PUT /runs/{id} {dueAt}`, `POST /runs/{id}/close`, `GET /runs/{id}/submissions` (có tên, kèm OCR/dòng xác nhận/kết quả chấm), `POST /submissions/{id}/review {score 0–1, lines?}` → `teacher_confirmed` (sự kiện cũ của bài bị thay, mastery tính lại), `POST /runs/{id}/show {submissionId}`, `GET /runs/{id}/metrics`. Luồng `GET /stream/teacher` thêm `submission_update`.
- Học sinh (token hub): `GET /runs/by-code/{code}` (403 `not_in_class`, 410 `run_closed`; `phase` `in_class|homework|closed`; luôn version mới nhất của đề), `POST /runs/{id}/answers {questionId, version, requestId, choice|text}`, `POST /runs/{id}/photos` (multipart `photo`, `questionId`, `version`, `requestId`; ≤ 2 MB) → `{photoId, lines, uncertain}`, `POST /runs/{id}/photos/{photoId}/confirm {lines, resolved, photoOnly}` (422 `uncertain_unresolved` khi chưa xử lý hết ô không chắc), `GET /me/assignments`, `GET /me/submissions/{id}`, `GET /me/examples/{id}` (bài chữa mẫu ẩn danh cùng lớp). Bài học Socratic từ câu sai/chưa làm: `GET /api/v1/student/lesson/{student_id}?run_id=<runId>` (lesson id `hub:run:…`).
- Trạng thái: `graded` (máy chắc) / `pending_teacher` / `teacher_confirmed`; chỉ hai trạng thái chắc chắn ghi `learning_events` (`session_id` = run, `section_id` = `asg:{assignmentId}`, `item_id` = `{runId}:{questionId}`, `request_id` = `sub:{id}` hoặc `tutor:{id}`). Hết tiết console → lượt giao tự thành bài về nhà (hạn 3 ngày, sửa được), phát hiện khi đọc lượt giao.
- Tài nguyên trên bảng + gói theo tiết: `POST /board/resources/{id}/open` (ghi tài nguyên của tiết), `GET|PUT /board/resources/{id}/pages/{n}/annotations {strokes}` (nét viết đè lưu theo tiết, ≤ 500 nét, tọa độ 0–1), `DELETE /assignments/{id}` (409 `in_use`), slide (`kind: slides`) không cần câu hỏi. Học sinh: `GET /me/resources`, `GET /me/periods` (chỉ tiết console đã kết thúc: `runs[]` kèm `lessonAvailable` khi lượt giao `closed`, `resources[]`). Giáo viên: `GET /console/periods/{id}/summary` (lượt giao + chỉ số, tài nguyên, số bài chờ duyệt, học sinh cần hỗ trợ).
- App học sinh (`apps/student-app`): `/a/<mã>` (quét QR: nhập mã học sinh một lần, lưu `localStorage['hub_student']` = `{token, student}`), tab "Lớp của em" trên trang chính (Bài tập · Tài liệu của tiết · Tiết học, học lại với gia sư qua `LessonChat source={{studentId, token, runId}}`), `/parent/<token>` (báo cáo tuần của phụ huynh). Máy khách: `src/utils/hubApi.ts`.
- Ảnh: `GET /files/page/{assignmentId}/{n}`, `GET /files/submission/{submissionId}` (kiểm quyền; client `fetch` có header rồi tạo object URL). Tệp nằm cạnh DB hub: `.data/assignments/`, `.data/submissions/`.

## Preset mô phỏng (teacher-board, SGK mới, 2026-11-07)
- Một mô phỏng mới = một `PresetSpec` (dữ liệu) trong `apps/teacher-board/src/utils/presets/*.ts` (theo môn và họ), gộp ở `presets/index.ts` (`PRESETS`, 127 preset). Họ engine: `CURVE_LAB`, `ANATOMY_FLOW`, `PROCESS_STEPS`, `FEEDBACK_SYSTEM`, `SCENE_LAB` (hàm thuần `draw(p, t, s)` → `Shape[]`), `TRIAL_LAB`, `TABLE_LAB` (`src/engines/families/*`, vào widget qua `PresetEngine`). Không đổi `packages/types` (`TemplateId` vốn là `string`).
- Định tuyến: `matchPreset(text)` được gọi CUỐI `matchStemModel` (localRouter) nên không cướp câu của template cũ; từ khóa viết trên chuỗi ĐÃ BỎ DẤU, chữ thường (kì/kỳ → `k[yi]`). Dữ liệu preset ở trong mã, `blueprint.meta` chỉ có `{preset: family}`.
- Thêm preset mới bắt buộc: `examples` (câu mẫu), mục `### ID — tên` trong `docs/HUONG_DAN_VIET_DE_TRUC_QUAN.md`; `__tests__/presetRegistry.test.tsx` tự kiểm toàn vẹn, định tuyến, va chạm từ khóa với mọi câu mẫu cũ và dựng widget.
- Backend AI nhận dạng: `services/ai-engine/data/preset_catalog.json` (id, engine, family, tên, câu hỏi) được `routers/visualize.py` nạp vào `OFFLINE_TEMPLATE_REGISTRY` (tham số rỗng, `targetParam` rỗng) và liệt kê trong prompt Vision. File này SINH từ mã TS: sau khi thêm/sửa preset chạy `UPDATE_PRESET_CATALOG=1 npx vitest run src/__tests__/presetRegistry.test.tsx` (test thường kiểm file khớp `PRESETS`).

- Phòng thí nghiệm Hóa ảo (họ `CHEM_BENCH`): `LabState` thuần, đổi bằng `labReducer(state, action)` trong `utils/lab/chem/engine.ts`; hành động `add | heat | wait | discard | transferGas | light | goggles | reset`. Bài thí nghiệm = `Experiment` (bước có `done(ctx)`, câu hỏi, `script`). Dữ liệu chất ở `species.ts` (`SPECIES`, `SUBSTANCES`), luật ở `rules.ts`. Mã preset `CHEM_LAB_<MÃ BÀI>`; `meta.preset` vẫn là họ.
- Phòng thực hành Vật lí ảo (họ `PHYS_BENCH`): `PhysState {p, s, rows, count}` đổi bằng `physReducer(experiment, state, action)` (`set | choose | measure | delete | clear`); `PhysExperiment` gồm `measure` (một lần đo có nhiễu), `scene`, `results`, `chart`, `verdict`, `steps`, `questions`, `script`. Mã preset `PHYS_LAB_<MÃ BÀI>`.
- Nơi dựng (2026-11-14): template thỏa `isLabTemplate` (`utils/presets`: họ `CHEM_BENCH`/`PHYS_BENCH` + `CHEM_HALOGEN_LAB`, `CHEM_VIRTUAL_TESTTUBE`, `CHEM_EQUILIBRIUM_TITRATION`) chỉ dựng ở `/lab?bai=<mã>` (`<PresetEngine lab>` / `<SimulationWidget lab>`); trong `SimulationWidget` của bảng chúng là thẻ dẫn sang /lab. Mã preset, định tuyến và danh mục không đổi.
- /lab (2026-11-14): `/lab?bai=<mã>` nhận id bài tay hoặc mã preset `*_LAB_*`; mã đã gộp đổi qua `LAB_ALIAS` (`engines/families/labLessons.ts`). `HandsLab experiment`: `CHEM_LAB_<MÃ>` → bàn hóa 3D mở bài; `PHYS_LAB_<MÃ>` / `BIO_LAB_<MÃ>` → `HandsBench3D` với `BenchLive {e, st, dispatch}` (cầu nối do `PhysBench compact live` gán mỗi lần vẽ). Mô hình: nút `Set_<MÃ>`, `Mov_<MÃ>_<n>` trong `bench-phys.glb` / `bench-bio.glb`; thêm bài SGK mới phải thêm bộ dụng cụ vào `tools/lab-models/bench_parts.py` (test `handsBench.test.tsx` ép).

## Chuẩn bị tiết trên trang quản lý (console ↔ hub ↔ bảng, 2026-11-08)
- Tiết console có thêm `resource_ids: string[]` (≤ 20, id tài nguyên hub của chính giáo viên), `sims: string[]` (≤ 12, mã trong danh mục), `plan_id: string | null` (giáo án hub của chính giáo viên) trong `POST|PUT /api/v1/console/periods` và mọi bản đọc tiết. Sai chủ hoặc mã lạ → 422 (câu tiếng Việt). Cột `periods.prep_json` (CSDL cũ được `ALTER TABLE` khi mở).
- `GET /api/v1/console/sim-catalog` (đăng nhập) → `{sims: [{id, engine, title}]}` đọc từ `data/preset_catalog.json` (chỉ preset; template lõi cũ chưa chọn được ở đây).
- Ghép bảng (`POST /api/v1/board/pair`, `GET /api/v1/board/resume`) trả thêm `prep: {resources: [{id, title, kind, pageCount}], sims: [{id, title}], plan: {id, version, body (đã bỏ đáp án)} | null, simTitles?: {templateId: title}}`. Mục đã bị xóa thì bỏ qua. Bảng: `utils/boardSession.ts` (`parsePrep`, `BoardSession.prep`), nút `PrepPanel` "Chuẩn bị của tiết"; `plan.body.boardContext` đi vào ngữ cảnh AI (`lessonContext().goals`).
- Gợi ý AI cho giáo án (`POST /api/v1/hub/plans/{pid}/sections/{sid}/suggestions`) trả thêm `grounded: boolean` (false khi lớp chưa làm bài nào của phần; lời nhắc bắt mô hình ghi "Chưa có số liệu của lớp:" và không khẳng định về học sinh).
- `GET /api/v1/hub/classes/{cid}/metrics`: `kcs` nay gồm cả KC gắn ở câu bài tập/đề của giáo viên (trước chỉ lấy từ giáo án).

## Soạn bài ở trang quản lý → trang bảng dựng sẵn (2026-12-02)
- Giáo án hub: mỗi phần (`PlanSection`) có thêm `minutes?: int 1–180` (thời lượng dự kiến, tới cả bảng) và `note?: string ≤ 1000` (ghi chú riêng của giáo viên). `strip_answers` bỏ `note` cùng đáp án nên bảng/học sinh không bao giờ nhận. Zod: `sectionSchema(item, teacher)` trong `packages/types/src/hub.ts` (`note` chỉ có ở `LessonPlanBodySchema`, bản Public không có).
- `DELETE /api/v1/hub/plans/{id}` → `{ok: true}` (404 `not_found`): xóa mềm (`teaching_plans.archived = 1`, CSDL cũ được `ALTER TABLE` khi mở). Giáo án đã xóa rời `GET /plans` nhưng tiết đã gắn vẫn ghép được và chỉ số/báo cáo vẫn đọc nhãn kiến thức (`list_plans(include_archived=True)`).
- Tiết console: `scheduled_at: float | null` (giây epoch, nằm trong `prep_json`) ở `POST|PUT /api/v1/console/periods` và mọi bản đọc tiết. PUT nhận cả bộ: máy khách phải gửi lại (dùng `periodInput()` của `apps/teacher-console/src/lib/periods.ts`), thiếu thì thành `null`.
- Bảng: `utils/planPages.ts` `planToPages(plan.body)` → `Stroke[][]` (mỗi phần một trang, dài thì nối trang "(tiếp)"; chữ thường mang id `text-plan-…` = `PLAN_TEXT`, SmartboardCanvas vẽ bằng chữ thường tự xuống dòng, công thức mang id `tex-plan-…` vẽ bằng KaTeX). Khi ghép lần đầu (`resumed = false`) mà máy chủ không trả trang nào có nội dung và tiết có giáo án, bảng tự nạp các trang này; `PrepPanel` có "Dựng cả giáo án thành trang bảng" (nối sau trang đang có) và "Lên bảng" cho từng mục. Mô phỏng không thành chữ trên trang (mở bằng nút).
- Câu hỏi nhanh của giáo án gửi cho lớp từ trang quản lý: `LiveControl planPolls` → `POLL_START{question, options}` (phòng `managed`, bảng không điều khiển bình chọn).
