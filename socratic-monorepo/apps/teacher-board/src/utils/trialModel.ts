/**
 * MÔ HÌNH 2D ĐI KÈM CÂU HỎI: học sinh dự đoán xong thì mở ra tự thử (`/xem?id=<mã>&hoc=1&thu=1`).
 * Đây là mô hình của chủ đề câu hỏi ở số liệu ban đầu, không phải cảnh dựng riêng cho từng câu.
 */
import type {SimulationBlueprint} from '@socratic/types';
import {LEGACY_BLUEPRINTS} from './legacyBlueprints';
import {routeLocally} from './localRouter';
import {PRESETS, isLabTemplate, makePresetBlueprint} from './presets';

const own = <T,>(o: Record<string, T>, k: string): T | undefined => (Object.prototype.hasOwnProperty.call(o, k) ? o[k] : undefined);

/** mô hình lõi không có mã preset: câu gõ trên bảng mở ra nó */
const PHRASE: Record<string, string> = {
  MATH_GRAPH: 'y = x^3 - 3x ; y = 1', GEO_SOLID: 'hình lập phương ABCD.EFGH', MATH_3D_OXYZ: 'x^2 + y^2 + z^2 = 9',
  MATH_INTEGRAL_3D_REVOLVE: 'y = sqrt(x); a = 0; b = 4 tròn xoay', MATH_DYNAMIC_GEOMETRY: 'đường Euler tam giác', MATH_LINEAR_PROGRAMMING: 'x + y <= 6; x >= 0; y >= 0; max 3x+2y',
  MATH_COBWEB_CHAOS: 'x_{n+1} = 0.5 x_n + 3', MATH_STAT_BOXPLOT: 'Min=1, Q1=5, Q2=8, Q3=12, Max=20', MATH_VARIATION_TABLE: "x | -∞ -1 1 +∞\ny' | + 0 - 0 +\ny | -∞ ↗ 3 ↘ -1 ↗ +∞",
  PHYS_GAS_STATE_PV: 'chu trình Carnot', PHYS_DOUBLE_PENDULUM: 'con lắc kép', PHYS_CORIOLIS_FORCE: 'lực Coriolis', PHYS_FRAUNHOFER_DIFF: 'nhiễu xạ 5 khe', PHYS_OPTICS_LENS: 'thấu kính hội tụ f = 100',
  CHEM_MOLECULE_3D: 'NH3', CHEM_LE_CHATELIER_GAS: '2NO2 ⇌ N2O4', CHEM_GALVANIC_DANIELL: 'Pin Daniell', CHEM_SN2_MECHANISM: 'SN2', CHEM_CFT_COMPLEX_3D: 'CFT d6', CHEM_CRYSTAL_LATTICE: 'FCC',
  CHEM_ORGANIC_SKELETAL: 'cyclohexane ghế', CHEM_REACTION_LAB: 'Mg + HCl 40°C', BIO_HEART_CYCLE: 'nhịp tim 120 BPM', BIO_PUNNETT_SQUARE: 'P: AaBb × AaBb', BIO_HARDY_WEINBERG: '0,04AA + 0,32Aa + 0,64aa = 1',
  BIO_STOMATA_GAS: 'khí khổng', BIO_OSMOSIS_CELL: 'thẩm thấu', BIO_OPERON_LAC: 'Operon Lac', BIO_CELL_RESPIRATION: 'chuỗi truyền electron ATP synthase', BIO_LOTKA_VOLTERRA: 'Lotka-Volterra', BIO_CELL_SIGNALING: 'GPCR apoptosis',
};
/** hình vẽ tay (hình của thầy cô ở lại trên bảng) và bài thực hành: mô hình có sẵn cùng kiến thức. Gương, khúc xạ, lăng kính chưa có mô hình sẵn cùng nội dung nên không kèm. */
const STAND_IN: Record<string, string> = {
  PHYS_CIRCUIT_SKETCH: 'PHYS_DC_CIRCUIT', DRAWN_SOLENOID: 'PHYS_ELECTROMAGNET', DRAWN_LEVER: 'PHYS_MOMENT_LEVER', DRAWN_INCLINE: 'PHYS_INCLINED', DRAWN_PUSH: 'PHYS_NEWTON_LAWS', DRAWN_PENDULUM: 'PHYS_PENDULUM', DRAWN_SPRING: 'PHYS_SPRING_HOOKE',
  DRAWN_BUOY: 'PHYS_FLUID_PRESSURE', DRAWN_PULLEY: 'PHYS_NEWTON_LAWS', DRAWN_RIG: 'PHYS_NEWTON_LAWS', DRAWN_LENS: 'PHYS_OPTICS_LENS', DRAWN_BENCH: 'PHYS_OPTICS_LENS', DRAWN_MOTION: 'PHYS_KINEMATICS_1D', DRAWN_ENERGY: 'CHEM_ENERGETICS',
  DRAWN_STEPS: 'CHEM_KINETICS', DRAWN_ORGANIC: 'CHEM_ORGANIC_STRUCTURE', DRAWN_LEWIS: 'CHEM_BONDING', DRAWN_MOLE: 'CHEM_BONDING', DRAWN_BOHR: 'CHEM_ATOM_STRUCTURE', DRAWN_GROWTH: 'BIO_POPULATION_GROWTH', DRAWN_PEDIGREE: 'BIO_PEDIGREE',
  DRAWN_THROW: 'PHYS_PROJECTILE', DRAWN_FALL: 'PHYS_FREE_FALL', DRAWN_COLLIDE: 'PHYS_COLLISION_1D', DRAWN_FORCES: 'PHYS_FORCE_COMPOSITION', DRAWN_SUM: 'PHYS_FORCE_COMPOSITION', DRAWN_STRINGS: 'PHYS_FORCE_COMPOSITION', DRAWN_CHARGES: 'PHYS_ELECTRIC_FIELD',
  DRAWN_FIELD: 'PHYS_ELECTRIC_FIELD', DRAWN_ORBIT: 'PHYS_CIRCULAR_MOTION', DRAWN_ELECTROLYSIS: 'CHEM_ELECTROLYSIS', DRAWN_GALVANIC: 'CHEM_GALVANIC_DANIELL', DRAWN_CROSS: 'BIO_PUNNETT_SQUARE', DRAWN_LINKAGE: 'BIO_MENDEL_EXTENDED', DRAWN_LINKAGE3: 'BIO_MENDEL_EXTENDED',
  DRAWN_POLYGENE: 'BIO_MENDEL_EXTENDED', DRAWN_PAIRS: 'BIO_MENDEL_EXTENDED', DRAWN_GAMETE: 'BIO_MEIOSIS', DRAWN_POOL: 'BIO_HARDY_WEINBERG', DRAWN_POLY: 'BIO_CHROMOSOME', DRAWN_KIDS: 'BIO_PUNNETT_SQUARE', DRAWN_DNA: 'BIO_DNA_HELIX', DRAWN_DOUBLE: 'BIO_DNA_FORK', DRAWN_NONDIS: 'BIO_MEIOSIS',
  DRAWN_CIRCULATION: 'BIO_HEART_CIRCULATION',
  DRAWN_WEB: 'BIO_FOOD_WEB_ENERGY', DRAWN_CHAIN: 'BIO_FOOD_WEB_ENERGY', CHEM_EQUILIBRIUM_TITRATION: 'CHEM_ACID_BASE', CHEM_REACTION: 'CHEM_BALANCE_SCALE',
};

export function trialBlueprint(id: string): SimulationBlueprint | null {
  if (own(PRESETS, id)) return isLabTemplate(id) ? null : makePresetBlueprint(id);
  if (own(PHRASE, id)) return routeLocally(PHRASE[id]);
  return own(LEGACY_BLUEPRINTS as Record<string, (raw: string) => SimulationBlueprint>, id)?.('') ?? null;
}
/** Mã mô hình kèm theo câu hỏi của `sim`; undefined khi không có mô hình cùng kiến thức. */
export function trialOf(sim: string): string | undefined {
  const id = own(STAND_IN, sim) ?? sim;
  return (own(PRESETS, id) && !isLabTemplate(id)) || own(PHRASE, id) || own(LEGACY_BLUEPRINTS as Record<string, unknown>, id) ? id : undefined;
}
