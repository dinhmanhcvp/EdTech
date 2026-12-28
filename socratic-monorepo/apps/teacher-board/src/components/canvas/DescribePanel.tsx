'use client';

import React, {createContext, useMemo} from 'react';
import {liveEffects, liveState, useLiveVersion} from '../../utils/liveModel';
import {quizTrial} from '../../utils/quizTrial';
import {storyOf} from '../../utils/story';
import {NarrateToggle, useNarrateOn} from '../../engines/families/Narration';

/** Mô hình đang nổi cạnh nét vẽ (tab Khung): xếp thấp và ngang, không khung nền. */
export const FloatContext = createContext(false);

/**
 * Mô tả cho học sinh khiếm thị: trên màn hình chỉ có nút đọc to, chỗ còn lại dành cho lí thuyết và công thức (`TheoryPanel`).
 * Lời tả vẫn nằm trong trang (ẩn khỏi mắt) để máy đọc màn hình đọc được; "Đang diễn ra" đổi theo thao tác của thầy.
 */
export const DescribePanel: React.FC = () => {
  useLiveVersion();
  const reading = useNarrateOn();
  const st = liveState();
  const id = st?.stories.find(storyOf);
  const story = id ? storyOf(id) : null;
  const trial = quizTrial(); // đang làm bài: chỉ tả hình, không kể trước điều sẽ xảy ra
  // chạy thử từng điều khiển để biết tăng thì sao, giảm thì sao: tốn, nên chỉ làm lại khi điều khiển đổi
  const set = JSON.stringify([st?.id, st?.controls.map((c) => c.value)]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const effects = useMemo(() => (trial ? '' : liveEffects().join(' ')), [set, trial]);
  const rows: [string, string][] = [
    ['Đang diễn ra', trial ? '' : st?.tell ?? ''],
    ['Bản chất', trial ? '' : st?.why ?? story?.happen ?? ''],
    ['Hình trông thế nào', story?.see ?? ''],
    ['Dễ hình dung', trial ? '' : story?.feel ?? ''],
    ['Khi thay đổi', effects],
  ];
  return (
    <section data-testid="describe-panel" aria-label="Mô tả hiện tượng bằng lời" className="relative flex cursor-default font-sans">
      <dl className="sr-only">
        {rows.filter(([, t]) => t).map(([h, t]) => (
          <React.Fragment key={h}>
            <dt>{h}</dt>
            <dd data-testid={h === 'Đang diễn ra' ? 'describe-now' : undefined} aria-live={h === 'Đang diễn ra' && !reading ? 'polite' : undefined}>{t}</dd>
          </React.Fragment>
        ))}
      </dl>
      <NarrateToggle label className="min-h-[44px] rounded-full border border-[#1D1B16]/25 px-4 text-sm font-medium" />
    </section>
  );
};
