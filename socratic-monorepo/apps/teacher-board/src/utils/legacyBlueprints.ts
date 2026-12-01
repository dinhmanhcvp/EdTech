/**
 * Blueprint của các template lõi (bộ thông số trùng `services/ai-engine/routers/visualize.py`).
 * Tách khỏi SmartboardCanvas để bộ nhận dạng công thức (`formulaRouter.ts`) mở đúng template mà không phải đi qua chuỗi từ khóa.
 */
import type {SimulationBlueprint} from '@socratic/types';

export const LEGACY_BLUEPRINTS = {
  PHYS_RIPPLE_TANK: (): SimulationBlueprint => ({
    engine: 'PHYSICS',
    templateId: 'PHYS_RIPPLE_TANK',
    recognizedLatex: 'u_M = 2A \\cos\\left(\\frac{\\pi(d_2 - d_1)}{\\lambda}\\right) \\cos(\\omega t)',
    ocrAlternatives: ['u_M = 2A \\cos(\\pi(d_2 - d_1)/\\lambda) \\cos(\\omega t)', 'd_2 - d_1 = k\\lambda'],
    parameters: [
      { key: 'lambda', label: 'Bước sóng (λ)', unit: 'px', defaultValue: 24.0, min: 10.0, max: 60.0, step: 2.0 },
      { key: 'f', label: 'Tần số dao động (f)', unit: 'Hz', defaultValue: 2.5, min: 1.0, max: 5.0, step: 0.5 },
      { key: 'd', label: 'Khoảng cách 2 nguồn (d)', unit: 'px', defaultValue: 130.0, min: 60.0, max: 240.0, step: 10.0 },
      { key: 'deltaPhi', label: 'Độ lệch pha (Δφ)', unit: 'rad', defaultValue: 0.0, min: -3.14, max: 3.14, step: 0.314 },
    ],
    socraticQuestion: 'Khi hai nguồn dao động cùng pha, những điểm có hiệu khoảng cách d₂ - d₁ = kλ sẽ dao động với biên độ cực đại hay cực tiểu?',
    curriculumLevel: 'THPT_STANDARD',
  }),
  PHYS_PENDULUM: (): SimulationBlueprint => ({
    engine: 'PHYSICS',
    templateId: 'PHYS_PENDULUM',
    recognizedLatex: 'T = 2\\pi\\sqrt{\\frac{l}{g}}, \\quad \\ddot{\\theta} + \\frac{g}{L}\\sin\\theta = 0',
    ocrAlternatives: ['T = 2\\pi\\sqrt{l/g}', '\\ddot{\\theta} + (g/L)\\sin\\theta = 0'],
    parameters: [
      { key: 'L', label: 'Chiều dài dây (L)', unit: 'm', defaultValue: 2.0, min: 0.5, max: 5.0, step: 0.1 },
      { key: 'theta0', label: 'Góc lệch đầu (θ₀)', unit: 'rad', defaultValue: 0.5, min: 0.1, max: 2.8, step: 0.1 },
      { key: 'g', label: 'Trọng trường (g)', unit: 'm/s²', defaultValue: 9.8, min: 1.6, max: 25.0, step: 0.1 },
      { key: 'b', label: 'Lực cản môi trường (b)', unit: '', defaultValue: 0.02, min: 0.0, max: 0.2, step: 0.01 },
    ],
    socraticQuestion: 'Khi tăng góc lệch ban đầu θ₀ lên góc lớn (> 30°), chu kỳ dao động thực tế có còn tuân theo công thức gần đúng T = 2π√(l/g) không?',
    curriculumLevel: 'OLYMPIAD_ADVANCED',
  }),
  PHYS_INCLINED: (): SimulationBlueprint => ({
    engine: 'PHYSICS',
    templateId: 'PHYS_INCLINED',
    recognizedLatex: 'a = g(\\sin\\alpha - \\mu\\cos\\alpha)',
    ocrAlternatives: ['a = g(\\sin\\alpha - \\mu\\cos\\alpha)', 'N = mg\\cos\\alpha', 'F_{ms} = \\mu N'],
    parameters: [
      { key: 'alpha', label: 'Góc nghiêng (α)', unit: 'độ', defaultValue: 30.0, min: 5.0, max: 75.0, step: 5.0 },
      { key: 'mu', label: 'Hệ số ma sát (μ)', unit: '', defaultValue: 0.15, min: 0.0, max: 0.8, step: 0.05 },
      { key: 'm', label: 'Khối lượng vật (m)', unit: 'kg', defaultValue: 2.0, min: 0.5, max: 10.0, step: 0.5 },
      { key: 'g', label: 'Gia tốc g', unit: 'm/s²', defaultValue: 9.8, min: 1.6, max: 25.0, step: 0.1 },
    ],
    socraticQuestion: 'Điều kiện nào giữa góc nghiêng α và hệ số ma sát μ để vật bắt đầu trượt xuống (tan α > μ)?',
    curriculumLevel: 'THPT_STANDARD',
  }),
  PHYS_PROJECTILE: (): SimulationBlueprint => ({
    engine: 'PHYSICS',
    templateId: 'PHYS_PROJECTILE',
    recognizedLatex: 'v_0 = 22\\text{ m/s}, \\quad \\alpha = 45^\\circ',
    ocrAlternatives: ['v_0 = 22\\text{ m/s}, \\alpha = 45^\\circ', 'y = -\\frac{g}{2v_0^2\\cos^2\\alpha}x^2 + x\\tan\\alpha'],
    parameters: [
      { key: 'v0', label: 'Vận tốc đầu (v₀)', unit: 'm/s', defaultValue: 22.0, min: 5.0, max: 50.0, step: 1.0 },
      { key: 'alpha', label: 'Góc ném (α)', unit: 'độ', defaultValue: 45.0, min: 15.0, max: 85.0, step: 5.0 },
      { key: 'g', label: 'Gia tốc g', unit: 'm/s²', defaultValue: 9.8, min: 1.6, max: 25.0, step: 0.1 },
    ],
    socraticQuestion: 'Tại sao với cùng vận tốc đầu v₀, góc ném 45° lại cho tầm xa cực đại trên mặt phẳng nằm ngang?',
  }),
  PHYS_RLC_PHASOR: (): SimulationBlueprint => ({
    engine: 'PHYSICS',
    templateId: 'PHYS_RLC_PHASOR',
    recognizedLatex: 'Z = \\sqrt{R^2 + (Z_L - Z_C)^2}, \\quad u = U_0\\cos(\\omega t + \\varphi)',
    ocrAlternatives: ['Z = \\sqrt{R^2 + (Z_L - Z_C)^2}', 'u = U_0\\cos(\\omega t)', 'i = I_0\\cos(\\omega t - \\varphi)'],
    parameters: [
      { key: 'R', label: 'Điện trở (R)', unit: 'Ω', defaultValue: 50.0, min: 10.0, max: 200.0, step: 10.0 },
      { key: 'L', label: 'Độ tự cảm (L)', unit: 'H', defaultValue: 0.5, min: 0.1, max: 2.0, step: 0.1 },
      { key: 'C', label: 'Điện dung (C)', unit: 'μF', defaultValue: 50.0, min: 10.0, max: 200.0, step: 10.0 },
      { key: 'omega', label: 'Tần số góc (ω)', unit: 'rad/s', defaultValue: 200.0, min: 50.0, max: 500.0, step: 10.0 },
      { key: 'U', label: 'Điện áp (U)', unit: 'V', defaultValue: 120.0, min: 20.0, max: 240.0, step: 10.0 },
    ],
    socraticQuestion: 'Khi điều chỉnh tần số góc ω tiến dần về giá trị cộng hưởng ω₀ = 1/√(LC), góc lệch pha φ và công suất P biến đổi thế nào?',
    curriculumLevel: 'OLYMPIAD_ADVANCED',
  }),
  CHEM_BALANCE_SCALE: (): SimulationBlueprint => ({
    engine: 'CHEMISTRY',
    templateId: 'CHEM_BALANCE_SCALE',
    recognizedLatex: '4\\text{Fe} + 3\\text{O}_2 \\rightarrow 2\\text{Fe}_2\\text{O}_3',
    ocrAlternatives: ['4\\text{Fe} + 3\\text{O}_2 \\rightarrow 2\\text{Fe}_2\\text{O}_3', '3\\text{Fe}_3\\text{O}_4 + 28\\text{HNO}_3 \\rightarrow 9\\text{Fe(NO}_3)_3 + \\text{NO} + 14\\text{H}_2\\text{O}'],
    parameters: [
      { key: 'c1', label: 'Hệ số Fe', unit: '', defaultValue: 4.0, min: 1.0, max: 6.0, step: 1.0 },
      { key: 'c2', label: 'Hệ số O₂', unit: '', defaultValue: 3.0, min: 1.0, max: 6.0, step: 1.0 },
      { key: 'c3', label: 'Hệ số Fe₂O₃', unit: '', defaultValue: 2.0, min: 1.0, max: 4.0, step: 1.0 },
    ],
    socraticQuestion: 'Em cần chọn bội chung nhỏ nhất là mấy để số nguyên tử và điện tích electron hai vế thăng bằng?',
  }),
  CHEM_EQUILIBRIUM_TITRATION: (): SimulationBlueprint => ({
    engine: 'CHEMISTRY',
    templateId: 'CHEM_EQUILIBRIUM_TITRATION',
    recognizedLatex: '\\text{HCl} + \\text{NaOH} \\rightarrow \\text{NaCl} + \\text{H}_2\\text{O}, \\quad \\text{Chuẩn độ pH}',
    ocrAlternatives: ['HCl + NaOH -> NaCl + H2O'],
    parameters: [
      { key: 'Vb', label: 'Thể tích NaOH (V_b)', unit: 'mL', defaultValue: 20.0, min: 0.0, max: 50.0, step: 1.0 },
    ],
    socraticQuestion: 'Tại sao tại điểm tương đương (V_NaOH = 25mL), đường cong pH lại có một bước nhảy vọt dốc đứng?',
    curriculumLevel: 'OLYMPIAD_ADVANCED',
  }),
  BIO_DNA_HELIX: (): SimulationBlueprint => ({
    engine: 'BIOLOGY',
    templateId: 'BIO_DNA_HELIX',
    recognizedLatex: '\\text{DNA Replication: } 5\' \\to 3\', \\quad A=T, \\, G\\equiv C',
    ocrAlternatives: ['A=T, G=C', '5\' -> 3\' Helicase'],
    parameters: [
      { key: 'unzipProgress', label: 'Tháo xoắn Helicase', unit: '%', defaultValue: 25.0, min: 0.0, max: 100.0, step: 5.0 },
      { key: 'turnCount', label: 'Số chu kỳ xoắn', unit: 'vòng', defaultValue: 3.0, min: 1.0, max: 6.0, step: 1.0 },
    ],
    socraticQuestion: 'Tại sao liên kết hydro giữa A-T lại dễ bị bẻ gãy hơn G-C trong quá trình tháo xoắn của enzyme Helicase?',
  }),
  BIO_PHOTOSYNTHESIS: (): SimulationBlueprint => ({
    engine: 'BIOLOGY',
    templateId: 'BIO_PHOTOSYNTHESIS',
    recognizedLatex: '\\text{Quang hợp: } Rate = f(T = 25.0^\\circ\\text{C}, I = 70.0\\%)',
    ocrAlternatives: ['Rate = f(T = 25^\\circ\\text{C}, I = 70\\%)'],
    parameters: [
      { key: 'temperature', label: 'Nhiệt độ (T)', unit: '°C', defaultValue: 25.0, min: 0.0, max: 60.0, step: 5.0 },
      { key: 'light', label: 'Cường độ sáng (I)', unit: '%', defaultValue: 70.0, min: 10.0, max: 100.0, step: 5.0 },
    ],
    socraticQuestion: 'Tại sao khi nhiệt độ vượt quá 45°C, cường độ quang hợp lại giảm dốc đứng do biến tính enzyme?',
  }),
  MATH_TRIG_WAVE: (raw: string): SimulationBlueprint => ({
    engine: 'MATH',
    templateId: 'MATH_TRIG_WAVE',
    recognizedLatex: raw || 'y = 2\\sin(3x)',
    ocrAlternatives: ['y = 2\\sin(3x)', 'x = 5\\cos(2\\pi t + \\frac{\\pi}{2})', 'y = 2\\cos(3x)'],
    parameters: [
      { key: 'A', label: 'Biên độ (A)', unit: 'cm', defaultValue: 2.0, min: 0.5, max: 5.0, step: 0.5 },
      { key: 'omega', label: 'Tần số góc (ω)', unit: 'rad/s', defaultValue: 3.0, min: 1.0, max: 10.0, step: 1.0 },
      { key: 'phi', label: 'Pha ban đầu (φ)', unit: 'rad', defaultValue: 0.0, min: -3.14, max: 3.14, step: 0.1 },
      { key: 'D', label: 'Độ lệch trục (D)', unit: '', defaultValue: 0.0, min: -3.0, max: 3.0, step: 0.5 },
    ],
    socraticQuestion: 'Nếu giữ nguyên biên độ A = 2 nhưng tăng tần số góc ω lên gấp đôi, đồ thị sẽ thay đổi như thế nào?',
  }),
  MATH_FUNC_2D: (raw: string): SimulationBlueprint => ({
    engine: 'MATH',
    templateId: 'MATH_FUNC_2D',
    recognizedLatex: raw || 'y = \\int x^3 dx',
    ocrAlternatives: ['y = \\int x^3 dx', 'y = \\int x^2 dx', 'y = x^2 - 4'],
    parameters: [
      { key: 'a', label: 'Hệ số a (x³)', unit: '', defaultValue: 1, min: -5, max: 5, step: 0.5 },
      { key: 'b', label: 'Hệ số b (x²)', unit: '', defaultValue: 0, min: -5, max: 5, step: 0.5 },
      { key: 'c', label: 'Hệ số c (x)', unit: '', defaultValue: 0, min: -10, max: 10, step: 0.5 },
      { key: 'd', label: 'Hằng số tích phân C', unit: '', defaultValue: 0, min: -10, max: 10, step: 0.5 },
    ],
    socraticQuestion: 'Nguyên hàm của x³ là x⁴/4 + C. Diện tích dưới đường cong thay đổi như thế nào khi x tăng?',
  }),
};
