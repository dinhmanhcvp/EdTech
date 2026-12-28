/** Bộ đề hình cuối, phân bố theo đề thi thật: chữ máy nghe + dữ kiện phần cho và bước dựng trước câu hỏi. y: không gian, z: phẳng. */

const PAR = ['par AB CD', 'par AD BC', 'eq AB CD', 'eq AD BC', 'conv A B C D'];
const RECT = [...PAR, 'perp AB AD'];
const SQ = [...RECT, 'eq AB AD'];
const RHOM = [...PAR, 'eq AB AD'];
const PRISM = ["par AA' BB'", "par AA' CC'", "eq AA' BB'", "eq AA' CC'"];
const BOX = [...PAR, "par AA' BB'", "par AA' CC'", "par AA' DD'", "eq AA' BB'", "eq AA' CC'", "eq AA' DD'"];
const CUBOID = [...BOX, 'perp AB AD', "perp AA' (ABCD)"];
const CUBE = [...CUBOID, 'eq AB AD', "eq AA' AB"];
const EQUI = ['eq AB BC', 'eq AB CA'];
const SREG3 = [...EQUI, 'eq SA SB', 'eq SA SC'];
const SREG4 = [...SQ, 'eq SA SB', 'eq SA SC', 'eq SA SD'];

export const FRESH4: Record<string, {say: string; facts: string[]}> = {
  // ---------------------------------------------------------------- không gian, trắc nghiệm
  y01: {
    say: 'cho khối chóp S.ABC có SA vuông góc với đáy SA bằng 4 AB bằng 6 BC bằng 10 và CA bằng 8 thể tích của khối chóp đã cho bằng A 32 B 40 C 192 D 24',
    facts: ['perp SA (ABC)', 'eq SA AB 0.66667', 'eq BC AB 1.66667', 'eq CA AB 1.33333'],
  },
  y02: {
    say: 'cho hình chóp S.ABCD có đáy là hình vuông cạnh a SA vuông góc với mặt phẳng ABCD và SA bằng 2a gọi M là trung điểm của SD khoảng cách từ M đến mặt phẳng SAC bằng A a căn 2 chia 4 B a căn 2 chia 2 C a chia 2 D a',
    facts: [...SQ, 'perp SA (ABCD)', 'eq SA AB 2', 'mid M S D'],
  },
  y03: {
    say: 'cho hình chóp S.ABC có đáy ABC là tam giác vuông cân tại B AC bằng 2a SA vuông góc với mặt phẳng đáy và SA bằng a căn 2 góc giữa đường thẳng SB và mặt phẳng đáy bằng A 45 độ B 60 độ C 30 độ D 90 độ',
    facts: ['perp BA BC', 'eq BA BC', 'perp SA (ABC)', 'eq SA AC 0.70711'],
  },
  y04: {
    say: 'cho khối chóp tứ giác đều có cạnh đáy bằng 2a và cạnh bên bằng a căn 6 gọi khối chóp đó là S.ABCD thể tích của nó bằng A 8a mũ 3 chia 3 B 8a mũ 3 C 4a mũ 3 căn 2 chia 3 D 4a mũ 3 chia 3',
    facts: [...SREG4, 'eq SA AB 1.22474'],
  },
  y05: {
    say: 'cho hình chóp S.ABCD có đáy là hình chữ nhật AB bằng a AD bằng a căn 3 tam giác SAB đều và nằm trong mặt phẳng vuông góc với đáy khoảng cách giữa hai đường thẳng BC và SD bằng A a căn 3 chia 2 B a C a căn 3 D 2a',
    facts: [...RECT, 'eq AD AB 1.73205', 'eq SA AB', 'eq SB AB', 'perpp (SAB) (ABCD)'],
  },
  y06: {
    say: "cho khối lăng trụ đứng ABC.A'B'C' có đáy là tam giác đều cạnh 2a và AA' bằng a căn 3 thể tích của khối lăng trụ đã cho bằng A 3a mũ 3 B a mũ 3 C 3a mũ 3 chia 4 D 6a mũ 3",
    facts: [...EQUI, ...PRISM, "perp AA' (ABC)", "eq AA' AB 0.86603"],
  },
  y07: {
    say: "cho khối hộp chữ nhật ABCD.A'B'C'D' có đáy là hình vuông BD bằng 2a góc giữa hai mặt phẳng A'BD và ABCD bằng 60 độ thể tích của khối hộp chữ nhật đã cho bằng A 2a mũ 3 căn 3 B 2a mũ 3 căn 3 chia 3 C 6a mũ 3 căn 3 D 2a mũ 3",
    facts: [...CUBOID, 'eq AB AD', "angpp (A'BD) (ABCD) 60"],
  },
  y08: {
    say: "cho hình lập phương ABCD.A'B'C'D' góc giữa đường thẳng AC' và mặt phẳng ABCD có côsin bằng A căn 6 chia 3 B căn 3 chia 3 C căn 2 chia 2 D 1 phần 2",
    facts: CUBE,
  },
  y09: {
    say: 'cho tứ diện ABCD có tam giác ABC đều cạnh a tam giác DBC cân tại D hai mặt phẳng ABC và DBC vuông góc với nhau gọi M là trung điểm của BC biết DM bằng a chia 2 thể tích tứ diện ABCD bằng A a mũ 3 căn 3 chia 24 B a mũ 3 căn 3 chia 8 C a mũ 3 chia 8 D a mũ 3 căn 3 chia 12',
    facts: [...EQUI, 'eq DB DC', 'perpp (ABC) (DBC)', 'mid M B C', 'eq DM AB 0.5'],
  },
  y10: {
    say: 'cho hình chóp S.ABC đáy là tam giác vuông tại A AB bằng a AC bằng 2a SA vuông góc với đáy và SA bằng 2a khoảng cách từ A đến mặt phẳng SBC bằng A a căn 6 chia 3 B a căn 2 chia 2 C a D 2a chia 3',
    facts: ['perp AB AC', 'eq AC AB 2', 'perp SA (ABC)', 'eq SA AB 2'],
  },
  y11: {
    say: 'cho hình chóp tam giác đều S.ABC có cạnh đáy bằng a cạnh bên bằng a căn 21 chia 6 góc giữa mặt bên và mặt đáy bằng A 45 độ B 30 độ C 60 độ D 90 độ',
    facts: [...SREG3, 'eq SA AB 0.76376'],
  },
  y12: {
    say: 'cho hình chóp S.ABCD đáy là hình thang vuông tại A và B biết AD bằng 2a AB bằng BC bằng a SA vuông góc với đáy và SA bằng 2a thể tích của khối chóp S.BCD bằng A a mũ 3 chia 3 B a mũ 3 C 2a mũ 3 chia 3 D a mũ 3 chia 6',
    facts: ['par AD BC', 'perp AB AD', 'perp BA BC', 'conv A B C D', 'eq BC AB', 'eq AD AB 2', 'perp SA (ABCD)', 'eq SA AB 2'],
  },
  y13: {
    say: "cho lăng trụ ABC.A'B'C' có đáy là tam giác đều cạnh a hình chiếu của A' lên mặt phẳng ABC là trung điểm H của AB góc giữa mặt phẳng ACC'A' và mặt đáy bằng 45 độ thể tích khối lăng trụ bằng A 3a mũ 3 chia 16 B 3a mũ 3 chia 8 C a mũ 3 căn 3 chia 4 D a mũ 3 chia 16",
    facts: [...EQUI, ...PRISM, 'mid H A B', "perp A'H (ABC)", "angpp (ACA') (ABC) 45"],
  },
  y14: {
    say: 'một hình trụ có hai đáy là hai hình tròn tâm O và O phẩy bán kính bằng 2 điểm A thuộc đường tròn đáy tâm O điểm B thuộc đường tròn đáy tâm O phẩy biết AB bằng 4 và chiều cao bằng 2 căn 3 góc giữa đường thẳng AB và trục hình trụ bằng A 30 độ B 45 độ C 60 độ D 90 độ',
    facts: ["perp OO' OA", "perp OO' O'B", "eq OA O'B", "eq AB OA 2", "eq OO' OA 1.73205"],
  },
  y15: {
    say: 'trong không gian với hệ tọa độ Oxyz cho ba điểm M 3 0 0 N 0 4 0 và P 0 0 5 thể tích khối tứ diện OMNP bằng A 10 B 20 C 60 D 30',
    facts: ['perp OM ON', 'perp ON OP', 'perp OP OM', 'eq ON OM 1.33333', 'eq OP OM 1.66667'],
  },

  // ---------------------------------------------------------------- không gian, tự luận
  y16: {
    say: 'cho hình chóp S.ABCD có đáy ABCD là hình vuông cạnh a SA vuông góc với đáy và SA bằng a căn 2 a chứng minh các mặt bên của hình chóp là các tam giác vuông b chứng minh mặt phẳng SAC vuông góc với mặt phẳng SBD c tính góc giữa đường thẳng SC và mặt phẳng SAB',
    facts: [...SQ, 'perp SA (ABCD)', 'eq SA AB 1.41421'],
  },
  y17: {
    say: 'cho hình chóp S.ABC có đáy ABC là tam giác đều cạnh a SA vuông góc với mặt phẳng ABC và SA bằng a gọi I là trung điểm của AB a chứng minh mặt phẳng SIC vuông góc với mặt phẳng SAB b tính khoảng cách từ A đến mặt phẳng SIC c tính góc giữa đường thẳng SC và mặt phẳng SAB',
    facts: [...EQUI, 'perp SA (ABC)', 'eq SA AB', 'mid I A B'],
  },
  y18: {
    say: 'cho hình chóp S.ABCD có đáy là hình thoi cạnh a góc BAD bằng 60 độ SA bằng SB bằng SD bằng a a chứng minh hình chiếu của S trên mặt đáy là trọng tâm tam giác ABD b chứng minh mặt phẳng SAC vuông góc với mặt phẳng ABCD c tính SC',
    facts: [...RHOM, 'ang BAD 60', 'eq SA AB', 'eq SB AB', 'eq SD AB'],
  },
  y19: {
    say: 'cho hình chóp tứ giác đều S.ABCD cạnh đáy bằng a cạnh bên bằng a gọi O là tâm đáy a chứng minh SO vuông góc với mặt phẳng ABCD b gọi M là trung điểm của SC chứng minh mặt phẳng MBD vuông góc với SC c tính số đo góc nhị diện B SC D',
    facts: [...SREG4, 'eq SA AB', 'mid O A C', 'mid O B D'],
  },
  y20: {
    say: 'cho hình chóp S.ABCD có đáy ABCD là hình vuông tam giác SAB đều và nằm trong mặt phẳng vuông góc với đáy gọi H K lần lượt là trung điểm của AB và AD a chứng minh SH vuông góc với mặt phẳng ABCD b chứng minh AC vuông góc với SK c chứng minh CK vuông góc với SD',
    facts: [...SQ, 'eq SA AB', 'eq SB AB', 'perpp (SAB) (ABCD)', 'mid H A B', 'mid K A D'],
  },
  y21: {
    say: 'cho hình chóp S.ABC có SA vuông góc với đáy tam giác ABC cân tại A gọi M là trung điểm của BC kẻ AH vuông góc với SM tại H a chứng minh BC vuông góc với mặt phẳng SAM b chứng minh AH vuông góc với SB',
    facts: ['perp SA (ABC)', 'eq AB AC', 'mid M B C', 'foot H A SM'],
  },
  y22: {
    say: 'cho hình chóp S.ABCD có đáy ABCD là hình bình hành gọi G là trọng tâm của tam giác SAB và E là điểm trên cạnh AD sao cho DE bằng 2EA a chứng minh GE song song với mặt phẳng SCD b tìm giao tuyến của mặt phẳng GCD với mặt phẳng SAB',
    facts: [...PAR, 'cen G S A B', 'on E A D', 'eq DE EA 2'],
  },
  y23: {
    say: 'cho hình chóp S.ABCD có đáy là hình bình hành gọi M N lần lượt là trung điểm của SA và SB điểm P thuộc cạnh BC a chứng minh MN song song với CD b tìm giao tuyến của mặt phẳng MNP với mặt phẳng ABCD c mặt phẳng MNP cắt AD tại Q tứ giác MNPQ là hình gì',
    facts: [...PAR, 'mid M S A', 'mid N S B', 'on P B C'],
  },
  y24: {
    say: 'cho tứ diện ABCD gọi M N lần lượt là trung điểm của AB và AC E là điểm trên cạnh CD với ED bằng 3EC a tìm giao tuyến của mặt phẳng MNE và mặt phẳng BCD b tìm giao điểm F của BD với mặt phẳng MNE c chứng minh EF song song với BC',
    facts: ['mid M A B', 'mid N A C', 'on E C D', 'eq ED EC 3'],
  },
  y25: {
    say: "cho hình lăng trụ đứng ABC.A'B'C' có đáy là tam giác vuông tại A AB bằng a AC bằng a căn 3 mặt bên BCC'B' là hình vuông a tính thể tích khối lăng trụ b chứng minh AB vuông góc với mặt phẳng ACC'A' c tính khoảng cách từ A đến mặt phẳng BCC'B'",
    facts: [...PRISM, "perp AA' (ABC)", 'perp AB AC', 'eq AC AB 1.73205', "eq BB' BC"],
  },
  y26: {
    say: "cho hình lăng trụ tam giác đều ABC.A'B'C' có AB bằng a AA' bằng 2a gọi M N lần lượt là trung điểm của AA' và BC' a chứng minh MN là đoạn vuông góc chung của AA' và BC' b tính thể tích khối chóp M.BCC'B'",
    facts: [...EQUI, ...PRISM, "perp AA' (ABC)", "eq AA' AB 2", "mid M A A'", "mid N B C'"],
  },
  y27: {
    say: "cho hình hộp ABCD.A'B'C'D' gọi M là trung điểm của AB a chứng minh đường thẳng AC' cắt mặt phẳng A'BD tại trọng tâm của tam giác A'BD b chứng minh BC' song song với mặt phẳng A'MD",
    facts: [...BOX, 'mid M A B'],
  },
  y28: {
    say: "cho hình lập phương ABCD.A'B'C'D' cạnh a gọi I là trung điểm của BB' a tính khoảng cách giữa hai đường thẳng AB và B'C b tính góc giữa đường thẳng DI và mặt phẳng ABCD c tính thể tích khối tứ diện IACD'",
    facts: [...CUBE, "mid I B B'"],
  },
  y29: {
    say: 'cho tứ diện ABCD có DA vuông góc với mặt phẳng ABC AB bằng 3 AC bằng 4 BC bằng 5 và AD bằng 4 a tính thể tích tứ diện b tính khoảng cách từ A đến mặt phẳng BCD',
    facts: ['perp DA (ABC)', 'eq AC AB 1.33333', 'eq BC AB 1.66667', 'eq AD AC'],
  },
  y30: {
    say: 'cho hình chóp S.ABCD có đáy là hình chữ nhật AB bằng a BC bằng a căn 2 cạnh bên SA vuông góc với đáy góc giữa mặt phẳng SBC và mặt đáy bằng 30 độ a tính thể tích khối chóp b tính khoảng cách giữa hai đường thẳng AB và SC',
    facts: [...RECT, 'eq BC AB 1.41421', 'perp SA (ABCD)', 'angpp (SBC) (ABCD) 30'],
  },
  y31: {
    say: 'cho hình nón đỉnh S đường tròn đáy tâm O bán kính bằng a đường sinh bằng 2a gọi A B là hai điểm trên đường tròn đáy sao cho AB bằng a căn 2 a tính thể tích khối nón b tính diện tích tam giác SAB c tính góc giữa mặt phẳng SAB và mặt đáy',
    facts: ['perp SO OA', 'perp SO OB', 'eq OA OB', 'eq SA OA 2', 'eq AB OA 1.41421'],
  },
  y32: {
    say: 'trong không gian Oxyz cho tứ diện ABCD có A 1 1 1 B 4 1 1 C 1 4 1 D 1 1 4 gọi G là trọng tâm tam giác BCD a viết phương trình mặt phẳng BCD b chứng minh AG vuông góc với mặt phẳng BCD c tính thể tích tứ diện',
    facts: ['perp AB AC', 'perp AC AD', 'perp AD AB', 'eq AB AC', 'eq AB AD', 'cen G B C D'],
  },

  // ---------------------------------------------------------------- phẳng, đề vào 10
  z01: {
    say: 'cho đường tròn tâm O và điểm M nằm ngoài đường tròn qua M kẻ hai tiếp tuyến MA MB và cát tuyến MCD không đi qua tâm A B là tiếp điểm C nằm giữa M và D a chứng minh tứ giác MAOB nội tiếp b chứng minh MA bình phương bằng MC nhân MD c gọi H là giao điểm của AB và MO chứng minh tứ giác CHOD nội tiếp',
    facts: ['eq OA OB', 'perp MA OA', 'perp MB OB', 'on C M D', 'eq OC OA', 'eq OD OA'],
  },
  z02: {
    say: 'cho tam giác ABC có ba góc nhọn nội tiếp đường tròn tâm O hai đường cao BD và CE cắt đường tròn tại điểm thứ hai lần lượt là P và Q a chứng minh tứ giác BEDC nội tiếp b chứng minh PQ song song với DE c chứng minh OA vuông góc với DE',
    facts: ['eq OA OB', 'eq OB OC', 'foot D B AC', 'foot E C AB', 'on D A C', 'on E A B', 'line P B D', 'line Q C E', 'eq OP OA', 'eq OQ OA'],
  },
  z03: {
    say: 'cho tam giác ABC nhọn AB nhỏ hơn AC đường tròn tâm O đường kính BC cắt AB AC lần lượt tại F và E H là giao điểm của BE và CF D là giao điểm của AH và BC a chứng minh tứ giác BFHD nội tiếp b chứng minh DH là phân giác của góc EDF c chứng minh bốn điểm D O E F cùng thuộc một đường tròn',
    facts: ['mid O B C', 'on F A B', 'on E A C', 'eq OE OB', 'eq OF OB', 'on H B E', 'on H C F', 'line D A H', 'on D B C'],
  },
  z04: {
    say: 'cho đường tròn tâm O bán kính R đường kính AB kẻ dây CD vuông góc với AB tại H với H nằm giữa O và B trên cung nhỏ AC lấy điểm E kẻ CK vuông góc với AE tại K đường thẳng DE cắt CK tại F a chứng minh tứ giác AHCK nội tiếp b chứng minh AH nhân AB bằng AD bình phương c chứng minh tam giác ACF cân',
    facts: ['mid O A B', 'eq OC OA', 'eq OD OA', 'perp CD AB', 'on H O B', 'line H C D', 'eq OE OA', 'conv A E C B', 'foot K C AE', 'line F D E', 'line F C K'],
  },
  z05: {
    say: 'cho nửa đường tròn tâm O đường kính AB bằng 2R vẽ tiếp tuyến Ax lấy điểm M trên Ax sao cho AM lớn hơn R từ M kẻ tiếp tuyến MC với nửa đường tròn đường thẳng MB cắt nửa đường tròn tại D a chứng minh tứ giác AMCO nội tiếp b gọi E là giao điểm của OM và AC chứng minh tứ giác AMDE nội tiếp',
    facts: ['mid O A B', 'perp MA AB', 'eq OC OA', 'perp MC OC', 'on D M B', 'eq OD OA'],
  },
  z06: {
    say: 'cho đường tròn tâm O đường kính AB lấy điểm C trên đường tròn khác A và B tiếp tuyến tại C cắt hai tiếp tuyến tại A và B lần lượt ở D và E a chứng minh tứ giác ADCO nội tiếp b chứng minh DE bằng AD cộng BE c gọi M là giao điểm của OD và AC N là giao điểm của OE và BC tứ giác OMCN là hình gì',
    facts: ['mid O A B', 'eq OC OA', 'perp DA AB', 'perp EB AB', 'on C D E', 'perp DE OC'],
  },
  z07: {
    say: 'cho tam giác ABC vuông tại A đường cao AH vẽ đường tròn tâm H bán kính HA cắt AB tại D và cắt AC tại E khác A a chứng minh ba điểm D H E thẳng hàng b chứng minh tứ giác BDCE nội tiếp',
    facts: ['perp AB AC', 'foot H A BC', 'on H B C', 'line D A B', 'line E A C', 'eq HD HA', 'eq HE HA'],
  },
  z08: {
    say: 'cho đường tròn tâm O dây BC cố định điểm A trên cung lớn BC kẻ đường kính AD gọi H là trực tâm tam giác ABC a chứng minh tứ giác BHCD là hình bình hành b gọi I là trung điểm của BC chứng minh OI bằng một nửa AH',
    facts: ['eq OA OB', 'eq OB OC', 'mid O A D', 'perp AH BC', 'perp BH AC', 'perp CH AB'],
  },
  z09: {
    say: 'cho tam giác đều ABC có đường cao AH trên cạnh BC lấy điểm M bất kì không trùng B C H từ M kẻ MP vuông góc với AB tại P và MQ vuông góc với AC tại Q chứng minh MP cộng MQ bằng AH',
    facts: [...EQUI, 'foot H A BC', 'on M B C', 'foot P M AB', 'foot Q M AC'],
  },
  z10: {
    say: 'cho đường tròn tâm O và điểm A ở ngoài đường tròn vẽ tiếp tuyến AB với B là tiếp điểm kẻ dây BC vuông góc với OA tại H a chứng minh AC là tiếp tuyến của đường tròn b kẻ đường kính BD đoạn AD cắt đường tròn tại E chứng minh AE nhân AD bằng AH nhân AO',
    facts: ['perp AB OB', 'eq OB OC', 'foot H B OA', 'mid H B C'],
  },
  z11: {
    say: 'cho tam giác ABC nội tiếp đường tròn tâm O đường kính BC với AB nhỏ hơn AC tiếp tuyến tại A cắt đường thẳng BC tại S kẻ AH vuông góc với BC tại H a chứng minh góc SAB bằng góc ACB b chứng minh SA bình phương bằng SB nhân SC c chứng minh AB là phân giác của góc SAH',
    facts: ['mid O B C', 'eq OA OB', 'perp SA OA', 'line S B C', 'foot H A BC'],
  },
  z12: {
    say: 'cho hình vuông ABCD điểm M thuộc cạnh BC đường thẳng AM cắt đường thẳng CD tại N đường tròn đường kính AN cắt đường thẳng BD tại điểm thứ hai E a chứng minh tứ giác ADEN nội tiếp b chứng minh tam giác AEN vuông cân',
    facts: [...SQ, 'on M B C', 'line N A M', 'line N C D', 'line E B D', 'perp EA EN'],
  },

  // ---------------------------------------------------------------- phẳng, lớp 7–8
  z13: {
    say: 'cho tam giác ABC có AB bằng AC gọi M là trung điểm của BC a chứng minh tam giác ABM bằng tam giác ACM b trên tia đối của tia MA lấy điểm D sao cho MD bằng MA chứng minh AB song song với CD',
    facts: ['eq AB AC', 'mid M B C'],
  },
  z14: {
    say: 'cho tam giác ABC vuông tại A biết góc C bằng 30 độ trên cạnh BC lấy điểm D sao cho BD bằng BA gọi I là trung điểm của AD tia BI cắt AC tại E a chứng minh tam giác ABD đều b chứng minh DE vuông góc với BC',
    facts: ['perp AB AC', 'ang ACB 30', 'on D B C', 'eq BD BA', 'mid I A D', 'on E A C', 'line E B I'],
  },
  z15: {
    say: 'cho tam giác ABC vuông tại A có AB bằng 9 cm AC bằng 12 cm gọi M là trung điểm của BC kẻ MD vuông góc với AB tại D ME vuông góc với AC tại E a tứ giác ADME là hình gì b tính DE',
    facts: ['perp AB AC', 'eq AC AB 1.33333', 'mid M B C', 'foot D M AB', 'foot E M AC'],
  },
  z16: {
    say: 'cho hình bình hành ABCD có AD bằng AC gọi O là giao điểm của AC và BD kẻ AE và CF vuông góc với BD lần lượt tại E và F a chứng minh tam giác ADE bằng tam giác CBF b chứng minh AECF là hình bình hành',
    facts: [...PAR, 'eq AD AC', 'mid O A C', 'mid O B D', 'foot E A BD', 'foot F C BD'],
  },
  z17: {
    say: 'cho tam giác ABC cân tại A đường cao AH gọi M là trung điểm của AB và E là điểm đối xứng với H qua M a chứng minh tứ giác AHBE là hình chữ nhật b chứng minh tứ giác AEHC là hình bình hành',
    facts: ['eq AB AC', 'foot H A BC', 'mid M A B', 'mid M H E'],
  },
  z18: {
    say: 'cho tam giác ABC vuông tại A gọi M là trung điểm của BC và D là điểm đối xứng với A qua M a chứng minh tứ giác ABDC là hình chữ nhật b gọi E là điểm đối xứng với A qua đường thẳng BC chứng minh BCDE là hình thang cân',
    facts: ['perp AB AC', 'mid M B C', 'mid M A D'],
  },
  z19: {
    say: 'cho hình thang ABCD có AB song song với CD gọi E F K lần lượt là trung điểm của AD BC và BD a chứng minh EK song song với AB b chứng minh ba điểm E K F thẳng hàng c biết AB bằng 4 và CD bằng 10 tính KF',
    facts: ['par AB CD', 'conv A B C D', 'eq CD AB 2.5', 'mid E A D', 'mid F B C', 'mid K B D'],
  },
  z20: {
    say: 'cho tam giác ABC các đường trung tuyến BD và CE cắt nhau tại G gọi M N lần lượt là trung điểm của BG và CG a chứng minh tứ giác MNDE là hình bình hành b tam giác ABC cần điều kiện gì để MNDE là hình chữ nhật',
    facts: ['mid D A C', 'mid E A B', 'on G B D', 'on G C E', 'mid M B G', 'mid N C G'],
  },
  z21: {
    say: 'cho tam giác ABC nhọn có AB nhỏ hơn AC vẽ đường cao AH gọi D E F lần lượt là trung điểm của BC CA và AB a chứng minh tứ giác BFED là hình bình hành b chứng minh tứ giác DHFE là hình thang cân',
    facts: ['foot H A BC', 'on H B C', 'mid D B C', 'mid E C A', 'mid F A B'],
  },
  z22: {
    say: 'cho hình chữ nhật ABCD kẻ BH vuông góc với AC tại H gọi M là trung điểm của AH và K là trung điểm của CD a gọi N là trung điểm của BH chứng minh MNCK là hình bình hành b chứng minh góc BMK bằng 90 độ',
    facts: [...RECT, 'foot H B AC', 'mid M A H', 'mid K C D'],
  },
  z23: {
    say: 'cho tam giác ABC vuông tại A đường cao AH biết BC bằng 25 cm và AH bằng 12 cm với AB nhỏ hơn AC tính BH CH AB và AC',
    facts: ['perp AB AC', 'foot H A BC', 'on H B C', 'eq AH BC 0.48', 'eq BH BC 0.36'],
  },
  z24: {
    say: 'cho tam giác ABC có AB bằng 12 AC bằng 18 trên cạnh AB lấy điểm D sao cho AD bằng 6 trên cạnh AC lấy điểm E sao cho AE bằng 4 a chứng minh tam giác AED đồng dạng với tam giác ABC b biết BC bằng 15 tính DE',
    facts: ['eq AC AB 1.5', 'on D A B', 'eq AB AD 2', 'on E A C', 'eq AC AE 4.5', 'eq BC AB 1.25'],
  },
  z25: {
    say: 'một người đứng tại điểm A trên mặt đất nhìn đỉnh C của một tòa tháp BC vuông góc với mặt đất AB tại B biết AB bằng 30 m và góc BAC bằng 40 độ tính chiều cao của tháp',
    facts: ['perp BA BC', 'ang BAC 40'],
  },
  z26: {
    say: 'cho hai đoạn thẳng AB và CD cắt nhau tại O là trung điểm của mỗi đoạn a chứng minh tam giác AOC bằng tam giác BOD b chứng minh AD song song với BC c lấy M trên AC và N trên BD sao cho AM bằng BN chứng minh ba điểm M O N thẳng hàng',
    facts: ['mid O A B', 'mid O C D'],
  },

  // ---------------------------------------------------------------- phẳng, Oxy
  z27: {
    say: 'trong mặt phẳng tọa độ Oxy cho tam giác ABC với A 1 4 B trừ 2 0 và C 5 0 gọi H là chân đường cao kẻ từ A a tìm tọa độ H b viết phương trình đường thẳng AC c tính diện tích tam giác ABC',
    facts: ['foot H A BC', 'on H B C', 'eq BH HC 0.75', 'eq AH BC 0.57143'],
  },
  z28: {
    say: 'trong mặt phẳng Oxy cho hình chữ nhật ABCD có A 0 0 B 8 0 C 8 6 gọi M là trung điểm của AB và I là tâm của hình chữ nhật a tìm tọa độ đỉnh D b viết phương trình đường tròn ngoại tiếp hình chữ nhật',
    facts: [...RECT, 'eq BC AB 0.75', 'mid M A B', 'mid I A C', 'mid I B D'],
  },
};
