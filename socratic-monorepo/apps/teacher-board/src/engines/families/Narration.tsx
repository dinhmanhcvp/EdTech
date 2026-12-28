'use client';

import {viNumber} from '../../utils/viNumber';
import React, {useEffect, useRef, useState} from 'react';
import {PRESETS} from '../../utils/presets';
import {shown, type P, type PresetParam, type S} from '../../utils/presets/types';
import {veiledKey, type Veil} from '../../utils/problem/veil';
import {storyOf} from '../../utils/story';
import {quizTrial} from '../../utils/quizTrial';
import {changedLines, changePhrase, narrateOn, nextNarrateRate, onNarrate, setNarrate, speak} from '../../utils/narrate';
import {onViMissing, viRate} from '@socratic/types';

/** Sau lần đổi cuối bao lâu thì đọc (tay thầy còn đang kéo thì chưa đọc, khỏi đọc dồn từng bước). */
export const NARRATE_SETTLE_MS = 1100;

export const viNum = (v: number): string => viNumber(v, {maximumFractionDigits: 3});
const unitOf = (u?: string) => (u ? ` ${u}` : '');

const HAPPENS = 'Điều xảy ra.';
/** Ba phần lời của kho mô tả, thành câu để đọc. */
export const storyLines = (id: string, why?: string): string[] => {
  const t = storyOf(id);
  // đang làm bài kiểm tra: chỉ tả hình, không kể trước điều sẽ xảy ra
  if (t && quizTrial()) return t.see ? [`Hình trông như sau. ${t.see}`] : [];
  return t ? [t.see && `Hình trông như sau. ${t.see}`, (why ?? t.happen) && `${HAPPENS} ${why ?? t.happen}`, t.feel && `Dễ hình dung hơn. ${t.feel}`].filter(Boolean) : [];
};
/** Lời đọc khi mở mô hình: chỉ tả đang có gì trên hình và hiện tượng ra sao. Câu hỏi gợi mở, cách thử nằm ở `StoryPanel` và phần hỏi đáp, KHÔNG đọc ở đây. */
export const introOf = (id: string, parts: (string | false | 0 | null | undefined)[], story = id, why?: string): string =>
  [PRESETS[id] && `Mô hình ${PRESETS[id].title}`, ...storyLines(story, why), ...parts].filter((x): x is string => !!x).map((x) => x.trim().replace(/([^.?!…])$/, '$1.')).join(' ');
export const paramLines = (q: PresetParam[] | undefined, p: P, s: S = {}, veil: Veil | null = null): [string, string][] =>
  (q ?? []).filter((x) => shown(x.when, s)).map((x) => [x.label, veiledKey(veil, x, p) ? 'chưa biết' : `${viNum(p[x.key])}${unitOf(x.unit)}`]);

export function useNarrateOn(): boolean {
  const [on, setOn] = useState(false);
  useEffect(() => {
    setOn(narrateOn());
    return onNarrate(setOn);
  }, []);
  return on;
}

/** ô đang để dấu hỏi trên hình: đọc từng ô thành "bao nhiêu niu-tơn" thì nghe như hỏi bài */
const masked = (v: string) => v === 'chưa biết' || /(?:^|[\s≈=(])\?/.test(v);
/** Lời đọc khi mở mô hình: hình có gì → đang diễn ra gì → vì sao → trị số thấy được → những ô còn để dấu hỏi. */
export function openingWords(intro: string, lines: [string, string][]): string {
  const say = (q: [string, string][]) => q.map(([l, v]) => `${l}: ${v.replace(/\.$/, '')}.`).join(' ');
  const now = say(lines.filter(([l]) => l === 'Đang diễn ra'));
  const rest = lines.filter(([l, v]) => l !== 'Đang diễn ra' && v !== 'tắt');
  const blank = rest.filter(([, v]) => masked(v)).map(([l]) => l);
  const at = intro.indexOf(HAPPENS);
  return [at < 0 ? intro : intro.slice(0, at), now, at < 0 ? '' : intro.slice(at), say(rest.filter(([, v]) => !masked(v))), blank.length ? `Còn để dấu hỏi trên hình: ${blank.join(', ')}.` : ''].map((x) => x.trim()).filter(Boolean).join(' ');
}

/**
 * Đọc cho học sinh khiếm thị: lúc bật (hoặc mở mô hình khi đang bật) đọc `intro` và mọi dòng;
 * sau đó dòng nào đổi thì đọc dòng đó, khi thầy đã dừng tay `NARRATE_SETTLE_MS`.
 */
export function useNarration(intro: string, lines: [string, string][]): void {
  const on = useNarrateOn();
  const last = useRef(new Map<string, string>());
  const key = lines.map(([l, v]) => `${l}\u0001${v}`).join('\u0002');
  const now = useRef(lines);
  now.current = lines;
  useEffect(() => {
    if (!on) return;
    last.current = new Map(now.current);
    speak(openingWords(intro, now.current), true);
  }, [on, intro]);
  useEffect(() => {
    if (!on) return;
    const t = setTimeout(() => {
      const prev = last.current;
      const ch = changedLines(prev, now.current).filter(([, v]) => !masked(v));
      last.current = new Map(now.current);
      if (ch.length) speak(ch.map(([l, v]) => changePhrase(l, prev.get(l), v).replace(/\.$/, '')).join('. '), true);
    }, NARRATE_SETTLE_MS);
    return () => clearTimeout(t);
  }, [on, key]);
}

/** Nút bật / tắt đọc (dùng chung mọi mô hình). */
/** Đã báo thiếu giọng trong lần mở trang này: không báo lại (che mô hình) mỗi khi mở mô hình khác; tắt rồi bật lại thì báo lại. */
let told = false;

export const NarrateToggle: React.FC<{className?: string; label?: boolean}> = ({className = '', label = false}) => {
  const on = useNarrateOn();
  const [noVoice, setNoVoice] = useState(false);
  const [rate, setRate] = useState(viRate);
  useEffect(() => {
    if (!on) told = false;
    if (!on || told) return setNoVoice(false);
    let hide: ReturnType<typeof setTimeout> | undefined;
    const off = onViMissing((none) => {
      clearTimeout(hide);
      setNoVoice(none && !told);
      if (none) hide = setTimeout(() => (setNoVoice(false), (told = true)), 12000); // báo xong thì cất, không che mô hình
    });
    return () => {
      clearTimeout(hide);
      off();
    };
  }, [on]);
  return (
    <span className="relative inline-flex">
    <button
      type="button"
      data-testid="narrate-toggle"
      aria-pressed={on}
      onClick={() => setNarrate(!on)}
      title={on ? 'Tắt đọc cho học sinh khiếm thị' : 'Đọc cho học sinh khiếm thị: máy đọc to mô tả mô hình và những gì thay đổi khi thầy cô thao tác'}
      aria-label="Đọc cho học sinh khiếm thị"
      className={`${on ? 'bg-emerald-100 text-emerald-800' : 'hover:bg-stone-100 text-stone-700'} cursor-pointer ${className}`}
    >
      {on ? '🔊' : '🔈'}{label && (on ? ' Đang đọc to, chạm để tắt' : ' Đọc cho học sinh khiếm thị')}
    </button>
    {on && label && (
      <button type="button" data-testid="narrate-rate" onClick={() => setRate(nextNarrateRate())} title="Đổi tốc độ đọc" aria-label={`Tốc độ đọc ${viNum(rate)} lần, chạm để đổi`} className={`ml-2 cursor-pointer whitespace-nowrap bg-white text-stone-800 ${className}`}>
        {viNum(rate)}×
      </button>
    )}
    {on && noVoice && (
      <span role="alert" data-testid="narrate-no-voice" className="absolute bottom-full right-0 z-10 mb-2 w-64 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-900 shadow">
        Chưa lấy được giọng đọc tiếng Việt nên chưa phát ra tiếng: cần có mạng và máy chủ AI đang chạy. Dùng không cần mạng thì cài giọng Tiếng Việt trong Cài đặt Windows → Thời gian &amp; ngôn ngữ → Giọng nói.
      </span>
    )}
    </span>
  );
};
