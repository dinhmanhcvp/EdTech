import React from 'react';
import {beforeEach, describe, expect, it, vi} from 'vitest';
import '@testing-library/jest-dom';
import {fireEvent, render, screen, waitFor} from '@testing-library/react';

const hub = vi.hoisted(() => ({createPlan: vi.fn(), plan: vi.fn(), planDocx: vi.fn(), linkClass: vi.fn()}));
vi.mock('../lib/hub', async () => ({...(await vi.importActual<typeof import('../lib/hub')>('../lib/hub')), hub}));
vi.mock('../components/Shell', () => ({useConsole: () => ({periods: [], classes: [], reload: () => {}})}));

import {PlanEditor} from '../components/PlanEditor';
import type {PlanBody} from '../lib/hub';

const initial: PlanBody = {title: 'Ném ngang', subject: 'PHYSICS', boardContext: '', sections: [{id: 's1', title: 'Khởi động', objective: 'Dự đoán', kcs: [], items: []}]};

beforeEach(() => vi.clearAllMocks());

describe('Giáo án theo mẫu 5512', () => {
  it('nhập lớp, năng lực, bốn bước tổ chức thực hiện; lưu gửi đủ, ô trống không gửi', async () => {
    hub.createPlan.mockImplementation(async (b: PlanBody) => ({id: 'p1', version: 1, body: b}));
    render(<PlanEditor planId={null} initial={initial} catalog={[]} classes={[]} onSaved={() => {}} />);
    fireEvent.change(screen.getByTestId('plan-grade'), {target: {value: '10'}});
    fireEvent.change(screen.getByTestId('plan-obj-competencies'), {target: {value: 'Giải quyết vấn đề'}});
    fireEvent.change(screen.getByTestId('section-step-assign'), {target: {value: 'GV chiếu câu hỏi'}});
    fireEvent.change(screen.getByTestId('section-product'), {target: {value: 'Câu trả lời có giải thích'}});
    fireEvent.click(screen.getByTestId('plan-save'));
    await waitFor(() => expect(hub.createPlan).toHaveBeenCalled());
    const b = hub.createPlan.mock.calls[0][0] as PlanBody;
    expect(b.grade).toBe('10');
    expect(b.objectives?.competencies).toBe('Giải quyết vấn đề');
    expect(b.sections[0].steps).toEqual({assign: 'GV chiếu câu hỏi', perform: '', report: '', conclude: ''});
    expect(b.sections[0].product).toBe('Câu trả lời có giải thích');
    expect(b.sections[0].content).toBeUndefined();
    expect(b.equipment).toBeUndefined();
    await waitFor(() => expect(screen.getByTestId('plan-docx')).not.toBeDisabled());
  });
});
