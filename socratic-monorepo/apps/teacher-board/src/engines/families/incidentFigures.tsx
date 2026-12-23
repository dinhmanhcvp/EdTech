import React from 'react';

/**
 * Hình cắt lớp động của từng sự cố: bên trái là cách làm gây tai nạn, bên phải là cách làm đúng, cùng một tỉ lệ để so được ngay bằng mắt.
 * Cho thấy phần KHÔNG nhìn thấy trong cảnh 3D (acid đặc chìm dưới lớp nước sôi, hơi cồn bò tới ngọn lửa, dòng điện đi qua tim…).
 */
const INK = '#1D1B16';
const RED = '#C4261A';
const GREEN = '#1F7A4D';
const A = (p: {n: string; v: string; d: number; b?: number; k?: string}) => <animate attributeName={p.n} values={p.v} dur={`${p.d}s`} begin={`${p.b ?? 0}s`} repeatCount="indefinite" keyTimes={p.k} />;
const T = ({x, y, s, c = INK, a = 'middle', z = 9}: {x: number; y: number; s: string; c?: string; a?: 'start' | 'middle' | 'end'; z?: number}) => (
  <text x={x} y={y} fontSize={z} fill={c} textAnchor={a} fontWeight={600}>
    {s}
  </text>
);
const Beaker = ({x, children}: {x: number; children?: React.ReactNode}) => (
  <g>
    {children}
    <path d={`M${x} 32 V92 Q${x} 98 ${x + 6} 98 H${x + 64} Q${x + 70} 98 ${x + 70} 92 V32`} fill="none" stroke={INK} strokeWidth={1.6} />
  </g>
);
/** giọt / bọt chạy dọc một đường */
const Fly = ({d, r = 2.4, c, s, b = 0}: {d: string; r?: number; c: string; s: number; b?: number}) => (
  <circle r={r} fill={c}>
    <animateMotion path={d} dur={`${s}s`} begin={`${b}s`} repeatCount="indefinite" />
    <A n="opacity" v="0;1;1;0" d={s} b={b} />
  </circle>
);
const Flame = ({x, y, k = 1}: {x: number; y: number; k?: number}) => (
  <g transform={`translate(${x} ${y}) scale(${k})`}>
    <path d="M0 0 C-9 -6 -5 -15 0 -26 C6 -15 9 -6 0 0Z" fill="#F08A24">
      <animate attributeName="d" values="M0 0 C-9 -6 -5 -15 0 -26 C6 -15 9 -6 0 0Z;M0 0 C-8 -7 -7 -14 3 -28 C5 -16 9 -7 0 0Z;M0 0 C-9 -6 -5 -15 0 -26 C6 -15 9 -6 0 0Z" dur=".5s" repeatCount="indefinite" />
    </path>
    <path d="M0 0 C-4 -4 -2 -9 0 -14 C3 -9 4 -4 0 0Z" fill="#FFE08A" />
  </g>
);
const Tube = ({x, y, fill, h, rot = 0, children}: {x: number; y: number; fill: string; h: number; rot?: number; children?: React.ReactNode}) => (
  <g transform={`translate(${x} ${y}) rotate(${rot})`}>
    <path d={`M-9 ${-h} V-9 A9 9 0 0 0 9 -9 V${-h}Z`} fill={fill} opacity={0.75} />
    {children}
    <path d="M-10 -62 H-9 V-9 A9 9 0 0 0 9 -9 V-62 H10" fill="none" stroke={INK} strokeWidth={1.5} />
  </g>
);
const Eye = ({x, shield, hurt}: {x: number; shield?: boolean; hurt?: boolean}) => (
  <g>
    <circle cx={x} cy={62} r={27} fill="#fff" stroke={INK} strokeWidth={1.5} />
    <path d={`M${x - 24} 50 Q${x - 38} 62 ${x - 24} 74`} fill={hurt ? '#F3B0A6' : '#DCEEF6'} stroke={INK} strokeWidth={1.4}>
      {hurt && <A n="fill" v="#DCEEF6;#F3B0A6;#D9483A;#D9483A" d={3} />}
    </path>
    <circle cx={x - 20} cy={62} r={8} fill="#6B4A2B" />
    <circle cx={x - 23} cy={62} r={3.6} fill={INK} />
    {shield && <path d={`M${x - 52} 34 V90`} stroke="#2459C9" strokeWidth={5} opacity={0.65} strokeLinecap="round" />}
  </g>
);

const FIG: Record<string, () => [React.ReactNode, React.ReactNode, string, string]> = {
  'acid-into-water': () => [
    <Beaker key="a" x={35}>
      <rect x={36} y={66} width={68} height={31} fill="#D9A441" opacity={0.75} />
      <rect x={36} y={56} width={68} height={10} fill="#9CCBE6">
        <A n="fill" v="#9CCBE6;#F2B8A8;#EE6A4D;#9CCBE6" d={2.4} />
      </rect>
      {[48, 62, 76, 90].map((x, i) => <Fly key={x} d={`M${x} 58 Q${x + (i - 1.5) * 14} ${2 - i} ${x + (i - 1.5) * 26} 40`} c="#D9831F" s={1.2} b={i * 0.28} />)}
      <T x={70} y={84} s="acid đặc" z={9} />
      <T x={70} y={64} s="nước sôi" z={8.5} c={INK} />
    </Beaker>,
    <Beaker key="b" x={185}>
      <rect x={186} y={50} width={68} height={47} fill="#9CCBE6" opacity={0.85} />
      {[210, 220, 231].map((x, i) => <Fly key={x} d={`M${x} 30 V52 Q${x - 12} 74 ${x + (i - 1) * 18} 92`} c="#D9831F" s={2.2} b={i * 0.6} r={3} />)}
      <T x={220} y={112 - 26} s="nóng lan đều" z={9} />
    </Beaker>,
    'Nước vào acid đặc',
    'Acid vào nước, khuấy',
  ],
  eye: () => [
    <g key="a"><Eye x={92} hurt />{[50, 60, 70].map((y, i) => <Fly key={y} d={`M18 ${y - 8} L66 ${58 + i * 4}`} c="#C9921E" s={1.1} b={i * 0.3} r={3} />)}</g>,
    <g key="b"><Eye x={244} shield />{[46, 58, 72].map((y, i) => <Fly key={y} d={`M166 ${y - 6} L189 ${y} L188 92`} c="#C9921E" s={1.8} b={i * 0.4} r={3} />)}</g>,
    'Không kính: trúng giác mạc',
    'Kính chặn giọt bắn',
  ],
  sodium: () => [
    <g key="a"><path d="M20 70 H122 V98 H20Z" fill="#9CCBE6" /><circle cx={70} cy={64} r={15} fill="#C9CDD3" stroke={INK} />{[44, 58, 82, 96].map((x, i) => <Fly key={x} d={`M70 62 L${x + (x - 70)} ${18 + (i % 2) * 14}`} c="#F08A24" s={0.8} b={i * 0.2} r={3.4} />)}<Flame x={70} y={52} k={1.3} /></g>,
    <g key="b"><path d="M168 70 H272 V98 H168Z" fill="#9CCBE6" /><circle r={4} fill="#C9CDD3" stroke={INK}><animateMotion path="M185 67 H255 H185" dur="4s" repeatCount="indefinite" /></circle><T x={220} y={52} s="cỡ hạt đậu xanh" z={8} /></g>,
    'Mẩu to: H₂ nổ, kiềm văng',
    'Mẩu nhỏ: chạy trên mặt nước',
  ],
  flammable: () => [
    <g key="a"><Tube x={62} y={66} fill="#E8C76A" h={34} />{[0, 1, 2, 3].map((i) => <Fly key={i} d="M64 2 Q104 6 100 40 Q96 74 70 84" c="#D98F3A" s={2} b={i * 0.5} r={3.6} />)}<Flame x={62} y={98} /><T x={104} y={30} s="hơi" z={8} a="start" /></g>,
    <g key="b"><path d="M176 58 H262 V94 H176Z" fill="#9CCBE6" /><path d="M175 40 V95 H263 V40" fill="none" stroke={INK} strokeWidth={1.5} /><Tube x={220} y={88} fill="#E8C76A" h={30} /><T x={196} y={76} s="60 °C" z={8} /><T x={219} y={108} s="nước nóng, đã tắt lửa" z={8.5} /></g>,
    'Hơi bén lửa trần',
    'Đun cách thủy',
  ],
  fill: () => [
    <g key="a"><Tube x={70} y={98} fill="#8FC7E8" h={62} />{[0, 1, 2].map((i) => <Fly key={i} d="M80 36 Q92 50 90 98" c="#3F90C4" s={1.3} b={i * 0.4} r={3} />)}</g>,
    <g key="b"><Tube x={220} y={98} fill="#8FC7E8" h={24} /><path d="M206 74 H240" stroke={GREEN} strokeDasharray="3 2" /><T x={244} y={77} s="1/3" c={GREEN} a="start" /></g>,
    'Đầy miệng: tràn ra tay',
    'Chỉ tới 1/3 ống',
  ],
  boil: () => [
    <g key="a"><Tube x={74} y={78} fill="#8FC7E8" h={34} rot={8}><circle cx={0} cy={-10} fill="#fff" opacity={0.9}><A n="r" v="1;8;8" d={1.4} /><A n="cy" v="-10;-28;-60" d={1.4} /></circle></Tube>{[0, 1, 2, 3].map((i) => <Fly key={i} d={`M82 16 Q${98 + i * 9} ${-6 + i * 3} ${118 + i * 6} 46`} c="#3F90C4" s={1.4} b={0.7 + i * 0.1} r={3} />)}<Flame x={74} y={104} k={0.9} /></g>,
    <g key="b"><g><animateTransform attributeName="transform" type="translate" values="-9 0;9 0;-9 0" dur="1.6s" repeatCount="indefinite" /><Tube x={220} y={78} fill="#8FC7E8" h={22} rot={14}>{[-4, 0, 4].map((x, i) => <circle key={x} cx={x} r={1.5} fill="#fff"><A n="cy" v="-6;-20" d={0.9} b={i * 0.3} /></circle>)}</Tube></g><Flame x={220} y={104} k={0.9} /><T x={160} y={60} s="lắc đều" z={8} a="start" /></g>,
    'Đứng yên: bọt lớn phụt ra',
    'Hơ đều, lắc nhẹ',
  ],
  skin: () => {
    const skin = (x: number, deep: number, c: string) => (
      <g>
        <rect x={x} y={52} width={100} height={12} fill="#F0C9A8" /><rect x={x} y={64} width={100} height={18} fill="#E39A86" /><rect x={x} y={82} width={100} height={16} fill="#F4D98B" />
        <path d={`M${x + 28} 52 Q${x + 50} 52 ${x + 72} 52Z`} fill={c} opacity={0.85}>
          <animate attributeName="d" values={`M${x + 28} 52 Q${x + 50} 52 ${x + 72} 52Z;M${x + 28} 52 Q${x + 50} ${52 + deep * 2} ${x + 72} 52Z;M${x + 28} 52 Q${x + 50} ${52 + deep * 2} ${x + 72} 52Z`} dur="3.5s" repeatCount="indefinite" />
        </path>
        <T x={x - 3} y={61} s="biểu bì" z={8} a="end" />
        <T x={x - 3} y={76} s="hạ bì" z={8} a="end" />
      </g>
    );
    return [<g key="a">{skin(34, 42, '#7A2A1C')}<Fly d="M84 12 V50" c="#C9921E" s={0.9} r={4} /></g>, <g key="b">{skin(184, 8, '#D88A70')}{[0, 1, 2, 3].map((i) => <Fly key={i} d={`M${206 + i * 18} 8 V50 H${270 + i * 5}`} c="#3F90C4" s={0.9} b={i * 0.2} r={3} />)}</g>, 'Để lâu: ăn sâu qua hạ bì', 'Rửa nước ngay, ≥ 15 phút'];
  },
  body: () => {
    const man = (x: number) => <path d={`M${x} 22 a8 8 0 1 0 .1 0 M${x} 38 V68 M${x} 44 L${x - 24} 52 M${x} 44 L${x + 18} 60 M${x} 68 L${x - 9} 98 M${x} 68 L${x + 9} 98`} fill="none" stroke={INK} strokeWidth={5} strokeLinecap="round" />;
    return [
      <g key="a"><rect x={18} y={40} width={24} height={44} rx={3} fill="#5B6A8C" />{man(76)}<path d="M80 48 q4 -5 7 0 q0 5 -7 9 q-7 -4 -7 -9 q3 -5 7 0" fill={RED}><A n="opacity" v="1;.25;1;.6;1" d={0.35} /></path>{[0, 1, 2].map((i) => <Fly key={i} d="M44 52 L76 44 V68 L67 98" c="#F2C230" s={0.9} b={i * 0.3} r={3.4} />)}<T x={124} y={46} s="30 mA" c={RED} z={8} /><T x={124} y={56} s="qua tim" c={RED} z={7} /></g>,
      <g key="b"><rect x={168} y={40} width={24} height={44} rx={3} fill="#5B6A8C" />{man(236)}<path d="M180 84 V100 H150" fill="none" stroke={GREEN} strokeWidth={2.4} />{[0, 1, 2].map((i) => <Fly key={i} d="M180 62 V100 H150" c="#F2C230" s={0.8} b={i * 0.27} r={3.4} />)}<T x={200} y={98} s="dây PE" c={GREEN} z={8} a="start" /></g>,
      'Vỏ hở điện: dòng qua người',
      'Nối đất: dòng xuống đất, RCD ngắt',
    ];
  },
  wire: () => {
    const w = (x: number, hot: boolean) => (
      <g>
        <circle cx={x} cy={60} r={30} fill="#C9554A" stroke={INK}>{hot && <A n="fill" v="#C9554A;#6B2A20;#2B2422;#2B2422" d={3.2} />}</circle>
        <circle cx={x} cy={60} r={17} fill="#D08A4A" stroke={INK}>{hot && <A n="fill" v="#D08A4A;#FF6A1F;#FFD27A;#FFD27A" d={3.2} />}</circle>
        {hot && [0, 1, 2].map((i) => <Fly key={i} d={`M${x - 16 + i * 16} 32 Q${x - 10 + i * 16} 16 ${x - 18 + i * 18} 2`} c="#77787D" s={1.5} b={1 + i * 0.3} r={4} />)}
      </g>
    );
    return [<g key="a">{w(74, true)}<T x={116} y={92} s="I ≫ I đm" c={RED} z={8} /></g>, <g key="b">{w(222, false)}<T x={262} y={92} s="I ≤ I đm" c={GREEN} z={8} /></g>, 'Quá dòng: cách điện cháy', 'Đúng định mức, có cầu chì'];
  },
  short: () => [
    <g key="a"><path d="M20 34 H124 M20 86 H124" stroke="#8C5A2B" strokeWidth={4} /><path d="M72 34 V86" stroke={RED} strokeWidth={5}><A n="stroke" v="#C4261A;#FFD27A;#C4261A" d={0.3} /></path>{[0, 1, 2, 3, 4, 5].map((i) => <Fly key={i} d="M20 34 H72 V86 H20" c="#F2C230" s={0.55} b={i * 0.09} r={3} />)}<T x={104} y={64} s="không tải" c={RED} z={8} /></g>,
    <g key="b"><path d="M168 34 H252 V86 H168" fill="none" stroke="#8C5A2B" strokeWidth={4} /><rect x={240} y={46} width={24} height={28} rx={3} fill="#fff" stroke={INK} /><T x={252} y={63} s="tải" z={8} />{[0, 1].map((i) => <Fly key={i} d="M168 34 H252 V86 H168" c="#F2C230" s={2.6} b={i * 1.3} r={3} />)}<rect x={186} y={27} width={18} height={14} rx={2} fill={GREEN} /><T x={195} y={22} s="aptomat" z={7} c={GREEN} /></g>,
    'Hai dây chạm nhau',
    'Dòng đi qua tải',
  ],
  crack: () => [
    <g key="a"><rect x={20} y={44} width={104} height={34} fill="#AEB4BC" stroke={INK} /><path d="M72 44 L72 48" stroke={INK} strokeWidth={2.4} fill="none"><animate attributeName="d" values="M72 44 L72 48;M72 44 L70 54 L74 62;M72 44 L70 54 L74 64 L69 78;M72 44 L70 54 L74 64 L69 78" dur="3s" repeatCount="indefinite" /></path><path d="M16 61 H4 M128 61 H140" stroke={RED} strokeWidth={3} /></g>,
    <g key="b"><rect x={168} y={44} width={104} height={34} fill="#AEB4BC" stroke={INK} /><circle cx={220} cy={50} r={9} fill="none" stroke={GREEN} strokeWidth={2.4} /><path d="M227 57 L236 68" stroke={GREEN} strokeWidth={3} /><path d="M220 44 V48" stroke={INK} strokeWidth={2} /></g>,
    'Tải quá lớn: nứt, gãy đột ngột',
    'Soi định kì, giữ tải thấp',
  ],
};
export const FIG_OF: Record<string, keyof typeof FIG> = {
  'acid-into-water': 'acid-into-water', 'no-goggles': 'eye', 'sodium-excess': 'sodium', 'alkali-explosion': 'sodium', 'flammable-heat': 'flammable', overflow: 'fill', 'boil-over': 'boil',
  'spill-acid': 'skin', 'spill-base': 'skin', 'spill-hot': 'skin', 'spill-generic': 'skin', 'electric-short': 'short', 'inverter-burn': 'short', 'electric-frame': 'body', 'electric-over': 'wire', 'coil-burn': 'wire',
  'turbine-overheat': 'crack', 'gear-shear': 'crack', 'fatigue-fracture': 'crack',
};

export const IncidentFigure: React.FC<{id: string}> = ({id}) => {
  const f = FIG[FIG_OF[id]]?.();
  if (!f) return null;
  return (
    <svg viewBox="0 0 300 128" role="img" aria-label={`${f[2]}. Đúng: ${f[3]}`} data-testid="incident-figure" className="w-full rounded-xl border border-[#1D1B16]/15 bg-white">
      <rect x={150} y={0} width={150} height={128} fill={GREEN} opacity={0.07} />
      <rect x={0} y={0} width={150} height={128} fill={RED} opacity={0.06} />
      {f[0]}
      {f[1]}
      <T x={75} y={122} s={`✗ ${f[2]}`} c={RED} z={9.4} />
      <T x={225} y={122} s={`✓ ${f[3]}`} c={GREEN} z={9.4} />
    </svg>
  );
};
