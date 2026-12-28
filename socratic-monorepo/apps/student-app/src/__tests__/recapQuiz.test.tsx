import React from 'react';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {cleanup, fireEvent, render, screen, within} from '@testing-library/react';
import {RecapPage} from '../components/hub/RecapPage';

const SNAP = {
  lessonTitle: 'Con lắc đơn', boardSnapshots: [{id: 's1', title: 'Mở bài'}], keyPoints: ['Chu kì'],
  focus: [{id: 'f1', t: 1, title: 'Chu kì con lắc', text: 'Chu kì con lắc', latex: '', ink: {w: 100, h: 40, p: [[0, 0, 10, 10]]}, points: ['Dây dài thì chậm.']}],
  boards: [{t: 0, ink: {w: 100, h: 40, p: [[0, 0, 10, 10], [5, 5, 9, 9]]}}],
  quiz: {minutes: 5, questions: [
    {id: 'q1', q: 'Dây dài gấp bốn thì chu kì thế nào?', options: ['Gấp hai', 'Gấp bốn', 'Còn một nửa'], sim: 'PHYS_PENDULUM'},
    {id: 'q2', q: 'Nói lại bằng lời của em.', options: [], hint: 'Điều kiện nào?', theory: ['Góc lệch nhỏ thì T = 2π√(l/g).']},
  ]},
};
const HELP = {hint: 'Chiều dài nằm trong hay ngoài căn?', steps: ['Viết công thức chu kì.', 'l gấp bốn thì √l gấp mấy?'], theory: ['T = 2π√(l/g).'], terms: ['Chiều dài l: từ điểm treo tới tâm quả nặng']};
let sent: Record<string, unknown>[] = [];
let offline = false;
beforeEach(() => {
  localStorage.clear();
  sent = [];
  offline = false;
  vi.stubGlobal('fetch', vi.fn(async (url: string, o?: {body: string}) => {
    const json = (v: unknown) => ({ok: true, status: 200, json: async () => v});
    if (!url.endsWith('/answer')) return json({snapshot: SNAP});
    if (offline) throw new TypeError('Failed to fetch');
    const b = JSON.parse(o!.body);
    sent.push(b);
    if (b.qid === 'q2') return json({done: true});
    return json(b.choice === 0 ? {right: true, done: true, key: 'Căn bậc hai của bốn là hai.'} : {right: false, done: b.choice === 2, left: b.choice === 2 ? 0 : 1, ...HELP});
  }));
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('trang xem lại: trọng tâm và bài kiểm tra Socratic', () => {
  it('sai thì nhận gợi mở, các bước và lý thuyết, không thấy ý cốt lõi; tự làm đúng mới thấy; câu tự nói chặn dán; tải lại trang làm tiếp', async () => {
    render(<RecapPage code="abc" />);
    expect((await screen.findByTestId('recap-focus')).textContent).toContain('Dây dài thì chậm.');
    expect(screen.queryByText('Ý cần nhớ')).toBeNull();
    fireEvent.click(screen.getByTestId('recap-quiz-start'));
    // đang làm bài: phần trọng tâm có sẵn câu trả lời nên phải cất đi
    expect(screen.queryByTestId('recap-focus')).toBeNull();
    expect(screen.getByTestId('recap-quiz-send')).toHaveProperty('disabled', true);
    // dự đoán trước, rồi mới được mở mô hình; mở ra là bản dành cho lúc làm bài
    expect(screen.getByTestId('recap-sim-open')).toHaveProperty('disabled', true);
    fireEvent.click(screen.getByRole('radio', {name: /Gấp bốn/}));
    fireEvent.click(screen.getByTestId('recap-sim-open'));
    expect(screen.getByTitle('Mô hình để em tự thử').getAttribute('src')).toMatch(/\/xem\?id=PHYS_PENDULUM&hoc=1&thu=1$/);
    fireEvent.click(screen.getByTestId('recap-quiz-send'));
    const help = await screen.findByTestId('recap-quiz-hint');
    for (const s of ['trong hay ngoài căn', 'còn 1 lần thử', 'Viết công thức chu kì.', 'T = 2π√(l/g)', 'từ điểm treo tới tâm quả nặng']) expect(help.textContent).toContain(s);
    expect(screen.getByTestId('recap-theory')).toHaveProperty('open', false);
    expect(screen.queryByTestId('recap-quiz-key')).toBeNull();
    expect(screen.getByRole('radio', {name: /Gấp bốn/})).toHaveProperty('disabled', true);

    fireEvent.click(screen.getByRole('radio', {name: /Gấp hai/}));
    fireEvent.click(screen.getByTestId('recap-quiz-send'));
    expect((await screen.findByTestId('recap-quiz-key')).textContent).toContain('Căn bậc hai');
    expect(new Set(sent.map((b) => b.sid)).size).toBe(1);

    cleanup(); // tải lại trang
    render(<RecapPage code="abc" />);
    const box = await screen.findByTestId('recap-quiz-text');
    expect(fireEvent.paste(box, {clipboardData: {getData: () => 'chép'}})).toBe(false);
    fireEvent.change(box, {target: {value: 'Dây dài thì con lắc đung đưa chậm hơn'}});
    fireEvent.click(screen.getByTestId('recap-quiz-send'));
    const check = await screen.findByTestId('recap-quiz-check');
    expect(check.textContent).toContain('vì sao');
    expect(check.textContent).toContain('Góc lệch nhỏ');
    // lời của em không rời máy
    expect(JSON.stringify(sent)).not.toContain('đung đưa');
    expect(screen.getByTestId('recap-quiz-next')).toHaveProperty('disabled', true);
    fireEvent.click(screen.getByRole('radio', {name: 'Em nói được một phần'}));
    await vi.waitFor(() => expect(screen.getByTestId('recap-quiz-next')).toHaveProperty('disabled', false));
    fireEvent.click(screen.getByTestId('recap-quiz-next'));
    const end = screen.getByTestId('recap-quiz-done').textContent;
    expect(end).toContain('0 trên 1 câu lựa chọn đúng ngay từ lần đầu, 1 câu đúng sau khi nghĩ lại');
    expect(end).toContain('Nói lại bằng lời của em');
    expect(screen.getByTestId('recap-focus')).toBeTruthy();
  });

  it('hết lượt mà chưa ra: mở lý thuyết, nhắc ghi lại hỏi thầy cô, không đâu hiện đáp án', async () => {
    render(<RecapPage code="abc" />);
    fireEvent.click(await screen.findByTestId('recap-quiz-start'));
    for (const [name, says] of [[/Gấp bốn/, 'còn 1 lần thử'], [/Còn một nửa/, 'hỏi thầy cô']] as const) {
      fireEvent.click(screen.getByRole('radio', {name}));
      fireEvent.click(screen.getByTestId('recap-quiz-send'));
      await vi.waitFor(() => expect(screen.getByTestId('recap-quiz-hint').textContent).toContain(says));
    }
    expect(screen.getByTestId('recap-theory')).toHaveProperty('open', true);
    expect(screen.getByTestId('recap-quiz-hint').textContent).toContain('hỏi thầy cô');
    expect(screen.queryByTestId('recap-quiz-key')).toBeNull();
    expect(screen.getByRole('radio', {name: /Gấp hai/}).className).not.toContain('mastery');
  });

  it('nút đọc: kí hiệu và đơn vị đọc thành lời', async () => {
    const said: string[] = [];
    vi.stubGlobal('speechSynthesis', {getVoices: () => [{lang: 'vi-VN'}], cancel: () => {}, speak: (u: {text: string}) => said.push(u.text)});
    vi.stubGlobal('SpeechSynthesisUtterance', class { constructor(public text: string) {} });
    vi.stubGlobal('fetch', vi.fn(async () => ({ok: true, status: 200, json: async () => ({snapshot: {...SNAP, quiz: {minutes: 5, questions: [{id: 'q1', q: 'Lấy g = 10 m/s², vật 2 kg.', options: ['20 N', '5 N', '12 N']}]}}})})));
    render(<RecapPage code="abc" />);
    fireEvent.click(await screen.findByTestId('recap-quiz-start'));
    fireEvent.click(screen.getByRole('button', {name: 'Đọc câu hỏi thành tiếng'}));
    expect(said.join(' ')).toContain('10 mét trên giây bình phương');
    expect(said.join(' ')).toContain('20 niu-tơn');
  });

  it('mất mạng: báo rõ, giữ lựa chọn, có mạng gửi lại được', async () => {
    render(<RecapPage code="abc" />);
    fireEvent.click(await screen.findByTestId('recap-quiz-start'));
    offline = true;
    fireEvent.click(screen.getByRole('radio', {name: /Gấp hai/}));
    fireEvent.click(screen.getByTestId('recap-quiz-send'));
    expect((await screen.findByRole('alert')).textContent).toContain('Mất mạng');
    offline = false;
    fireEvent.click(screen.getByTestId('recap-quiz-send'));
    expect((await screen.findByTestId('recap-quiz-key')).textContent).toContain('Đúng rồi');
  });

  it('câu đúng/sai: xét đủ bốn ý mới gửi được; sai thì chỉ biết đúng mấy ý, giữ nguyên lựa chọn; đúng cả bốn ý mới có lí do', async () => {
    const tf = {id: 't1', kind: 'tf', q: 'Vật rơi tự do. Mỗi ý sau đúng hay sai?', options: ['Vật nặng rơi nhanh hơn', 'Gia tốc không đổi', 'Vận tốc không đổi', 'Quãng đường tăng dần']};
    vi.stubGlobal('fetch', vi.fn(async (url: string, o?: {body: string}) => {
      const json = (v: unknown) => ({ok: true, status: 200, json: async () => v});
      if (!url.endsWith('/answer')) return json({snapshot: {...SNAP, quiz: {minutes: 5, questions: [tf]}}});
      const b = JSON.parse(o!.body);
      sent.push(b);
      return json(b.choice === 0b1010 ? {right: true, done: true, key: '', whys: ['Lí do một', 'Lí do hai', 'Lí do ba', 'Lí do bốn']} : {right: false, done: false, left: 3 - sent.length, hint: 'Bỏ không khí đi thì sao?', matched: sent.length + 1});
    }));
    render(<RecapPage code="abc" />);
    fireEvent.click(await screen.findByTestId('recap-quiz-start'));
    const send = () => screen.getByTestId('recap-quiz-send');
    const say = (row: number, v: 'Đúng' | 'Sai') => fireEvent.click(within(screen.getAllByTestId('recap-tf-item')[row]).getByRole('radio', {name: v}));
    say(0, 'Đúng'); say(1, 'Đúng'); say(2, 'Đúng');
    expect(send()).toHaveProperty('disabled', true);
    say(3, 'Đúng');
    fireEvent.click(send());
    const hint = (await screen.findByTestId('recap-quiz-hint')).textContent;
    expect(hint).toContain('đúng 2 trên 4 ý');
    expect(document.body.textContent).not.toContain('Lí do');
    // chưa đổi gì thì không gửi lại được; đổi một ý là gửi được, ba ý kia còn nguyên
    expect(send()).toHaveProperty('disabled', true);
    say(0, 'Sai');
    fireEvent.click(send());
    await vi.waitFor(() => expect(screen.getByTestId('recap-quiz-hint').textContent).toContain('đúng 3 trên 4 ý'));
    expect(document.body.textContent).not.toContain('Lí do');
    say(2, 'Sai');
    fireEvent.click(send());
    expect((await screen.findByTestId('recap-quiz-key')).textContent).toContain('Đúng cả bốn ý');
    expect(sent.map((b) => b.choice)).toEqual([0b1111, 0b1110, 0b1010]);
    expect(screen.getAllByTestId('recap-tf-item')[2].textContent).toContain('Lí do ba');
    fireEvent.click(screen.getByTestId('recap-quiz-next'));
    const end = screen.getByTestId('recap-quiz-done').textContent;
    expect(end).toContain('lần đầu em xét đúng 2 trên 4 ý');
    expect(end).not.toContain('câu lựa chọn');
  });
});
