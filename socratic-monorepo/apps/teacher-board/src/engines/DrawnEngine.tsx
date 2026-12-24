'use client';

import React, {useMemo} from 'react';
import type {SimulationBlueprint} from '@socratic/types';
import {drawnId, drawnScene, KINDS} from '../utils/drawn';
import {storyOf} from '../utils/story';
import type {Fig} from '../utils/drawn/mech';
import {SceneLab} from './families/SceneLab';

/** Hình Lí, Hóa, Sinh đọc từ nét vẽ tay (`blueprint.meta.drawn`), dựng bằng SceneLab như các mô hình khác. */
export const DrawnEngine: React.FC<{blueprint: SimulationBlueprint}> = ({blueprint}) => {
  const fig = blueprint.meta?.drawn as Fig | undefined;
  const id = JSON.stringify(fig ?? null);
  const data = useMemo(() => (fig ? drawnScene(fig) : null), [id]); // eslint-disable-line react-hooks/exhaustive-deps
  return fig && data ? <SceneLab key={id} id={KINDS[fig.kind].as ?? drawnId(fig.kind)} story={storyOf(drawnId(fig.kind)) ? drawnId(fig.kind) : undefined} data={data} /> : null;
};
