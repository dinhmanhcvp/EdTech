'use client';

import React, {useEffect, useState} from 'react';
import type {SimulationBlueprint} from '@socratic/types';
import {SimulationWidget} from '../../components/canvas/SimulationWidget';
import {PRESETS, isLabTemplate, labHref, makePresetBlueprint} from '../../utils/presets';
import {installChalkFrame, loadChalkFrame} from '../../utils/chalkFrame';

/**
 * Một mô phỏng đứng riêng, không có bảng viết: `/xem?id=<mã preset>`. App học sinh nhúng trang này (iframe) ở tab "Học theo SGK".
 * Bài thực hành thì chuyển sang `/lab?bai=` để luôn dựng 3D.
 * `/xem?q=<câu gõ như trên bảng>` mở mô phỏng lõi cũ (ném xiên, con lắc, RLC…) qua đúng bộ định tuyến của bảng; bộ định tuyến chỉ nạp khi có `q`
 * nên gói của `?id=` không nặng thêm. Tên cơ quan (`?q=môn vị`, `?q=gan`) đi qua cùng bộ định tuyến nên mở atlas đúng hệ, bộ phận tô nổi sẵn. Máy dò `tools/board-probe/sweep.js` dùng đường này để chụp mọi template.
 */
export default function ViewSimPage() {
  // đọc ?id sau khi gắn: tránh lệch HTML giữa máy chủ và trình duyệt
  const [id, setId] = useState<string | null>(null);
  const [routed, setRouted] = useState<SimulationBlueprint | null>(null);
  // ?hoc=1: app học sinh nhúng, ẩn công cụ của giáo viên
  const [student, setStudent] = useState(false);
  // mở mô hình trên màn chiếu cạnh bảng phấn: tay / vật trên khung cảm ứng điều khiển như ở bảng
  useEffect(() => {
    const c = loadChalkFrame();
    return c.on ? installChalkFrame(c) : undefined;
  }, []);
  useEffect(() => {
    const qs = new URLSearchParams(window.location.search);
    setStudent(qs.get('hoc') === '1');
    const q = qs.get('q');
    if (q) {
      let live = true;
      import('../../components/canvas/SmartboardCanvas').then((m) => {
        if (!live) return;
        const bp = m.matchInstantStemBlueprint(q);
        if (bp) setRouted(bp);
        setId(bp ? bp.templateId : q);
      });
      return () => {
        live = false;
      };
    }
    const raw = qs.get('id') ?? '';
    if (Object.prototype.hasOwnProperty.call(PRESETS, raw) && isLabTemplate(raw)) {
      window.location.replace(labHref(raw));
      return;
    }
    setId(raw);
  }, []);

  if (id === null) return <main className="min-h-screen bg-white" />;
  if (routed) {
    return (
      <main className="min-h-screen bg-white p-2 sm:p-4">
        <SimulationWidget blueprint={routed} student={student} />
      </main>
    );
  }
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
      <SimulationWidget blueprint={makePresetBlueprint(id)} student={student} />
    </main>
  );
}
