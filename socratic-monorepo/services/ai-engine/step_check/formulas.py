"""Công thức chương trình THPT để máy bắt lỗi "sai công thức", và thứ nguyên của các đại lượng để bắt lỗi "sai đơn vị".

Mỗi dòng: mã | các dạng đúng, ngăn bằng ; | câu hỏi trực giác | lí thuyết kèm công thức.
Một công thức chỉ bị coi là sai khi nó dùng ĐÚNG bộ kí hiệu của một dòng mà không trùng dạng nào của dòng đó. Vì vậy chỉ đưa vào đây công thức
có đủ mọi dạng thường gặp; công thức hay có ngoại lệ theo đề bài thì bỏ qua.
"""
from __future__ import annotations

import random
from typing import Any, Dict, FrozenSet, List, NamedTuple, Optional, Tuple

import sympy as sp

from .reader import NODIM, UNITS, Dim, parse


class Formula(NamedTuple):
    id: str
    forms: Tuple[Tuple[str, Any], ...]  # (vế trái, biểu thức vế phải)
    ask: str
    theory: str


_PHYSICS = r"""
speed | s = v*t ; s = v*t/2 | Đi càng lâu với cùng tốc độ thì quãng đường dài ra hay ngắn lại? Vậy $s$ tỉ lệ thuận hay tỉ lệ nghịch với $t$? | Chuyển động đều: $s = v \cdot t$, nên $v = \frac{s}{t}$ và $t = \frac{s}{v}$.
vat | v = v_0 + a*t ; v = v_0 - a*t | Gia tốc cho biết mỗi giây vận tốc đổi thêm bao nhiêu. Sau $t$ giây, phần đổi thêm đó bằng gì? | Chuyển động thẳng biến đổi đều: $v = v_0 + a t$.
sat | s = v_0*t + a*t**2/2 ; s = v_0*t - a*t**2/2 | Lúc $a = 0$ công thức của em có trở về chuyển động đều không? Phần do gia tốc gây ra tỉ lệ với $t$ hay với $t^2$? | Độ dịch chuyển: $s = v_0 t + \frac{1}{2} a t^2$. Hệ số $\frac{1}{2}$ là diện tích tam giác dưới đồ thị $v - t$.
sat0 | s = a*t**2/2 | Vẽ đồ thị $v$ theo $t$ khi vật xuất phát từ nghỉ: phần diện tích dưới đồ thị là hình gì? | Từ nghỉ: $s = \frac{1}{2} a t^2$.
v2as | v**2 - v_0**2 = 2*a*s ; v**2 - v_0**2 = -2*a*s | Nếu $a = 0$ thì hai vận tốc phải thế nào với nhau? Công thức em viết có cho điều đó không? | Hệ thức độc lập thời gian: $v^2 - v_0^2 = 2 a s$.
fall_h | h = g*t**2/2 | Vật rơi hai giây đi xa gấp mấy lần vật rơi một giây? Công thức của em cho tỉ lệ đó không? | Rơi tự do: $h = \frac{1}{2} g t^2$.
fall_v | v**2 = 2*g*h | Bình phương vận tốc có đơn vị m²/s². Vế phải của em có ra đúng đơn vị đó không? | Rơi tự do không vận tốc đầu: $v = \sqrt{2 g h}$.
fall_vt | v = g*t | Mỗi giây rơi, vận tốc tăng thêm bao nhiêu? | Rơi tự do: $v = g t$.
newton2 | F = m*a | Cùng một lực, vật nặng hơn tăng tốc nhanh hơn hay chậm hơn? Khối lượng phải nằm ở tử hay ở mẫu của $a$? | Định luật II Newton: $\vec{a} = \frac{\vec{F}}{m}$, tức $F = m a$ với $F$ là hợp lực.
weight | P = m*g | Trọng lượng tăng hay giảm khi khối lượng tăng? | Trọng lượng: $P = m g$.
friction | F_ms = mu*N ; F_ms = mu*m*g | Mặt tiếp xúc nhám hơn, ép mạnh hơn thì ma sát tăng hay giảm? | Ma sát trượt: $F_{ms} = \mu N$, trong đó $N$ là áp lực vuông góc với mặt tiếp xúc.
hooke | F = k*x | Lò xo dãn gấp đôi thì lực đàn hồi thay đổi thế nào? | Định luật Hooke: $F_{đh} = k |\Delta l|$.
centripetal | a = v**2/r ; a = v**2/R | Cùng bán kính, chạy nhanh gấp đôi thì phải bẻ hướng mạnh gấp mấy lần? | Gia tốc hướng tâm: $a_{ht} = \frac{v^2}{r} = \omega^2 r$.
centripetal_f | F = m*v**2/r ; F = m*v**2/R | Vào cua hẹp hơn (bán kính nhỏ hơn) cần lực lớn hơn hay nhỏ hơn? | Lực hướng tâm: $F_{ht} = \frac{m v^2}{r}$.
kinetic | W = m*v**2/2 ; W_d = m*v**2/2 ; E_k = m*v**2/2 ; W_k = m*v**2/2 | Công của lực để vật từ nghỉ đạt vận tốc $v$ là $F \cdot s$. Em thử thay $F = ma$ và $s = \frac{v^2}{2a}$ xem hệ số phía trước là bao nhiêu? | Động năng: $W_đ = \frac{1}{2} m v^2$.
potential | W_t = m*g*h ; E_p = m*g*h ; W = m*g*h | Nâng vật nặng hơn, lên cao hơn thì tốn công nhiều hơn hay ít hơn? | Thế năng trọng trường: $W_t = m g h$, với $h$ tính từ mốc thế năng.
power | P = A/t ; P = W/t | Cùng một công, ai làm xong nhanh hơn thì công suất lớn hơn hay nhỏ hơn? | Công suất: $\mathcal{P} = \frac{A}{t}$.
momentum | p = m*v | Động lượng tăng hay giảm khi vật nặng hơn, chạy nhanh hơn? | Động lượng: $\vec{p} = m \vec{v}$.
density | m = rho*V ; m = D*V | Khối lượng riêng là khối lượng của mỗi đơn vị thể tích. Muốn có nó, em lấy gì chia cho gì? | Khối lượng riêng: $\rho = \frac{m}{V}$.
pressure_liquid | p = rho*g*h ; p = D*g*h | Lặn sâu hơn thì áp suất tăng hay giảm? | Áp suất chất lỏng: $p = \rho g h$.
pressure | p = F/S | Cùng lực ép, đế giày nhọn hay đế bằng gây áp suất lớn hơn? | Áp suất: $p = \frac{F}{S}$.
ohm | U = I*R | Cùng hiệu điện thế, điện trở lớn hơn thì dòng điện mạnh hơn hay yếu hơn? | Định luật Ohm: $I = \frac{U}{R}$.
joule | Q = I**2*R*t ; Q = R*I**2*t | Dòng điện tăng gấp đôi thì nhiệt tỏa ra tăng gấp mấy lần? | Định luật Joule – Lenz: $Q = I^2 R t$.
elec_power | P = U*I | Đèn sáng mạnh hơn khi $U$ và $I$ cùng tăng hay cùng giảm? | Công suất điện: $\mathcal{P} = U I$.
elec_power_r | P = I**2*R | Công suất tỏa nhiệt phụ thuộc $I$ bậc nhất hay bậc hai? | $\mathcal{P} = I^2 R = \frac{U^2}{R}$.
elec_power_u | P = U**2/R | Mắc vào cùng một hiệu điện thế, điện trở nhỏ hơn thì công suất lớn hơn hay nhỏ hơn? | $\mathcal{P} = \frac{U^2}{R}$.
ohm_full | I = xi/(R + r) ; I = E/(R + r) | Dòng điện chạy qua cả mạch ngoài và chính nguồn. Điện trở toàn mạch gồm những phần nào? | Định luật Ohm toàn mạch: $I = \frac{\mathcal{E}}{R + r}$.
resistivity | R = rho*l/S | Dây dài hơn cản dòng nhiều hơn hay ít hơn? Dây to hơn thì sao? | Điện trở dây dẫn: $R = \rho \frac{l}{S}$.
coulomb | F = k*q_1*q_2/r**2 | Ra xa gấp đôi thì lực giảm còn mấy phần? | Định luật Coulomb: $F = k \frac{|q_1 q_2|}{r^2}$.
efield | F = q*E | Điện trường mạnh hơn thì lực lên điện tích lớn hơn hay nhỏ hơn? | $\vec{F} = q \vec{E}$, nên $E = \frac{F}{q}$.
efield_u | U = E*d | Hai bản xa nhau hơn mà cùng hiệu điện thế thì điện trường mạnh lên hay yếu đi? | Điện trường đều: $U = E d$.
capacitor | Q = C*U ; q = C*U | Tụ tích được nhiều điện tích hơn khi điện dung, hiệu điện thế lớn hay nhỏ? | Điện tích của tụ: $Q = C U$.
capacitor_w | W = C*U**2/2 | Khi tụ đang nạp, hiệu điện thế tăng dần từ 0. Giá trị trung bình của nó trong lúc nạp là bao nhiêu? | Năng lượng tụ điện: $W = \frac{1}{2} C U^2$.
pendulum | T = 2*pi*sqrt(l/g) | Dây dài hơn thì con lắc đong đưa chậm hơn hay nhanh hơn? Khi đó $T$ tăng hay giảm? | Con lắc đơn dao động nhỏ: $T = 2\pi \sqrt{\frac{l}{g}}$.
spring_T | T = 2*pi*sqrt(m/k) | Vật nặng hơn thì dao động ì ạch hơn hay nhanh hơn? Lò xo cứng hơn thì sao? | Con lắc lò xo: $T = 2\pi \sqrt{\frac{m}{k}}$.
spring_w | omega = sqrt(k/m) | Lò xo cứng hơn thì tần số góc tăng hay giảm? | $\omega = \sqrt{\frac{k}{m}}$.
pendulum_w | omega = sqrt(g/l) | Dây dài hơn thì tần số góc tăng hay giảm? | $\omega = \sqrt{\frac{g}{l}}$.
omega_T | omega = 2*pi/T | Một chu kì ứng với góc $2\pi$. Chu kì ngắn thì quay nhanh hay chậm? | $\omega = \frac{2\pi}{T} = 2\pi f$.
omega_f | omega = 2*pi*f | Tần số tăng gấp đôi thì tần số góc đổi thế nào? | $\omega = 2\pi f$.
freq | f = 1/T | Chu kì là thời gian một dao động, tần số là số dao động trong một giây. Hai số này liên hệ thế nào? | $f = \frac{1}{T}$.
osc_vmax | v_max = omega*A | Biên độ lớn hơn, dao động nhanh hơn thì tốc độ qua vị trí cân bằng thế nào? | $v_{max} = \omega A$.
osc_amax | a_max = omega**2*A | Lấy đạo hàm vận tốc thêm một lần nữa thì $\omega$ xuất hiện mấy lần? | $a_{max} = \omega^2 A$.
osc_energy | W = k*A**2/2 | Cơ năng phụ thuộc biên độ bậc một hay bậc hai? | Cơ năng con lắc lò xo: $W = \frac{1}{2} k A^2$.
wave | lamda = v*T | Trong một chu kì, sóng truyền đi được một đoạn bằng bao nhiêu? | Bước sóng: $\lambda = v T = \frac{v}{f}$.
wave_f | lamda = v/f | Cùng tốc độ truyền, tần số lớn hơn thì các đỉnh sóng gần nhau hay xa nhau hơn? | Bước sóng: $\lambda = \frac{v}{f}$.
young | i = lamda*D/a | Màn đặt xa hơn thì vân rộng ra hay hẹp lại? Hai khe gần nhau hơn thì sao? | Khoảng vân: $i = \frac{\lambda D}{a}$.
inductor | Z_L = omega*L | Tần số cao thì cuộn cảm cản dòng nhiều hơn hay ít hơn? | Cảm kháng: $Z_L = \omega L$.
capacitive | Z_C = 1/(omega*C) | Dòng một chiều ($\omega = 0$) có qua được tụ không? Công thức của em cho $Z_C$ bằng bao nhiêu khi đó? | Dung kháng: $Z_C = \frac{1}{\omega C}$.
impedance | Z = sqrt(R**2 + (Z_L - Z_C)**2) | Hiệu điện thế trên $L$ và trên $C$ cùng pha hay ngược pha? Vậy chúng cộng hay trừ nhau? | Tổng trở: $Z = \sqrt{R^2 + (Z_L - Z_C)^2}$.
magnetic_force | F = B*I*l ; F = B*I*l*sin(alpha) ; F = B*I*L | Dây dài hơn, dòng lớn hơn thì lực từ tăng hay giảm? | Lực từ: $F = B I l \sin\alpha$.
flux | Phi = B*S ; Phi = N*B*S | Từ thông đếm số đường sức xuyên qua diện tích. Diện tích lớn hơn thì từ thông thế nào? | Từ thông: $\Phi = B S \cos\alpha$.
heat | Q = m*c*D_t ; Q = m*c*D_T | Đun nhiều nước hơn, nóng thêm nhiều độ hơn thì cần nhiệt nhiều hơn hay ít hơn? | Nhiệt lượng: $Q = m c \Delta t$.
latent | Q = lamda*m ; Q = L*m | Nước đá nhiều gấp đôi thì nhiệt để tan hết gấp mấy lần? | Nhiệt nóng chảy: $Q = \lambda m$; nhiệt hóa hơi: $Q = L m$.
ideal_gas | p*V = n*R*T | Nén khí ở nhiệt độ không đổi thì áp suất tăng hay giảm? | Phương trình trạng thái khí lí tưởng: $p V = n R T$.
boyle | p_1*V_1 = p_2*V_2 | Thể tích giảm một nửa thì áp suất đổi thế nào khi nhiệt độ không đổi? | Quá trình đẳng nhiệt: $p_1 V_1 = p_2 V_2$.
series | R = R_1 + R_2 | Hai điện trở nối tiếp thì dòng điện phải đi qua lần lượt cả hai. Khi đó dòng điện bị cản nhiều hơn hay ít hơn so với chỉ một điện trở? | Nối tiếp: $R = R_1 + R_2$, dòng điện như nhau, hiệu điện thế chia theo điện trở.
parallel | 1/R = 1/R_1 + 1/R_2 | Mắc song song là mở thêm một đường cho dòng điện. Vậy điện trở tương đương lớn hơn hay nhỏ hơn điện trở nhỏ nhất trong mạch? | Song song: $\frac{1}{R} = \frac{1}{R_1} + \frac{1}{R_2}$, hiệu điện thế như nhau, dòng điện chia ra các nhánh.
clapeyron | p_1*V_1/T_1 = p_2*V_2/T_2 | Với một lượng khí không đổi, đại lượng nào ghép từ $p$, $V$, $T$ giữ nguyên giữa hai trạng thái? | Phương trình trạng thái: $\frac{p_1 V_1}{T_1} = \frac{p_2 V_2}{T_2}$, với $T$ tính bằng kelvin.
charles | V_1/T_1 = V_2/T_2 | Nung nóng khí ở áp suất không đổi thì thể tích tăng hay giảm? | Quá trình đẳng áp: $\frac{V_1}{T_1} = \frac{V_2}{T_2}$, với $T$ tính bằng kelvin.
gay | p_1/T_1 = p_2/T_2 | Bình kín bị nung nóng thì áp suất tăng hay giảm? | Quá trình đẳng tích: $\frac{p_1}{T_1} = \frac{p_2}{T_2}$, với $T$ tính bằng kelvin.
kelvin | T = t + 273 ; T = t + 546/2 | Nước đá tan ở 0 °C. Theo thang Kelvin con số đó là bao nhiêu, lớn hơn hay nhỏ hơn? | $T(K) = t(°C) + 273$.
mass_energy | E = m*c**2 | Đơn vị J bằng kg·m²/s². Vế phải của em có cho đơn vị đó không? | $E = m c^2$.
photon | eps = h*c/lamda ; epsilon = h*c/lamda ; E = h*c/lamda | Ánh sáng tím có bước sóng ngắn hơn ánh sáng đỏ. Phôtôn nào mang nhiều năng lượng hơn? | Năng lượng phôtôn: $\varepsilon = h f = \frac{h c}{\lambda}$.
photon_f | epsilon = h*f ; E = h*f | Tần số lớn hơn thì năng lượng phôtôn lớn hơn hay nhỏ hơn? | $\varepsilon = h f$.
half_life | N = N_0*2**(-t/T) | Sau đúng một chu kì bán rã còn lại mấy phần? Thay $t = T$ vào công thức của em xem? | Định luật phóng xạ: $N = N_0 \cdot 2^{-t/T}$.
lens | 1/f = 1/d + 1/d_p | Vật ở rất xa thì ảnh nằm ở đâu? Công thức của em có cho ảnh ở tiêu điểm không? | Công thức thấu kính: $\frac{1}{f} = \frac{1}{d} + \frac{1}{d'}$.
"""
_CHEMISTRY = r"""
mol_mass | m = n*M | Mỗi mol chất nặng $M$ gam. Có $m$ gam thì em lấy gì chia cho gì để ra số mol? | $n = \frac{m}{M}$, nên $m = n \cdot M$.
conc_mol | n = C_M*V ; n = C*V | Nồng độ mol cho biết một lít dung dịch chứa bao nhiêu mol. Có nhiều lít hơn thì số mol tăng hay giảm? | $C_M = \frac{n}{V}$, với $V$ tính bằng lít, nên $n = C_M \cdot V$.
"""
_BIOLOGY = r"""
dna_N | N = 2*A + 2*G ; N = 2*T + 2*X | Mỗi nuclêôtit loại $A$ trên mạch này ghép với loại nào ở mạch kia? Vậy khi đếm cả gen, mỗi loại được tính mấy lần? | Nguyên tắc bổ sung: $A = T$, $G = X$, nên $N = 2A + 2G$.
dna_H | H = 2*A + 3*G ; H = 2*T + 3*X | Cặp $A - T$ có mấy liên kết hydrogen, cặp $G - X$ có mấy? | $H = 2A + 3G$: cặp $A - T$ có 2 liên kết, cặp $G - X$ có 3 liên kết.
dna_L | L = N*34/20 ; L = N*17/100 | Gen có hai mạch. Chiều dài gen tính theo số cặp hay tổng số nuclêôtit? | $L = \frac{N}{2} \cdot 3{,}4$ Å.
dna_M | M = 300*N | Mỗi nuclêôtit nặng trung bình bao nhiêu đvC? | $M = 300 N$ (đvC).
dna_C | C = N/20 | Một chu kì xoắn có 10 cặp, tức bao nhiêu nuclêôtit? | Số chu kì xoắn: $C = \frac{N}{20}$.
hardy_sum | p + q = 1 | Chỉ có hai alen thì tổng tần số của chúng bằng bao nhiêu? | $p + q = 1$; quần thể cân bằng: $p^2 AA : 2pq Aa : q^2 aa$.
"""
_MATH = r"""
circle_area | S = pi*r**2 ; S = 4*pi*r**2 ; S = pi*R**2 ; S = 4*pi*R**2 ; S = 2*pi*r**2 ; S = 3*pi*r**2 | Bán kính tăng gấp đôi thì diện tích tăng gấp mấy? | Hình tròn: $S = \pi r^2$; mặt cầu: $S = 4\pi r^2$.
cylinder | V = pi*r**2*h ; V = pi*r**2*h/3 | Đổ đầy nước từ nón sang trụ cùng đáy, cùng chiều cao cần mấy lần? | Khối trụ: $V = \pi r^2 h$; khối nón: $V = \frac{1}{3}\pi r^2 h$.
sphere | V = 4*pi*r**3/3 ; V = 4*pi*R**3/3 | Thể tích đo bằng đơn vị khối. Vế phải của em có bậc mấy theo bán kính? | Khối cầu: $V = \frac{4}{3}\pi R^3$.
prism | V = S*h ; V = S*h/3 ; V = B*h ; V = B*h/3 | Khối của em là lăng trụ hay khối chóp? Hai khối cùng đáy, cùng chiều cao hơn kém nhau mấy lần? | Lăng trụ: $V = S h$; khối chóp: $V = \frac{1}{3} S h$.
"""


def _load(block: str, subject: str) -> Dict[FrozenSet[str], List[Formula]]:
    out: Dict[FrozenSet[str], List[Formula]] = {}
    for row in block.strip().splitlines():
        fid, forms, ask, theory = (x.strip() for x in row.split(" | ", 3))
        by: Dict[FrozenSet[str], List[Tuple[str, Any]]] = {}
        for f in forms.split(" ; "):
            left, right = f.split(" = ")
            e = parse(left, "PHYSICS") - parse(right, "PHYSICS")
            by.setdefault(frozenset(str(v) for v in e.free_symbols), []).append((left, e))
        for names, fs in by.items():
            out.setdefault(names, []).append(Formula(fid, tuple(fs), ask, theory))
    return out


BANK = {"PHYS": _load(_PHYSICS, "PHYSICS"), "CHEM": _load(_CHEMISTRY, "CHEMISTRY"), "BIOL": _load(_BIOLOGY, "BIOLOGY"), "MATH": _load(_MATH, "MATH")}
BY_ID: Dict[str, Formula] = {f.id: f for bank in BANK.values() for fs in bank.values() for f in fs}
_ALIAS = {"F_dh": "F", "F_ht": "F", "a_ht": "a", "a_n": "a", "F_hl": "F", "D_l": "x", "W_dh": "W", "P_hp": "P", "F_mst": "F_ms", "F_dien": "F", "E_k": "W_d"}
_RNG = random.Random(7)
_POINTS = [{} for _ in range(3)]


def _value(name: str, k: int) -> float:
    return _POINTS[k].setdefault(name, _RNG.uniform(1.1, 3.9))


def same(a: Any, b: Any) -> Optional[bool]:
    """Hai biểu thức bằng nhau với mọi giá trị? So bằng ba bộ số dương ngẫu nhiên: nhanh và không treo như rút gọn kí hiệu."""
    names = sorted(a.free_symbols | b.free_symbols, key=str)
    for k in range(3):
        sub = {v: _value(str(v), k) for v in names}
        try:
            va, vb = complex(a.evalf(subs=sub)), complex(b.evalf(subs=sub))
        except (TypeError, ValueError):
            return None
        if va != va or vb != vb:
            return None
        if abs(va - vb) > 1e-7 * max(1.0, abs(va), abs(vb)):
            return False
    return True


def same_equation(e1: Any, e2: Any) -> Optional[bool]:
    """Hai phương trình e1 = 0, e2 = 0 cùng nghiệm: chọn ẩn chung, thay nghiệm của phương trình này vào phương trình kia."""
    for v in sorted(e1.free_symbols & e2.free_symbols, key=str):
        others = sorted((e1.free_symbols | e2.free_symbols) - {v}, key=str)
        try:
            ok = None
            for k in range(2):
                sub = {w: _value(str(w), k) for w in others}
                roots = [r for r in sp.solve(e1.subs(sub), v) if r.is_real and r > 0]
                if not roots:
                    ok = None
                    break
                f = e2.subs(sub)
                scale = max(1.0, *(abs(complex(t.subs(v, roots[0]).evalf())) for t in sp.Add.make_args(sp.expand(f))))
                ok = abs(complex(f.subs(v, roots[0]).evalf())) < 1e-6 * scale
                if not ok:
                    break
            if ok is not None:
                return ok
        except (TypeError, ValueError, NotImplementedError):
            continue
    return None


def lookup(eq: Any, subject: str) -> Tuple[Optional[bool], Optional[Formula]]:
    """(đúng/sai/không biết, dòng công thức) cho phương trình eq = 0 theo bộ kí hiệu."""
    bank = BANK.get(subject[:4])
    if not bank:
        return None, None
    ren = {v: sp.Symbol(_ALIAS[str(v)]) for v in eq.free_symbols if str(v) in _ALIAS}
    for e in ((eq, eq.subs(ren)) if ren else (eq,)):
        rows = bank.get(frozenset(str(v) for v in e.free_symbols))
        if not rows:
            continue
        verdicts = [same_equation(f, e) for row in rows for _, f in row.forms]
        if any(v is True for v in verdicts):
            return True, next(row for row in rows if any(same_equation(f, e) for _, f in row.forms))
        if all(v is False for v in verdicts):
            return False, rows[0]
    return None, None


# ------------------------------------------------------------------ đại lượng → các thứ nguyên được phép
_u = lambda *names: tuple(UNITS[n][1] for n in names)
_ACC: Dim = (0, 1, -2, 0, 0, 0)
_VEL: Dim = (0, 1, -1, 0, 0, 0)
DIMS: Dict[str, Tuple[Dim, ...]] = {
    "a": (_ACC, *_u("m")), "g": (_ACC,), "v": (_VEL,), "F": _u("N"), "N": (*_u("N"), NODIM), "P": _u("N", "W"), "p": (*_u("Pa"), (1, 1, -1, 0, 0, 0)), "W": _u("J"), "A": (*_u("J", "m"), (0, 0, 0, 0, 0, 0)),
    "Q": _u("J", "C"), "q": _u("C"), "U": (*_u("V"), *_u("J")), "I": _u("A"), "R": _u("Ω", "m"), "r": _u("Ω", "m"), "Z": _u("Ω"), "T": _u("s", "K", "N"), "f": _u("Hz", "m"), "m": _u("g"),
    "s": _u("m"), "h": _u("m"), "l": _u("m"), "d": _u("m"), "lamda": (*_u("m"), (0, 0, -1, 0, 0, 0)), "B": _u("T"), "Phi": _u("Wb"), "omega": ((0, 0, -1, 0, 0, 0),), "t": _u("s"),
}
UNIT_NAME = {"a": "m/s²", "g": "m/s²", "v": "m/s", "F": "N", "P": "N (trọng lượng) hoặc W (công suất)", "p": "Pa (áp suất) hoặc kg·m/s (động lượng)", "W": "J", "A": "J (công) hoặc m, cm (biên độ)", "Q": "J (nhiệt lượng) hoặc C (điện tích)",
             "q": "C", "U": "V", "I": "A", "R": "Ω", "r": "Ω hoặc m", "Z": "Ω", "T": "s (chu kì) hoặc K (nhiệt độ)", "f": "Hz", "m": "kg", "s": "m", "h": "m", "l": "m", "d": "m", "lamda": "m", "B": "T", "Phi": "Wb", "omega": "rad/s", "t": "s", "N": "N"}
