'use client';

import React, { useState, useEffect } from 'react';
import { SmartboardCanvas, OPEN_RECAP_QR } from '../components/canvas/SmartboardCanvas';
import { EngineHealthRail } from '../components/common/EngineHealthRail';
import { SimulationBlueprint, CurriculumLevel } from '@socratic/types';
import { Sparkles, QrCode, ExternalLink, Maximize2, Minimize2, Monitor, ChevronDown, ChevronUp } from 'lucide-react';
import { studentAppUrl } from '../utils/apiBase';
import { consoleBase } from '../utils/boardSession';
import { TeacherCodeGate } from '../components/common/TeacherCodeGate';
import { loadUserModels } from '../utils/userModels/remote';
import { installChalkFrame, loadChalkFrame, saveChalkFrame } from '../utils/chalkFrame';

/** Bảng thường / Khung cảm ứng: cùng một bảng, tab Khung bật chế độ bảng phấn và tự trực quan khi dừng tay. */
function FrameTabs({ frame, onFrame }: { frame: boolean; onFrame: (on: boolean) => void }) {
  const tab = (on: boolean, label: string, title: string) => (
    <button
      type="button"
      aria-pressed={frame === on}
      data-testid={on ? 'tab-khung' : 'tab-bang'}
      onClick={() => onFrame(on)}
      title={title}
      className={`px-3 py-1 rounded-full text-xs font-semibold transition ${frame === on ? 'bg-stone-900 text-white' : 'text-stone-600 hover:text-stone-900'}`}
    >
      {label}
    </button>
  );
  return (
    <div data-chalk-tab="" className="flex items-center gap-0.5 rounded-full bg-stone-100 p-0.5">
      {tab(false, 'Bảng', 'Bảng tương tác thường')}
      {tab(true, 'Khung', 'Khung cảm ứng: vẽ, viết xong là tự trực quan, chạm vào nửa bảng của mô hình là cầm vật')}
      {frame && (
        <a href="/khung" data-testid="link-can-khung" title="Hiệu chỉnh 4 góc và cỡ vết phấn, vết tay" className="px-2 py-1 text-xs text-stone-600 underline hover:text-stone-900">
          Cân khung
        </a>
      )}
    </div>
  );
}

function UnifiedPlatformPage({ frame, onFrame }: { frame: boolean; onFrame: (on: boolean) => void }) {

  const [activeMode, setActiveMode] = useState<'BOARD' | 'SOCRATIC' | 'ANALYTICS'>('BOARD');
  const [curriculumLevel, setCurriculumLevel] = useState<CurriculumLevel>('THPT_STANDARD');
  const [selectedDemoBlueprint, setSelectedDemoBlueprint] = useState<SimulationBlueprint | null>(null);
  const [lessonExportNotice, setLessonExportNotice] = useState<string | null>(null);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [isHeaderExpanded, setIsHeaderExpanded] = useState<boolean>(false);

  // mô hình đã duyệt ở hub vào định tuyến của bảng (lỗi mạng: bỏ qua)
  useEffect(() => {
    void loadUserModels();
  }, []);

  useEffect(() => {

    const handleFsChange = () => {
      if (typeof document !== 'undefined') {
        setIsFullscreen(Boolean(document.fullscreenElement));
      }
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  const toggleFullscreen = () => {
    if (typeof document === 'undefined') return;
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  };

  const handleExitToNative = () => {
    if (typeof document !== 'undefined' && document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
    setLessonExportNotice('Đã thu nhỏ / chuyển về chế độ cửa sổ: Bạn có thể chọn PowerPoint, Bảng mặc định hoặc Menu hệ thống ở thanh tác vụ bên dưới / mép màn hình.');
    setTimeout(() => {
      setLessonExportNotice(null);
    }, 6000);
  };

  // Editorial 1-Tap QR Smart Notes Modal (Apple-Keynote Showcase)

  // Read Gemini Vision key from environment if provided, or rely on backend env
  useEffect(() => {
    // Chỉ để tiện phát triển cục bộ: biến NEXT_PUBLIC_* bị nhúng vào mã gửi cho mọi người dùng nên KHÔNG dùng ở bản công khai
    if (typeof window !== 'undefined' && process.env.NODE_ENV !== 'production' && process.env.NEXT_PUBLIC_GEMINI_API_KEY) {
      localStorage.setItem('gemini_api_key', process.env.NEXT_PUBLIC_GEMINI_API_KEY);
    }
  }, []);


  const demoBlueprints: Record<string, SimulationBlueprint> = {
    PHYS_RLC_PHASOR: {
      engine: 'PHYSICS',
      templateId: 'PHYS_RLC_PHASOR',
      recognizedLatex: 'u = U_0\\cos(\\omega t + \\varphi), \\quad \\text{Mạch RLC nối tiếp}',
      ocrAlternatives: ['u = U_0 cos(omega*t)', 'i = I_0 cos(omega*t - phi)'],
      parameters: [
        { key: 'R', label: 'Điện trở (R)', unit: 'Ω', defaultValue: 50.0, min: 10.0, max: 200.0, step: 10.0 },
        { key: 'L', label: 'Độ tự cảm (L)', unit: 'H', defaultValue: 0.5, min: 0.1, max: 2.0, step: 0.1 },
        { key: 'C', label: 'Điện dung (C)', unit: 'μF', defaultValue: 50.0, min: 10.0, max: 200.0, step: 10.0 },
        { key: 'omega', label: 'Tần số góc (ω)', unit: 'rad/s', defaultValue: 200.0, min: 50.0, max: 500.0, step: 10.0 },
        { key: 'U', label: 'Điện áp (U)', unit: 'V', defaultValue: 120.0, min: 20.0, max: 240.0, step: 10.0 },
      ],
      socraticQuestion: 'Khi điều chỉnh tần số góc ω tiến dần về giá trị cộng hưởng ω₀ = 1/√(LC), góc lệch pha φ giữa u và i sẽ biến đổi thế nào và vì sao công suất mạch đạt cực đại?',
      curriculumLevel: 'OLYMPIAD_ADVANCED',
    },
    PHYS_PROJECTILE: {
      engine: 'PHYSICS',
      templateId: 'PHYS_PROJECTILE',
      recognizedLatex: 'v_0 = 22\\text{ m/s}, \\alpha = 45^\\circ',
      ocrAlternatives: ['v_0 = 22 m/s, alpha = 45°', 'v_0 = 25 m/s, alpha = 30°'],
      parameters: [
        { key: 'v0', label: 'Vận tốc đầu (v₀)', unit: 'm/s', defaultValue: 22.0, min: 5.0, max: 50.0, step: 1.0 },
        { key: 'alpha', label: 'Góc ném (α)', unit: 'độ', defaultValue: 45.0, min: 15.0, max: 85.0, step: 5.0 },
        { key: 'g', label: 'Gia tốc g', unit: 'm/s²', defaultValue: 9.8, min: 1.6, max: 25.0, step: 0.1 },
      ],
      socraticQuestion: 'Tại sao với cùng vận tốc đầu v₀, góc ném 45° lại cho tầm xa cực đại trên mặt đất bằng phẳng?',
    },
    PHYS_INCLINED: {
      engine: 'PHYSICS',
      templateId: 'PHYS_INCLINED',
      // Không ghi sin/cos ở đây: SimulationWidget sẽ tưởng là sóng điều hòa và thay mất thanh trượt α, μ, m.
      recognizedLatex: '\\mu = 0{,}2,\\ \\alpha = 30^\\circ \\quad \\text{Mặt phẳng nghiêng có ma sát}',
      ocrAlternatives: ['mu = 0.2, alpha = 30°', 'mu = 0.3, alpha = 30°'],
      parameters: [
        { key: 'alpha', label: 'Góc nghiêng (α)', unit: 'độ', defaultValue: 30.0, min: 5.0, max: 80.0, step: 1.0 },
        { key: 'mu', label: 'Hệ số ma sát (μ)', unit: '', defaultValue: 0.2, min: 0.0, max: 1.0, step: 0.05 },
        { key: 'm', label: 'Khối lượng (m)', unit: 'kg', defaultValue: 2.0, min: 0.5, max: 10.0, step: 0.5 },
      ],
      socraticQuestion: 'Khi tăng dần góc nghiêng α, đến giá trị nào thì vật bắt đầu trượt? Điều kiện biên đó phụ thuộc vào khối lượng m hay không?',
    },
    MATH_TRIG_WAVE: {
      engine: 'MATH',
      templateId: 'MATH_TRIG_WAVE',
      recognizedLatex: 'y = 2\\sin(3x + 0)',
      ocrAlternatives: ['y = 2sin(3x)', 'y = 2cos(3x)'],
      parameters: [
        { key: 'A', label: 'Biên độ (A)', unit: 'cm', defaultValue: 2.0, min: 0.5, max: 5.0, step: 0.5 },
        { key: 'omega', label: 'Tần số góc (ω)', unit: 'rad/s', defaultValue: 3.0, min: 1.0, max: 10.0, step: 1.0 },
        { key: 'phi', label: 'Pha ban đầu (φ)', unit: 'rad', defaultValue: 0.0, min: -3.14, max: 3.14, step: 0.1 },
      ],
      socraticQuestion: 'Nếu giữ nguyên biên độ A = 2 nhưng tăng tần số góc ω lên gấp đôi, đồ thị hình sin sẽ bị nén lại hay giãn ra theo trục hoành?',
    },
    CHEM_EQUILIBRIUM_TITRATION: {
      engine: 'CHEMISTRY',
      templateId: 'CHEM_EQUILIBRIUM_TITRATION',
      recognizedLatex: '\\text{C}_6\\text{H}_6 \\quad \\text{Vòng Benzene 3D & Động học Arrhenius}',
      ocrAlternatives: ['C6H6 Benzene', 'NH3 Ammonia'],
      parameters: [
        { key: 'T', label: 'Nhiệt độ (T)', unit: 'K', defaultValue: 350.0, min: 250.0, max: 500.0, step: 10.0 },
        { key: 'Ea', label: 'Năng lượng hoạt hóa (Ea)', unit: 'kJ/mol', defaultValue: 45.0, min: 15.0, max: 90.0, step: 5.0 },
      ],
      socraticQuestion: 'Khi thêm chất xúc tác, đỉnh rào cản năng lượng hoạt hóa Ea giảm xuống, tốc độ phản ứng hai chiều biến đổi như thế nào?',
      curriculumLevel: 'OLYMPIAD_ADVANCED',
    },
    CHEM_BALANCE_SCALE: {
      engine: 'CHEMISTRY',
      templateId: 'CHEM_BALANCE_SCALE',
      recognizedLatex: '4\\text{Fe} + 3\\text{O}_2 \\rightarrow 2\\text{Fe}_2\\text{O}_3',
      ocrAlternatives: ['4Fe + 3O_2 \\rightarrow 2Fe_2O_3', 'Fe_2O_3 + 3CO \\rightarrow 2Fe + 3CO_2'],
      parameters: [
        { key: 'c1', label: 'Hệ số Fe', unit: '', defaultValue: 4.0, min: 1.0, max: 6.0, step: 1.0 },
        { key: 'c2', label: 'Hệ số O₂', unit: '', defaultValue: 3.0, min: 1.0, max: 6.0, step: 1.0 },
        { key: 'c3', label: 'Hệ số Fe₂O₃', unit: '', defaultValue: 2.0, min: 1.0, max: 4.0, step: 1.0 },
      ],
      socraticQuestion: 'Chiếc cân đang lệch về phía nào? Em cần chọn bội chung nhỏ nhất là mấy để số Oxygen hai vế thăng bằng?',
    },
    BIO_PHOTOSYNTHESIS: {
      engine: 'BIOLOGY',
      templateId: 'BIO_PHOTOSYNTHESIS',
      recognizedLatex: '\\text{ADN Double Helix 3D & Quang hợp: } Rate = f(T, I)',
      ocrAlternatives: ['DNA Replication Fork', 'Stomata Guard Cells'],
      parameters: [
        { key: 'temperature', label: 'Nhiệt độ (T)', unit: '°C', defaultValue: 25.0, min: 0.0, max: 60.0, step: 5.0 },
        { key: 'helicaseProgress', label: 'Tiến trình Helicase tách mạch', unit: '%', defaultValue: 40.0, min: 0.0, max: 100.0, step: 5.0 },
      ],
      socraticQuestion: 'Tại sao khi nhiệt độ vượt quá 45°C, cường độ quang hợp lại giảm dốc đứng và khí khổng buộc phải khép chặt?',
    },
  };

  // "Xuất bài giảng": mở hộp QR THẬT của bảng (đóng gói đúng nội dung trên bảng → mã /r/<mã> ở ứng dụng học sinh).
  // Trước đây là hộp QR vẽ tay, link không tồn tại và "35 học sinh 12A1" bịa sẵn.
  const handleOpenSmartNotesModal = () => {
    setActiveMode('BOARD');
    window.dispatchEvent(new CustomEvent(OPEN_RECAP_QR));
  };

  // Global Presenter Hotkeys (1, 2, 3, 4, R, V)
  // (Đã bỏ phím tắt toàn trang 1–4 / R / V: "R"/"V" bấm nhầm trên bảng là bảng bị thay bằng màn hình gia sư demo.)

  return (
    <main className="w-screen h-screen overflow-hidden bg-[#F8F7F4] text-[#18181B] flex flex-col select-none font-sans relative">
      <EngineHealthRail />
      {/* 1. SMARTBOARD COLLAPSED FLOATING PILL (Chế độ thu gọn tối giản chuẩn bảng thông minh) */}
      {!isHeaderExpanded && (
        <div data-board-chrome="" className="absolute top-2.5 right-4 z-50 flex items-center gap-1.5 bg-white/85 hover:bg-white/95 backdrop-blur-md border border-stone-200/90 shadow-sm rounded-full px-2.5 py-1 transition-all select-none">
          <span className="font-mono text-[10px] tracking-wider text-stone-700 font-bold hidden sm:inline px-1">
            SOCRATIC BOARD
          </span>
          <FrameTabs frame={frame} onFrame={onFrame} />
          <div className="h-3.5 w-px bg-stone-300 hidden sm:block" />
          <button
            type="button"
            data-testid="btn-toggle-fullscreen-collapsed"
            onClick={toggleFullscreen}
            className="p-1 rounded-full hover:bg-stone-100 text-stone-600 transition"
            title={isFullscreen ? 'Thu nhỏ cửa sổ' : 'Toàn màn hình'}
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            data-testid="btn-native-board-switch-collapsed"
            onClick={handleExitToNative}
            className="px-2 py-0.5 rounded-full bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 text-[11px] font-semibold flex items-center gap-1 transition"
            title="Chuyển sang PowerPoint hoặc Bảng mặc định của trường"
          >
            <Monitor className="w-3 h-3 text-amber-700" />
            <span className="hidden md:inline">Tác vụ gốc</span>
          </button>
          <button
            type="button"
            data-testid="btn-expand-header"
            onClick={() => setIsHeaderExpanded(true)}
            className="px-2 py-0.5 rounded-full bg-stone-100 hover:bg-stone-200 text-stone-700 text-[11px] font-semibold flex items-center gap-0.5 transition"
            title="Mở rộng menu cài đặt chi tiết"
          >
            <span>Menu</span>
            <ChevronDown className="w-3.5 h-3.5 text-stone-500" />
          </button>
        </div>
      )}

      {/* 2. FULL TOP COMMAND HEADER (Chỉ hiện khi nhấn Menu mở rộng) */}
      {isHeaderExpanded && (
        <header className="h-10 border-b border-[#E6E4DD] bg-white/95 backdrop-blur-md px-4 flex items-center justify-between shrink-0 z-50 transition-all">
          {/* Left: Minimal Wordmark & Lesson Title */}
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs tracking-widest text-stone-900 font-bold">
              SOCRATIC VISION BOARD
            </span>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200 font-semibold hidden md:inline-flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-blue-600" />
              Tính năng 1: Bảng Tương Tác Trên Lớp
            </span>
          </div>

          {/* Center: Unified Mode Switcher (Segmented Control) */}
          <div className="flex items-center bg-[#F2F0EA] border border-[#E6E4DD] p-1 rounded-xl">
            <button
              type="button"
              data-testid="mode-tab-board"
              onClick={() => setActiveMode('BOARD')}
              className={`px-3 py-1 rounded-lg text-xs transition cursor-pointer font-medium ${
                activeMode === 'BOARD'
                  ? 'bg-white text-stone-900 font-semibold shadow-xs'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              01. Bảng Tương Tác Trên Lớp (Màn hình 86")
            </button>
            <a
              href={studentAppUrl('?tab=COMPANION')}
              target="_blank"
              rel="noreferrer"
              data-testid="mode-tab-socratic"
              className="px-2.5 py-1 rounded-lg text-xs transition cursor-pointer font-medium text-stone-600 hover:text-purple-700 flex items-center gap-1.5"
              title="Mở Gia sư Socratic 1:1 trên nền tảng sau giờ học (Tính năng 2)"
            >
              <span>02. Gia Sư Socratic 1:1</span>
              <span className="text-[9px] bg-purple-100 text-purple-700 px-1.5 py-0.5 rounded font-mono font-semibold">Tính năng 2</span>
              <ExternalLink className="w-3 h-3 text-purple-500" />
            </a>
            {/* Phân tích lớp THẬT ở trang quản lý (/desk: lớp, bài đang nhận, kiến thức yếu theo bài nộp). Trước đây mở ma trận mẫu
                trong ứng dụng học sinh: tên học sinh, "40 học sinh", "72% kẹt" đều bịa sẵn, trông như số liệu của lớp mình. */}
            <a
              href="#"
              onClick={(e) => {
                e.preventDefault();
                window.open(`${consoleBase()}/desk`, '_blank', 'noopener');
              }}
              data-testid="mode-tab-analytics"
              className="px-2.5 py-1 rounded-lg text-xs transition cursor-pointer font-medium text-stone-600 hover:text-emerald-700 flex items-center gap-1.5"
              title="Mở bàn làm việc ở trang quản lý: bài đang nhận, kiến thức lớp còn yếu (theo bài nộp thật)"
            >
              <span>03. Phân tích lớp</span>
              <span className="text-[9px] bg-emerald-100 text-emerald-700 px-1.5 py-0.5 rounded font-mono font-semibold">Trang quản lý</span>
              <ExternalLink className="w-3 h-3 text-emerald-500" />
            </a>
          </div>

          {/* Right: Curriculum Depth Toggle, AI Settings & Export Action */}
          <div className="flex items-center gap-2">
            <FrameTabs frame={frame} onFrame={onFrame} />
            {/* Curriculum Depth Segmented Toggle */}
            <div
              className="flex items-center bg-[#F2F0EA] border border-[#E6E4DD] p-1 rounded-xl"
              data-testid="curriculum-mode-toggle"
            >
              <button
                type="button"
                data-testid="btn-mode-standard"
                onClick={() => setCurriculumLevel('THPT_STANDARD')}
                className={`px-2.5 py-1 rounded-lg text-xs transition cursor-pointer font-medium ${
                  curriculumLevel === 'THPT_STANDARD'
                    ? 'bg-white text-stone-900 font-semibold shadow-xs'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                Chuẩn THPT
              </button>
              <button
                type="button"
                data-testid="btn-mode-olympiad"
                onClick={() => setCurriculumLevel('OLYMPIAD_ADVANCED')}
                className={`px-2.5 py-1 rounded-lg text-xs transition cursor-pointer font-medium ${
                  curriculumLevel === 'OLYMPIAD_ADVANCED'
                    ? 'bg-white text-blue-700 font-semibold shadow-xs'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                Chuyên / HSG
              </button>
            </div>

            {/* Export Lecture & 1-Tap QR Smart Notes Modal Button */}
            <button
              type="button"
              data-testid="btn-export-smart-notes-modal"
              onClick={handleOpenSmartNotesModal}
              title="Đóng gói nội dung trên bảng thành mã QR cho học sinh xem lại"
              className="text-xs border border-[#DCD9D0] bg-white hover:bg-stone-50 px-2.5 py-1.5 rounded-lg text-stone-800 font-semibold shadow-xs transition cursor-pointer flex items-center gap-1.5"
            >
              <QrCode className="w-3.5 h-3.5 text-emerald-600" />
              <span className="hidden 2xl:inline">QR xem lại tiết</span>
            </button>

            {/* Bridge to Feature 2: After-School AI Tutor */}
            <button
              type="button"
              data-testid="btn-open-feature-2-companion"
              onClick={() => {
                if (typeof window !== 'undefined') {
                  window.open(studentAppUrl(), '_blank');
                }
              }}
              className="text-xs border border-purple-200 bg-purple-50 hover:bg-purple-100 px-2.5 py-1.5 rounded-lg text-purple-800 font-semibold shadow-xs transition cursor-pointer flex items-center gap-1.5"
              title="Mở Nền tảng Gia sư AI Socratic sau giờ học"
            >
              <Sparkles className="w-3.5 h-3.5 text-purple-600" />
              <span className="hidden xl:inline">Tính năng 2: Gia sư AI</span>
              <ExternalLink className="w-3 h-3 text-purple-500" />
            </button>

            {/* Smartboard Display Mode & Escape Control */}
            <button
              type="button"
              data-testid="btn-toggle-fullscreen"
              onClick={toggleFullscreen}
              className="text-xs border border-stone-300 bg-white hover:bg-stone-50 px-2 py-1.5 rounded-lg text-stone-700 font-medium shadow-xs transition cursor-pointer flex items-center gap-1"
              title={isFullscreen ? 'Thu nhỏ cửa sổ' : 'Phóng to toàn màn hình'}
            >
              {isFullscreen ? <Minimize2 className="w-3.5 h-3.5 text-stone-600" /> : <Maximize2 className="w-3.5 h-3.5 text-stone-600" />}
            </button>

            {/* Switch to Native Board Tasks */}
            <button
              type="button"
              data-testid="btn-native-board-switch"
              onClick={handleExitToNative}
              className="text-xs border border-amber-300 bg-amber-50 hover:bg-amber-100 px-2.5 py-1.5 rounded-lg text-amber-900 font-semibold shadow-xs transition cursor-pointer flex items-center gap-1"
              title="Chuyển nhanh sang PowerPoint, Bảng vẽ gốc hoặc giao diện Android của bảng"
            >
              <Monitor className="w-3.5 h-3.5 text-amber-700" />
              <span className="hidden xl:inline">Về tác vụ gốc</span>
            </button>

            {/* Collapse Header Button */}
            <button
              type="button"
              data-testid="btn-collapse-header"
              onClick={() => setIsHeaderExpanded(false)}
              className="text-xs border border-stone-300 bg-stone-100 hover:bg-stone-200 px-2.5 py-1.5 rounded-lg text-stone-700 font-semibold shadow-xs transition cursor-pointer flex items-center gap-1"
              title="Thu gọn thanh điều khiển để có 100% diện tích mặt bảng"
            >
              <ChevronUp className="w-3.5 h-3.5 text-stone-600" />
              <span>Thu gọn</span>
            </button>
          </div>
        </header>
      )}

      {/* Export Toast Notice */}
      {lessonExportNotice && (
        <div className="bg-[#ECFDF5] border-b border-[#A7F3D0] px-4 py-1.5 text-xs font-mono text-[#065F46] flex items-center justify-between z-40">
          <span>{lessonExportNotice}</span>
          <button
            onClick={() => setLessonExportNotice(null)}
            className="text-emerald-700 hover:text-emerald-900 font-mono"
          >
            ✕
          </button>
        </div>
      )}

      {/* 3. UNIFIED WORKSPACE VIEW AREA (100% height khi thu gọn thanh điều khiển) */}
      <div className={`flex-1 relative ${activeMode === 'BOARD' ? 'overflow-hidden' : 'overflow-y-auto'} ${isHeaderExpanded ? 'h-[calc(100vh-40px)]' : 'h-screen'}`}>

        {/* MODE 01: Interactive Board & Precision Lab Studio */}
        <div className={`w-full min-h-full ${activeMode === 'BOARD' ? 'block' : 'hidden'}`}>
          <SmartboardCanvas
            initialBlueprint={selectedDemoBlueprint}
            apiEndpoint="/api/v1/canvas/compile-lasso"
            frameMode={frame}
          />
        </div>

        {/* Chế độ "Gia sư 1:1" và "Phân tích lớp" cũ (demo tĩnh, dữ liệu bịa) không còn render trong bảng: Menu mở bản thật
            ở ứng dụng học sinh (gia sư) và trang quản lý (phân tích lớp). Hai component vẫn giữ trong components/modes. */}
      </div>

    </main>
  );
}

// Vào bảng phải nhập mã giáo viên (utils/teacherAccess.ts)
export default function BoardPage() {
  // khung cảm ứng trên bảng phấn (bật ở tab Khung hoặc ở /khung): bọc cả màn mã giáo viên, vì khung lắp xoay thì chạm số cũng phải qua hiệu chỉnh 4 góc
  const [frame, setFrame] = useState(false);
  useEffect(() => setFrame(loadChalkFrame().on), []);
  useEffect(() => (frame ? installChalkFrame(loadChalkFrame()) : undefined), [frame]);
  const onFrame = (on: boolean) => {
    saveChalkFrame({ ...loadChalkFrame(), on });
    setFrame(on);
  };
  return (
    <TeacherCodeGate>
      <UnifiedPlatformPage frame={frame} onFrame={onFrame} />
    </TeacherCodeGate>
  );
}
