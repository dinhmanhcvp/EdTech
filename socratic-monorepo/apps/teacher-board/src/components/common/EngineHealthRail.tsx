'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Activity, AlertTriangle, CheckCircle2, Database, Radio, ScanLine, Settings2 } from 'lucide-react';
import { AiBackendConfigModal } from './AiBackendConfigModal';
import { apiBase } from '../../utils/apiBase';

type HealthPayload = {
  status?: string;
  runtime?: {
    rapidocr?: boolean;
    latex_onnx?: boolean;
    chromadb?: boolean;
    gemini_configured?: boolean;
    key_pool?: {
      gemini_total?: number;
      gemini_active?: number;
      openrouter_total?: number;
      openrouter_active?: number;
      total_active?: number;
    };
    classroom_rooms?: number;
    classroom_students?: number;
  };
  engines_active?: string[];
};

type RailState = 'checking' | 'online' | 'degraded' | 'offline';

const backendUrl = () => apiBase();

export const EngineHealthRail: React.FC = () => {
  const [health, setHealth] = useState<HealthPayload | null>(null);
  const [state, setState] = useState<RailState>('checking');
  const [isModalOpen, setIsModalOpen] = useState(false);
  // quá 3 s chưa có phản hồi đầu tiên thì gần như chắc chắn Render đang ngủ: nói rõ để người dùng không tưởng là treo
  const [waking, setWaking] = useState(false);
  // /?clean=1: ẩn thanh chẩn đoán khi quay video/trình chiếu; vẫn mở được hộp cấu hình qua sự kiện
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    setHidden(new URLSearchParams(window.location.search).has('clean'));
  }, []);

  const okRef = useRef(false);
  const check = async () => {
    try {
      // gọi THẲNG Render trước (một chặng); rewrite của Vercel chỉ là dự phòng vì nó treo tới 30 s khi Render đang ngủ
      let response: Response;
      try {
        response = await fetch(`${backendUrl()}/health`, { cache: 'no-store' });
      } catch {
        if (!backendUrl()) throw new Error('offline');
        response = await fetch('/health', { cache: 'no-store' });
      }
      if (!response.ok) throw new Error(`health_${response.status}`);
      const data = (await response.json()) as HealthPayload;
      setHealth(data);
      okRef.current = true;
      const runtime = data.runtime;
      const hasLocalKey = typeof window !== 'undefined' && Boolean(window.localStorage.getItem('gemini_api_key'));
      const isGeminiReady = Boolean(runtime?.gemini_configured || hasLocalKey);
      const isLocalOnnxReady = Boolean(runtime?.latex_onnx || runtime?.rapidocr);

      if (!isGeminiReady && !isLocalOnnxReady) {
        setState('degraded');
      } else {
        setState('online');
      }
    } catch {
      okRef.current = false;
      setState('offline');
    }
  };

  useEffect(() => {
    let cancelled = false;
    const runCheck = async () => {
      if (!cancelled) await check();
    };
    const wake = window.setTimeout(() => setWaking(!/^(localhost|127\.0\.0\.1)$/.test(window.location.hostname)), 3000); // cục bộ chưa chạy máy chủ thì không phải "đang thức dậy"
    // 15 s khi đã thông; 4 s khi chưa thông để biết ngay lúc máy chủ thức dậy xong
    let timer = 0;
    const loop = async () => {
      await runCheck();
      if (!cancelled) timer = window.setTimeout(loop, okRef.current ? 15000 : 4000);
    };
    void loop();

    const onOpen = () => setIsModalOpen(true);
    const onUpdated = () => void runCheck();

    window.addEventListener('open-ai-backend-config', onOpen);
    window.addEventListener('backend_config_updated', onUpdated);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      window.clearTimeout(wake);
      window.removeEventListener('open-ai-backend-config', onOpen);
      window.removeEventListener('backend_config_updated', onUpdated);
    };
  }, []);

  // lời cho giáo viên: nói bảng còn dùng được gì và cần làm gì, không nói tên máy chủ / mô hình
  const statusCopy = useMemo(() => {
    if (state === 'online') return health?.runtime?.gemini_configured || (typeof window !== 'undefined' && window.localStorage.getItem('gemini_api_key')) ? 'AI sẵn sàng' : 'Đọc chữ viết tay sẵn sàng · AI chưa có khóa';
    if (state === 'degraded') return 'Chưa có khóa AI · chạm để thêm';
    if (state === 'checking' || (state === 'offline' && waking)) return waking ? 'Máy chủ AI đang khởi động (30–60 giây)…' : 'Đang kết nối máy chủ AI…';
    return 'Mất kết nối AI · bảng vẫn viết được';
  }, [state, health, waking]);

  const StatusIcon = state === 'offline' ? AlertTriangle : state === 'degraded' ? AlertTriangle : state === 'checking' ? Activity : CheckCircle2;
  const statusColor = state === 'online' && !statusCopy.includes('chưa có khóa') ? 'text-emerald-700' : state === 'online' ? 'text-amber-700' : state === 'checking' ? 'text-blue-700' : state === 'degraded' ? 'text-amber-700' : 'text-rose-700';

  return (
    <>
      {!hidden && (
      <div
        role="button"
        tabIndex={0}
        onClick={() => setIsModalOpen(true)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setIsModalOpen(true);
          }
        }}
        title="Chạm để xem tình trạng AI hoặc thêm khóa AI"
        data-board-chrome=""
        className="pointer-events-auto cursor-pointer fixed right-4 top-12 z-40 hidden xl:flex items-center gap-2 rounded-2xl border border-white/80 bg-white/85 px-3 py-2 shadow-[0_12px_35px_-18px_rgba(24,24,27,0.55)] backdrop-blur-xl hover:bg-white hover:border-violet-300 hover:shadow-lg transition-all group select-none"
      >
        <div className={`flex items-center gap-1.5 pr-2 border-r border-stone-200 text-[11px] font-semibold ${statusColor}`} data-testid="engine-rail-status">
          <StatusIcon className="h-3.5 w-3.5" />
          <span>{statusCopy}</span>
        </div>
        <div className="flex items-center gap-1.5 text-[10px] font-mono text-stone-600" title={`Đọc chữ viết tay: ${health?.runtime?.rapidocr ? 'bật' : 'tắt'} · Bộ nhớ đệm câu đã đọc: ${health?.runtime?.chromadb ? 'bật' : 'tắt'}`}>
          <ScanLine className={`h-3.5 w-3.5 ${health?.runtime?.rapidocr ? 'text-cyan-600' : 'text-stone-400'}`} />
          <Database className={`h-3.5 w-3.5 ${health?.runtime?.chromadb ? 'text-indigo-600' : 'text-stone-400'}`} />
        </div>
        <div className="flex items-center gap-1 text-[10px] font-mono text-stone-500" title="Học sinh đang trong phòng học">
          <Radio className="h-3.5 w-3.5 text-rose-500" />
          <span>{health?.runtime?.classroom_students ?? 0} HS</span>
        </div>
        {health?.runtime?.key_pool && ((health.runtime.key_pool.gemini_total || 0) + (health.runtime.key_pool.openrouter_total || 0)) > 1 && (
          <div className="flex items-center gap-1 text-[10px] font-mono text-violet-700 bg-violet-50 px-1.5 py-0.5 rounded-md border border-violet-200" title="Bể khóa AI đang xoay vòng">
            <span>⚡ {health.runtime.key_pool.total_active ?? 0} khóa</span>
          </div>
        )}
        <div className="pl-1 border-l border-stone-200 text-stone-400 group-hover:text-violet-600 transition" title="Cài đặt AI">
          <Settings2 className="h-3.5 w-3.5" />
        </div>
      </div>
      )}

      <AiBackendConfigModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={() => void check()}
      />
    </>
  );
};
