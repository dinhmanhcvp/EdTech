# Đợt 1: nền dữ liệu + Blender (máy ép thủy lực)

**Spec:** `docs/superpowers/specs/2026-12-20-agent-dung-mo-hinh-design.md` (thầy đã duyệt 2026-12-20). Thực hiện ngay trong phiên, không commit (thầy chưa bảo).

**Ràng buộc:** dữ liệu khai báo, không mã do AI sinh; vật liệu chỉ từ bảng của `kit.py`; không đụng tệp hóa học / `localRouter.ts`; chữ giao diện tiếng Việt.

1. `tools/lab-models/from_spec.py` (+ `test_from_spec.py`): `validate(spec) -> list[str]` chạy không cần Blender; dựng `build.assemblies` bằng kit, mỗi cụm một nút có gốc khai báo; in thống kê tam giác / vật liệu.
2. `utils/mathExpr.ts`: `parseExpr(src, names?)` nhận tên nhiều kí tự (F1, S2).
3. `utils/userModels/`: `types.ts`, `compile.ts` (`compileModel(spec) → PresetSpec`, `checkModel(spec) → string[]`), `UserScene3D.tsx`, `mayEpThuyLuc.json`, `index.ts` (`DRAFT_MODELS`, `registerUserModel`).
4. `SceneData.view3d?`; `SceneLab` dựng `UserScene3D` khi có.
5. Xem thử `/xem?model=may-ep-thuy-luc` (nhãn "Bản nháp – chưa duyệt"). Chưa vào định tuyến của bảng (đợt 2).
6. Kiểm: pytest của `from_spec`, `userModels.test.ts`, tsc, vitest toàn bảng, xem 2D + 3D bằng mắt cạnh cảnh đòn bẩy.
