'use client';

import React from 'react';
import type {Shape} from '../../utils/presets/types';
import {renderShape} from './SceneLab';

/** Lớp "làm nổi" của công thức, vẽ chồng lên SVG riêng của một engine (toạ độ cùng hệ với SVG đó). */
export const MarkLayer: React.FC<{marks: Shape[]}> = ({marks}) =>
  marks.length ? <g data-testid="theory-marks" data-count={marks.length} pointerEvents="none">{marks.map((sh, i) => renderShape(sh, i))}</g> : null;
