'use client';

import React, {useEffect, useRef, useState} from 'react';
import {liveState, useLiveVersion} from '../../utils/liveModel';
import {narrateOn, readAloud, speak} from '../../utils/narrate';
import {storyOf} from '../../utils/story';
import {sayAfter, showOnModel, STORY_CMD, type StoryCmdEvent} from '../../utils/modelQa';
import {MathText} from '../ui/MathText';

const BTN = 'min-h-[36px] rounded-full border border-amber-300 bg-white px-3 text-[12px] font-semibold text-[#78350F] hover:border-amber-500 cursor-pointer';

/** Câu hỏi gợi mở của mô hình đang mở (lời mô tả ở `DescribePanel`): đoán trước, xin gợi ý, xem trên hình, rồi mới tới ý chính. */
export const StoryPanel: React.FC = () => {
  useLiveVersion();
  const st = liveState();
  const id = st?.stories.find(storyOf);
  const story = id ? storyOf(id) : null;
  const [i, setI] = useState(0);
  const [open, setOpen] = useState(0); // 0: chỉ câu hỏi · 1: gợi ý · 2: đã xem trên hình · 3: ý chính
  const [done, setDone] = useState('');
  const go = (k: number) => (setI(k), setOpen(0), setDone(''));
  useEffect(() => go(0), [id]);
  const onCmd = useRef<(e: StoryCmdEvent) => void>(() => undefined);
  useEffect(() => {
    const f = (e: Event) => onCmd.current((e as CustomEvent<StoryCmdEvent>).detail);
    window.addEventListener(STORY_CMD, f);
    return () => window.removeEventListener(STORY_CMD, f);
  }, []);
  const ask = story?.asks[Math.min(i, story.asks.length - 1)];
  onCmd.current = () => undefined;
  if (!story || !ask) return null;
  const say = (t: string) => narrateOn() && readAloud(t);
  const show = async () => {
    const r = await showOnModel(ask.show);
    setOpen((v) => Math.max(v, 2));
    setDone(r.map((x) => x.say).join('. '));
    // số đổi thì bộ đọc của mô hình tự đọc, ở đây chỉ đọc phần làm nổi
    sayAfter(ask.show, r.filter((_, k) => ask.show[k].do === 'mark').map((x) => x.say).join('. '));
  };
  onCmd.current = ({cmd, tell}) => {
    const out = (t: string) => (tell(t), speak(t, true));
    if (cmd === 'show') return void show().then(() => tell('Đang xem trên hình.'));
    if (cmd === 'hint') return setOpen((v) => Math.max(v, 1)), out(`Gợi ý: ${ask.hint}`);
    if (cmd === 'key') return setOpen(3), out(`Ý chính: ${ask.key}`);
    if (cmd === 'ask') return out(ask.q);
    const k = (i + 1) % story.asks.length;
    go(k);
    out(story.asks[k].q);
  };
  return (
    <div data-testid="story-panel" onClick={(e) => e.stopPropagation()} className="mt-2 cursor-default border-t border-amber-200 pt-2 text-left font-sans text-[13px] leading-relaxed text-[#78350F]">
      <div role="group" aria-label="Câu hỏi gợi mở về mô hình">
        <p data-testid="story-ask" className="font-serif text-[15px] leading-snug"><b className="font-sans text-[11px] text-amber-700">Câu {i + 1}/{story.asks.length} </b><MathText text={ask.q} /></p>
        <div aria-live={narrateOn() ? 'off' : 'polite'}>
          {open >= 1 && <p data-testid="story-hint" className="mt-1"><b>Gợi ý: </b>{ask.hint}</p>}
          {done && <p data-testid="story-done" className="mt-1"><b>Trên hình: </b>{done}</p>}
          {open >= 3 && <p data-testid="story-key" className="mt-1"><b>Ý chính: </b>{ask.key}</p>}
        </div>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {open < 1 && <button type="button" data-testid="story-hint-btn" className={BTN} onClick={() => (setOpen(1), say(ask.hint))}>Gợi ý</button>}
          {ask.show.length > 0 && <button type="button" data-testid="story-show-btn" className={BTN} onClick={show}>Xem trên hình</button>}
          {open >= 1 && open < 3 && <button type="button" data-testid="story-key-btn" className={BTN} onClick={() => (setOpen(3), say(ask.key))}>Ý chính</button>}
          <button type="button" data-testid="story-next-btn" className={BTN} onClick={() => { const k = (i + 1) % story.asks.length; go(k); say(story.asks[k].q); }}>Câu khác</button>
          <button type="button" data-testid="story-read-ask" className={BTN} aria-label="Đọc to câu hỏi" onClick={() => readAloud(ask.q)}>🔊</button>
        </div>
      </div>
    </div>
  );
};
