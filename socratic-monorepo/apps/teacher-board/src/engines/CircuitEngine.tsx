'use client';

import React, {useMemo} from 'react';
import type {SimulationBlueprint} from '@socratic/types';
import type {Circuit} from '../utils/circuit/netlist';
import {CIRCUIT_ID, circuitScene} from '../utils/circuit/scene';
import {SceneLab} from './families/SceneLab';

/** Mạch điện đọc từ nét vẽ tay (`blueprint.meta.circuit`), dựng bằng SceneLab như các mô hình khác. */
export const CircuitEngine: React.FC<{blueprint: SimulationBlueprint}> = ({blueprint}) => {
  const circuit = blueprint.meta?.circuit as Circuit | undefined;
  const id = JSON.stringify(circuit ?? null);
  const data = useMemo(() => (circuit?.parts?.length ? circuitScene(circuit) : null), [id]); // eslint-disable-line react-hooks/exhaustive-deps
  // vẽ thêm linh kiện rồi trực quan lại: mạch khác hẳn, dựng lại từ đầu; đang đọc đề thì linh kiện mới vào ngay mạch đang mở
  return data ? <SceneLab key={blueprint.meta?.voice ? `nghe${blueprint.meta.voice}` : id} id={CIRCUIT_ID} data={data} /> : null;
};
