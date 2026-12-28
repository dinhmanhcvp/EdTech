'use client';

import React, {useMemo} from 'react';
import type {SimulationBlueprint} from '@socratic/types';
import type {Circuit} from '../utils/circuit/netlist';
import {CIRCUIT_ID, circuitScene} from '../utils/circuit/scene';
import type {LiveControl} from '../utils/liveModel';
import {SceneLab} from './families/SceneLab';

/**
 * Tên gọi khi nói (chữ trên hình giữ nguyên). Khóa khai thành lựa chọn "Đóng khóa K" / "Mở khóa K": nếu khai bật, tắt thì "mở khóa" bị hiểu là bật, tức là đóng.
 */
const heard = (c: LiveControl): LiveControl => {
  const key = c.kind === 'toggle' && /^Đóng (.+)$/.exec(c.label)?.[1];
  if (key) return {key: c.key, label: `Khóa ${key}`, kind: 'choice', value: String(c.value), options: [['1', `Đóng khóa ${key}`], ['0', `Mở khóa ${key}`]]};
  return {...c, label: c.label.replace(/^(Suất điện động|Hiệu điện thế U|Điện áp hiệu dụng)/, (x) => `Nguồn, ${x[0].toLowerCase()}${x.slice(1)}`)};
};

/** Mạch điện đọc từ nét vẽ tay (`blueprint.meta.circuit`), dựng bằng SceneLab như các mô hình khác. */
export const CircuitEngine: React.FC<{blueprint: SimulationBlueprint}> = ({blueprint}) => {
  const circuit = blueprint.meta?.circuit as Circuit | undefined;
  const id = JSON.stringify(circuit ?? null);
  const data = useMemo(() => (circuit?.parts?.length ? circuitScene(circuit) : null), [id]); // eslint-disable-line react-hooks/exhaustive-deps
  // vẽ thêm linh kiện rồi trực quan lại: mạch khác hẳn, dựng lại từ đầu; đang đọc đề thì linh kiện mới vào ngay mạch đang mở
  return data ? <SceneLab key={blueprint.meta?.voice ? `nghe${blueprint.meta.voice}` : id} id={CIRCUIT_ID} data={data} heard={heard} /> : null;
};
