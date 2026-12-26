'use client';

import React, {createContext, useContext, useState} from 'react';
import {liveEffects, liveState, useLiveVersion} from '../../utils/liveModel';
import {quizTrial} from '../../utils/quizTrial';
import {storyOf} from '../../utils/story';
import {NarrateToggle, useNarrateOn} from '../../engines/families/Narration';
import {MathText} from '../ui/MathText';

/** Mô hình đang nổi cạnh nét vẽ (tab Khung): xếp thấp và ngang, không khung nền. */
export const FloatContext = createContext(false);

/**
 * Mô tả hiện tượng bằng lời, luôn hiện ngay dưới hình: học sinh không nhìn thấy hình (nghe đọc, hoặc máy đọc màn hình) vẫn biết
 * cái gì đang xảy ra và vì sao. Lời "Đang diễn ra" đổi theo thao tác của thầy; bật nút là mỗi lần đổi máy tự đọc.
 */
export const DescribePanel: React.FC = () => {
  useLiveVersion();
  const float = useContext(FloatContext);
  const reading = useNarrateOn();
  const [more, setMore] = useState(false);
  const st = liveState();
  const id = st?.stories.find(storyOf);
  const story = id ? storyOf(id) : null;
  const trial = quizTrial(); // đang làm bài: chỉ tả hình, không kể trước điều sẽ xảy ra
  const tell = trial ? '' : st?.tell ?? '';
  const all: [string, string, boolean][] = [
    ['Đang diễn ra', tell, true],
    ['Bản chất', trial ? '' : st?.why ?? story?.happen ?? '', true],
    ['Hình trông thế nào', story?.see ?? '', !tell],
    ['Dễ hình dung', trial ? '' : story?.feel ?? '', false],
    ['Khi thay đổi', trial || !more ? '' : liveEffects().join(' '), false],
  ];
  const rows = all.filter(([, t, main]) => t && (main || more));
  /** khung hẹp chỉ giữ lời "Đang diễn ra", phần này nằm trong "Mô tả đầy đủ" */
  const spare = (h: string) => (h === 'Bản chất' && tell && !more) || undefined;
  const chip = 'min-h-[44px] rounded-full border border-[#1D1B16]/25 px-4 text-sm font-medium';
  return (
    <section
      data-testid="describe-panel"
      aria-label="Mô tả hiện tượng bằng lời"
      className={`flex cursor-default items-start gap-x-4 gap-y-2 text-left font-sans text-[#2B2823] ${float ? '' : 'flex-wrap rounded-xl border border-[#1D1B16]/15 bg-white p-3.5'}`}
    >
      <dl className="grid min-w-0 flex-[1_1_380px] grid-cols-[auto_1fr] items-baseline gap-x-3 gap-y-1.5">
        {rows.map(([h, t]) => (
          <React.Fragment key={h}>
            <dt data-spare={spare(h)} className="text-[13px] font-semibold text-[#7C3A06]">{h}</dt>
            <dd
              data-spare={spare(h)}
              data-testid={h === 'Đang diễn ra' ? 'describe-now' : undefined}
              aria-live={h === 'Đang diễn ra' && !reading ? 'polite' : undefined}
              className={`leading-snug ${h === 'Đang diễn ra' ? 'min-h-[2.75em] text-[17px] font-medium' : 'text-[15px]'}`}
            >
              <MathText text={t} />
            </dd>
          </React.Fragment>
        ))}
      </dl>
      <div className={`flex max-w-full shrink-0 gap-2 ${float ? 'flex-col' : 'flex-wrap'}`}>
        <NarrateToggle label className={chip} />
        {story && (
          <button type="button" data-testid="describe-more" aria-expanded={more} onClick={() => setMore((v) => !v)} className={`${chip} cursor-pointer bg-white text-[#1D1B16]`}>
            {more ? 'Thu gọn' : 'Mô tả đầy đủ'}
          </button>
        )}
      </div>
    </section>
  );
};
