import {z} from 'zod';

/**
 * Học sinh tự luyện theo điểm yếu (GET/POST /api/v1/hub/me/practice…, máy chủ: services/ai-engine/hub/practice.py).
 * Câu chưa xong KHÔNG có `key`; câu trong đề kiểm tra / lượt giao đang mở của thầy cô không bao giờ được đưa vào luyện.
 */
export const PracticeItemSchema = z.object({
  itemId: z.string(), type: z.enum(['choice', 'truefalse', 'short']), text: z.string(), options: z.array(z.string()).nullable().optional(),
  level: z.enum(['nb', 'th', 'vd']).nullable().optional(), kcLabel: z.string(), source: z.enum(['bank', 'ai']),
  attempts: z.number(), score: z.number().nullable(), done: z.boolean(), round: z.number(), attemptsLeft: z.number(),
  /** chỉ có khi `done` (đã đúng hoặc hết lượt) */
  key: z.string().optional(),
  /** chỉ có trong kết quả trả lời */
  correct: z.boolean().optional(), reviewInDays: z.number().nullable().optional(),
});

export const PracticeOverviewSchema = z.object({
  weak: z.array(z.object({kcId: z.string(), label: z.string(), mastery: z.number(), fresh: z.number().optional()})),
  /** chủ đề các tiết vừa học của lớp (gói tiết trên bảng): phần còn yếu / chưa có dữ liệu trước, phần đã chắc không gợi ý lại */
  classFocus: z.array(z.object({kcId: z.string(), label: z.string(), periodTitle: z.string(), at: z.number(), mastery: z.number().nullable(), fromPlan: z.boolean()})).optional(),
  due: z.number(), dueKcs: z.array(z.string()), current: z.array(PracticeItemSchema),
  recent: z.array(z.object({sessionId: z.string(), kcLabel: z.string(), at: z.number(), total: z.number(), firstTry: z.number()})),
  lessons: z.array(z.object({lessonId: z.string(), title: z.string(), grade: z.string(), chapter: z.string()})),
  subject: z.enum(['MATH', 'PHYSICS', 'CHEMISTRY', 'BIOLOGY']).nullable(), grade: z.string(),
});

export const PracticeSessionSchema = z.object({
  sessionId: z.string().nullable(), kcId: z.string(), kcLabel: z.string(), note: z.string().nullable(), questions: z.array(PracticeItemSchema),
});

export type PracticeItem = z.infer<typeof PracticeItemSchema>;
export type PracticeOverview = z.infer<typeof PracticeOverviewSchema>;
export type PracticeSession = z.infer<typeof PracticeSessionSchema>;
