'use client';

import React, {useMemo} from 'react';
import type {SimulationBlueprint} from '@socratic/types';
import {drawnId, drawnScene, KINDS} from '../utils/drawn';
import {storyOf} from '../utils/story';
import type {Fig} from '../utils/drawn/mech';
import {PROPS_ID, propsScene, type Prop} from '../utils/problem/props';
import {SceneLab} from './families/SceneLab';

/** Hình Lí, Hóa, Sinh đọc từ nét vẽ tay (`blueprint.meta.drawn`), dựng bằng SceneLab như các mô hình khác. */
export const DrawnEngine: React.FC<{blueprint: SimulationBlueprint}> = ({blueprint}) => {
  const fig = blueprint.meta?.drawn as Fig | undefined;
  const props = blueprint.meta?.props as Prop[] | undefined;
  const id = JSON.stringify(props ?? fig ?? null);
  const data = useMemo(() => {
    if (props) return propsScene(props);
    const d = fig ? drawnScene(fig) : null;
    // di truyền mở 2D trước (cần đọc bảng tỉ lệ), bản 3D nhận nguyên hình đọc từ đề
    return d && fig?.kind.startsWith('linkage') ? {...d, flat: d.flat ?? true, s3: {fig: id}} : d;
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (props && data) return <SceneLab id={PROPS_ID} data={data} />;
  // đề đang đọc bằng lời: số mới vào ngay trong hình đang mở
  const voice = blueprint.meta?.voice as number | undefined;
  return fig && data ? <SceneLab key={voice ? `${fig.kind}${voice}` : id} id={KINDS[fig.kind].as ?? drawnId(fig.kind)} story={storyOf(drawnId(fig.kind)) ? drawnId(fig.kind) : undefined} data={data} /> : null;
};
