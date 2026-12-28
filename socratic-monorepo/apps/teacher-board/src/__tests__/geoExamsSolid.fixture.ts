/** Đề hình không gian (tn/tl lấy từ EXAMS, s01–s40 viết mới) kèm dữ kiện đề CHO, chấm bằng unmetFacts. */
import {EXAMS} from './geoExams.fixture';

// cạnh đáy: song song + bằng nhau
const PAR = ['par AB CD', 'par AD BC', 'eq AB CD', 'eq AD BC'];
const RECT = [...PAR, 'perp AB AD'];
const SQ = [...RECT, 'eq AB AD'];
const RHOM = [...PAR, 'eq AB AD'];
// lăng trụ tam giác: ba cạnh bên song song, bằng nhau
const PRISM = ["par AA' BB'", "par AA' CC'", "eq AA' BB'", "eq AA' CC'"];
const BOX = [...PAR, "par AA' BB'", "par AA' CC'", "par AA' DD'", "eq AA' BB'", "eq AA' CC'", "eq AA' DD'"];
const CUBOID = [...BOX, 'perp AB AD', "perp AA' (ABCD)"];
const CUBE = [...CUBOID, 'eq AB AD', "eq AA' AB"];
const EQUI = ['eq AB BC', 'eq AB CA'];
const REGTET = ['eq AB AC', 'eq AB AD', 'eq AB BC', 'eq AB CD', 'eq AB BD'];
const SREG4 = ['eq SA SB', 'eq SA SC', 'eq SA SD'];

const old = (id: string, facts: string[]) => ({say: EXAMS[id], facts});

export const SOLID: Record<string, {say: string; facts: string[]}> = {
  tn01: old('tn01', [...SQ, 'perp SA (ABCD)', 'eq SA AB 1.41421']),
  tn02: old('tn02', ['perp BA BC', 'eq BC AB 2', 'perp SA (ABC)', 'eq SA AB 3']),
  tn03: old('tn03', [...SQ, ...SREG4, 'eq SA AB 1.5', 'mid O A C', 'mid O B D', 'perp SO (ABCD)']),
  tn04: old('tn04', CUBE),
  tn05: old('tn05', [...EQUI, ...PRISM, "perp AA' (ABC)", "angpp (A'BC) (ABC) 60"]),
  tn06: old('tn06', [...CUBOID, 'eq AD AB 1.33333', "eq AA' AB 1.66667"]),
  tn07: old('tn07', [...PAR, 'mid M S A', 'mid N S C']),
  tn08: old('tn08', ['cen G B C D', 'mid M C D', 'on I A G', 'line J B I', 'cop A C D J']),
  tn09: old('tn09', ['par AB CD', 'conv A B C D']),
  tn10: old('tn10', ['has O']),
  tn11: old('tn11', ['has O']),
  tn12: old('tn12', [...EQUI, 'perp SA (ABC)', 'angpp (SBC) (ABC) 60']),
  tn13: old('tn13', [...RECT, 'eq AD AB 2', 'eq SA AB', 'eq SB AB', 'perpp (SAB) (ABCD)']),
  tn14: old('tn14', ['perp OA OB', 'perp OB OC', 'perp OC OA', 'eq OA OB', 'eq OA OC', 'mid M B C']),
  tn15: old('tn15', [...PRISM, "perp AA' (ABC)", 'perp AB AC', 'eq AC AB 1.33333', "eq AA' AB 2", "mid M B B'"]),

  tl01: old('tl01', [...PAR, 'mid M S A', 'mid N B C', 'mid P C D']),
  tl02: old('tl02', [...SQ, 'mid O A C', 'mid O B D', 'perp SA (ABCD)', 'eq SA AB 1.73205', 'foot H A SB', 'foot K A SD']),
  tl03: old('tl03', ['par AD BC', 'eq AD BC 2', 'conv A B C D', 'on O A C', 'on O B D', 'cen G S C D', 'mid M S D']),
  tl04: old('tl04', [...RHOM, 'mid O A C', 'mid O B D', 'ang BAD 60', 'perp SO (ABCD)', 'eq SO AB 0.75', 'mid E B C', 'mid F B E']),
  tl05: old('tl05', ['mid M A B', 'mid N C D', 'on P A C', 'eq AP PC 2']),
  tl06: old('tl06', [...BOX, 'mid M A B', "mid N A' D'", "mid P C C'"]),
  tl07: old('tl07', ['perp BA BC', 'eq BA BC', 'perp SA (ABC)', 'angp SB (ABC) 45', 'foot H A SB']),
  tl08: old('tl08', [...SQ, 'eq SA AB', 'eq SB AB', 'perpp (SAB) (ABCD)', 'mid H A B', 'mid M A D']),
  tl09: old('tl09', [...EQUI, ...PRISM, 'mid H B C', "perp A'H (ABC)", "angp AA' (ABC) 60"]),
  tl10: old('tl10', [...EQUI, 'eq SA SB', 'eq SA SC', 'eq SA AB 2', 'cen O A B C', 'perp SO (ABC)', 'mid I B C', 'foot K O SI']),
  tl11: old('tl11', [...PAR, 'mid O A C', 'mid O B D', 'mid M S B']),
  tl12: old('tl12', [...CUBE, "mid M D D'", "mid N B B'"]),
  tl13: old('tl13', ['par AD BC', 'perp AB AD', 'perp BA BC', 'eq BC AB', 'eq AD AB 2', 'conv A B C D', 'perp SA (ABCD)', 'eq SA AB 1.41421', 'foot H A SB']),
  tl14: old('tl14', [...RECT, 'eq BC AB 1.73205', 'perp SA (ABCD)', 'angp SC (ABCD) 60', 'mid M C D']),
  tl15: old('tl15', [...REGTET, 'foot H A (BCD)']),

  // ---------------------------------------------------------------- trắc nghiệm mới
  s01: {
    say: 'cho hình chóp S.ABCD có đáy là hình chữ nhật AB bằng a AD bằng a căn 3 SA vuông góc với đáy đường thẳng SB tạo với đáy một góc 60 độ thể tích khối chóp bằng A a mũ 3 B 3a mũ 3 C a mũ 3 chia 3 D a mũ 3 căn 3',
    facts: [...RECT, 'eq AD AB 1.73205', 'perp SA (ABCD)', 'angp SB (ABCD) 60'],
  },
  s02: {
    say: 'cho hình chóp sabc có đáy abc là tam giác đều cạnh 2a hình chiếu vuông góc của s lên mặt phẳng abc là trung điểm h của cạnh ab góc giữa đường thẳng sc và mặt đáy bằng 45 độ thể tích khối chóp bằng a a mũ 3 b 3a mũ 3 c a mũ 3 căn 3 d 2a mũ 3',
    facts: [...EQUI, 'mid H A B', 'perp SH (ABC)', 'angp SC (ABC) 45'],
  },
  s03: {
    say: 'cho tứ diện đều abcd cạnh a gọi m n lần lượt là trung điểm của ab và cd độ dài đoạn thẳng mn bằng a a chia 2 b a căn 2 chia 2 c a căn 3 chia 2 d a căn 2',
    facts: [...REGTET, 'mid M A B', 'mid N C D'],
  },
  s04: {
    say: 'cho lăng trụ đứng ABC A phẩy B phẩy C phẩy có đáy là tam giác vuông cân tại B AB bằng a AA phẩy bằng a căn 2 góc giữa đường thẳng A phẩy C và mặt phẳng ABC bằng A 30 độ B 45 độ C 60 độ D 90 độ',
    facts: [...PRISM, "perp AA' (ABC)", 'perp BA BC', 'eq BA BC', "eq AA' AB 1.41421"],
  },
  s05: {
    say: "cho hình lập phương ABCD.A'B'C'D' góc giữa hai đường thẳng A'B và B'D' bằng A 30 độ B 45 độ C 60 độ D 90 độ",
    facts: CUBE,
  },
  s06: {
    say: 'cho hình hộp chữ nhật abcd a phẩy b phẩy c phẩy d phẩy có ab bằng a ad bằng 2a aa phẩy bằng 2a khoảng cách từ điểm a đến mặt phẳng a phẩy bd bằng a a chia 3 b 2a chia 3 c a chia 2 d a căn 6 chia 3',
    facts: [...CUBOID, 'eq AD AB 2', "eq AA' AB 2"],
  },
  s07: {
    say: 'cho hình chóp tứ giác đều S.ABCD có tất cả các cạnh bằng a gọi M là trung điểm của SC tang của góc giữa đường thẳng BM và mặt phẳng ABCD bằng A căn 5 phần 5 B 1 phần 2 C căn 2 phần 2 D căn 3 phần 3',
    facts: [...SQ, ...SREG4, 'eq SA AB', 'mid M S C'],
  },
  s08: {
    say: 'cho tứ diện oabc có ba cạnh oa ob oc đôi một vuông góc oa bằng a ob bằng 2a oc bằng 3a khoảng cách từ o đến mặt phẳng abc bằng a 6a chia 7 b 7a chia 6 c a chia 2 d 3a chia 4',
    facts: ['perp OA OB', 'perp OB OC', 'perp OC OA', 'eq OB OA 2', 'eq OC OA 3'],
  },
  s09: {
    say: 'cho hình chóp S.ABCD có đáy ABCD là hình thoi cạnh a góc ABC bằng 60 độ SA vuông góc với mặt phẳng ABCD và SA bằng a khoảng cách từ B đến mặt phẳng SCD bằng A a căn 21 chia 7 B a căn 3 chia 2 C a căn 2 chia 2 D a',
    facts: [...RHOM, 'ang ABC 60', 'perp SA (ABCD)', 'eq SA AB'],
  },
  s10: {
    say: 'cho hình chóp sabc đáy abc là tam giác vuông tại a ab bằng 3 ac bằng 4 sa vuông góc với đáy góc giữa hai mặt phẳng sbc và abc bằng 45 độ thể tích khối chóp đã cho bằng a 24 phần 5 b 12 c 8 d 72 phần 5',
    facts: ['perp AB AC', 'eq AC AB 1.33333', 'perp SA (ABC)', 'angpp (SBC) (ABC) 45'],
  },
  s11: {
    say: 'cho lăng trụ ABC A phẩy B phẩy C phẩy có đáy là tam giác đều cạnh a hình chiếu vuông góc của A phẩy lên mặt phẳng ABC là trọng tâm G của tam giác ABC cạnh bên AA phẩy bằng 2a căn 3 chia 3 thể tích khối lăng trụ bằng A a mũ 3 căn 3 chia 4 B a mũ 3 căn 3 chia 12 C a mũ 3 chia 4 D a mũ 3 căn 3 chia 2',
    facts: [...EQUI, ...PRISM, 'cen G A B C', "perp A'G (ABC)", "eq AA' AB 1.1547"],
  },
  s12: {
    say: 'cho hình nón đỉnh S đáy là hình tròn tâm O bán kính bằng 3 chiều cao bằng 4 diện tích toàn phần của hình nón bằng A 15 pi B 24 pi C 33 pi D 12 pi',
    facts: ['has O'],
  },
  s13: {
    say: 'một hình trụ có tâm đáy là o và bán kính đáy bằng a thiết diện qua trục là một hình vuông diện tích xung quanh của hình trụ bằng a 2 pi a bình b 4 pi a bình c pi a bình d 6 pi a bình',
    facts: ['has O'],
  },
  s14: {
    say: 'cho mặt cầu tâm O bán kính bằng 5 một mặt phẳng cách tâm O một khoảng bằng 3 cắt mặt cầu theo một đường tròn có bán kính bằng A 2 B 4 C căn 34 D 8',
    facts: ['has O'],
  },
  s15: {
    say: 'cho hình chóp sabcd có đáy là hình bình hành gọi m là trung điểm của sc đường thẳng am cắt mặt phẳng sbd tại i tỉ số ia trên im bằng a 1 b 2 c 3 d 3 phần 2',
    facts: [...PAR, 'mid M S C', 'line I A M', 'cop S B D I'],
  },
  s16: {
    say: 'cho hình chóp S.ABC trên cạnh SA lấy điểm M sao cho SM bằng 2MA gọi N là trung điểm của SB tỉ số thể tích của khối chóp S.MNC và khối chóp S.ABC bằng A 1 phần 2 B 1 phần 3 C 2 phần 3 D 1 phần 6',
    facts: ['on M S A', 'eq SM MA 2', 'mid N S B'],
  },
  s17: {
    say: 'cho hình chóp s abcd có đáy là hình thang vuông tại a và d ab bằng 2a ad bằng dc bằng a sa vuông góc với đáy và sa bằng a góc giữa mặt phẳng scd và mặt đáy bằng a 30 độ b 45 độ c 60 độ d 90 độ',
    facts: ['par AB CD', 'perp AD AB', 'perp AD DC', 'eq AB AD 2', 'eq DC AD', 'conv A B C D', 'perp SA (ABCD)', 'eq SA AD'],
  },
  s18: {
    say: 'cho hình chóp S.ABC có đáy là tam giác vuông tại B AB bằng a BC bằng a căn 3 hai mặt bên SAB và SAC cùng vuông góc với mặt đáy SC bằng a căn 5 thể tích khối chóp bằng A a mũ 3 căn 3 chia 6 B a mũ 3 căn 3 chia 2 C a mũ 3 chia 3 D a mũ 3 căn 5 chia 6',
    facts: ['perp BA BC', 'eq BC AB 1.73205', 'perpp (SAB) (ABC)', 'perpp (SAC) (ABC)', 'eq SC AB 2.23607'],
  },
  s19: {
    say: 'cho lăng trụ tứ giác đều abcd a phẩy b phẩy c phẩy d phẩy có cạnh đáy bằng a đường chéo ac phẩy tạo với mặt bên abb phẩy a phẩy một góc 30 độ thể tích khối lăng trụ bằng a a mũ 3 b a mũ 3 căn 2 c a mũ 3 căn 3 d 2a mũ 3',
    facts: [...CUBOID, 'eq AB AD', "angp AC' (ABB') 30"],
  },
  s20: {
    say: 'cho tứ diện ABCD gọi M N P lần lượt là trung điểm của AB BC CD thiết diện của tứ diện cắt bởi mặt phẳng MNP là hình gì A tam giác B hình bình hành C hình thang không phải hình bình hành D ngũ giác',
    facts: ['mid M A B', 'mid N B C', 'mid P C D'],
  },

  // ---------------------------------------------------------------- tự luận mới
  s21: {
    say: 'cho hình chóp S.ABCD có đáy ABCD là hình vuông cạnh a SA vuông góc với đáy và SA bằng a gọi M là trung điểm của SB điểm N thuộc cạnh SD sao cho SN bằng 2ND a chứng minh BC vuông góc với AM b tìm giao điểm của đường thẳng SC với mặt phẳng AMN c tính thể tích khối chóp S.AMN',
    facts: [...SQ, 'perp SA (ABCD)', 'eq SA AB', 'mid M S B', 'on N S D', 'eq SN ND 2'],
  },
  s22: {
    say: 'cho hình chóp sabcd có đáy là hình bình hành tâm o gọi m n lần lượt là trung điểm của ab và sc a tìm giao tuyến của hai mặt phẳng sac và sbd b tìm giao điểm i của đường thẳng an với mặt phẳng sbd c chứng minh mn song song với mặt phẳng sad',
    facts: [...PAR, 'mid O A C', 'mid O B D', 'mid M A B', 'mid N S C'],
  },
  s23: {
    say: 'cho hình chóp S.ABCD có đáy là hình thang AB song song với CD và AB bằng 2CD gọi O là giao điểm của AC và BD M là trung điểm của SA N là trung điểm của SB a chứng minh MN song song với mặt phẳng SCD b chứng minh DM song song với mặt phẳng SBC c tìm giao tuyến của hai mặt phẳng SAD và SBC',
    facts: ['par AB CD', 'eq AB CD 2', 'conv A B C D', 'on O A C', 'on O B D', 'mid M S A', 'mid N S B'],
  },
  s24: {
    say: 'cho hình chóp tứ giác đều s abcd có cạnh đáy bằng 2a góc giữa mặt bên và mặt đáy bằng 60 độ gọi o là tâm của đáy m là trung điểm của cd a chứng minh cd vuông góc với mặt phẳng som b tính thể tích khối chóp c tính khoảng cách từ a đến mặt phẳng scd',
    facts: [...SQ, ...SREG4, 'mid O A C', 'mid O B D', 'perp SO (ABCD)', 'mid M C D', 'angpp (SCD) (ABCD) 60'],
  },
  s25: {
    say: 'cho hình chóp S.ABC có đáy ABC là tam giác vuông cân tại C CA bằng CB bằng a tam giác SAB đều và nằm trong mặt phẳng vuông góc với đáy gọi H là trung điểm của AB a chứng minh SH vuông góc với mặt phẳng ABC b tính thể tích khối chóp c tính góc giữa đường thẳng SC và mặt phẳng ABC',
    facts: ['perp CA CB', 'eq CA CB', 'eq SA AB', 'eq SB AB', 'perpp (SAB) (ABC)', 'mid H A B'],
  },
  s26: {
    say: 'cho lăng trụ đứng abc a phẩy b phẩy c phẩy có đáy là tam giác vuông cân tại a ab bằng a aa phẩy bằng 2a gọi m là trung điểm của bc kẻ ah vuông góc với a phẩy m tại h a chứng minh bc vuông góc với mặt phẳng a phẩy am b chứng minh ah vuông góc với mặt phẳng a phẩy bc c tính khoảng cách từ a đến mặt phẳng a phẩy bc',
    facts: [...PRISM, "perp AA' (ABC)", 'perp AB AC', 'eq AB AC', "eq AA' AB 2", 'mid M B C', "foot H A A'M"],
  },
  s27: {
    say: "cho hình lập phương ABCD.A'B'C'D' cạnh a gọi M N P lần lượt là trung điểm của các cạnh AB BC và C'D' a xác định thiết diện của hình lập phương cắt bởi mặt phẳng MNP b tính góc giữa hai đường thẳng MN và A'D c tính khoảng cách giữa hai đường thẳng MN và B'D'",
    facts: [...CUBE, 'mid M A B', 'mid N B C', "mid P C' D'"],
  },
  s28: {
    say: 'cho hình chóp sabc có sa vuông góc với đáy đáy abc là tam giác vuông tại b sa bằng a căn 3 ab bằng a bc bằng 2a gọi h k lần lượt là hình chiếu của a trên sb và sc đường thẳng hk cắt đường thẳng bc tại i a chứng minh ah vuông góc với sc b chứng minh ai vuông góc với sc c tính góc giữa hai mặt phẳng sbc và abc',
    facts: ['perp SA (ABC)', 'perp BA BC', 'eq SA AB 1.73205', 'eq BC AB 2', 'foot H A SB', 'foot K A SC', 'line I H K', 'line I B C'],
  },
  s29: {
    say: 'cho hình chóp S.ABCD có đáy là hình vuông tâm O cạnh a SA vuông góc với đáy góc giữa SC và mặt đáy bằng 45 độ gọi I là trung điểm của SC a chứng minh BD vuông góc với mặt phẳng SAC b chứng minh I cách đều các đỉnh của hình chóp c tính khoảng cách giữa hai đường thẳng SC và BD',
    facts: [...SQ, 'mid O A C', 'mid O B D', 'perp SA (ABCD)', 'angp SC (ABCD) 45', 'mid I S C'],
  },
  s30: {
    say: 'cho tứ diện abcd gọi g là trọng tâm tam giác bcd e là trọng tâm tam giác acd đoạn thẳng ag và be cắt nhau tại k a chứng minh ge song song với ab b tính tỉ số ak trên kg c tìm giao tuyến của hai mặt phẳng abe và bcd',
    facts: ['cen G B C D', 'cen E A C D', 'on K A G', 'on K B E'],
  },
  s31: {
    say: "cho hình hộp ABCD.A'B'C'D' gọi G là trọng tâm của tam giác A'BD và O là tâm của đáy ABCD a chứng minh mặt phẳng A'BD song song với mặt phẳng CB'D' b chứng minh ba điểm A G C' thẳng hàng c tính tỉ số AG trên AC'",
    facts: [...BOX, "cen G A' B D", 'mid O A C', 'mid O B D'],
  },
  s32: {
    say: 'cho hình chóp s abcd có đáy là hình chữ nhật ab bằng a ad bằng a căn 2 sa vuông góc với đáy và sa bằng a gọi m là trung điểm của ad i là giao điểm của bm và ac a chứng minh ac vuông góc với bm b chứng minh mặt phẳng sac vuông góc với mặt phẳng smb c tính thể tích khối tứ diện anib với n là trung điểm của sc',
    facts: [...RECT, 'eq AD AB 1.41421', 'perp SA (ABCD)', 'eq SA AB', 'mid M A D', 'on I B M', 'on I A C', 'mid N S C'],
  },
  s33: {
    say: 'cho lăng trụ ABC A phẩy B phẩy C phẩy có đáy ABC là tam giác đều cạnh a hình chiếu vuông góc của A phẩy trên mặt phẳng ABC trùng với tâm O của tam giác ABC góc giữa cạnh bên AA phẩy và mặt đáy bằng 60 độ a chứng minh BC vuông góc với AA phẩy b chứng minh tứ giác BCC phẩy B phẩy là hình chữ nhật c tính thể tích khối lăng trụ',
    facts: [...EQUI, ...PRISM, 'cen O A B C', "perp A'O (ABC)", "angp AA' (ABC) 60"],
  },
  s34: {
    say: 'cho hình chóp sabcd có đáy là hình thoi cạnh a góc bad bằng 60 độ hình chiếu vuông góc của s lên mặt đáy là trọng tâm h của tam giác abd góc giữa sa và mặt đáy bằng 45 độ a chứng minh bd vuông góc với mặt phẳng sac b tính thể tích khối chóp c tính khoảng cách từ c đến mặt phẳng sbd',
    facts: [...RHOM, 'ang BAD 60', 'cen H A B D', 'perp SH (ABCD)', 'angp SA (ABCD) 45'],
  },
  s35: {
    say: 'cho hình chóp S.ABC có đáy là tam giác cân tại A góc BAC bằng 120 độ AB bằng a SA vuông góc với đáy và SA bằng 2a điểm M thuộc cạnh BC sao cho BM bằng 2MC gọi N là trung điểm của SC a tính thể tích khối chóp S.ABC b tính khoảng cách từ A đến mặt phẳng SBC c tìm giao điểm của đường thẳng MN với mặt phẳng SAB',
    facts: ['eq AB AC', 'ang BAC 120', 'perp SA (ABC)', 'eq SA AB 2', 'on M B C', 'eq BM MC 2', 'mid N S C'],
  },
  s36: {
    say: 'cho tứ diện oabc có oa ob oc đôi một vuông góc oa bằng a ob bằng oc bằng 2a gọi h là hình chiếu vuông góc của o trên mặt phẳng abc a chứng minh bc vuông góc với oa b chứng minh h là trực tâm của tam giác abc c tính độ dài đoạn oh',
    facts: ['perp OA OB', 'perp OB OC', 'perp OC OA', 'eq OB OA 2', 'eq OC OA 2', 'foot H O (ABC)'],
  },
  s37: {
    say: 'cho hình chóp S.ABCD có đáy ABCD là hình bình hành gọi M là trung điểm của SD mặt phẳng ABM cắt cạnh SC tại N gọi G là trọng tâm của tam giác SAB a chứng minh N là trung điểm của SC b chứng minh MN song song với mặt phẳng SAB c tìm giao điểm của đường thẳng GM với mặt phẳng ABCD',
    facts: [...PAR, 'mid M S D', 'on N S C', 'cop A B M N', 'cen G S A B'],
  },
  s38: {
    say: 'cho hình nón đỉnh s có đáy là đường tròn tâm o bán kính a thiết diện qua trục là tam giác đều một mặt phẳng đi qua đỉnh s cắt đường tròn đáy theo dây cung ab có độ dài bằng a a tính diện tích xung quanh của hình nón b tính thể tích khối nón c tính khoảng cách từ o đến mặt phẳng sab',
    facts: ['has O'],
  },
  s39: {
    say: 'cho hình trụ có hai đáy là hai đường tròn tâm O và O phẩy bán kính đáy bằng a chiều cao bằng 2a một mặt phẳng song song với trục và cách trục một khoảng bằng a chia 2 a tính diện tích toàn phần của hình trụ b tính thể tích khối trụ c tính diện tích thiết diện tạo bởi mặt phẳng đó',
    facts: ['has O'],
  },
  s40: {
    say: 'cho hình chóp S.ABC có SA vuông góc với mặt phẳng ABC đáy là tam giác vuông tại B SA bằng 3a AB bằng 4a BC bằng 12a gọi I là trung điểm của SC a chứng minh tam giác SBC vuông b chứng minh I là tâm mặt cầu ngoại tiếp hình chóp c tính diện tích và thể tích của mặt cầu đó',
    facts: ['perp SA (ABC)', 'perp BA BC', 'eq SA AB 0.75', 'eq BC AB 3', 'mid I S C'],
  },
};
