/** Bộ đề hình thứ ba (đo lần cuối), hành văn theo đề thi thật: chữ máy nghe + dữ kiện phần cho và bước dựng trước câu hỏi. w: không gian, x: phẳng. */

const PAR = ['par AB CD', 'par AD BC', 'eq AB CD', 'eq AD BC', 'conv A B C D'];
const RECT = [...PAR, 'perp AB AD'];
const SQ = [...RECT, 'eq AB AD'];
const RHOM = [...PAR, 'eq AB AD'];
const PRISM = ["par AA' BB'", "par AA' CC'", "eq AA' BB'", "eq AA' CC'"];
const BOX = [...PAR, "par AA' BB'", "par AA' CC'", "par AA' DD'", "eq AA' BB'", "eq AA' CC'", "eq AA' DD'"];
const CUBOID = [...BOX, 'perp AB AD', "perp AA' (ABCD)"];
const CUBE = [...CUBOID, 'eq AB AD', "eq AA' AB"];
const EQUI = ['eq AB BC', 'eq AB CA'];
const SREG4 = [...SQ, 'eq SA SB', 'eq SA SC', 'eq SA SD'];

export const FRESH3: Record<string, {say: string; facts: string[]}> = {
  // ---------------------------------------------------------------- không gian, trắc nghiệm
  w01: {
    say: "cho khối lăng trụ đứng ABC.A'B'C' có đáy ABC là tam giác vuông tại B AB bằng a BC bằng a căn 2 góc giữa đường thẳng A'B và mặt phẳng ABC bằng 60 độ thể tích của khối lăng trụ đã cho bằng A a mũ 3 căn 6 chia 2 B a mũ 3 căn 6 chia 6 C a mũ 3 căn 6 D a mũ 3 căn 3 chia 2",
    facts: [...PRISM, "perp AA' (ABC)", 'perp BA BC', 'eq BC AB 1.41421', "angp A'B (ABC) 60"],
  },
  w02: {
    say: "cho hình hộp chữ nhật ABCD.A'B'C'D' có đáy là hình vuông cạnh a góc giữa mặt phẳng D'AB và mặt phẳng ABCD bằng 30 độ thể tích khối hộp chữ nhật đã cho bằng A a mũ 3 căn 3 chia 3 B a mũ 3 căn 3 C a mũ 3 căn 3 chia 9 D 3a mũ 3",
    facts: [...CUBOID, 'eq AB AD', "angpp (D'AB) (ABCD) 30"],
  },
  w03: {
    say: 'cho khối chóp S.ABCD có đáy ABCD là hình vuông cạnh a SA vuông góc với mặt phẳng đáy góc giữa mặt phẳng SBC và mặt phẳng đáy bằng 60 độ thể tích của khối chóp đã cho bằng A a mũ 3 căn 3 chia 3 B a mũ 3 căn 3 C a mũ 3 căn 3 chia 9 D a mũ 3 chia 3',
    facts: [...SQ, 'perp SA (ABCD)', 'angpp (SBC) (ABCD) 60'],
  },
  w04: {
    say: 'cho hình chóp S.ABC có SA vuông góc với đáy SA bằng 2a tam giác ABC vuông tại B AB bằng a BC bằng a căn 3 bán kính mặt cầu ngoại tiếp hình chóp đã cho bằng A a căn 2 B 2a căn 2 C a D a căn 5',
    facts: ['perp SA (ABC)', 'eq SA AB 2', 'perp BA BC', 'eq BC AB 1.73205'],
  },
  w05: {
    say: 'cho hình chóp S.ABCD có đáy là hình chữ nhật AB bằng 2a BC bằng a tam giác SAB cân tại S và nằm trong mặt phẳng vuông góc với đáy góc giữa đường thẳng SC và mặt phẳng đáy bằng 45 độ thể tích khối chóp S.ABCD bằng A 2a mũ 3 căn 2 chia 3 B 2a mũ 3 căn 2 C a mũ 3 căn 2 chia 3 D 2a mũ 3 chia 3',
    facts: [...RECT, 'eq AB AD 2', 'eq SA SB', 'perpp (SAB) (ABCD)', 'angp SC (ABCD) 45'],
  },
  w06: {
    say: "cho lăng trụ ABC.A'B'C' có đáy là tam giác đều cạnh a điểm A' cách đều ba điểm A B C cạnh bên AA' tạo với mặt phẳng đáy một góc 60 độ thể tích của khối lăng trụ đã cho bằng A a mũ 3 căn 3 chia 4 B a mũ 3 căn 3 chia 12 C a mũ 3 căn 3 chia 8 D a mũ 3 chia 4",
    facts: [...EQUI, ...PRISM, "eq A'A A'B", "eq A'A A'C", "angp AA' (ABC) 60"],
  },
  w07: {
    say: 'cho hình chóp S.ABCD có đáy là hình vuông các mặt bên đều là tam giác đều góc giữa đường thẳng SA và mặt phẳng ABCD bằng A 45 độ B 30 độ C 60 độ D 90 độ',
    facts: [...SREG4, 'eq SA AB'],
  },
  w08: {
    say: 'cho tứ diện ABCD có AB bằng CD bằng 2a gọi M N lần lượt là trung điểm của AC và BD biết MN bằng a căn 3 góc giữa hai đường thẳng AB và CD bằng A 60 độ B 30 độ C 45 độ D 90 độ',
    facts: ['eq AB CD', 'mid M A C', 'mid N B D', 'eq MN AB 0.86603'],
  },
  w09: {
    say: "cho hình lập phương ABCD.A'B'C'D' góc giữa hai đường thẳng BA' và CD bằng A 45 độ B 60 độ C 30 độ D 90 độ",
    facts: CUBE,
  },
  w10: {
    say: 'trong không gian Oxyz cho tam giác ABC có A 1 2 trừ 1 B 2 trừ 1 3 và C trừ 4 7 5 tọa độ chân đường phân giác trong góc B của tam giác ABC là A trừ 2 phần 3 11 phần 3 1 B 11 phần 3 trừ 2 1 C 2 phần 3 11 phần 3 1 D trừ 2 11 1',
    facts: ['eq BC BA 2', 'ang ABC 64.96'],
  },
  w11: {
    say: 'trong không gian Oxyz cho ba điểm A 2 trừ 1 1 B 4 1 1 và C 2 1 3 diện tích tam giác ABC bằng A 2 căn 3 B 4 căn 3 C căn 3 D 4',
    facts: ['eq AB BC', 'eq AB CA', 'eq AB AC'],
  },
  w12: {
    say: 'cho hình chóp S.ABC có đáy là tam giác đều cạnh a SA vuông góc với mặt phẳng đáy khoảng cách từ A đến mặt phẳng SBC bằng a căn 3 chia 4 thể tích của khối chóp đã cho bằng A a mũ 3 căn 3 chia 24 B a mũ 3 căn 3 chia 8 C a mũ 3 căn 3 chia 12 D a mũ 3 chia 8',
    facts: [...EQUI, 'perp SA (ABC)', 'eq SA AB 0.5'],
  },
  w13: {
    say: 'cho hình chóp S.ABCD có đáy là hình vuông cạnh a SA vuông góc với đáy khoảng cách từ A đến mặt phẳng SCD bằng a chia 2 thể tích của khối chóp đã cho bằng A a mũ 3 căn 3 chia 9 B a mũ 3 căn 3 chia 3 C a mũ 3 chia 3 D a mũ 3 căn 3',
    facts: [...SQ, 'perp SA (ABCD)', 'eq SA AB 0.57735'],
  },
  w14: {
    say: "cho khối lăng trụ đứng ABC.A'B'C' có đáy là tam giác vuông cân tại A AA' bằng 2a khoảng cách giữa hai đường thẳng AA' và BC bằng a thể tích khối lăng trụ đã cho bằng A 2a mũ 3 B a mũ 3 C 2a mũ 3 chia 3 D 4a mũ 3",
    facts: [...PRISM, "perp AA' (ABC)", 'perp AB AC', 'eq AB AC', "eq BC AA'"],
  },
  w15: {
    say: 'cho hình nón đỉnh S có tâm đáy là O góc ở đỉnh bằng 120 độ một mặt phẳng qua S cắt hình nón theo thiết diện là tam giác SAB vuông tại S biết SA bằng 2a chiều cao của hình nón bằng A a B 2a C a căn 3 D a căn 2',
    facts: ['eq SA SB', 'perp SA SB', 'perp SO OA', 'perp SO OB', 'eq OA OB', 'ang ASO 60'],
  },
  w16: {
    say: 'cho hình chóp S.ABCD có đáy là hình thoi cạnh a góc BAD bằng 120 độ SA vuông góc với đáy gọi M là trung điểm của CD biết góc nhị diện S CD A bằng 45 độ thể tích khối chóp bằng A a mũ 3 chia 4 B a mũ 3 chia 2 C a mũ 3 căn 3 chia 4 D a mũ 3 chia 12',
    facts: [...RHOM, 'ang BAD 120', 'perp SA (ABCD)', 'mid M C D', 'angpp (SCD) (ABCD) 45'],
  },
  w17: {
    say: 'cho hình chóp S.ABC có SA bằng SB bằng SC bằng a góc ASB bằng 90 độ góc BSC bằng 60 độ góc CSA bằng 120 độ thể tích của khối chóp S.ABC bằng A a mũ 3 căn 2 chia 12 B a mũ 3 căn 2 chia 4 C a mũ 3 căn 3 chia 12 D a mũ 3 chia 6',
    facts: ['eq SA SB', 'eq SA SC', 'ang ASB 90', 'ang BSC 60', 'ang CSA 120'],
  },
  w18: {
    say: 'cho hình chóp S.ABC có AB bằng 5 BC bằng 6 CA bằng 7 các mặt bên cùng tạo với đáy một góc 60 độ và hình chiếu của S nằm trong tam giác ABC thể tích khối chóp bằng A 8 căn 3 B 6 căn 3 C 24 căn 3 D 12',
    facts: ['eq BC AB 1.2', 'eq CA AB 1.4', 'angpp (SAB) (ABC) 60', 'angpp (SBC) (ABC) 60', 'angpp (SCA) (ABC) 60'],
  },
  w19: {
    say: 'cho khối tứ diện ABCD có thể tích V trên cạnh AB lấy điểm M sao cho AB bằng 2AM trên cạnh AC lấy điểm N sao cho AC bằng 3AN thể tích khối tứ diện AMND bằng A V chia 6 B V chia 5 C V chia 3 D V chia 2',
    facts: ['on M A B', 'eq AB AM 2', 'on N A C', 'eq AC AN 3'],
  },

  // ---------------------------------------------------------------- không gian, tự luận
  w20: {
    say: "cho hình chóp cụt tứ giác đều ABCD.A'B'C'D' có đáy lớn ABCD cạnh 2a đáy nhỏ cạnh a gọi O và O phẩy lần lượt là tâm của hai đáy biết OO' bằng a a tính thể tích khối chóp cụt b tính góc giữa cạnh bên và mặt đáy lớn",
    facts: [...SQ, "par A'B' AB", "eq AB A'B' 2", "par B'C' BC", "eq BC B'C' 2", "par C'D' CD", "eq CD C'D' 2", "par D'A' DA", "eq DA D'A' 2", 'mid O A C', 'mid O B D', "mid O' A' C'", "mid O' B' D'", "perp OO' (ABCD)", "eq OO' AB 0.5"],
  },
  w21: {
    say: 'cho hai hình bình hành ABCD và ABEF không cùng nằm trong một mặt phẳng gọi O và O phẩy lần lượt là tâm của ABCD và ABEF a chứng minh OO phẩy song song với mặt phẳng ADF và BCE b gọi M và N lần lượt là trọng tâm của tam giác ABD và ABE chứng minh MN song song với mặt phẳng CEF',
    facts: [...PAR, 'par AB EF', 'eq AB EF', 'par AF BE', 'eq AF BE', 'conv A B E F', 'mid O A C', 'mid O B D', "mid O' A E", "mid O' B F"],
  },
  w22: {
    say: 'cho hình chóp S.ABCD có đáy ABCD là hình bình hành gọi M N lần lượt là trung điểm của AB và CD mặt phẳng alpha chứa MN và song song với SA cắt SB tại P và cắt SC tại Q a chứng minh PQ song song với BC b tứ giác MNQP là hình gì',
    facts: [...PAR, 'mid M A B', 'mid N C D', 'on P S B', 'on Q S C', 'par MP SA', 'cop M N P Q'],
  },
  w23: {
    say: "cho hình lăng trụ ABC.A'B'C' gọi H là trung điểm của A'B' a chứng minh đường thẳng CB' song song với mặt phẳng AHC' b tìm giao tuyến d của hai mặt phẳng AB'C' và ABC chứng minh d song song với B'C'",
    facts: [...PRISM, "mid H A' B'"],
  },
  w24: {
    say: 'cho tứ diện ABCD có AC bằng AD và BC bằng BD gọi I là trung điểm của CD a chứng minh CD vuông góc với mặt phẳng ABI b kẻ AH vuông góc với BI tại H chứng minh AH vuông góc với mặt phẳng BCD',
    facts: ['eq AC AD', 'eq BC BD', 'mid I C D', 'foot H A BI'],
  },
  w25: {
    say: 'cho hình chóp S.ABC có SA vuông góc với mặt phẳng ABC gọi H và K lần lượt là trực tâm của các tam giác ABC và SBC a chứng minh ba đường thẳng AH SK và BC đồng quy b chứng minh SC vuông góc với mặt phẳng BHK c chứng minh HK vuông góc với mặt phẳng SBC',
    facts: ['perp SA (ABC)', 'cop A B C H', 'perp AH BC', 'perp BH AC', 'cop S B C K', 'perp SK BC', 'perp BK SC'],
  },
  w26: {
    say: 'cho hình chóp S.ABCD có đáy ABCD là hình chữ nhật tâm O và SA bằng SB bằng SC bằng SD gọi I K lần lượt là trung điểm của AB và BC a chứng minh SO vuông góc với mặt phẳng ABCD b chứng minh IK vuông góc với mặt phẳng SBD',
    facts: [...RECT, 'eq SA SB', 'eq SA SC', 'eq SA SD', 'mid O A C', 'mid O B D', 'mid I A B', 'mid K B C'],
  },
  w27: {
    say: "cho hình hộp ABCD.A'B'C'D' có tất cả các cạnh bằng a và góc BAD bằng góc BAA' bằng góc DAA' bằng 60 độ a chứng minh tứ giác BDD'B' là hình chữ nhật b tính thể tích khối hộp",
    facts: [...BOX, 'eq AB AD', "eq AB AA'", 'ang BAD 60', "ang BAA' 60", "ang DAA' 60"],
  },
  w28: {
    say: "cho hình lập phương ABCD.A'B'C'D' cạnh a gọi M N lần lượt là trung điểm của AA' và CC' a chứng minh bốn điểm B M D' N cùng thuộc một mặt phẳng b chứng minh tứ giác BMD'N là hình thoi và tính diện tích của nó",
    facts: [...CUBE, "mid M A A'", "mid N C C'"],
  },
  w29: {
    say: 'cho hình chóp tứ giác đều S.ABCD có cạnh đáy bằng a tâm của đáy là O biết SO bằng a căn 2 chia 2 gọi M là trung điểm của SC a chứng minh mặt phẳng MBD vuông góc với mặt phẳng SAC b tính góc giữa hai mặt phẳng MBD và ABCD',
    facts: [...SREG4, 'mid O A C', 'mid O B D', 'eq SO AB 0.70711', 'mid M S C'],
  },
  w30: {
    say: "cho hình lăng trụ đứng ABCD.A'B'C'D' có đáy là hình thoi cạnh a góc BAD bằng 60 độ AA' bằng a căn 3 chia 2 gọi O là giao điểm của AC và BD a chứng minh BD vuông góc với mặt phẳng A'AO b tính góc nhị diện A' BD A c tính khoảng cách từ A đến mặt phẳng A'BD",
    facts: [...BOX, 'eq AB AD', "perp AA' (ABCD)", 'ang BAD 60', "eq AA' AB 0.86603", 'mid O A C', 'mid O B D'],
  },
  w31: {
    say: "cho hình chóp cụt tam giác đều ABC.A'B'C' có AB bằng 4a A'B' bằng 2a cạnh bên bằng 2a a tính chiều cao của hình chóp cụt b tính thể tích của khối chóp cụt",
    facts: [...EQUI, "par A'B' AB", "eq AB A'B' 2", "par B'C' BC", "eq BC B'C' 2", "par C'A' CA", "eq CA C'A' 2", "eq AA' AB 0.5", "eq BB' AB 0.5", "eq CC' AB 0.5"],
  },
  w32: {
    say: 'cho hình chóp S.ABCD có đáy là hình thang AD song song với BC và AD bằng 2BC trên cạnh SA lấy điểm E sao cho SE bằng 2EA a tìm giao điểm của đường thẳng SD với mặt phẳng BCE b chứng minh đường thẳng SC song song với mặt phẳng EBD',
    facts: ['par AD BC', 'eq AD BC 2', 'conv A B C D', 'on E S A', 'eq SE EA 2'],
  },

  // ---------------------------------------------------------------- phẳng, trắc nghiệm
  x01: {
    say: 'cho tam giác ABC nội tiếp đường tròn tâm O đường cao AH đường kính AD biết AB bằng 8 AC bằng 15 AH bằng 5 bán kính của đường tròn tâm O bằng A 12 B 24 C 8 phẩy 5 D 10',
    facts: ['eq AC AB 1.875', 'foot H A BC', 'eq AH AB 0.625', 'mid O A D', 'eq OA OB', 'eq OB OC'],
  },
  x02: {
    say: 'từ điểm A nằm ngoài đường tròn tâm O kẻ hai tiếp tuyến AB AC với B C là tiếp điểm và AB bằng 10 cm lấy điểm M trên cung nhỏ BC tiếp tuyến tại M cắt AB AC lần lượt tại D và E chu vi tam giác ADE bằng A 20 cm B 10 cm C 30 cm D 15 cm',
    facts: ['eq OB OC', 'perp AB OB', 'perp AC OC', 'eq OM OB', 'on D A B', 'on E A C', 'on M D E', 'perp DE OM'],
  },
  x03: {
    say: 'cho tứ giác ABCD nội tiếp đường tròn tâm O có góc BAD bằng 70 độ góc ADC bằng 80 độ hai đường thẳng AB và CD cắt nhau tại E số đo góc AED bằng A 30 độ B 40 độ C 50 độ D 20 độ',
    facts: ['eq OA OB', 'eq OB OC', 'eq OC OD', 'conv A B C D', 'ang BAD 70', 'ang ADC 80', 'line E A B', 'line E C D'],
  },
  x04: {
    say: 'cho đường tròn tâm O hai dây AB và CD cắt nhau tại điểm I nằm trong đường tròn biết IA bằng 4 IB bằng 6 IC bằng 3 độ dài đoạn ID bằng A 8 B 2 C 4 phẩy 5 D 9',
    facts: ['eq OA OB', 'eq OB OC', 'eq OC OD', 'on I A B', 'on I C D', 'eq IA IB 0.66667', 'eq IC IA 0.75'],
  },
  x05: {
    say: 'cho hình thang ABCD có AB song song với CD hai đường chéo cắt nhau tại O biết OA bằng 3 OC bằng 6 OB bằng 4 độ dài OD bằng A 8 B 2 C 6 D 4 phẩy 5',
    facts: ['par AB CD', 'conv A B C D', 'on O A C', 'on O B D', 'eq OC OA 2', 'eq OB OA 1.33333'],
  },
  x06: {
    say: 'trong mặt phẳng tọa độ Oxy cho ba điểm A 1 1 B 4 5 và C trừ 3 4 tam giác ABC là tam giác A vuông cân tại A B đều C vuông tại B D cân tại C',
    facts: ['perp AB AC', 'eq AB AC'],
  },
  x07: {
    say: 'cho tam giác ABC có AB bằng 5 BC bằng 7 CA bằng 8 số đo góc A bằng A 60 độ B 30 độ C 45 độ D 90 độ',
    facts: ['eq BC AB 1.4', 'eq CA AB 1.6'],
  },
  x08: {
    say: 'cho lục giác đều ABCDEF tâm O số vectơ khác vectơ không cùng phương với vectơ OA có điểm đầu và điểm cuối là các đỉnh của lục giác là A 6 B 4 C 8 D 10',
    facts: ['eq OA OB', 'eq OA OC', 'eq OA OD', 'eq OA OE', 'eq OA OF', 'eq AB OA', 'eq BC OA', 'eq CD OA', 'eq DE OA', 'eq EF OA', 'eq FA OA', 'mid O A D', 'mid O B E', 'mid O C F'],
  },
  x09: {
    say: 'cho hình bình hành ABCD có góc A lớn hơn góc B là 40 độ số đo góc A bằng A 110 độ B 70 độ C 140 độ D 100 độ',
    facts: [...PAR, 'ang DAB 110'],
  },
  x10: {
    say: 'cho đường tròn tâm O bán kính 5 cm hai dây AB và CD song song với nhau có độ dài lần lượt là 6 cm và 8 cm gọi H K lần lượt là trung điểm của AB và CD biết tâm O nằm giữa H và K độ dài HK bằng A 7 cm B 1 cm C 5 cm D 14 cm',
    facts: ['eq OA OB', 'eq OA OC', 'eq OA OD', 'par AB CD', 'eq AB OA 1.2', 'eq CD OA 1.6', 'mid H A B', 'mid K C D', 'on O H K'],
  },

  // ---------------------------------------------------------------- phẳng, tự luận
  x11: {
    say: 'cho đường tròn tâm O đường kính AB lấy điểm C trên đường tròn gọi M là điểm chính giữa của cung nhỏ AC đường thẳng BM cắt AC tại I đường thẳng AM cắt BC tại K a chứng minh tứ giác CIMK nội tiếp b chứng minh tam giác ABK cân',
    facts: ['mid O A B', 'eq OC OA', 'eq OM OA', 'eq MA MC', 'conv A B C M', 'on I B M', 'on I A C', 'line K A M', 'line K B C'],
  },
  x12: {
    say: 'cho đường tròn tâm O và dây AB không đi qua tâm gọi C là điểm chính giữa của cung nhỏ AB lấy điểm M trên cung lớn AB đoạn thẳng CM cắt AB tại D a chứng minh góc CAB bằng góc CMA b chứng minh CA bình phương bằng CD nhân CM',
    facts: ['eq OA OB', 'eq OC OA', 'eq OM OA', 'eq CA CB', 'conv A C B M', 'on D C M', 'on D A B'],
  },
  x13: {
    say: 'cho hai đường tròn tâm O và tâm O phẩy cắt nhau tại hai điểm A và B vẽ đường kính AC của đường tròn tâm O và đường kính AD của đường tròn tâm O phẩy a chứng minh ba điểm C B D thẳng hàng b chứng minh OO phẩy song song với CD',
    facts: ['eq OA OB', "eq O'A O'B", 'mid O A C', "mid O' A D"],
  },
  x14: {
    say: 'cho nửa đường tròn tâm O đường kính AB lấy điểm C nằm giữa O và A đường thẳng vuông góc với AB tại C cắt nửa đường tròn tại D lấy điểm M bất kì trên cung BD đoạn AM cắt CD tại E a chứng minh tứ giác BCEM nội tiếp b chứng minh AE nhân AM bằng AD bình phương',
    facts: ['mid O A B', 'on C O A', 'perp CD AB', 'eq OD OA', 'eq OM OA', 'conv A D M B', 'on E A M', 'on E C D'],
  },
  x15: {
    say: 'cho đường tròn tâm O đường kính AB trên tiếp tuyến tại A của đường tròn lấy điểm M khác A đoạn MB cắt đường tròn tại C gọi I là trung điểm của BC a chứng minh tứ giác AOIM nội tiếp b chứng minh MA bình phương bằng MC nhân MB',
    facts: ['mid O A B', 'perp MA AB', 'on C M B', 'eq OC OA', 'mid I B C'],
  },
  x16: {
    say: 'cho tam giác ABC đều lấy điểm M thuộc cạnh BC qua M kẻ đường thẳng song song với AB cắt AC tại D và đường thẳng song song với AC cắt AB tại E a tứ giác AEMD là hình gì b chứng minh chu vi tứ giác AEMD không đổi khi M di chuyển trên BC',
    facts: [...EQUI, 'on M B C', 'par MD AB', 'on D A C', 'par ME AC', 'on E A B'],
  },
  x17: {
    say: 'cho hình vuông ABCD lấy điểm E trên cạnh BC qua B kẻ đường thẳng vuông góc với DE tại H đường thẳng này cắt đường thẳng DC tại K a chứng minh tứ giác BHCD nội tiếp b tính số đo góc CHK c chứng minh KC nhân KD bằng KH nhân KB',
    facts: [...SQ, 'on E B C', 'foot H B DE', 'line K B H', 'line K D C'],
  },
  x18: {
    say: 'cho tam giác ABC vuông tại A có AB bằng 6 cm AC bằng 8 cm đường cao AH và đường phân giác BD cắt nhau tại I a tính độ dài AD và DC b chứng minh AB bình phương bằng BH nhân BC c chứng minh tam giác AID cân',
    facts: ['perp AB AC', 'eq AC AB 1.33333', 'foot H A BC', 'on D A C', 'eq AD DC 0.6', 'on I A H', 'on I B D'],
  },
  x19: {
    say: 'cho hình bình hành ABCD có AC lớn hơn BD kẻ CE vuông góc với đường thẳng AB tại E CF vuông góc với đường thẳng AD tại F và BH vuông góc với AC tại H a chứng minh tam giác ABH đồng dạng với tam giác ACE b chứng minh AB nhân AE cộng AD nhân AF bằng AC bình phương',
    facts: [...PAR, 'foot E C AB', 'foot F C AD', 'foot H B AC'],
  },
  x20: {
    say: 'cho tam giác ABC vuông tại A gọi E là trung điểm của AC trên tia đối của tia EB lấy điểm K sao cho EK bằng EB a chứng minh tam giác ABE bằng tam giác CKE b chứng minh CK vuông góc với AC c chứng minh AK song song với BC',
    facts: ['perp AB AC', 'mid E A C', 'mid E B K'],
  },
  x21: {
    say: 'cho góc nhọn đỉnh O trên cạnh thứ nhất lấy hai điểm A và C sao cho A nằm giữa O và C trên cạnh thứ hai lấy hai điểm B và D sao cho OB bằng OA và OD bằng OC gọi E là giao điểm của AD và BC a chứng minh AD bằng BC b chứng minh tam giác EAC bằng tam giác EBD c chứng minh OE là tia phân giác của góc O',
    facts: ['on A O C', 'on B O D', 'eq OA OB', 'eq OC OD', 'on E A D', 'on E B C'],
  },
  x22: {
    say: 'cho tam giác nhọn ABC nội tiếp đường tròn tâm O tiếp tuyến tại B và tại C của đường tròn cắt nhau tại P đoạn AP cắt đường tròn tại điểm thứ hai là D a chứng minh tứ giác OBPC nội tiếp b chứng minh PB bình phương bằng PD nhân PA',
    facts: ['eq OA OB', 'eq OB OC', 'perp PB OB', 'perp PC OC', 'on D A P', 'eq OD OA'],
  },
  x23: {
    say: 'từ điểm M nằm ngoài đường tròn tâm O vẽ hai tiếp tuyến MA và MB với A B là các tiếp điểm vẽ đường kính BC đoạn thẳng MC cắt đường tròn tại D khác C a chứng minh tứ giác MAOB nội tiếp b chứng minh AC song song với OM c chứng minh MD nhân MC bằng MA bình phương',
    facts: ['eq OA OB', 'perp MA OA', 'perp MB OB', 'mid O B C', 'on D M C', 'eq OD OA'],
  },
  x24: {
    say: 'cho tam giác ABC nhọn có trực tâm H gọi M là trung điểm của BC đường thẳng qua H vuông góc với MH cắt AB tại I và cắt AC tại K chứng minh H là trung điểm của IK',
    facts: ['perp AH BC', 'perp BH AC', 'mid M B C', 'on I A B', 'on K A C', 'on H I K', 'perp IK MH'],
  },
  x25: {
    say: 'trong mặt phẳng tọa độ Oxy cho tam giác ABC với A trừ 2 0 B 4 0 và C 0 4 a viết phương trình các cạnh của tam giác b tìm tọa độ trực tâm của tam giác c tính diện tích tam giác ABC',
    facts: ['eq AC AB 0.74536', 'eq BC AB 0.94281'],
  },
  x26: {
    say: 'cho đường tròn tâm O đường kính AB lấy điểm M trên đường tròn sao cho MA nhỏ hơn MB kẻ MH vuông góc với AB tại H đường tròn đường kính MH cắt MA tại E và cắt MB tại F a chứng minh tứ giác MEHF là hình chữ nhật b chứng minh ME nhân MA bằng MF nhân MB',
    facts: ['mid O A B', 'eq OM OA', 'foot H M AB', 'on H A B', 'foot E H MA', 'foot F H MB'],
  },
  x27: {
    say: 'cho hình vuông ABCD lấy điểm E trên cạnh AB tia DE cắt tia CB tại F qua D kẻ đường thẳng vuông góc với DE cắt đường thẳng BC tại G a chứng minh tam giác DEG vuông cân b chứng minh 1 phần AD bình phương bằng 1 phần DE bình phương cộng 1 phần DF bình phương',
    facts: [...SQ, 'on E A B', 'line F D E', 'line F C B', 'perp DG DE', 'line G B C'],
  },
  x28: {
    say: 'cho tam giác ABC vuông cân tại A nửa đường tròn đường kính AB cắt BC tại D lấy điểm E trên đoạn AD đường thẳng BE cắt AC tại F a chứng minh D là trung điểm của BC b kẻ AK vuông góc với BF tại K chứng minh tứ giác ABDK nội tiếp',
    facts: ['perp AB AC', 'eq AB AC', 'foot D A BC', 'on E A D', 'line F B E', 'line F A C'],
  },
};
