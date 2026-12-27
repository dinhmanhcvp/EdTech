/**
 * Nhận dạng CÔNG THỨC sách giáo khoa viết trên bảng (h = ½gt², F = ma, T = 2π√(l/g), i = λD/a…) → đúng mô phỏng của bài đó.
 *
 * Vì sao cần: chuỗi từ khóa cũ chỉ nhìn một mẩu kí hiệu ("v0" → ném xiên, "omega" → RLC, "lambda" → giao thoa, "sin" → sóng lượng giác)
 * nên công thức rơi tự do ra mô phỏng chuyển động thẳng, s = v₀t + ½at² ra ném xiên, N = N₀e^(−λt) ra bể sóng…
 * Ở đây mỗi công thức được chuẩn hóa về MỘT "bộ khung" (bỏ khoảng trắng, dấu nhân, ngoặc, LaTeX, chỉ số dưới; chữ thường, không dấu)
 * rồi so KHỚP TRỌN với bảng công thức đã biết: không khớp trọn thì trả null, không đoán.
 *
 * Thêm công thức: thêm một dòng vào RULES (viết trên bộ khung — xem `formulaSkeleton`) và một dòng vào `__tests__/formulaRouting.test.ts`.
 */
import {canonicalFormula} from './formulaNormalize';

const GREEK: [RegExp, string][] = [
  [/\\(?:alpha)(?![a-zA-Z])/g, 'α'], [/\\(?:beta)(?![a-zA-Z])/g, 'β'], [/\\(?:gamma)(?![a-zA-Z])/g, 'γ'], [/\\(?:Delta)(?![a-zA-Z])|∆|△(?=\s*[A-Za-z])/g, 'Δ'], [/\\(?:delta)(?![a-zA-Z])/g, 'δ'],
  [/\\(?:lambda)(?![a-zA-Z])/g, 'λ'], [/\\(?:mu)(?![a-zA-Z])|µ/g, 'μ'], [/\\(?:omega)(?![a-zA-Z])/g, 'ω'], [/\\(?:Omega)(?![a-zA-Z])/g, 'Ω'], [/\\(?:varphi|phi)(?![a-zA-Z])|ϕ/g, 'φ'],
  [/\\(?:Phi)(?![a-zA-Z])/g, 'Φ'], [/\\(?:theta|vartheta)(?![a-zA-Z])/g, 'θ'], [/\\(?:rho|varrho)(?![a-zA-Z])/g, 'ρ'], [/\\(?:pi)(?![a-zA-Z])/g, 'π'], [/\\(?:varepsilon|epsilon)(?![a-zA-Z])|ϵ/g, 'ε'],
  [/\\(?:eta)(?![a-zA-Z])/g, 'η'], [/\\(?:sigma)(?![a-zA-Z])/g, 'σ'], [/\\(?:tau)(?![a-zA-Z])/g, 'τ'], [/\\(?:nu)(?![a-zA-Z])/g, 'ν'], [/\\(?:xi)(?![a-zA-Z])/g, 'ξ'],
  // tên chữ Hi Lạp gõ bằng chữ thường (bàn phím): chỉ khi đứng riêng, không dính chữ cái khác
  [/(?<![A-Za-z\\])(?:alpha|anpha)(?![A-Za-z])/g, 'α'], [/(?<![A-Za-z\\])omega(?![A-Za-z])/g, 'ω'], [/(?<![A-Za-z\\])lambda(?![A-Za-z])/g, 'λ'], [/(?<![A-Za-z\\])theta(?![A-Za-z])/g, 'θ'],
  [/(?<![A-Za-z\\])delta(?![A-Za-z])/g, 'Δ'], [/(?<![A-Za-z\\])pi(?![A-Za-z])/g, 'π'], [/(?<![A-Za-z\\])(?:phi|varphi)(?![A-Za-z])/g, 'φ'],
];

/** Bỏ dấu tiếng Việt, đ → d, chữ thường (Wđ → wd, Fđh → fdh). Chữ Hi Lạp giữ nguyên, hạ thường (Δ → δ, Φ → φ, Ω → ω). */
const foldVi = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();

/**
 * Bộ khung của một công thức: `h = \frac{1}{2}gt^{2}`, `h=1/2.gt^2`, `h = ½·g·t²`, `h = (1/2) g t^2` đều thành `h=1/2gt^2`.
 * Mất cấu trúc ngoặc là cố ý: chỉ dùng để nhận ra công thức đã biết, không dùng để tính.
 */
export function formulaSkeleton(raw: string): string {
  let s = canonicalFormula(raw || '');
  s = s.replace(/½/g, '1/2').replace(/⅓/g, '1/3').replace(/¼/g, '1/4').replace(/¾/g, '3/4').replace(/⅔/g, '2/3');
  for (const [re, ch] of GREEK) s = s.replace(re, ch);
  // phân số LaTeX (lồng nhau: lặp tới khi hết)
  for (let i = 0; i < 6; i++) {
    const n = s.replace(/\\[dt]?frac\s*\{((?:[^{}]|\{[^{}]*\})*)\}\s*\{((?:[^{}]|\{[^{}]*\})*)\}/g, '($1)/($2)');
    if (n === s) break;
    s = n;
  }
  s = s.replace(/\\sqrt\s*(?:\[[^\]]*\])?/g, 'sqrt').replace(/√/g, 'sqrt');
  s = s.replace(/\\(?:overrightarrow|vec)(?![a-zA-Z])|→(?=\s*[A-Za-z])/g, 'vec').replace(/\\(?:overline|bar)(?![a-zA-Z])/g, 'bar');
  s = s.replace(/\\cap(?![a-zA-Z])/g, '∩').replace(/\\cup(?![a-zA-Z])/g, '∪').replace(/\\(?:Leftrightarrow|iff)(?![a-zA-Z])|⇔|⟺|<=>/g, '⇌').replace(/→|⟶/g, '->').replace(/≤|\\(?:le|leq)(?![a-zA-Z])/g, '<=').replace(/≡/g, '=');
  s = s.replace(/\\(sin|cos|tan|cot|log|ln|lg|exp|lim|int)(?![a-zA-Z])/g, '$1');
  s = s.replace(/\\cdot(?![a-zA-Z])|\\times(?![a-zA-Z])|[×·⋅∙*]/g, '*').replace(/\\pm(?![a-zA-Z])/g, '±').replace(/\\(?:approx|simeq)(?![a-zA-Z])|≈/g, '=').replace(/−|–/g, '-');
  s = s.replace(/\\(?:prime)(?![a-zA-Z])|′|’/g, "'").replace(/\^\s*\\circ|°/g, '').replace(/\\(?:Sigma|sum)(?![a-zA-Z])|∑/g, 'Σ');
  // dấu phẩy thập phân, rồi dấu chấm làm dấu nhân (1/2.gt^2, v0.t): chấm KHÔNG nằm giữa hai chữ số
  // N0.2^(-t/T), v0.2: chấm sau chỉ số dưới (chữ + số) là dấu nhân, không phải số thập phân
  s = s.replace(/(\d),(\d)/g, '$1.$2').replace(/\.(?!\d)|(?<!\d)\.|(?<=[A-Za-zΑ-ω]_?\{?\d\}?)\.(?=\d)/g, '*');
  // [H^+], [OH^-]: mũ điện tích
  s = s.replace(/\^\{?([+-])\}?(?=\s*[\]\[]|\s*$)/g, '$1');
  s = s.replace(/\\%/g, '%').replace(/\\[a-zA-Z]+/g, (m) => m.slice(1));
  s = s.replace(/[\s*_{}()|$]/g, '');
  return foldVi(s);
}

/** Tách đoạn chữ thành các công thức ứng viên: theo dòng, dấu chấm phẩy, "và", dấu phẩy đứng trước một vế trái mới; bỏ lời dẫn trước vế trái. */
export function formulaCandidates(text: string): string[] {
  const out: string[] = [];
  const parts = (text || '')
    .replace(/\\\\|\\quad|\\qquad/g, ';')
    .split(/[;\n\r]+|\s+(?:và|hay|hoặc|and|⇒|⟹|=>|\\Rightarrow)\s+|,\s+(?=[^,;=]{1,14}=)/i)
    .map((x) => x.trim())
    .filter(Boolean);
  for (const p of parts) {
    if (!/[=≈∝⇌→⟶]|->|\\(?:x?rightarrow|longrightarrow|to|rightleftharpoons)\b/.test(p) && !/∫|\\int|lim/.test(p)) continue;
    out.push(p);
    // "công thức rơi tự do h = 1/2 gt^2" → "h = 1/2 gt^2": lấy cụm kí hiệu sát trước dấu "="
    const m = /^(.*?[\s:])([^\s:=]{1,18}\s*=.*)$/.exec(p);
    if (m && /\p{L}{2,}\s/u.test(m[1])) out.push(m[2]);
  }
  return out;
}

const H = '(?:1/2|0\\.5)';
/** ½·x viết kiểu nào cũng nhận: 1/2x, 0.5x, x/2 */
const half = (x: string) => `(?:${H}${x}|${x}/2)`;
const A = '[αaθ]'; // góc viết α, a (đọc nhầm), θ
const r = (src: string) => new RegExp(`^(?:${src})$`);

/** đích: mã preset / template lõi, hoặc `via:<câu>` = đưa câu đó cho bộ định tuyến từ khóa cũ (template cần meta riêng) */
type Rule = [to: string, re: RegExp];

const RULES: Rule[] = [
  // ============================================================ VẬT LÍ 10: động học
  ['PHYS_FREE_FALL', r(`[hsdy]=${half('gt\\^?2')}|[hsdy]=g/2t\\^2|v=gt|vt?=sqrt2g[hs]|v\\^2=2g[hs]|t=sqrt2[hs]/g|g=2[hs]/t\\^2|δs=gt\\^2|h=v\\^2/2g`)],
  ['PHYS_KINEMATICS_1D', r(`[sdx]=(?:x0\\+)?v0?t(?:[+-]${half('at\\^?2')})?|[sd]=${half('at\\^?2')}|x=x0\\+${half('at\\^?2')}|v=v0[+-]at|v=at|v\\^2-v0\\^2=2a[sd]|v\\^2=v0\\^2\\+2a[sd]|a=δv/δt|a=v-v0/t(?:-t0)?|a=v2-v1/t2-t1|v(?:tb)?=δ?[sdx]/δ?t|v=δd/δt|vtb=s1\\+s2/t1\\+t2`)],
  ['PHYS_PROJECTILE', r(`y=x?tan${A}x?-.*x\\^2.*|y=.*x\\^2.*v0\\^2.*|y=.*v0\\^2.*x\\^2.*|l=v0\\^2sin2${A}/g|[lx]max=v0\\^2sin2${A}/g|h(?:max)?=v0\\^2sin\\^2${A}/2g|l=v0sqrt2h/g|[lx]=v0tsqrt.*|x=v0cos${A}t|y=v0sin${A}t-${half('gt\\^2')}|t=2v0sin${A}/g|vx=v0cos${A}|vy=v0sin${A}-gt|y=gx\\^2/2v0\\^2|y=g/2v0\\^2x\\^2`)],
  ['PHYS_RELATIVE_VELOCITY', r(`(?:vec)?v1[,.]?3=(?:vec)?v1[,.]?2\\+(?:vec)?v2[,.]?3`)],
  // ============================================================ động lực học
  ['PHYS_NEWTON_LAWS', r(`f=ma|vecf=mveca|a=f/m|m=f/a|p=mg|vecp=mvecg|fab=-fba|f12=-f21|vecfab=-vecfba|a=fk?-fms/m|a=m1-m2g/m1\\+m2|t=2m1m2g/m1\\+m2`)],
  ['PHYS_INCLINED', r(`fmst?=μt?n|fms=μmg|fmsn?max=μn?n|a=gsin${A}-μcos${A}|a=gsin${A}|n=mgcos${A}|tan${A}=μ|px=mgsin${A}|py=mgcos${A}|μ=tan${A}|a=gsin${A}-μgcos${A}`)],
  ['PHYS_SPRING_HOOKE', r(`fdh=kδl|fdh=kl-l0|f=kδl|f=kx|k=f/δl|δl=mg/k|1/k=1/k1\\+1/k2|k=k1\\+k2|k(?:nt|ss|//)=.*k1.*k2.*|wdh=${half('kδl\\^2')}|wt=${half('kδl\\^2')}`)],
  ['PHYS_COLLISION_1D', r(`p=mv|vecp=mvecv|m1v1\\+m2v2=.*|vecp1\\+vecp2=.*|pt(?:ruoc)?=ps(?:au)?|δp=fδt|fδt=δp|f=δp/δt|v=m1v1\\+m2v2/m1\\+m2|m1v1=m1\\+m2v|v1'=m1-m2v1(?:\\+2m2v2)?/m1\\+m2`)],
  ['PHYS_WORK_ENERGY', r(`a=f[sd]cos${A}|a=f[sd]|wd=${half('mv\\^2')}|e[dk]=${half('mv\\^2')}|wt=mg[hz]|e[tp]=mgh|w=wd\\+wt|w=${half('mv\\^2')}\\+mg[hz]|${half('mv\\^2')}=mgh|${half('mv1\\^2')}\\+mgh1=${half('mv2\\^2')}\\+mgh2|p=a/t|p=fv|h=aci/atp(?:100%?)?|h=wci/wtp(?:100%?)?|a=δwd|a=wd2-wd1|δwd=a|a=${half('mv2\\^2')}-${half('mv1\\^2')}|w1=w2`)],
  ['PHYS_CIRCULAR_MOTION', r(`aht=v\\^2/r|aht=ω\\^2r|a=v\\^2/r|a=ω\\^2r|fht=mv\\^2/r|fht=mω\\^2r|fht=maht|f=mv\\^2/r|v=ωr|v=rω|ω=v/r|ω=δ${A}/δt|ω=δφ/δt|t=2πr/v|fhd=gm1m2/r\\^2|f=gm1m2/r\\^2|v=sqrtgm/r|v=sqrtgm/r\\+h|g=gm/r\\^2|g=gm/r\\+h\\^2|t\\^2/a\\^3=const.*`)],
  ['PHYS_MOMENT_LEVER', r(`m=fd|f1d1=f2d2|m1=m2|f1/f2=d2/d1|σm=0|m(?:thuan|nguoc)=m(?:thuan|nguoc)|m=fdsin${A}`)],
  ['PHYS_FORCE_COMPOSITION', r(`f\\^2=f1\\^2\\+f2\\^2\\+2f1f2cos${A}|f=sqrtf1\\^2\\+f2\\^2\\+2f1f2cos${A}|vecf=vecf1\\+vecf2|f1\\+f2\\+f3=0|vecf1\\+vecf2\\+vecf3=(?:vec)?0|f=2f1cos${A}/2|f1-f2<=f<=f1\\+f2`)],
  ['PHYS_FLUID_PRESSURE', r(`p=f/s|p=ρgh|p=dh|p=p[0a]\\+ρgh|fa=ρgv|fa=dv|δp=ρgδh|ρ=m/v|d=m/v|d=p/v|f/s=f/s|f1/s1=f2/s2`)],
  ['PHYS_MEASUREMENT_ERROR', r(`δa=δ?adc\\+δatb|δa=δatb\\+δadc|δa=δa/(?:bar)?a(?:tb)?(?:100%?)?|a=(?:bar)?a(?:tb)?±δa|δatb=δa1\\+δa2\\+.*δan/n|δ=δa/a(?:100%?)?`)],
  // ============================================================ VẬT LÍ 11: dao động, sóng
  ['PHYS_SHM', r(`x=acosωt(?:[+-]φ0?)?|x=asinωt(?:[+-]φ0?)?|v=-ωasinωt(?:[+-]φ)?|v=ωacosωt\\+φ\\+π/2|a=-ω\\^2x|a=-ω\\^2acosωt(?:[+-]φ)?|t=2πsqrtm/k|ω=sqrtk/m|f=1/2πsqrtk/m|w=${half('ka\\^2')}|w=${half('mω\\^2a\\^2')}|wd\\+wt=${half('ka\\^2')}|vmax=ωa|vmax=aω|amax=ω\\^2a|a\\^2=x\\^2\\+v\\^2/ω\\^2|x\\^2\\+v\\^2/ω\\^2=a\\^2|ω=2π/t|ω=2πf|t=2π/ω|f=-kx|fkv=-kx|x''\\+ω\\^2x=0|t=1/f|f=1/t|a=a0e\\^-.*t.*`)],
  ['PHYS_PENDULUM', r(`t=2πsqrtl/g|ω=sqrtg/l|f=1/2πsqrtg/l|s=s0cosωt(?:[+-]φ)?|α=α0cosωt(?:[+-]φ)?|g=4π\\^2l/t\\^2|s0=lα0|s=lα|w=mgl1-cosα0|w=${half('mglα0\\^2')}|θ''\\+g/lsinθ=0`)],
  ['PHYS_WAVE_MECH', r(`λ=v/f|λ=vt|v=λf|v=fλ|v=λ/t|u=acosωt-2πx/λ|u=acos2πt/t-x/λ|u=acosωt-x/v|um=acosωt-2πd/λ|l=kλ/2|l=2k\\+1λ/4|l=k\\+1/2λ/2|l=nλ/2|δφ=2πd/λ|δφ=2πx/λ|f=kv/2l|f=nv/2l`)],
  ['PHYS_RIPPLE_TANK', r(`d2-d1=kλ|d2-d1=k\\+${H}λ|d2-d1=2k\\+1λ/2|δd=kλ|um=2acosπd2-d1/λcosωt.*|am=2acosπd2-d1/λ|a=2acosπd2-d1/λ|um=2acos.*`)],
  ['PHYS_YOUNG_INTERFERENCE', r(`i=λd/a|x=kλd/a|xs=kλd/a|xs?=ki|xt=k\\+${H}i|xt=k\\+${H}λd/a|λ=ai/d|d2-d1=ax/d|a=λd/i`)],
  // ============================================================ điện, từ
  ['PHYS_ELECTRIC_FIELD', r(`f=kq1q2/ε?r\\^2|f=9\\.?10\\^9q1q2/ε?r\\^2|e=f/q|e=kq/ε?r\\^2|e=9\\.?10\\^9q/ε?r\\^2|f=qe|vecf=qvece|u=ed|e=u/d|a=qed|amn=qumn|a=qu|v=a/q|vm=am∞/q|umn=vm-vn|umn=amn/q|wm=qvm|vece=vece1\\+vece2`)],
  ['PHYS_CAPACITOR', r(`c=q/u|q=cu|w=${half('cu\\^2')}|w=q\\^2/2c|w=${half('qu')}|c=εs/4πkd|c=εs/9\\.?10\\^94πd|c=ε0?εs/d|1/cb?=1/c1\\+1/c2(?:\\+.*)?|cb?=c1\\+c2(?:\\+.*)?|q=q0e\\^-t/rc|u=u0e\\^-t/rc|τ=rc|q=q01-e\\^-t/rc`)],
  ['PHYS_DC_CIRCUIT', r(`i=u/r|u=ir|r=u/i|i=[eξ]/rn?\\+r|[eξ]=irn?\\+r|[eξ]=u\\+ir|u=[eξ]-ir|p=ui|p=i\\^2r|p=u\\^2/r|q=i\\^2rt|a=uit|a=pt|r=ρl/s|r(?:td)?=r1\\+r2(?:\\+.*)?|1/r(?:td)?=1/r1\\+1/r2(?:\\+.*)?|i=q/t|i=δq/δt|i=snve|i=nsve|h=u/[eξ]|h=rn?/rn?\\+r|[eξ]=a/q|png=[eξ]i|ρ=ρ01\\+α?t-t0|r=r01\\+α?t-t0|i=i1\\+i2|u=u1\\+u2`)],
  ['PHYS_MAGNETIC_FIELD', r(`f=bilsin${A}|f=bil|f=ilbsin${A}|f=qvbsin${A}|f=qvb|fl?=q0?vbsin${A}|b=2\\.?10\\^-7i/r|b=2π\\.?10\\^-7n?i/r|b=4π\\.?10\\^-7ni(?:/l)?|b=f/il|r=mv/qb|b=μ0i/2πr|t=2πm/qb`)],
  ['PHYS_EM_INDUCTION', r(`φ=bscos${A}|φ=nbscos${A}|φ=bs|φ=li|ec?=-?δφ/δt|ec?=-?nδφ/δt|ec=δφ/δt|e=-dφ/dt|e=nbsωsinωt(?:[+-]φ)?|e=e0cosωt(?:[+-]φ)?|e=e0sinωt(?:[+-]φ)?|e0=nbsω|e0=ωnbs|etc=-lδi/δt|etc=lδi/δt|e=blv(?:sin${A})?|l=4π\\.?10\\^-7n\\^2s/l|w=${half('li\\^2')}`)],
  // ============================================================ VẬT LÍ 12: xoay chiều, nhiệt, hạt nhân
  ['PHYS_RLC_PHASOR', r(`z=sqrtr\\^2\\+zl-zc\\^2|zl=ωl|zl=2πfl|zc=1/ωc|zc=1/2πfc|tanφ=zl-zc/r|tanφ=ul-uc/ur|i=u/z|i0=u0/z|u=u0cosωt(?:[+-]φu?)?|i=i0cosωt(?:[+-]φi?)?|u=usqrt2cosωt(?:[+-]φu?)?|i=isqrt2cosωt(?:[+-]φi?)?|cosφ=r/z|p=uicosφ|p=ri\\^2|ω0?=1/sqrtlc|ω\\^2lc=1|zl=zc|u\\^2=ur\\^2\\+ul-uc\\^2|u=sqrtur\\^2\\+ul-uc\\^2|i=i0/sqrt2|u=u0/sqrt2|f0?=1/2πsqrtlc|t=2πsqrtlc`)],
  ['PHYS_TRANSFORMER_GRID', r(`u1/u2=n1/n2(?:=i2/i1)?|u2/u1=n2/n1(?:=i1/i2)?|n1/n2=u1/u2|i1/i2=n2/n1|p?hp=p\\^2r/u\\^2(?:cos\\^2φ)?|δp=p\\^2r/u\\^2(?:cos\\^2φ)?|δp=rp\\^2/u\\^2(?:cos\\^2φ)?|php=ri\\^2|h=p-δp/p|u1i1=u2i2`)],
  ['via:khí lí tưởng pV = nRT', r(`pv=nrt|pv=m/[mμ]rt|p1v1=p2v2|pv=const|pv=hangso|p~1/v|v1/t1=v2/t2|v/t=const|v/t=hangso|p1/t1=p2/t2|p/t=const|p/t=hangso|p1v1/t1=p2v2/t2|pv/t=const|pv/t=hangso|δu=a\\+q|δu=q\\+a|a=pδv|a=-pδv|h=a/q1|h=q1-q2/q1|h(?:max)?=t1-t2/t1|h=1-t2/t1`)],
  ['PHYS_KINETIC_GAS_PARTICLES', r(`p=1/3ρ(?:bar)?v\\^2|p=1/3nm(?:bar)?v\\^2|p=1/3μm(?:bar)?v\\^2|p=2/3n?wd|p=2/3μed|wd=3/2kt|ed=3/2kt|e[dk]=3/2kt|p=nkt|p=μkt|v=sqrt3rt/m|v=sqrt3kt/m|${half('mv\\^2')}=3/2kt`)],
  ['PHYS_HEAT_CALORIMETRY', r(`q=mcδt|q=mct2-t1|q=cmδt|q=mct-t0|q=λm|q=mλ|q=lm|q=ml|qtoa=qthu|qthu=qtoa|qtoa(?:ra)?=qthu(?:vao)?|c=q/mδt|λ=q/m|l=q/m|m1c1t1-t=m2c2t-t2`)],
  ['PHYS_HEAT_MIX', r(`tcb=σmicit?i/σmici|(?:tcb=)?m1c1t1\\+m2c2t2/m1c1\\+m2c2`)],
  ['PHYS_KETTLE', r(`h=q/pt|h=q/a|hpt=mcδt|pth=mcδt`)],
  ['PHYS_THERMOMETER', r(`tk?=t\\+273(?:\\.15)?|tk=t(?:c)?\\+273(?:\\.15)?|t=tk-273(?:\\.15)?|t?f=1\\.8t?c?\\+32|t?f=9/5t?c?\\+32|tf=32\\+1\\.8t|δt=δtk?`)],
  ['PHYS_RADIOACTIVE_DECAY', r(`n=n02\\^-t/t|n=n0e\\^-λt|nt?=n0/2\\^t/t|m=m02\\^-t/t|m=m0e\\^-λt|h=λn|h=h02\\^-t/t|h=h0e\\^-λt|λ=ln2/t|t=ln2/λ|λ=0\\.693/t|δn=n01-2\\^-t/t|δn=n01-e\\^-λt|n=n0${H}\\^t/t`)],
  ['PHYS_PHOTOELECTRIC', r(`(?:ε|e)=hf(?:=hc/λ)?|ε=hc/λ|(?:hf|hc/λ|ε)=a\\+.*(?:mv|wd|w_?d|euh).*|λ_?[0o]=hc/a|euh=.*|e\\|?uh\\|?=.*mv.*`)],
  ['PHYS_NUCLEAR_BINDING', r(`e=mc\\^2|e0=m0c\\^2|wlk=δmc\\^2|elk=δmc\\^2|δm=zmp\\+a-zmn-mx|δm=zmp\\+nmn-mx|wlkr=wlk/a|ε=wlk/a|elkr=elk/a|e=δmc\\^2|w=mtruoc-msauc\\^2|δe=δmc\\^2|r=1\\.2\\.?10\\^-15a\\^1/3`)],
  ['PHYS_OPTICS_LENS', r(`1/f=1/d\\+1/d'|1/d\\+1/d'=1/f|k=-d'/d|d=1/f|d'=df/d-f|k=a'b'/ab|f=dd'/d\\+d'|k=f/f-d`)],
  ['via:nhiễu xạ qua cách tử', r(`dsinθ=kλ|asinθ=kλ|dsin${A}=kλ|sinθ=kλ/d`)],
  // ============================================================ HÓA HỌC
  ['CHEM_SOLUTION_MIX', r(`c%=mct/mdd(?:100%?)?|c%=mct100%?/mdd|mct=c%mdd/100%?|cm=n/v(?:dd)?|c1v1=c2v2|n=cmv|mdd=dv`)],
  ['CHEM_ACID_BASE', r(`ph=-log\\[?h3?o?\\+?\\]?|ph=-lg\\[?h3?o?\\+?\\]?|ph\\+poh=14|\\[?h\\+\\]?\\[?oh-\\]?=10\\^-14|kw=\\[?h\\+\\]?\\[?oh-\\]?(?:=10\\^-14)?|\\[?h\\+\\]?=10\\^-ph|poh=-log\\[?oh-?\\]?|ka=\\[?h\\+\\]?\\[?a-\\]?/\\[?ha\\]?|ph=pka\\+log.*|ph=14\\+log\\[?oh-?\\]?`)],
  ['CHEM_KINETICS', r(`v=k\\[?a\\]?\\^?[amx]?\\[?b\\]?\\^?[bny]?|v=kc_?a\\^?[amx]?c_?b\\^?[bny]?|k=ae\\^-ea/rt|lnk=lna-ea/rt|v(?:tb)?=-?δc/δt|v=δc/δt|v(?:tb)?=-?1/aδc_?a?/δt|vt?2/vt?1=γ\\^t2-t1/10|v2=v1γ\\^t2-t1/10|γ=v_?t\\+10/v_?t|lnk2/k1=ea/r1/t1-1/t2`)],
  ['CHEM_EQUILIBRIUM_GENERAL', r(`kc=.*\\[.*\\].*|kc=\\[?c\\]?\\^c\\[?d\\]?\\^d/\\[?a\\]?\\^a\\[?b\\]?\\^b|kp=.*|qc?=\\[.*\\].*/.*|vt=vn|aa\\+bb(?:⇌|<=>|=)cc\\+dd`)],
  ['CHEM_ENERGETICS', r(`δ[rf]?h[^=]{0,7}=.*|δh=σeb.*|δh=h(?:sp|cuoi|2)-h(?:cd|dau|1)|q=δh`)],
  ['CHEM_ELECTROLYSIS', r(`m=ait/nf|m=ait/96500n|m=ait/n96500|ne=it/f|n=it/f|ne=it/96500|m=mit/nf|q=ne?f`)],
  ['via:pin điện hóa Zn-Cu', r(`e(?:\\^?[0o])?pin(?:\\^?[0o])?=.*|e=e0-rt/nflnq|e=e0-0\\.059/nlogq|e=e0\\+0\\.059/nlog.*|δg=-nfe`)],
  // ============================================================ SINH HỌC
  ['via:quần thể 0,25AA : 0,5Aa : 0,25aa cân bằng Hardy-Weinberg', r(`p\\^2\\+2pq\\+q\\^2=1|p\\+q=1|p\\^2aa\\+2pqaa\\+q\\^2aa=1|p\\+q\\^2=1|p\\+q\\^2=p\\^2\\+2pq\\+q\\^2(?:=1)?`)],
  // phương trình quang hợp / hô hấp TRẦN là bài cân bằng phương trình của Hóa (giữ đường cũ); chỉ khi ghi rõ ánh sáng, diệp lục, ATP, năng lượng mới là bài Sinh
  ['BIO_PHOTOSYNTHESIS', r(`6?co2\\+(?:6|12)?h2o.*(?:anhsang|diepluc|luclap|as,?dl).*c6h12o6.*`)],
  ['via:hô hấp tế bào', r(`c6h12o6\\+6?o2.*6?co2\\+6?h2o\\+.*(?:atp|nangluong|nhiet).*`)],
  ['BIO_MICROBE_LAB', r(`nt=n0\\.?2\\^n|n=n0\\.?2\\^n|nt=n02\\^n|g=t/n|n=t/g|nt=n02\\^t/g`)],
  ['BIO_POPULATION_GROWTH', r(`dn/dt=rn(?:k-n/k)?|dn/dt=rn1-n/k|δn/δt=rn(?:k-n/k)?|δn/δt=rn1-n/k|nt=n0e\\^rt|nt=n0\\+b-d\\+i-e|r=b-d|nt=n0\\+b\\+i-d\\+e`)],
  ['BIO_POPULATION_ECOLOGY', r(`n=mc/r|n=m[x.]?c/r|n=c\\+1m\\+1/r\\+1-1|n/m=c/r`)],
  ['BIO_SCALE_CELL_TYPES', r(`s/v=6a\\^2/a\\^3(?:=6/a)?|s/v=6/a|s/v=3/r|s/v=4πr\\^2/4/3πr\\^3(?:=3/r)?`)],
  ['BIO_DNA_HELIX', r(`a=t|g=x|g=c|a=tg=[xc]|a\\+g=t\\+[xc]|n=2a\\+2g|h=2a\\+3g|l=n/23\\.4|a\\+g=n/2|a\\+g=50%?|%a\\+%g=50%?|a/t=g/[xc]=1`)],
  ['BIO_FOOD_WEB_ENERGY', r(`h=cn\\+1/cn(?:100%?)?|h=qn\\+1/qn(?:100%?)?|h=en\\+1/en(?:100%?)?`)],
  ['via:lotka volterra', r(`dx/dt=αx-βxy|dy/dt=δxy-γy|dn/dt=rn-anp|dp/dt=banp-mp`)],
  // ============================================================ TOÁN
  ['MATH_UNIT_CIRCLE', r(`sin\\^2[xαa]\\+cos\\^2[xαa]=1|tan[xαa]=sin[xαa]/cos[xαa]|cot[xαa]=cos[xαa]/sin[xαa]|1\\+tan\\^2[xαa]=1/cos\\^2[xαa]|1\\+cot\\^2[xαa]=1/sin\\^2[xαa]|sin2[xαa]=2sin[xαa]cos[xαa]|cos2[xαa]=cos\\^2[xαa]-sin\\^2[xαa]|cos2[xαa]=2cos\\^2[xαa]-1|cos2[xαa]=1-2sin\\^2[xαa]|sina[+-]b=sinacosb[+-]cosasinb|cosa[+-]b=cosacosb[-+]sinasinb|tan[xαa]cot[xαa]=1|sinπ-[xαa]=sin[xαa]|cos-[xαa]=cos[xαa]|sin[xαa]\\+k2π=sin[xαa]`)],
  ['MATH_TRIANGLE_SOLVER', r(`a/sina=b/sinb(?:=c/sinc)?(?:=2r)?|a/sina=2r|a\\^2=b\\^2\\+c\\^2-2bccosa|b\\^2=a\\^2\\+c\\^2-2accosb|c\\^2=a\\^2\\+b\\^2-2abcosc|cosa=b\\^2\\+c\\^2-a\\^2/2bc|s=${half('absinc')}|s=${half('bcsina')}|s=sqrtpp-ap-bp-c|s=abc/4r|s=pr|s=${half('aha')}|ma\\^2=b\\^2\\+c\\^2/2-a\\^2/4|ma\\^2=2b\\^2\\+2c\\^2-a\\^2/4|a\\^2\\+b\\^2=c\\^2|a\\^2=b\\^2\\+c\\^2|bc\\^2=ab\\^2\\+ac\\^2`)],
  ['MATH_SEQUENCE_LAB', r(`un=u1\\+n-1d|un=u1q\\^n-1|un=u1\\.?q\\^n-1|sn=nu1\\+un/2|sn=n2u1\\+n-1d/2|sn=n/22u1\\+n-1d|sn=u11-q\\^n/1-q|sn=u1q\\^n-1/q-1|s=u1/1-q|un\\+1=un\\+d|un\\+1=unq|un\\+1=qun|un\\+1=un\\.?q|uk\\^2=uk-1uk\\+1|uk=uk-1\\+uk\\+1/2|limun=.*|limn->∞un=.*`)],
  ['MATH_COUNTING_TREE', r(`cn?\\^?kn?=n!/k!n-k!|ckn=n!/k!n-k!|cnk=n!/k!n-k!|an?\\^?kn?=n!/n-k!|akn=n!/n-k!|ank=n!/n-k!|pn=n!|a\\+b\\^n=.*|cn\\^?k=cn\\^?n-k|cn\\^?k\\+cn\\^?k\\+1=cn\\+1\\^?k\\+1|tk\\+1=cn\\^?ka\\^n-kb\\^k|cn\\^?0\\+cn\\^?1\\+.*=2\\^n`)],
  ['MATH_DERIVATIVE_LAB', r(`f'x0?=lim.*|y'x0?=lim.*|f'x0=limx->x0fx-fx0/x-x0|f'x=limh->0fx\\+h-fx/h|f'x0=limδx->0δy/δx|y=f'x0x-x0\\+fx0|y-y0=f'x0x-x0|y=f'x0x-x0\\+y0|k=f'x0|vt=s't|at=v't|uv'=u'v\\+uv'|u/v'=u'v-uv'/v\\^2|x\\^n'=nx\\^n-1`)],
  ['MATH_QUADRATIC', r(`δ=b\\^2-4ac|δ'=b'\\^2-ac|ax\\^2\\+bx\\+c=0|x=-b±sqrtδ/2a|x1[,.]?2=-b±sqrtδ/2a|x=-b±sqrtb\\^2-4ac/2a|x1[,.]?2=-b±sqrtb\\^2-4ac/2a|x1\\+x2=-b/a|x1x2=c/a|x=-b/2a|i-b/2a;?-δ/4a|s=-b/ap=c/a`)],
  ['MATH_FINANCE_GROWTH', r(`a=p1\\+r\\^n|t=a1\\+r\\^n|tn?=a1\\+r\\^n|sn?=a1\\+r\\^n|a=a01\\+r\\^n|pn=p01\\+r\\^n|p=p01\\+r\\^n|t=a1\\+nr|a=p1\\+rn|s=ae\\^n?rt?|a=pe\\^rt|tn=t01\\+r\\^n`)],
  ['MATH_VECTOR_2D', r(`vecavecb=vecavecbcos.*|ab=abcos.*veca,?vecb.*|vecavecb=x1x2\\+y1y2|vecavecb=a1b1\\+a2b2|cosveca,?vecb=vecavecb/vecavecb|cosveca,?vecb=.*x1x2\\+y1y2.*|vecab\\+vecbc=vecac|vecab=vecob-vecoa|veca=sqrtx\\^2\\+y\\^2|vecab=xb-xa;?yb-ya|vecu\\+vecv=.*`)],
  ['MATH_VECTOR_3D', r(`\\[?veca,?vecb\\]?=.*|vecu,?vecv=.*a2b3-a3b2.*|veca\\^vecb=.*|vecavecb=x1x2\\+y1y2\\+z1z2|vecavecb=a1b1\\+a2b2\\+a3b3`)],
  ['MATH_STAT_DESCRIPTIVE', r(`(?:bar|overline)x=.*|xtb=x1\\+x2\\+.*\\+xn/n|x=x1\\+x2\\+.*\\+xn/n|s\\^2=.*x.*-.*x.*\\^2.*|s=sqrts\\^2|δq=q3-q1|r=xmax-xmin`)],
  ['MATH_PROBABILITY_LAB', r(`pa=na/nω|pa=nωa/nω|pa\\|?b=pa∩?b/pb|pa∪b=pa\\+pb(?:-pa∩?b)?|pa∩?b=papb|pab=papb|pa(?:ngang)?=1-pa|pbara=1-pa|pb=pa\\.?pb\\|?a\\+pbara\\.?pb\\|?bara|pa\\|?b=pb\\|?apa/pb`)],
  ['MATH_LIMIT_CONTINUITY', r(`limx->x0fx=l|limx->x0fx=fx0|limx->afx=l|limx->[+-]?∞fx=.*|limx->0sinx/x=1|limx->.*`)],
  ['MATH_EXP_LOG', r(`logaxy=logax\\+logay|logab=c⇌a\\^c=b|a\\^logab=b|logab\\^α=αlogab|logab=logcb/logca|logab=lnb/lna|a\\^x=b⇌x=logab|a\\^ma\\^n=a\\^m\\+n|a\\^m\\^n=a\\^mn|logax/y=logax-logay|e=lim1\\+1/n\\^n`)],
  ['MATH_APPROX_ERROR', r(`δa=a-(?:bar)?a(?:ngang|tb)?|δa=(?:bar)?a-a|δa<=d|a=(?:bar)?a±d`)],
];

export interface FormulaHit {
  /** mã preset / template lõi; rỗng khi đích là `via` */
  templateId: string;
  /** câu chuyển tiếp cho bộ định tuyến từ khóa cũ */
  via?: string;
  /** công thức (nguyên văn) đã khớp */
  formula: string;
}

/** Tích phân xác định ∫_a^b … (có cận) → diện tích dưới đồ thị. Xét trên chuỗi còn dấu "_" và ngoặc. */
const DEFINITE_INT = /(?:\\int|∫)\s*(?:\\limits\s*)?_\s*\{?\s*[-+\w\\]/;

export function matchFormula(text: string): FormulaHit | null {
  const raw = text || '';
  if (raw.length > 400) return null;
  for (const cand of formulaCandidates(raw)) {
    // V = π∫ f²dx là khối tròn xoay (template riêng): không nhận ở đây
    if ((DEFINITE_INT.test(canonicalFormula(cand)) || DEFINITE_INT.test(cand)) && !/tròn xoay|quay quanh|(?:\\pi|π)\s*(?:\\int|∫)/i.test(raw)) return {templateId: 'MATH_INTEGRAL_AREA', formula: cand};
    const k = formulaSkeleton(cand);
    if (k.length < 3 || k.length > 90) continue;
    for (const [to, re] of RULES) {
      if (!re.test(k)) continue;
      return to.startsWith('via:') ? {templateId: '', via: to.slice(4), formula: cand} : {templateId: to, formula: cand};
    }
  }
  return null;
}

/** Mọi mã đích của bảng công thức (để kiểm thử rằng đích nào cũng dựng được). */
export const FORMULA_TARGETS: string[] = [...new Set(RULES.map(([to]) => to)), 'MATH_INTEGRAL_AREA'];
