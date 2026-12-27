import {describe, expect, it} from 'vitest';
import {matchInstantStemBlueprint} from '../components/canvas/SmartboardCanvas';
import {FORMULA_TARGETS, formulaSkeleton, matchFormula} from '../utils/formulaRouter';
import {matchFormulaBlueprint} from '../utils/localRouter';

/**
 * Bộ đối chiếu CÔNG THỨC → MÔ PHỎNG. Người dùng báo: viết công thức rơi tự do (h = 1/2.gt^2) lại ra mô phỏng chuyển động.
 * Mỗi dòng: công thức đúng như giáo viên viết / máy nhận dạng trả về (LaTeX, Unicode, gõ phím) và mô phỏng PHẢI mở.
 * `null` = chưa có mô phỏng đúng bài: tuyệt đối không được mở một mô phỏng sai (để máy chủ / giáo viên chọn).
 */
const FALL = 'PHYS_FREE_FALL';
const KIN = 'PHYS_KINEMATICS_1D';
const CASES: [string, string | null][] = [
  // ---------------------------------------------------------------- rơi tự do: mọi cách viết
  ['h=1/2.gt^2', FALL], ['h = 1/2 gt^2', FALL], ['h = \\frac{1}{2}gt^{2}', FALL], ['h=\\frac{1}{2}g{t}^{2}', FALL], ['h = \\dfrac{1}{2} g t^2.', FALL], ['h = ½gt²', FALL], ['h = ½·g·t²', FALL],
  ['h=0,5gt^2', FALL], ['h = 0.5 g t^2', FALL], ['h = gt²/2', FALL], ['h=\\frac{gt^2}{2}', FALL], ['s = 1/2 g.t^2', FALL], ['S=\\frac{1}{2}gt^{2}', FALL], ['h = (1/2)·g·t^2', FALL], ['h = \\frac{1}{2} \\cdot g \\cdot t^{2}', FALL],
  ['H=1/2GT^2', FALL], ['h=1/2gt2', FALL], ['d = \\frac{1}{2}gt^2', FALL], ['v = gt', FALL], ['v=g.t', FALL], ['v = \\sqrt{2gh}', FALL], ['v = √(2gh)', FALL], ['v^2 = 2gh', FALL], ['v² = 2gh', FALL], ['t = \\sqrt{\\frac{2h}{g}}', FALL],
  ['t = √(2h/g)', FALL], ['g = 2h/t^2', FALL], ['v = gt, h = 1/2 gt^2', FALL], ['công thức rơi tự do: h = 1/2 gt^2', FALL], ['rơi tự do', FALL], ['sự rơi tự do', FALL], ['ống Newton', FALL], ['roi tu do', FALL],
  // ---------------------------------------------------------------- động học
  ['s = v0t + 1/2at^2', KIN], ['s = v_0 t + \\frac{1}{2}at^2', KIN], ['s = v_{0}t + \\frac{1}{2}a{t}^{2}', KIN], ['x = x0 + v0t + 1/2at^2', KIN], ['x = x_0 + v_0t + \\frac{1}{2}at^2', KIN], ['d = v0.t + 1/2.a.t^2', KIN],
  ['v = v0 + at', KIN], ['v = v_0 + at', KIN], ['v^2 - v0^2 = 2as', KIN], ['v^2 - v_0^2 = 2ad', KIN], ['a = Δv/Δt', KIN], ['a = \\frac{\\Delta v}{\\Delta t}', KIN], ['a = (v - v0)/t', KIN], ['s = vt', KIN], ['x = x0 + vt', KIN], ['v = s/t', KIN], ['v = d/t', KIN],
  ['d = vt', KIN], ['s = 1/2 at^2', KIN], ['chuyển động thẳng biến đổi đều', KIN], ['chuyển động thẳng đều', KIN],
  // ---------------------------------------------------------------- ném
  ['y = x tanα - gx^2/(2v0^2cos^2α)', 'PHYS_PROJECTILE'], ['y = -\\frac{g}{2v_0^2\\cos^2\\alpha}x^2 + x\\tan\\alpha', 'PHYS_PROJECTILE'], ['L = v0^2 sin2α/g', 'PHYS_PROJECTILE'], ['L = \\frac{v_0^2 \\sin 2\\alpha}{g}', 'PHYS_PROJECTILE'],
  ['H = v0^2 sin^2α/2g', 'PHYS_PROJECTILE'], ['L = v0√(2h/g)', 'PHYS_PROJECTILE'], ['L = v_0\\sqrt{\\frac{2h}{g}}', 'PHYS_PROJECTILE'], ['x = v0 cosα t', 'PHYS_PROJECTILE'], ['y = v0 sinα t - 1/2 gt^2', 'PHYS_PROJECTILE'], ['ném xiên', 'PHYS_PROJECTILE'], ['chuyển động ném ngang', 'PHYS_PROJECTILE'],
  // ---------------------------------------------------------------- động lực học
  ['F = ma', 'PHYS_NEWTON_LAWS'], ['F=m.a', 'PHYS_NEWTON_LAWS'], ['\\vec{F} = m\\vec{a}', 'PHYS_NEWTON_LAWS'], ['a = F/m', 'PHYS_NEWTON_LAWS'], ['a = \\frac{F}{m}', 'PHYS_NEWTON_LAWS'], ['P = mg', 'PHYS_NEWTON_LAWS'], ['\\vec{F}_{AB} = -\\vec{F}_{BA}', 'PHYS_NEWTON_LAWS'],
  ['Fms = μN', 'PHYS_INCLINED'], ['F_{ms} = \\mu N', 'PHYS_INCLINED'], ['F_{mst} = \\mu_t N', 'PHYS_INCLINED'], ['a = g(sinα - μcosα)', 'PHYS_INCLINED'], ['a = g(\\sin\\alpha - \\mu\\cos\\alpha)', 'PHYS_INCLINED'], ['N = mg cosα', 'PHYS_INCLINED'], ['mặt phẳng nghiêng', 'PHYS_INCLINED'],
  ['Fđh = k|Δl|', 'PHYS_SPRING_HOOKE'], ['F_{đh} = k\\left| \\Delta l \\right|', 'PHYS_SPRING_HOOKE'], ['F_{dh} = k\\Delta l', 'PHYS_SPRING_HOOKE'], ['F = kΔl', 'PHYS_SPRING_HOOKE'], ['F = kx', 'PHYS_SPRING_HOOKE'], ['k = k1 + k2', 'PHYS_SPRING_HOOKE'], ['1/k = 1/k1 + 1/k2', 'PHYS_SPRING_HOOKE'],
  ['p = mv', 'PHYS_COLLISION_1D'], ['\\vec{p} = m\\vec{v}', 'PHYS_COLLISION_1D'], ['m1v1 + m2v2 = m1v1\' + m2v2\'', 'PHYS_COLLISION_1D'], ['m_1v_1 + m_2v_2 = (m_1 + m_2)v', 'PHYS_COLLISION_1D'], ['Δp = FΔt', 'PHYS_COLLISION_1D'], ['F = \\frac{\\Delta p}{\\Delta t}', 'PHYS_COLLISION_1D'],
  ['A = Fs cosα', 'PHYS_WORK_ENERGY'], ['A = F.s.cosα', 'PHYS_WORK_ENERGY'], ['A = Fd\\cos\\alpha', 'PHYS_WORK_ENERGY'], ['A = Fs', 'PHYS_WORK_ENERGY'], ['Wđ = 1/2 mv^2', 'PHYS_WORK_ENERGY'], ['W_đ = \\frac{1}{2}mv^2', 'PHYS_WORK_ENERGY'], ['W_d = \\frac{1}{2}mv^{2}', 'PHYS_WORK_ENERGY'],
  ['Wt = mgh', 'PHYS_WORK_ENERGY'], ['W_t = mgh', 'PHYS_WORK_ENERGY'], ['W = Wđ + Wt', 'PHYS_WORK_ENERGY'], ['W = 1/2mv^2 + mgh', 'PHYS_WORK_ENERGY'], ['P = A/t', 'PHYS_WORK_ENERGY'], ['P = \\frac{A}{t}', 'PHYS_WORK_ENERGY'], ['P = Fv', 'PHYS_WORK_ENERGY'], ['1/2mv^2 = mgh', 'PHYS_WORK_ENERGY'],
  ['aht = v^2/r', 'PHYS_CIRCULAR_MOTION'], ['a_{ht} = \\frac{v^2}{r}', 'PHYS_CIRCULAR_MOTION'], ['a_{ht} = \\omega^2 r', 'PHYS_CIRCULAR_MOTION'], ['Fht = mv^2/r', 'PHYS_CIRCULAR_MOTION'], ['F_{ht} = m\\omega^2 r', 'PHYS_CIRCULAR_MOTION'], ['v = ωr', 'PHYS_CIRCULAR_MOTION'], ['v = \\omega r', 'PHYS_CIRCULAR_MOTION'],
  ['Fhd = Gm1m2/r^2', 'PHYS_CIRCULAR_MOTION'], ['F_{hd} = G\\frac{m_1 m_2}{r^2}', 'PHYS_CIRCULAR_MOTION'],
  ['M = Fd', 'PHYS_MOMENT_LEVER'], ['M = F.d', 'PHYS_MOMENT_LEVER'], ['F1d1 = F2d2', 'PHYS_MOMENT_LEVER'], ['F_1 d_1 = F_2 d_2', 'PHYS_MOMENT_LEVER'],
  ['F^2 = F1^2 + F2^2 + 2F1F2cosα', 'PHYS_FORCE_COMPOSITION'], ['\\vec{F} = \\vec{F_1} + \\vec{F_2}', 'PHYS_FORCE_COMPOSITION'],
  ['p = F/S', 'PHYS_FLUID_PRESSURE'], ['p = \\frac{F}{S}', 'PHYS_FLUID_PRESSURE'], ['p = ρgh', 'PHYS_FLUID_PRESSURE'], ['p = \\rho gh', 'PHYS_FLUID_PRESSURE'], ['p = p0 + ρgh', 'PHYS_FLUID_PRESSURE'], ['FA = ρgV', 'PHYS_FLUID_PRESSURE'], ['F_A = dV', 'PHYS_FLUID_PRESSURE'], ['ρ = m/V', 'PHYS_FLUID_PRESSURE'],
  // ---------------------------------------------------------------- dao động, sóng
  ['x = Acos(ωt + φ)', 'PHYS_SHM'], ['x = A\\cos(\\omega t + \\varphi)', 'PHYS_SHM'], ['x = A\\cos\\left(\\omega t+\\varphi \\right)', 'PHYS_SHM'], ['x = A cos(omega t + phi)', 'PHYS_SHM'], ['v = -ωA sin(ωt + φ)', 'PHYS_SHM'], ['a = -ω^2x', 'PHYS_SHM'], ['a = -\\omega^{2}x', 'PHYS_SHM'],
  ['T = 2π√(m/k)', 'PHYS_SHM'], ['T = 2\\pi\\sqrt{\\frac{m}{k}}', 'PHYS_SHM'], ['T=2\\pi \\sqrt{m/k}', 'PHYS_SHM'], ['ω = √(k/m)', 'PHYS_SHM'], ['\\omega = \\sqrt{\\frac{k}{m}}', 'PHYS_SHM'], ['W = 1/2 kA^2', 'PHYS_SHM'], ['W = \\frac{1}{2}m\\omega^2A^2', 'PHYS_SHM'],
  ['vmax = ωA', 'PHYS_SHM'], ['ω = 2π/T', 'PHYS_SHM'], ['\\omega = 2\\pi f', 'PHYS_SHM'], ['F = -kx', 'PHYS_SHM'], ['A^2 = x^2 + v^2/ω^2', 'PHYS_SHM'], ['con lắc lò xo', 'PHYS_SHM'],
  ['T = 2π√(l/g)', 'PHYS_PENDULUM'], ['T = 2\\pi\\sqrt{\\frac{l}{g}}', 'PHYS_PENDULUM'], ['T=2\\pi \\sqrt{l/g}', 'PHYS_PENDULUM'], ['ω = √(g/l)', 'PHYS_PENDULUM'], ['s = s0cos(ωt + φ)', 'PHYS_PENDULUM'], ['g = 4π^2l/T^2', 'PHYS_PENDULUM'], ['con lắc đơn', 'PHYS_PENDULUM'],
  ['λ = v/f', 'PHYS_WAVE_MECH'], ['\\lambda = \\frac{v}{f}', 'PHYS_WAVE_MECH'], ['λ = vT', 'PHYS_WAVE_MECH'], ['v = λf', 'PHYS_WAVE_MECH'], ['v = \\lambda f', 'PHYS_WAVE_MECH'], ['u = Acos(ωt - 2πx/λ)', 'PHYS_WAVE_MECH'], ['u = A\\cos\\left(\\omega t - \\frac{2\\pi x}{\\lambda}\\right)', 'PHYS_WAVE_MECH'],
  ['l = kλ/2', 'PHYS_WAVE_MECH'], ['l = k\\frac{\\lambda}{2}', 'PHYS_WAVE_MECH'], ['l = (2k+1)λ/4', 'PHYS_WAVE_MECH'], ['sóng dừng', 'PHYS_WAVE_MECH'],
  ['d2 - d1 = kλ', 'PHYS_RIPPLE_TANK'], ['d_2 - d_1 = k\\lambda', 'PHYS_RIPPLE_TANK'], ['d2 - d1 = (k + 1/2)λ', 'PHYS_RIPPLE_TANK'], ['d_2 - d_1 = \\left(k+\\frac{1}{2}\\right)\\lambda', 'PHYS_RIPPLE_TANK'], ['giao thoa sóng nước', 'PHYS_RIPPLE_TANK'],
  ['i = λD/a', 'PHYS_YOUNG_INTERFERENCE'], ['i = \\frac{\\lambda D}{a}', 'PHYS_YOUNG_INTERFERENCE'], ['x = kλD/a', 'PHYS_YOUNG_INTERFERENCE'], ['x_s = ki', 'PHYS_YOUNG_INTERFERENCE'], ['λ = ai/D', 'PHYS_YOUNG_INTERFERENCE'],
  // ---------------------------------------------------------------- điện, từ
  ['F = k|q1q2|/r^2', 'PHYS_ELECTRIC_FIELD'], ['F = k\\frac{|q_1 q_2|}{r^2}', 'PHYS_ELECTRIC_FIELD'], ['F = k\\frac{\\left| q_1q_2 \\right|}{\\varepsilon r^2}', 'PHYS_ELECTRIC_FIELD'], ['E = F/q', 'PHYS_ELECTRIC_FIELD'], ['E = k|Q|/r^2', 'PHYS_ELECTRIC_FIELD'], ['E = k\\frac{|Q|}{r^2}', 'PHYS_ELECTRIC_FIELD'],
  ['U = Ed', 'PHYS_ELECTRIC_FIELD'], ['E = U/d', 'PHYS_ELECTRIC_FIELD'], ['A = qEd', 'PHYS_ELECTRIC_FIELD'], ['F = qE', 'PHYS_ELECTRIC_FIELD'],
  ['C = Q/U', 'PHYS_CAPACITOR'], ['C = \\frac{Q}{U}', 'PHYS_CAPACITOR'], ['Q = CU', 'PHYS_CAPACITOR'], ['W = 1/2 CU^2', 'PHYS_CAPACITOR'], ['W = \\frac{1}{2}CU^2', 'PHYS_CAPACITOR'], ['W = Q^2/2C', 'PHYS_CAPACITOR'], ['Cb = C1 + C2', 'PHYS_CAPACITOR'], ['1/C = 1/C1 + 1/C2', 'PHYS_CAPACITOR'],
  ['I = U/R', 'PHYS_DC_CIRCUIT'], ['I = \\frac{U}{R}', 'PHYS_DC_CIRCUIT'], ['U = IR', 'PHYS_DC_CIRCUIT'], ['U = I.R', 'PHYS_DC_CIRCUIT'], ['I = E/(R + r)', 'PHYS_DC_CIRCUIT'], ['I = \\frac{E}{R+r}', 'PHYS_DC_CIRCUIT'], ['I = \\frac{\\xi}{R_N + r}', 'PHYS_DC_CIRCUIT'], ['U = E - Ir', 'PHYS_DC_CIRCUIT'],
  ['P = UI', 'PHYS_DC_CIRCUIT'], ['P = I^2R', 'PHYS_DC_CIRCUIT'], ['P = U^2/R', 'PHYS_DC_CIRCUIT'], ['Q = I^2Rt', 'PHYS_DC_CIRCUIT'], ['Q = I^{2}Rt', 'PHYS_DC_CIRCUIT'], ['A = UIt', 'PHYS_DC_CIRCUIT'], ['R = ρl/S', 'PHYS_DC_CIRCUIT'], ['R = \\rho\\frac{l}{S}', 'PHYS_DC_CIRCUIT'],
  ['R = R1 + R2', 'PHYS_DC_CIRCUIT'], ['1/R = 1/R1 + 1/R2', 'PHYS_DC_CIRCUIT'], ['\\frac{1}{R_{tđ}} = \\frac{1}{R_1} + \\frac{1}{R_2}', 'PHYS_DC_CIRCUIT'], ['I = q/t', 'PHYS_DC_CIRCUIT'], ['I = \\frac{\\Delta q}{\\Delta t}', 'PHYS_DC_CIRCUIT'],
  ['F = BIl sinα', 'PHYS_MAGNETIC_FIELD'], ['F = BIl\\sin\\alpha', 'PHYS_MAGNETIC_FIELD'], ['F = BIl', 'PHYS_MAGNETIC_FIELD'], ['f = |q|vB sinα', 'PHYS_MAGNETIC_FIELD'], ['f = \\left| q \\right|vB\\sin\\alpha', 'PHYS_MAGNETIC_FIELD'], ['B = 2.10^-7 I/r', 'PHYS_MAGNETIC_FIELD'], ['B = 2 \\cdot 10^{-7}\\frac{I}{r}', 'PHYS_MAGNETIC_FIELD'],
  ['Φ = BS cosα', 'PHYS_EM_INDUCTION'], ['\\Phi = BS\\cos\\alpha', 'PHYS_EM_INDUCTION'], ['Φ = NBS cosα', 'PHYS_EM_INDUCTION'], ['e = -ΔΦ/Δt', 'PHYS_EM_INDUCTION'], ['e_c = -\\frac{\\Delta\\Phi}{\\Delta t}', 'PHYS_EM_INDUCTION'], ['e_c = -N\\frac{\\Delta \\Phi}{\\Delta t}', 'PHYS_EM_INDUCTION'], ['e = NBSω sin ωt', 'PHYS_EM_INDUCTION'], ['E0 = NBSω', 'PHYS_EM_INDUCTION'],
  // ---------------------------------------------------------------- xoay chiều, nhiệt, hạt nhân, quang
  ['Z = √(R^2 + (ZL - ZC)^2)', 'PHYS_RLC_PHASOR'], ['Z = \\sqrt{R^2 + (Z_L - Z_C)^2}', 'PHYS_RLC_PHASOR'], ['Z_L = \\omega L', 'PHYS_RLC_PHASOR'], ['ZL = ωL', 'PHYS_RLC_PHASOR'], ['Z_C = \\frac{1}{\\omega C}', 'PHYS_RLC_PHASOR'], ['tanφ = (ZL - ZC)/R', 'PHYS_RLC_PHASOR'],
  ['\\tan\\varphi = \\frac{Z_L - Z_C}{R}', 'PHYS_RLC_PHASOR'], ['I = U/Z', 'PHYS_RLC_PHASOR'], ['u = U0cos(ωt + φ)', 'PHYS_RLC_PHASOR'], ['u = U_0\\cos(\\omega t + \\varphi)', 'PHYS_RLC_PHASOR'], ['i = I0cos(ωt)', 'PHYS_RLC_PHASOR'], ['P = UIcosφ', 'PHYS_RLC_PHASOR'], ['cosφ = R/Z', 'PHYS_RLC_PHASOR'],
  ['ω = 1/√(LC)', 'PHYS_RLC_PHASOR'], ['\\omega_0 = \\frac{1}{\\sqrt{LC}}', 'PHYS_RLC_PHASOR'], ['I = I0/√2', 'PHYS_RLC_PHASOR'], ['mạch RLC', 'PHYS_RLC_PHASOR'],
  ['U1/U2 = N1/N2', 'PHYS_TRANSFORMER_GRID'], ['\\frac{U_1}{U_2} = \\frac{N_1}{N_2}', 'PHYS_TRANSFORMER_GRID'], ['Php = P^2R/U^2', 'PHYS_TRANSFORMER_GRID'], ['P_{hp} = \\frac{P^2 R}{U^2}', 'PHYS_TRANSFORMER_GRID'], ['ΔP = P^2R/(U^2cos^2φ)', 'PHYS_TRANSFORMER_GRID'],
  ['pV = nRT', 'PHYS_GAS_STATE_PV'], ['p1V1 = p2V2', 'PHYS_GAS_STATE_PV'], ['p_1V_1 = p_2V_2', 'PHYS_GAS_STATE_PV'], ['V1/T1 = V2/T2', 'PHYS_GAS_STATE_PV'], ['\\frac{V_1}{T_1} = \\frac{V_2}{T_2}', 'PHYS_GAS_STATE_PV'], ['p1/T1 = p2/T2', 'PHYS_GAS_STATE_PV'],
  ['p1V1/T1 = p2V2/T2', 'PHYS_GAS_STATE_PV'], ['\\frac{p_1V_1}{T_1} = \\frac{p_2V_2}{T_2}', 'PHYS_GAS_STATE_PV'], ['pV/T = const', 'PHYS_GAS_STATE_PV'], ['ΔU = A + Q', 'PHYS_GAS_STATE_PV'], ['\\Delta U = A + Q', 'PHYS_GAS_STATE_PV'], ['H = A/Q1', 'PHYS_GAS_STATE_PV'],
  ['p = 1/3 ρv^2', 'PHYS_KINETIC_GAS_PARTICLES'], ['p = \\frac{1}{3}\\mu m\\overline{v^2}', 'PHYS_KINETIC_GAS_PARTICLES'], ['Wđ = 3/2 kT', 'PHYS_KINETIC_GAS_PARTICLES'], ['E_đ = \\frac{3}{2}kT', 'PHYS_KINETIC_GAS_PARTICLES'],
  ['tcb = (m1c1t1 + m2c2t2)/(m1c1 + m2c2)', 'PHYS_HEAT_MIX'], ['H = Q/Pt', 'PHYS_KETTLE'], ['H = Q/A', 'PHYS_KETTLE'],
  ['Q = mcΔt', 'PHYS_HEAT_CALORIMETRY'], ['Q = mc\\Delta t', 'PHYS_HEAT_CALORIMETRY'], ['Q = m.c.Δt', 'PHYS_HEAT_CALORIMETRY'], ['Q = mc(t2 - t1)', 'PHYS_HEAT_CALORIMETRY'], ['Q = λm', 'PHYS_HEAT_CALORIMETRY'], ['Q = Lm', 'PHYS_HEAT_CALORIMETRY'], ['Qtỏa = Qthu', 'PHYS_HEAT_CALORIMETRY'], ['Q_{tỏa} = Q_{thu}', 'PHYS_HEAT_CALORIMETRY'],
  ['T = t + 273', 'PHYS_THERMOMETER'], ['T(K) = t(°C) + 273', 'PHYS_THERMOMETER'], ['T = t + 273,15', 'PHYS_THERMOMETER'],
  ['N = N0.2^(-t/T)', 'PHYS_RADIOACTIVE_DECAY'], ['N = N_0 \\cdot 2^{-\\frac{t}{T}}', 'PHYS_RADIOACTIVE_DECAY'], ['N = N0e^(-λt)', 'PHYS_RADIOACTIVE_DECAY'], ['N = N_0 e^{-\\lambda t}', 'PHYS_RADIOACTIVE_DECAY'], ['m = m0.2^(-t/T)', 'PHYS_RADIOACTIVE_DECAY'], ['H = λN', 'PHYS_RADIOACTIVE_DECAY'],
  ['λ = ln2/T', 'PHYS_RADIOACTIVE_DECAY'], ['\\lambda = \\frac{\\ln 2}{T}', 'PHYS_RADIOACTIVE_DECAY'], ['chu kì bán rã', 'PHYS_RADIOACTIVE_DECAY'],
  ['E = mc^2', 'PHYS_NUCLEAR_BINDING'], ['E = mc²', 'PHYS_NUCLEAR_BINDING'], ['Wlk = Δmc^2', 'PHYS_NUCLEAR_BINDING'], ['W_{lk} = \\Delta m c^2', 'PHYS_NUCLEAR_BINDING'], ['Δm = Zmp + (A - Z)mn - mX', 'PHYS_NUCLEAR_BINDING'], ['W_{lkr} = \\frac{W_{lk}}{A}', 'PHYS_NUCLEAR_BINDING'],
  ['1/f = 1/d + 1/d\'', 'PHYS_OPTICS_LENS'], ["\\frac{1}{f} = \\frac{1}{d} + \\frac{1}{d'}", 'PHYS_OPTICS_LENS'], ["k = -d'/d", 'PHYS_OPTICS_LENS'], ['thấu kính hội tụ', 'PHYS_OPTICS_LENS'],
  // ---------------------------------------------------------------- Hóa
  ['pH = -log[H+]', 'CHEM_ACID_BASE'], ['pH = -\\log[H^+]', 'CHEM_ACID_BASE'], ['pH = -lg[H+]', 'CHEM_ACID_BASE'], ['pH + pOH = 14', 'CHEM_ACID_BASE'], ['[H+][OH-] = 10^-14', 'CHEM_ACID_BASE'], ['[H^+][OH^-] = 10^{-14}', 'CHEM_ACID_BASE'],
  ['v = k[A]^a[B]^b', 'CHEM_KINETICS'], ['v = k[A][B]', 'CHEM_KINETICS'], ['v = kC_A^aC_B^b', 'CHEM_KINETICS'], ['k = Ae^(-Ea/RT)', 'CHEM_KINETICS'], ['k = A e^{-\\frac{E_a}{RT}}', 'CHEM_KINETICS'], ['v = ΔC/Δt', 'CHEM_KINETICS'], ['v = -\\frac{\\Delta C}{\\Delta t}', 'CHEM_KINETICS'],
  ['Kc = [C]^c[D]^d/([A]^a[B]^b)', 'CHEM_EQUILIBRIUM_GENERAL'], ['K_C = \\frac{[C]^c[D]^d}{[A]^a[B]^b}', 'CHEM_EQUILIBRIUM_GENERAL'], ['K_C = \\frac{[NH_3]^2}{[N_2][H_2]^3}', 'CHEM_EQUILIBRIUM_GENERAL'], ['aA + bB ⇌ cC + dD', 'CHEM_EQUILIBRIUM_GENERAL'],
  ['ΔrH298 = ΣEb(cđ) - ΣEb(sp)', 'CHEM_ENERGETICS'], ['\\Delta_r H_{298}^0 = \\sum \\Delta_f H_{298}^0(sp) - \\sum \\Delta_f H_{298}^0(cđ)', 'CHEM_ENERGETICS'], ['ΔH = ΣEb(cđ) - ΣEb(sp)', 'CHEM_ENERGETICS'],
  ['m = AIt/nF', 'CHEM_ELECTROLYSIS'], ['m = \\frac{AIt}{nF}', 'CHEM_ELECTROLYSIS'], ['m = AIt/(96500n)', 'CHEM_ELECTROLYSIS'], ['n_e = \\frac{It}{F}', 'CHEM_ELECTROLYSIS'],
  ['E°pin = E°cathode - E°anode', 'CHEM_GALVANIC_DANIELL'], ['E_{pin}^0 = E_{cathode}^0 - E_{anode}^0', 'CHEM_GALVANIC_DANIELL'],
  // ---------------------------------------------------------------- Sinh
  ['p^2 + 2pq + q^2 = 1', 'BIO_HARDY_WEINBERG'], ['p² + 2pq + q² = 1', 'BIO_HARDY_WEINBERG'], ['p^{2}+2pq+q^{2}=1', 'BIO_HARDY_WEINBERG'], ['p^2AA + 2pqAa + q^2aa = 1', 'BIO_HARDY_WEINBERG'],
  ['6CO2 + 6H2O --(ánh sáng, diệp lục)--> C6H12O6 + 6O2', 'BIO_PHOTOSYNTHESIS'], ['6CO_2 + 6H_2O \\xrightarrow{\\text{ánh sáng, diệp lục}} C_6H_{12}O_6 + 6O_2', 'BIO_PHOTOSYNTHESIS'], ['quang hợp', 'BIO_PHOTOSYNTHESIS'],
  ['C6H12O6 + 6O2 → 6CO2 + 6H2O + ATP', 'BIO_CELL_RESPIRATION'], ['C_6H_{12}O_6 + 6O_2 \\rightarrow 6CO_2 + 6H_2O + \\text{năng lượng (ATP)}', 'BIO_CELL_RESPIRATION'],
  ['Nt = N0.2^n', 'BIO_MICROBE_LAB'], ['N_t = N_0 \\cdot 2^n', 'BIO_MICROBE_LAB'], ['N_t = N_0 \\times 2^{n}', 'BIO_MICROBE_LAB'],
  ['dN/dt = rN(K - N)/K', 'BIO_POPULATION_GROWTH'], ['\\frac{dN}{dt} = rN\\frac{K-N}{K}', 'BIO_POPULATION_GROWTH'], ['dN/dt = rN', 'BIO_POPULATION_GROWTH'], ['\\frac{dN}{dt} = rN\\left(1 - \\frac{N}{K}\\right)', 'BIO_POPULATION_GROWTH'],
  ['N = (M.C)/R', 'BIO_POPULATION_ECOLOGY'], ['N = \\frac{M \\times C}{R}', 'BIO_POPULATION_ECOLOGY'],
  ['A = T, G = X', 'BIO_DNA_HELIX'], ['A = T; G ≡ X', 'BIO_DNA_HELIX'], ['H = 2A + 3G', 'BIO_DNA_HELIX'], ['N = 2A + 2G', 'BIO_DNA_HELIX'],
  // ---------------------------------------------------------------- Toán
  ['sin^2x + cos^2x = 1', 'MATH_UNIT_CIRCLE'], ['\\sin^2 x + \\cos^2 x = 1', 'MATH_UNIT_CIRCLE'], ['\\sin^{2}\\alpha + \\cos^{2}\\alpha = 1', 'MATH_UNIT_CIRCLE'], ['sin²α + cos²α = 1', 'MATH_UNIT_CIRCLE'], ['sin2x = 2sinxcosx', 'MATH_UNIT_CIRCLE'], ['\\tan x = \\frac{\\sin x}{\\cos x}', 'MATH_UNIT_CIRCLE'],
  ['a/sinA = b/sinB = c/sinC = 2R', 'MATH_TRIANGLE_SOLVER'], ['\\frac{a}{\\sin A} = \\frac{b}{\\sin B} = \\frac{c}{\\sin C} = 2R', 'MATH_TRIANGLE_SOLVER'], ['a^2 = b^2 + c^2 - 2bc cosA', 'MATH_TRIANGLE_SOLVER'], ['a^{2} = b^{2} + c^{2} - 2bc\\cos A', 'MATH_TRIANGLE_SOLVER'],
  ['S = 1/2 ab sinC', 'MATH_TRIANGLE_SOLVER'], ['S = \\sqrt{p(p-a)(p-b)(p-c)}', 'MATH_TRIANGLE_SOLVER'], ['S = abc/4R', 'MATH_TRIANGLE_SOLVER'],
  ['u_n = u_1 + (n-1)d', 'MATH_SEQUENCE_LAB'], ['un = u1 + (n - 1)d', 'MATH_SEQUENCE_LAB'], ['u_n = u_1 q^{n-1}', 'MATH_SEQUENCE_LAB'], ['un = u1.q^(n-1)', 'MATH_SEQUENCE_LAB'], ['S_n = \\frac{n(u_1 + u_n)}{2}', 'MATH_SEQUENCE_LAB'], ['S_n = \\frac{u_1(1 - q^n)}{1 - q}', 'MATH_SEQUENCE_LAB'],
  ['C_n^k = \\frac{n!}{k!(n-k)!}', 'MATH_COUNTING_TREE'], ['A_n^k = \\frac{n!}{(n-k)!}', 'MATH_COUNTING_TREE'], ['P_n = n!', 'MATH_COUNTING_TREE'], ['C_n^k = C_n^{n-k}', 'MATH_COUNTING_TREE'],
  ["f'(x_0) = \\lim_{x \\to x_0} \\frac{f(x) - f(x_0)}{x - x_0}", 'MATH_DERIVATIVE_LAB'], ["y = f'(x_0)(x - x_0) + f(x_0)", 'MATH_DERIVATIVE_LAB'], ["f'(x0) = lim (f(x) - f(x0))/(x - x0)", 'MATH_DERIVATIVE_LAB'],
  ['\\int_{a}^{b} f(x)dx', 'MATH_INTEGRAL_AREA'], ['S = \\int_a^b |f(x)|dx', 'MATH_INTEGRAL_AREA'], ['\\int_{0}^{2} x^2 dx', 'MATH_INTEGRAL_AREA'], ['∫_0^1 x^2 dx', 'MATH_INTEGRAL_AREA'],
  ['Δ = b^2 - 4ac', 'MATH_QUADRATIC'], ['\\Delta = b^2 - 4ac', 'MATH_QUADRATIC'], ['ax^2 + bx + c = 0', 'MATH_QUADRATIC'], ['x = \\frac{-b \\pm \\sqrt{\\Delta}}{2a}', 'MATH_QUADRATIC'], ['x_{1,2} = \\frac{-b \\pm \\sqrt{b^2-4ac}}{2a}', 'MATH_QUADRATIC'], ['x1 + x2 = -b/a', 'MATH_QUADRATIC'],
  ['A = P(1 + r)^n', 'MATH_FINANCE_GROWTH'], ['T = A(1 + r)^n', 'MATH_FINANCE_GROWTH'], ['T_n = A(1+r)^{n}', 'MATH_FINANCE_GROWTH'],
  ['\\vec{a}.\\vec{b} = |\\vec{a}||\\vec{b}|\\cos(\\vec{a},\\vec{b})', 'MATH_VECTOR_2D'], ['\\vec{a} \\cdot \\vec{b} = x_1x_2 + y_1y_2', 'MATH_VECTOR_2D'], ['\\overrightarrow{AB} + \\overrightarrow{BC} = \\overrightarrow{AC}', 'MATH_VECTOR_2D'],
  ['\\bar{x} = \\frac{x_1 + x_2 + ... + x_n}{n}', 'MATH_STAT_DESCRIPTIVE'], ['\\overline{x} = \\frac{x_1+x_2+\\ldots+x_n}{n}', 'MATH_STAT_DESCRIPTIVE'],
  ['P(A) = n(A)/n(Ω)', 'MATH_PROBABILITY_LAB'], ['P(A) = \\frac{n(A)}{n(\\Omega)}', 'MATH_PROBABILITY_LAB'], ['P(A|B) = \\frac{P(AB)}{P(B)}', 'MATH_PROBABILITY_LAB'], ['P(A \\cup B) = P(A) + P(B) - P(AB)', 'MATH_PROBABILITY_LAB'],
  ['\\lim_{x \\to x_0} f(x) = L', 'MATH_LIMIT_CONTINUITY'], ['\\log_a(xy) = \\log_a x + \\log_a y', 'MATH_EXP_LOG'],
  // ---------------------------------------------------------------- công thức CHƯA có mô phỏng đúng bài: không được mở mô phỏng sai
  ['n1 sin i = n2 sin r', null], ['n_1\\sin i = n_2\\sin r', null], ['ε = hf', 'PHYS_PHOTOELECTRIC'], ['hf = A + Wđmax', 'PHYS_PHOTOELECTRIC'], ['n = m/M', null], ['C% = mct/mdd.100%', 'CHEM_SOLUTION_MIX'], ['C_M = n/V', 'CHEM_SOLUTION_MIX'], ['C_1V_1 = C_2V_2', 'CHEM_SOLUTION_MIX'], ['z = a + bi', null], ['V = 1/3 Bh', null], ['S = πr^2', null], ['E = hc/λ', null],
  ['B = 4π.10^-7 nI', 'PHYS_MAGNETIC_FIELD'],
  ['\\vec{v}_{13} = \\vec{v}_{12} + \\vec{v}_{23}', 'PHYS_RELATIVE_VELOCITY'], ['v13 = v12 + v23', 'PHYS_RELATIVE_VELOCITY'], ['ΔA = ΔAdc + ΔAtb', 'PHYS_MEASUREMENT_ERROR'], ['\\delta A = \\frac{\\Delta A}{\\overline{A}} \\cdot 100\\%', 'PHYS_MEASUREMENT_ERROR'],
  ['S/V = 6a^2/a^3 = 6/a', 'BIO_SCALE_CELL_TYPES'], ['S/V = 3/r', 'BIO_SCALE_CELL_TYPES'], ['H = C_{n+1}/C_n . 100%', 'BIO_FOOD_WEB_ENERGY'],
  ['\\vec{a}.\\vec{b} = x_1x_2 + y_1y_2 + z_1z_2', 'MATH_VECTOR_3D'], ['a = \\overline{a} \\pm d', 'MATH_APPROX_ERROR'],
];

/** Đồ thị và phương trình hàm số phải giữ nguyên đường cũ (bộ công thức không được cướp). */
const KEEP: [string, string][] = [
  ['y = x^2 - 3; y = 2x + 1', 'MATH_GRAPH'], ['y = sin x và y = cos x', 'MATH_GRAPH'], ['x^2 + y^2 = 9', 'MATH_GRAPH'], ['y = 2\\sin(3x)', 'MATH_TRIG_WAVE'], ['x = 5\\cos(2\\pi t + \\frac{\\pi}{2})', 'MATH_TRIG_WAVE'],
  ['x^2 + y^2 + z^2 = 9', 'MATH_3D_OXYZ'], ['2NO2 ⇌ N2O4', 'CHEM_LE_CHATELIER_GAS'], ['Fe + O2 -> Fe2O3', 'CHEM_BALANCE_SCALE'], ['6CO2 + 6H2O -> C6H12O6 + 6O2', 'CHEM_BALANCE_SCALE'], ['v_0 = 22, \\alpha = 45^\\circ', 'PHYS_PROJECTILE'], ['\\mu = 0.2', 'PHYS_INCLINED'], ['Al + HCl →', 'CHEM_BALANCE_SCALE'], ['N2 + 3H2 ⇌ 2NH3', 'CHEM_BALANCE_SCALE'], ['u_{n+1} = 3.2u_n(1 - u_n)', 'MATH_COBWEB_CHAOS'], ['P: AaBb x aabb', 'BIO_PUNNETT_SQUARE'],
];

describe('công thức SGK → đúng mô phỏng', () => {
  it('bộ khung: mọi cách viết của một công thức cho cùng một chuỗi', () => {
    for (const s of ['h=1/2.gt^2', 'h = \\frac{1}{2}gt^{2}', 'h = ½·g·t²', 'h = (1/2) g t^2', 'H = \\dfrac{1}{2} \\cdot g \\cdot t^{2}.']) expect(formulaSkeleton(s), s).toBe('h=1/2gt^2');
    expect(formulaSkeleton('T = 2\\pi\\sqrt{\\frac{l}{g}}')).toBe('t=2πsqrtl/g');
    expect(formulaSkeleton('W_{đ} = 0,5mv^2')).toBe('wd=0.5mv^2');
  });

  it(`${CASES.length} công thức mở đúng mô phỏng`, () => {
    const bad: string[] = [];
    for (const [text, want] of CASES) {
      const got = matchInstantStemBlueprint(text)?.templateId ?? null;
      if (want === null ? matchFormula(text) !== null || (got !== null && got !== 'MATH_GRAPH') : got !== want) bad.push(`${text}  →  ${got} (cần ${want})`);
    }
    expect(bad, bad.join('\n')).toEqual([]);
  });

  it('không cướp đồ thị, phương trình hóa học, dãy số, phép lai', () => {
    const bad: string[] = [];
    for (const [text, want] of KEEP) {
      const got = matchInstantStemBlueprint(text)?.templateId ?? null;
      if (got !== want) bad.push(`${text}  →  ${got} (cần ${want})`);
    }
    expect(bad, bad.join('\n')).toEqual([]);
  });

  it('đích nào của bảng công thức cũng dựng được blueprint', () => {
    // mỗi đích có ít nhất một dòng trong CASES mở đúng nó → bảng không có đích chết
    const reached = new Set(CASES.map(([t]) => matchFormulaBlueprint(t)?.templateId).filter(Boolean));
    const dead = FORMULA_TARGETS.filter((to) => !to.startsWith('via:') && !reached.has(to));
    expect(dead, `đích chưa có ca kiểm: ${dead.join(', ')}`).toEqual([]);
  });

  it('câu dài, đề bài không phải công thức thì bỏ qua', () => {
    expect(matchFormula('Một vật có khối lượng m = 2 kg trượt trên mặt phẳng, tính quãng đường')).toBeNull();
    expect(matchFormula('x = 2')).toBeNull();
    expect(matchFormula('y = 2x + 1')).toBeNull();
  });
});

import {FALL_PLACES, fallDuration, fallPair, fallState, fallTime, impactSpeed, strobeStep, terminalSpeed} from '../utils/presets/lyFall';
import {PRESETS} from '../utils/presets';

describe('mô phỏng Rơi tự do (PHYS_FREE_FALL): vật lí', () => {
  it('chân không: s = ½gt², v = gt; h = 20 m trên Trái Đất rơi 2,02 s, chạm đất 19,8 m/s', () => {
    expect(fallState(9.8, 1).s).toBeCloseTo(4.9, 6);
    expect(fallState(9.8, 2).v).toBeCloseTo(19.6, 6);
    expect(fallTime(20, 9.8)).toBeCloseTo(2.0203, 3);
    expect(impactSpeed(20, 9.8)).toBeCloseTo(19.799, 3);
    // quãng đường trong các giây liên tiếp: 1 : 3 : 5
    const d = [1, 2, 3].map((k) => fallState(9.8, k).s - fallState(9.8, k - 1).s);
    expect(d[1] / d[0]).toBeCloseTo(3, 9);
    expect(d[2] / d[0]).toBeCloseTo(5, 9);
  });
  it('chân không: bi thép và lông chim luôn ngang nhau (cả Mặt Trăng, dù chọn "không khí")', () => {
    for (const place of Object.keys(FALL_PLACES)) for (const t of [0.3, 1, 1.9]) {
      const a = fallPair(30, place, false, t);
      expect(a.ball.s).toBeCloseTo(a.feather.s, 9);
    }
    const moon = fallPair(30, 'moon', true, 2);
    expect(moon.inAir).toBe(false);
    expect(moon.ball.s).toBeCloseTo(moon.feather.s, 9);
    expect(moon.ball.s).toBeCloseTo(0.5 * 1.62 * 4, 6);
  });
  it('không khí: lông chim tới vận tốc giới hạn, bi thép gần như rơi tự do; có sức cản thì luôn chậm hơn chân không', () => {
    const vt = terminalSpeed('feather', 'earth');
    expect(fallState(9.8, 5, vt).v).toBeCloseTo(vt, 3);
    expect(fallState(9.8, 5, vt).v).toBeLessThanOrEqual(vt);
    const st = fallPair(20, 'earth', true, 1);
    expect(st.ball.s).toBeGreaterThan(st.feather.s * 3);
    expect(st.ball.s).toBeLessThan(fallState(9.8, 1).s);
    expect(st.ball.s).toBeGreaterThan(fallState(9.8, 1).s * 0.99);
    // thời gian rơi tính ngược lại đúng độ cao
    const T = fallDuration(20, 9.8, vt);
    expect(fallState(9.8, T, vt).s).toBeCloseTo(20, 6);
    // sức cản → 0 thì về công thức chân không
    expect(fallState(9.8, 1.5, 1e4).s).toBeCloseTo(fallState(9.8, 1.5).s, 3);
    expect(terminalSpeed('feather', 'mars')).toBeGreaterThan(vt);
    expect(terminalSpeed('feather', 'moon')).toBe(Infinity);
  });
  it('vật dừng ở mặt đất; ảnh hoạt nghiệm có bước tròn; hình vẽ không có số NaN ở mọi cực trị thanh trượt', () => {
    expect(fallPair(20, 'earth', false, 99).ball.s).toBe(20);
    expect(fallPair(20, 'earth', false, 99).ball.landed).toBe(true);
    expect([0.05, 0.1, 0.2, 0.25, 0.5, 1, 2, 5]).toContain(strobeStep(fallTime(20, 9.8)));
    const spec = PRESETS.PHYS_FREE_FALL;
    if (spec.family !== 'SCENE_LAB') throw new Error('sai họ');
    for (const h of [1, 20, 100]) for (const g of ['earth', 'mars', 'moon']) for (const air of ['vac', 'air']) for (const t of [0, 0.4, 3, 20]) {
      const shapes = spec.data.draw({h, strobe: 1}, t, {g, air});
      expect(shapes.length).toBeGreaterThan(20);
      expect(JSON.stringify(shapes), `${h} ${g} ${air} ${t}`).not.toMatch(/NaN|Infinity|null/);
    }
  });
});
