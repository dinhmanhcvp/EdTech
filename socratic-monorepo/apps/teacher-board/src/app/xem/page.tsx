'use client';

import React, {useEffect, useState} from 'react';
import type {SimulationBlueprint} from '@socratic/types';
import {SimulationWidget} from '../../components/canvas/SimulationWidget';
import {PRESETS, isLabTemplate, labHref, makePresetBlueprint} from '../../utils/presets';

/**
 * Một mô phỏng đứng riêng, không có bảng viết: `/xem?id=<mã preset>`. App học sinh nhúng trang này (iframe) ở tab "Học theo SGK".
 * Bài thực hành thì chuyển sang `/lab?bai=` để luôn dựng 3D.
 * `/xem?q=<câu gõ như trên bảng>` mở mô phỏng lõi cũ (ném xiên, con lắc, RLC…) qua đúng bộ định tuyến của bảng; bộ định tuyến chỉ nạp khi có `q`
 * nên gói của `?id=` không nặng thêm. Máy dò `tools/board-probe/sweep.js` dùng đường này để chụp mọi template.
 */
export default function ViewSimPage() {
  // đọc ?id sau khi gắn: tránh lệch HTML giữa máy chủ và trình duyệt
  const [id, setId] = useState<string | null>(null);
  const [routed, setRouted] = useState<SimulationBlueprint | null>(null);
  useEffect(() => {
    const qs = new URLSearchParams(window.location.search);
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
        <SimulationWidget blueprint={routed} />
      </main>
    );
  }
  if (!Object.prototype.hasOwnProperty.call(PRESETS, id)) {
    return <main className="flex min-h-screen items-center justify-center bg-white p-6 text-center text-slate-600">Không tìm thấy mô phỏng “{id}”.</main>;
  }
  return (
    <main className="min-h-screen bg-white p-2 sm:p-4">
      <SimulationWidget blueprint={makePresetBlueprint(id)} />
    </main>
  );
}
