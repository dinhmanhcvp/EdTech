'use client';

import React, { useState, useEffect } from 'react';
import { SocraticCompanionSession } from '../components/companion/SocraticCompanionSession';
import { AfterSchoolTutor } from '../components/companion/AfterSchoolTutor';
import { TeacherHeatmap, StudentMastery } from '../components/dashboards/TeacherHeatmap';
import { ParentPulse } from '../components/dashboards/ParentPulse';
import { SmartNotesViewer } from '../components/dashboards/SmartNotesViewer';
import { HubHome } from '../components/hub/HubHome';
import { SgkLibrary } from '../components/sgk/SgkLibrary';
import { BarChart3, BookOpen, HeartHandshake, Compass, FileText, Sparkles, School } from 'lucide-react';
import { apiBase } from '../utils/apiBase';
import { loadStudent } from '../utils/hubApi';

type TabId = 'MY_CLASS' | 'SGK' | 'COMPANION' | 'AFTER_SCHOOL_TUTOR' | 'SMARTNOTES' | 'HEATMAP' | 'PARENTPULSE';

// Thanh trên chỉ giữ các khu của học sinh; "Phân tích lớp" (giáo viên) và "Báo cáo phụ huynh" vẫn mở được bằng ?tab=HEATMAP / ?tab=PARENTPULSE
// `short`: nhãn ở thanh tab dưới trên điện thoại (5 ô vừa màn 360 px)
const TABS: { id: TabId; testId: string; label: string; short: string; Icon: React.ComponentType<{ className?: string }>; hidden?: boolean }[] = [
  { id: 'MY_CLASS', testId: 'tab-my-class', label: 'Lớp của em', short: 'Lớp em', Icon: School },
  { id: 'SGK', testId: 'tab-sgk', label: 'Học theo SGK', short: 'SGK', Icon: BookOpen },
  { id: 'COMPANION', testId: 'tab-socratic-companion', label: 'Gia sư', short: 'Gia sư', Icon: Compass },
  { id: 'AFTER_SCHOOL_TUTOR', testId: 'tab-after-school-tutor', label: 'Tự học', short: 'Tự học', Icon: Sparkles },
  { id: 'SMARTNOTES', testId: 'tab-smart-notes', label: 'Vở ghi', short: 'Vở ghi', Icon: FileText },
  { id: 'HEATMAP', testId: 'tab-teacher-heatmap', label: 'Phân tích lớp', short: 'Lớp', Icon: BarChart3, hidden: true },
  { id: 'PARENTPULSE', testId: 'tab-parent-pulse', label: 'Báo cáo phụ huynh', short: 'Phụ huynh', Icon: HeartHandshake, hidden: true },
];

export default function StudentAppPage() {
  const [activeTab, setActiveTab] = useState<TabId>('SGK');
  const [totalEureka, setTotalEureka] = useState<number>(0);
  // ?problem=<id> mở thẳng một bài của gia sư 1:1 (VD bài cân bằng Fe + O2 không nằm trong danh sách chọn bài)
  const [problemParam, setProblemParam] = useState<string | null>(null);
  // thanh "Demo Director" (nút thao tác nhanh để quay video) chỉ hiện khi mở bằng ?demo=1
  const [demo, setDemo] = useState(false);
  const [curriculumLevel, setCurriculumLevel] = useState<'THPT_STANDARD' | 'OLYMPIAD_ADVANCED'>('THPT_STANDARD');
  const [inClass, setInClass] = useState(false);

  const defaultStudents: StudentMastery[] = [
    { name: 'Nguyễn Văn An', mathWave: 'green', physicsProjectile: 'green', chemRedox: 'red', bioStomata: 'amber', gritScore: 88 },
    { name: 'Trần Thị Mai', mathWave: 'green', physicsProjectile: 'amber', chemRedox: 'green', bioStomata: 'green', gritScore: 95 },
    { name: 'Lê Hoàng Nam', mathWave: 'amber', physicsProjectile: 'red', chemRedox: 'red', bioStomata: 'green', gritScore: 74 },
    { name: 'Phạm Minh Tuấn', mathWave: 'green', physicsProjectile: 'green', chemRedox: 'green', bioStomata: 'green', gritScore: 98 },
  ];

  const [students, setStudents] = useState<StudentMastery[]>(defaultStudents);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const tabParam = params.get('tab');
    if (tabParam && TABS.some((t) => t.id === tabParam)) {
      setActiveTab(tabParam as TabId);
    }
    const problem = params.get('problem');
    setProblemParam(problem);
    if (problem && !tabParam) setActiveTab('COMPANION');
    // em đã đăng nhập mã học sinh: mở thẳng "Lớp của em" (bài cần làm, kết quả mới) thay vì thư viện SGK
    else if (!tabParam && loadStudent()) setActiveTab('MY_CLASS');
    setInClass(!!loadStudent());
    setDemo(params.get('demo') === '1');
  }, []);

  useEffect(() => {
    const fetchHeatmap = async () => {
      try {
        let res: Response | null = null;
        try {
          res = await fetch('/api/v1/heatmap');
        } catch {
          res = await fetch(`${apiBase()}/api/v1/heatmap`);
        }
        if (res && res.ok) {
          const data = await res.json();
          if (data.students && Array.isArray(data.students)) {
            const mapped: StudentMastery[] = data.students.map((s: any) => ({
              name: s.name,
              mathWave: s.steps?.[0] === 'passed' ? 'green' : 'amber',
              physicsProjectile: s.steps?.[1] === 'passed' ? 'green' : 'red',
              chemRedox: s.status === 'STUCK' ? 'red' : 'green',
              bioStomata: s.steps?.[3] === 'passed' ? 'green' : 'amber',
              gritScore: s.status === 'MASTERED' ? 95 : 88,
            }));
            if (mapped.length > 0) setStudents(mapped);
          }
        }
      } catch {
        // Fallback to default students
      }
    };
    fetchHeatmap();
  }, []);

  const level = (id: 'THPT_STANDARD' | 'OLYMPIAD_ADVANCED', label: string, testId: string) => (
    <button
      type="button"
      data-testid={testId}
      aria-pressed={curriculumLevel === id}
      onClick={() => setCurriculumLevel(id)}
      className="px-2.5 py-1 rounded-md text-xs transition cursor-pointer text-mute hover:text-ink aria-[pressed=true]:bg-white aria-[pressed=true]:text-ink aria-[pressed=true]:font-semibold aria-[pressed=true]:shadow-card"
    >
      {label}
    </button>
  );

  return (
    <main className="min-h-screen bg-paper text-ink flex flex-col antialiased font-sans">
      <header className="border-b border-rule bg-paper/90 backdrop-blur-md sticky top-0 z-50">
        <div className="mx-auto max-w-[1500px] px-3 sm:px-4 flex items-center gap-3 sm:gap-5">
          <span className="font-serif text-lg font-semibold tracking-[.18em] text-brand-600 py-2.5">AXIOMA</span>
          <nav aria-label="Các khu học" className="hidden sm:flex flex-1 gap-0.5 overflow-x-auto self-stretch">
            {TABS.filter((t) => !t.hidden || t.id === activeTab).map(({ id, testId, label, Icon }) => (
              <button
                key={id}
                data-testid={testId}
                aria-current={activeTab === id ? 'page' : undefined}
                onClick={() => setActiveTab(id)}
                className="shrink-0 flex items-center gap-1.5 px-3 text-sm border-b-2 border-transparent text-mute hover:text-ink transition cursor-pointer aria-[current=page]:border-ink aria-[current=page]:text-ink aria-[current=page]:font-semibold"
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{label}</span>
              </button>
            ))}
          </nav>
          <span className="flex-1 sm:hidden" />
          <span data-testid="header-eureka" title="Hạt Eureka đã nhận" className="shrink-0 font-mono text-xs text-hint-fg flex items-center gap-1">
            <Sparkles className="w-3 h-3" />
            {totalEureka}
          </span>
        </div>
      </header>

      {/* Điện thoại: thanh tab dưới, ngón cái với tới (nút trên cùng của trang vẫn là thanh tiêu đề) */}
      <nav aria-label="Các khu học (điện thoại)" className="sm:hidden fixed bottom-0 inset-x-0 z-50 border-t border-rule bg-paper/95 backdrop-blur-md pb-[env(safe-area-inset-bottom)]">
        <div className="grid grid-cols-5">
          {TABS.filter((t) => !t.hidden).map(({ id, testId, short, Icon }) => (
            <button
              key={id}
              data-testid={`m${testId}`}
              aria-current={activeTab === id ? 'page' : undefined}
              onClick={() => setActiveTab(id)}
              className="flex flex-col items-center gap-0.5 py-2 text-xs text-mute aria-[current=page]:text-ink aria-[current=page]:font-semibold"
            >
              <Icon className="w-5 h-5" />
              <span>{short}</span>
            </button>
          ))}
        </div>
      </nav>

      <div className="flex-1 w-full dot-canvas pb-20 sm:pb-0">
        <div className="mx-auto max-w-[1500px] p-3 sm:p-5 flex flex-col items-center">
          {inClass && (activeTab === 'COMPANION' || activeTab === 'AFTER_SCHOOL_TUTOR' || activeTab === 'SMARTNOTES') && (
            <p data-testid="sample-note" className="w-full max-w-3xl mb-2 rounded-lg border border-rule bg-white px-3 py-2 text-sm text-stone-700">
              <b>Bài mẫu</b> để em tự khám phá, không phải bài thầy cô giao và không tính điểm. Bài cần làm và phần luyện theo chỗ em còn yếu ở{' '}
              <button onClick={() => setActiveTab('MY_CLASS')} className="font-semibold underline">Lớp của em</button>.
            </p>
          )}
          {(activeTab === 'COMPANION' || activeTab === 'AFTER_SCHOOL_TUTOR') && (
            <div className="w-full flex justify-end mb-2">
              <div className="flex items-center bg-sunk p-0.5 rounded-lg border border-rule" data-testid="student-curriculum-toggle">
                {level('THPT_STANDARD', 'Chuẩn THPT', 'btn-student-mode-standard')}
                {level('OLYMPIAD_ADVANCED', 'Chuyên sâu', 'btn-student-mode-olympiad')}
              </div>
            </div>
          )}

          {activeTab === 'MY_CLASS' && <HubHome />}

          {activeTab === 'SGK' && <SgkLibrary />}

          {activeTab === 'COMPANION' && (
            <div className="w-full flex justify-center">
              <SocraticCompanionSession
                key={problemParam ?? 'default'}
                initialProblemId={problemParam ?? undefined}
                onSessionComplete={(pts) => setTotalEureka(pts)}
                curriculumLevel={curriculumLevel}
                showDirector={demo}
              />
            </div>
          )}

          {activeTab === 'AFTER_SCHOOL_TUTOR' && (
            <div className="w-full flex justify-center">
              <AfterSchoolTutor curriculumLevel={curriculumLevel} onEurekaEarned={(pts) => setTotalEureka((prev) => prev + pts)} />
            </div>
          )}

          {activeTab === 'SMARTNOTES' && (
            <div className="w-full flex justify-center">
              <SmartNotesViewer />
            </div>
          )}

          {activeTab === 'HEATMAP' && (
            <div className="w-full max-w-4xl">
              {/* tên, số học sinh, tỉ lệ ở đây là dữ liệu minh họa cố định: phải nói rõ, không để ai tưởng là lớp thật */}
              <p data-testid="heatmap-sample-note" className="mb-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                <b>Dữ liệu minh họa</b>, không phải lớp thật: tên và tỉ lệ dưới đây là ví dụ. Phân tích lớp thật (theo bài nộp) ở trang quản lý của giáo viên → Bàn làm việc.
              </p>
              <TeacherHeatmap students={students} />
            </div>
          )}

          {activeTab === 'PARENTPULSE' && (
            <div className="w-full flex justify-center">
              <ParentPulse
                studentName="Nguyễn Văn An"
                gritScore={88}
                narrativeText="Hôm nay An đã kiên trì thử 4 lần để cân bằng phản ứng oxi hóa Sắt (Fe + O2 -> Fe2O3) và vượt qua cổng giải thích bản chất bảo toàn nguyên tử!"
                conversationStarters={[
                  'Hôm nay con đã khám phá ra quy luật nào để cân bằng số nguyên tử Oxygen?',
                  'Tại sao tổng khối lượng trước và sau phản ứng của gỉ sắt lại không thay đổi?',
                  'Cảm giác của con khi nghe thấy tiếng bíp +50 Hạt Eureka thế nào?',
                ]}
              />
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
