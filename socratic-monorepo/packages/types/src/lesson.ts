import {z} from 'zod';

const SubjectSchema = z.enum(['MATH', 'PHYSICS', 'CHEMISTRY', 'BIOLOGY']);

/** Public question: never carries an answer key (the server owns it). */
export const LessonQuestionSchema = z.object({
  id: z.string().min(1),
  scene_id: z.string().min(1),
  kind: z.enum(['COMPUTE', 'PREDICT', 'FIND_ERROR', 'EXPLAIN_BACK']),
  prompt: z.string().min(1),
  hint_count: z.literal(4),
}).strict();

export const LessonSceneSchema = z.object({
  id: z.string().min(1),
  title: z.string(),
  subject: SubjectSchema,
  latex: z.string(),
  concept: z.string(),
  questions: z.array(LessonQuestionSchema),
});

export const LessonPlanSchema = z.object({
  lesson_id: z.string().min(1),
  session_id: z.string(),
  title: z.string(),
  version: z.literal(1),
  scenes: z.array(LessonSceneSchema),
});

export const LessonTurnRequestSchema = z.object({
  lesson_id: z.string().min(1),
  scene_id: z.string().min(1),
  question_id: z.string().min(1),
  kind: z.enum(['ANSWER', 'HINT', 'CHAT']),
  message: z.string().max(400),
  request_id: z.string().min(1).max(80),
}).strict();

export const LessonTurnResultSchema = z.object({
  status: z.enum(['VERIFIED_CORRECT', 'VERIFIED_INCORRECT', 'UNVERIFIED', 'NONE']),
  points: z.union([z.literal(0), z.literal(20)]),
  tutor_text: z.string(),
  source: z.enum(['LLM', 'FALLBACK']),
  next_question_id: z.string().nullable(),
}).refine(r => r.status === 'VERIFIED_CORRECT' || r.points === 0);

/** What Teacher Board publishes for a class (PUT /api/v1/student/snapshot) and the board lesson is built from. */
export const ClassroomBoardSnapshotSchema = z.object({
  id: z.string().min(1).max(80),
  kind: z.enum(['BOARD', 'SLIDE', 'STUDENT_WORK']),
  title: z.string().max(200),
  subject: SubjectSchema,
  /** The section's key formula (LaTeX); empty when the section has none. */
  latex: z.string().max(400),
  templateId: z.string().max(80),
  note: z.string().max(700),
  parameters: z.record(z.string(), z.number()),
});

/** Nét viết tay thu gọn: mỗi nét là một dãy phẳng [x0, y0, x1, y1, …], khung w × h. */
export const InkPicSchema = z.object({
  w: z.number().positive().max(4000),
  h: z.number().positive().max(4000),
  p: z.array(z.array(z.number())).max(400),
});

/** Một phần thầy cô khoanh trọng tâm trên bảng, kèm kiến thức. */
export const LessonFocusSchema = z.object({
  id: z.string().min(1).max(80),
  /** ms từ đầu tiết */
  t: z.number().nonnegative(),
  title: z.string().max(200),
  text: z.string().max(600),
  latex: z.string().max(400),
  ink: InkPicSchema,
  /** mô hình trực quan đi kèm và công thức của nó */
  model: z.string().max(160).optional(),
  formula: z.string().max(400).optional(),
  points: z.array(z.string().max(500)).max(6),
});

/**
 * Câu hỏi của bài kiểm tra cuối tiết. `options` rỗng = câu tự nói bằng lời. Máy chủ giữ `answer`, `key`, `whys`, chỉ trả khi học sinh tự trả lời ĐÚNG;
 * trả lời sai thì nhận `hint`, `steps`, `theory`, `terms`, không bao giờ nhận kết quả.
 * `kind: 'tf'` = câu đúng/sai: `options` là các ý, `answer` là số nhị phân (bit thứ i bằng 1 khi ý thứ i đúng), `whys` là lí do của từng ý.
 */
export const ClassQuizQuestionSchema = z.object({
  id: z.string().min(1).max(40),
  q: z.string().min(1).max(500),
  kind: z.literal('tf').optional(),
  options: z.array(z.string().min(1).max(200)).max(5),
  answer: z.number().int().min(-1).max(15),
  whys: z.array(z.string().max(300)).max(4).optional(),
  /** lớp và chủ đề trong chương trình, cho thầy cô xem */
  topic: z.string().max(200).optional(),
  /** câu hỏi dẫn dắt khi trả lời sai lần đầu, không lộ đáp án */
  hint: z.string().max(400),
  /** ba câu hỏi dẫn dắt từng bước, đi sau `hint` */
  steps: z.array(z.string().max(300)).max(4).optional(),
  /** lý thuyết và công thức cần nhớ, mỗi phần tử một dòng */
  theory: z.array(z.string().max(400)).max(8).optional(),
  /** từng đại lượng trong công thức nghĩa là gì: "tên: lời giải thích" */
  terms: z.array(z.string().max(400)).max(6).optional(),
  /** mã mô hình 2D để em tự thử sau khi đã dự đoán (teacher-board `/xem?id=…&hoc=1&thu=1`) */
  sim: z.string().max(60).optional(),
  key: z.string().max(600),
  focusId: z.string().max(80).optional(),
});
export const ClassQuizSchema = z.object({
  minutes: z.number().int().min(5).max(10),
  questions: z.array(ClassQuizQuestionSchema).min(1).max(12),
});

export const ClassroomSnapshotSchema = z.object({
  sessionId: z.string().min(1).max(120),
  className: z.string().max(80),
  lessonTitle: z.string().max(200),
  updatedAt: z.string(),
  boardSnapshots: z.array(ClassroomBoardSnapshotSchema).max(40),
  studentWork: z.array(z.object({}).passthrough()),
  summary: z.string().max(500).optional(),
  keyPoints: z.array(z.string().max(240)).max(8).optional(),
  reviewQuestions: z.array(z.string().max(240)).max(8).optional(),
  focus: z.array(LessonFocusSchema).max(12).optional(),
  /** bản viết tay của từng lượt bảng (chụp trước mỗi lần lau) */
  boards: z.array(z.object({t: z.number().nonnegative(), ink: InkPicSchema})).max(10).optional(),
  quiz: ClassQuizSchema.optional(),
});

export type ClassroomBoardSnapshot = z.infer<typeof ClassroomBoardSnapshotSchema>;
export type ClassroomSnapshot = z.infer<typeof ClassroomSnapshotSchema>;
export type InkPic = z.infer<typeof InkPicSchema>;
export type LessonFocus = z.infer<typeof LessonFocusSchema>;
export type ClassQuizQuestion = z.infer<typeof ClassQuizQuestionSchema>;
export type ClassQuiz = z.infer<typeof ClassQuizSchema>;

export type LessonQuestion = z.infer<typeof LessonQuestionSchema>;
export type LessonScene = z.infer<typeof LessonSceneSchema>;
export type LessonPlan = z.infer<typeof LessonPlanSchema>;
export type LessonTurnRequest = z.infer<typeof LessonTurnRequestSchema>;
export type LessonTurnResult = z.infer<typeof LessonTurnResultSchema>;
