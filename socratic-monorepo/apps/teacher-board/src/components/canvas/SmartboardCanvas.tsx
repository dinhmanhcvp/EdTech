'use client';

import React, { useState, useRef, useEffect, useLayoutEffect, useCallback, useMemo } from 'react';
import { chromeShiftFor } from '../../utils/boardChrome';
import { Stroke, Point, filterEnclosedStrokes } from '../../utils/lassoGeometry';
import { exportIsolatedWebp } from '../../utils/isolatedExporter';
import { routeLocally, substanceBlueprint, chemBlueprint, matchStemModel, makeSolidBlueprint, makePlaneGeometryBlueprint, SOLID_TITLES, type SolidKind } from '../../utils/localRouter';
import { matchChemEquation } from '../../utils/chemBalanceBlueprint';
import { sketchFigure, placeOnInk, hasDashedLine } from '../../utils/sketchFigure';
import { inkLengths } from '../../utils/geoInkLengths';
import { detectSolidSketch, detectPlaneShapeFromStrokes, frameStrokes, losesParts, looksLikeHandwriting, recentSession, GEO_LIVE_IDLE_MS, GEO_LIVE_MIN_SIZE, detectCircleSketch, detectRoundSketch, ellipseStrokePoints, isShapeToolStroke, arrowStrokePoints, circleStrokePoints, recentShapeCluster, squareStrokePoints, triangleStrokePoints, type SketchWireGraph } from '../../utils/sketchSolid';
import { buildSketchWire } from '../../utils/sketchWire';
import { shapeFromBlueprint, solidWire, planeStats, VERTEX_LABELS } from '../../utils/inlineShape';
import { drawConstructsOnCtx, evalConstructs } from '../../utils/planeConstruct';
import { type BoardView, FIT_VIEW, clampView, zoomAt, panBy, bufferQuality, boardHeight, fitContent } from '../../utils/boardView';
import { BoardViewControls } from './BoardViewControls';
import { looksLikeWords, matchViName } from '../../utils/viKeywords';
import { circledInk, circleTo, joinedCircles, readText, CIRCLE_IDLE_MS, type ReadDeps } from '../../utils/chalkCircle';
import { syncFocus, type FocusItem } from '../../utils/lessonFocus';
import { InlineShape } from './InlineShape';
import { GeometryProblemPanel, type GeoPickConfig, type GeoController } from './GeometryProblemPanel';
import { buildScene, parseGeometryProblem, parseRichestGeometry, type GeoScene } from '../../utils/geometryProblem';
import { asksIn, givenOf, liveProblem, problemModel } from '../../utils/problem';
import { parseProblem } from '../../utils/problem/text';
import { logQuality, type QualityEvent } from '../../utils/qualityEvents';
import { attachInkToScene } from '../../utils/geoInkAttach';
import { blankConstruction, circleFigureText, fitSceneToBox, roundSolidText, draggablePoints, freePoints, layoutGeo, partChips, planeTextWithCoords, selectPartUpTo, setLabelOffset, sketchPlaneTitle, sketchSolidTitle, showUpTo, solidFigureFromSketch, togglePart, type SolidFigure } from '../../utils/geoTools';
import { recognizeSketch, type SketchKind } from '../../utils/sketchGestures';
import { SKETCH_ACTIONS, SKETCH_EXTRA } from '../../utils/sketchActions';
import { type Subject, SUBJECT_LABEL } from '../../utils/subjectContext';
import { AUTO_INK_SCENES, AutoInkScene } from '../../utils/autoInkPresets';
import { layoutTypeset, typesetStroke, sourceStrokes, isHighlight, HIGHLIGHT_COLOR, bboxOfStrokes, latexToPlain, type ConvertLine, recognizeLocal, recognizeWithAi, lastAiFailure, type ConvertResult } from '../../utils/inkConvert';
import { SimulationWidget } from './SimulationWidget';
import { InkConvertPanel } from './InkConvertPanel';
import { SmartboardDock, AiFab } from './SmartboardDock';
import { BoardAskCard } from './BoardAskCard';
import type { GeoTool } from './GeometryProblemPanel';
import { figureContext } from '../../utils/geoGrade';
import { buildFrame, type FrameId } from '../../utils/teachingFrames';
import { GeoCoachPanel } from './GeoCoachPanel';
import { GradeMarks, StepExplainWindow, UncertainBars } from './GradeOverlay';
import { applyPick, gradeSteps, lineBox, type GradeResult } from '../../utils/gradeUi';
import { buildBoardContext } from '../../utils/boardContext';
import { liveFind, liveState, useLiveModel, type ModelAct } from '../../utils/liveModel';
import { sayAfter, showOnModel, STORY_CMD, type StoryCmdEvent } from '../../utils/modelQa';
import { isOrder, isUnsure, suggestOrders, voiceOrders } from '../../utils/voice/modelVoice';
import { ASK_ALOUD, holdSpeech, speak, speakingText } from '../../utils/narrate';
import { ClassroomPanel } from './ClassroomPanel';
import { useClassroom } from '../../hooks/useClassroom';
import { slimBlueprint } from '../../utils/classroomState';
import { OcrReviewModal } from './OcrReviewModal';
import { looksMathy, typedToLatex } from '../../utils/typedMath';
import { canonicalFormula } from '../../utils/formulaNormalize';
import { LEGACY_BLUEPRINTS } from '../../utils/legacyBlueprints';
import { VectorTimeTravelBar } from './VectorTimeTravelBar';
import { createPortal } from 'react-dom';
import { MicroLessonPanel } from './MicroLessonPanel';
import { RecapQrModal } from './RecapQrModal';

/** sự kiện cửa sổ để thanh Menu (ngoài bảng) mở hộp "QR xem lại tiết" của bảng */
export const OPEN_RECAP_QR = 'socratic:open-recap-qr';
import { stashBoard, readStash, clearStash } from '../../utils/prePairStash';
import { LessonLibraryPanel } from './LessonLibraryPanel';
import { SimilarProblemsPanel } from './SimilarProblemsPanel';
import { sourceFromContext, type SimilarProblem } from '../../utils/similarProblems';
import { problemStrokes } from '../../utils/boardProblem';
import { MAX_PAGES } from '../../utils/lessonLibrary';
import { toBoardStrokes, type Submission } from '../../utils/submissionInk';
import { PairPanel } from './PairPanel';
import { ResourcePanel } from '../resources/ResourcePanel';
import { PrepPanel } from './PrepPanel';
import { ConsoleLibraryPanel } from './ConsoleLibraryPanel';
import { packageFromLesson } from '../../utils/periodPackage';
import type { MicroLesson } from '../../utils/microLesson';
import { fullLesson } from '../../utils/lessonRecap';
import { PLAN_TEXT, contentBottom as pageContentBottom, currentSection, itemStrokes, pageHasContent, planSectionPages, planToPages } from '../../utils/planPages';
import { PRESETS, makePresetBlueprint } from '../../utils/presets';
import { userModelFor } from '../../utils/userModels';
import { learnFromCorrection, preferredRoute, rememberRoute, syncPersonalGlyphs } from '../../utils/personalLearning';
import { RoutePickChip } from './RoutePickChip';
import { ModelJobsChip } from './ModelJobsChip';
import { createVoiceBuild, isQuestion } from '../../utils/voice/voiceBuild';
import { boardBrief, rephrase } from '../../utils/voice/rephrase';
import { startStt } from '../../utils/voice/stt/manager';
import { chromeProvider } from '../../utils/voice/stt/chromeProvider';
import { isIOS } from '../../utils/voice/stt/platform';
import { serverProvider, fetchSttStatus, peekSttStatus } from '../../utils/voice/stt/serverProvider';
import type { SttErrorCode, SttProvider } from '../../utils/voice/stt/types';
import { isWriting } from '../../utils/writing';
// chỉ cần biết mã có phải mẫu có sẵn hay không: không nạp cả bộ giao diện các họ mẫu (nặng) vào gói tải lần đầu
/** mép trên của mô hình mới đặt (đơn vị bảng): dưới dải thanh công cụ + trạng thái AI trên cùng, không bị chúng che */
const NO_STROKES: Stroke[] = [];
const HOLO_TOP = 90;
/** tab Khung: mô hình rộng tối đa chừng này (bảng rộng 1200), để còn chỗ viết */
const FRAME_HOLO_W = 760;
/** tab Khung: hình vẽ chiếm gần hết bảng thì mô hình xếp một cột rộng chừng này cho vừa khe trống hẹp */
const FRAME_NARROW_W = 560;
/** tab Khung: nét tay thành sơ đồ chuẩn xong, chừng này (ms) sau mô hình mới hiện */
const AFTER_TIDY_MS = 900;
/** tab Khung: dừng tay chừng này (ms) thì mở hình đã đọc chắc; chữ và hình học chờ GEO_LIVE_IDLE_MS */
const AUTO_VIZ_MS = 1500;
/** Mô hình có hình + bảng thông tin đặt cạnh nhau: khung rộng để không cao quá bảng. */
const holoWidth = (bp: SimulationBlueprint) => (['SCENE_LAB', 'CURVE_LAB', 'PROCESS_STEPS', 'FEEDBACK_SYSTEM', 'TRIAL_LAB', 'TABLE_LAB'].includes(String(bp.meta?.preset)) ? 900 : 560);
/** tên mô hình máy nhận ra từ nét vẽ (mạch điện, đòn bẩy, phân tử…); null nếu không phải hay còn mơ hồ */
const sketchModelName = (ink: Stroke[], subject: Subject | null, words = isWriting(ink)): string | null => {
  const hits = recognizeDrawn(ink, { subject: subject ?? undefined, words });
  if (hits.length) return hits.some((h) => h.sure) || hits.length > 1 ? hits[0].label : null;
  return !words && recognizeCircuit(ink)?.sure ? 'Mạch điện' : null;
};
const isPreset = (templateId: string): boolean => Object.prototype.hasOwnProperty.call(PRESETS, templateId);
import { ResourceViewer } from '../resources/ResourceViewer';
import { insertPageStrokes, pastedImageStroke, placeInView, strokeBoxes, exportName, type PageRef } from '../../utils/boardImage';
import { firstImage, fitOnBoard, loadImageFile } from '../../utils/imageIntake';
import { ERASER_SIZES, eraseInZone, rectOf, zoneAt, type EraserKind } from '../../utils/eraser';
import { createBoardImageLoader } from '../../utils/boardImages';
import type { InkStroke } from '../../utils/hubBoard';
import { EMPTY_PREP, SessionError, lessonContext, savePackage, loadSession, pairBoard, resumeBoard, saveLessonToConsole, saveSnapshot, storeSession, type BoardPrep, type BoardSession, type PairResult, type PrepPlanItem } from '../../utils/boardSession';
import { coverCount, coverLines, hiddenCovers, hideAllCovers, makeCovers, revealNext, setCoverHidden } from '../../utils/answerCover';
import { useBoardJournal } from '../../hooks/useBoardJournal';
import { useVoiceFigure } from '../../hooks/useVoiceFigure';
import { findAmbiguousTokens } from '../../utils/ocrConfusions';
import { MathView } from '../common/MathView';
import { PROB_PREFIX } from '../../utils/boardProblem';
/**
 * Đề bài chữ lẫn công thức (`problemStrokes`, giáo án dựng lên bảng): phần chữ (`\text`, `\textbf` của KaTeX) dùng phông của bảng,
 * cỡ công thức bằng cỡ chữ (KaTeX mặc định phóng 1,21 lần), để "Bài 2. Cho $v_0 = 10$ m/s…" cùng kiểu chữ với "Bài 1." viết thường bên trên.
 * Công thức vẫn là KaTeX.
 */
const PROB_FONT = "[&_.katex]:!text-[1em] [&_.katex_.text]:[font-family:'Plus_Jakarta_Sans',ui-sans-serif,system-ui,sans-serif] [&_.katex_.textbf]:[font-family:'Plus_Jakarta_Sans',ui-sans-serif,system-ui,sans-serif]";
import { FormulaBlock, MathText } from '../ui/MathText';
import { SimulationBlueprint } from '@socratic/types';
import { Pen, Lasso, Trash2, Sparkles, RefreshCw, Circle, Square, ArrowRight, Minus, Highlighter, Undo2, Redo2, Download, Grid as GridIcon, HelpCircle, AlertTriangle, Eye, Send, X, Mic, MicOff, FileText, Check, Wand2, Pencil, Loader2, Maximize2, GraduationCap, BookOpen } from 'lucide-react';
import { classifyLassoIntent, type LassoIntentResult } from '../../utils/lassoIntent';
import { inkBoxes, placeBeside, placeClear, placeNear, readableBlock, recentBlock, BLOCK_GAP } from '../../utils/recentBlock';
import { parseLabel, recognizeCircuit, tidyStrokes, relabel, type CircuitSketch } from '../../utils/circuit/sketchCircuit';
import { CIRCUIT_ID, makeCircuitBlueprint } from '../../utils/circuit/scene';
import { PROPS_ID } from '../../utils/problem/props';
import { DRAWN_IDS, KINDS, drawnId, makeDrawnBlueprint, recognizeDrawn, relabelDrawn, type Drawn } from '../../utils/drawn';
import { fillFromText } from '../../utils/voice/speechGeneric';
import { spokenFunctions } from '../../utils/voice/spokenMath';
import { setChalkHold, type InkGrip } from '../../utils/chalkHold';
import { circuitGrips } from '../../utils/circuit/inkGrips';
import { CHALK_CMD, CHALK_CMDS, CHALK_TOUCH, CHALK_WIPE, chalkActive, chalkInk, GRAB_ATTR, loadChalkFrame, type ChalkCmd, type ChalkWipe } from '../../utils/chalkFrame';
import { apiBase } from '../../utils/apiBase';


export type CanvasTool = 'PEN' | 'HIGHLIGHTER' | 'SHAPE' | 'LASSO' | 'ERASER' | 'PAN' | 'TEXT';
export type ShapeType = 'CIRCLE' | 'LINE' | 'ARROW' | 'RECTANGLE' | 'SQUARE' | 'TRIANGLE';
export type GridPattern = 'DOTS' | 'GRID' | 'BLANK';

export interface SmartboardCanvasProps {
  onApiCallSpy?: (endpoint: string, payload?: any) => void;
  apiEndpoint?: string;
  initialBlueprint?: SimulationBlueprint | null;
  initialStrokes?: Stroke[];
  initialSelectedStrokes?: Stroke[];
  initialGeometryLiveMode?: boolean;
  /** tab Khung: dừng tay là tự trực quan, mô hình nổi ngay cạnh nét vẽ (cần chế độ bảng phấn đang bật) */
  frameMode?: boolean;
}

const PALETTE = [
  { name: 'Mực than', value: '#18181B' },
  { name: 'Xanh Cobalt', value: '#2563EB' },
  { name: 'Đỏ Vermilion', value: '#E11D48' },
  { name: 'Hổ phách', value: '#D97706' },
  { name: 'Xanh Ngọc', value: '#059669' },
  { name: 'Tím Indigo', value: '#6366F1' },
];

const STROKE_WIDTHS = [
  { label: 'Thanh', value: 2.5 },
  { label: 'Vừa', value: 5.0 },
  { label: 'Đậm', value: 9.0 },
];

/** Cạnh tiếp xúc (px CSS) lớn hơn mức này coi là lòng / cạnh bàn tay, không phải đầu ngón. Đầu ngón trên bảng 86" ~ 10–25 px. */
export const PALM_CONTACT_PX = 44;
/** Số bước hoàn tác: một tiết viết hàng trăm nét; 20 bước (cũ) không đủ lùi lại một đoạn giảng. */
export const UNDO_DEPTH = 200;
/** Chạm rộng của cảm ứng (lòng bàn tay tì lên bảng khi viết bằng ngón): không vẽ. Bảng chỉ báo 0/1 px thì luôn coi là ngón. */
export function isPalmContact(e: {pointerType: string; width?: number; height?: number}): boolean {
  return e.pointerType === 'touch' && Math.max(e.width ?? 0, e.height ?? 0) > PALM_CONTACT_PX;
}

/**
 * Bộ định tuyến công thức STEM tức thì (Instant STEM Blueprint Matcher: 0ms, 0 API).
 * Nhận dạng ngay các phương trình và mẫu STEM viết tay / gõ chuẩn, kích hoạt mô phỏng lập tức.
 */
/**
 * Nhận dạng chữ viết tay trả LaTeX có ngoặc nhọn, 	ext{}, dấu chấm cuối… (x^{2}+y^{2}+z^{2}=9.).
 * Thử dạng chuẩn hóa trước (để mặt cầu không bị đồ thị nuốt thành hình tròn), rồi mới tới nguyên bản.
 */
export function matchInstantStemBlueprint(effectiveHint: string): SimulationBlueprint | null {
  const told = problemModel(effectiveHint);
  if (told?.asks) return told.bp; // cả một đề Lí, Hóa, Sinh: số liệu đã vào đúng chỗ
  const bp = matchInstantBlueprint(effectiveHint);
  const own = bp && fillFromText(bp, effectiveHint);
  // không có câu hỏi: lời gọi mô hình có sẵn kèm số ("ném xiên v0 = 20 m/s, góc 30 độ") vẫn mở mô hình đó nếu nó nhận đủ số
  // câu có hỏi mà bộ đọc đề không nhận, mô hình có sẵn nhận: vẫn không giải hộ
  if (!told && own && !own.meta?.given) {
    const q = parseProblem(effectiveHint);
    if (asksIn(effectiveHint.toLowerCase()) && q.nums.some((n) => n.fam) && !String(own.engine).startsWith('MATH')) return {...own, meta: {...own.meta, given: givenOf(q), set: own.meta?.set ?? {}}} as SimulationBlueprint;
  }
  return told && !(own && told.heard.length && ((own.meta?.said as string[] | undefined)?.length ?? 0) >= told.heard.length) ? told.bp : own;
}

/** Đề đang đọc bằng lời (`meta.voice`): số mới, vật mới vào ngay trong mô hình đang mở. Mô hình khác nội dung thì dựng lại từ đầu. */
const mountKey = (bp: SimulationBlueprint) => `${bp.templateId}|${bp.meta?.voice && PLACED.has(bp.templateId) ? `nghe${bp.meta.voice}` : `${bp.recognizedLatex}${bp.meta?.voice ? JSON.stringify(bp.meta.set ?? '') : ''}`}`;
/** mô hình dựng bằng SceneLab: đổi số tại chỗ được */
const PLACED = new Set([PROPS_ID, 'PHYS_CIRCUIT_SKETCH', ...DRAWN_IDS, ...Object.keys(PRESETS).filter((id) => PRESETS[id].family === 'SCENE_LAB')]);

/** chữ đệm đầu câu, không phải tên mô hình */
const FILLER = /^\s*(?:(?:hãy|vẽ|dựng|trực quan hóa|trực quan|mô phỏng|khảo sát|xem|hiện tượng|bài toán|quá trình|sự|phân tử|hợp chất|cấu trúc)\s+)+/i;

function matchInstantBlueprint(effectiveHint: string): SimulationBlueprint | null {
  const raw = (effectiveHint || '').trim();
  if (!raw) return null;
  const asked = userModelFor(raw.replace(FILLER, ''));
  if (asked) return makePresetBlueprint(asked);
  // "ethylene" gõ một mình trên bảng là chất, không phải hoocmon thực vật (câu nói về hoocmon vẫn mở mô hình cũ)
  if (/^(?:ethylene|ethylen|etylen|etilen)$/i.test(raw)) return substanceBlueprint(raw);
  const norm = canonicalFormula(raw);
  if (norm && norm !== raw) {
    const viaNorm = matchInstantStemBlueprintCore(norm);
    if (viaNorm) return viaNorm;
  }
  const hit = matchInstantStemBlueprintCore(raw);
  if (hit?.templateId === 'CHEM_ELECTROLYSIS') return chemBlueprint(matchChemEquation(raw)) ?? hit; // điện phân chất mà mô hình Faraday không có
  // có nồng độ kèm theo mà không mô hình tốc độ phản ứng nào nhận: vẫn là một phản ứng
  return hit ?? chemBlueprint(matchChemEquation(raw)) ?? substanceBlueprint(raw);
}

function matchInstantStemBlueprintCore(effectiveHint: string): SimulationBlueprint | null {
  const raw = (effectiveHint || '').trim();
  if (!raw) return null;

  // 1. Kiểm tra bộ định tuyến mô hình nâng cao & khối 3D (Oxyz, Punnett, Hardy-Weinberg, Recurrence, LP, Solids...)
  // "phức chất bát diện" là thuyết trường tinh thể, không phải khối bát diện
  if (/phức/i.test(raw)) {
    const cft = routeLocally('CFT d6');
    if (cft) return cft;
  }
  // x = A cos(ωt + φ), u = U₀ sin(ωt): dao động điều hòa theo thời gian t, không phải đường cong ẩn theo x và y
  const harmonic = /^[^;=]*=\s*[^;]*(?<!\p{L})(?:sin|cos)\s*\(?[^;]*(?:ω|\\omega|\\pi\s*t|π\s*t|(?<!\p{L})t(?!\p{L}))/u.test(raw) && !/(?<!\p{L})y\s*=/u.test(raw);
  if (!harmonic) {
    const direct = routeLocally(raw);
    if (direct) return direct;
  } else {
    const stemOnly = matchStemModel(raw);
    if (stemOnly) return stemOnly;
  }

  // 1a. Bỏ chữ đệm đầu câu ("phân tử NH3", "hiện tượng thẩm thấu", "mô phỏng …") rồi định tuyến lại phần còn lại
  const stripped = raw.replace(FILLER, '');
  if (stripped && stripped !== raw) {
    const sd = routeLocally(stripped);
    if (sd) return sd;
  }

  // 1b. Tên mô phỏng viết bằng chữ tiếng Việt (kể cả bị đọc sai dấu / sai vài ký tự): "khí khổng", "con lắc kép"…
  if (looksLikeWords(raw)) {
    const vi = matchViName(raw);
    if (vi) {
      const viHit = routeLocally(vi.canon) ?? (vi.canon === raw ? null : matchInstantBlueprint(vi.canon)); // chưa điền số: "d₂ − d₁" của công thức không phải số liệu
      if (viHit) return viHit;
    }
  }

  const h = raw.toLowerCase();

  // 2. Giao thoa sóng 3D (Ripple Tank)
  if (
    // Lưu ý: KHÔNG nhận theo mẩu kí hiệu "lambda" nữa (λ có trong phân rã phóng xạ, bước sóng ánh sáng, nhiệt nóng chảy…); công thức do formulaRouter lo
    h.includes('giao thoa') || h.includes('ripple') || h.includes('sóng nước') ||
    /d_?\{?2\}?\s*[-−]\s*d_?\{?1\}?/.test(h) ||
    h.includes('hai nguồn') || h.includes('2a\\cos') || h.includes('2a \\cos')
  ) {
    return LEGACY_BLUEPRINTS.PHYS_RIPPLE_TANK();
  }

  // 3. Con lắc đơn vi phân RK4 (Pendulum)
  if (
    // "m/k" là con lắc LÒ XO, "chu kỳ" có ở mọi dao động / phân rã / tế bào: bỏ; T = 2π√(l/g) do formulaRouter nhận
    h.includes('con lắc') || h.includes('con lac') || h.includes('pendulum') ||
    h.includes('\\ddot{\\theta}') || /chu k[ỳì] (?:dao động )?(?:của )?con lắc/.test(h) ||
    h.includes('s_0\\cos') || h.includes('rk4')
  ) {
    return LEGACY_BLUEPRINTS.PHYS_PENDULUM();
  }

  // 4. Cơ học Mặt phẳng nghiêng & Ma sát trượt (Inclined Plane)
  if (
    h.includes('nghiêng') || h.includes('nghieng') || h.includes('incline') ||
    h.includes('ma sát') || h.includes('ma sat') || /(?:\\mu|μ|(?<!\p{L})mu)\s*=\s*\d/u.test(h) ||
    h.includes('f_{ms}') || h.includes('fms') || h.includes('mg\\sin') || h.includes('mg\\cos')
  ) {
    return LEGACY_BLUEPRINTS.PHYS_INCLINED();
  }

  // 5. Chuyển động ném xiên trong trọng trường (Projectile)
  // "v0" có trong mọi công thức động học (s = v₀t + ½at², v = v₀ + at): không còn là dấu hiệu của ném xiên
  // cho số liệu của một cú ném: "v_0 = 22, α = 45°" vẫn là ném xiên
  if (h.includes('ném') || /(?<!\p{L})nem(?!\p{L})/u.test(h) || /v_?\{?0\}?\s*=\s*\d[^=]*(?:\\alpha|α|góc)\s*=\s*\d/.test(h) || h.includes('projectile') || h.includes('parabol')) {
    return LEGACY_BLUEPRINTS.PHYS_PROJECTILE();
  }

  // 6. Mạch điện xoay chiều RLC & Giản đồ Fresnel
  if (
    h.includes('rlc') || h.includes('fresnel') || h.includes('điện xoay chiều') ||
    h.includes('cộng hưởng') || h.includes('z_l') || h.includes('z_c') || /(?<!\p{L})z[lc](?!\p{L})/u.test(h) ||
    h.includes('phasor')
  ) {
    return LEGACY_BLUEPRINTS.PHYS_RLC_PHASOR();
  }

  // 7. Cân bằng phản ứng Oxi hóa - Khử
  if (/(?<!\p{L})fe(?!\p{L})/u.test(h) || h.includes('cân bằng phương trình') || h.includes('cân bằng phản ứng') || h.trim() === 'cân bằng' || /(?<!\p{L})o_?\{?2/u.test(h) || h.includes('hno3') || h.includes('redox') || /oxi|oxygen/.test(h)) {
    return LEGACY_BLUEPRINTS.CHEM_BALANCE_SCALE();
  }

  // 8. Chuẩn độ acid - base & Đường cong pH
  if (h.includes('chuẩn độ') || h.includes('titration') || /(?<!\p{L})ph(?!\p{L})/u.test(h) || h.includes('naoh') || h.includes('hcl')) {
    return LEGACY_BLUEPRINTS.CHEM_EQUILIBRIUM_TITRATION();
  }

  // 9. Cơ chế phân tử nhân đôi ADN
  if (h.includes('dna') || h.includes('adn') || h.includes('helicase') || h.includes('xoắn')) {
    return LEGACY_BLUEPRINTS.BIO_DNA_HELIX();
  }

  // 10. Quang hợp và trao đổi chất thực vật
  if (/quang hợp|quang hop|photosynth|(?<!\p{L})photo(?!\p{L})|^\s*(?:lá|cây|lá cây|lá xanh|cây xanh)\s*$/u.test(h)) {
    return LEGACY_BLUEPRINTS.BIO_PHOTOSYNTHESIS();
  }

  // 11. Hàm số lượng giác & Sóng điều hòa
  // chỉ khi là HÀM theo x hoặc t (y = 2sin 3x, x = 5cos(2πt + π/2)); công thức có sin/cos của một góc (A = Fs·cos α, n₁ sin i = n₂ sin r) không phải sóng
  const hasTrig = /(?<!\p{L})(?:sin|cos)(?!\p{L})/u.test(h);
  const trigOfXT = hasTrig && (!h.includes('=') || /^\s*(?:[a-z]|[a-z]\s*\(\s*[xt]\s*\))\s*=[^=]*(?:sin|cos)[^=]*(?<![a-z\\])[xt](?![a-z])[^=]*$/.test(h));
  if (trigOfXT || h.includes('wave') || h.includes('dao động') || h.includes('harmonic')) {
    return LEGACY_BLUEPRINTS.MATH_TRIG_WAVE(raw);
  }

  // 12. Giải tích & Khảo sát hàm số (Math Func 2D)
  if (/(?<!\p{L})int(?!\p{L})/u.test(h) || h.includes('\\int') || h.includes('tích phân') || h.includes('nguyên hàm')) {
    return LEGACY_BLUEPRINTS.MATH_FUNC_2D(raw);
  }

  // 13. Đồ thị hàm số phẳng (nếu là hàm số y = ... hoặc phương trình ẩn)
  const graphMatch = routeLocally(raw, { explicitGraph: true });
  if (graphMatch) return graphMatch;

  return null;
}

const CLOSE_MODEL = /^(?:(?:thôi|rồi|bây giờ|giờ) )*(?:đóng|tắt|cất) (?:cái )?(?:mô hình|mô phỏng|thí nghiệm)(?: (?:này|đó|đi|lại|nhé))*$/iu;
export const SmartboardCanvas: React.FC<SmartboardCanvasProps> = ({
  onApiCallSpy,
  apiEndpoint = '/api/v1/canvas/compile-lasso',
  initialBlueprint = null,
  initialStrokes = [],
  initialSelectedStrokes = [],
  initialGeometryLiveMode = false,
  frameMode = false,
}) => {
  const [tool, setTool] = useState<CanvasTool>('PEN');
  const [selectedShape, setSelectedShape] = useState<ShapeType>('CIRCLE');
  const [strokeColor, setStrokeColor] = useState<string>('#18181B');
  const [strokeWidth, setStrokeWidth] = useState<number>(5.0); // "Vừa": đọc được từ cuối lớp trên bảng 75–86"
  const [gridPattern, setGridPattern] = useState<GridPattern>('DOTS');

  const [strokes, setStrokes] = useState<Stroke[]>(initialStrokes);
  const [undoStack, setUndoStack] = useState<Stroke[][]>([]);
  const [redoStack, setRedoStack] = useState<Stroke[][]>([]);

  const [currentStroke, setCurrentStroke] = useState<Point[]>([]);
  const [eraserHover, setEraserHover] = useState<Point | null>(null);
  const [clearedNotice, setClearedNotice] = useState<number | null>(null);
  useEffect(() => {
    if (clearedNotice === null) return;
    const t = setTimeout(() => setClearedNotice(null), 6000);
    return () => clearTimeout(t);
  }, [clearedNotice]);
  const [eraserKind, setEraserKind] = useState<EraserKind>('round');
  const [eraserR, setEraserR] = useState<number>(ERASER_SIZES[1].r);
  // kiểu "kéo vùng": điểm bắt đầu và khung đang kéo
  const areaStartRef = useRef<Point | null>(null);
  const [eraserArea, setEraserArea] = useState<ReturnType<typeof rectOf> | null>(null);
  const [shapeStart, setShapeStart] = useState<Point | null>(null);
  const [shapeCurrent, setShapeCurrent] = useState<Point | null>(null);

  const [lassoLoop, setLassoLoop] = useState<Point[]>([]);
  const [selectedStrokes, setSelectedStrokes] = useState<Stroke[]>(initialSelectedStrokes);
  /** tab Khung tự trực quan: vùng chọn chỉ để máy đọc, không hiện khung xanh và bảng AI; quá 1,5 giây chưa xong (chờ AI đọc chữ) thì hiện để thầy cô biết máy đang đọc */
  const [quietPick, setQuietPick] = useState(false);
  const shownPick = quietPick ? NO_STROKES : selectedStrokes;
  useEffect(() => {
    if (!quietPick) return;
    const t = setTimeout(() => setQuietPick(false), 1500);
    return () => clearTimeout(t);
  }, [quietPick]);
  const [instantResult, setInstantResult] = useState<ConvertResult | null>(null);
  const [aiVisionResult, setAiVisionResult] = useState<ConvertResult | null>(null);
  const [isAiVisionScanning, setIsAiVisionScanning] = useState<boolean>(false);
  // chấm bài theo từng bước: kết quả, cửa sổ giải thích, đang chờ người dùng xác nhận ký tự phân vân rồi mới chấm
  const [gradeResult, setGradeResult] = useState<GradeResult | null>(null);
  // kết quả đọc đã dùng để chấm (AI hoặc bộ đọc cục bộ) — để đặt dấu đúng/sai lên đúng dòng của bài làm
  const [gradeSrc, setGradeSrc] = useState<ConvertResult | null>(null);
  const [explainIdx, setExplainIdx] = useState<number | null>(null);
  const gradeTurnRef = useRef(0); // lượt chấm hiện tại; kết quả của lượt cũ về muộn thì bỏ
  const [gradePending, setGradePending] = useState(false);
  const [isGrading, setIsGrading] = useState(false);
  // Phân tầng nhận dạng: Vision trước, bản cục bộ chỉ khi Vision hỏng/không có khóa
  const visionPromiseRef = useRef<Promise<ConvertResult | null> | null>(null);
  const visionPendingRef = useRef(false);
  const formulaTouchedRef = useRef(false);
  // Chuyển chữ viết tay → công thức chuẩn: nguồn nét (hoặc công thức đang sửa)
  const [convertCtx, setConvertCtx] = useState<{
    source: Stroke[];
    editing?: { id: string; latex: string; text: string } | null;
    initialTab?: 'VISUAL' | 'GRADE';
  } | null>(null);

  // Vị trí và trạng thái của Nút công cụ AI đa năng (Draggable Radial AI Hub)
  const [aiHubPos, setAiHubPos] = useState<{ x: number; y: number } | null>(null);
  const aiFailNoticeRef = useRef(false);
  const pendingVizRef = useRef(false);
  const vizRef = useRef<() => void>(() => undefined);
  const [isRadialOpen, setIsRadialOpen] = useState<boolean>(false);
  const isDraggingAiHubRef = useRef<boolean>(false);
  const aiHubDragOriginRef = useRef<{ startX: number; startY: number; initX: number; initY: number } | null>(null);

  const [boardScale, setBoardScale] = useState(1);
  // lớp học BYOD
  const room = useClassroom();
  /** bảng đang ghép với một tiết của trang quản lý (null = bảng độc lập như trước) */
  const [session, setSession] = useState<BoardSession | null>(null);
  const [isClassroomOpen, setIsClassroomOpen] = useState(false);
  // hình dựng từ đề bài: hộp thoại nhập đề / bảng dụng cụ vẽ thêm
  const [geoPanel, setGeoPanel] = useState<{ mode: 'new'; text?: string } | { mode: 'edit'; id: string } | null>(null);
  const [geoPickCfg, setGeoPickCfg] = useState<GeoPickConfig | null>(null);
  // AI hub phân tầng: bộ điều khiển hình đang chọn + yêu cầu mở hub tại tầng 'Vẽ hình'
  const [geoCtl, setGeoCtl] = useState<GeoController | null>(null);
  const [geoCoachOpen, setGeoCoachOpen] = useState(false);
  // yêu cầu bằng lời đang chờ áp lên một hình (hình được bật lên trước, bộ điều khiển đăng ký sau)
  const pendingReqRef = useRef<{ id: string; sources: string[] } | null>(null);
  const [hubOpenAt, setHubOpenAt] = useState<{ path: string[]; nonce: number; at?: { x: number; y: number } } | null>(null);
  // tọa độ màn hình ngay bên phải một đối tượng trên bảng (để mở đĩa AI cạnh hình, không đè lên đề)
  const screenBeside = (q: Stroke) => {
    const r = canvasRef.current?.getBoundingClientRect();
    if (!r || !q.typeset) return undefined;
    const x = q.points[0].x + q.typeset.w;
    const y = q.points[0].y + q.typeset.h / 2;
    return { x: r.left + (x / 1200) * r.width + 140, y: r.top + (y / boardHRef.current) * r.height };
  };
  // khóa môn học (bộ chọn phân môn nhanh): ép ngữ cảnh nhận diện cho bộ biên dịch AI
  const [subjectLock, setSubjectLock] = useState<Subject | null>(null);
  // phương án thay thế khi hình phác thảo mơ hồ (Tap & Swap)
  const [sketchAlts, setSketchAlts] = useState<{ label: string; run: () => void }[] | null>(null);
  const boardWrapRef = useRef<HTMLDivElement | null>(null);
  const [activeBlueprint, setActiveBlueprint] = useState<SimulationBlueprint | null>(initialBlueprint);
  // Bảng luôn được gắn sẵn (chỉ ẩn khi sang Mode 02/03), nên khi Mode 03 đẩy bài mới lên thì phải nạp lại mẫu.
  useEffect(() => {
    if (initialBlueprint) setActiveBlueprint(initialBlueprint);
  }, [initialBlueprint]);
  const [isLoading, setIsLoading] = useState(false);
  const [thumbnailUrl, setThumbnailUrl] = useState<string | null>(null);
  const [formulaInput, setFormulaInput] = useState<string>('');
  const [editingText, setEditingText] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  /** nhãn "AI đã nhận ra …" nổi trên hình vừa chuyển từ nét vẽ, tự tắt sau ~2,6 s */
  const [recogChip, setRecogChip] = useState<{ key: string; text: string; x: number; y: number; side?: boolean; dx?: number; dy?: number } | null>(null);
  const recogChipRef = useRef<HTMLDivElement>(null);

  // Tự động phân loại intent: Trực quan hóa công thức hay Chấm bài học sinh
  const detectedLassoIntent: LassoIntentResult | null = useMemo(() => {
    if (selectedStrokes.length === 0) return null;
    const activeFormula = formulaInput || aiVisionResult?.lines.map((l) => l.latex).join(' ') || instantResult?.lines.map((l) => l.latex).join(' ') || '';
    return classifyLassoIntent(selectedStrokes.filter((q) => !isHighlight(q)), activeFormula, subjectLock || undefined);
  }, [selectedStrokes, formulaInput, aiVisionResult, instantResult, subjectLock]);

  // Ergonomic Split-View Dock & Voice & QR Recap States (v3.0)
  const [isSplitView, setIsSplitView] = useState<boolean>(true);
  const [isVoiceListening, setIsVoiceListening] = useState<boolean>(false);
  const [voiceNotice, setVoiceNotice] = useState<string | null>(null);
  const [isVoiceQaOpen, setIsVoiceQaOpen] = useState<boolean>(false);
  const [voiceQaQuery, setVoiceQaQuery] = useState<string>('');
  // tăng mỗi lần giọng nói thu được câu hỏi để thẻ hỏi đáp tự gửi ngay
  const [voiceQaNonce, setVoiceQaNonce] = useState<number>(0);
  // giá trị tham số mô phỏng đang hiển thị, để AI biết "đang kéo tới đâu" khi trả lời
  const [simParams, setSimParams] = useState<Record<string, number>>({});
  // tham số do hành động set_param của Hỏi đáp AI đặt; SimulationWidget áp qua remoteParams
  const [aiParams, setAiParams] = useState<Record<string, number>>({});
  const [isQrModalOpen, setIsQrModalOpen] = useState<boolean>(false);

  // Hologram On-Board Overlay vs Split-View Dock States
  const [displayMode, setDisplayMode] = useState<'HOLOGRAM' | 'DOCK'>('HOLOGRAM');
  const [holoPosition, setHoloPosition] = useState<{ x: number; y: number }>({ x: 580, y: HOLO_TOP });
  const journal = useBoardJournal(
    strokes,
    currentStroke.length > 0,
    activeBlueprint ? { key: activeBlueprint, template: activeBlueprint.templateId, x: holoPosition.x, y: holoPosition.y } : null,
  );
  const [holoScale, setHoloScale] = useState<number>(1.0);

  // ---- Thu phóng / di chuyển bảng, nhiều trang, chữ, toàn màn hình (như các bảng trắng trực tuyến) ----
  // Bảng phủ kín khung (không khóa 16:9): rộng 1200 đơn vị, cao theo tỉ lệ khung; kéo dài được xuống dưới (nút hoặc tự dài khi viết gần mép dưới)
  const [wrapSz, setWrapSz] = useState({ w: 1200, h: 675 });
  const [extraH, setExtraH] = useState(0);
  const contentBottom = useMemo(() => {
    let b = 0;
    for (const s of strokes) {
      const y0 = s.points[0]?.y ?? 0;
      b = Math.max(b, y0 + (s.typeset?.h ?? 0));
      for (const p of s.points) if (p.y > b) b = p.y;
    }
    return b;
  }, [strokes]);
  const boardH = boardHeight(wrapSz.w, wrapSz.h, extraH, contentBottom);
  const boardHRef = useRef(boardH);
  boardHRef.current = boardH;
  /** chiều cao tờ giấy tính bằng px khung khi chưa phóng */
  const paperH = (el: HTMLElement | null) => ((el?.clientWidth || 1200) * boardHRef.current) / 1200;
  const [view, setViewState] = useState<BoardView>(FIT_VIEW);
  const viewRef = useRef<BoardView>(FIT_VIEW);
  const applyView = (v: BoardView) => {
    const el = boardWrapRef.current;
    const next = clampView(v, el?.clientWidth || 1200, el?.clientHeight || 675, paperH(el));
    viewRef.current = next;
    setViewState(next);
  };
  const panRef = useRef<{ id: number; sx: number; sy: number; tx: number; ty: number } | null>(null);
  const spaceDownRef = useRef(false);
  const gestureRef = useRef<{ touches: Map<number, { x: number; y: number }>; active: boolean; d0: number; k0: number; mid0: { x: number; y: number }; v0: BoardView }>({
    touches: new Map(),
    active: false,
    d0: 1,
    k0: 1,
    mid0: { x: 0, y: 0 },
    v0: FIT_VIEW,
  });
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [pages, setPages] = useState<Stroke[][]>([[]]);
  // tài nguyên (slide/bài tập/đề) mở trên bảng; ảnh trang đưa lên bảng vẽ lại khi tải xong
  const [viewerId, setViewerId] = useState<string | null>(null);
  const [viewerState, setViewerState] = useState<{page: number; pages: number} | null>(null);
  const [remotePage, setRemotePage] = useState<{page: number; nonce: number} | null>(null);
  // bảng đặt ở lớp: /?cho-ghep=1 bật chế độ chờ ghép (nhớ trên máy bảng); chưa ghép thì luôn hiện QR để giáo viên quét
  const [kiosk, setKiosk] = useState(false);
  useEffect(() => {
    try {
      const q = new URLSearchParams(window.location.search).get('cho-ghep');
      if (q === '1') window.localStorage.setItem('board_kiosk', '1');
      if (q === '0') window.localStorage.removeItem('board_kiosk');
      setKiosk(window.localStorage.getItem('board_kiosk') === '1');
    } catch {
      setKiosk(new URLSearchParams(window.location.search).get('cho-ghep') === '1');
    }
  }, []);
  const [imageTick, setImageTick] = useState(0);
  const boardImage = useMemo(() => createBoardImageLoader(() => setImageTick((t) => t + 1)), []);
  const [pageIdx, setPageIdx] = useState(0);
  const [textDraft, setTextDraft] = useState<{ x: number; y: number; value: string } | null>(null);

  // Chế độ trực quan hình học tự động: khi vẽ xong đa giác/khối 3D, tự biến nét vẽ thành mô hình tương tác tại chỗ
  const [isGeometryLiveMode, setIsGeometryLiveMode] = useState<boolean>(initialGeometryLiveMode);
  const autoGeoTimerRef = useRef<NodeJS.Timeout | null>(null);
  const liveConvertRef = useRef<((ink: Stroke[], auto: boolean) => boolean) | null>(null);
  /** nét vẽ thêm lên hình phẳng đã dựng: thành một phần của hình đó; trả các nét còn lại (chưa dùng) */
  const liveAttachRef = useRef<((ink: Stroke[]) => Stroke[]) | null>(null);
  const strokesRef = useRef<Stroke[]>([]);
  useEffect(() => {
    strokesRef.current = strokes;
  }, [strokes]);
  useEffect(() => {
    return () => {
      if (autoGeoTimerRef.current) clearTimeout(autoGeoTimerRef.current);
    };
  }, []);
  /**
   * Chế độ Trực quan: chuyển CẢ cụm nét của lần vẽ vừa rồi (các nét vẽ liền nhau, chạm/gần nhau) thành một hình.
   * `auto`: do dừng tay (bộ hẹn giờ) — chữ viết, nét hở thì để nguyên; bấm "Thành hình" là yêu cầu rõ ràng nên chuyển như "Vẽ hình".
   */
  const convertLiveNow = (auto = false): boolean => {
    if (autoGeoTimerRef.current) clearTimeout(autoGeoTimerRef.current);
    autoGeoTimerRef.current = null;
    // nét vẽ THÊM lên hình đã dựng (đường cao, trung tuyến, đường tròn…) thành một phần của chính hình đó, không phải mực rời hay hình riêng
    const session = recentSession(strokesRef.current.slice(-60).filter((s) => !s.typeset));
    const rest = liveAttachRef.current?.(session) ?? session;
    // chỉ cụm nét vừa vẽ (chạm/gần nét cuối), không gom chữ viết cũ ở chỗ khác rồi xóa mất khi thay bằng hình
    const recent = recentShapeCluster(rest);
    // cùng đường nhận dạng với "Vẽ hình" của AI hub → hình giữ tính chất khi tương tác
    const made = recent.length >= 1 && !!liveConvertRef.current?.(recent, auto);
    return made || rest.length < session.length;
  };
  const isDraggingHoloRef = useRef(false);
  const holoDragStartRef = useRef<{ startX: number; startY: number; origX: number; origY: number }>({
    startX: 0,
    startY: 0,
    origX: 0,
    origY: 0,
  });
  const activeHoloPointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchStartDistRef = useRef<number>(0);
  const pinchStartScaleRef = useRef<number>(1.0);
  const isPinchingHoloRef = useRef<boolean>(false);
  const isResizingHoloRef = useRef<boolean>(false);
  const holoResizeStartRef = useRef<{ startX: number; startY: number; origScale: number }>({
    startX: 0,
    startY: 0,
    origScale: 1.0,
  });

  const handleHoloPointerDownAnywhere = (e: React.PointerEvent) => {
    // bảng phấn: mô hình cố định cạnh chữ (phấn / tay chạm vào không kéo, không phóng)
    if (chalkActive()) return;
    const target = e.target as HTMLElement;
    if (target.closest('input, button, select, textarea, [data-interactive="true"]')) {
      return;
    }
    e.preventDefault();
    e.stopPropagation();
    try {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    } catch {}

    // chuột chỉ có một con trỏ: bỏ con trỏ cũ còn sót (mất pointerup) kẻo lần nhấn sau bị tính là hai ngón → chụm phóng to
    if (e.pointerType !== 'touch') {
      activeHoloPointersRef.current.clear();
      isPinchingHoloRef.current = false;
    }
    activeHoloPointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (activeHoloPointersRef.current.size === 2) {
      // 2 ngón tay chạm cùng lúc: kích hoạt cử chỉ chụm hai ngón phóng to/thu nhỏ (pinch-to-zoom)
      const pts = Array.from(activeHoloPointersRef.current.values());
      pinchStartDistRef.current = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      pinchStartScaleRef.current = holoScale;
      isPinchingHoloRef.current = true;
      isDraggingHoloRef.current = false;
    } else if (activeHoloPointersRef.current.size === 1) {
      // 1 ngón tay / bút: di chuyển vị trí mô phỏng trên bảng
      isDraggingHoloRef.current = true;
      isPinchingHoloRef.current = false;
      holoDragStartRef.current = {
        startX: e.clientX,
        startY: e.clientY,
        origX: holoPosition.x,
        origY: holoPosition.y,
      };
    }
  };

  const handleHoloGripDown = (e: React.PointerEvent) => {
    handleHoloPointerDownAnywhere(e);
  };

  const handleHoloGripMove = (e: React.PointerEvent) => {
    if (activeHoloPointersRef.current.has(e.pointerId)) {
      activeHoloPointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }

    if (isPinchingHoloRef.current && activeHoloPointersRef.current.size >= 2) {
      const pts = Array.from(activeHoloPointersRef.current.values());
      const currentDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      if (pinchStartDistRef.current > 10) {
        const factor = currentDist / pinchStartDistRef.current;
        const targetScale = Math.max(0.5, Math.min(2.5, Number((pinchStartScaleRef.current * factor).toFixed(2))));
        setHoloScale(targetScale);
      }
      return;
    }

    if (isResizingHoloRef.current) {
      const dx = (e.clientX - holoResizeStartRef.current.startX) / (boardScale || 1);
      const dy = (e.clientY - holoResizeStartRef.current.startY) / (boardScale || 1);
      const deltaScale = (dx + dy) / 380;
      const targetScale = Math.max(0.5, Math.min(2.5, Number((holoResizeStartRef.current.origScale + deltaScale).toFixed(2))));
      setHoloScale(targetScale);
      return;
    }

    if (isDraggingHoloRef.current) {
      const dx = (e.clientX - holoDragStartRef.current.startX) / (boardScale || 1);
      const dy = (e.clientY - holoDragStartRef.current.startY) / (boardScale || 1);
      setHoloPosition({
        x: Math.max(0, Math.min(1000, Math.round(holoDragStartRef.current.origX + dx))),
        y: Math.max(0, Math.min(550, Math.round(holoDragStartRef.current.origY + dy))),
      });
    }
  };

  const handleHoloGripUp = (e: React.PointerEvent) => {
    activeHoloPointersRef.current.delete(e.pointerId);
    if (activeHoloPointersRef.current.size < 2) {
      isPinchingHoloRef.current = false;
    }
    if (activeHoloPointersRef.current.size === 0) {
      isDraggingHoloRef.current = false;
      isResizingHoloRef.current = false;
    }
    try {
      (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {}
  };

  const handleHoloResizeHandleDown = (e: React.PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    } catch {}
    isResizingHoloRef.current = true;
    isDraggingHoloRef.current = false;
    isPinchingHoloRef.current = false;
    holoResizeStartRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origScale: holoScale,
    };
  };

  const handleHoloWheelZoom = (e: React.WheelEvent) => {
    // cuộn hai ngón trên bàn di chuột/chuột thường chỉ là cuộn; chụm (Ctrl/⌘ + cuộn) mới phóng to thu nhỏ
    if (!e.ctrlKey && !e.metaKey) return;
    e.stopPropagation();
    const delta = -e.deltaY * 0.0018;
    setHoloScale((prev) => Math.max(0.5, Math.min(2.5, Number((prev + delta).toFixed(2)))));
  };

  // OCR Verification Modal States
  const [isOcrReviewOpen, setIsOcrReviewOpen] = useState(false);
  const [pendingBlueprint, setPendingBlueprint] = useState<SimulationBlueprint | null>(null);
  const [reviewFormula, setReviewFormula] = useState<string>('');
  const [reviewConfidence, setReviewConfidence] = useState<number>(0.98);
  const [reviewThumbnailUrl, setReviewThumbnailUrl] = useState<string | null>(null);
  const [reviewAlternatives, setReviewAlternatives] = useState<string[]>([]);
  // Temporal Scene Chunking (Pre-Clear Commit) để bảo toàn bài học cả tiết qua các lần xóa bảng
  const [recordedScenes, setRecordedScenes] = useState<Array<{
    id: string;
    timestamp: number;
    strokeCount: number;
    recognizedLatex?: string;
    templateId?: string;
    previewSummary: string;
  }>>([]);

  // Auto-Ink Calligraphy & 450ms Shimmer States (Apple-Keynote Showcase)
  const [activeAutoScene, setActiveAutoScene] = useState<string | null>(null);
  const [isAutoInking, setIsAutoInking] = useState<boolean>(false);
  const [isCompilingShimmer, setIsCompilingShimmer] = useState<boolean>(false);
  const [compilingScene, setCompilingScene] = useState<AutoInkScene | null>(null);
  const animationFrameRef = useRef<number | null>(null);

  // Studio Handwriting Recorder & Tracing Guide States
  const [isStudioRecorderOpen, setIsStudioRecorderOpen] = useState<boolean>(false);
  const [showWatermarkGuide, setShowWatermarkGuide] = useState<boolean>(false);
  const [selectedRecordSlot, setSelectedRecordSlot] = useState<string>('SCENE_1_PHYSICS');
  const [recorderNotice, setRecorderNotice] = useState<string | null>(null);
  const [hasCustomSlots, setHasCustomSlots] = useState<Record<string, boolean>>({});
  // "Về nét mẫu" xóa hẳn bản đã thu: phải bấm hai lần
  const [confirmResetSlot, setConfirmResetSlot] = useState<string | null>(null);
  const slotName = (id: string) => AUTO_INK_SCENES.find((x) => x.id === id)?.shortLabel.replace(/^\d+\.\s*/, '') ?? id;

  // Hydrate custom handwriting slots from both localStorage and server disk API
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const initialSlots: Record<string, boolean> = {};
    const localPendingUpload: Record<string, any> = {};

    AUTO_INK_SCENES.forEach((s) => {
      const localVal = localStorage.getItem(`socratic_user_ink_${s.id}`);
      if (localVal) {
        initialSlots[s.id] = true;
        try {
          localPendingUpload[s.id] = JSON.parse(localVal);
        } catch {}
      }
    });
    setHasCustomSlots(initialSlots);

    // Fetch disk-saved ink from API to guarantee cross-reload persistence
    if (process.env.NODE_ENV === 'test') return;

    fetch('/api/v1/canvas/user-ink')
      .then((res) => (res.ok ? res.json() : {}))
      .then((diskData: Record<string, any>) => {
        if (!diskData || typeof diskData !== 'object') return;
        const updatedSlots = { ...initialSlots };

        Object.keys(diskData).forEach((slotId) => {
          if (diskData[slotId] && Array.isArray(diskData[slotId])) {
            updatedSlots[slotId] = true;
            try {
              localStorage.setItem(`socratic_user_ink_${slotId}`, JSON.stringify(diskData[slotId]));
            } catch {}
          }
        });

        // If local storage had takes not yet on server disk, upload them now
        const slotsToSyncToDisk: Record<string, any> = {};
        Object.keys(localPendingUpload).forEach((slotId) => {
          if (!diskData[slotId]) {
            slotsToSyncToDisk[slotId] = localPendingUpload[slotId];
          }
        });

        if (Object.keys(slotsToSyncToDisk).length > 0) {
          fetch('/api/v1/canvas/user-ink', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ allSlots: slotsToSyncToDisk }),
          }).catch((err) => console.warn('Sync to disk error:', err));
        }

        setHasCustomSlots(updatedSlots);
      })
      .catch((err) => console.warn('Failed to load user saved ink from disk:', err));
  }, []);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef(false);

  // Debug Preview Thumbnail & Instant Recognition Engine (Off-screen render & < 30ms OCR)
  // Chạy lại khi ĐỔI vùng chọn (tập nét khác), không chạy lại khi chỉ kéo vùng chọn đi chỗ khác: trước đây mỗi lần kéo là đọc lại,
  // gọi AI lại, báo lỗi lại — và kết quả của vùng cũ ("y = x + 1") còn dính sang vùng mới (khoanh tam giác vẫn hiện y = x + 1).
  const selKey = sourceStrokes(selectedStrokes).map((s) => s.id).join('|');
  const lastSelKeyRef = useRef('');
  /** AI xét vùng đang khoanh có hình vẽ không; null = AI không trả lời được */
  const verdictRef = useRef<{ key: string; drawing: boolean | null } | null>(null);
  useEffect(() => {
    let alive = true;
    const src = sourceStrokes(selectedStrokes);
    if (src.length > 0 && selKey !== lastSelKeyRef.current) {
      lastSelKeyRef.current = selKey;
      setAiVisionResult(null);
      setInstantResult(null);
      setFormulaInput('');
    }
    if (src.length > 0) {
      exportIsolatedWebp(src)
        .then((res) => {
          if (alive) setThumbnailUrl(res.dataUrl);
        })
        .catch((err) => {
          console.warn('Thumbnail generation failed:', err);
          if (alive) setThumbnailUrl(null);
        });

      let fallbackFormula = '';
      let isSketchModel = false;
      /** tên hình đang điền tạm vào ô: AI nói vùng này chỉ có chữ thì chữ thay tên hình */
      let isShape = false;
      const words = isWriting(src);
      formulaTouchedRef.current = false;
      try {
        // Ưu tiên kiểm tra hình khối 3D hoặc đa giác phẳng 2D trước khi nhận dạng chữ viết tay,
        // tránh việc bộ nhận dạng ký tự biến hình lập phương hoặc tam giác thành các ký tự rời rạc.
        // Nhiều nét chữ tiếng Việt (tên mô phỏng) hay bị nhầm thành khối hình: nếu chữ đọc ra gần tên một mô phỏng thì ưu tiên chữ.
        const localTry = recognizeLocal(src);
        const localLatex = localTry?.lines.map((l) => l.latex).join(' ') ?? '';
        const textHit = words || (looksLikeWords(localLatex) && !!matchViName(localLatex));
        const frame = frameStrokes(src); // bỏ nhãn đỉnh/dấu góc vuông viết kèm
        const model = textHit ? null : sketchModelName(src, subjectLock, words);
        isSketchModel = !!model;
        const solidSk = !textHit && !isSketchModel && (detectSolidSketch(src) ?? (frame.length < src.length ? detectSolidSketch(frame) : null));
        const planeSk = !textHit && !isSketchModel && !solidSk && frame.length >= 1 && frame.length <= 8 ? detectPlaneShapeFromStrokes(frame) : null;
        // đường tròn vẽ tay đủ lớn (chữ O, số 0 viết tay thì nhỏ): là hình, không đọc thành chữ
        const circSk = !textHit && !isSketchModel && !solidSk && !planeSk ? detectCircleSketch(frame) : null;
        const roundSk = !textHit && !isSketchModel && !solidSk && !planeSk ? detectRoundSketch(frame) : null;
        isShape = isSketchModel || (!!roundSk && roundSk.kind !== 'ellipse') || (!!circSk && circSk.r >= 45) || (!!solidSk && solidSk.confidence >= 0.72) || (!!planeSk && planeSk.confidence >= 0.78);
        if (isSketchModel) {
          if (alive) {
            setInstantResult(null);
            setFormulaInput((prev) => (!prev.trim() ? model! : prev));
          }
        } else if (roundSk && roundSk.kind !== 'ellipse') {
          if (alive) {
            setInstantResult(null);
            setFormulaInput((prev) => (!prev.trim() ? ({ cylinder: 'Hình trụ', cone: 'Hình nón', frustum: 'Hình nón cụt', sphere: 'Hình cầu', hemisphere: 'Nửa hình cầu' } as Record<string, string>)[roundSk.kind] : prev));
          }
        } else if (circSk && circSk.r >= 45) {
          if (alive) {
            setInstantResult(null);
            setFormulaInput((prev) => (!prev.trim() ? 'Đường tròn' : prev));
          }
        } else if (solidSk && solidSk.confidence >= 0.72) {
          if (alive) {
            setInstantResult(null);
            // nhãn = tên hình SẼ dựng ra (cùng đường với Vẽ hình), không phải tên loại khối cố định
            setFormulaInput((prev) => (!prev.trim() ? sketchSolidTitle(solidSk) ?? SOLID_TITLES[solidSk.kind] : prev));
          }
        } else if (planeSk && planeSk.confidence >= 0.78) {
          if (alive) {
            setInstantResult(null);
            setFormulaInput((prev) => (!prev.trim() ? sketchPlaneTitle(planeSk) ?? planeSk.title : prev));
          }
        } else {
          const res = localTry;
          if (res && res.lines.length > 0 && res.lines.some((l) => l.latex.trim().length > 0)) {
            if (alive) {
              setInstantResult(res);
              const fullLatex = res.lines.map((l) => l.latex).join(' \\\\ ');
              // Bản cục bộ chỉ là DỰ PHÒNG: không điền vào ô công thức ngay, chờ Vision; nếu Vision hỏng mới dùng.
              // Chữ tiếng Việt không phải công thức thì không đưa chuỗi ký tự đọc bừa vào ô.
              const wordy = looksLikeWords(fullLatex);
              const viName = wordy ? matchViName(fullLatex) : null;
              fallbackFormula = wordy ? (viName ? viName.canon : '') : fullLatex;
            }
          } else {
            if (alive) setInstantResult(null);
          }
        }
      } catch (err) {
        if (alive) setInstantResult(null);
      }

      // Khởi tạo vị trí Nút AI nổi phía trên cụm nét vẽ
      const bb = bboxOfStrokes(src);
      setAiHubPos((prev) => {
        if (prev) return prev;
        return {
          x: Math.max(60, Math.min(1140, (bb.x0 + bb.x1) / 2)),
          y: Math.max(60, bb.y0 - 54),
        };
      });

      // Tự động kích hoạt Gemini Vision ở chế độ chạy nền ngay khi giáo viên khoanh Lasso
      setIsAiVisionScanning(true);
      visionPendingRef.current = true;
      const visionP = recognizeWithAi(src);
      visionPromiseRef.current = visionP;
      visionP
        .then((aiRes) => {
          visionPendingRef.current = false;
          if (!alive) return;
          verdictRef.current = { key: selKey, drawing: aiRes?.drawing ?? null };
          setIsAiVisionScanning(false);
          if (words && aiRes?.drawing) {
            // dáng nét giống chữ nhưng AI thấy là hình vẽ (cuộn dây vẽ một mạch): đặt lại tên hình
            const model = sketchModelName(src, subjectLock, false);
            isShape = !!model;
            if (model && !formulaTouchedRef.current) setFormulaInput(model);
          }
          if (!aiRes || aiRes.lines.length === 0) {
            // Vision không dùng được (không khóa, hết hạn mức, lỗi mạng): dùng bản đọc cục bộ và nói rõ lý do
            // báo MỘT lần mỗi buổi (trước đây mỗi lần khoanh lại hiện băng đỏ kèm hướng dẫn cho lập trình viên)
            // đang có thông báo khác (VD "Đang chiếu Bài 1") thì không đè lên — để lần khoanh sau mới báo
            if (lastAiFailure && !aiFailNoticeRef.current && !infoShownRef.current) {
              aiFailNoticeRef.current = true;
              flashInfo(lastAiFailure, 6000);
            }
            if (!isShape && fallbackFormula && !formulaTouchedRef.current) setFormulaInput((prev) => (prev.trim() ? prev : fallbackFormula));
          }
          if (aiRes && aiRes.lines.length > 0) {
            setAiVisionResult(aiRes);
            const aiLatex = aiRes.lines.map((l) => l.latex).join(' \\\\ ');
            if (aiLatex.trim() && (!isShape || aiRes.drawing === false) && !formulaTouchedRef.current) {
              // Vision đọc chữ có thể sai dấu ("con lốc kép"): nếu gần tên một mô phỏng thì dùng tên chuẩn
              const aiPlain = aiRes.lines.map((l) => l.text).join(' ');
              const aiViName = looksLikeWords(aiPlain) ? matchViName(aiPlain) : null;
              setFormulaInput(aiViName ? aiViName.canon : aiLatex);
            }
          }
        })
        .catch(() => {
          visionPendingRef.current = false;
          if (!alive) return;
          setIsAiVisionScanning(false);
          if (fallbackFormula && !formulaTouchedRef.current) setFormulaInput((prev) => (prev.trim() ? prev : fallbackFormula));
        });
    } else {
      setThumbnailUrl(null);
      setInstantResult(null);
      setAiVisionResult(null);
      setIsAiVisionScanning(false);
      setAiHubPos(null);
      setIsRadialOpen(false);
      lastSelKeyRef.current = '';
    }
    return () => {
      alive = false;
    };
  }, [selKey]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!pendingVizRef.current || !selKey) return;
    pendingVizRef.current = false;
    // chờ bộ đọc nhanh điền xong chữ của vùng (vài chục ms) rồi dựng
    const t = setTimeout(() => vizRef.current(), 350);
    return () => clearTimeout(t);
  }, [selKey]);
  useEffect(() => {
    // đổi sang công cụ khác thì bỏ ý định "khoanh rồi dựng"
    if (tool !== 'LASSO') pendingVizRef.current = false;
  }, [tool]);

  // ---- Vẽ nét: làm mượt bằng đường cong bậc 2 qua trung điểm; có áp lực bút thì đổi độ dày theo từng đoạn ----
  // straight: nét của công cụ Hình (chữ nhật, vuông, tam giác, mũi tên, tròn) nối thẳng các đỉnh; làm mượt như nét bút sẽ bo tròn góc thành hình giọt nước
  const paintStroke = (ctx: CanvasRenderingContext2D, pts: Point[], color: string, width: number, straight = false) => {
    if (pts.length < 2) return;
    ctx.strokeStyle = color;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const pressured = pts.some((p) => p.p !== undefined && p.p > 0 && p.p !== 0.5);
    if (pressured) {
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1];
        const b = pts[i];
        const pr = ((a.p ?? 0.5) + (b.p ?? 0.5)) / 2;
        ctx.lineWidth = Math.max(0.8, width * (0.45 + 1.1 * pr));
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
      return;
    }
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    if (pts.length === 2 || straight) {
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    } else {
      for (let i = 1; i < pts.length - 1; i++) {
        const mx = (pts[i].x + pts[i + 1].x) / 2;
        const my = (pts[i].y + pts[i + 1].y) / 2;
        ctx.quadraticCurveTo(pts[i].x, pts[i].y, mx, my);
      }
      const last = pts[pts.length - 1];
      ctx.lineTo(last.x, last.y);
    }
    ctx.stroke();
  };

  // Lớp nền đã vẽ sẵn (giấy + lưới + nét đã chốt): chỉ vẽ lại khi các thứ này đổi, còn nét đang viết chỉ chồng lên trên
  // bảng kéo dài: giữ bộ đệm ≤ ~24 triệu điểm ảnh (canvas quá lớn làm trình duyệt hết bộ nhớ hoặc vẽ trắng)
  const bufQ = Math.min(bufferQuality(view.k), Math.sqrt(24e6 / (1200 * boardH)));
  const baseCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const baseKeyRef = useRef<unknown[] | null>(null);
  // Chỉ những nét VẼ LÊN CANVAS (ảnh trang, nét mực). Hình dựng, chữ gõ là SVG/HTML riêng: xoay, kéo đỉnh, kéo hình
  // không được làm vẽ lại cả lớp nền (lưới + mọi nét) mỗi lần con trỏ nhích — trước đây xoay hình không gian bị giật vì thế.
  const paintRef = useRef<Stroke[]>([]);
  const paintStrokes = useMemo(() => {
    const next = strokes.filter((s) => s.image || !s.typeset);
    const prev = paintRef.current;
    if (next.length === prev.length && next.every((s, k) => s === prev[k])) return prev;
    paintRef.current = next;
    return next;
  }, [strokes]);

  const renderBase = useCallback(
    (w: number, h: number, q = 1) => {
      let base = baseCanvasRef.current;
      if (!base) {
        base = document.createElement('canvas');
        baseCanvasRef.current = base;
      }
      if (base.width !== Math.round(w * q) || base.height !== Math.round(h * q)) {
        base.width = Math.round(w * q);
        base.height = Math.round(h * q);
      }
      const ctx = base.getContext('2d');
      if (!ctx) return null;
      ctx.setTransform(q, 0, 0, q, 0, 0);
      ctx.clearRect(0, 0, w, h);

      // Warm Alabaster Paper Surface Fill
      ctx.fillStyle = '#F8F7F4';
      ctx.fillRect(0, 0, w, h);

      // 1. Grid pattern
      if (gridPattern === 'DOTS') {
        ctx.fillStyle = '#E5E3DC';
        ctx.beginPath();
        for (let x = 20; x < w; x += 28) {
          for (let y = 20; y < h; y += 28) {
            ctx.moveTo(x + 1.2, y);
            ctx.arc(x, y, 1.2, 0, Math.PI * 2);
          }
        }
        ctx.fill();
      } else if (gridPattern === 'GRID') {
        ctx.strokeStyle = '#EFECE6';
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let x = 0; x < w; x += 32) {
          ctx.moveTo(x, 0);
          ctx.lineTo(x, h);
        }
        for (let y = 0; y < h; y += 32) {
          ctx.moveTo(0, y);
          ctx.lineTo(w, y);
        }
        ctx.stroke();
      }

      // 1b. Tracing watermark guide (phòng thu nét)
      if (showWatermarkGuide) {
        ctx.save();
        ctx.strokeStyle = 'rgba(100, 116, 139, 0.38)';
        ctx.fillStyle = 'rgba(100, 116, 139, 0.65)';
        ctx.lineWidth = 1.8;
        ctx.setLineDash([4, 4]);
        const targetPreset = AUTO_INK_SCENES.find((s) => s.id === selectedRecordSlot);
        if (targetPreset) {
          for (const stroke of targetPreset.strokes) {
            if (stroke.points.length > 1) {
              ctx.beginPath();
              ctx.moveTo(stroke.points[0].x, stroke.points[0].y);
              for (let i = 1; i < stroke.points.length; i++) ctx.lineTo(stroke.points[i].x, stroke.points[i].y);
              ctx.stroke();
            }
          }
        }
        ctx.setLineDash([]);
        ctx.fillStyle = '#475569';
        ctx.font = 'bold 11px "JetBrains Mono", monospace';
        ctx.fillText(`Viền mờ hướng dẫn: viết đè theo nét đứt, xong bấm “Lưu bản viết này”`, 24, 28);
        ctx.restore();
      }

      // 2. Committed strokes (trang tài nguyên đưa lên bảng vẽ trước, nét viết nằm trên)
      const selIds = new Set(shownPick.map((s) => s.id));
      for (const stroke of paintStrokes) {
        if (!stroke.image || !stroke.typeset) continue;
        const { x, y } = stroke.points[0];
        const { w: iw, h: ih } = stroke.typeset;
        const got = boardImage(stroke.image);
        if (got.state === 'ready') ctx.drawImage(got.img, x, y, iw, ih);
        else {
          ctx.fillStyle = '#E7E5E4';
          ctx.fillRect(x, y, iw, ih);
          ctx.fillStyle = '#78716C';
          ctx.font = '16px sans-serif';
          ctx.fillText(got.state === 'error' ? `Trang ${stroke.image.page + 1} (chưa tải được ảnh)` : 'Đang tải trang…', x + 16, y + 32);
        }
        if (selIds.has(stroke.id)) {
          ctx.strokeStyle = '#2563EB';
          ctx.lineWidth = 2;
          ctx.strokeRect(x - 2, y - 2, iw + 4, ih + 4);
        }
      }
      // dạ quang vẽ trước (nằm DƯỚI mực như bút dạ thật), rồi mới tới nét mực
      for (const pass of [true, false]) {
        for (const stroke of paintStrokes) {
          if (stroke.typeset || stroke.points.length < 2 || isHighlight(stroke) !== pass) continue;
          const isSelected = selIds.has(stroke.id);
          if (stroke.circle) {
            // phần trọng tâm thầy cô khoanh: nền sáng vàng trong vòng, viền cam
            ctx.save();
            ctx.beginPath();
            stroke.points.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
            ctx.closePath();
            ctx.fillStyle = 'rgba(250, 204, 21, 0.28)';
            ctx.fill();
            ctx.restore();
          }
          if (pass) paintStroke(ctx, stroke.points, isSelected ? 'rgba(37, 99, 235, 0.22)' : stroke.color, stroke.width);
          else paintStroke(ctx, stroke.points, isSelected ? '#2563EB' : stroke.color, stroke.width + (isSelected ? 2 : 0), isShapeToolStroke(stroke));
        }
      }
      return base;
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [paintStrokes, shownPick, gridPattern, showWatermarkGuide, selectedRecordSlot, imageTick],
  );

  // Redraw: blit lớp nền rồi vẽ nét đang viết / hình xem trước / vòng lasso / vòng tẩy
  const redraw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const key = [paintStrokes, shownPick, gridPattern, showWatermarkGuide, selectedRecordSlot, imageTick, canvas.width, canvas.height];
    const prevKey = baseKeyRef.current;
    let base = baseCanvasRef.current;
    if (!base || !prevKey || prevKey.length !== key.length || key.some((k, i) => k !== prevKey[i])) {
      base = renderBase(canvas.width / bufQ, canvas.height / bufQ, bufQ);
      baseKeyRef.current = key;
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (base) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(base, 0, 0);
    }
    ctx.setTransform(bufQ, 0, 0, bufQ, 0, 0); // từ đây vẽ theo tọa độ bảng (rộng 1200, cao boardH)

    // 3. Active freehand stroke
    if (currentStroke.length > 1) {
      ctx.save();
      if (tool === 'LASSO') {
        // Chọn bằng khung chữ nhật: hộp bao của đường kéo (kéo chéo ra đúng khung; khoanh vòng cũng ra khung bao quanh)
        const xs = currentStroke.map((q) => q.x);
        const ys = currentStroke.map((q) => q.y);
        const rx = Math.min(...xs);
        const ry = Math.min(...ys);
        ctx.fillStyle = 'rgba(37, 99, 235, 0.08)';
        ctx.strokeStyle = '#2563EB';
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 5]);
        ctx.fillRect(rx, ry, Math.max(...xs) - rx, Math.max(...ys) - ry);
        ctx.strokeRect(rx, ry, Math.max(...xs) - rx, Math.max(...ys) - ry);
      } else if (tool === 'HIGHLIGHTER') {
        // cùng màu, cùng nét với lúc nhả tay (trước đây xem trước vàng nhạt đầu vuông, nhả ra thành vàng đậm đầu tròn); multiply để không làm đục mực bên dưới
        ctx.globalCompositeOperation = 'multiply';
        paintStroke(ctx, currentStroke, HIGHLIGHT_COLOR, 18);
        ctx.globalCompositeOperation = 'source-over';
      } else {
        paintStroke(ctx, currentStroke, strokeColor, strokeWidth);
      }
      ctx.restore();
    }

    // 4. Shape preview
    if (tool === 'SHAPE' && shapeStart && shapeCurrent) {
      ctx.save();
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = strokeWidth;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      const x1 = shapeStart.x;
      const y1 = shapeStart.y;
      const x2 = shapeCurrent.x;
      const y2 = shapeCurrent.y;

      if (selectedShape === 'CIRCLE') {
        const radius = Math.hypot(x2 - x1, y2 - y1);
        ctx.beginPath();
        ctx.arc(x1, y1, radius, 0, Math.PI * 2);
        ctx.stroke();
      } else if (selectedShape === 'RECTANGLE') {
        ctx.beginPath();
        ctx.strokeRect(Math.min(x1, x2), Math.min(y1, y2), Math.abs(x2 - x1), Math.abs(y2 - y1));
      } else if (selectedShape === 'SQUARE' || selectedShape === 'TRIANGLE') {
        const q = selectedShape === 'SQUARE' ? squareStrokePoints(x1, y1, x2, y2) : triangleStrokePoints(x1, y1, x2, y2);
        ctx.beginPath();
        q.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
        ctx.stroke();
      } else if (selectedShape === 'LINE') {
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      } else if (selectedShape === 'ARROW') {
        const headlen = 14;
        const angle = Math.atan2(y2 - y1, x2 - x1);
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();

        ctx.fillStyle = strokeColor;
        ctx.beginPath();
        ctx.moveTo(x2, y2);
        ctx.lineTo(x2 - headlen * Math.cos(angle - Math.PI / 6), y2 - headlen * Math.sin(angle - Math.PI / 6));
        ctx.lineTo(x2 - headlen * Math.cos(angle + Math.PI / 6), y2 - headlen * Math.sin(angle + Math.PI / 6));
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    // 5. Magic Lasso loop
    if (lassoLoop.length > 2) {
      ctx.save();
      ctx.fillStyle = 'rgba(37, 99, 235, 0.08)';
      ctx.strokeStyle = '#2563EB';
      ctx.lineWidth = 2.0;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(lassoLoop[0].x, lassoLoop[0].y);
      for (let i = 1; i < lassoLoop.length; i++) ctx.lineTo(lassoLoop[i].x, lassoLoop[i].y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // 6. Vòng/khăn/khung tẩy
    if (tool === 'ERASER' && (eraserHover || eraserArea)) {
      ctx.save();
      ctx.strokeStyle = 'rgba(24,24,27,0.55)';
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      if (eraserKind === 'area') {
        if (eraserArea && 'x0' in eraserArea) {
          ctx.setLineDash([6, 4]);
          ctx.fillStyle = 'rgba(220,38,38,0.08)';
          ctx.rect(eraserArea.x0, eraserArea.y0, eraserArea.x1 - eraserArea.x0, eraserArea.y1 - eraserArea.y0);
        }
      } else if (eraserHover) {
        const z = zoneAt(eraserKind, eraserHover, eraserR);
        if ('x0' in z) ctx.rect(z.x0, z.y0, z.x1 - z.x0, z.y1 - z.y0);
        else ctx.arc(z.x, z.y, z.r, 0, Math.PI * 2);
      }
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }, [paintStrokes, currentStroke, shownPick, lassoLoop, tool, strokeColor, strokeWidth, gridPattern, shapeStart, shapeCurrent, selectedShape, showWatermarkGuide, selectedRecordSlot, renderBase, eraserHover, eraserKind, eraserR, eraserArea, bufQ]);

  // boardH đổi (ghim mô phỏng sang nửa bảng → khung hẹp lại → trang cao hơn) làm đổi thuộc tính height của canvas = xóa trắng
  // canvas; phải vẽ lại ngay, không thì bảng trắng tới nét kế tiếp
  useEffect(() => {
    redraw();
  }, [redraw, activeBlueprint, boardH]);

  // Giáo viên bật/đổi mô phỏng → học sinh trong phòng thấy ngay
  useEffect(() => {
    if (room.state.role === 'teacher' && room.state.status === 'open' && activeBlueprint) {
      room.send({ type: 'BLUEPRINT', blueprint: slimBlueprint(activeBlueprint) });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeBlueprint, room.state.status, room.state.role]);

  // Auto-Ink Calligraphy Runner (Smooth ~800ms natural ink playback)
  const triggerAutoInk = useCallback((sceneId: string) => {
    const scene = AUTO_INK_SCENES.find((s) => s.id === sceneId);
    if (!scene) return;

    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
    }

    setActiveAutoScene(sceneId);
    setActiveBlueprint(null);
    setLassoLoop([]);
    setSelectedStrokes([]);
    setIsAutoInking(true);
    setIsCompilingShimmer(false);

    let fullStrokes = scene.strokes;
    let targetLasso = scene.lassoLoop;

    // Check if user has recorded an authentic custom handwriting take for this slot
    if (typeof window !== 'undefined') {
      const savedInk = localStorage.getItem(`socratic_user_ink_${sceneId}`);
      if (savedInk) {
        try {
          const parsed = JSON.parse(savedInk);
          if (Array.isArray(parsed) && parsed.length > 0) {
            fullStrokes = parsed;

            // Compute dynamic bounding box to generate smooth organic lasso loop
            let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
            for (const s of fullStrokes) {
              if (s.points && Array.isArray(s.points)) {
                for (const p of s.points) {
                  if (p.x < minX) minX = p.x;
                  if (p.y < minY) minY = p.y;
                  if (p.x > maxX) maxX = p.x;
                  if (p.y > maxY) maxY = p.y;
                }
              }
            }

            if (Number.isFinite(minX) && minX < maxX) {
              const pad = 28;
              const x1 = Math.max(10, minX - pad);
              const y1 = Math.max(10, minY - pad);
              const x2 = maxX + pad;
              const y2 = maxY + pad;
              const cx = (x1 + x2) / 2;
              const cy = (y1 + y2) / 2;
              const rx = (x2 - x1) / 2;
              const ry = (y2 - y1) / 2;

              const loop: Point[] = [];
              for (let i = 0; i < 16; i++) {
                const theta = (i / 16) * Math.PI * 2;
                loop.push({
                  x: Math.round(cx + rx * Math.cos(theta)),
                  y: Math.round(cy + ry * Math.sin(theta)),
                });
              }
              targetLasso = loop;
            }
          }
        } catch (e) {
          console.warn('Failed to parse saved user ink for', sceneId, e);
        }
      }
    }

    const totalPoints = fullStrokes.reduce((acc, s) => acc + (s.points?.length || 0), 0);
    const durationMs = 800;
    const startTime = performance.now();

    const animate = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / durationMs);

      const targetPoints = Math.floor(progress * totalPoints);
      let budget = targetPoints;
      const progressiveStrokes: Stroke[] = [];

      for (const stroke of fullStrokes) {
        if (budget <= 0) break;
        const pts = stroke.points || [];
        if (budget >= pts.length) {
          progressiveStrokes.push(stroke);
          budget -= pts.length;
        } else {
          progressiveStrokes.push({
            ...stroke,
            points: pts.slice(0, Math.max(2, budget)),
          });
          budget = 0;
        }
      }

      setStrokes(progressiveStrokes);

      if (progress < 1) {
        animationFrameRef.current = requestAnimationFrame(animate);
      } else {
        // Step 1: Commit full strokes
        setStrokes(fullStrokes);
        setIsAutoInking(false);

        // Step 2: Render Magic Lasso Loop
        setLassoLoop(targetLasso);
        setSelectedStrokes(fullStrokes);

        // Step 3: Trigger 450ms AI Semantic Compiling Shimmer
        setIsCompilingShimmer(true);
        setCompilingScene(scene);

        setTimeout(() => {
          setIsCompilingShimmer(false);
          setActiveBlueprint(scene.blueprint);
        }, 450);
      }
    };

    animationFrameRef.current = requestAnimationFrame(animate);
  }, []);

  // Custom handwriting recorder actions
  const handleSaveCustomWriting = useCallback(() => {
    if (strokes.length === 0) {
      setRecorderNotice('Chưa có nét viết nào trên bảng. Bạn hãy viết hoặc vẽ thử trước khi lưu!');
      setTimeout(() => setRecorderNotice(null), 3000);
      return;
    }
    try {
      localStorage.setItem(`socratic_user_ink_${selectedRecordSlot}`, JSON.stringify(strokes));
      setHasCustomSlots((prev) => ({ ...prev, [selectedRecordSlot]: true }));
      setRecorderNotice(`Đã lưu bản viết cho kịch bản ${slotName(selectedRecordSlot)} (${strokes.length} nét). Bấm “Phát thử” để xem lại; tải lại trang vẫn giữ.`);

      // Persist to server disk storage (permanent cross-session persistence)
      fetch('/api/v1/canvas/user-ink', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slotId: selectedRecordSlot, strokes }),
      }).catch((err) => console.warn('Disk save warning:', err));

      setTimeout(() => setRecorderNotice(null), 4000);
    } catch (e) {
      setRecorderNotice('Không thể lưu nét viết vào bộ nhớ trình duyệt.');
      setTimeout(() => setRecorderNotice(null), 3000);
    }
  }, [strokes, selectedRecordSlot]);

  const handleResetSlotToDefault = useCallback((slotId: string) => {
    try {
      localStorage.removeItem(`socratic_user_ink_${slotId}`);
      setHasCustomSlots((prev) => ({ ...prev, [slotId]: false }));
      setRecorderNotice(`Kịch bản ${slotName(slotId)} đã về nét mẫu.`);

      // Remove from server disk storage
      fetch(`/api/v1/canvas/user-ink?slotId=${encodeURIComponent(slotId)}`, {
        method: 'DELETE',
      }).catch((err) => console.warn('Disk reset warning:', err));

      setTimeout(() => setRecorderNotice(null), 3000);
    } catch (e) {
      console.warn(e);
    }
  }, []);

  // Phím 1–4 phát kịch bản demo: CHỈ khi đang mở Phòng thu. Trước đây phím số ở bất kỳ đâu trên bảng cũng phát kịch bản
  // (giáo viên lỡ bấm "2" là bảng tự viết cả một phương trình hóa học và bật mô phỏng). Dạy thật dùng nút kịch bản trong menu Thêm.
  const recorderOpenRef = useRef(false);
  recorderOpenRef.current = isStudioRecorderOpen;
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!recorderOpenRef.current || e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target as HTMLElement;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable)) {
        return;
      }

      if (e.key === '1') {
        e.preventDefault();
        triggerAutoInk('SCENE_1_PHYSICS');
      } else if (e.key === '2') {
        e.preventDefault();
        triggerAutoInk('SCENE_2_CHEMISTRY');
      } else if (e.key === '3') {
        e.preventDefault();
        triggerAutoInk('SCENE_3_BIOLOGY');
      } else if (e.key === '4') {
        e.preventDefault();
        triggerAutoInk('SCENE_4_MATH');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
    };
  }, [triggerAutoInk]);

  // Pointer Interaction — bút/ngón tay/chuột, bắt con trỏ (không đứt nét khi ra ngoài), nhận mọi điểm trung gian, áp lực bút, chống chạm lòng bàn tay
  const activePointerRef = useRef<number | null>(null);
  const lastPenAtRef = useRef(0);
  const livePointsRef = useRef<Point[]>([]);
  const frameRef = useRef<number | null>(null);
  const moveRef = useRef<{ last: Point; saved: boolean } | null>(null);
  const eraserGestureRef = useRef(false);

  const toBoard = (canvas: HTMLCanvasElement, clientX: number, clientY: number, pressure?: number, pen = false): Point => {
    const rect = canvas.getBoundingClientRect();
    const sx = 1200 / (rect.width || 1);
    const sy = sx; // canvas giữ đúng tỉ lệ 1200 : boardH nên tỉ lệ dọc = tỉ lệ ngang (không lệch khi bảng vừa dài thêm)
    const pt: Point = { x: (clientX - rect.left) * sx, y: (clientY - rect.top) * sy };
    if (pen && pressure !== undefined && pressure > 0) pt.p = pressure;
    return pt;
  };

  const flushLive = () => {
    frameRef.current = null;
    setCurrentStroke(livePointsRef.current.slice());
  };
  const scheduleLive = () => {
    if (frameRef.current === null) frameRef.current = requestAnimationFrame(flushLive);
  };

  const selectionBox = () => {
    const bb = bboxOfStrokes(selectedStrokes);
    const pad = 14;
    return { x0: bb.x0 - pad, y0: bb.y0 - pad, x1: bb.x1 + pad, y1: bb.y1 + pad };
  };

  const moveSelectionBy = (dx: number, dy: number) => {
    const ids = new Set(selectedStrokes.map((s) => s.id));
    const shift = (s: Stroke): Stroke => (ids.has(s.id) ? { ...s, points: s.points.map((p) => ({ ...p, x: p.x + dx, y: p.y + dy })) } : s);
    setStrokes((prev) => prev.map(shift));
    setSelectedStrokes((prev) => prev.map(shift));
    setLassoLoop((prev) => prev.map((p) => ({ x: p.x + dx, y: p.y + dy })));
  };

  /** nét phấn từ khung cảm ứng luôn là nét viết: người đứng bảng đen không thấy công cụ nào đang chọn trên màn chiếu */
  const chalkInkRef = useRef(false);
  const toolNow = () => (chalkInkRef.current ? 'PEN' : tool);
  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (activePointerRef.current === null) chalkInkRef.current = e.pointerType === 'touch' && chalkActive();
    const tool = toolNow();
    // chống chạm lòng bàn tay: khi vừa dùng bút thì bỏ qua cảm ứng ngón/lòng bàn tay; chỉ nhận một con trỏ mỗi lúc
    if (e.pointerType === 'pen') lastPenAtRef.current = performance.now();
    if (e.pointerType === 'touch' && performance.now() - lastPenAtRef.current < 1500) return;
    // chạm rộng (lòng bàn tay, cạnh tay, cổ tay) khi không có bút: bỏ qua, chỉ đầu ngón (≤ ~3 cm) mới viết
    if (isPalmContact(e)) return;
    if (gestureRef.current.active) return;
    // đang vẽ tiếp hình ở chế độ Trực quan: chưa chuyển (hẹn lại khi nhấc bút)
    if (tool === 'PEN' && autoGeoTimerRef.current) {
      clearTimeout(autoGeoTimerRef.current);
      autoGeoTimerRef.current = null;
    }
    // Di chuyển bảng: công cụ Tay, giữ Space, hoặc chuột giữa
    if (tool === 'PAN' || spaceDownRef.current || (e.pointerType === 'mouse' && e.button === 1)) {
      e.preventDefault();
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        /* bỏ qua */
      }
      panRef.current = { id: e.pointerId, sx: e.clientX, sy: e.clientY, tx: viewRef.current.tx, ty: viewRef.current.ty };
      return;
    }
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (activePointerRef.current !== null && activePointerRef.current !== e.pointerId) return;

    const canvas = e.currentTarget;
    activePointerRef.current = e.pointerId;
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      /* bỏ qua: một số trình duyệt/jsdom không hỗ trợ */
    }
    const pt = toBoard(canvas, e.clientX, e.clientY, e.pressure, e.pointerType === 'pen');
    if (tool === 'TEXT') {
      activePointerRef.current = null;
      // mở ô nhập sau khi sự kiện chuột kết thúc, nếu không thao tác nhấn sẽ lấy mất focus của ô vừa mở
      window.setTimeout(() => setTextDraft({ x: pt.x, y: pt.y, value: '' }), 60);
      return;
    }
    isDrawingRef.current = true;

    // đầu tẩy của bút (nút 32) hoặc công cụ Tẩy
    const eraserByPen = e.pointerType === 'pen' && (e.buttons & 32) !== 0;
    eraserGestureRef.current = tool === 'ERASER' || eraserByPen;

    if (eraserGestureRef.current) {
      saveToUndo();
      if (eraserKind === 'area') {
        areaStartRef.current = pt;
        setEraserArea(rectOf(pt, pt));
      } else eraseAtPoint(pt);
      setEraserHover(pt);
      return;
    }

    // Kéo vùng đã chọn bằng Lasso: nhấn vào bên trong khung vùng chọn → di chuyển
    if (tool === 'LASSO' && selectedStrokes.length > 0) {
      const b = selectionBox();
      if (pt.x >= b.x0 && pt.x <= b.x1 && pt.y >= b.y0 && pt.y <= b.y1) {
        moveRef.current = { last: pt, saved: false };
        return;
      }
    }

    if (tool === 'SHAPE') {
      setShapeStart(pt);
      setShapeCurrent(pt);
      return;
    }

    livePointsRef.current = [pt];
    setCurrentStroke([pt]);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const tool = toolNow();
    const canvas = e.currentTarget;
    const pan = panRef.current;
    if (pan && pan.id === e.pointerId) {
      const el = boardWrapRef.current;
      applyView(
        panBy({ ...viewRef.current, tx: pan.tx, ty: pan.ty }, e.clientX - pan.sx, e.clientY - pan.sy, el?.clientWidth || 1200, el?.clientHeight || 675, paperH(el)),
      );
      return;
    }
    if (!isDrawingRef.current) {
      if (tool === 'ERASER' && e.pointerType !== 'touch') setEraserHover(toBoard(canvas, e.clientX, e.clientY));
      return;
    }
    if (activePointerRef.current !== e.pointerId) return;

    // mọi điểm trung gian giữa hai khung hình → nét mượt, không "gãy khúc" khi vẽ nhanh
    const native = e.nativeEvent as PointerEvent;
    const events = typeof native.getCoalescedEvents === 'function' && native.getCoalescedEvents().length > 0 ? native.getCoalescedEvents() : [native];
    const pen = e.pointerType === 'pen';
    const pts = events.map((ev) => toBoard(canvas, ev.clientX, ev.clientY, ev.pressure, pen));

    if (eraserGestureRef.current) {
      if (eraserKind === 'area' && areaStartRef.current) setEraserArea(rectOf(areaStartRef.current, pts[pts.length - 1]));
      else for (const p of pts) eraseAtPoint(p);
      setEraserHover(pts[pts.length - 1]);
      return;
    }

    if (moveRef.current) {
      const m = moveRef.current;
      const last = pts[pts.length - 1];
      const dx = last.x - m.last.x;
      const dy = last.y - m.last.y;
      if (!m.saved && Math.hypot(dx, dy) > 1) {
        saveToUndo();
        m.saved = true;
      }
      if (m.saved) {
        moveSelectionBy(dx, dy);
        m.last = last;
      }
      return;
    }

    if (tool === 'SHAPE') {
      setShapeCurrent(pts[pts.length - 1]);
      return;
    }

    const live = livePointsRef.current;
    for (const p of pts) {
      const q = live[live.length - 1];
      if (!q || Math.hypot(p.x - q.x, p.y - q.y) >= 1.2) live.push(p);
    }
    scheduleLive();
  };

  const endPointer = (e: React.PointerEvent<HTMLCanvasElement>, cancelled = false) => {
    const tool = toolNow();
    // chạm không có "rê": nhấc ngón là bỏ vòng tẩy, không để một vòng tròn nằm lại trên bảng
    if (e.pointerType === 'touch') setEraserHover(null);
    if (panRef.current && panRef.current.id === e.pointerId) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        /* bỏ qua */
      }
      panRef.current = null;
      return;
    }
    if (activePointerRef.current !== null && e.pointerId !== undefined && activePointerRef.current !== e.pointerId) return;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      /* bỏ qua */
    }
    activePointerRef.current = null;
    if (frameRef.current !== null) {
      cancelAnimationFrame(frameRef.current);
      frameRef.current = null;
    }
    // công cụ Hình: lấy đúng chỗ THẢ tay (lần di chuột cuối có thể chưa kịp cập nhật state → hình ngắn hơn chỗ thả)
    commitPointer(cancelled, tool === 'SHAPE' && !cancelled ? toBoard(e.currentTarget, e.clientX, e.clientY) : undefined);
  };
  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => endPointer(e, false);
  const handlePointerCancel = (e: React.PointerEvent<HTMLCanvasElement>) => endPointer(e, true);

  const commitPointer = (cancelled: boolean, shapeEnd?: Point) => {
    const tool = toolNow();
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;

    if (eraserGestureRef.current) {
      eraserGestureRef.current = false;
      if (areaStartRef.current && eraserArea && !cancelled) {
        const z = eraserArea;
        setStrokes((prev) => eraseInZone(prev, z, false));
      }
      areaStartRef.current = null;
      setEraserArea(null);
      return;
    }
    if (moveRef.current) {
      moveRef.current = null;
      return;
    }
    const stroke = livePointsRef.current;
    livePointsRef.current = [];

    // 1. Commit Shape
    if (tool === 'SHAPE' && shapeStart && (shapeEnd ?? shapeCurrent)) {
      const end = shapeEnd ?? shapeCurrent!;
      const x1 = shapeStart.x;
      const y1 = shapeStart.y;
      const x2 = end.x;
      const y2 = end.y;
      const dist = Math.hypot(x2 - x1, y2 - y1);

      if (!cancelled && dist > 8) {
        let pts: Point[] = [];
        if (selectedShape === 'CIRCLE') {
          // khép kín đúng điểm đầu (bước cũ 0,12 rad dừng ở 6,24 → hở một khe)
          pts = circleStrokePoints(x1, y1, dist);
        } else if (selectedShape === 'RECTANGLE') {
          pts = [
            { x: x1, y: y1 }, { x: x2, y: y1 },
            { x: x2, y: y2 }, { x: x1, y: y2 },
            { x: x1, y: y1 }
          ];
        } else if (selectedShape === 'SQUARE') {
          pts = squareStrokePoints(x1, y1, x2, y2);
        } else if (selectedShape === 'TRIANGLE') {
          pts = triangleStrokePoints(x1, y1, x2, y2);
        } else if (selectedShape === 'ARROW') {
          // mũi tên: giữ cả đầu mũi tên khi thả tay (trước đây chỉ còn đoạn thẳng)
          pts = arrowStrokePoints(x1, y1, x2, y2, Math.max(14, strokeWidth * 3));
        } else {
          pts = [{ x: x1, y: y1 }, { x: x2, y: y2 }];
        }

        saveToUndo();
        const shapeStroke: Stroke = {
          id: `shape-${Date.now()}-${Math.random()}`,
          points: pts,
          color: strokeColor,
          width: strokeWidth,
        };
        setStrokes((prev) => [...prev, shapeStroke]);
      }

      setShapeStart(null);
      setShapeCurrent(null);
      return;
    }

    // chấm tròn: chạm một lần bằng bút → vẽ một dấu chấm (cần cho dấu chấm của i, dấu thập phân, dấu nhân)
    let pts = stroke;
    if (pts.length === 1 && (tool === 'PEN')) {
      const p = pts[0];
      pts = [p, { ...p, x: p.x + 0.1, y: p.y + 0.1 }];
    }
    if (cancelled || pts.length < 2) {
      setCurrentStroke([]);
      // chạm một điểm vào chỗ trống với công cụ Chọn: bỏ chọn
      if (!cancelled && tool === 'LASSO') {
        setLassoLoop([]);
        setSelectedStrokes([]);
      }
      return;
    }

    // 2. Commit Freehand Pen
    if (tool === 'PEN' || tool === 'HIGHLIGHTER') {
      saveToUndo();
      const rawStroke: Stroke = {
        id: `stroke-${Date.now()}-${Math.random()}`,
        points: pts,
        color: tool === 'HIGHLIGHTER' ? HIGHLIGHT_COLOR : strokeColor,
        width: tool === 'HIGHLIGHTER' ? 18 : strokeWidth,
        ...(tool === 'HIGHLIGHTER' ? {highlight: true} : {}),
      };

      // Pure Natural Ink: Handwriting NEVER automatically turns into circles!
      setStrokes((prev) => [...prev, rawStroke]);
      setCurrentStroke([]);

      // Chế độ trực quan hình học tự động: nhận diện và chuyển nét vẽ thành hình tương tác tại chỗ
      if (isGeometryLiveMode) {
        if (autoGeoTimerRef.current) clearTimeout(autoGeoTimerRef.current);
        // chờ vẽ ĐỦ cả hình: chỉ chuyển khi dừng tay GEO_LIVE_IDLE_MS (đặt bút xuống vẽ tiếp là hủy hẹn giờ), không chuyển ngay khi vừa khép một tam giác/đường tròn
        autoGeoTimerRef.current = setTimeout(() => convertLiveNow(true), GEO_LIVE_IDLE_MS);
      }
    } else if (tool === 'LASSO') {
      // Magic Lasso Vector Hit-testing (Forgiving: >=25% points OR >=30% BBox overlap + 24px pad)
      const x0 = Math.min(...pts.map((q) => q.x));
      const x1 = Math.max(...pts.map((q) => q.x));
      const y0 = Math.min(...pts.map((q) => q.y));
      const y1 = Math.max(...pts.map((q) => q.y));
      if (x1 - x0 < 6 && y1 - y0 < 6) {
        // chạm một điểm: bỏ chọn
        setLassoLoop([]);
        setSelectedStrokes([]);
      } else {
        const loop: Point[] = [{ x: x0, y: y0 }, { x: x1, y: y0 }, { x: x1, y: y1 }, { x: x0, y: y1 }, { x: x0, y: y0 }];
        const sel = filterEnclosedStrokes(strokes, loop);
        setSelectedStrokes(sel);
        // khung chọn ôm sát nội dung đã chọn (trước đây giữ nguyên khung tay kéo: rộng hơn nét, đĩa AI đè lên nội dung);
        // không trúng gì thì không để lại khung rỗng
        if (sel.length === 0) setLassoLoop([]);
        else {
          let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity;
          for (const s of sel) for (const p of s.typeset ? [s.points[0], { x: s.points[0].x + s.typeset.w, y: s.points[0].y + s.typeset.h }] : s.points) {
            a = Math.min(a, p.x); b = Math.min(b, p.y); c = Math.max(c, p.x); d = Math.max(d, p.y);
          }
          const pad = 16;
          setLassoLoop([{ x: a - pad, y: b - pad }, { x: c + pad, y: b - pad }, { x: c + pad, y: d + pad }, { x: a - pad, y: d + pad }, { x: a - pad, y: b - pad }]);
        }
      }
      setCurrentStroke([]);
    }
  };

  // Tẩy theo kiểu và cỡ đang chọn (utils/eraser.ts); kiểu "kéo vùng" áp dụng khi nhả tay
  const eraseAtPoint = (pt: Point) => {
    const z = zoneAt(eraserKind, pt, eraserR);
    setStrokes((prev) => eraseInZone(prev, z, eraserKind === 'stroke'));
  };

  const saveToUndo = () => {
    setUndoStack((prev) => [...prev.slice(-(UNDO_DEPTH - 1)), strokes]); // mảng nét bất biến: mỗi bước chỉ giữ tham chiếu
    setRedoStack([]);
  };

  const handleUndo = () => {
    if (undoStack.length === 0) return;
    const prev = undoStack[undoStack.length - 1];
    setRedoStack((r) => [...r, strokes]);
    setStrokes(prev);
    setUndoStack((u) => u.slice(0, -1));
    setSelectedStrokes([]);
  };

  const handleRedo = () => {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setUndoStack((u) => [...u, strokes]);
    setStrokes(next);
    setRedoStack((r) => r.slice(0, -1));
  };

  const handleClear = () => {
    setSketchAlts(null);
    // Pre-Clear Commit: Tự động kết đọng cảnh bài giảng vào chuỗi nhật ký tiết học trước khi xóa bảng
    if (strokes.length > 0 || activeBlueprint) {
      const sceneId = `scene-${Date.now()}`;
      setRecordedScenes((prev) => [
        ...prev,
        {
          id: sceneId,
          timestamp: Date.now(),
          strokeCount: strokes.length,
          recognizedLatex: activeBlueprint?.recognizedLatex,
          templateId: activeBlueprint?.templateId,
          previewSummary: activeBlueprint?.socraticQuestion || `Phân cảnh ${prev.length + 1} (${strokes.length} nét viết)`,
        },
      ]);
    }
    if (strokes.length > 0) {
      saveToUndo();
      setClearedNotice(strokes.length); // nút Xóa nằm sát Nền: luôn có lối "Lấy lại" trong vài giây
    }
    setStrokes([]);
    setSelectedStrokes([]);
    setCurrentStroke([]);
    setLassoLoop([]);
    setActiveBlueprint(null);
  };

  // ---------- Điều khiển Nút AI Đa năng di chuyển khắp mặt bảng & Menu tròn ----------
  const handleAiHubPointerDown = (e: React.PointerEvent) => {
    e.stopPropagation();
    isDraggingAiHubRef.current = false;
    const curX = aiHubPos?.x ?? 600;
    const curY = aiHubPos?.y ?? 200;
    aiHubDragOriginRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      initX: curX,
      initY: curY,
    };
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {}
  };

  const handleAiHubPointerMove = (e: React.PointerEvent) => {
    if (!aiHubDragOriginRef.current) return;
    const dx = e.clientX - aiHubDragOriginRef.current.startX;
    const dy = e.clientY - aiHubDragOriginRef.current.startY;
    if (Math.hypot(dx, dy) > 4) {
      isDraggingAiHubRef.current = true;
      const rect = boardWrapRef.current?.getBoundingClientRect();
      const scaleX = rect && rect.width > 0 ? 1200 / rect.width : 1;
      const scaleY = rect && rect.height > 0 ? 675 / rect.height : 1;
      const nextX = Math.max(50, Math.min(1150, aiHubDragOriginRef.current.initX + dx * scaleX));
      const nextY = Math.max(50, Math.min(625, aiHubDragOriginRef.current.initY + dy * scaleY));
      setAiHubPos({ x: nextX, y: nextY });
    }
  };

  const handleAiHubPointerUp = (e: React.PointerEvent) => {
    if (!isDraggingAiHubRef.current) {
      // Chạm nhẹ mà không kéo -> Đóng/mở vòng tròn tác vụ tròn xung quanh nút AI
      setIsRadialOpen((prev) => !prev);
    }
    aiHubDragOriginRef.current = null;
    isDraggingAiHubRef.current = false;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {}
  };

  // ---------- Chữ viết tay → văn bản & công thức chuẩn ----------
  // ---- ký tự AI phân vân: chọn ngay dưới ký tự (mọi chức năng nhận diện); chấm bài
  const pickUncertain = (i: number, choice: string) => {
    const u = aiVisionResult?.uncertain?.[i];
    setAiVisionResult((r) => (r ? applyPick(r, i, choice) : r));
    if (u && choice !== u.token) setFormulaInput((prev) => (prev.includes(u.token) ? prev.replace(u.token, choice) : prev));
  };
  const keepAllUncertain = () => setAiVisionResult((r) => (r ? { ...r, uncertain: [] } : r));
  const runGrade = async (r: ConvertResult) => {
    setIsGrading(true);
    const turn = ++gradeTurnRef.current;
    const lines = r.lines.map((l) => l.latex || l.text);
    // bài hình: gửi kèm đề và quan hệ đo được trên hình + kiểm chứng số từng dòng (bằng chứng cho AI chấm)
    const ctx = figureContext(strokes, lines) ?? undefined;
    // máy kiểm trước (dưới một giây) để dấu hiện ngay; AI đọc lập luận rồi bổ sung vào sau
    let done = false;
    void gradeSteps(lines, subjectLock ?? undefined, fetch, { ...ctx, machineOnly: true }).then((quick) => {
      if (!quick || done || turn !== gradeTurnRef.current) return;
      setGradeSrc(r);
      setGradeResult(quick);
    });
    const out = await gradeSteps(lines, subjectLock ?? undefined, fetch, ctx);
    done = true;
    if (turn !== gradeTurnRef.current) return; // đã bỏ vùng chọn hoặc chấm lần khác
    setIsGrading(false);
    if (!out) return flashError('Chưa chấm được: không kết nối được máy chủ chấm bài. Kiểm tra mạng rồi thử lại.');
    setGradeSrc(r);
    setGradeResult(out);
    const wrong = out.steps.filter((x) => x.status === 'error').length;
    const unchecked = out.steps.filter((x) => x.status === 'unchecked' && !x.neutral).length;
    flashInfo(
      wrong > 0
        ? `Có ${wrong} chỗ sai. Chạm nút S ở dòng đó để mở câu hỏi gợi ý sửa.`
        : out.final_correct === false
          ? 'Các bước hợp lý nhưng đáp số cuối chưa đúng, xem nhận xét cả bài.'
          : out.status === 'OFFLINE'
            ? unchecked > 0
              ? `Máy chưa thấy chỗ sai; ${unchecked} dòng máy không tự kiểm được, thầy cô xem lại.`
              : `Máy kiểm: các bước biến đổi đúng${out.final_correct ? ', đáp số đúng' : ''}.`
            : 'Bài làm hợp lý, chưa thấy chỗ sai.',
      5000,
    );
  };
  const startGrading = async () => {
    if (selectedStrokes.length === 0) {
      setTool('LASSO');
      return flashError('Hãy khoanh bài làm của học sinh rồi chọn Chấm bài.');
    }
    setGradeResult(null);
    setExplainIdx(null);
    let r = aiVisionResult;
    if (!r && visionPromiseRef.current) {
      setIsGrading(true);
      r = await Promise.race([visionPromiseRef.current, new Promise<null>((res) => setTimeout(() => res(null), 20000))]);
      setIsGrading(false);
      if (r) setAiVisionResult(r);
    }
    if (!r || r.lines.length === 0) {
      const loc = instantResult;
      if (!loc || loc.lines.length === 0) return flashError('Chưa đọc được bài làm. Khoanh gọn các dòng chữ rồi thử lại.');
      r = { engine: 'local', lines: loc.lines.map((l) => ({ ...l, alternatives: l.alternatives ?? [] })), confidence: loc.confidence, ms: 0 } as ConvertResult;
    }
    if ((r.uncertain?.length ?? 0) > 0) {
      setGradePending(true);
      return;
    }
    await runGrade(r);
  };
  useEffect(() => {
    if (gradePending && aiVisionResult && (aiVisionResult.uncertain?.length ?? 0) === 0) {
      setGradePending(false);
      void runGrade(aiVisionResult);
    }
  }, [gradePending, aiVisionResult]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (selectedStrokes.length === 0) {
      gradeTurnRef.current += 1;
      setIsGrading(false);
      setGradeResult(null);
      setExplainIdx(null);
      setGradePending(false);
    }
  }, [selectedStrokes.length]);

  const infoShownRef = useRef<string | null>(null);
  infoShownRef.current = infoMessage;
  const flashInfo = (msg: string, ms = 3000) => {
    setInfoMessage(msg);
    setTimeout(() => setInfoMessage((cur) => (cur === msg ? null : cur)), ms);
  };
  /** `side`: (x, y) là mép phải-giữa của hình → nhãn nằm bên phải hình (hình đặt ngay dưới chữ: nhãn ở trên sẽ đè lên chữ) */
  const announceRecognized = (text: string, x: number, y: number, side = false) => {
    const key = `${Date.now()}-${text}`;
    setRecogChip(side ? { key, text, x: x + 12, y, side } : { key, text, x, y: Math.max(y - 30, 30) }); // trên thanh tiêu đề của hình, không đè lên
    setTimeout(() => setRecogChip((c) => (c?.key === key ? null : c)), 2600);
  };
  // nhãn nằm dưới thanh nổi (trang / thu phóng, tên bảng, thông báo…) khi hình sát mép trên bảng: dời ra chỗ thấy được, trước khi vẽ (không nháy);
  // ưu tiên dời ngang — dời xuống sẽ đè lên thanh tiêu đề và nhãn đỉnh của hình ngay bên dưới
  useLayoutEffect(() => {
    const el = recogChipRef.current;
    if (!el || !recogChip) return;
    const m = chromeShiftFor(el, { dx: recogChip.dx ?? 0, dy: recogChip.dy ?? 0 }, 'x');
    if (Math.abs(m.dx - (recogChip.dx ?? 0)) > 0.5 || Math.abs(m.dy - (recogChip.dy ?? 0)) > 0.5) setRecogChip((c) => (c?.key === recogChip.key ? { ...c, dx: m.dx, dy: m.dy } : c));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recogChip?.key]);
  const flashError = (msg: string, ms = 3500) => {
    setErrorMessage(msg);
    setTimeout(() => setErrorMessage((cur) => (cur === msg ? null : cur)), ms);
  };

  const openConvert = (initialTab: 'VISUAL' | 'GRADE' = 'VISUAL') => {
    const src = sourceStrokes(selectedStrokes.length > 0 ? selectedStrokes : strokes);
    if (src.length === 0) {
      flashError('Chưa có nét viết nào để chuyển. Hãy viết công thức lên bảng (hoặc kéo khung chọn quanh nét cần chuyển) rồi bấm lại.');
      return;
    }
    setConvertCtx({ source: src, initialTab });
  };

  const applyConvert = (lines: ConvertLine[], mode: 'replace' | 'insert') => {
    const ctx = convertCtx;
    if (!ctx) return;
    saveToUndo();
    if (ctx.editing) {
      const edit = ctx.editing;
      const l = lines[0];
      setStrokes((prev) =>
        prev.map((s) =>
          s.id === edit.id && s.typeset
            ? { ...s, typeset: { ...s.typeset, latex: l.latex, text: l.text, w: Math.max(s.typeset.size, l.latex.length * s.typeset.size * 0.5) } }
            : s,
        ),
      );
    } else {
      const placements = layoutTypeset(lines, ctx.source, mode);
      const ink = ctx.source.find((s) => /^#/.test(s.color))?.color ?? '#18181B';
      const made = placements.map((p) => typesetStroke(p, ink));
      const drop = new Set(mode === 'replace' ? ctx.source.map((s) => s.id) : []);
      setStrokes((prev) => [...prev.filter((s) => !drop.has(s.id)), ...made]);
    }
    setSelectedStrokes([]);
    setLassoLoop([]);
    setConvertCtx(null);
  };

  const typesetDragRef = useRef<{ id: string; sx: number; sy: number; ox: number; oy: number; moved: boolean } | null>(null);
  const onTypesetGripDown = (e: React.PointerEvent<HTMLElement>, s: Stroke) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    typesetDragRef.current = { id: s.id, sx: e.clientX, sy: e.clientY, ox: s.points[0].x, oy: s.points[0].y, moved: false };
  };
  const onTypesetGripMove = (e: React.PointerEvent<HTMLElement>) => {
    const d = typesetDragRef.current;
    if (!d) return;
    const dx = (e.clientX - d.sx) / (boardScale || 1);
    const dy = (e.clientY - d.sy) / (boardScale || 1);
    if (!d.moved && Math.hypot(dx, dy) < 2) return;
    if (!d.moved) {
      d.moved = true;
      saveToUndo();
    }
    setStrokes((prev) => prev.map((s) => (s.id === d.id ? { ...s, points: [{ x: Math.max(0, Math.min(1180, d.ox + dx)), y: Math.max(0, Math.min(650, d.oy + dy)) }] } : s)));
  };
  const onTypesetGripUp = () => {
    typesetDragRef.current = null;
  };
  // Đặt hình dựng từ đề lên bảng; `origin` = tọa độ bảng của góc trên-trái của hình gốc
  const insertGeoFigure = (scene: GeoScene, upTo: number, source: string, at?: { x: number; y: number }, replaceIds?: Set<string>, opts: { fromInk?: boolean; quiet?: boolean; blank?: boolean; topLeft?: boolean; underText?: boolean } = {}): string => {
    // số đo ghi tay cạnh các cạnh của hình vẽ: đúng tỉ lệ + nhãn; nét số chưa dùng được thì ở lại
    if (opts.fromInk && replaceIds) ({ scene, at, replace: replaceIds } = inkLengths(scene, at, strokes.filter((q) => replaceIds!.has(q.id))));
    let origin = at ?? { x: 450, y: 170 };
    // vẽ đến hết phần k → các phần sau ẩn (nút a, b, c… ngay dưới hình để bật/tắt từng phần)
    if (upTo < scene.parts.length - 1) scene = showUpTo(scene, upTo);
    upTo = scene.parts.length - 1;
    let L = layoutGeo(scene, upTo, origin);
    // hình đặt cạnh chữ vừa gõ: `at` là góc TRÊN-TRÁI của khung hình (hình cao, vd. tiếp tuyến cắt By ở xa, không vượt lên khỏi mép trên chỗ đặt)
    if (opts.topLeft && at && (L.ay < at.y || L.ax < at.x)) {
      origin = { x: origin.x + Math.max(0, at.x - L.ax), y: origin.y + Math.max(0, at.y - L.ay) };
      L = layoutGeo(scene, upTo, origin);
    }
    const id = `geo-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const made: Stroke = {
      id,
      points: [{ x: L.ax, y: L.ay }],
      color: strokeColor || '#18181B',
      width: 3,
      typeset: { latex: '', text: scene.title, size: 20, w: L.w, h: L.h },
      shape: { kind: 'solid', title: scene.title, sketch: L.sketch, geo: { scene, upTo, origin, source, ...(opts.fromInk ? { fromInk: true } : {}) } },
    };
    saveToUndo();
    setStrokes((prev) => [...(replaceIds ? prev.filter((q) => !replaceIds.has(q.id)) : prev), made]);
    setGeoPanel({ mode: 'edit', id });
    setGeoCoachOpen(false);
    // dụng cụ dựng nằm ở AI hub: mở sẵn tầng Vẽ hình để thấy ngay có gì (không thêm thanh công cụ thứ hai)
    // chế độ Trực quan (vẽ liên tục): không bật hub đè lên chỗ thầy cô đang vẽ; chip nhận dạng là đủ
    if (!opts.quiet) setHubOpenAt({ path: ['draw'], nonce: Date.now() });
    setSelectedStrokes([]);
    setLassoLoop([]);
    // trang dựng trắng: không có gì để "nhận ra"
    const label = `${scene.dim === 3 ? 'Hình không gian · ' : ''}${scene.title}`;
    if (opts.blank) return id;
    if (opts.underText && L.ax + L.w + 240 < 1200) announceRecognized(label, L.ax + L.w, L.ay + L.h / 2, true);
    else announceRecognized(label, L.ax + L.w / 2, L.ay);
    return id;
  };
  // sự kiện chất lượng (Q1): môn đang khóa + loại việc; chữ chỉ gửi khi giáo viên bật mức "kèm nội dung"
  const qlog = (ev: Omit<QualityEvent, 'subj'>) => logQuality({ ...ev, subj: subjectLock ?? undefined });
  // chữ viết tay máy đã đọc (AI hoặc bộ đọc trên máy) và chữ giáo viên gõ sửa ở ô "Sửa chữ": cặp đọc sai → chữ đúng
  const noteInkRead = () => {
    const read = (aiVisionResult ?? instantResult)?.lines.map((l) => l.latex).join(' \\ ').trim() || '';
    if (!read || selectedStrokes.every((s) => s.typeset)) return;
    const typed = formulaInput.trim();
    const fixed = !!typed && typed.replace(/\s+/g, '') !== read.replace(/\s+/g, '');
    // bộ đọc trên máy đọc sai và giáo viên gõ lại: học mẫu nét riêng của giáo viên này (chỉ khi một dòng, khớp được từng ký tự)
    const learned = fixed && !aiVisionResult && instantResult?.lines.length === 1 ? learnFromCorrection(instantResult.lines[0].symbols, typed) : 0;
    qlog({ kind: 'ink_read', ok: !fixed, text: fixed ? read : undefined, alt: fixed ? typed : undefined, meta: { engine: aiVisionResult ? 'ai' : 'local', learned } });
    if (learned > 0) flashInfo(`Bảng đã nhớ cách viết của thầy cô (${learned} ký hiệu); lần sau sẽ đọc đúng hơn.`, 3500);
  };
  // mẫu nét riêng của giáo viên đang mở bảng: nạp vào bộ đọc khi bảng mở
  useEffect(() => {
    syncPersonalGlyphs();
  }, []);
  // "Không phải mô hình này?": câu vừa được chọn mô phỏng tự động, để giáo viên chọn lại (và bảng nhớ lựa chọn đó)
  const [routePick, setRoutePick] = useState<{ query: string; from: string; at: number } | null>(null);
  const offerRoutePick = (query: string, tpl: string) => {
    if (query.trim()) setRoutePick({ query: query.trim(), from: tpl, at: Date.now() });
  };
  const pickOtherModel = (id: string) => {
    if (!routePick || !PRESETS[id]) return;
    rememberRoute(routePick.query, id);
    qlog({ kind: 'route', ok: false, text: routePick.query, meta: { via: 'repick', from: routePick.from, to: id } });
    setActiveBlueprint(makePresetBlueprint(id));
    setRoutePick(null);
    flashInfo('Đã đổi mô hình. Lần sau viết câu này, bảng mở luôn mô hình thầy cô vừa chọn.', 3500);
  };
  // hình đang được kéo xoay (id): trong lúc kéo khung của nó chỉ nới ra, nhả tay thì thu về vừa hình
  const spinRef = useRef<string | null>(null);
  const relayoutGeo = (q: Stroke): Stroke => {
    const g = q.shape!.geo!;
    const L = layoutGeo(g.scene, g.upTo, g.origin);
    return { ...q, points: [{ x: L.ax, y: L.ay }], typeset: { ...q.typeset!, w: L.w, h: L.h }, shape: { ...q.shape!, sketch: L.sketch } };
  };
  const applyGeo = (id: string, scene: GeoScene, upTo: number) => {
    setStrokes((prev) =>
      prev.map((q) => {
        if (q.id !== id || !q.shape?.geo) return q;
        // chỉ đổi góc xoay (đang kéo xoay hình không gian): giữ khung cũ, chỉ nới ra khi hình chạm mép — khung không co giãn giật theo từng bước
        const prev = q.shape.geo.scene;
        const spinning = spinRef.current === id && !!scene.rot && !!prev.rot && scene.net === prev.net && Object.keys(scene).every((k) => k === 'rot' || (scene as unknown as Record<string, unknown>)[k] === (prev as unknown as Record<string, unknown>)[k]);
        const L = layoutGeo(scene, upTo, q.shape.geo.origin, spinning ? { x: q.points[0].x, y: q.points[0].y, w: q.typeset!.w, h: q.typeset!.h } : undefined);
        return {
          ...q,
          points: [{ x: L.ax, y: L.ay }],
          typeset: { ...q.typeset!, w: L.w, h: L.h },
          shape: { ...q.shape, sketch: L.sketch, geo: { ...q.shape.geo, scene, upTo } },
        };
      }),
    );
  };
  const geoStroke = geoPanel?.mode === 'edit' ? strokes.find((q) => q.id === geoPanel.id && q.shape?.geo) : undefined;
  useEffect(() => {
    const pend = pendingReqRef.current;
    if (!pend || !geoCtl || geoCtl.figureId !== pend.id) return;
    pendingReqRef.current = null;
    for (const src of pend.sources) {
      const res = geoCtl.addRequirementText(src);
      if (res.grew) {
        setSelectedStrokes([]);
        setLassoLoop([]);
        setFormulaInput('');
        flashInfo(`Đã thêm vào hình: ${res.notes.slice(-3).join('; ')}`);
        if (res.ignored.length > 0) setTimeout(() => flashError(res.ignored.slice(0, 2).join(' · '), 5000), 300);
        qlog({ kind: 'geo_req', ok: res.ignored.length === 0, text: res.ignored.length ? src : undefined, meta: { ignored: res.ignored.length } });
        return;
      }
    }
    qlog({ kind: 'geo_req', ok: false, text: pend.sources[0] });
    flashError('Chưa hiểu yêu cầu này. Thử viết rõ hơn, VD: "vẽ đường tròn ngoại tiếp tam giác ABC", "gọi M là trung điểm SC".');
  }, [geoCtl]); // eslint-disable-line react-hooks/exhaustive-deps

  /** dải bảng đang nhìn thấy, trừ thanh công cụ trên và dưới */
  const visibleY = () => {
    const el = boardWrapRef.current;
    const v = viewRef.current;
    const px = ((el?.clientWidth || 1200) / 1200) * v.k;
    return { y0: Math.max(0, (64 - v.ty) / px), y1: ((el?.clientHeight || 675) - 96 - v.ty) / px };
  };
  const voiceFigure = useVoiceFigure({
    strokes,
    setStrokes,
    saveToUndo,
    boardUndo: () => handleUndo(),
    insert: (scene, source, at, replace) => insertGeoFigure(scene, scene.parts.length - 1, source, at, replace ? new Set([replace]) : undefined, { quiet: true, blank: true, topLeft: true }),
    apply: (id, scene) => applyGeo(id, scene, scene.parts.length - 1),
    spin: (id) => {
      const was = spinRef.current;
      spinRef.current = id;
      if (!id && was) setTimeout(() => setStrokes((prev) => prev.map((q) => (q.id === was && q.shape?.geo ? relayoutGeo(q) : q))), 0);
    },
    panelId: geoPanel?.mode === 'edit' ? geoPanel.id : null,
    openPanel: (id) => setGeoPanel((p) => (id === null ? null : p?.mode === 'edit' && p.id === id ? p : { mode: 'edit', id })),
    ctl: geoCtl,
    solid: activeBlueprint?.templateId === 'GEO_SOLID' ? ((activeBlueprint.meta ?? null) as { solid: string; dims?: Record<string, number> } | null) : null,
    closeModel: () => setActiveBlueprint(null),
    area: () => ({ x0: 10, y0: visibleY().y0, x1: 1190, y1: visibleY().y1 }),
  });
  // khung mô hình nổi trên bảng: dời, phóng to bằng lời
  useLiveModel(() => ({
    id: 'khung-bang',
    board: true,
    ...(activeBlueprint && displayMode === 'HOLOGRAM' && {
      move: (dx: number, dy: number) => setHoloPosition((p) => ({ x: Math.max(10, Math.min(1000, p.x + dx)), y: Math.max(HOLO_TOP, Math.min(boardHRef.current - 160, p.y + dy)) })),
      zoom: (k: number) => setHoloScale((z) => Math.max(0.5, Math.min(2.5, Number((z * k).toFixed(2))))),
    }),
  }));

  // ảnh từ ngoài (dán Ctrl+V, tải tệp, kéo thả): đặt lên bảng như một đối tượng ảnh, hoàn tác được
  const [imageNote, setImageNote] = useState('');
  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const insertExternalImage = async (file: File) => {
    setImageNote('Đang đưa ảnh lên bảng…');
    try {
      const img = await loadImageFile(file);
      const fit = fitOnBoard(img.width, img.height);
      // đặt trong phần bảng đang nhìn thấy, vào chỗ trống (không đè chữ đã viết; đang cuộn xuống cuối trang thì ảnh ở cuối)
      const vis = visibleY();
      const at = placeInView(fit.w, fit.h, vis, strokeBoxes(strokes));
      saveToUndo();
      setStrokes((prev) => [...prev, pastedImageStroke(img.src, at.w, at.h, { x: at.x, y: at.y })]);
      setImageNote('');
      flashInfo('Đã đưa ảnh lên bảng — kéo ⠿ trên góc ảnh để dời, −/+ đổi cỡ, viết đè lên ảnh như bình thường.');
    } catch (e) {
      setImageNote((e as Error).message || 'Không đưa được ảnh lên bảng');
      setTimeout(() => setImageNote(''), 4000);
    }
  };
  const insertExternalImageRef = useRef(insertExternalImage);
  insertExternalImageRef.current = insertExternalImage;
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return; // đang gõ chữ thì để dán chữ
      const f = firstImage(e.clipboardData);
      if (!f) return;
      e.preventDefault();
      void insertExternalImageRef.current(f);
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, []);
  // phóng to/thu nhỏ ảnh quanh góc trên-trái, không ra ngoài bảng
  const scaleImage = (id: string, f: number) => {
    saveToUndo();
    setStrokes((prev) =>
      prev.map((s) => {
        if (s.id !== id || !s.typeset) return s;
        const w = Math.min(1200, Math.max(60, s.typeset.w * f));
        const k = w / s.typeset.w;
        return {...s, typeset: {...s.typeset, w, h: s.typeset.h * k}};
      }),
    );
  };
  const deleteTypeset = (id: string) => {
    saveToUndo();
    setStrokes((prev) => prev.filter((s) => s.id !== id));
    setSelectedStrokes((prev) => prev.filter((s) => s.id !== id));
  };
  // Mở hình tại chỗ thành mô phỏng đầy đủ (khai triển, thông số) trong hologram; hình trên bảng vẫn giữ nguyên
  const openShapeFull = (s: Stroke) => {
    const sh = s.shape;
    if (!sh) return;
    let bp: SimulationBlueprint | null = null;
    if (sh.kind === 'solid' && sh.solid) {
      bp = makeSolidBlueprint(sh.solid.kind as SolidKind, sh.solid.dims);
    } else if (sh.kind === 'plane' && sh.plane) {
      const v = sh.plane.verts;
      const cx = v.reduce((a, p) => a + p.x, 0) / v.length;
      const cy = v.reduce((a, p) => a + p.y, 0) / v.length;
      const D = Math.max(...v.map((p) => Math.hypot(p.x - cx, p.y - cy)), 1) * 2;
      const k = 3.8 / D;
      const st = planeStats(v);
      bp = {
        engine: 'MATH',
        templateId: 'MATH_DYNAMIC_GEOMETRY',
        recognizedLatex: `\\text{${sh.title}}`,
        ocrAlternatives: [],
        parameters: [],
        meta: {
          planeKind: 'custom',
          planeTitle: sh.title,
          vertices2D: v.map((p) => [Number(((p.x - cx) * k).toFixed(2)), Number((-(p.y - cy) * k).toFixed(2))]),
          anglesDeg: st.angles,
          sideLengths: st.sides,
        },
        socraticQuestion: 'Khi kéo các đỉnh của tam giác, ba điểm O, G, H có luôn thẳng hàng trên đường thẳng Euler không? Khoảng cách GH gấp mấy lần GO?',
        curriculumLevel: 'THPT_STANDARD',
      } as SimulationBlueprint;
    }
    if (!bp) return;
    const at = onScreen({ x0: s.points[0].x, y0: s.points[0].y, x1: 0, y1: 0 });
    setHoloPosition({ x: Math.max(10, Math.min(630, at.x0)), y: Math.max(HOLO_TOP, Math.min(290, at.y0)) });
    setDisplayMode('HOLOGRAM');
    setActiveBlueprint(bp);
  };

  // Vẽ hình tại chỗ lên ảnh xuất
  const drawShapeOnCtx = (ctx: CanvasRenderingContext2D, s: Stroke) => {
    const sh = s.shape;
    const t = s.typeset;
    if (!sh || !t) return;
    const ox = s.points[0].x;
    const oy = s.points[0].y;
    ctx.save();
    ctx.strokeStyle = s.color;
    ctx.fillStyle = s.color;
    ctx.lineWidth = Math.max(2.5, s.width || 3);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.font = 'italic 700 16px "Times New Roman", serif';
    if (sh.kind === 'plane' && sh.plane) {
      ctx.beginPath();
      sh.plane.verts.forEach((p, i) => (i ? ctx.lineTo(ox + p.x, oy + p.y) : ctx.moveTo(ox + p.x, oy + p.y)));
      ctx.closePath();
      ctx.stroke();
      sh.plane.verts.forEach((p, i) => ctx.fillText(VERTEX_LABELS[i], ox + p.x + 6, oy + p.y - 6));
      drawConstructsOnCtx(ctx, evalConstructs(sh.plane.verts, sh.plane.constructs), ox, oy);
    } else if (sh.kind === 'solid' && sh.sketch) {
      const sk = sh.sketch;
      for (const e of sk.edges) {
        ctx.setLineDash(e.hidden ? [7, 6] : []);
        const usual: string | CanvasGradient | CanvasPattern = ctx.strokeStyle;
        if (e.tint) ctx.strokeStyle = e.tint;
        ctx.beginPath();
        ctx.moveTo(ox + sk.verts[e.a].x, oy + sk.verts[e.a].y);
        ctx.lineTo(ox + sk.verts[e.b].x, oy + sk.verts[e.b].y);
        ctx.stroke();
        ctx.strokeStyle = usual;
      }
      ctx.setLineDash([]);
      sk.verts.forEach((p, i) => ctx.fillText(sk.labels[i] ?? '', ox + p.x + 6, oy + p.y - 6));
    } else if (sh.kind === 'solid' && sh.solid) {
      const wire = solidWire(sh.solid.kind as SolidKind, sh.solid.dims, sh.solid.yaw, sh.solid.pitch, t.w, t.h);
      for (const e of wire.edges) {
        ctx.setLineDash(e.hidden ? [7, 6] : []);
        ctx.beginPath();
        ctx.moveTo(ox + wire.pts[e.a].x, oy + wire.pts[e.a].y);
        ctx.lineTo(ox + wire.pts[e.b].x, oy + wire.pts[e.b].y);
        ctx.stroke();
      }
      ctx.setLineDash([]);
      wire.pts.forEach((p, i) => ctx.fillText(wire.labels[i] ?? '', ox + p.x + 6, oy + p.y - 6));
    }
    ctx.restore();
  };

  // ---------------------------------------------------------------- thu phóng / di chuyển / trang / chữ
  const wrapSize = () => ({ W: boardWrapRef.current?.clientWidth || 1200, H: boardWrapRef.current?.clientHeight || 675 });
  const zoomStep = (f: number) => {
    const { W, H } = wrapSize();
    applyView(zoomAt(viewRef.current, viewRef.current.k * f, W / 2, H / 2, W, H, paperH(boardWrapRef.current)));
  };
  const fitView = () => applyView(FIT_VIEW);
  // "Vừa khung": ôm vừa mọi thứ đã viết trên trang (trước đây chỉ về 100% đầu trang — nội dung ở cuối trang dài bị mất khỏi tầm nhìn)
  const fitToContent = () => {
    const el = boardWrapRef.current;
    const items = strokes.filter((q) => q.points.length > 0);
    if (items.length === 0) return fitView();
    let y0 = Infinity;
    let y1 = -Infinity;
    for (const q of items) {
      const b = bboxOfStrokes([q]);
      y0 = Math.min(y0, b.y0);
      y1 = Math.max(y1, q.typeset ? Math.max(b.y1, q.points[0].y + q.typeset.h) : b.y1);
    }
    applyView(fitContent({ y0, y1 }, el?.clientWidth || 1200, el?.clientHeight || 675, paperH(el), { top: 64, bottom: 96 })); // chừa chỗ thanh trên + dock dưới
  };
  /** Kéo dài trang xuống thêm nửa màn hình rồi cuộn tới cuối (chỗ trống mới) */
  const extendBoard = () => {
    const screen = boardHeight(wrapSz.w, wrapSz.h, 0, 0);
    const next = boardH + Math.round(screen / 2);
    setExtraH(next - screen);
    boardHRef.current = next;
    applyView({ ...viewRef.current, ty: -1e9 }); // clamp đưa về mép dưới của tờ giấy đã dài thêm
  };
  const toggleFullscreen = () => {
    try {
      if (document.fullscreenElement) void document.exitFullscreen();
      else void document.documentElement.requestFullscreen?.();
    } catch {
      /* trình duyệt không cho phép */
    }
  };

  const duplicateSelection = () => {
    if (selectedStrokes.length === 0) return;
    saveToUndo();
    const stamp = Date.now().toString(36);
    const clones: Stroke[] = selectedStrokes.map((s, i) => ({
      ...s,
      id: `${s.id.split('-dup')[0]}-dup${stamp}${i}`,
      points: s.points.map((p) => ({ ...p, x: Math.min(1190, p.x + 32), y: Math.min(660, p.y + 32) })),
    }));
    setStrokes((prev) => [...prev, ...clones]);
    setSelectedStrokes(clones);
  };

  /** Che phần lời giải đang chọn: mỗi dòng một tấm, xếp theo thứ tự lộ (utils/answerCover.ts). */
  const coverSelection = () => {
    const covers = makeCovers(coverLines(selectedStrokes), strokes);
    if (covers.length === 0) return;
    saveToUndo();
    setStrokes((prev) => [...prev, ...covers]);
    setSelectedStrokes([]);
    setLassoLoop([]);
    flashInfo(covers.length > 1 ? `Đã che ${covers.length} dòng; bấm "Lộ bước kế" để lộ lần lượt.` : 'Đã che; chạm vào tấm che hoặc bấm "Lộ bước kế" để lộ.');
  };
  const resetPageState = () => {
    setSelectedStrokes([]);
    setLassoLoop([]);
    setUndoStack([]);
    setRedoStack([]);
    setSketchAlts(null);
    setTextDraft(null);
    setExtraH(0); // trang khác: chiều dài theo nội dung của trang đó
    if (recogRef.current) stopVoice('Đã tắt mic vì sang trang khác. Chạm mic để nói tiếp.');
  };
  const withCurrentPage = () => {
    const n = pages.slice();
    n[pageIdx] = strokes;
    return n;
  };
  /** Thư viện bài: thay cả bảng bằng các trang đã lưu, về trang đầu. */
  const loadLessonPages = (next: Stroke[][]) => {
    const n = next.length ? next : [[]];
    setPages(n);
    setPageIdx(0);
    setStrokes(n[0]);
    resetPageState();
  };
  /** Chiếu bài làm của học sinh (ẩn danh) lên một trang mới sau trang hiện tại và chọn sẵn để chấm từng bước. */
  const showSubmission = (sub: Submission, label: string) => {
    // bài của học sinh lùi xuống một dòng để có dòng tiêu đề "Bài 1 · <đề>" phía trên (cả lớp biết đang xem bài nào, đề gì)
    const work = toBoardStrokes(sub).map((q) => ({ ...q, points: q.points.map((p) => ({ x: p.x, y: p.y + 130 })) }));
    const prompt = room.state.collect?.prompt?.trim();
    const head = `${label} (ẩn danh)${prompt ? ` · ${prompt}` : ''}`;
    const size = 24;
    const title: Stroke = {
      id: `text-sub-${sub.studentId}-${sub.rev}`,
      points: [{ x: 40, y: 70 }], // dưới thanh trang/zoom góc trên
      color: '#57534E',
      width: 0,
      typeset: { latex: `\\text{${escapeTex(`${label} (ẩn danh)${prompt ? ' · ' : ''}`)}}` + (prompt ? (looksMathy(prompt) ? typedToLatex(prompt) : `\\text{${escapeTex(prompt)}}`) : ''), text: head, size, w: Math.min(1100, Math.max(size, head.length * size * 0.55)), h: size * 1.5 },
    };
    const strokes = [title, ...work];
    const n = withCurrentPage();
    n.splice(pageIdx + 1, 0, strokes);
    setPages(n);
    setPageIdx(pageIdx + 1);
    setStrokes(strokes);
    resetPageState();
    setSelectedStrokes(work);
    setIsClassroomOpen(false);
    flashInfo(`Đang chiếu ${label} trên trang mới (ẩn danh). Bài đã được chọn sẵn: chạm AI → Chấm bài để chấm từng bước; lật trang để quay lại.`, 6000);
  };
  // ---------- Ghép bảng với tiết học của trang quản lý ----------
  // Ghép: bài/ảnh chụp bảng lưu LÊN MÁY CHỦ theo tiết, thư viện và bản nháp cục bộ tắt; hết tiết bảng tự dọn sạch.
  const pagesRef = useRef<() => Stroke[][]>(() => []);
  pagesRef.current = withCurrentPage;
  const lastSnap = useRef('');
  const endSession = (message: string) => {
    storeSession(null);
    setSession(null);
    room.leave();
    loadLessonPages([[]]);
    setActiveBlueprint(null);
    setIsVoiceQaOpen(false);
    setIsClassroomOpen(false);
    flashInfo(message + (readStash() ? ' Bảng trước khi ghép vẫn còn: chạm "Ghép tiết" → Khôi phục.' : ''), 9000);
  };
  const [hasStash, setHasStash] = useState(false);
  useEffect(() => setHasStash(!!readStash()), []);
  const restoreStash = () => {
    const st = readStash();
    if (!st) return setHasStash(false);
    saveToUndo();
    loadLessonPages(st.pages);
    clearStash();
    setHasStash(false);
    flashInfo(`Đã khôi phục bảng trước khi ghép (${st.pages.length} trang).`, 4000);
  };
  const endSessionRef = useRef(endSession);
  endSessionRef.current = endSession;
  const applyPair = (r: PairResult) => {
    // bảng tự do đang có nội dung: cất lại trên máy này trước khi bài của tiết thay vào (ngắt ghép xong khôi phục được)
    const stashed = !session && stashBoard(withCurrentPage());
    if (stashed) setHasStash(true);
    storeSession(r.session);
    setSession(r.session);
    lastSnap.current = '';
    // tiết có giáo án mà chưa có trang nào (không gắn bài soạn, chưa có ảnh chụp): dựng sẵn trang bảng từ giáo án
    const plan = r.session.prep?.plan?.body;
    const built = !r.resumed && plan && !pageHasContent(r.pages) ? planToPages(plan) : null;
    loadLessonPages(built ?? r.pages);
    setActiveBlueprint(null);
    room.attachTeacher(r.session.roomId, r.session.roomToken);
    if (built) return flashInfo(`Đã ghép với tiết "${r.session.title}": ${built.length} trang bảng dựng sẵn từ giáo án. Lật trang ở góc trên trái.`, 8000);
    flashInfo(
      (r.resumed ? `Đã ghép lại với tiết "${r.session.title}".` : `Đã ghép với tiết "${r.session.title}" của ${r.session.teacherName}.`) +
        (stashed ? ' Nội dung bảng trước đó đã được cất trên máy này — ngắt ghép xong có thể khôi phục.' : ''),
      stashed ? 8000 : 5000,
    );
  };
  const pairWithCode = async (code: string): Promise<string | null> => {
    try {
      const r = await pairBoard(code, session?.boardToken ?? loadSession()?.boardToken ?? null);
      room.leave(); // rời phòng của tiết trước (nếu có) trước khi nối phòng mới
      applyPair(r);
      return null;
    } catch (e) {
      return e instanceof SessionError ? e.message : 'Không ghép được bảng.';
    }
  };
  const saveLessonToServer = async (title: string): Promise<{ ok: boolean; text: string }> => {
    if (!session) return { ok: false, text: 'Bảng chưa ghép với tiết nào.' };
    try {
      const r = await saveLessonToConsole(session.boardToken, title.trim() || session.title || 'Bài từ bảng', session.classInfo?.name ?? '', withCurrentPage());
      return { ok: true, text: `Đã lưu “${r.title}” (${r.page_count} trang) vào bài soạn của bạn.` };
    } catch (e) {
      return { ok: false, text: e instanceof SessionError ? e.message : 'Không lưu được.' };
    }
  };
  // làm mới trang giữa tiết: nhận lại tiết bằng mã bảng đã lưu trong thẻ trình duyệt
  useEffect(() => {
    const saved = loadSession();
    if (!saved) return;
    let alive = true;
    void resumeBoard(saved.boardToken).then((r) => {
      if (!alive) return;
      if (r === 'gone') {
        storeSession(null);
        flashInfo('Tiết trước đã kết thúc. Hãy ghép bảng với tiết mới.', 6000);
      } else if (r !== 'unavailable') applyPair(r);
    });
    return () => {
      alive = false;
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // tự lưu ảnh chụp bảng theo tiết; máy chủ báo tiết đã hết (410) thì bảng tự dọn
  useEffect(() => {
    if (!session) return;
    const id = window.setInterval(async () => {
      const pages = pagesRef.current();
      const sig = JSON.stringify(pages);
      if (sig === lastSnap.current) return;
      const r = await saveSnapshot(session.boardToken, pages);
      if (r === 'ok') lastSnap.current = sig;
      else if (r === 'gone') endSessionRef.current('Tiết đã kết thúc hoặc bảng đã được ghép sang tiết khác; bảng đã được dọn.');
    }, 10_000);
    return () => window.clearInterval(id);
  }, [session]);
  // phòng bị đóng (giáo viên kết thúc tiết ở trang quản lý) → dọn bảng cho giáo viên sau
  useEffect(() => {
    if (session && room.state.status === 'closed') endSessionRef.current('Tiết đã kết thúc; bảng đã được dọn sạch cho giáo viên sau.');
    if (session && room.state.status === 'error') flashInfo(room.state.error ?? 'Mất kết nối phòng học; lấy mã ghép mới ở trang quản lý.', 8000);
  }, [session, room.state.status]); // eslint-disable-line react-hooks/exhaustive-deps
  // giáo viên chọn chiếu một bài từ trang quản lý: bảng chỉ nhận nhãn ẩn danh và nét vẽ
  useEffect(() => {
    const sh = room.state.shown;
    if (!sh || !session) return;
    showSubmission({ studentId: sh.studentId, name: '', rev: sh.rev, at: 0, strokes: sh.strokes }, sh.label);
  }, [room.state.shown?.nonce]); // eslint-disable-line react-hooks/exhaustive-deps

  const goPage = (to: number) => {
    if (to < 0 || to >= pages.length || to === pageIdx) return;
    const n = withCurrentPage();
    setPages(n);
    setPageIdx(to);
    setStrokes(n[to] ?? []);
    resetPageState();
  };
  // ------------------------------------------------------------ điều khiển từ điện thoại giáo viên (trang quản lý)
  // gói tiết: dàn bài Vi bài giảng + trang bảng + giáo án đang mở, lưu theo giáo viên dạy tiết (mở lại buổi sau, dữ liệu luyện tập của lớp)
  const savePeriodPackage = async (title: string, lesson: MicroLesson): Promise<{ ok: boolean; text: string }> => {
    if (!session) return { ok: false, text: 'Bảng chưa ghép với tiết nào.' };
    try {
      const pages = withCurrentPage();
      const r = await savePackage(session.boardToken, { ...packageFromLesson(lesson, { title: title || session.title, planId: session.prep?.plan?.id, pageCount: pages.length }), pages });
      const topics = r.topics.slice(0, 4).map((t) => t.label).join(', ');
      return { ok: true, text: `Đã lưu gói tiết “${r.title}” vào trang quản lý${topics ? ` · chủ đề cho lớp luyện: ${topics}` : ''}.` };
    } catch (e) {
      return { ok: false, text: e instanceof SessionError ? e.message : 'Không lưu được gói tiết.' };
    }
  };
  // tự đóng gói mỗi phút khi bảng có nội dung mới (trang bảng đi theo ảnh chụp 10 giây, ở đây chỉ gửi dàn bài)
  const pkgCount = useRef(-1);
  const journalCount = useRef(journal.eventCount);
  journalCount.current = journal.eventCount;
  useEffect(() => {
    if (!session) return;
    pkgCount.current = -1;
    const id = window.setInterval(() => {
      if (journalCount.current === pkgCount.current) return;
      const lesson = fullLesson(journal.snapshot(), focusRef.current, []);
      if (!lesson) return;
      const at = journalCount.current;
      void savePackage(session.boardToken, packageFromLesson(lesson, { title: session.title, planId: session.prep?.plan?.id }))
        .then(() => (pkgCount.current = at))
        .catch(() => undefined);
    }, 60_000);
    return () => window.clearInterval(id);
  }, [session]); // eslint-disable-line react-hooks/exhaustive-deps
  // giáo viên chọn giáo án khác ngay trên bảng (ngăn Chuẩn bị bài giảng): thay giáo án của phiên, giữ tài nguyên / mô phỏng của tiết
  const choosePlan = (p: Pick<BoardPrep, 'plan' | 'simTitles'>) => {
    if (!session || !p.plan) return;
    const next: BoardSession = { ...session, prep: { ...(session.prep ?? EMPTY_PREP), plan: p.plan, simTitles: p.simTitles } };
    storeSession(next);
    setSession(next);
    flashInfo(`Đã mở giáo án “${p.plan.body.title}”. Bấm “Dựng cả giáo án thành trang bảng” hoặc đưa từng mục lên bảng.`, 5000);
  };
  const placePlanItem = (item: PrepPlanItem) => {
    const add = itemStrokes(item, pageContentBottom(strokes));
    if (!add.length) return;
    saveToUndo();
    setStrokes((prev) => [...prev, ...add]);
    flashInfo('Đã đưa lên bảng. Kéo ⠿ để đổi chỗ.', 3000);
  };
  const prepSectionPages = useMemo(
    () => (session?.prep?.plan ? planSectionPages(pages.map((p, i) => (i === pageIdx ? strokes : p)), session.prep.plan.body) : []),
    [session?.prep?.plan, pages, pageIdx, strokes],
  );
  const buildPlanPages = () => {
    const plan = session?.prep?.plan?.body;
    if (!plan) return;
    const built = planToPages(plan);
    const cur = withCurrentPage();
    // bảng còn trắng thì thay luôn, đã có nội dung thì nối vào sau
    const next = pageHasContent(cur) ? [...cur, ...built] : built;
    const at = pageHasContent(cur) ? cur.length : 0;
    setPages(next);
    setPageIdx(at);
    setStrokes(next[at]);
    resetPageState();
    flashInfo(`Đã dựng ${built.length} trang bảng từ giáo án.`, 4000);
  };
  const openPrepSim = (id: string) => {
    if (isPreset(id)) setActiveBlueprint(makePresetBlueprint(id));
    else flashError('Bảng này chưa có mô phỏng đó; hãy cập nhật bảng.');
  };
  useEffect(() => {
    const r = room.state.remote;
    if (!r || !session) return;
    const viewerNext = (d: number) => setRemotePage({page: (viewerState?.page ?? 0) + d, nonce: r.nonce});
    switch (r.cmd) {
      case 'page_next':
        if (viewerId) viewerNext(1);
        else if (pageIdx + 1 < pages.length) goPage(pageIdx + 1);
        else addPage();
        break;
      case 'page_prev':
        if (viewerId) viewerNext(-1);
        else goPage(pageIdx - 1);
        break;
      case 'page_go':
        if (typeof r.page === 'number') goPage(Math.min(pages.length - 1, r.page));
        break;
      case 'open_resource':
        if (r.id) (setViewerState(null), setViewerId(r.id));
        break;
      case 'resource_page':
        if (typeof r.page === 'number') setRemotePage({page: r.page, nonce: r.nonce});
        break;
      case 'close_resource':
        setViewerId(null);
        setViewerState(null);
        break;
      case 'open_sim':
        if (r.id) openPrepSim(r.id);
        break;
      case 'close_sim':
        setActiveBlueprint(null);
        break;
      case 'build_plan':
        buildPlanPages();
        break;
      case 'place_item': {
        const item = session.prep?.plan?.body.sections.find((x) => x.id === r.sectionId)?.items.find((x) => x.id === r.itemId);
        if (item) placePlanItem(item);
        break;
      }
    }
  }, [room.state.remote?.nonce]); // eslint-disable-line react-hooks/exhaustive-deps
  // bảng báo trạng thái cho điện thoại: trang bảng, tài liệu đang chiếu (trang), mô phỏng đang mở
  useEffect(() => {
    if (!session || room.state.status !== 'open') return;
    room.send({
      type: 'BOARD_STATE', page: pageIdx, pages: pages.length,
      ...(viewerId ? {viewer: {id: viewerId, page: viewerState?.page ?? 0, pages: viewerState?.pages ?? 0}} : {}),
      ...(activeBlueprint?.templateId ? {sim: activeBlueprint.templateId} : {}),
    });
  }, [session, room.state.status, pageIdx, pages.length, viewerId, viewerState, activeBlueprint]); // eslint-disable-line react-hooks/exhaustive-deps
  const addPage = () => {
    const n = withCurrentPage();
    n.splice(pageIdx + 1, 0, []);
    setPages(n);
    setPageIdx(pageIdx + 1);
    setStrokes([]);
    resetPageState();
  };
  /** "Đưa trang này lên bảng" từ trình xem tài nguyên: trang bảng mới gồm ảnh trang + nét viết đè. */
  const insertResourcePage = (ref: PageRef, ink: InkStroke[]) => {
    const n = withCurrentPage();
    n.splice(pageIdx + 1, 0, insertPageStrokes(ref, ink));
    setPages(n);
    setPageIdx(pageIdx + 1);
    setStrokes(n[pageIdx + 1]);
    resetPageState();
    setViewerId(null);
    flashInfo(`Đã đưa trang ${ref.page + 1} lên bảng (trang ${pageIdx + 2}/${n.length}) — viết đè thoải mái; lật trang ở góc trên trái để quay lại.`, 5000);
  };
  /** Đề sinh ra → mỗi đề một trang mới ngay sau trang đang mở (đề ở trên, chừa chỗ chữa bài); về trang đề đầu. */
  const placeProblems = (list: SimilarProblem[], start: number) => {
    if (!list.length) return;
    const n = withCurrentPage();
    const room = MAX_PAGES - n.length;
    if (room <= 0) return flashError(`Bảng đã đủ ${MAX_PAGES} trang; xóa bớt trang rồi thử lại.`);
    const add = list.slice(0, room).map((p, i) => problemStrokes(p.statement, `$\\textbf{Câu ${start + i}.}$`, 60, 90).strokes);
    n.splice(pageIdx + 1, 0, ...add);
    setPages(n);
    setPageIdx(pageIdx + 1);
    setStrokes(n[pageIdx + 1]);
    resetPageState();
    flashInfo(add.length > 1 ? `Đã đưa ${add.length} đề lên bảng (trang ${pageIdx + 2}–${pageIdx + 1 + add.length}), mỗi đề một trang. Lật trang ở góc trên trái.` : `Đã đưa đề lên trang ${pageIdx + 2} — chữa bài ngay bên dưới.`, 5000);
  };
  const deletePage = () => {
    if (pages.length <= 1) return;
    const n = withCurrentPage();
    n.splice(pageIdx, 1);
    const to = Math.min(pageIdx, n.length - 1);
    setPages(n);
    setPageIdx(to);
    setStrokes(n[to] ?? []);
    resetPageState();
  };

  const SKETCH_TEXT_MAX = 80;
  const TEXT_WRAP_MIN = 70;
  const TEXT_WRAP_W = 520;
  const escapeTex = (t: string) => t.replace(/\\/g, '\\textbackslash{}').replace(/([{}%#&_$^~])/g, (m) => (m === '^' || m === '~' ? `\\${m}{}` : `\\${m}`));
  const commitText = () => {
    const d = textDraft;
    setTextDraft(null);
    const val = d?.value.trim();
    if (!d || !val) return;
    // đề dài (dán nguyên bài): chữ nhỏ hơn, tự xuống dòng trong khung ~520 px thay vì một dòng dài hàng nghìn px nằm ngoài bảng
    // chữ có công thức hiện bằng KaTeX (chữ nghiêng toán rộng hơn ~0,62 cỡ chữ/kí tự); một dòng không vừa bảng thì cũng xuống dòng
    const oneLine = val.length * 30 * (looksMathy(val) ? 0.62 : 0.55);
    const long = val.length > TEXT_WRAP_MIN || oneLine > 1180;
    const size = long ? 22 : 30;
    const w = long ? TEXT_WRAP_W : Math.max(size, oneLine);
    const h = long ? Math.ceil((val.length * size * 0.5) / w + 1) * size * 1.4 : size * 1.5;
    const x = Math.max(10, Math.min(d.x, 1190 - w));
    const y = Math.max(10, Math.min(d.y, 660 - h));
    const st: Stroke = {
      id: `text-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      points: [{ x, y }],
      color: strokeColor,
      width: 0,
      typeset: { latex: looksMathy(val) ? typedToLatex(val) : `\\text{${escapeTex(val)}}`, text: val, size, w, h },
    };
    saveToUndo();
    setStrokes((prev) => [...prev, st]);
    // đề hình học gõ/dán (kể cả đề ngắn như "tam giác ABC, AH vuông góc BC"): vẽ luôn hình bên cạnh (không bắt chọn rồi bấm Vẽ hình)
    {
      const hit = parseRichestGeometry([val]);
      // chữ hẹp: hình bên phải chữ; chữ dài một dòng (đẩy hình ra ngoài mép phải) → hình ngay dưới chữ, không đè lên chữ
      const right = x + w + 30;
      if (hit) insertGeoFigure(hit.scene, hit.scene.parts.length > 1 ? 0 : hit.scene.parts.length - 1, hit.src, right <= 760 ? { x: right, y } : { x, y: y + h + 20 }, undefined, { topLeft: true, underText: right > 760 });
    }
  };

  useEffect(() => {
    const h = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', h);
    return () => document.removeEventListener('fullscreenchange', h);
  }, []);

  // phím tắt: Space giữ để kéo bảng; Ctrl + / − / 0; Ctrl+Z/Y; Ctrl+D nhân đôi; Delete xóa vùng chọn
  const kbRef = useRef<{ undo: () => void; redo: () => void; del: () => void; dup: () => void; zoom: (f: number) => void; fit: () => void; hasSel: boolean } | null>(null);
  kbRef.current = { undo: handleUndo, redo: handleRedo, del: () => handleDeleteSelection(), dup: duplicateSelection, zoom: zoomStep, fit: fitToContent, hasSel: selectedStrokes.length > 0 };
  useEffect(() => {
    const editable = (t: EventTarget | null) => {
      const el = t as HTMLElement | null;
      return !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable);
    };
    const down = (e: KeyboardEvent) => {
      if (editable(e.target)) return;
      const k = kbRef.current;
      if (!k) return;
      const mod = e.ctrlKey || e.metaKey;
      if (e.code === 'Space') {
        spaceDownRef.current = true;
        e.preventDefault();
        (document.activeElement as HTMLElement | null)?.blur?.(); // nút dock đang giữ focus sẽ bị Space "bấm" nếu không bỏ focus
        return;
      }
      if (mod && (e.key === '+' || e.key === '=')) {
        e.preventDefault();
        k.zoom(1.25);
      } else if (mod && (e.key === '-' || e.key === '_')) {
        e.preventDefault();
        k.zoom(0.8);
      } else if (mod && e.key === '0') {
        e.preventDefault();
        k.fit();
      } else if (mod && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) k.redo();
        else k.undo();
      } else if (mod && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        k.redo();
      } else if (mod && e.key.toLowerCase() === 'd' && k.hasSel) {
        e.preventDefault();
        k.dup();
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && k.hasSel) {
        e.preventDefault();
        k.del();
      }
    };
    const up = (e: KeyboardEvent) => {
      if (e.code === 'Space') spaceDownRef.current = false;
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, []);

  // Ctrl/⌘ + cuộn (hoặc chụm trên bàn di chuột) = thu phóng quanh con trỏ; cuộn khi đã phóng to = di chuyển bảng
  useEffect(() => {
    const el = boardWrapRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if ((e.target as HTMLElement | null)?.closest?.('[data-testid="hologram-simulation-overlay"]')) return;
      const v = viewRef.current;
      const r = el.getBoundingClientRect();
      const W = el.clientWidth;
      const H = el.clientHeight;
      const CH = paperH(el);
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        // một nấc bánh xe ≈ 100px → ×1.2; chặn cú cuộn lớn (chuột "free-spin", deltaMode dòng) để không nhảy vọt
        const dy = Math.max(-80, Math.min(80, e.deltaY * (e.deltaMode === 1 ? 40 : 1)));
        applyView(zoomAt(v, v.k * Math.exp(-dy * 0.0023), e.clientX - r.left, e.clientY - r.top, W, H, CH));
      } else if (v.k > 1 || CH * v.k > H + 1) {
        // đã phóng to, hoặc bảng đã kéo dài quá một màn: cuộn để đi lên/xuống
        e.preventDefault();
        applyView(panBy(v, -(e.shiftKey ? e.deltaY : e.deltaX), e.shiftKey ? 0 : -e.deltaY, W, H, CH));
      }
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  // Hai ngón chụm/kéo trên cảm ứng: thu phóng + di chuyển bảng (hủy nét đang vẽ dở)
  const gestureDown = (e: React.PointerEvent<HTMLDivElement>) => {
    // bảng phấn: hai chạm cùng lúc là phấn và tay, không phải chụm để phóng (phóng thì nét chiếu lệch khỏi nét phấn)
    if (e.pointerType !== 'touch' || chalkActive()) return;
    const g = gestureRef.current;
    g.touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (g.touches.size === 2) {
      const [a, b] = Array.from(g.touches.values());
      g.active = true;
      g.d0 = Math.max(1, Math.hypot(a.x - b.x, a.y - b.y));
      g.mid0 = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      g.v0 = viewRef.current;
      livePointsRef.current = [];
      setCurrentStroke([]);
      isDrawingRef.current = false;
      activePointerRef.current = null;
      moveRef.current = null;
      e.stopPropagation();
    } else if (g.active) {
      e.stopPropagation();
    }
  };
  const gestureMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const g = gestureRef.current;
    if (e.pointerType !== 'touch' || !g.touches.has(e.pointerId)) return;
    g.touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (!g.active || g.touches.size < 2) return;
    e.stopPropagation();
    const el = boardWrapRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const [a, b] = Array.from(g.touches.values());
    const d = Math.max(1, Math.hypot(a.x - b.x, a.y - b.y));
    const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    const z = zoomAt(g.v0, g.v0.k * (d / g.d0), g.mid0.x - r.left, g.mid0.y - r.top, el.clientWidth, el.clientHeight, paperH(el));
    applyView(panBy(z, mid.x - g.mid0.x, mid.y - g.mid0.y, el.clientWidth, el.clientHeight, paperH(el)));
  };
  const gestureUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'touch') return;
    const g = gestureRef.current;
    const had = g.active;
    g.touches.delete(e.pointerId);
    if (had) e.stopPropagation();
    if (g.touches.size === 0) g.active = false;
  };

  const handleDeleteSelection = () => {
    if (selectedStrokes.length === 0) return;
    saveToUndo();
    const ids = new Set(selectedStrokes.map((s) => s.id));
    setStrokes((prev) => prev.filter((s) => !ids.has(s.id)));
    setSelectedStrokes([]);
    setLassoLoop([]);
  };

  /** Khung trên trang giấy → chỗ nó hiện trên màn hình (đơn vị 1200 theo bề ngang). Mô hình nổi đứng yên trên màn hình, không cuộn/phóng theo giấy. */
  const onScreen = <B extends { x0: number; y0: number; x1: number; y1: number }>(b: B) => {
    const v = viewRef.current;
    const s = boardScale || 1;
    return { x0: b.x0 * v.k + v.tx / s, y0: b.y0 * v.k + v.ty / s, x1: b.x1 * v.k + v.tx / s, y1: b.y1 * v.k + v.ty / s };
  };
  /** chiều cao màn hình bảng theo cùng đơn vị (675 khi khung 16:9) */
  const screenH = () => (boardWrapRef.current?.clientHeight || 0) / (boardScale || 1) || 675;
  const holoNow = useRef({ pos: holoPosition, scale: holoScale });
  holoNow.current = { pos: holoPosition, scale: holoScale };
  /** Chữ có sẵn lúc mở mô hình và chỗ mô hình được đặt: chữ viết thêm sau đó không làm mô hình tự chạy đi. */
  const holoPlace = useRef<{ bp: SimulationBlueprint; boxes: ReturnType<typeof strokeBoxes>; from?: { x: number; y: number }; at?: { x: number; y: number }; wide?: number; decided?: boolean } | null>(null);
  const [holoNarrow, setHoloNarrow] = useState(false);
  const narrowNow = useRef(false);
  narrowNow.current = holoNarrow;
  // Hologram cao hơn bảng thì bảng cắt mất thanh trượt phía dưới: tự thu nhỏ vừa khung và đẩy lên cho thấy đủ.
  // Chạy khi mở và mỗi khi mô hình đổi chiều cao (hình 3D nạp xong, mở Lý thuyết); thầy cô đã tự phóng/thu thì giữ nguyên cỡ đó.
  useEffect(() => {
    if (!activeBlueprint) holoPlace.current = null;
    if (!activeBlueprint || displayMode !== 'HOLOGRAM') return;
    const follows = !!holoPlace.current; // mô hình đổi theo nét vẽ thêm: đứng yên chỗ cũ nếu vẫn trống
    const el = boardWrapRef.current?.querySelector('[data-testid="hologram-simulation-overlay"]') as HTMLElement | null;
    if (holoPlace.current?.bp !== activeBlueprint) holoPlace.current = { bp: activeBlueprint, boxes: (frameMode ? inkBoxes : strokeBoxes)(strokesRef.current).map(onScreen) };
    const place = holoPlace.current;
    if (!follows) setHoloNarrow(false);
    let base: number | null = null; // cỡ lúc mở: lý thuyết đóng lại thì về cỡ này
    let fitted: number | null = null;
    let tall = 0; // tab Khung: chiều cao lần đặt trước
    const fit = () => {
      if (!el || !boardScale) return;
      const hCanvas = el.offsetHeight / boardScale;
      const bottom = screenH() - 80 / boardScale; // dock dưới cao ~80 px màn hình: nút của mô hình nằm dưới dock là không bấm được
      const avail = bottom - HOLO_TOP; // dưới hai thanh công cụ trên cùng
      if (hCanvas <= 0) return;
      const { pos, scale: cur } = holoNow.current;
      if (fitted !== null && cur !== fitted) return; // thầy cô đã tự phóng: giữ nguyên
      if (frameMode) {
        // tab Khung: ngay cạnh hình vừa vẽ; x0 = 116 chừa cột nút Tài nguyên, Ghép tiết… ở mép trái
        if (place.at && (place.at.x !== pos.x || place.at.y !== pos.y)) return; // thầy cô đã tự kéo đi chỗ khác
        const ids = shownRef.current.at(-1)?.ids;
        const own = strokesRef.current.filter((s) => ids?.has(s.id));
        const w = el.offsetWidth / boardScale;
        const less = tall - hCanvas > 60 || (narrowNow.current && !place.decided); // đóng Lý thuyết, thu mô tả: được to lại như lúc mở
        tall = hCanvas;
        const spot = placeNear(own.length ? onScreen(bboxOfStrokes(own)) : null, w, hCanvas, Math.min(1.1, FRAME_HOLO_W / w), place.boxes, { x0: 116, y0: HOLO_TOP, x1: 1192, y1: bottom }, (follows || place.at) && !less ? { ...pos, scale: cur } : undefined);
        fitted = spot.scale;
        setHoloScale(spot.scale);
        place.at = { x: spot.x, y: spot.y };
        if (!place.decided && holoWidth(activeBlueprint) > 700) {
          // chỗ hẹp: thử xếp một cột, cách nào cho cảnh rộng hơn (và không đè nét) thì giữ
          const seen = spot.scale * (narrowNow.current ? 1 : 0.63) * w * (spot.clear ? 1 : 0.5);
          place.decided = narrowNow.current || seen >= 320;
          if (!place.decided) {
            place.wide = seen;
            place.at = undefined; // chưa đặt: lần đo sau tính lại từ đầu
            return setHoloNarrow(true);
          }
          if (narrowNow.current && seen < (place.wide ?? 0)) {
            place.at = undefined;
            tall = Infinity;
            return setHoloNarrow(false);
          }
        }
        setHoloPosition(place.at);
        if (!spot.clear) flashInfo('Bảng gần kín nên mô hình đè lên nét. Lau bớt hoặc sang trang mới để mô hình có chỗ.', 5000);
        return;
      }
      base ??= cur;
      const cap = Math.min(base, Math.max(0.45, avail / hCanvas));
      // chưa ai kéo mô hình: tránh chữ đang có; đã kéo thì chỉ giữ cho nằm trong bảng
      const moved = !!place.at && (place.at.x !== pos.x || place.at.y !== pos.y);
      place.from ??= pos;
      const spot = placeClear(moved ? pos : place.from, el.offsetWidth / boardScale, hCanvas, cap, moved ? [] : place.boxes, { x0: 8, y0: HOLO_TOP, x1: 1192, y1: bottom });
      fitted = spot.scale;
      setHoloScale(spot.scale);
      if (!moved) place.at = { x: spot.x, y: spot.y };
      setHoloPosition({ x: spot.x, y: spot.y });
    };
    const t1 = setTimeout(fit, frameMode ? 30 : 700);
    let t2: ReturnType<typeof setTimeout>;
    const ro = typeof ResizeObserver === 'undefined' || !el ? null : new ResizeObserver(() => {
      clearTimeout(t2);
      t2 = setTimeout(fit, 150);
    });
    if (el) ro?.observe(el);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      ro?.disconnect();
    };
  }, [activeBlueprint, displayMode, boardScale, frameMode]);

  // Theo dõi tỉ lệ hiển thị của bảng (canvas 1200 px → chiều rộng thật) để đặt công thức đúng cỡ
  useEffect(() => {
    const el = boardWrapRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const sync = () => {
      setBoardScale((el.clientWidth || 1200) / 1200);
      setWrapSz({ w: el.clientWidth || 1200, h: el.clientHeight || 675 });
    };
    const ro = new ResizeObserver(sync);
    ro.observe(el);
    sync();
    return () => ro.disconnect();
  }, []);

  // Export board as clean PNG
  const handleExportBoard = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    // Công thức chuẩn nằm ở lớp DOM: ghép vào ảnh xuất dưới dạng văn bản (Unicode) để không bị mất
    // chỉ lấy tới hết phần đã viết (cộng lề), tối thiểu một màn — không kèm cả khoảng trống dài phía dưới của trang đã kéo dài
    const boxes = strokeBoxes(strokes);
    const bottom = boxes.length ? Math.max(...boxes.map((b) => b.y1)) + 40 : 0;
    const cropH = Math.min(boardHRef.current, Math.max(675, bottom));
    const out = document.createElement('canvas');
    out.width = canvas.width;
    out.height = Math.round((canvas.height * cropH) / boardHRef.current);
    const octx = out.getContext('2d');
    let href = canvas.toDataURL('image/png');
    if (octx) {
      octx.drawImage(canvas, 0, 0);
      octx.scale(canvas.width / 1200, canvas.height / boardHRef.current);
      for (const s of strokes) {
        if (!s.typeset || s.image || s.cover) continue; // ảnh đã vẽ sẵn trên canvas
        if (s.shape) {
          drawShapeOnCtx(octx, s);
          continue;
        }
        octx.fillStyle = s.color;
        octx.font = `italic ${Math.round(s.typeset.size)}px "Times New Roman", serif`;
        octx.textBaseline = 'top';
        const lines = (s.typeset.text || latexToPlain(s.typeset.latex)).split('\n');
        lines.forEach((ln, i) => octx.fillText(ln, s.points[0].x, s.points[0].y + i * s.typeset!.size * 1.2));
      }
      href = out.toDataURL('image/png');
    }
    const a = document.createElement('a');
    a.href = href;
    a.download = exportName();
    a.click();
    flashInfo(`Đã tải ảnh bảng về máy (${a.download}) — gửi cho lớp hoặc dán vào giáo án.`);
  };

  // nút "QR xem lại tiết" ở thanh Menu (app/page) mở đúng hộp QR thật này
  const openQrRef = useRef<() => void>(() => undefined);
  useEffect(() => {
    const on = () => openQrRef.current();
    window.addEventListener(OPEN_RECAP_QR, on);
    return () => window.removeEventListener(OPEN_RECAP_QR, on);
  }, []);
  // Pack Smart Notes & QR Recap auto-sync to backend
  const handleOpenQrModal = async () => {
    setIsQrModalOpen(true);
    // Ghi chú cho ứng dụng học sinh (Smart Notes): chỉ khi bảng thật sự có mô phỏng, chỉ gửi đúng dữ liệu của mô phỏng đó
    if (!activeBlueprint) return;
    try {
      const res = await fetch(`${apiBase()}/api/v1/notes/export`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          formula: activeBlueprint.recognizedLatex || '',
          template_id: activeBlueprint.templateId,
          engine: activeBlueprint.engine || 'MATH',
          parameters: activeBlueprint.parameters ? Object.fromEntries(activeBlueprint.parameters.map((p) => [p.key, p.defaultValue])) : {},
          socratic_questions: activeBlueprint.socraticQuestion ? [activeBlueprint.socraticQuestion] : [],
          key_insights: [],
          class_id: session?.classInfo?.name || undefined,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.note) localStorage.setItem('socratic_smart_notes_latest', JSON.stringify(data.note));
      }
    } catch {
      /* máy chủ tắt: QR xem lại tự báo lỗi riêng */
    }
  };
  openQrRef.current = () => void handleOpenQrModal();

  // Voice-to-Blueprint Web Speech API Handler (v3.0)
  // Nhận giọng nói: một phiên mỗi lần chạm mic; chạm lại / đóng thẻ hỏi đáp thì DỪNG THẬT phiên đang nghe (không chỉ đổi nút).
  // Trình duyệt không có nhận giọng nói thì nói thẳng và mời gõ — không giả lập kết quả.
  const openIdRef = useRef<string | undefined>(undefined);
  openIdRef.current = activeBlueprint?.templateId;
  const recogRef = useRef<{ abort: () => void; finish?: () => void } | null>(null);
  const voiceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const voiceBuildRef = useRef<ReturnType<typeof createVoiceBuild> | null>(null);
  /** câu báo quan trọng còn phải để yên tới lúc này, lời nhắc "Mic còn nghe" không đè lên */
  const noticeHoldRef = useRef(0);
  const noticeTimerRef = useRef<ReturnType<typeof setTimeout>>();
  const stopVoice = (notice: string | null = null, ms = 6000) => {
    askNextRef.current = false;
    if (voiceTimerRef.current) clearTimeout(voiceTimerRef.current);
    voiceTimerRef.current = null;
    voiceBuildRef.current?.dispose();
    try {
      recogRef.current?.abort();
    } catch {
      /* phiên đã kết thúc */
    }
    recogRef.current = null;
    setIsVoiceListening(false);
    setVoiceStandby(false);
    setVoiceNotice(notice);
    clearTimeout(noticeTimerRef.current);
    if (notice) noticeTimerRef.current = setTimeout(() => setVoiceNotice((cur) => (cur === notice ? null : cur)), ms);
  };
  // hỏi sẵn máy chủ có nhận giọng nói chuyên dụng không (chỉ khi có micro), để lần chạm mic đầu tiên quyết định được ngay không phải chờ mạng
  useEffect(() => {
    if (typeof navigator !== 'undefined' && typeof navigator.mediaDevices?.getUserMedia === 'function') void fetchSttStatus();
    // rời bảng (đổi tab, thu nhỏ) hoặc chạm nút đọc to: không để micro mở ngầm
    const hide = () => document.hidden && recogRef.current && stopVoice('Đã tắt mic vì thầy cô rời bảng. Chạm mic để nói tiếp.', 15000);
    const quiet = () => recogRef.current && stopVoice('Đã tắt mic để máy đọc.');
    document.addEventListener('visibilitychange', hide);
    window.addEventListener(ASK_ALOUD, quiet);
    return () => {
      document.removeEventListener('visibilitychange', hide);
      window.removeEventListener(ASK_ALOUD, quiet);
      voiceBuildRef.current?.dispose();
      try {
        recogRef.current?.abort();
      } catch {
        /* đã dừng */
      }
    };
  }, []);
  /** đã làm xong lệnh, micro chỉ còn chờ câu sửa: máy được đọc kết quả */
  const [voiceStandby, setVoiceStandby] = useState(false);
  useEffect(() => holdSpeech(isVoiceListening && !voiceStandby), [isVoiceListening, voiceStandby]);
  const VOICE_ERRORS: Record<SttErrorCode, string> = {
    'not-supported': 'Trình duyệt này chưa nhận được giọng nói (dùng Chrome hoặc Edge). Thầy cô gõ câu hỏi vào ô Hỏi đáp nhé.',
    'not-allowed': 'Bảng chưa được phép dùng micro: chạm biểu tượng ổ khóa cạnh địa chỉ trang → cho phép Micro, rồi chạm mic lại.',
    'no-speech': 'Chưa nghe thấy gì — chạm mic rồi nói gần micro hơn.',
    network: 'Nhận giọng nói cần Internet; mạng đang chập chờn. Thầy cô gõ câu hỏi vào ô Hỏi đáp nhé.',
    'audio-capture': 'Không thấy micro nào trên máy này. Cắm micro hoặc gõ câu hỏi nhé.',
    silent: 'Micro đang mở nhưng không có tiếng. Chạm mic để thử lại; vẫn vậy thì đóng ứng dụng khác đang dùng micro rồi tải lại trang.',
    'server-unavailable': 'Nhận giọng nói chưa dùng được lúc này. Thầy cô gõ câu hỏi vào ô Hỏi đáp nhé.',
    other: 'Chưa nhận được giọng nói. Chạm mic để thử lại.',
  };
  // Nói → dựng mô hình ngay lúc nói (đòn bẩy…): xem utils/voice/voiceBuild.ts. Lời không phải mô hình đi đường cũ: hỏi đáp hoặc Trực quan.
  /** Lời nói là lệnh cho mô hình đang mở (hay hình trên bảng): làm ngay, báo đã làm gì. Trả false nếu không phải lệnh. */
  const lastActsRef = useRef<ModelAct[]>([]);
  /** `keep`: micro còn nghe tiếp lệnh sau; việc phải đọc thành tiếng thì vẫn dừng nghe */
  const runVoiceOrder = (text: string, keep = false): boolean | string => {
    if (keep && CLOSE_MODEL.test(text) && liveState()) {
      setActiveBlueprint(null);
      setVoiceNotice('Đã đóng mô hình. Mời nói tiếp…');
      return true;
    }
    const o = voiceOrders(text, liveState(), liveFind, lastActsRef.current);
    if (!o) return false;
    setIsVoiceQaOpen(false);
    const tell = (t: string) => stopVoice(t.length > 180 ? `${t.slice(0, 180)}…` : t, 5000);
    if ('say' in o && keep && /\?$|không có .{2,40} để đổi/.test(o.say)) {
      // bảng hỏi lại hay báo không đổi được thì phải nghe câu tiếp
      setVoiceNotice(o.say);
      return o.say;
    }
    if ('say' in o) {
      tell(o.say);
      speak(o.say, true); // thầy cô bảo đọc thì đọc, dù chế độ đọc đang tắt
    } else if ('story' in o) {
      tell('Đang đọc câu hỏi của mô hình…');
      window.dispatchEvent(new CustomEvent<StoryCmdEvent>(STORY_CMD, { detail: { cmd: o.story, tell } }));
    } else {
      lastActsRef.current = o.acts;
      if (!keep) stopVoice(null);
      void showOnModel(o.acts, false).then((r) => {
        if (keep && voiceBuildRef.current) setVoiceNotice((n) => (n === null ? n : `${r.map((x) => x.say.replace(/\.$/, '')).join('. ')}. Mời nói tiếp…`));
        else flashInfo(r.map((x) => x.say).join('. '), 5000);
        sayAfter(o.acts, r.filter((x, k) => !x.ok || o.acts[k].do !== 'set').map((x) => x.say).join('. '));
      });
    }
    return true;
  };
  const deliverUtterance = (text: string) => {
    if (!askNextRef.current && runVoiceOrder(text)) return;
    // chạm ô Hỏi AI trên bảng phấn: câu nói kế tiếp luôn là câu hỏi
    const asked = askNextRef.current;
    stopVoice(`Đã nghe: "${text}"`, 4000);
    const question = asked || isQuestion(text) || /\?|tại sao|như thế nào|mấy điểm|là gì|bao nhiêu|vì sao|giải thích|(?<!\p{L})tính (?!chất|từ|cảm|dẫn)|hình này|đồ thị này/iu.test(text);
    // đọc nguyên một đề Lí, Hóa, Sinh: dựng tình huống trong đề, dù câu cuối là "tính…", "hỏi…"
    if (!asked && !isQuestion(text) && problemModel(text)) {
      setIsVoiceQaOpen(false);
      void handleVisualize(text);
      return;
    }
    const draws = /^(?:(?:bây giờ|nào|các em|cô|thầy|em|hãy|ta|và|rồi|giờ|tiếp theo|chúng ta|sẽ|xem|cho|ơi),?\s+)*(?:vẽ|dựng|mở|mô phỏng|chiếu|trực quan|cho(?!\s+(?:cô|thầy|em) hỏi))(?!\p{L})/iu.test(text);
    // đề hình học đọc bằng lời ("cho tam giác ABC vuông tại A, AB bằng 3 cm"): dựng hình; hỏi kèm ("tính BC") thì vẫn mở thẻ hỏi đáp
    if (draws && !asked) {
      const said = text.replace(/(\p{Lu}'?\p{Lu}'?)\s+(?:bằng|dài)\s+(?=\d)/gu, '$1 = ');
      const geo = parseGeometryProblem(said).scene;
      if (geo) {
        insertGeoFigure(geo, geo.parts.length > 1 ? 0 : geo.parts.length - 1, said, undefined, undefined, { quiet: question });
        if (geo.ignored.length > 0) flashError(`Đã vẽ hình; ${geo.ignored.slice(0, 2).join(' · ')}`, 5000);
        if (!question) return setIsVoiceQaOpen(false);
      }
    }
    if (question || (!draws && /thiết diện|lớn nhất|tương giao/i.test(text))) {
      setVoiceQaQuery(text);
      setVoiceQaNonce((n) => n + 1);
      setIsVoiceQaOpen(true);
      return;
    }
    // yêu cầu vẽ / mô phỏng: đóng thẻ hỏi đáp để thấy kết quả trên bảng
    setIsVoiceQaOpen(false);
    const hint = spokenFunctions(text) ?? text;
    setFormulaInput(hint);
    setTimeout(() => void handleVisualize(hint), 300);
  };
  // một phiên nghe kéo dài qua nhiều lần vẽ lại: luôn gọi bản mới nhất
  const visualizeNamed = (hint: string) => handleVisualize(hint);
  const voiceNow = useRef({ order: runVoiceOrder, deliver: deliverUtterance, visualize: visualizeNamed });
  voiceNow.current = { order: runVoiceOrder, deliver: deliverUtterance, visualize: visualizeNamed };
  const handleVoiceDictation = () => {
    // chạm mic khi đang nghe = "tôi nói xong": chốt nốt lời vừa nói rồi dùng nó (trước đây dừng ngay và VỨT lời vừa nói).
    // Chạm lần nữa trong lúc đang chốt thì dừng hẳn.
    if (isVoiceListening) {
      const tok = recogRef.current;
      return tok?.finish ? tok.finish() : stopVoice();
    }
    // Mặc định: nhận giọng của Google có sẵn trong Chrome (không cần khóa); máy chủ (Gemini, dùng khóa) chỉ là dự phòng.
    // iPhone/iPad: nhận giọng có sẵn là của Apple và hay câm từ phiên thứ hai → dùng Google (Gemini qua máy chủ) trước, Apple dự phòng.
    // Đặt `stt_provider` = chrome | server trong localStorage để ép một bên.
    let pref = 'auto';
    try {
      pref = (typeof window !== 'undefined' && window.localStorage.getItem('stt_provider')) || 'auto';
    } catch {
      /* localStorage bị chặn */
    }
    const hasMic = typeof navigator !== 'undefined' && typeof navigator.mediaDevices?.getUserMedia === 'function';
    const useServer = pref !== 'chrome' && hasMic && (pref === 'server' || peekSttStatus()?.available === true);
    const providers: SttProvider[] = !useServer ? [chromeProvider()] : pref === 'server' || isIOS() ? [serverProvider(), chromeProvider()] : [chromeProvider(), serverProvider()];
    if (hasMic && pref !== 'chrome') void fetchSttStatus(); // làm tươi trạng thái cho lần sau

    let finishing = false;
    const token = {
      abort: () => sess?.stop(),
      finish: () => {
        if (finishing || !sess) return stopVoice();
        finishing = true;
        if (voiceTimerRef.current) clearTimeout(voiceTimerRef.current);
        setVoiceNotice('Đang chốt lời vừa nói…');
        // nhà cung cấp trả nốt chữ rồi onEnd → vb.end(): lời thường đi Hỏi đáp/Trực quan, mô hình thì báo đã hiểu gì.
        // Dự phòng: quá 4 giây chưa xong thì dùng chữ đang có.
        voiceTimerRef.current = setTimeout(() => {
          if (!live()) return;
          vb.end();
          if (live()) stopVoice(null);
        }, 4000);
        sess.finish ? sess.finish() : (vb.end(), live() && stopVoice(null));
      },
    };
    const live = () => recogRef.current === token;
    let sess: { stop: () => void; finish?: () => void } | null = null;
    let gotText = false;
    const vb = createVoiceBuild({
      getOpenId: () => openIdRef.current,
      hint: (t) => {
        const st = liveState();
        return st ? suggestOrders(t, st) : [];
      },
      rephrase: (t) => (askNextRef.current ? Promise.resolve([]) : rephrase(t, boardBrief(openIdRef.current === 'GEO_SOLID' ? null : liveState(), voiceFigure.scene()))),
      onStandby: setVoiceStandby,
      echo: speakingText,
      isOrder: (t) => !askNextRef.current && (CLOSE_MODEL.test(t) && !!liveState() || isOrder(t, liveState(), liveFind, lastActsRef.current)),
      unsure: (t) => !askNextRef.current && isUnsure(t, liveState(), liveFind, lastActsRef.current),
      order: (t) => !askNextRef.current && voiceNow.current.order(t, true),
      geo: {
        ...voiceFigure,
        // mô hình khác đang mở mà lời là lệnh của nó ("nâng vật lên") thì để cho mô hình; khối 3D thì vẽ thành hình trên bảng
        hear: (t, ahead) => (askNextRef.current || (openIdRef.current && openIdRef.current !== 'GEO_SOLID' && isOrder(t, liveState(), liveFind, lastActsRef.current)) ? null : voiceFigure.hear(t, ahead)),
        draw: (h, t) => {
          setIsVoiceQaOpen(false);
          voiceFigure.draw(h, t);
        },
      },
      ask: (t) => {
        askNextRef.current = false;
        setVoiceQaQuery(t);
        setVoiceQaNonce((n) => n + 1);
        setIsVoiceQaOpen(true);
      },
      openTemplate: (id) => {
        setIsVoiceQaOpen(false);
        setActiveBlueprint(makePresetBlueprint(id));
        setSelectedStrokes([]);
        setLassoLoop([]);
        setFormulaInput('');
      },
      openNamed: (t) => {
        askNextRef.current = false;
        setIsVoiceQaOpen(false);
        const hint = spokenFunctions(t) ?? t;
        setFormulaInput(hint);
        void voiceNow.current.visualize(hint);
      },
      problem: (t) => (askNextRef.current ? null : problemModel(t)),
      live: (t) => (askNextRef.current ? null : liveProblem(t)),
      openProblem: (bp) => {
        setIsVoiceQaOpen(false);
        setActiveBlueprint(bp);
        setSelectedStrokes([]);
        setLassoLoop([]);
        setFormulaInput('');
      },
      banner: (t) => {
        // vừa báo kho chưa có mô hình: "Đang mở…" của chính câu ấy và lời nhắc mic không đè lên
        const left = noticeHoldRef.current - Date.now();
        if (live() && !(left > 6500 && /^Đang mở/.test(t)) && !(left > 0 && /^Mic còn nghe/.test(t))) setVoiceNotice(t);
      },
      deliver: (t) => live() && voiceNow.current.deliver(t),
      finish: (n) => live() && n !== null && stopVoice(`${n ? `${n.replace(/\.$/, '')}. ` : ''}Đã tắt mic.`, 6000),
    });
    voiceBuildRef.current?.dispose();
    voiceBuildRef.current = vb;
    vb.start();
    voiceFigure.start();
    lastActsRef.current = [];
    recogRef.current = token;
    setIsVoiceListening(true);
    setVoiceNotice('Đang nghe. Đọc đề, bảo vẽ, chỉnh hình đang mở, hoặc hỏi. Chạm mic để tắt.');
    // không nghe thấy gì sau 12 giây: tự dừng thay vì treo "Đang nghe" mãi
    voiceTimerRef.current = setTimeout(() => stopVoice('Chưa nghe thấy gì — chạm mic rồi nói gần micro hơn.'), 12000);
    const heard = () => {
      if (gotText) return;
      gotText = true;
      if (voiceTimerRef.current) clearTimeout(voiceTimerRef.current);
      voiceTimerRef.current = null;
    };

    sess = startStt(providers, {
      onPartial: (t, alts) => {
        if (!live()) return;
        if (t.trim()) heard();
        vb.partial(t, alts);
      },
      onFinal: (t, alts) => {
        if (!live()) return;
        if (t.trim()) heard();
        vb.final(t, alts);
      },
      onFallback: (to) => {
        if (!live()) return;
        // đổi bộ nhận giọng: cho đủ 12 giây nghe lại từ đầu
        if (!gotText && voiceTimerRef.current) {
          clearTimeout(voiceTimerRef.current);
          voiceTimerRef.current = setTimeout(() => stopVoice('Chưa nghe thấy gì — chạm mic rồi nói gần micro hơn.'), 12000);
        }
        setVoiceNotice(to === 'chrome' ? 'Nhận giọng nói của máy chủ chưa dùng được, chuyển sang nhận giọng nói của trình duyệt. Mời thầy cô nói lại…' : 'Trình duyệt chưa nhận được giọng nói, chuyển sang máy chủ. Mời thầy cô nói lại…');
      },
      onError: (code) => {
        if (!live()) return;
        if (code === 'not-supported') setIsVoiceQaOpen(true);
        // mất mạng giữa câu: dùng nốt chữ đã nghe được, không vứt câu đang nói
        if (code === 'network' && vb.text()) {
          vb.end();
          flashError('Mạng chập chờn nên mic đã tắt. Bảng dùng phần đã nghe được.', 8000);
          if (live() && !vb.busy()) stopVoice(null);
          return;
        }
        stopVoice(VOICE_ERRORS[code] ?? VOICE_ERRORS.other, 12000);
      },
      onEnd: () => {
        if (!live()) return;
        vb.end();
        if (live() && !vb.busy()) stopVoice(null);
      },
    });
  };

  // On-demand AI Magic Lasso Compiler
  const runSketchAction = (kind: SketchKind, others: SketchKind[]) => {
    const act = (k: SketchKind, extra = false) => (extra ? SKETCH_EXTRA[k] : SKETCH_ACTIONS[k]());
    const exec = (a: { label: string; blueprint?: SimulationBlueprint; hint?: string } | undefined) => {
      if (!a) return;
      if (a.blueprint) {
        setActiveBlueprint(a.blueprint);
        setSelectedStrokes([]);
        setLassoLoop([]);
      } else if (a.hint) {
        handleVisualize(a.hint);
      }
    };
    const main = act(kind);
    const list = [{ label: main!.label, run: () => exec(main) }];
    const extra = act(kind, true);
    if (extra) list.push({ label: extra.label, run: () => exec(extra) });
    for (const k of others) {
      const a = act(k);
      if (a) list.push({ label: a.label, run: () => exec(a) });
    }
    setSketchAlts(list.length > 1 ? list : null);
    exec(main);
  };

  // Chuyển nét vẽ thành hình tương tác ngay tại vị trí vừa vẽ trên bảng đen (Zero-Background Chalkboard Living Geometry)
  const transformStrokesToGeometryInPlace = useCallback(
    (strokesToTransform: Stroke[], bp: SimulationBlueprint) => {
      if (!strokesToTransform || strokesToTransform.length === 0) return;
      const bb = bboxOfStrokes(strokesToTransform);
      const centerX = (bb.x0 + bb.x1) / 2;
      const centerY = (bb.y0 + bb.y1) / 2;

      // Hình sạch thay thẳng cho nét vẽ trên bảng (như chữ → công thức chuẩn), không đưa vào hologram
      const isSolid = bp.templateId === 'GEO_SOLID';
      const bw = bb.x1 - bb.x0;
      const bh = bb.y1 - bb.y0;
      // Khối vẽ tay: theo dáng người vẽ nhưng là hình chiếu của KHỐI THẬT (cạnh song song, bằng nhau; thêm đỉnh/cạnh khuất), khung ôm sát nét.
      // Nét không khớp phép chiếu nào của khối → khối mẫu (đúng tính chất) thay vì giữ nét tay méo dưới tên khối.
      const sketchGraph = isSolid ? (bp.meta?.sketch as SketchWireGraph | undefined) : undefined;
      const fittedWire = sketchGraph && bw >= 20 && bh >= 20 && bp.meta?.solid ? buildSketchWire(bp.meta.solid as SolidKind, bp.meta.dims as Record<string, number> | undefined, sketchGraph, { x: 0, y: 0 }) : null;
      const PAD = 28;
      const keepDrawn = !!fittedWire?.fitted;
      const side = Math.max(bw, bh, 170);
      const sw = keepDrawn ? bw + 2 * PAD : isSolid ? side : Math.max(bw, 110);
      const sh = keepDrawn ? bh + 2 * PAD : isSolid ? side : Math.max(bh, 110);
      const shape = shapeFromBlueprint(bp, sw, sh);
      if (shape) {
        const ax = keepDrawn ? Math.max(0, Math.min(1200 - sw, bb.x0 - PAD)) : Math.max(0, Math.min(1200 - sw, centerX - sw / 2));
        const ay = keepDrawn ? Math.max(0, Math.min(boardHRef.current - sh, bb.y0 - PAD)) : Math.max(0, Math.min(boardHRef.current - sh, centerY - sh / 2));
        if (keepDrawn && shape.solid && fittedWire) {
          shape.sketch = { ...fittedWire, verts: fittedWire.verts.map((v) => ({ x: v.x - ax, y: v.y - ay })) };
        }
        const ids = new Set(strokesToTransform.map((s) => s.id));
        const inkColor = strokesToTransform[0].color || '#18181B';
        const made: Stroke = {
          id: `shape-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
          points: [{ x: ax, y: ay }],
          color: inkColor,
          width: Math.max(2.5, Math.min(4, strokesToTransform[0].width || 3)),
          typeset: { latex: '', text: shape.title, size: 20, w: sw, h: sh },
          shape,
        };
        saveToUndo();
        setStrokes((prev) => [...prev.filter((s) => !ids.has(s.id)), made]);
        announceRecognized(`${isSolid ? 'Hình không gian · ' : ''}${shape.title}`, ax + sw / 2, ay);
        setSelectedStrokes([]);
        setLassoLoop([]);
        setFormulaInput('');
        setIsLoading(false);
        return;
      }

      const targetW = 560;
      const targetH = 380;
      const at = onScreen({ x0: centerX, y0: centerY, x1: centerX, y1: centerY });
      const newX = Math.max(10, Math.min(1200 - targetW - 10, at.x0 - targetW / 2));
      const newY = Math.max(HOLO_TOP, Math.min(screenH() - targetH - 10, at.y0 - targetH / 2));

      saveToUndo();
      const selIds = new Set(strokesToTransform.map((s) => s.id));
      setStrokes((prev) => prev.filter((s) => !selIds.has(s.id)));

      setHoloPosition({ x: Math.round(newX), y: Math.round(newY) });
      setDisplayMode('HOLOGRAM');
      setActiveBlueprint(bp);
      setSelectedStrokes([]);
      setLassoLoop([]);
      setFormulaInput('');
      setIsLoading(false);
    },
    [strokes],
  );

  /** Đề dựng hình (kèm góc nhìn xoay tự do / độ nghiêng nếu có) → hình dựng THAY các nét `replaced`, đúng chỗ, đúng cỡ nét vẽ. */
  const putSketchFigure = (text: string | null | undefined, replaced: Stroke[], live: boolean, view: Pick<SolidFigure, 'rot' | 'roll'> = {}): boolean => {
    const built0 = text ? buildScene(text).scene : null;
    if (!built0) return false;
    const bb = bboxOfStrokes(replaced);
    const viewed = built0.dim === 3 ? { ...built0, ...(view.rot ? { rot: view.rot } : {}), ...(view.roll ? { roll: view.roll } : {}) } : built0;
    const built = fitSceneToBox(viewed, bb.x1 - bb.x0, bb.y1 - bb.y0); // giữ đúng cỡ hình người vẽ
    insertGeoFigure(built, built.parts.length > 1 ? 0 : built.parts.length - 1, text!, { x: Math.max(10, bb.x0), y: Math.max(10, bb.y0) }, new Set(replaced.map((q) => q.id)), { fromInk: true, quiet: live });
    setFormulaInput('');
    setIsLoading(false);
    return true;
  };
  /**
   * Khối vẽ tay đã nhận ra → hình dựng ĐÚNG loại khối đó (hình hộp chữ nhật: ba cạnh tại một đỉnh vuông góc…), giữ dáng/tỉ lệ người vẽ.
   * Chỉ khi không dựng được cảnh mới dùng hình tại chỗ cũ (đã nắn về hình chiếu của khối thật, không giữ nguyên đỉnh nét tay).
   */
  const putSolidSketch = (sk: { kind: SolidKind; dims: { a?: number; b?: number; c?: number; h?: number }; wire?: SketchWireGraph }, ink: Stroke[], replaced: Stroke[], live: boolean): void => {
    const fig = solidFigureFromSketch(sk.kind, sk.dims, sk.wire);
    if (fig && putSketchFigure(fig.text, replaced, live, fig)) return;
    transformStrokesToGeometryInPlace(ink, makeSolidBlueprint(sk.kind, sk.dims, sk.wire));
  };
  /**
   * MỘT đường nhận dạng nét vẽ tay → hình dựng, dùng chung cho "Vẽ hình" (AI hub) và chế độ Trực quan hình học của nút Hình:
   * khối trước (hộp chữ nhật / lập phương theo tỉ lệ cạnh), rồi đa giác phẳng. Thay CHÍNH các nét bằng cảnh GeoScene (ràng buộc,
   * dụng cụ dựng, kéo đỉnh giữ tính chất) đặt đúng chỗ nét; chỉ khi không dựng được cảnh mới dùng hình mẫu cũ. Trả true nếu đã chuyển.
   */
  /**
   * `auto`: chế độ Trực quan tự chuyển khi dừng tay — chữ viết (đề, nhãn ghi thêm), cụm nét cỡ một chữ (O, D, △) và hình hở (chùm đoạn không có
   * đa giác kín / đường tròn, như nét chữ A, H, C) thì giữ nguyên nét, không nắn thành hình.
   */
  const convertSketchToFigure = (ink: Stroke[], replaced: Stroke[] = ink, live = false, auto = false): boolean => {
    // đang vẽ mạch điện, đòn bẩy, phân tử… (có thể còn vẽ tiếp): không nắn từng mảnh thành hình học
    const model = live ? sketchModelName(ink, subjectLock) : null;
    if (model) {
      const b = bboxOfStrokes(ink);
      announceRecognized(`${model}: khoanh rồi bấm Trực quan để chạy`, (b.x0 + b.x1) / 2, b.y0);
      return false;
    }
    const bb = bboxOfStrokes(replaced);
    if (auto && (looksLikeHandwriting(ink) || Math.max(bb.x1 - bb.x0, bb.y1 - bb.y0) < GEO_LIVE_MIN_SIZE)) return false;
    if (auto && losesParts(ink)) {
      flashInfo(`Chưa đọc chắc hình này nên giữ nguyên nét: còn chỗ hở hoặc kí hiệu chưa rõ. Vẽ thêm rồi dừng tay${frameMode ? ', hoặc khoanh một vòng để mở luôn' : ''}.`, 5500);
      return false;
    }
    const shapeInk = frameStrokes(ink);
    const ids = new Set(replaced.map((q) => q.id));
    const put = (text: string | null | undefined): boolean => putSketchFigure(text, replaced, live);
    // khối tròn xoay vẽ tay (trụ, nón, cầu) và elip: trước đây không nhận ra
    const rd = detectRoundSketch(shapeInk);
    if (rd?.kind === 'ellipse') {
      // elip không phải hình dựng: thay nét tay bằng elip gọn, đúng chỗ, đúng cỡ
      const src0 = ink[ink.length - 1];
      saveToUndo();
      setStrokes((prev) => [...prev.filter((q) => !ids.has(q.id)), { id: `shape-${Date.now()}-${Math.random()}`, points: ellipseStrokePoints(rd.cx, rd.cy, rd.r, rd.h, rd.ang ?? 0), color: src0.color, width: src0.width }]);
      announceRecognized('Elip', rd.cx, rd.cy - rd.h);
      return true;
    }
    if (rd && put(roundSolidText(rd))) return true;
    // đường tròn vẽ tay (kèm đường kính / bán kính / đa giác nội tiếp / tam giác ngoại tiếp): trước đây không nhận ra
    const circ = circleFigureText(shapeInk);
    // chỉ ra "đường tròn" trong khi còn nét khác chưa hiểu (đường cao, tiếp tuyến, đường chéo…) → để bộ nhận dạng hình ghép dựng đủ
    const bareCircle = circ === 'Cho đường tròn (O; 2)' && (detectCircleSketch(shapeInk)?.rest.length ?? 0) > 0;
    // hình ghép (cả hình của một bài): mọi đoạn, đường tròn, điểm chung, chân đường cao, giao điểm, tiếp điểm → một hình có ràng buộc, đặt khít lên chính các nét
    const fig = sketchFigure(shapeInk);
    // có đường phụ (bán kính tới tiếp điểm, đường cao…) hay nhiều đường tròn/cung: bộ đọc "đường tròn + đa giác" sẽ bỏ mất chúng
    const richFig = !!fig?.planar && (fig.scene.aux.length > 0 || (fig.scene.circles?.length ?? 0) > 1);
    if (circ && !bareCircle && !richFig && put(circ)) return true;
    const putFig = () => {
      if (!fig || (auto && fig.open)) return false;
      const { scene, origin } = placeOnInk(fig.scene, fig.anchors);
      insertGeoFigure(scene, scene.parts.length - 1, scene.title, origin, ids, { fromInk: true, quiet: live });
      setFormulaInput('');
      setIsLoading(false);
      return true;
    };
    // nét dừng giữa cạnh khác (chân đường cao, trung tuyến) hay có đường tròn: hình phẳng, không để bộ nhận dạng khối đọc thành lăng trụ/tứ diện
    if (fig?.planar && putFig()) return true;
    // tứ giác + hai đường chéo (không đường tròn): đồ thị giống tứ diện; tứ diện vẽ có nét khuất đứt, không có nét đứt thì là tứ giác phẳng
    if (fig?.quadDiag && !hasDashedLine(ink) && putFig()) return true;
    if (ink.length >= 1) {
      const sk = detectSolidSketch(shapeInk);
      if (sk && sk.confidence >= 0.7) {
        putSolidSketch(sk, ink, replaced, live);
        return true;
      }
    }
    if (shapeInk.length >= 1 && shapeInk.length <= 8) {
      const pl = detectPlaneShapeFromStrokes(shapeInk);
      if (pl && pl.confidence >= 0.78) {
        if (!put(planeTextWithCoords(pl.kind, pl.vertices2D, pl.title))) transformStrokesToGeometryInPlace(ink, makePlaneGeometryBlueprint(pl));
        return true;
      }
    }
    if (putFig()) return true;
    if (bareCircle && put(circ)) return true;
    return false;
  };
  liveConvertRef.current = (ink, auto) => convertSketchToFigure(ink, ink, true, auto); // bộ hẹn giờ của chế độ trực quan gọi bản mới nhất, không giữ state cũ
  liveAttachRef.current = (ink) => {
    let left = ink;
    // hình phẳng dựng sẵn trên bảng, mới nhất trước; chỉ xét nét nằm trong/sát khung hình đó
    const figs = strokesRef.current.filter((q) => q.shape?.geo?.scene.dim === 2 && q.typeset).reverse();
    for (const fig of figs) {
      if (left.length === 0) break;
      const g = fig.shape!.geo!;
      const [x0, y0] = [fig.points[0].x - 40, fig.points[0].y - 40];
      const [x1, y1] = [fig.points[0].x + fig.typeset!.w + 40, fig.points[0].y + fig.typeset!.h + 40];
      const near = left.filter((q) => q.points.length >= 2 && q.points.some((p) => p.x >= x0 && p.x <= x1 && p.y >= y0 && p.y <= y1));
      if (near.length === 0) continue;
      const r = attachInkToScene(g.scene, g.upTo, g.origin, near);
      if (!r) continue;
      const used = new Set(r.used.map((i) => near[i]));
      const usedIds = new Set(r.used.map((i) => near[i].id).filter(Boolean));
      saveToUndo();
      // hình đang mở dụng cụ: đi qua lịch sử của nó (hoàn tác được, lần kéo/dụng cụ sau không ghi đè mất nét vừa thêm)
      if (geoPanel?.mode === 'edit' && geoPanel.id === fig.id && geoCtl?.figureId === fig.id && geoCtl.applyScene) geoCtl.applyScene(r.scene);
      else applyGeo(fig.id, r.scene, g.upTo);
      setStrokes((prev) => prev.filter((q) => !used.has(q) && !(q.id && usedIds.has(q.id))));
      left = left.filter((q) => !used.has(q));
      flashInfo(`Đã thêm vào hình: ${r.notes.slice(-3).join('; ')}`);
    }
    return left;
  };

  /**
   * Chức năng Vẽ hình: chạy ngay theo loại vùng khoanh.
   * 1) chữ đã có (gõ, công thức, AI đã đọc): tên hình (S.ABCD, tam giác nhọn ABC) hoặc cả đề → dựng hình từng phần
   * 2) nét vẽ tay: hình hộp/lập phương/chóp/lăng trụ hoặc đa giác phẳng → nắn thành hình tại chỗ
   * 3) chưa có gì: chờ AI đọc chữ viết tay rồi thử lại bước 1
   */
  /**
   * Nét tay của hình (trừ chữ ghi) đổi thành nét gọn đúng chỗ, trả về các nét mới của hình. Bảng phấn giữ nguyên nét phấn, trừ tab Khung.
   * `used`: chỉ các nét này thuộc hình; tab Khung tự gom khối nên chữ viết sát hình không được mất theo.
   */
  const tidyInPlace = (ink: Stroke[], labelIdx: number[], lines: { x: number; y: number }[][], used?: ReadonlySet<number>): Stroke[] => {
    if (chalkActive() && !frameMode) return ink;
    const labels = new Set(labelIdx.map((i) => ink[i].id));
    const drawn = ink.filter((q, i) => !labels.has(q.id) && (!frameMode || !used || used.has(i)));
    const gone = new Set(drawn.map((q) => q.id));
    const { color, width } = drawn[0] ?? ink[0];
    saveToUndo();
    const neat = lines.map((points) => ({ id: `shape-${Date.now()}-${Math.random()}`, points, color, width }));
    setStrokes((prev) => [...prev.filter((q) => !gone.has(q.id)), ...neat]);
    // nét mới thay nét tay ở mọi chỗ đang nhớ: đã trực quan, đã khoanh một lần, cách hiểu khác
    for (const set of [vizDoneRef.current, onceRef.current, shownRef.current.at(-1)?.ids]) if (set && drawn.some((q) => set.has(q.id))) neat.forEach((q) => set.add(q.id));
    if (otherWaysRef.current) otherWaysRef.current.neat = neat;
    return [...ink.filter((q) => !gone.has(q.id)), ...neat];
  };
  /**
   * Bảng phấn: người đứng bảng chỉ thấy hình phấn vừa vẽ (mô hình ở màn chiếu), nên hình đó là chỗ cầm vật của mô hình.
   * Hình phấn bị xóa, lật trang hay mở mô hình khác thì thôi.
   */
  const heldInkRef = useRef<{ bp: SimulationBlueprint | null; ids: Set<string>; box: ReturnType<typeof bboxOfStrokes>; sig: string; seen: string; neat?: string } | null>(null);
  /** nét vừa mất đi vì lau bảng (không phải lật trang hay hoàn tác) */
  const wipedRef = useRef(false);
  /** hình phấn hiểu theo vài cách: các cách còn lại, chạm Trực quan lần nữa là đổi sang cách kế tiếp (bảng phấn không có chỗ bấm chọn) */
  const otherWaysRef = useRef<{ ink: Stroke[]; ways: { label: string; run: () => void }[]; neat?: Stroke[] } | null>(null);
  // đo trên chữ viết tay và hình hình học: hai loại này hay bị đoán nhầm từ dòng chữ, tam giác, nên chưa chắc thì không tự mở
  const SHY_KINDS = new Set(['lewis', 'motion']);
  const readInk = (ink: Stroke[]) => (idx: number[]) => recognizeLocal(idx.map((i) => ink[i])).lines.map((l) => l.latex).join(' ');
  /** môn của mô hình vẽ tay mở gần nhất: thầy chưa chọn môn thì hình mập mờ (đồ thị, vòng sáu cạnh) hiểu theo bài đang dạy */
  const lastSubjectRef = useRef<Subject | null>(null);
  const readDrawn = (ink: Stroke[], o: Parameters<typeof recognizeDrawn>[1]) => {
    const words = o?.words ?? isWriting(ink);
    const hits = recognizeDrawn(ink, { ...o, words, subject: subjectLock ?? undefined });
    // đỉnh giữa hai mức phẳng là giản đồ năng lượng dù bài vừa dạy là Vật lí: đồ thị v–t hầu như không có dạng này
    if (subjectLock || !lastSubjectRef.current || !chalkActive() || (hits.length === 1 && hits[0].sure) || hits[0]?.fig.kind === 'energy') return hits;
    const hint = recognizeDrawn(ink, { ...o, words, subject: lastSubjectRef.current });
    return hint[0]?.sure ? hint : hits;
  };
  /** hình phấn đang đọc ra mô hình gì, số liệu nào; null = không đủ chắc để tự mở. `kind`: chấp nhận cả khi chưa chắc, miễn đúng loại này */
  const inkSig = (ink: Stroke[], kind?: string, sureOnly = false): { sig: string; used: number } | null => {
    const words = !kind && isWriting(ink); // đã mở mô hình từ hình này rồi thì khỏi xét lại
    const hits = readDrawn(ink, { read: readInk(ink), words });
    const hit = hits.find((h) => h.fig.kind === kind) ?? (hits[0] && (hits[0].sure || hits.length > 1 || !SHY_KINDS.has(hits[0].fig.kind)) ? hits[0] : null);
    if (sureOnly && hits.length && !(hits.length === 1 && hits[0].sure)) return null;
    if (hits.length) return hit && { sig: JSON.stringify(hit.fig), used: hit.used.size };
    const cir = words ? null : recognizeCircuit(ink, readInk(ink));
    return cir?.sure ? { sig: JSON.stringify(cir.circuit), used: ink.length - cir.labels.length } : null;
  };
  /** đã nắn thì so với chính các nét đã nắn: số đo lệch chút ít so với nét tay, không so lại với nét tay kẻo tưởng hình đổi */
  const neatSig = (raw: Stroke[], own: Stroke[], kind: string | undefined, sig: string) => (own === raw || !frameMode ? sig : inkSig(own, kind)?.sig ?? sig);
  const holdInk = (ink: Stroke[], bp: SimulationBlueprint, id: string, sig: string, from: Pick<Drawn, 'hold' | 'half' | 'room'> & { num?: Record<string, number>; grips?: InkGrip[] }) => {
    if (!chalkActive()) return;
    heldInkRef.current = { bp, ids: new Set(ink.map((q) => q.id)), box: bboxOfStrokes(ink), sig, seen: '', neat: frameMode ? ink.at(-1)?.id : undefined };
    setChalkHold({
      id,
      box: from.room ?? bboxOfStrokes(ink),
      half: from.half,
      grips: from.grips,
      value: from.hold && ((p) => from.hold!(p, from.num ?? {})),
      toInk,
    });
  };
  /** điểm trên cửa sổ (px) → toạ độ nét vẽ */
  const toInk = (x: number, y: number) => {
    const r = boardWrapRef.current?.getBoundingClientRect();
    const s = (r?.width || 1200) / 1200;
    const v = viewRef.current;
    return { x: (x - (r?.left ?? 0) - v.tx) / s / v.k, y: (y - (r?.top ?? 0) - v.ty) / s / v.k };
  };
  useEffect(() => {
    const q = heldInkRef.current;
    if (!q || (activeBlueprint === q.bp && strokes.some((s) => q.ids.has(s.id)))) return;
    // vừa lau: chờ ngừng tay rồi followInk xem còn hình hay đã lau hết
    if (activeBlueprint !== q.bp || !wipedRef.current) heldInkRef.current = null;
    setChalkHold(null);
  }, [activeBlueprint, strokes]);
  useEffect(() => () => setChalkHold(null), []);
  const showTimerRef = useRef<ReturnType<typeof setTimeout>>();
  useEffect(() => () => clearTimeout(showTimerRef.current), []);
  /** Mở mô hình của hình `ink`. Tab Khung: cho thấy sơ đồ đã nắn trước, một nhịp sau mô hình mới hiện; đang mở thì đổi theo ngay. */
  const showSketchModel = (bp: SimulationBlueprint, ink: Stroke[], hold: () => void): Promise<void> => {
    setSketchAlts(null);
    setSelectedStrokes([]);
    setLassoLoop([]);
    setFormulaInput('');
    setIsLoading(false);
    const open = () => {
      hold();
      setActiveBlueprint(bp);
    };
    clearTimeout(showTimerRef.current);
    if (!frameMode || activeBlueprint) return Promise.resolve(open());
    const ids = new Set(ink.map((q) => q.id));
    return new Promise((done) => {
      showTimerRef.current = setTimeout(() => {
        if (!strokesRef.current.some((s) => ids.has(s.id))) return; // đã lau hay hoàn tác trong lúc chờ
        open();
        done();
      }, AFTER_TIDY_MS);
    });
  };
  /** Sơ đồ mạch điện → mô hình chạy được. Bảng tương tác: nét tay đổi thành kí hiệu chuẩn đúng chỗ, giữ chữ ghi; bảng phấn ngoài tab Khung: giữ nguyên nét phấn. */
  const openCircuit = (cir: CircuitSketch, ink: Stroke[]) => {
    const own = tidyInPlace(ink, cir.labels, tidyStrokes(cir.circuit));
    const bp = makeCircuitBlueprint(cir.circuit);
    const sig = neatSig(ink, own, undefined, JSON.stringify(cir.circuit));
    const shown = showSketchModel(bp, own, () => holdInk(own, bp, CIRCUIT_ID, sig, { grips: circuitGrips(cir.circuit) }));
    qlog({ kind: 'route', ok: true, meta: { via: 'circuit', tpl: CIRCUIT_ID, parts: cir.circuit.parts.length } });
    // số ghi tay cạnh linh kiện ("R₁ = 10 Ω"): bộ đọc trên máy hay sót chữ Ω, AI đọc xong sau vài giây thì điền lại đúng chỗ
    if (cir.labels.length) {
      void visionPromiseRef.current?.then(async (ai) => {
        await shown;
        const circuit = ai && relabel(cir, ai.lines.map((l) => l.latex).join('\n'));
        if (!circuit) return;
        const next = makeCircuitBlueprint(circuit);
        if (heldInkRef.current?.bp === bp) holdInk(own, next, CIRCUIT_ID, sig, { grips: circuitGrips(circuit) });
        setActiveBlueprint((cur) => (cur === bp ? next : cur));
      }).catch(() => undefined);
    }
  };
  /** Hình Lí, Hóa, Sinh (đòn bẩy, thấu kính, vòng benzene, phả hệ…) → mô hình chạy được theo đúng hình */
  const openDrawn = (hit: Drawn, ink: Stroke[]) => {
    const neat = tidyInPlace(ink, hit.labels, hit.tidy, hit.used);
    lastSubjectRef.current = KINDS[hit.fig.kind].engine as Subject;
    const bp = makeDrawnBlueprint(hit.fig);
    const extra = new Set(ink.filter((_, i) => !hit.used.has(i)).map((q) => q.id));
    const own = neat.filter((q) => !extra.has(q.id));
    const sig = neatSig(ink, neat, hit.fig.kind, JSON.stringify(hit.fig));
    const holdBy = (b: SimulationBlueprint, d: Drawn) => holdInk(own, b, KINDS[d.fig.kind].as ?? drawnId(d.fig.kind), sig, { hold: hit.hold, half: hit.half, room: hit.room, num: d.fig.num, grips: hit.grips?.(d.fig.num) });
    const shown = showSketchModel(bp, own, () => holdBy(bp, hit));
    qlog({ kind: 'route', ok: true, meta: { via: 'drawn', tpl: drawnId(hit.fig.kind) } });
    if (hit.labels.length) {
      void visionPromiseRef.current?.then(async (ai) => {
        await shown;
        const again = ai && relabelDrawn(hit, ai.lines.map((l) => l.latex).join('\n'));
        if (!again) return;
        const next = makeDrawnBlueprint(again.fig);
        if (heldInkRef.current?.bp === bp) holdBy(next, again);
        setActiveBlueprint((cur) => (cur === bp ? next : cur));
      }).catch(() => undefined);
    }
  };
  /** vùng khoanh mà người dùng đã nói "hình khác" */
  const notSketchRef = useRef('');
  /** AI đọc vùng đang khoanh, chờ tối đa 9 giây; null = không đọc được */
  const aiReading = (): Promise<ConvertResult | null> =>
    Promise.race([visionPromiseRef.current ?? Promise.resolve(null), new Promise<null>((r) => setTimeout(() => r(null), 9000))]).catch(() => null);
  /** Vùng khoanh là hình Lí, Hóa, Sinh hay mạch điện thì mở luôn (chưa chắc thì hỏi một chạm); trả false = không phải, `resume` đi tiếp đường cũ. */
  const trySketch = (resume: () => void): boolean => {
    const ink = sourceStrokes(selectedStrokes.filter((q) => !q.typeset));
    if (ink.length < 2 || formulaTouchedRef.current || notSketchRef.current === selKey) return false;
    const said = verdictRef.current?.key === selKey ? verdictRef.current.drawing : undefined;
    if (said === false) return false;
    const words = !said && isWriting(ink);
    const read = readInk(ink);
    const other = { label: 'Hình khác', run: () => { setSketchAlts(null); notSketchRef.current = selKey; resume(); } };
    const hits = readDrawn(ink, {
      words,
      read,
      typed: selectedStrokes.flatMap((q) => {
        if (!q.typeset) return [];
        const b = bboxOfStrokes([q]);
        return [{ text: q.id.startsWith('text-') ? q.typeset.text : q.typeset.latex, c: { x: (b.x0 + b.x1) / 2, y: (b.y0 + b.y1) / 2 } }];
      }),
    });
    /** chưa chắc: bảng tương tác hỏi một chạm; bảng phấn mở luôn cách khả dĩ nhất, chạm Trực quan lần nữa thì đổi cách hiểu */
    const offer = (ways: { label: string; run: () => void }[]) => {
      if (!chalkActive()) return setSketchAlts(ways);
      const last = { label: 'cách đọc chữ, hình học', run: () => { notSketchRef.current = selKey; vizBlock(ink); } };
      const all = [...ways.slice(0, -1), last];
      otherWaysRef.current = { ink, ways: [...all.slice(1), all[0]] };
      all[0].run();
      flashInfo(`Đang hiểu là: ${all[0].label}. Chạm Trực quan lần nữa để đổi sang: ${all[1].label}.`, 6000);
    };
    otherWaysRef.current = null;
    if (hits.length === 1 && hits[0].sure) {
      openDrawn(hits[0], ink);
      return true;
    }
    if (hits.length) {
      offer([...hits.map((h) => ({ label: h.label, run: () => openDrawn(h, ink) })), other]);
      return true;
    }
    if (words) {
      // dáng nét là chữ viết: chờ AI phân xử, không tự đoán ra mạch điện hay cuộn dây
      if (said === null) return false;
      const key = selKey;
      setIsLoading(true);
      void aiReading().then(() => {
        if (lastSelKeyRef.current !== key) return setIsLoading(false);
        if (verdictRef.current?.key !== key) verdictRef.current = { key, drawing: null };
        resume();
      });
      return true;
    }
    const typed = selectedStrokes.flatMap((q) => {
      const label = q.typeset && parseLabel(q.id.startsWith('text-') ? q.typeset.text : q.typeset.latex);
      const b = bboxOfStrokes([q]);
      return label ? [{ ...label, c: { x: (b.x0 + b.x1) / 2, y: (b.y0 + b.y1) / 2 } }] : [];
    });
    const cir = recognizeCircuit(ink, read, typed);
    if (!cir) return false;
    if (cir.sure) openCircuit(cir, ink);
    else {
      offer([{ label: 'Mạch điện', run: () => openCircuit(cir, ink) }, other]);
    }
    return true;
  };

  const handleDrawSelection = async () => {
    if (selectedStrokes.length === 0) return;
    noteInkRead();
    if (trySketch(() => void handleDrawSelection())) return;
    setIsLoading(true);
    setErrorMessage(null);
    const typesetHint = selectedStrokes
      .filter((s) => s.typeset)
      .map((s) => (s.id.startsWith('text-') ? s.typeset!.text : s.typeset!.latex))
      .join('\n');
    const ink = sourceStrokes(selectedStrokes);
    // nhãn đỉnh (A, B, C), dấu góc vuông, dấu bằng nhau… là nét nhỏ viết kèm: nhận dạng hình chỉ dựa vào các nét LỚN (khung hình)
    const shapeInk = frameStrokes(ink);
    // Chọn đúng hình đã dựng: chỉ mở dụng cụ của hình đó
    const pickedFigure = selectedStrokes.length > 0 && selectedStrokes.every((q) => q.shape?.geo);
    if (pickedFigure) {
      setGeoPanel({ mode: 'edit', id: selectedStrokes[0].id });
      setHubOpenAt({ path: ['draw'], nonce: Date.now(), at: screenBeside(selectedStrokes[0]) });
      setSelectedStrokes([]);
      setLassoLoop([]);
      setIsLoading(false);
      return;
    }
    // Trên bảng đã có hình dựng: chữ khoanh là YÊU CẦU thêm vào hình đó (VD "vẽ đường tròn ngoại tiếp"), không vẽ hình mới
    const figures = strokes.filter((q) => q.shape?.geo);
    const selBox = bboxOfStrokes(selectedStrokes);
    const dist2 = (q: Stroke) => {
      const g = q.points[0];
      return Math.hypot(g.x - (selBox.x0 + selBox.x1) / 2, g.y - (selBox.y0 + selBox.y1) / 2);
    };
    const target = figures.length === 0 ? null : (geoPanel?.mode === 'edit' && figures.find((q) => q.id === geoPanel.id)) || [...figures].sort((a, b) => dist2(a) - dist2(b))[0];
    const requirementText = () => {
      const ai = aiVisionResult;
      return [formulaInput, ai ? ai.lines.map((l) => l.text).join('\n') : '', ai ? ai.lines.map((l) => l.latex).join('\n') : '', typesetHint].filter((x) => x && x.trim());
    };
    // Đề đã gõ thì bảng đã tự dựng hình ngay lúc gõ: "Vẽ hình" lần nữa không dựng bản thứ hai đè lên đề — mở dụng cụ của hình đó
    const norm = (t: string) => t.replace(/\s+/g, ' ').trim().toLowerCase();
    const selText = norm(selectedStrokes.filter((q) => q.id.startsWith('text-')).map((q) => q.typeset!.text).join(' '));
    const sameFigure = selText ? figures.find((q) => { const src = norm(q.shape!.geo!.source || ''); return !!src && (src === selText || selText.includes(src) || src.includes(selText)); }) : undefined;
    if (sameFigure && ink.length === 0) {
      setGeoPanel({ mode: 'edit', id: sameFigure.id });
      setSelectedStrokes([]);
      setLassoLoop([]);
      setIsLoading(false);
      setHubOpenAt({ path: ['draw'], nonce: Date.now(), at: screenBeside(sameFigure) });
      flashInfo('Hình của đề này đã có trên bảng — đã mở dụng cụ của hình để vẽ thêm.', 4000);
      return;
    }
    if (target?.shape?.geo) {
      const sources = requirementText();
      const tryApply = (ctl: GeoController) => {
        for (const src of sources) {
          const res = ctl.addRequirementText(src);
          if (res.grew) {
            setSelectedStrokes([]);
            setLassoLoop([]);
            setFormulaInput('');
            setIsLoading(false);
            flashInfo(`Đã thêm vào hình: ${res.notes.slice(-3).join('; ')}`);
            if (res.ignored.length > 0) setTimeout(() => flashError(res.ignored.slice(0, 2).join(' · '), 5000), 300);
            qlog({ kind: 'geo_req', ok: res.ignored.length === 0, text: res.ignored.length ? src : undefined, meta: { ignored: res.ignored.length } });
            return true;
          }
        }
        return false;
      };
      if (sources.length > 0) {
        if (geoPanel?.mode === 'edit' && geoPanel.id === target.id && geoCtl) {
          if (tryApply(geoCtl)) return;
        } else if (geoPanel?.mode !== 'edit' || geoPanel.id !== target.id) {
          // bật hình đó lên (bộ điều khiển đăng ký xong thì áp yêu cầu)
          pendingReqRef.current = { id: target.id, sources };
          setGeoPanel({ mode: 'edit', id: target.id });
          setIsLoading(false);
          return;
        }
      }
    }
    const fromText = (ai: ConvertResult | null) => {
      const sources = [formulaInput, ai ? ai.lines.map((l) => l.text).join('\n') : '', ai ? ai.lines.map((l) => l.latex).join('\n') : '', typesetHint, instantResult ? instantResult.lines.map((l) => l.latex).join('\n') : ''].filter((x) => x && x.trim());
      return parseRichestGeometry(sources);
    };
    // nét CHỮ VIẾT (đề viết tay "△ABC, AH ⊥ BC"), không phải nét vẽ hình: không đưa cho bộ nắn nét (từng chữ thành đoạn thẳng, "Hình vẽ tay")
    const writing = !typesetHint && looksLikeHandwriting(ink);
    const place = (hit: { scene: GeoScene; src: string }) => {
      const bb = bboxOfStrokes(selectedStrokes);
      // khoanh nét VẼ TAY một hình (đề ngắn như "tam giác ABC", không phải đoạn chữ dài): thay chính các nét bằng hình dựng, không vẽ thêm một hình bên cạnh
      const drawn = !typesetHint && !writing && shapeInk.length >= 1 && hit.src.length <= SKETCH_TEXT_MAX;
      // đề (gõ / viết tay) giữ nguyên: hình bên phải đề, đề rộng gần hết bảng thì đặt ngay dưới đề (không đè lên chữ)
      const right = bb.x1 + 50;
      const beside = right <= 820;
      insertGeoFigure(hit.scene, hit.scene.parts.length > 1 ? 0 : hit.scene.parts.length - 1, hit.src,
        drawn ? { x: Math.max(10, bb.x0), y: Math.max(10, bb.y0) } : beside ? { x: right, y: Math.max(20, bb.y0) } : { x: Math.max(10, bb.x0), y: bb.y1 + 30 },
        drawn ? new Set(selectedStrokes.map((q) => q.id)) : undefined, drawn || beside ? {} : { topLeft: true, underText: true });
      setFormulaInput('');
      setIsLoading(false);
      if (hit.scene.ignored.length > 0) flashError(`Đã vẽ hình; ${hit.scene.ignored.slice(0, 2).join(' · ')}`, 5000);
      // vẽ được nhưng bỏ sót phần đề = chưa hiểu trọn: tính là thất bại để gom câu cần sửa bộ đọc
      qlog({ kind: 'geo_draw', ok: hit.scene.ignored.length === 0, text: hit.scene.ignored.length ? hit.src : undefined, meta: { ignored: hit.scene.ignored.length, dim: hit.scene.dim, via: 'text' } });
    };
    let hit = fromText(aiVisionResult);
    // chữ/đề dài (hoặc không có nét khung) → hình từ chữ ngay; còn nét vẽ tay + nhãn ngắn thì để bộ nhận dạng nét dưới đây giữ ĐÚNG hình người vẽ (tỉ lệ, vị trí)
    if (hit && (typesetHint || writing || shapeInk.length === 0 || hit.src.length > SKETCH_TEXT_MAX)) return place(hit);
    // nét vẽ tay: khối trước (phân biệt hộp chữ nhật / lập phương theo tỉ lệ cạnh), rồi đa giác phẳng
    if (!typesetHint && !writing && convertSketchToFigure(ink, selectedStrokes)) {
      qlog({ kind: 'geo_draw', ok: true, meta: { via: 'sketch', strokes: ink.length } });
      return;
    }
    // có thể là chữ viết tay: chờ AI đọc (tối đa 9 giây) rồi thử lại
    if (hit) return place(hit);
    let ai: ConvertResult | null = null;
    if (visionPendingRef.current && visionPromiseRef.current) {
      ai = await aiReading();
    }
    hit = fromText(ai && ai.lines.length > 0 ? ai : aiVisionResult);
    if (hit) return place(hit);
    // trông như chữ mà AI không đọc ra đề hình học (VD đa giác nhiều cạnh vẽ từng nét ngắn): cuối cùng mới thử nắn nét
    if (writing && !isWriting(ink) && convertSketchToFigure(ink, selectedStrokes)) return;
    setIsLoading(false);
    qlog({ kind: 'geo_draw', ok: false, text: [formulaInput, typesetHint, (ai ?? aiVisionResult)?.lines.map((l) => l.text).join('\n') ?? ''].filter((x) => x && x.trim()).join(' | '), meta: { strokes: ink.length, frames: shapeInk.length } });
    flashError('Chưa nhận ra hình trong vùng khoanh. Khoanh trọn nét vẽ hình, tên hình kèm đỉnh (VD: S.ABCD) hoặc cả đề bài; nếu AI đọc sai chữ thì bấm Sửa chữ.');
  };

  // Ảnh chụp trạng thái bảng gửi kèm câu hỏi AI: lấy lúc hỏi (không dùng bản cũ) nên luôn khớp với những gì đang hiện.
  useEffect(() => { setSimParams({}); setAiParams({}); }, [activeBlueprint?.templateId]);
  const mergedRemoteParams = useMemo(() => {
    const m = { ...(room.state.role === 'teacher' ? room.state.params : {}), ...aiParams };
    return Object.keys(m).length ? m : undefined;
  }, [room.state.role, room.state.params, aiParams]);
  const getBoardContext = useCallback(
    () => buildBoardContext({ strokes, selected: selectedStrokes, blueprint: activeBlueprint, params: simParams, subject: subjectLock, lesson: lessonContext(session), live: liveState() }),
    [strokes, selectedStrokes, activeBlueprint, simParams, subjectLock, session],
  );

  /** Kho chưa có mô hình cho nội dung này: nói thẳng, không mở mô hình gần giống. Vùng khoanh còn nguyên để sửa chữ hay chọn mô hình. */
  const noModel = (hint: string, drawing = false) => {
    const said = drawing ? '' : hint.replace(/\\text\s*\{([^{}]*)\}/g, '$1').replace(/\\\\/g, ' ').replace(/\s+/g, ' ').trim();
    qlog({ kind: 'route', ok: false, text: said || undefined, meta: { via: 'none' } });
    setIsLoading(false);
    setRoutePick(said ? { query: said, from: '', at: Date.now() } : null);
    const say = drawing ? 'Hiện trong cơ sở dữ liệu chưa có mô hình trực quan cho hình vẽ này.'
        : said ? `Hiện trong cơ sở dữ liệu chưa có mô hình trực quan “${said.slice(0, 60)}${said.length > 60 ? '…' : ''}”.`
          : 'Chưa đọc được phần vừa khoanh nên bảng không mở mô hình nào. Viết rõ hơn, hoặc bấm Sửa chữ để gõ lại.';
    // đang nói: báo ngay trên dải của micro, kẻo dải vẫn ghi "Đang mở…"
    if (recogRef.current) {
      noticeHoldRef.current = Date.now() + 7000;
      setVoiceNotice(`${say} Mời nói tiếp…`);
    } else flashInfo(say, 7000);
  };

  const handleVisualize = async (overrideHint?: string) => {
    if (selectedStrokes.length === 0 && !overrideHint) return;
    if (!overrideHint) noteInkRead();
    if (!overrideHint && trySketch(() => void handleVisualize())) return;
    setIsLoading(true);
    setErrorMessage(null);

    // Công thức đã gõ chuẩn (typeset) được chọn → dùng luôn LaTeX của nó làm gợi ý, khỏi phải nhận dạng lại
    const typesetHint = selectedStrokes
      .filter((s) => s.typeset)
      .map((s) => (s.id.startsWith('text-') ? s.typeset!.text : s.typeset!.latex))
      .join(' \\\\ ');
    const inkSelected = sourceStrokes(selectedStrokes);
    // Vision đang đọc mà người dùng chưa gõ gì: chờ tối đa 9 s (bản cục bộ yếu, không dùng làm kết quả chính)
    let awaitedAi: ConvertResult | null = null;
    if (!overrideHint && !formulaInput.trim() && inkSelected.length > 0 && !aiVisionResult) awaitedAi = await aiReading();
    const aiRes = awaitedAi && awaitedAi.lines.length > 0 ? awaitedAi : aiVisionResult;
    let detectedInstantLatex = instantResult ? instantResult.lines.map((l) => l.latex).join(' \\\\ ') : '';
    /** vùng chỉ có chữ: không đoán ra khối, đa giác, hình phác */
    let drawing = (verdictRef.current?.key === selKey ? verdictRef.current.drawing : aiRes?.drawing) ?? undefined;
    const words = !(drawing ?? !isWriting(inkSelected));
    const aiVisionLatex = aiRes ? aiRes.lines.map((l) => l.latex).join(' \\\\ ') : '';
    if (!detectedInstantLatex && !overrideHint && !formulaInput && inkSelected.length > 0) {
      try {
        const localRec = recognizeLocal(inkSelected);
        if (localRec && localRec.lines.length > 0) {
          detectedInstantLatex = localRec.lines.map((l) => l.latex).join(' \\\\ ');
        }
      } catch (e) {
        // bỏ qua nếu lỗi
      }
    }
    // Chữ tiếng Việt đọc từ máy (không phải công thức) mà không giống tên mô phỏng nào thì bỏ đi, đừng coi chuỗi ký tự bừa là công thức
    const wordSources = [detectedInstantLatex, aiRes ? aiRes.lines.map((l) => l.text).join(' ') : ''];
    const namedWords = wordSources.some((t) => !!t && looksLikeWords(t) && !!matchViName(t));
    if (detectedInstantLatex && looksLikeWords(detectedInstantLatex)) {
      const viLocal = matchViName(detectedInstantLatex);
      detectedInstantLatex = viLocal ? viLocal.canon : '';
    }
    const effectiveHint = overrideHint || formulaInput || aiVisionLatex || typesetHint || detectedInstantLatex || '';

    // Hình học (đề bài, tên hình + đỉnh như S.ABCD, nét vẽ tay hình khối/đa giác) được vẽ bằng chức năng VẼ HÌNH,
    // nên bấm Trực quan trên đề hình học cũng dựng hình luôn (không bắt người dùng đi tìm nút khác).
    if (!overrideHint) {
      const geoSources = [formulaInput, aiRes ? aiRes.lines.map((l) => l.text).join('\n') : '', aiRes ? aiRes.lines.map((l) => l.latex).join('\n') : '', typesetHint, effectiveHint].filter((x) => x && x.trim());
      // "ba điện tích đặt tại ba đỉnh tam giác đều" là đề Lí
      const told = !!problemModel(effectiveHint);
      let isGeometry = !told && geoSources.some((src) => !!parseGeometryProblem(src).scene);
      if (!told && !isGeometry && !typesetHint && !namedWords && !words && inkSelected.length >= 1) {
        const sk = detectSolidSketch(inkSelected);
        isGeometry = !!sk && sk.confidence >= 0.7;
      }
      if (!told && !isGeometry && !typesetHint && !namedWords && !words && inkSelected.length >= 1 && inkSelected.length <= 8) {
        const pl = detectPlaneShapeFromStrokes(inkSelected);
        isGeometry = !!pl && pl.confidence >= 0.78;
      }
      if (isGeometry) {
        // hình học: Trực quan vẽ luôn hình (như Vẽ hình) thay vì chỉ báo lỗi bắt người dùng đi tìm nút khác
        setIsLoading(false);
        await handleDrawSelection();
        return;
      }
    }

    // giáo viên này đã từng chọn lại mô hình cho đúng câu này: mở thẳng mô hình đó
    const remembered = !overrideHint && effectiveHint ? preferredRoute(effectiveHint) : null;
    if (remembered && PRESETS[remembered]) {
      qlog({ kind: 'route', ok: true, meta: { via: 'personal', tpl: remembered } });
      setActiveBlueprint(makePresetBlueprint(remembered));
      offerRoutePick(effectiveHint, remembered);
      setSelectedStrokes([]);
      setLassoLoop([]);
      setFormulaInput('');
      setIsLoading(false);
      return;
    }

    // 0. Chữ tiếng Việt gọi tên một mô phỏng: mở thẳng (không cho nét chữ bị nhầm thành khối hình)
    if (!overrideHint && !typesetHint && namedWords && effectiveHint && looksLikeWords(effectiveHint)) {
      const wordBp = matchInstantStemBlueprint(effectiveHint);
      if (wordBp) {
        qlog({ kind: 'route', ok: true, meta: { via: 'words', tpl: wordBp.templateId } });
        offerRoutePick(effectiveHint, wordBp.templateId);
        setActiveBlueprint(wordBp);
        setSelectedStrokes([]);
        setLassoLoop([]);
        setFormulaInput('');
        setIsLoading(false);
        return;
      }
    }

    // 3. Định tuyến tức thì cục bộ (< 25ms, 0 API): nhận ra ngay công thức STEM và đồ thị mà không cần chờ mạng
    const instantBp = matchInstantStemBlueprint(effectiveHint);
    if (instantBp) {
      qlog({ kind: 'route', ok: true, meta: { via: 'instant', tpl: instantBp.templateId } });
      offerRoutePick(effectiveHint, instantBp.templateId);
      setActiveBlueprint(instantBp);
      const notes = instantBp.meta?.saidWarnings as string[] | undefined;
      const told = instantBp.meta?.told as string | undefined;
      if (told) flashInfo(told, 8000);
      else if (notes?.length) flashInfo(notes.join(' '), 6000);
      setSelectedStrokes([]);
      setLassoLoop([]);
      setFormulaInput('');
      setIsLoading(false);
      return;
    }

    // 4. Hình phác thảo STEM (lò xo, sóng, parabol, elip, mạch điện, chạc Y, khí khổng): nhận ngay trên máy
    if (!overrideHint && !typesetHint && !words && inkSelected.length >= 1 && inkSelected.length <= 3) {
      const sk = recognizeSketch(inkSelected.map((s) => ({ points: s.points })));
      if (sk) {
        setIsLoading(false);
        runSketchAction(sk.best.kind, sk.alternatives.map((a) => a.kind));
        return;
      }
    }
    // Đã đọc được (gõ, nói, AI đọc) mà bộ dò trên máy, vốn biết mọi mô hình, không khớp: kho chưa có. Không nhờ máy chủ chọn hộ cái gần giống.
    // Chỉ còn hình vẽ và nét chưa đọc ra là cần máy chủ nhìn ảnh.
    if (drawing === undefined && !overrideHint && formulaInput && !formulaTouchedRef.current && inkSelected.length > 0) {
      // ô công thức mới có tên hình do máy đoán, AI chưa đọc xong: đợi AI rồi hãy kết luận
      const late = await aiReading();
      drawing = late?.drawing;
      if (!drawing && late?.lines.length) return handleVisualize(late.lines.map((l) => l.text || l.latex).join(' '));
    }
    if (!drawing && (overrideHint || formulaInput || aiVisionLatex || typesetHint).trim()) return noModel(effectiveHint);
    let cropData: { blob: Blob; dataUrl: string; sizeKb: number } | null = null;

    try {
      // 1. High-Contrast Thick-Stroke Off-screen crop (min 512x256, 8px ink, #FFFFFF background)
      if (inkSelected.length > 0) {
        try {
          cropData = await exportIsolatedWebp(inkSelected);
        } catch (err) {
          cropData = { blob: new Blob([]), dataUrl: 'data:image/png;base64,mock', sizeKb: 3.5 };
        }
      }

      const rawStoredGeminiKey = typeof window !== 'undefined' ? (localStorage.getItem('gemini_api_key') || '') : '';
      const rawStoredOrKey = typeof window !== 'undefined' ? (localStorage.getItem('openrouter_api_key') || '') : '';
      const storedGeminiKey = rawStoredGeminiKey.replace(/[\r\n]+/g, ',').replace(/[,;\s]+/g, ',').replace(/^,|,$/g, '').trim();
      const storedOrKey = rawStoredOrKey.replace(/[\r\n]+/g, ',').replace(/[,;\s]+/g, ',').replace(/^,|,$/g, '').trim();
      const payload: Record<string, unknown> = {
        image_base64: cropData ? cropData.dataUrl : '',
        hint_text: effectiveHint,
        hint_subject: effectiveHint,
        raw_strokes_json: JSON.stringify(inkSelected),
        gemini_api_key: storedGeminiKey,
        openrouter_api_key: storedOrKey,
        subject_lock: subjectLock,
      };

      const requestHeaders: Record<string, string> = { 'Content-Type': 'application/json' };
      if (storedGeminiKey) {
        requestHeaders['x-gemini-api-key'] = storedGeminiKey;
      }
      if (storedOrKey) {
        requestHeaders['x-openrouter-api-key'] = storedOrKey;
      }

      if (onApiCallSpy) {
        onApiCallSpy(apiEndpoint, { strokeCount: selectedStrokes.length, hint: effectiveHint });
      }

      let resp: Response;
      const customBackend = (typeof window !== 'undefined' ? window.localStorage.getItem('backend_url') : '') || (typeof process !== 'undefined' ? process.env.NEXT_PUBLIC_BACKEND_URL : '') || '';
      try {
        resp = await fetch(apiEndpoint, {
          method: 'POST',
          headers: requestHeaders,
          body: JSON.stringify(payload),
        });
      } catch (fetchErr) {
        if (apiEndpoint.startsWith('/')) {
          if (customBackend) {
            resp = await fetch(`${customBackend.replace(/\/+$/, '')}${apiEndpoint}`, {
              method: 'POST',
              headers: requestHeaders,
              body: JSON.stringify(payload),
            });
          } else {
            resp = await fetch(`${apiBase()}${apiEndpoint}`, {
              method: 'POST',
              headers: requestHeaders,
              body: JSON.stringify(payload),
            });
          }
        } else {
          throw fetchErr;
        }
      }

      if (!resp.ok && apiEndpoint.startsWith('/') && customBackend) {
        try {
          const directResp = await fetch(`${customBackend.replace(/\/+$/, '')}${apiEndpoint}`, {
            method: 'POST',
            headers: requestHeaders,
            body: JSON.stringify(payload),
          });
          if (directResp.ok) resp = directResp;
        } catch {}
      }


      if (!resp.ok) {
        const errText = await resp.text();
        console.error('[Magic Lasso API Error]', resp.status, errText);
        throw new Error(`Mã lỗi HTTP ${resp.status}`);
      }

      const data = await resp.json();
      const bp = data.simulation_blueprint || data;
      // máy chủ không thấy mô hình nào khớp; hoặc là hình vẽ, chữ viết mà AI chưa nhìn ảnh, chỉ bộ đọc công thức đoán ra
      if (bp.meta?.matched === false || ((drawing || words) && !(bp.meta?.matched && String(bp.meta.engine).includes('VISION')))) return noModel(effectiveHint, drawing);
      const formula = data.ocr_result?.recognized_latex || bp.recognizedLatex || effectiveHint || 'y = 2x + 1';
      const conf = data.ocr_result?.confidence ?? 0.98;
      const alts = data.ocr_result?.alternatives || bp.ocrAlternatives || [];

      const finalBp: SimulationBlueprint = {
        ...bp,
        recognizedLatex: formula,
        ocrAlternatives: alts,
      };

      // Kiểm tra độ tin cậy của ký hiệu / công thức nhận diện:
      // Màn hình check lại/sửa (OcrReviewModal) CHỈ hiện khi độ tin cậy của AI Vision thực sự thấp (< 0.80)
      // Nếu AI Vision tự tin (>= 0.80) hoặc dùng bộ nhận diện offline -> chuyển thẳng sang mô phỏng 60FPS
      const isAiVisionUsed = Boolean(
        aiVisionResult ||
        (data?.simulation_blueprint?.meta?.engine && String(data.simulation_blueprint.meta.engine).includes('VISION')) ||
        (data?.ocr_result && data.ocr_result.confidence !== undefined && conf < 0.80)
      );
      const isLowConfidence = isAiVisionUsed && conf < 0.80;

      qlog({ kind: 'route', ok: true, meta: { via: 'server', tpl: finalBp.templateId, low: isLowConfidence } });
      offerRoutePick(effectiveHint || formula, finalBp.templateId);
      if (isLowConfidence) {
        setPendingBlueprint(finalBp);
        setReviewFormula(formula);
        setReviewConfidence(conf);
        setReviewThumbnailUrl(cropData ? cropData.dataUrl : null);
        setReviewAlternatives(alts);
        setIsOcrReviewOpen(true);
      } else {
        // CP1 Mandate: [Trực quan hóa] always mounts SimulationWidget in <1.5s
        setActiveBlueprint(finalBp);
        setSelectedStrokes([]);
        setLassoLoop([]);
        setFormulaInput('');
      }
    } catch (err: any) {
      console.error('[Magic Lasso] Pipeline Error:', err);
      noModel(effectiveHint, drawing); // không mở đồ thị mặc định thay cho câu trả lời
    } finally {
      setIsLoading(false);
    }
  };

  const handleConfirmReview = (finalFormula: string) => {
    let bp = pendingBlueprint;
    if (!bp) {
      bp = {
        engine: 'MATH',
        templateId: finalFormula.includes('sin') || finalFormula.includes('cos') ? 'MATH_TRIG_WAVE' : 'MATH_FUNC_2D',
        recognizedLatex: finalFormula,
        parameters: [],
        socraticQuestion: 'Làm thế nào để xác định đặc trưng biến thiên của đồ thị này?',
      };
    } else {
      bp = {
        ...bp,
        recognizedLatex: finalFormula,
      };
      if (finalFormula.includes('sin') || finalFormula.includes('cos')) {
        bp.engine = 'MATH';
        bp.templateId = 'MATH_TRIG_WAVE';
      }
    }

    setActiveBlueprint(bp);
    setIsOcrReviewOpen(false);
    setPendingBlueprint(null);
    setSelectedStrokes([]);
    setLassoLoop([]);
    setFormulaInput('');
  };

  const handleCancelReview = () => {
    setIsOcrReviewOpen(false);
    setPendingBlueprint(null);
  };

  const handleQuickFormula = (latex: string) => {
    if (latex.includes('sin') || latex.includes('cos')) {
      setActiveBlueprint({
        engine: 'MATH',
        templateId: 'MATH_TRIG_WAVE',
        recognizedLatex: latex,
        ocrAlternatives: ['y = 2\\sin(3x)', 'y = 2\\cos(3x)', 'y = 3\\sin(2x)'],
        parameters: [
          { key: 'A', label: 'Biên độ (A)', unit: 'cm', defaultValue: 2.0, min: 0.5, max: 5.0, step: 0.5 },
          { key: 'omega', label: 'Tần số góc (ω)', unit: 'rad/s', defaultValue: 3.0, min: 1.0, max: 10.0, step: 1.0 },
          { key: 'phi', label: 'Pha ban đầu (φ)', unit: 'rad', defaultValue: 0.0, min: -3.14, max: 3.14, step: 0.1 },
          { key: 'D', label: 'Độ lệch trục (D)', unit: '', defaultValue: 0.0, min: -3.0, max: 3.0, step: 0.5 },
        ],
        socraticQuestion: 'Nếu tăng tần số góc ω lên gấp đôi, đồ thị sẽ thay đổi như thế nào?',
      });
    } else {
      const isQuad = latex.includes('^2') || latex.includes('²');
      const b = isQuad ? 1 : 0;
      const c = isQuad ? 0 : 2;
      const d = isQuad ? -4 : 1;
      setActiveBlueprint({
        engine: 'MATH',
        templateId: 'MATH_FUNC_2D',
        recognizedLatex: latex,
        ocrAlternatives: ['y = 2x + 1', 'y = x^2 - 4', 'y = x^3 - 3x'],
        parameters: isQuad
          ? [
              { key: 'b', label: 'Hệ số a (x²)', unit: '', defaultValue: b, min: -5, max: 5, step: 0.5 },
              { key: 'c', label: 'Hệ số b (x)', unit: '', defaultValue: c, min: -10, max: 10, step: 0.5 },
              { key: 'd', label: 'Hệ số c (tự do)', unit: '', defaultValue: d, min: -10, max: 10, step: 0.5 },
              { key: 'x0', label: 'Điểm tiếp điểm (x₀)', unit: '', defaultValue: 1, min: -5, max: 5, step: 0.5 },
            ]
          : [
              { key: 'c', label: 'Hệ số góc (k)', unit: '', defaultValue: c, min: -10, max: 10, step: 0.5 },
              { key: 'd', label: 'Tung độ gốc (d)', unit: '', defaultValue: d, min: -10, max: 10, step: 0.5 },
              { key: 'x0', label: 'Điểm tiếp điểm (x₀)', unit: '', defaultValue: 1, min: -5, max: 5, step: 0.5 },
            ],
        socraticQuestion: 'Hệ số tự do d quyết định điểm cắt của đồ thị với trục tung Oy như thế nào?',
      });
    }
  };

  vizRef.current = () => void handleVisualize();
  // dải nút dán trên bảng phấn (utils/chalkFrame CHALK_CMD): Trực quan phần vừa viết, Hoàn tác, Xóa phần vừa viết, Hỏi AI, Trang mới
  const vizDoneRef = useRef(new Set<string>());
  const askNextRef = useRef(false);
  const chalkCmdRef = useRef<Record<ChalkCmd, () => void>>(null!);
  /** khối phấn nào đã dựng ra mô hình nào */
  const shownRef = useRef<{ ids: Set<string>; from: SimulationBlueprint | null; sim: string }[]>([]);
  useEffect(() => {
    const q = shownRef.current.at(-1);
    if (q && !q.sim && activeBlueprint && activeBlueprint !== q.from) q.sim = activeBlueprint.templateId;
  }, [activeBlueprint]);
  const vizBlock = (block: Stroke[]) => {
    block.forEach((s) => vizDoneRef.current.add(s.id));
    shownRef.current.push({ ids: new Set(block.map((s) => s.id)), from: activeBlueprint, sim: '' });
    const b = bboxOfStrokes(block);
    const pad = 14;
    setQuietPick(!!frameMode);
    if (!frameMode) setLassoLoop([{x: b.x0 - pad, y: b.y0 - pad}, {x: b.x1 + pad, y: b.y0 - pad}, {x: b.x1 + pad, y: b.y1 + pad}, {x: b.x0 - pad, y: b.y1 + pad}, {x: b.x0 - pad, y: b.y0 - pad}]);
    pendingVizRef.current = true;
    setSelectedStrokes(block);
  };
  /** Đặt tay lên hình vừa vẽ rồi kéo: đọc chắc chắn ra hình nào thì mở mô hình đó, không cần nút Trực quan. Chữ và hình chưa chắc thì để yên. */
  const touchReadRef = useRef('');
  // đóng mô hình hay mở mô hình khác rồi đặt tay lại đúng hình cũ: phải mở được lần nữa
  useEffect(() => { touchReadRef.current = ''; }, [activeBlueprint]);
  const chalkTouch = ([px, py]: [number, number]) => {
    const p = toInk(px, py);
    const all = sourceStrokes(strokesRef.current);
    if (!all.length || selectedStrokes.length) return;
    // tay hay đặt vào giữa hình, chỗ không có nét nào (giữa khung mạch điện): lấy nét gần nhất rồi xét cả khối
    const far = (q: Stroke[]) => { const b = bboxOfStrokes(q); return Math.max(b.x0 - p.x, p.x - b.x1, b.y0 - p.y, p.y - b.y1, 0); };
    const seed = all.reduce((a, s) => (far([s]) <= far([a]) ? s : a));
    const near = [...all.filter((s) => s !== seed), seed];
    const block = recentBlock(near, new Set());
    if (heldInkRef.current && block.some((s) => heldInkRef.current!.ids.has(s.id))) return;
    // tay kéo dài qua cùng một khối chữ: đọc một lần thôi
    const key = block.map((s) => s.id).join();
    if (touchReadRef.current === key) return;
    touchReadRef.current = key;
    const got = readableBlock(near, inkSig);
    if (got && far(got.block) <= 40) vizBlock(got.block);
  };
  /**
   * Mô hình đang mở từ hình phấn: vẽ thêm một nét, ghi thêm một số hay lau bớt thì mô hình đổi theo, thầy không phải bấm gì.
   * Hình đang dở (lau rồi vẽ lại) đọc không ra thì mô hình giữ nguyên; lau hết hình thì cất mô hình, thầy khỏi với tới nút đóng trên màn chiếu.
   */
  const followInk = () => {
    const q = heldInkRef.current;
    const wiped = wipedRef.current;
    wipedRef.current = false;
    if (!q || activeBlueprint !== q.bp || selectedStrokes.length || !chalkActive()) return;
    const all = sourceStrokes(strokesRef.current);
    if (!wiped && q.neat && all.at(-1)?.id === q.neat) return; // chưa vẽ gì thêm từ lúc nắn
    const inBox = (s: Stroke) => s.points.some((p) => p.x >= q.box.x0 && p.x <= q.box.x1 && p.y >= q.box.y0 && p.y <= q.box.y1);
    const kept = all.filter((s) => q.ids.has(s.id));
    const near = kept.length ? kept : all.filter(inBox);
    const { x0: l, y0: t, x1: r, y1: b } = near.length ? bboxOfStrokes(near) : { x0: 0, y0: 0, x1: 0, y1: 0 };
    if (wiped && Math.hypot(r - l, b - t) < 0.3 * Math.hypot(q.box.x1 - q.box.x0, q.box.y1 - q.box.y0)) {
      heldInkRef.current = null;
      setActiveBlueprint(null);
      return;
    }
    if (!near.length) return;
    // khăn cắt nét thành mảnh mới: các mảnh trong vùng hình vẫn là hình đó
    const block = recentBlock(all, new Set(), BLOCK_GAP, new Set(near.map((s) => s.id)));
    const key = block.map((s) => s.id).join();
    if (q.seen === key) return;
    q.seen = key;
    let kind: string | undefined;
    try { kind = (JSON.parse(q.sig) as { kind?: string }).kind; } catch { /* chưa có hình */ }
    const now = inkSig(block, kind)?.sig;
    if (!now) return;
    // số ghi ngay cạnh hình mà máy chưa đọc ra: mở lại để AI đọc giúp (mô hình không nhảy vì số liệu chưa đổi)
    const { x0, y0, x1, y1 } = q.box;
    const note = block.some((s) => { if (q.ids.has(s.id) || vizDoneRef.current.has(s.id)) return false; const b = bboxOfStrokes([s]); return b.x0 < x1 + 40 && b.x1 > x0 - 40 && b.y0 < y1 + 40 && b.y1 > y0 - 40; });
    if (now !== q.sig || note || !kept.length) vizBlock(block);
  };
  /** Lau bảng đen: xóa đúng phần nét dưới khăn, một lần Hoàn tác là lấy lại cả lượt lau */
  const chalkWipe = (z: ChalkWipe) => {
    const a = toInk(z.x0, z.y0);
    const b = toInk(z.x1, z.y1);
    if (z.first) saveToUndo();
    wipedRef.current = true;
    setStrokes((prev) => eraseInZone(prev, { x0: a.x, y0: a.y, x1: b.x, y1: b.y }, false));
  };
  const inkUnder = (z: Omit<ChalkWipe, 'first'>) => {
    const a = toInk(z.x0, z.y0);
    const b = toInk(z.x1, z.y1);
    return strokesRef.current.some((q) => q.points.some((p) => p.x >= a.x && p.x <= b.x && p.y >= a.y && p.y <= b.y));
  };
  /**
   * Khoanh bằng phấn, không có nút nào: máy tự biết đó là vòng khoanh (utils/chalkCircle.ts) ; khoanh một lần là trực quan, hai lần là trọng tâm.
   * Vẽ tiếp ngay vào vòng thì đó là hình đang vẽ dở, không phải khoanh.
   */
  const circleRef = useRef<{ id: string; ids: string[]; turns: number } | null>(null);
  const focusRef = useRef<FocusItem[]>([]);
  const getFocus = useCallback(() => focusRef.current, []);
  const lastInkRef = useRef(strokes);
  /** thay đổi gần nhất của bảng là một nét vừa viết (không phải lật trang, hoàn tác, lau) */
  const autoArmedRef = useRef(false);
  /** đọc chữ: AI đọc, bản trên máy dự phòng */
  const reader: ReadDeps = {
    local: (q) => {
      const t = recognizeLocal(q).lines.map((l) => l.latex).join(' \\\\ ');
      return looksLikeWords(t) ? matchViName(t)?.canon ?? '' : t;
    },
    ai: async (q) => {
      const r = await Promise.race([recognizeWithAi(q), new Promise<null>((ok) => setTimeout(() => ok(null), 9000))]);
      return r?.lines.length ? { text: r.lines.map((l) => l.text).join('\n'), latex: r.lines.map((l) => l.latex).join(' \\\\ ') } : null;
    },
  };
  /** các nét đã khoanh một lần để trực quan: khoanh thêm lần nữa là trọng tâm */
  const onceRef = useRef(new Set<string>());
  const settleCircle = async () => {
    const c = circleRef.current;
    circleRef.current = null;
    const all = strokesRef.current;
    const ids = new Set(c?.ids);
    const inside = all.filter((s) => ids.has(s.id));
    if (!c || !inside.length || !all.some((s) => s.id === c.id)) return;
    const old = all.filter((s) => s.circle?.ids.some((x) => ids.has(x))).map((s) => s.id);
    const shown = [...shownRef.current].reverse().find((q) => q.sim && inside.filter((s) => q.ids.has(s.id)).length >= 0.6 * inside.length);
    const before = !old.length && inside.filter((s) => onceRef.current.has(s.id)).length >= 0.6 * inside.length;
    inside.forEach((s) => onceRef.current.delete(s.id));
    if (circleTo(c.turns, before) === 'visualize') {
      inside.forEach((s) => onceRef.current.add(s.id));
      setStrokes((prev) => prev.filter((s) => s.id !== c.id && !old.includes(s.id)));
      // mô hình của đúng phần này đang mở thì giữ nguyên, không dựng lại từ đầu
      if (!(shown && activeBlueprint && shown === shownRef.current.at(-1))) vizBlock(inside);
      return flashInfo('Trực quan phần vừa khoanh. Khoanh thêm lần nữa để đánh dấu trọng tâm.', 4500);
    }
    const mark = { ids: c.ids, t: journal.now(), ...(shown ? { sim: shown.sim } : {}) };
    // sáng lên ngay cho thầy thấy máy đã hiểu, chữ đọc sau
    setStrokes((prev) => prev.filter((s) => !old.includes(s.id)).map((s) => (s.id === c.id ? { ...s, highlight: true, color: '#F59E0B', width: Math.max(4, s.width), circle: mark } : s)));
    flashInfo('Đã đánh dấu trọng tâm, cuối tiết sẽ tổng hợp lại.', 3500);
    const src = sourceStrokes(inside);
    const got = inkSig(src) ? { text: '', latex: '' } : await readText(src, reader);
    if (!strokesRef.current.some((s) => s.id === c.id)) return; // đã lau hoặc hoàn tác trong lúc đọc
    const sim = shown?.sim || (got.text || got.latex ? matchInstantStemBlueprint(got.latex || got.text)?.templateId : undefined);
    setStrokes((prev) => prev.map((s) => (s.id === c.id ? { ...s, circle: { ...mark, text: got.text, latex: got.latex, ...(sim ? { sim } : {}) } } : s)));
  };
  const settleRef = useRef(settleCircle);
  settleRef.current = settleCircle;
  useEffect(() => {
    const prev = lastInkRef.current;
    lastInkRef.current = strokes;
    focusRef.current = syncFocus(focusRef.current, strokes);
    autoArmedRef.current = false;
    const one = strokes.length === prev.length + 1 && strokes[strokes.length - 2] === prev[prev.length - 1] ? strokes[strokes.length - 1] : null;
    if (!one || one.highlight || one.typeset || !chalkActive()) return;
    autoArmedRef.current = true;
    const c = circleRef.current;
    if (c) {
      const loop = prev.find((s) => s.id === c.id);
      const [a, b] = [bboxOfStrokes([one]), loop && bboxOfStrokes([loop])];
      // khoanh tiếp vòng nữa quanh đúng phần ấy: hai lần khoanh
      const twice = circledInk(one, sourceStrokes(prev.filter((s) => s.id !== c.id)));
      if (loop && twice && c.ids.filter((x) => twice.inside.some((s) => s.id === x)).length >= 0.6 * c.ids.length) {
        circleRef.current = { id: one.id, ids: c.ids, turns: 2 };
        return setStrokes((q) => q.filter((s) => s.id !== c.id));
      }
      // nét ngắn khép nốt chỗ hở của vòng: vẫn là khoanh
      if (loop && [one.points[0], one.points[one.points.length - 1]].every((p) => loop.points.some((q) => Math.hypot(p.x - q.x, p.y - q.y) < 16)) && Math.max(a.x1 - a.x0, a.y1 - a.y0) < 80) return setStrokes((q) => q.filter((s) => s.id !== one.id));
      if (b && a.x0 < b.x1 + 14 && a.x1 > b.x0 - 14 && a.y0 < b.y1 + 14 && a.y1 > b.y0 - 14) circleRef.current = null;
      else void settleRef.current();
    }
    const joined = joinedCircles(one, strokes.filter((s) => s.circle));
    if (joined.length) return setStrokes((q) => q.map((s) => (joined.includes(s.id) ? { ...s, highlight: undefined, color: one.color, width: one.width, circle: undefined } : s)));
    const hit = circledInk(one, sourceStrokes(prev));
    if (hit) circleRef.current = { id: one.id, ids: hit.inside.map((s) => s.id), turns: hit.turns };
  }, [strokes]);
  useEffect(() => {
    if (!circleRef.current) return;
    const t = setTimeout(() => void settleRef.current(), CIRCLE_IDLE_MS);
    return () => clearTimeout(t);
  }, [strokes]);
  /**
   * Tab Khung: dừng tay là tự trực quan, không bấm gì. Dừng ngắn: chỉ mở hình đọc chắc chắn (vẽ tiếp thì followInk đổi mô hình theo).
   * Dừng lâu: hình chưa chắc, hình học. Chữ viết tay, công thức thì không tự trực quan, phải khoanh.
   */
  const autoViz = (long: boolean) => {
    if (activePointerRef.current !== null || selectedStrokes.length || circleRef.current || convertCtx) return;
    const snap = strokesRef.current;
    const all = sourceStrokes(snap);
    const last = all.at(-1);
    if (!last || vizDoneRef.current.has(last.id)) return;
    const held = heldInkRef.current;
    if (held && recentBlock(all, new Set()).some((s) => held.ids.has(s.id))) return;
    const sureOnly = !long || !!activeBlueprint;
    const got = readableBlock(all.filter((s) => !vizDoneRef.current.has(s.id)), (q) => inkSig(q, undefined, sureOnly));
    if (got?.block.includes(last)) return vizBlock(got.block);
    if (long) convertLiveNow(true);
  };
  const chalkBoardRef = useRef({ chalkTouch, chalkWipe, inkUnder, followInk, autoViz });
  chalkBoardRef.current = { chalkTouch, chalkWipe, inkUnder, followInk, autoViz };
  useEffect(() => {
    if (!frameMode || !autoArmedRef.current) return;
    const ts = [setTimeout(() => void chalkBoardRef.current.autoViz(false), AUTO_VIZ_MS), setTimeout(() => void chalkBoardRef.current.autoViz(true), GEO_LIVE_IDLE_MS)];
    return () => ts.forEach(clearTimeout);
  }, [strokes, frameMode]);
  useEffect(() => {
    if (!frameMode) return;
    setDisplayMode('HOLOGRAM');
    flashInfo(`Khung: vẽ hình xong, dừng tay là hiện mô hình ngay bên cạnh. Chữ và công thức thì khoanh một vòng. Nắm tay để cầm mô hình, xòe tay xoa để xóa.${loadChalkFrame().map ? '' : ' Nét lệch chỗ chạm thì bấm Cân khung.'}`, 6000);
  }, [frameMode]); // eslint-disable-line react-hooks/exhaustive-deps
  // chờ ngừng tay một lát mới đọc lại: đang viết dở "m = 2" thì chưa phải là số
  useEffect(() => {
    if (!heldInkRef.current) return;
    const t = setTimeout(() => chalkBoardRef.current.followInk(), 1200);
    return () => clearTimeout(t);
    // tab Khung: có thể đã vẽ thêm trong nhịp chờ mô hình hiện
  }, [strokes, frameMode && activeBlueprint]); // eslint-disable-line react-hooks/exhaustive-deps
  chalkCmdRef.current = {
    visualize: () => {
      let block = recentBlock(strokesRef.current, vizDoneRef.current);
      // vẽ thêm vào mạch hay hình đã trực quan: lấy cả hình, không chỉ mấy nét mới
      const whole = recentBlock(strokesRef.current, new Set());
      if (block.length && whole.length > block.length) {
        const fresh = new Set(block);
        const sum = (q: Stroke[]) => { const d = recognizeDrawn(q, { subject: subjectLock ?? undefined })[0]; if (d) return `${d.fig.kind}${d.used.size}`; const c = recognizeCircuit(q); return c?.sure ? c.circuit.parts.map((p) => p.kind).sort().join() + c.circuit.wires.length : ''; };
        const all = sum(whole);
        if (all && all !== sum(whole.filter((q) => !fresh.has(q))) && !sum(block)) block = whole;
      }
      const q = otherWaysRef.current;
      const here = (s: Stroke) => strokesRef.current.some((r) => r.id === s.id);
      if (!block.length && q && (q.neat ?? q.ink).every(here)) {
        const [way, ...rest] = q.ways;
        // đã nắn theo cách hiểu cũ: trả lại nét tay rồi mới đổi cách hiểu
        const [neat, back] = [new Set(q.neat?.map((s) => s.id)), q.ink.filter((s) => !here(s))];
        if (neat.size) setStrokes((prev) => [...prev.filter((s) => !neat.has(s.id)), ...back]);
        otherWaysRef.current = { ink: q.ink, ways: [...rest, way] };
        way.run();
        return flashInfo(`Đã đổi sang: ${way.label}.`, 3500);
      }
      if (!block.length) return flashInfo('Chưa có nét mới để trực quan — viết đề hoặc vẽ hình rồi chạm nút.', 4000);
      const got = readableBlock(sourceStrokes(strokesRef.current), inkSig);
      // khối gom rộng chỉ lấy khi có phần nét mới, không mở lại hình cũ đứng cạnh chữ vừa viết
      if (got && got.block.length > block.length && !inkSig(got.block.filter((s) => vizDoneRef.current.has(s.id)))) block = got.block;
      else if (got && got.block.length < block.length && !inkSig(block)) block = got.block;
      vizBlock(block);
    },
    undo: () => (undoStack.length ? handleUndo() : flashInfo('Không còn bước nào để hoàn tác.', 2500)),
    erase: () => {
      const block = recentBlock(strokes, new Set());
      if (!block.length) return flashInfo('Không có nét viết nào để xóa.', 2500);
      const gone = new Set(block.map((q) => q.id));
      saveToUndo();
      wipedRef.current = true;
      setStrokes((prev) => prev.filter((q) => !gone.has(q.id)));
      setSelectedStrokes([]);
      flashInfo(`Đã xóa ${block.length} nét vừa viết — chạm Hoàn tác để lấy lại.`, 3500);
    },
    ask: () => {
      setIsVoiceQaOpen(true);
      askNextRef.current = true;
      if (!isVoiceListening) handleVoiceDictation();
    },
    page: () => addPage(),
    // khung đã bật / tắt chế độ trước khi báo lệnh: chỉ nhắc thầy đang ở chế độ nào
    hand: () => flashInfo(document.documentElement.hasAttribute('data-chalk-hand') ? 'Tay điều khiển: mọi chạm trên bảng là tương tác. Chạm lại ô Tay để viết.' : 'Đã về chế độ viết phấn.', 3000),
  };
  useEffect(() => {
    const onCmd = (e: Event) => {
      const c = (e as CustomEvent<ChalkCmd>).detail;
      if (CHALK_CMDS.includes(c)) chalkCmdRef.current[c]();
    };
    const onTouch = (e: Event) => chalkBoardRef.current.chalkTouch((e as CustomEvent<[number, number]>).detail);
    const onWipe = (e: Event) => chalkBoardRef.current.chalkWipe((e as CustomEvent<ChalkWipe>).detail);
    window.addEventListener(CHALK_CMD, onCmd);
    window.addEventListener(CHALK_TOUCH, onTouch);
    window.addEventListener(CHALK_WIPE, onWipe);
    chalkInk.under = (z) => chalkBoardRef.current.inkUnder(z);
    return () => {
      chalkInk.under = null;
      window.removeEventListener(CHALK_CMD, onCmd);
      window.removeEventListener(CHALK_TOUCH, onTouch);
      window.removeEventListener(CHALK_WIPE, onWipe);
    };
  }, []);
  return (
    <div
      data-testid="smartboard-container"
      className="relative w-full min-h-screen bg-[#F8F7F4] text-[#18181B] flex flex-col items-center justify-start p-0 select-none"
    >
      {routePick && (activeBlueprint?.templateId ?? '') === routePick.from && (
        <RoutePickChip query={routePick.query} from={routePick.from} onPick={pickOtherModel} onDismiss={() => setRoutePick(null)} />
      )}
      <ModelJobsChip onOpen={(id) => { setRoutePick(null); setActiveBlueprint(makePresetBlueprint(id)); }} />
      {/* CHỮ VIẾT TAY → CÔNG THỨC CHUẨN */}
      {convertCtx && (
        <InkConvertPanel
          source={convertCtx.source}
          editing={convertCtx.editing ?? null}
          initialTab={convertCtx.initialTab ?? 'VISUAL'}
          initialAiResult={aiVisionResult}
          isAiScanning={isAiVisionScanning}
          initialSubject={subjectLock}
          onSubjectChange={setSubjectLock}
          enableGrading
          onClose={() => setConvertCtx(null)}
          onApply={applyConvert}
          onVisualizeLocal={(bp) => {
            const ink = convertCtx?.source && convertCtx.source.length > 0 ? convertCtx.source : selectedStrokes;
            const solidMeta = bp.templateId === 'GEO_SOLID' ? (bp.meta as { solid?: SolidKind; dims?: Record<string, number>; sketch?: SketchWireGraph } | undefined) : undefined;
            if (ink && ink.length > 0 && solidMeta?.solid && solidMeta.sketch) {
              // "Dựng khối 3D" từ nét vẽ: cùng đường với Vẽ hình (hình hộp chữ nhật thật, giữ dáng nét), không giữ nguyên đỉnh nét tay
              putSolidSketch({ kind: solidMeta.solid, dims: solidMeta.dims ?? {}, wire: solidMeta.sketch }, ink, ink, false);
            } else if (ink && ink.length > 0 && (bp.engine === 'GEOMETRY' || bp.templateId === 'MATH_DYNAMIC_GEOMETRY')) {
              transformStrokesToGeometryInPlace(ink, bp);
            } else {
              if (ink && ink.length > 0) {
                const ids = new Set(ink.map((s: Stroke) => s.id));
                const bb = onScreen(bboxOfStrokes(ink));
                const centerX = (bb.x0 + bb.x1) / 2;
                const centerY = (bb.y0 + bb.y1) / 2;
                const targetW = holoWidth(bp);
                const targetH = 380;
                if (chalkActive()) {
                  // bảng phấn: chữ phấn vẫn còn trên bảng → mô hình đứng cạnh chữ (không xóa nét), cố định cỡ gốc
                  const at = placeBeside(bb, targetW, targetH, 1200, screenH(), 24, 10, HOLO_TOP);
                  setHoloPosition({ x: at.x, y: at.y });
                  setHoloScale(1);
                } else {
                  const newX = Math.max(10, Math.min(1200 - targetW - 10, centerX - targetW / 2));
                  const newY = Math.max(HOLO_TOP, Math.min(screenH() - targetH - 10, centerY - targetH / 2));
                  setHoloPosition({ x: Math.round(newX), y: Math.round(newY) });
                  saveToUndo();
                  setStrokes((prev) => prev.filter((s) => !ids.has(s.id)));
                }
              }
              setDisplayMode('HOLOGRAM');
              setActiveBlueprint(bp);
              setSelectedStrokes([]);
              setLassoLoop([]);
            }
            setConvertCtx(null);
          }}
          onVisualizeAi={(latex) => {
            setConvertCtx(null);
            handleVisualize(latex);
          }}
        />
      )}

      {/* STUDIO HANDWRITING RECORDER CONSOLE */}
      {isStudioRecorderOpen && (
        <div
          data-testid="studio-recorder-console"
          className="flex flex-col gap-3 mt-2 px-4 py-3 rounded-2xl bg-white/95 backdrop-blur-md border border-[#E6E4DD] shadow-[0_8px_30px_rgb(0,0,0,0.06)] z-25 max-w-5xl w-full animate-in fade-in duration-150"
        >
          {/* Top Row: Title, Description, and Close Button */}
          <div className="flex items-center justify-between border-b border-[#E6E4DD] pb-2">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded-md bg-stone-900 text-white font-mono text-[10px] uppercase font-bold tracking-wider">
                Quay demo
              </span>
              <h3 className="text-xs font-semibold text-stone-900">
                Phòng thu nét viết
              </h3>
              <span className="text-[11px] text-stone-500 hidden md:inline">
                • Chọn kịch bản → bật viền mờ → viết đè theo mẫu → “Lưu bản viết này” → “Phát thử” để xem lại
              </span>
            </div>
            <button
              onClick={() => setIsStudioRecorderOpen(false)}
              className="p-1 rounded-lg text-stone-400 hover:text-stone-800 hover:bg-stone-100 transition"
              title="Đóng phòng thu"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Slot Tabs */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[10px] font-mono uppercase text-stone-500 font-semibold shrink-0">
              Kịch bản:
            </span>
            {AUTO_INK_SCENES.map((scene, idx) => {
              const hotkey = idx + 1;
              const isSelected = selectedRecordSlot === scene.id;
              const hasCustom = hasCustomSlots[scene.id];
              return (
                <button
                  key={scene.id}
                  type="button"
                  data-testid={`studio-slot-btn-${hotkey}`}
                  onClick={() => setSelectedRecordSlot(scene.id)}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs transition cursor-pointer border ${
                    isSelected
                      ? 'bg-[#18181B] text-white border-[#18181B] font-medium shadow-xs'
                      : 'bg-[#F8F7F4] hover:bg-[#EFECE6] border-[#E6E4DD] text-stone-700'
                  }`}
                >
                  <span className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] font-mono font-bold ${
                    isSelected ? 'bg-white text-stone-900' : 'bg-stone-200 text-stone-700'
                  }`}>
                    {hotkey}
                  </span>
                  <span>{scene.shortLabel}</span>
                  {hasCustom ? (
                    <span className={`text-[9px] font-mono px-1.5 py-0.5 rounded-full ${
                      isSelected ? 'bg-emerald-400 text-stone-950 font-bold' : 'bg-emerald-100 text-emerald-800 font-semibold'
                    }`}>
                      Nét của bạn ✓
                    </span>
                  ) : (
                    <span className={`text-[9px] font-mono px-1.5 py-0.5 rounded-full ${
                      isSelected ? 'bg-stone-700 text-stone-300' : 'bg-stone-100 text-stone-500'
                    }`}>
                      Nét mẫu
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Prompt description for selected slot */}
          <div className="bg-[#F8F7F4] border border-[#E6E4DD] rounded-xl px-3 py-2 text-xs text-stone-700 flex flex-wrap items-center gap-2.5">
            <span className="text-[10px] font-bold text-blue-700 uppercase bg-blue-50 px-2 py-0.5 rounded border border-blue-200 shrink-0">
              Cần viết:
            </span>
            <div className="flex flex-wrap items-center gap-2.5">
              {selectedRecordSlot === 'SCENE_1_PHYSICS' && (
                <>
                  <span className="text-stone-600 font-medium">Vật lý:</span>
                  <div className="bg-white px-2 py-0.5 rounded border border-[#E6E4DD] shadow-2xs">
                    <MathView latex="Z = \sqrt{R^2 + (Z_L - Z_C)^2}" displayMode={false} />
                  </div>
                  <span className="text-stone-400">&</span>
                  <div className="bg-white px-2 py-0.5 rounded border border-[#E6E4DD] shadow-2xs">
                    <MathView latex="v_0 = 24\text{ m/s}, \quad \alpha = 45^\circ" displayMode={false} />
                  </div>
                </>
              )}
              {selectedRecordSlot === 'SCENE_2_CHEMISTRY' && (
                <>
                  <span className="text-stone-600 font-medium">Hóa học:</span>
                  <div className="bg-white px-2 py-0.5 rounded border border-[#E6E4DD] shadow-2xs">
                    <MathView latex="\text{N}_2 + 3\text{H}_2 \rightleftharpoons 2\text{NH}_3 \quad (\Delta H < 0)" displayMode={false} />
                  </div>
                  <span className="text-stone-400">&</span>
                  <div className="bg-white px-2 py-0.5 rounded border border-[#E6E4DD] shadow-2xs">
                    <MathView latex="4\text{Fe} + 3\text{O}_2 \rightarrow 2\text{Fe}_2\text{O}_3" displayMode={false} />
                  </div>
                </>
              )}
              {selectedRecordSlot === 'SCENE_3_BIOLOGY' && (
                <>
                  <span className="text-stone-600 font-medium">Sinh học:</span>
                  <div className="bg-white px-2 py-0.5 rounded border border-[#E6E4DD] shadow-2xs">
                    <MathView latex="6\text{CO}_2 + 6\text{H}_2\text{O} \rightarrow \text{C}_6\text{H}_{12}\text{O}_6 + 6\text{O}_2" displayMode={false} />
                  </div>
                  <span className="text-stone-400">&</span>
                  <div className="bg-white px-2 py-0.5 rounded border border-[#E6E4DD] shadow-2xs">
                    <MathView latex="\text{ADN}: A = T, \quad G = X" displayMode={false} />
                  </div>
                </>
              )}
              {selectedRecordSlot === 'SCENE_4_MATH' && (
                <>
                  <span className="text-stone-600 font-medium">Toán học:</span>
                  <div className="bg-white px-2 py-0.5 rounded border border-[#E6E4DD] shadow-2xs">
                    <MathView latex="y = \int_{-2}^{2} (x^3 - 3x)\,dx" displayMode={false} />
                  </div>
                  <span className="text-stone-400">&</span>
                  <div className="bg-white px-2 py-0.5 rounded border border-[#E6E4DD] shadow-2xs">
                    <MathView latex="f'(x) = 3x^2 - 3 = 0 \iff x = \pm 1" displayMode={false} />
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Action Row */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[#F2F0EA]">
            {/* Left Controls */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                data-testid="btn-toggle-watermark"
                onClick={() => setShowWatermarkGuide((w) => !w)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition cursor-pointer ${
                  showWatermarkGuide
                    ? 'bg-blue-50 text-blue-700 border-blue-200 font-semibold'
                    : 'bg-white hover:bg-stone-50 border-[#DCD9D0] text-stone-700'
                }`}
                title="Bật/Tắt viền mờ mẫu trên bảng viết"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>{showWatermarkGuide ? 'Đang bật viền mờ mẫu' : 'Bật viền mờ mẫu'}</span>
              </button>

              <button
                type="button"
                data-testid="btn-clear-for-practice"
                onClick={handleClear}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs bg-white hover:bg-stone-50 border border-[#DCD9D0] text-stone-700 transition cursor-pointer"
                title="Xóa các nét trên bảng để viết lại"
              >
                <Trash2 className="w-3.5 h-3.5 text-stone-500" />
                <span>Xóa để viết lại</span>
              </button>
            </div>

            {/* Right Controls: Save & Playback */}
            <div className="flex items-center gap-2">
              {hasCustomSlots[selectedRecordSlot] && (
                <button
                  type="button"
                  data-testid="btn-reset-slot"
                  onClick={() => (confirmResetSlot === selectedRecordSlot ? (handleResetSlotToDefault(selectedRecordSlot), setConfirmResetSlot(null)) : setConfirmResetSlot(selectedRecordSlot))}
                  className={`px-2.5 py-1.5 rounded-lg text-xs border transition cursor-pointer ${confirmResetSlot === selectedRecordSlot ? 'bg-rose-600 text-white border-rose-600 font-semibold' : 'text-rose-700 hover:bg-rose-50 border-rose-200'}`}
                  title="Xóa bản viết tay đã lưu và quay lại nét mẫu"
                >
                  {confirmResetSlot === selectedRecordSlot ? 'Bấm lần nữa: xóa bản đã thu' : 'Về nét mẫu'}
                </button>
              )}

              <button
                type="button"
                data-testid="btn-test-playback"
                onClick={() => triggerAutoInk(selectedRecordSlot)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-[#F2F0EA] hover:bg-[#EAE7DF] border border-[#DCD9D0] text-stone-800 transition cursor-pointer"
                title="Chạy thử chuyển động viết và kích hoạt mô phỏng"
              >
                <Sparkles className="w-3.5 h-3.5 text-stone-600" />
                <span>Phát thử</span>
              </button>

              <button
                type="button"
                data-testid="btn-save-custom-ink"
                onClick={handleSaveCustomWriting}
                className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs transition cursor-pointer"
                title="Lưu lại các nét vừa viết trên bảng cho kịch bản này"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Lưu bản viết này</span>
              </button>
            </div>
          </div>

          {/* Recorder Notice Banner */}
          {recorderNotice && (
            <div data-testid="recorder-notice" className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs">
              <span>{recorderNotice}</span>
              <button onClick={() => setRecorderNotice(null)} className="text-emerald-800 font-bold">✕</button>
            </div>
          )}
        </div>
      )}

      {clearedNotice !== null && (
        <div data-testid="cleared-toast" role="status" className="fixed bottom-[84px] left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 rounded-full bg-stone-900 text-white text-sm px-4 py-2 shadow-lg">
          Đã xóa bảng ({clearedNotice} nét)
          <button data-testid="cleared-undo" onClick={() => { handleUndo(); setClearedNotice(null); }} className="rounded-full bg-white text-stone-900 font-semibold px-3 py-1">Lấy lại</button>
        </div>
      )}
      {/* Thông báo nổi trên bảng (không chen vào luồng trang): trước đây mỗi thông báo đẩy cả bảng xuống ~42px giữa lúc đang dạy */}
      <div className="fixed top-2 left-1/2 -translate-x-1/2 z-[60] w-[min(1000px,calc(100vw-940px))] min-w-[320px] flex flex-col gap-2 pointer-events-none" data-testid="board-notices" data-board-chrome="">
      {infoMessage && (
        <div data-testid="info-toast" className="flex items-center gap-2 px-4 py-2 w-full pointer-events-auto rounded-xl bg-[#EFF6FF] border border-[#BFDBFE] text-[#1E40AF] text-xs shadow-sm animate-in fade-in">
          <Sparkles className="w-4 h-4 text-blue-600 shrink-0" />
          <span className="font-medium">{infoMessage}</span>
        </div>
      )}
      {/* Visible Error Toast Banner */}
      {errorMessage && (
        <div
          data-testid="error-toast"
          className="flex items-center justify-between gap-3 px-4 py-2 w-full pointer-events-auto rounded-xl bg-[#FFF1F2] border border-[#FECDD3] text-[#9F1239] text-xs shadow-sm animate-in fade-in"
        >
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            <span className="font-medium">{errorMessage}</span>
          </div>
          <button
            onClick={() => setErrorMessage(null)}
            className="text-rose-600 hover:text-rose-900 font-mono px-2 py-0.5 rounded transition"
          >
            ✕
          </button>
        </div>
      )}

      {/* Voice Recognition Notice Banner */}
      {voiceNotice && (
        <div
          data-testid="voice-notice-banner"
          role="status"
          aria-live={isVoiceListening && !voiceStandby ? 'off' : 'polite'}
          className="flex items-center gap-2 px-4 py-2 w-full pointer-events-auto rounded-xl bg-[#EFF6FF] border border-[#BFDBFE] text-[#1E40AF] text-base shadow-sm"
        >
          {isVoiceListening ? <Mic className="w-5 h-5 text-rose-600 animate-pulse shrink-0" /> : <MicOff className="w-5 h-5 text-stone-400 shrink-0" />}
          <span>{voiceNotice}</span>
        </div>
      )}
      </div>

      {/* Mọi tác vụ trên vùng khoanh nằm trong thẻ của nút AI nổi (xem <AiFab panel=…>) */}

      {/* Smartboard Canvas & Side-by-Side Ergonomic Split-View Workspace */}
      <div className="flex flex-col lg:flex-row items-start justify-center gap-0 w-full my-auto">
        {/* Drawing Canvas Area (Always visible, NEVER covered, high-def 1200x675) */}
        <div
          ref={boardWrapRef}
          onPointerDownCapture={gestureDown}
          onPointerMoveCapture={gestureMove}
          onPointerUpCapture={gestureUp}
          onPointerCancelCapture={gestureUp}
          data-testid="board-wrap"
          data-zoom={view.k.toFixed(3)}
          onScroll={(e) => {
            // khung bảng tự lo dịch/phóng bằng transform; trình duyệt tự cuộn khung overflow-hidden (focus nút trong mô phỏng,
            // scrollIntoView…) làm lệch toàn bộ nét so với bút → luôn kéo về 0
            const t = e.currentTarget;
            if (t.scrollTop || t.scrollLeft) {
              t.scrollTop = 0;
              t.scrollLeft = 0;
            }
          }}
          style={{ height: '100dvh' }} /* bảng phủ kín màn hình (không khóa 16:9): giấy cao theo tỉ lệ khung, dài hơn thì cuộn */
          className={`relative overflow-hidden bg-[#EDEBE5] ${
            (activeBlueprint && displayMode === 'DOCK') || isCompilingShimmer
              ? isSplitView
                ? 'w-full lg:w-1/2'
                : 'w-full lg:w-[62%]' /* "Bảng rộng": bảng 62%, mô phỏng 38% */
              : 'w-full'
          }`}
        >
          <div
            data-testid="board-stage"
            className="relative origin-top-left"
            style={{ transform: `translate(${view.tx}px, ${view.ty}px) scale(${view.k})`, willChange: view.k === 1 ? undefined : 'transform' }}
          >
          <canvas
            ref={canvasRef}
            data-testid="chalkboard-canvas"
            width={Math.round(1200 * bufQ)}
            height={Math.round(boardH * bufQ)}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerCancel}
            onPointerLeave={() => setEraserHover(null)}
            onDragOver={(e) => {
              if (Array.from(e.dataTransfer?.items ?? []).some((i) => i.kind === 'file')) e.preventDefault();
            }}
            onDrop={(e) => {
              const f = firstImage(e.dataTransfer);
              if (!f) return;
              e.preventDefault();
              void insertExternalImage(f);
            }}
            className={`${tool === 'PAN' ? 'cursor-grab' : tool === 'TEXT' ? 'cursor-text' : tool === 'ERASER' ? 'cursor-none' : tool === 'LASSO' && selectedStrokes.length > 0 ? 'cursor-move' : 'cursor-crosshair'} touch-none w-full h-auto block`}
          />

          <input
            ref={imageInputRef}
            data-testid="image-file-input"
            type="file"
            accept="image/png,image/jpeg,image/gif,image/webp,image/bmp"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = '';
              if (f) void insertExternalImage(f);
            }}
          />
          {/* Lớp công thức chuẩn (KaTeX) đặt trên canvas; chỉ phần tay cầm nhận chuột nên bút vẫn viết xuyên qua được */}
          <div className="absolute inset-0 pointer-events-none" data-testid="typeset-layer">
            {shownPick.length > 0 && (() => {
              const ink = sourceStrokes(shownPick);
              if (ink.length === 0) return null;
              const bb = bboxOfStrokes(ink);
              return (
                <>
                  {(aiVisionResult?.uncertain?.length ?? 0) > 0 && (
                    <UncertainBars items={aiVisionResult!.uncertain!} bbox={bb} gradePending={gradePending} onPick={pickUncertain} onKeepAll={keepAllUncertain} height={boardH} />
                  )}
                  {gradeResult && gradeSrc && <GradeMarks result={gradeResult} boxes={gradeSrc.lines.map((_, i) => lineBox(bb, gradeSrc, i))} onOpen={setExplainIdx} height={boardH} pending={isGrading} />}
                </>
              );
            })()}
            {gradeResult && explainIdx !== null && <StepExplainWindow result={gradeResult} index={explainIdx} onIndex={setExplainIdx} onClose={() => setExplainIdx(null)} />}
            {recogChip && (
              <div
                key={recogChip.key}
                ref={recogChipRef}
                data-testid="recognition-chip"
                role="status"
                className={`absolute ${recogChip.side ? '-translate-y-1/2' : '-translate-x-1/2 -translate-y-full -mt-1'} px-3 py-1 rounded-full text-white text-xs font-semibold whitespace-nowrap shadow-lg bg-gradient-to-r from-blue-600 to-sky-500 animate-in fade-in zoom-in-95`}
                style={{ left: `calc(${(recogChip.x / 1200) * 100}% + ${recogChip.dx ?? 0}px)`, top: `calc(${(recogChip.y / boardH) * 100}% + ${recogChip.dy ?? 0}px)` }}
              >
                ✦ AI đã nhận ra: {recogChip.text}
              </div>
            )}
            {textDraft && (
              <input
                data-testid="text-draft-input"
                autoFocus
                value={textDraft.value}
                onChange={(e) => setTextDraft((d) => (d ? { ...d, value: e.target.value } : d))}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') commitText();
                  else if (e.key === 'Escape') setTextDraft(null);
                }}
                onBlur={commitText}
                onPaste={(e) => {
                  // <input> một dòng xóa hẳn dấu xuống dòng khi dán → dính từ ("Pnằm", "haiđường"); đổi thành khoảng trắng
                  const t = e.clipboardData.getData('text');
                  if (!/[\r\n]/.test(t)) return;
                  e.preventDefault();
                  const el = e.currentTarget;
                  const a = el.selectionStart ?? el.value.length;
                  const b = el.selectionEnd ?? el.value.length;
                  const ins = t.replace(/\s*[\r\n]+\s*/g, ' ').trim();
                  setTextDraft((dr) => (dr ? { ...dr, value: dr.value.slice(0, a) + ins + dr.value.slice(b) } : dr));
                }}
                placeholder="Gõ chữ rồi Enter…"
                className="absolute pointer-events-auto bg-white/90 border-2 border-blue-500 rounded-md px-2 outline-none shadow-md"
                style={{ left: `${(textDraft.x / 1200) * 100}%`, top: `${(textDraft.y / boardH) * 100}%`, fontSize: Math.max(10, 30 * boardScale), color: strokeColor, minWidth: 160 * boardScale + 120, lineHeight: 1.3 }}
              />
            )}
            {strokes
              .filter((s) => s.shape && s.typeset)
              .map((s) => (
                <InlineShape
                  key={s.id}
                  stroke={s}
                  boardScale={boardScale}
                  picked={selectedStrokes.some((q) => q.id === s.id)}
                  onChange={(shape) => setStrokes((prev) => prev.map((q) => (q.id === s.id ? { ...q, shape } : q)))}
                  onDelete={() => deleteTypeset(s.id)}
                  onOpenFull={() => openShapeFull(s)}
                  onMoveStart={(e) => onTypesetGripDown(e, s)}
                  onMove={onTypesetGripMove}
                  onMoveEnd={onTypesetGripUp}
                  onInteractStart={saveToUndo}
                  onOpenTools={s.shape?.geo ? () => { setGeoPanel({ mode: 'edit', id: s.id }); setHubOpenAt({ path: ['draw'], nonce: Date.now() }); } : undefined}
                  pickMode={geoPanel?.mode === 'edit' && geoPanel.id === s.id ? geoPickCfg?.pickMode ?? null : null}
                  pickedNames={geoPanel?.mode === 'edit' && geoPanel.id === s.id ? geoPickCfg?.picks : undefined}
                  onPickPoint={geoPickCfg?.onPickPoint}
                  onPickEdge={geoPickCfg?.onPickEdge}
                  onPlace={geoPickCfg?.onPlace}
                  onRotate={geoPanel?.mode === 'edit' && geoPanel.id === s.id && s.shape?.geo?.scene.dim === 3 && geoCtl?.figureId === s.id ? (yaw, pitch) => { spinRef.current = s.id; geoCtl.setRot(yaw, pitch); } : undefined}
                  onRotateEnd={() => {
                    spinRef.current = null;
                    const g = s.shape?.geo;
                    if (g) setTimeout(() => setStrokes((prev) => prev.map((q) => (q.id === s.id && q.shape?.geo ? relayoutGeo(q) : q))), 0);
                  }}
                  rotation={s.shape?.geo?.scene.rot ?? null}
                  dragPoints={geoPanel?.mode === 'edit' && geoPanel.id === s.id && s.shape?.geo ? draggablePoints(s.shape.geo.scene) : undefined}
                  onDragPoint={geoPanel?.mode === 'edit' && geoPanel.id === s.id && geoCtl?.figureId === s.id ? (name, t, done) => geoCtl.setPointT(name, t, done) : undefined}
                  freePts={geoPanel?.mode === 'edit' && geoPanel.id === s.id && s.shape?.geo ? freePoints(s.shape.geo.scene) : undefined}
                  onDragFree={geoPanel?.mode === 'edit' && geoPanel.id === s.id && geoCtl?.figureId === s.id ? (name, dx, dy, done, start) => geoCtl.moveFree(name, dx, dy, done, start) : undefined}
                  penThrough={isGeometryLiveMode && tool === 'PEN'}
                  partChips={s.shape?.geo ? partChips(s.shape.geo.scene) : undefined}
                  onCoach={s.shape?.geo && s.shape.geo.scene.dim === 2 && (s.shape.geo.source || s.shape.geo.fromInk) ? () => { setGeoPanel({ mode: 'edit', id: s.id }); setGeoCoachOpen(true); } : undefined}
                  labelOff={s.shape?.geo?.scene.labelOff}
                  onMoveLabel={
                    s.shape?.geo
                      ? (name, off) => {
                          if (geoPanel?.mode === 'edit' && geoPanel.id === s.id && geoCtl?.figureId === s.id) geoCtl.setLabelOff?.(name, off);
                          else applyGeo(s.id, setLabelOffset(s.shape!.geo!.scene, name, off), s.shape!.geo!.upTo);
                        }
                      : undefined
                  }
                  onTogglePart={
                    s.shape?.geo
                      ? (i, single) => {
                          if (geoPanel?.mode === 'edit' && geoPanel.id === s.id && geoCtl?.figureId === s.id) geoCtl.togglePart(i, single);
                          else applyGeo(s.id, (single ? togglePart : selectPartUpTo)(s.shape!.geo!.scene, i), s.shape!.geo!.upTo);
                        }
                      : undefined
                  }
                />
              ))}
            {strokes
              .filter((s) => s.cover)
              .map((s) => {
                const t = s.typeset!;
                const hidden = s.cover!.hidden;
                return (
                  <div
                    key={s.id}
                    data-testid="answer-cover"
                    data-hidden={hidden}
                    role="button"
                    tabIndex={0}
                    aria-label={hidden ? 'Tấm che đáp án, chạm để lộ' : 'Tấm che đã lộ, chạm để che lại'}
                    className={`absolute rounded-md select-none flex items-center justify-center text-xs font-semibold transition-opacity ${
                      hidden ? 'bg-stone-100 text-stone-500 border-2 border-dashed border-stone-400 shadow-sm cursor-pointer' : 'border border-dashed border-amber-400/70 text-amber-600/0 hover:text-amber-700 hover:bg-amber-50/40 cursor-pointer'
                    }`}
                    style={{
                      left: `${(s.points[0].x / 1200) * 100}%`,
                      top: `${(s.points[0].y / boardH) * 100}%`,
                      width: t.w * boardScale,
                      height: t.h * boardScale,
                      pointerEvents: hidden ? 'auto' : 'none',
                      zIndex: 5,
                      opacity: hidden ? 1 : 0.9,
                    }}
                    onClick={() => setStrokes((prev) => setCoverHidden(prev, s.id, false))}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') setStrokes((prev) => setCoverHidden(prev, s.id, false));
                    }}
                  >
                    {hidden ? 'Chạm để lộ' : ''}
                  </div>
                );
              })}
            {strokes
              .filter((s) => s.image && s.typeset)
              .map((s) => (
                <div
                  key={s.id}
                  data-testid="board-image"
                  className="absolute pointer-events-none"
                  style={{ left: `${(s.points[0].x / 1200) * 100}%`, top: `${(s.points[0].y / boardH) * 100}%`, width: s.typeset!.w * boardScale, height: s.typeset!.h * boardScale }}
                >
                  <div className="pointer-events-auto absolute left-0 -top-[22px] flex items-center gap-px rounded-md bg-white/90 border border-[#DCD9D0] shadow-sm opacity-70 hover:opacity-100 transition-opacity" style={{ fontSize: 13 }}>
                    <span data-testid="image-grip" title="Kéo để di chuyển" onPointerDown={(e) => onTypesetGripDown(e, s)} onPointerMove={onTypesetGripMove} onPointerUp={onTypesetGripUp} className="px-1.5 cursor-grab active:cursor-grabbing select-none touch-none text-stone-500">
                      ⠿
                    </span>
                    <button data-testid="image-smaller" title="Thu nhỏ ảnh" onClick={() => scaleImage(s.id, 1 / 1.2)} className="px-1.5 py-0.5 hover:bg-stone-100 text-stone-600 font-bold">
                      −
                    </button>
                    <button data-testid="image-larger" title="Phóng to ảnh" onClick={() => scaleImage(s.id, 1.2)} className="px-1.5 py-0.5 hover:bg-stone-100 text-stone-600 font-bold">
                      +
                    </button>
                    <button data-testid="image-delete" title="Xóa ảnh" onClick={() => deleteTypeset(s.id)} className="px-1 py-0.5 hover:bg-rose-50 text-stone-600 hover:text-rose-600">
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))}
            {strokes
              .filter((s) => s.typeset && !s.shape && !s.cover && !s.image)
              .map((s) => {
                const t = s.typeset!;
                const picked = selectedStrokes.some((q) => q.id === s.id);
                return (
                  <div
                    key={s.id}
                    data-testid="typeset-item"
                    data-latex={t.latex}
                    className={`absolute ${s.id.startsWith(PROB_PREFIX) ? PROB_FONT : ''}`}
                    style={{
                      left: `${(s.points[0].x / 1200) * 100}%`,
                      top: `${(s.points[0].y / boardH) * 100}%`,
                      fontSize: Math.max(8, t.size * boardScale),
                      color: s.color,
                      lineHeight: 1.3,
                      whiteSpace: 'nowrap',
                      outline: picked ? '2px solid #2563EB' : 'none',
                      outlineOffset: 3,
                      borderRadius: 4,
                    }}
                  >
                    {/* thanh kéo/sửa/xóa: chỉ khi đang chọn khối này hoặc đang cầm công cụ Chọn/Chữ — học sinh không phải nhìn nút trên mọi dòng */}
                    <div className={`pointer-events-auto absolute left-0 -top-[34px] items-center gap-px rounded-lg bg-white/95 border border-[#DCD9D0] shadow-sm ${picked || tool === 'LASSO' || tool === 'TEXT' ? 'flex' : 'hidden'}`} style={{ fontSize: 14 }}>
                      <span
                        data-testid="typeset-grip"
                        title="Kéo để di chuyển"
                        onPointerDown={(e) => onTypesetGripDown(e, s)}
                        onPointerMove={onTypesetGripMove}
                        onPointerUp={onTypesetGripUp}
                        className="px-2.5 py-1 cursor-grab active:cursor-grabbing select-none touch-none text-stone-500"
                      >
                        ⠿
                      </span>
                      <button
                        data-testid="typeset-edit"
                        title="Sửa công thức"
                        onClick={() => setConvertCtx({ source: [], editing: { id: s.id, latex: t.latex, text: t.text } })}
                        className="px-2.5 py-1.5 hover:bg-stone-100 text-stone-600"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button data-testid="typeset-delete" title="Xóa" onClick={() => deleteTypeset(s.id)} className="px-2.5 py-1.5 hover:bg-rose-50 text-stone-600 hover:text-rose-600">
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                    {s.id.startsWith(PLAN_TEXT) || (s.id.startsWith('text-') && t.text.length * t.size * 0.55 > t.w * 1.05) ? (
                      <div data-testid="typeset-wrapped" style={{ whiteSpace: 'pre-wrap', width: t.w * boardScale }}>{t.text}</div>
                    ) : s.id.startsWith('text-') && !looksMathy(t.text) ? (
                      // chữ thường gõ ngắn: cùng phông với chữ dài (trước đây ra phông có chân kiểu LaTeX, hai kiểu chữ trên một bảng)
                      <div data-testid="typeset-plain">{t.text}</div>
                    ) : (
                      <MathView latex={t.latex} />
                    )}
                  </div>
                );
              })}

          </div>


          </div>
          {/* Giao diện của bảng (thanh, bảng nổi, nút cột trái): nằm NGOÀI lớp bảng để không bị thu phóng theo bảng và không trôi khi trang dài ra */}
          {imageNote && (
            <div data-testid="image-note" className="absolute left-1/2 -translate-x-1/2 top-3 z-30 rounded-full bg-white/95 border border-[#DCD9D0] shadow-md px-3 py-1.5 text-[12px] text-stone-800">
              {imageNote}
            </div>
          )}

          {sketchAlts && (
            <div data-testid="sketch-alts" className="absolute left-3 top-16 z-30 flex flex-wrap items-center gap-1.5 rounded-xl bg-white/95 backdrop-blur border border-[#DCD9D0] shadow-md px-2.5 py-1.5">
              <span className="text-[10px] font-mono uppercase tracking-wider text-stone-500">Hình giống</span>
              {sketchAlts.map((a, i) => (
                <button
                  key={a.label}
                  data-testid={`sketch-alt-${i}`}
                  onClick={a.run}
                  className={`min-h-[40px] px-4 rounded-full text-[14px] font-medium transition border ${i === 0 ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-stone-700 border-[#DCD9D0] hover:bg-stone-50'}`}
                >
                  {a.label}
                </button>
              ))}
              <button onClick={() => setSketchAlts(null)} className="ml-1 text-stone-400 hover:text-stone-700" title="Ẩn">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <VectorTimeTravelBar getJournal={journal.snapshot} eventCount={journal.eventCount} />
          <MicroLessonPanel getJournal={journal.snapshot} getFocus={getFocus} onSavePackage={session ? savePeriodPackage : undefined} />
          {session ? (
            <ConsoleLibraryPanel token={session.boardToken} defaultFolder={session.classInfo?.name ?? ''} getPages={withCurrentPage} loadPages={loadLessonPages} />
          ) : (
            <LessonLibraryPanel
              getPages={withCurrentPage}
              loadPages={loadLessonPages}
              getModel={() => (activeBlueprint ? { blueprint: activeBlueprint, pos: holoPosition, scale: holoScale } : null)}
              loadModel={(m) => {
                holoPlace.current = { bp: m.blueprint, boxes: [] }; // về đúng chỗ thầy cô đã đặt
                setHoloPosition(m.pos);
                setHoloScale(m.scale);
                setDisplayMode('HOLOGRAM');
                setActiveBlueprint(m.blueprint);
              }}
              enabled
            />
          )}
          <PairPanel session={session} kiosk={kiosk} boardHasContent={pages.some((p, i) => (i === pageIdx ? strokes.length : p.length) > 0)} onPair={pairWithCode} onPaired={(r) => (room.leave(), applyPair(r))} onSaveLesson={saveLessonToServer} onUnpair={() => endSession('Đã ngắt ghép; bảng đã được dọn. Tiết vẫn tiếp tục ở trang quản lý.')} onRestore={!session && hasStash ? restoreStash : undefined} />
          <SimilarProblemsPanel getSource={() => sourceFromContext(getBoardContext())} subject={subjectLock} onPlace={placeProblems} />
          <ResourcePanel paired={!!session} onOpen={setViewerId} />
          {session && (
            <PrepPanel
              prep={session.prep ?? EMPTY_PREP}
              token={session.boardToken}
              onChoosePlan={choosePlan}
              onOpenResource={setViewerId}
              onOpenSim={openPrepSim}
              onPlaceItem={placePlanItem}
              onBuildPages={buildPlanPages}
              sectionPages={prepSectionPages}
              current={currentSection(prepSectionPages, pageIdx)}
              onGoPage={goPage}
            />
          )}
          {/* cổng ra <body>: khung bảng tạo ngữ cảnh xếp lớp riêng, ở trong đó thanh trang/zoom, Menu, dock của bảng đè lên thanh của
              trình chiếu (che mất nút lật trang và nút Đóng) */}
          {viewerId &&
            typeof document !== 'undefined' &&
            createPortal(
              <ResourceViewer resourceId={viewerId} onClose={() => (setViewerId(null), setViewerState(null))} onInsertPage={insertResourcePage} remotePage={remotePage} onPageChange={(page, n) => setViewerState({page, pages: n})} />,
              document.body,
            )}
          {coverCount(strokes) > 0 && (
            <div data-testid="cover-bar" className="absolute left-1/2 -translate-x-1/2 bottom-3 z-30 pointer-events-auto flex items-center gap-1.5 rounded-full border border-amber-300 bg-white/95 px-2 py-1 shadow-md">
              <button
                data-testid="cover-reveal-next"
                disabled={hiddenCovers(strokes).length === 0}
                onClick={() => setStrokes((prev) => revealNext(prev))}
                className="rounded-full bg-amber-500 px-3 py-1 text-xs font-semibold text-white hover:bg-amber-600 disabled:bg-stone-300"
              >
                Lộ bước kế ({hiddenCovers(strokes).length})
              </button>
              <button data-testid="cover-hide-all" onClick={() => setStrokes((prev) => hideAllCovers(prev))} className="rounded-full px-2.5 py-1 text-xs font-medium text-stone-600 hover:bg-stone-100">
                Che lại tất cả
              </button>
            </div>
          )}

          {geoPanel?.mode === 'new' && (
            <GeometryProblemPanel
              mode="new"
              initialText={geoPanel.text}
              onClose={() => setGeoPanel(null)}
              onCreate={(sc, upTo, src) => insertGeoFigure(sc, upTo, src)}
              onProblem={(src) => {
                setGeoPanel(null);
                void handleVisualize(src);
              }}
            />
          )}
          {geoPanel?.mode === 'edit' && geoStroke?.shape?.geo && (
            <GeometryProblemPanel
              key={geoStroke.id}
              mode="edit"
              scene={geoStroke.shape.geo.scene}
              upTo={geoStroke.shape.geo.upTo}
              onClose={() => {
                setGeoPanel(null);
                setGeoPickCfg(null);
              }}
              onApply={(sc, upTo) => applyGeo(geoStroke.id, sc, upTo)}
              onDeleteFigure={() => {
                deleteTypeset(geoStroke.id);
                setGeoPanel(null);
                setGeoPickCfg(null);
              }}
              onPickConfig={setGeoPickCfg}
              onController={setGeoCtl}
              figureId={geoStroke.id}
              onOpen3D={(sc) => {
                const bp = matchInstantStemBlueprint(`${sc.title} ${sc.parts[0]?.text ?? ''}`) ?? matchInstantStemBlueprint(sc.title);
                if (bp) setActiveBlueprint(bp);
                else flashError('Hình này chưa có mô phỏng 3D riêng.');
              }}
            />
          )}
          {/* Gợi ý giải Socratic: mở từ AI hub (Vẽ hình → Gợi ý); công cụ dựng nằm trong AI hub, không thêm thanh thứ hai */}
          {geoPanel?.mode === 'edit' && geoStroke && geoCtl?.figureId === geoStroke.id && geoCoachOpen && !geoCtl.is3D && <GeoCoachPanel geo={geoCtl} onClose={() => setGeoCoachOpen(false)} />}

          {/* Chế độ Trực quan Hình học Tự động HUD Banner */}
          {isGeometryLiveMode && (
            <div
              data-testid="geo-live-mode-badge"
              data-board-chrome=""
              className="absolute top-16 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2 px-3.5 py-1.5 whitespace-nowrap rounded-full bg-blue-600/95 backdrop-blur-md text-white text-xs font-semibold shadow-lg border border-blue-400/40 animate-in fade-in"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-300 animate-pulse" />
              <span>Trực quan hình học: vẽ đủ cả hình rồi dừng tay, hình tự thành mô hình</span>
              <button
                type="button"
                data-testid="geo-live-convert-now"
                onClick={() => convertLiveNow()}
                className="ml-1 px-2 py-0.5 rounded-full bg-white/20 hover:bg-white/30 cursor-pointer transition"
                title="Chuyển ngay các nét vừa vẽ thành hình"
              >
                Thành hình
              </button>
              <button
                type="button"
                data-testid="geo-live-mode-close"
                onClick={() => setIsGeometryLiveMode(false)}
                className="ml-1 p-0.5 hover:bg-white/20 rounded-full cursor-pointer transition"
                title="Tắt chế độ trực quan hình học tự động"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Hologram Simulation Overlay - Zero-Background Living Ink on Blackboard */}
          {activeBlueprint && !isCompilingShimmer && displayMode === 'HOLOGRAM' && (
            <div
              data-testid="hologram-simulation-overlay"
              onPointerDown={handleHoloPointerDownAnywhere}
              onPointerMove={handleHoloGripMove}
              onPointerUp={handleHoloGripUp}
              onPointerCancel={handleHoloGripUp}
              onWheel={handleHoloWheelZoom}
              {...(frameMode ? { [GRAB_ATTR]: '' } : {})}
              className={`absolute z-20 pointer-events-auto select-none cursor-grab active:cursor-grabbing touch-none group ${frameMode ? 'holo-float' : ''}`}
              style={{
                left: `${(holoPosition.x / 1200) * 100}%`,
                top: `${holoPosition.y * (boardScale || 1)}px`,
                transform: `scale(${holoScale})`,
                transformOrigin: 'top left',
                // Họ có hình + bảng điều khiển đặt cạnh nhau: khung rộng hơn để hình to mà không cao quá bảng.
                width: `${frameMode && holoNarrow ? Math.min(FRAME_NARROW_W, holoWidth(activeBlueprint)) : holoWidth(activeBlueprint)}px`,
                maxWidth: '92%',
                transition: isDraggingHoloRef.current || isPinchingHoloRef.current || isResizingHoloRef.current ? 'none' : 'transform 0.15s ease-out',
              }}
            >
              <SimulationWidget
                key={`${mountKey(activeBlueprint)}|holo${frameMode ? '|khung' : ''}`}
                blueprint={activeBlueprint}
                displayMode="HOLOGRAM"
                float={frameMode}
                onToggleDisplayMode={frameMode ? undefined : () => setDisplayMode('DOCK')}
                holoScale={holoScale}
                onScaleChange={setHoloScale}
                onGripPointerDown={handleHoloPointerDownAnywhere}
                onGripPointerMove={handleHoloGripMove}
                onGripPointerUp={handleHoloGripUp}
                remoteParams={mergedRemoteParams}
                onParamChange={(k, v) => {
                  setSimParams((p) => ({ ...p, [k]: v }));
                  if (room.state.role === 'teacher') room.send({ type: 'SLIDER', key: k, value: v });
                }}
                onClose={() => setActiveBlueprint(null)}
                isSplitView={isSplitView}
                onToggleSplitView={() => setIsSplitView(!isSplitView)}
              />

              {/* Smooth Touch & Stylus Corner Resize Handle */}
              <div
                data-testid="holo-touch-resize-handle"
                onPointerDown={handleHoloResizeHandleDown}
                onPointerMove={handleHoloGripMove}
                onPointerUp={handleHoloGripUp}
                onPointerCancel={handleHoloGripUp}
                className="absolute -bottom-2.5 -right-2.5 w-7 h-7 rounded-full bg-blue-600/90 hover:bg-blue-600 text-white flex items-center justify-center cursor-nwse-resize shadow-md backdrop-blur border border-white/60 active:scale-125 transition-transform z-30 touch-none select-none"
                title="Dùng ngón tay hoặc bút kéo để phóng to / thu nhỏ mô phỏng mượt mà"
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </div>
            </div>
          )}
        </div>

        {/* 450ms AI Semantic Compiling Skeleton Shimmer Card */}
        {isCompilingShimmer && (
          <div
            data-testid="ai-semantic-compiling-shimmer"
            className={`flex flex-col rounded-2xl border border-blue-200 bg-white shadow-xl animate-in fade-in transition-all duration-150 max-h-[calc(100vh-140px)] overflow-y-auto ${
              isSplitView ? 'w-full lg:w-1/2' : 'w-full lg:w-[38%]'
            }`}
          >
            <div className="sticky top-0 z-30 flex items-center justify-between px-4 py-2.5 bg-blue-50/95 backdrop-blur-sm border-b border-blue-100">
              <span className="text-xs font-mono font-semibold text-blue-800 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-blue-600 animate-ping" />
                <span>Đang dựng mô phỏng…</span>
              </span>
              <span className="text-[10px] font-mono text-blue-700 bg-blue-100/80 px-2 py-0.5 rounded-md font-semibold">
                Nửa bảng phải
              </span>
            </div>
            <div className="p-6 flex flex-col gap-4 bg-[#FCFBF9]">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-100/80 border border-blue-200 flex items-center justify-center text-blue-600 animate-pulse shrink-0">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs font-semibold text-stone-900 font-sans">
                    Biến nét viết thành mô phỏng
                  </div>
                  <div className="text-[11px] font-mono text-stone-500 mt-0.5">
                    {compilingScene?.title || 'Đang đọc công thức và dựng hình…'}
                  </div>
                </div>
              </div>

              {/* Glowing Shimmer Progress Bar */}
              <div className="w-full bg-stone-100 h-2 rounded-full overflow-hidden relative">
                <div className="bg-gradient-to-r from-blue-600 via-indigo-500 to-emerald-500 h-full w-full animate-pulse" />
              </div>

              {/* Shimmer Placeholder Metrics */}
              <div className="grid grid-cols-2 gap-2 pt-1">
                <div className="p-3 bg-white rounded-xl border border-[#E6E4DD] flex flex-col gap-1">
                  <span className="text-[10px] font-mono uppercase text-stone-400">Hình / chuyển động</span>
                  <div className="h-4 bg-stone-100 rounded animate-pulse w-3/4" />
                </div>
                <div className="p-3 bg-white rounded-xl border border-[#E6E4DD] flex flex-col gap-1">
                  <span className="text-[10px] font-mono uppercase text-stone-400">Công thức</span>
                  <div className="h-4 bg-stone-100 rounded animate-pulse w-2/3" />
                </div>
              </div>

              {/* Token Badges */}
              <div className="flex flex-wrap gap-2 pt-2 border-t border-[#E6E4DD]">
                <span className="px-2.5 py-1 rounded-lg bg-white border border-[#E6E4DD] text-[11px] font-mono text-stone-700 flex items-center gap-1.5 shadow-2xs">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  Đã đọc công thức
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-white border border-[#E6E4DD] text-[11px] font-mono text-stone-700 flex items-center gap-1.5 shadow-2xs">
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                  Sẵn sàng hai bên
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-white border border-[#E6E4DD] text-[11px] font-mono text-stone-700 flex items-center gap-1.5 shadow-2xs">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                  Có câu hỏi gợi mở
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Side-by-Side Simulation Blueprint */}
        {activeBlueprint && !isCompilingShimmer && displayMode === 'DOCK' && (
          <div
            data-testid="active-simulation-modal"
            /* nằm dưới thanh Menu + dòng trạng thái góc phải (cao ~85px) để nút Nổi trên bảng / Đóng không bị che */
            className={`flex flex-col rounded-2xl border border-[#E6E4DD] bg-white shadow-xl animate-in fade-in transition-all duration-200 lg:mt-[92px] max-h-[calc(100vh-190px)] overflow-y-auto ${
              isSplitView ? 'w-full lg:w-1/2' : 'w-full lg:w-[38%]'
            }`}
          >
            {/* Header bar with dedicated Close / Hide Visualize Button */}
            <div className="sticky top-0 z-30 flex items-center justify-between px-4 py-2 bg-[#FCFBF9]/95 backdrop-blur-sm border-b border-[#E6E4DD]">
              <span className="text-xs font-mono font-medium text-stone-700 flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-blue-600" />
                <span>Mô phỏng · {isSplitView ? 'nửa bảng phải' : 'cột phải (bảng rộng)'}</span>
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  data-testid="dock-switch-holo-btn"
                  onClick={() => setDisplayMode('HOLOGRAM')}
                  className="px-2 py-0.5 rounded-md bg-white hover:bg-cyan-50 border border-cyan-300 text-cyan-800 text-xs font-mono shadow-xs transition cursor-pointer flex items-center gap-1"
                  title="Chuyển sang chế độ nổi trực tiếp trên bảng (Hologram không nền)"
                >
                  Nổi trên bảng
                </button>
                <button
                  type="button"
                  data-testid="dock-ratio-btn"
                  onClick={() => setIsSplitView(!isSplitView)}
                  className="px-2 py-0.5 rounded-md bg-white hover:bg-stone-50 border border-[#DCD9D0] text-stone-700 text-xs shadow-xs transition cursor-pointer"
                  title={isSplitView ? 'Cho bảng rộng hơn (bảng 62% · mô phỏng 38%) để có chỗ viết' : 'Chia đôi bảng 50:50'}
                >
                  {isSplitView ? 'Bảng rộng hơn' : 'Chia đôi 50:50'}
                </button>
                <button
                  data-testid="close-visualize-btn"
                  onClick={() => setActiveBlueprint(null)}
                  className="px-2 py-0.5 rounded-md bg-white hover:bg-stone-50 border border-[#DCD9D0] text-stone-600 hover:text-stone-900 text-xs font-medium shadow-xs transition cursor-pointer"
                  title="Tắt visualize để viết bảng toàn màn hình"
                >
                  ✕ Đóng
                </button>
              </div>
            </div>

            <div className="p-2.5 bg-[#F8F7F4]">
              <SimulationWidget
                key={`${mountKey(activeBlueprint)}|${(activeBlueprint.expressions || []).join('|')}`}
                blueprint={activeBlueprint}
                displayMode="DOCK"
                onToggleDisplayMode={() => setDisplayMode('HOLOGRAM')}
                remoteParams={mergedRemoteParams}
                onParamChange={(k, v) => {
                  setSimParams((p) => ({ ...p, [k]: v }));
                  if (room.state.role === 'teacher') room.send({ type: 'SLIDER', key: k, value: v });
                }}
                onClose={() => setActiveBlueprint(null)}
                isSplitView={isSplitView}
                onToggleSplitView={() => setIsSplitView(!isSplitView)}
              />
            </div>
          </div>
        )}
      </div>

      {/* THANH TÁC VỤ BẢNG THÔNG MINH + NÚT AI NỔI */}
      <SmartboardDock
        geo={geoPanel?.mode === 'edit' && geoStroke ? geoCtl : null}
        tool={tool}
        onTool={(t) => {
          setTool(t);
          if (t !== 'LASSO') setSelectedStrokes([]);
        }}
        selectedShape={selectedShape}
        onShape={(sh) => {
          setTool('SHAPE');
          setSelectedShape(sh);
          setSelectedStrokes([]);
        }}
        strokeColor={strokeColor}
        onColor={setStrokeColor}
        strokeWidth={strokeWidth}
        onWidth={setStrokeWidth}
        palette={PALETTE}
        widths={STROKE_WIDTHS}
        canUndo={undoStack.length > 0}
        canRedo={redoStack.length > 0}
        onUndo={handleUndo}
        onRedo={handleRedo}
        gridPattern={gridPattern}
        onCycleGrid={() => setGridPattern(gridPattern === 'DOTS' ? 'GRID' : gridPattern === 'GRID' ? 'BLANK' : 'DOTS')}
        onClear={handleClear}
        onInsertImage={() => imageInputRef.current?.click()}
        eraserKind={eraserKind}
        onEraserKind={setEraserKind}
        eraserR={eraserR}
        onEraserR={setEraserR}
        onExport={handleExportBoard}
        isSplitView={!!activeBlueprint && displayMode === 'DOCK'}
        onToggleSplit={frameMode ? undefined : () => {
          if (!activeBlueprint) {
            flashInfo('Chưa có mô phỏng trên bảng — khoanh công thức/đề rồi chạm AI → Trực quan, sau đó mới ghim sang nửa bảng.', 4500);
            return;
          }
          setDisplayMode((m) => (m === 'DOCK' ? 'HOLOGRAM' : 'DOCK'));
        }}
        onInsertFrame={(id: FrameId) => {
          saveToUndo();
          setStrokes((prev) => [...prev, ...buildFrame(id)]);
        }}
        onOpenQr={handleOpenQrModal}
        isRecorderOpen={isStudioRecorderOpen}
        onToggleRecorder={() => setIsStudioRecorderOpen((o) => !o)}
        customSlotCount={Object.values(hasCustomSlots).filter(Boolean).length}
        isGeometryLiveMode={isGeometryLiveMode}
        onToggleGeometryLiveMode={() => setIsGeometryLiveMode((o) => !o)}
        onGeoConstruct={() => insertGeoFigure(blankConstruction(), 0, '', { x: 380, y: 220 }, undefined, { blank: true })}
        scenes={AUTO_INK_SCENES.map((sc, i) => ({ id: sc.id, shortLabel: sc.shortLabel, hotkey: i + 1, active: activeAutoScene === sc.id, custom: !!hasCustomSlots[sc.id] }))}
        onScene={triggerAutoInk}
        busyLabel={isAutoInking ? 'Đang viết thư pháp…' : isCompilingShimmer ? 'AI đang biên dịch…' : null}
        onOpenClassroom={() => setIsClassroomOpen(true)}
        classroomStudents={room.state.role === 'teacher' && room.state.roomId ? room.state.studentCount : null}
      />
      <BoardViewControls
        zoom={view.k}
        onZoomIn={() => zoomStep(1.25)}
        onZoomOut={() => zoomStep(0.8)}
        onFit={fitToContent}
        onReset={fitView}
        isFullscreen={isFullscreen}
        onFullscreen={toggleFullscreen}
        page={pageIdx}
        pageCount={pages.length}
        onPrevPage={() => goPage(pageIdx - 1)}
        onNextPage={() => goPage(pageIdx + 1)}
        onAddPage={addPage}
        onDeletePage={deletePage}
        onExtend={extendBoard}
      />
      <AiFab
        selectionCount={shownPick.filter((s) => !isHighlight(s)).length}
        busy={isLoading || isGrading}
        listening={isVoiceListening}
        onConvert={() => openConvert('VISUAL')}
        onGrade={() => void startGrading()}
        subjectLock={subjectLock}
        onCycleSubject={() => {
          const subjects: (Subject | null)[] = [null, 'MATH', 'PHYSICS', 'CHEMISTRY', 'BIOLOGY'];
          const curIdx = subjects.indexOf(subjectLock);
          const nextIdx = (curIdx + 1) % subjects.length;
          const next = subjects[nextIdx];
          setSubjectLock(next);
          // khóa môn không chỉ đổi chữ trên nút: nói rõ tác dụng (đọc ký hiệu, chấm, hỏi đáp theo môn) và cách bỏ khóa
          flashInfo(
            next
              ? `Đã khóa môn ${SUBJECT_LABEL[next]}: bảng đọc ký hiệu, chấm bài và trả lời theo môn này. Chạm "Môn" tiếp để đổi, về "Tự động" để bỏ khóa.`
              : 'Môn: Tự động — bảng tự nhận môn theo nội dung.',
            4500,
          );
        }}
        detectedIntent={detectedLassoIntent?.intent ?? null}
        onVisualize={() => {
          if (selectedStrokes.length > 0) handleVisualize();
          else {
            // chưa chọn gì: cầm sẵn công cụ Chọn và NHỚ ý định — khoanh xong là tự dựng, không phải quay lại bấm nút lần nữa
            setTool('LASSO');
            pendingVizRef.current = true;
            flashInfo('Khoanh quanh nét viết hoặc hình vẽ — khoanh xong bảng tự dựng mô phỏng.', 5000);
          }
        }}
        onLasso={() => setTool('LASSO')}
        onVoice={handleVoiceDictation}
        onAskQa={() => setIsVoiceQaOpen(true)}
        geo={geoPanel?.mode === 'edit' && geoStroke ? geoCtl : null}
        onGeoNew={() => setGeoPanel({ mode: 'new' })}
        onGeoCoach={() => setGeoCoachOpen((v) => !v)}
        geoCoachOpen={geoCoachOpen}
        openAtPath={hubOpenAt}
        onDrawSelected={() => void handleDrawSelection()}
        onDuplicate={duplicateSelection}
        onCover={coverSelection}
        onDelete={handleDeleteSelection}
        onDeselect={() => {
          setSelectedStrokes([]);
          setLassoLoop([]);
          setFormulaInput('');
        }}
        anchor={(() => {
          if (shownPick.length === 0 || !canvasRef.current) return null;
          const bb = bboxOfStrokes(shownPick);
          const r = canvasRef.current.getBoundingClientRect();
          return { x: r.left + (bb.x1 / 1200) * r.width + 130, y: r.top + ((bb.y0 + bb.y1) / 2 / boardHRef.current) * r.height };
        })()}
        panel={
          shownPick.length > 0 && !convertCtx
            ? (() => {
                const isGrade = detectedLassoIntent?.intent === 'GRADE';
                // Chỉ còn một chip nhỏ cạnh hub: trạng thái đọc chữ + sửa chữ khi AI đọc sai. Mọi tác vụ nằm trong đĩa AI.
                return (
                  <div data-testid="lasso-action-bar" className="flex flex-col gap-1.5 p-2">
                    <div className="flex items-center gap-2">
                      {thumbnailUrl ? (
                        <img src={thumbnailUrl} alt="OCR Preview" data-testid="ocr-debug-thumbnail" className="w-10 h-7 object-contain rounded-md border border-[#E6E4DD] bg-[#FCFBF9]" />
                      ) : null}
                      <div className="flex flex-col min-w-0 flex-1">
                        <span className="text-[11px] font-semibold text-stone-900 leading-tight">{(() => { const ink = sourceStrokes(selectedStrokes).length; const obj = selectedStrokes.filter((s) => s.typeset).length; return [ink ? `${ink} nét` : '', obj ? `${obj} mục` : ''].filter(Boolean).join(' · ') || '0 nét'; })()}</span>
                        <span className="text-[10px] text-stone-500 font-mono leading-tight truncate">
                          {isAiVisionScanning ? (
                            <span className="text-violet-700 font-medium inline-flex items-center gap-1 animate-pulse">
                              <Loader2 className="w-2.5 h-2.5 animate-spin" /> Đang đọc chữ…
                            </span>
                          ) : aiVisionResult ? (
                            <span className="text-violet-700 font-medium" title={`Độ tin cậy ${Math.round(aiVisionResult.confidence * 100)}%`}>AI đã đọc</span>
                          ) : instantResult ? (
                            <span className="text-emerald-700 font-medium" title={`Độ tin cậy ${Math.round(instantResult.confidence * 100)}%`}>Đã đọc</span>
                          ) : (
                            'Đã chọn'
                          )}
                        </span>
                      </div>
                      {detectedLassoIntent && (isGrade || instantResult || aiVisionResult) && (
                        <div
                          data-testid="detected-intent-badge"
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold border shrink-0 ${
                            isGrade ? 'bg-emerald-50 text-emerald-800 border-emerald-300' : 'bg-blue-50 text-blue-800 border-blue-300'
                          }`}
                          title={detectedLassoIntent.reason}
                        >
                          {isGrade ? 'Bài làm' : 'Công thức'}
                        </div>
                      )}
                      <button
                        type="button"
                        data-testid="btn-edit-text"
                        onClick={() => setEditingText((v) => !v)}
                        className="px-2 py-1 rounded-lg text-[11px] font-medium text-stone-600 hover:bg-stone-100 cursor-pointer shrink-0"
                        title="Sửa chữ hoặc công thức khi AI đọc sai"
                      >
                        Sửa chữ
                      </button>
                    </div>
                    {(editingText || formulaInput.trim().length > 0) && (
                      <div className="relative">
                        {formulaInput.trim().length > 0 && (
                          <div data-testid="live-teacher-formula-preview" className="mb-1.5 px-2.5 py-1 rounded-xl bg-blue-50/70 border border-blue-100 text-xs overflow-x-auto text-stone-900 font-semibold">
                            {/[À-ỹ]/.test(formulaInput) && !/\\[a-zA-Z]/.test(formulaInput) ? (
                              // chữ tiếng Việt (tên hình, tên mô phỏng): hiện như chữ, không dựng thành công thức nghiêng vỡ dấu
                              <span data-testid="formula-preview-plain" className="font-sans">{formulaInput}</span>
                            ) : (
                              <FormulaBlock latex={formulaInput} />
                            )}
                          </div>
                        )}
                        {editingText && (
                          <input
                            type="text"
                            data-testid="lasso-formula-input"
                            value={formulaInput}
                            onChange={(e) => {
                              formulaTouchedRef.current = true;
                              setFormulaInput(e.target.value);
                            }}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') handleVisualize();
                            }}
                            placeholder={isAiVisionScanning ? 'AI đang đọc chữ…' : 'Công thức hoặc tên mô phỏng…'}
                            className="w-full px-3 py-2 rounded-xl bg-[#F8F7F4] border border-[#E6E4DD] text-xs text-stone-900 placeholder-stone-400 focus:outline-none focus:border-blue-500 font-mono transition"
                          />
                        )}
                      </div>
                    )}
                  </div>
                );
              })()
            : null
        }
      />
      <BoardAskCard
        isOpen={isVoiceQaOpen}
        initialQuery={voiceQaQuery}
        autoAskNonce={voiceQaNonce}
        isListening={isVoiceListening}
        onStartVoice={handleVoiceDictation}
        onClose={() => {
          setIsVoiceQaOpen(false);
          if (isVoiceListening) stopVoice();
        }}
        subject={subjectLock}
        getContext={getBoardContext}
        onVisualize={(text) => {
          setIsVoiceQaOpen(false);
          void handleVisualize(text);
        }}
        onConstruct={(tool, names) => geoCtl?.applyTool(tool as GeoTool, names)}
        onSetParam={(k, v) => {
          setAiParams((p) => ({ ...p, [k]: v }));
          setSimParams((p) => ({ ...p, [k]: v }));
          if (room.state.role === 'teacher') room.send({ type: 'SLIDER', key: k, value: v });
        }}
      />
      {isClassroomOpen && <ClassroomPanel room={room} templateId={activeBlueprint?.templateId ?? null} onClose={() => setIsClassroomOpen(false)} onShowSubmission={showSubmission} managed={session ? { title: session.title, teacherName: session.teacherName } : null} />}

      {/* QR cuối tiết: đóng gói nội dung thật trên bảng thành bản xem lại /r/<mã> */}
      {isQrModalOpen && (
        <RecapQrModal
          getJournal={journal.snapshot}
          getFocus={getFocus}
          className={session?.classInfo?.name}
          lessonTitle={session?.title}
          onClose={() => setIsQrModalOpen(false)}
        />
      )}

      {/* OCR Review & Verification Modal */}
      <OcrReviewModal
        isOpen={isOcrReviewOpen}
        thumbnailUrl={reviewThumbnailUrl}
        recognizedLatex={reviewFormula}
        confidence={reviewConfidence}
        alternatives={reviewAlternatives}
        onConfirm={handleConfirmReview}
        onCancel={handleCancelReview}
      />
    </div>
  );
};

