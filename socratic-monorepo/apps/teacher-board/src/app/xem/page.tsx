'use client';

import React, {useEffect, useState} from 'react';
import {SimulationWidget} from '../../components/canvas/SimulationWidget';
import {PRESETS, isLabTemplate, labHref, makePresetBlueprint} from '../../utils/presets';
import {matchOrgan, type OrganFocus} from '../../utils/presets/bodyAtlas';

/**
 * Một mô phỏng đứng riêng, không có bảng viết: `/xem?id=<mã preset>`. App học sinh nhúng trang này (iframe) ở tab "Học theo SGK".
 * Bài thực hành thì chuyển sang `/lab?bai=` để luôn dựng 3D. `?q=<cơ quan>` (vd. `?q=môn vị`, `?q=gan`) mở atlas cơ thể người đúng hệ,
 * bộ phận tô nổi sẵn hoặc khung chi tiết cơ quan.
 */
export default function ViewSimPage() {
  // đọc ?id sau khi gắn: tránh lệch HTML giữa máy chủ và trình duyệt
  const [id, setId] = useState<string | null>(null);
  // ?hoc=1: app học sinh nhúng, ẩn công cụ của giáo viên
  const [student, setStudent] = useState(false);
  const [focus, setFocus] = useState<OrganFocus | null>(null);
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const organ = q.get('q') ? matchOrgan(q.get('q') ?? '') : null;
    const raw = q.get('id') ?? organ?.preset ?? '';
    setFocus(organ);
    setStudent(q.get('hoc') === '1');
    if (Object.prototype.hasOwnProperty.call(PRESETS, raw) && isLabTemplate(raw)) {
      window.location.replace(labHref(raw));
      return;
    }
    setId(raw);
  }, []);

  if (id === null) return <main className="min-h-screen bg-white" />;
  if (!Object.prototype.hasOwnProperty.call(PRESETS, id)) {
    return (
      <main data-testid="xem-missing" className="flex min-h-screen flex-col items-center justify-center gap-1 bg-white p-6 text-center text-slate-600">
        <p className="font-semibold text-slate-800">{id ? 'Mô phỏng này không còn hoặc đã đổi tên.' : 'Chưa chọn mô phỏng nào.'}</p>
        <p className="text-sm">{id ? `Mã “${id}”. ` : ''}Quay lại danh sách bài và chọn lại, hoặc báo thầy cô nếu lỗi lặp lại.</p>
      </main>
    );
  }
  return (
    <main className="min-h-screen bg-white p-2 sm:p-4">
      <SimulationWidget blueprint={makePresetBlueprint(id, focus ?? undefined)} student={student} />
    </main>
  );
}
