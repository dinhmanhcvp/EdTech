/** Đề hình viết mới, độc lập với bộ đọc đề: chữ máy nghe + dữ kiện đề CHO, chấm bằng unmetFacts (geoFacts.ts). s: không gian, p: phẳng. */

// cạnh đáy: song song + bằng nhau
const PAR = ['par AB CD', 'par AD BC', 'eq AB CD', 'eq AD BC', 'conv A B C D'];
const RECT = [...PAR, 'perp AB AD'];
const SQ = [...RECT, 'eq AB AD'];
const RHOM = [...PAR, 'eq AB AD'];
const PRISM = ["par AA' BB'", "par AA' CC'", "eq AA' BB'", "eq AA' CC'"];
const BOX = [...PAR, "par AA' BB'", "par AA' CC'", "par AA' DD'", "eq AA' BB'", "eq AA' CC'", "eq AA' DD'"];
const CUBOID = [...BOX, 'perp AB AD', "perp AA' (ABCD)"];
const CUBE = [...CUBOID, 'eq AB AD', "eq AA' AB"];
const EQUI = ['eq AB BC', 'eq AB CA'];
const REGTET = ['eq AB AC', 'eq AB AD', 'eq AB BC', 'eq AB CD', 'eq AB BD'];
const SREG4 = ['eq SA SB', 'eq SA SC', 'eq SA SD'];

export const FRESH: Record<string, {say: string; facts: string[]}> = {
  // ---------------------------------------------------------------- không gian, trắc nghiệm
  s01: {
    say: 'trong không gian cho hình chóp S.ABCD có đáy là hình vuông cạnh a cạnh bên SA vuông góc với mặt đáy góc giữa hai mặt phẳng SBD và ABCD bằng 60 độ gọi O là giao điểm của AC và BD thể tích của khối chóp đã cho bằng A a mũ 3 căn 6 chia 6 B a mũ 3 căn 6 chia 2 C a mũ 3 căn 3 chia 3 D a mũ 3 căn 6 chia 12',
    facts: [...SQ, 'mid O A C', 'mid O B D', 'perp SA (ABCD)', 'angpp (SBD) (ABCD) 60'],
  },
  s02: {
    say: 'cho khối lăng trụ đứng abc a phẩy b phẩy c phẩy có đáy abc là tam giác cân với ab bằng ac bằng a góc bac bằng 120 độ mặt phẳng a b phẩy c phẩy tạo với đáy một góc 60 độ thể tích của khối lăng trụ đã cho bằng a 3a mũ 3 chia 8 b 9a mũ 3 chia 8 c a mũ 3 căn 3 chia 8 d 3a mũ 3 chia 4',
    facts: [...PRISM, "perp AA' (ABC)", 'eq AB AC', 'ang BAC 120', "angpp (AB'C') (ABC) 60"],
  },
  s03: {
    say: 'Cho hình chóp S.ABC có đáy là tam giác vuông tại A AB bằng a AC bằng a căn 3 tam giác SBC đều và nằm trong mặt phẳng vuông góc với đáy gọi H là trung điểm của BC khoảng cách từ H đến mặt phẳng SAB bằng A a căn 15 chia 5 B a căn 3 chia 2 C a căn 5 chia 5 D a căn 15 chia 10',
    facts: ['perp AB AC', 'eq AC AB 1.73205', 'eq SB BC', 'eq SC BC', 'mid H B C', 'perpp (SBC) (ABC)'],
  },
  s04: {
    say: 'cho hình chóp s abcd đáy abcd là hình thang vuông tại a và b biết ab bằng bc bằng a còn ad bằng 2a cạnh sa vuông góc với đáy đường thẳng sc hợp với đáy góc 45 độ khoảng cách từ b đến mặt phẳng scd bằng a a chia 2 b a căn 2 chia 2 c a d a căn 6 chia 3',
    facts: ['par AD BC', 'perp AB AD', 'perp BA BC', 'eq BC AB', 'eq AD AB 2', 'conv A B C D', 'perp SA (ABCD)', 'angp SC (ABCD) 45'],
  },
  s05: {
    say: 'cho hình hộp đứng ABCD A phẩy B phẩy C phẩy D phẩy có đáy là hình thoi cạnh a góc BAD bằng 60 độ cạnh bên AA phẩy bằng a góc giữa đường thẳng AC phẩy và mặt phẳng ABCD bằng A 30 độ B 45 độ C 60 độ D 90 độ',
    facts: [...BOX, 'eq AB AD', "perp AA' (ABCD)", 'ang BAD 60', "eq AA' AB"],
  },
  s06: {
    say: 'một khối chóp tứ giác đều S.ABCD có cạnh đáy bằng a cạnh bên tạo với mặt đáy một góc bằng 60 độ hỏi thể tích khối chóp đó bằng bao nhiêu A a mũ 3 căn 6 chia 6 B a mũ 3 căn 6 chia 2 C a mũ 3 căn 3 chia 6 D a mũ 3 căn 6 chia 3',
    facts: [...SQ, ...SREG4, 'angp SA (ABCD) 60'],
  },
  s07: {
    say: 'cho hình chóp tam giác đều s abc có cạnh đáy bằng a cạnh bên hợp với đáy góc 60 độ gọi g là trọng tâm tam giác abc thể tích khối chóp bằng a a mũ 3 căn 3 chia 12 b a mũ 3 căn 3 chia 4 c a mũ 3 căn 3 chia 6 d a mũ 3 chia 4',
    facts: [...EQUI, 'eq SA SB', 'eq SA SC', 'cen G A B C', 'perp SG (ABC)', 'angp SA (ABC) 60'],
  },
  s08: {
    say: 'Cho hình chóp S.ABC có SA bằng SB bằng SC đáy ABC là tam giác vuông cân tại A cạnh BC bằng 2a các cạnh bên cùng tạo với đáy góc 45 độ thể tích của khối chóp bằng A a mũ 3 chia 3 B a mũ 3 C 2a mũ 3 chia 3 D a mũ 3 chia 6',
    facts: ['eq SA SB', 'eq SA SC', 'perp AB AC', 'eq AB AC', 'angp SA (ABC) 45'],
  },
  s09: {
    say: 'cho hình chóp S.ABCD có đáy là hình chữ nhật với AB bằng 3a BC bằng 2a điểm H thuộc cạnh AB sao cho AH bằng 2HB biết SH vuông góc với mặt phẳng ABCD và góc giữa SC với đáy bằng 45 độ thể tích khối chóp bằng A 2a mũ 3 căn 5 B 6a mũ 3 căn 5 C a mũ 3 căn 5 D 4a mũ 3',
    facts: [...RECT, 'eq BC AB 0.66667', 'on H A B', 'eq AH HB 2', 'perp SH (ABCD)', 'angp SC (ABCD) 45'],
  },
  s10: {
    say: 'cho lăng trụ abc a phẩy b phẩy c phẩy đáy abc là tam giác vuông tại b ab bằng a bc bằng a căn 3 hình chiếu của b phẩy xuống mặt đáy là trung điểm m của cạnh ac cạnh bên bb phẩy bằng 2a thể tích khối lăng trụ bằng a a mũ 3 căn 3 chia 2 b 3a mũ 3 chia 2 c a mũ 3 d a mũ 3 căn 3',
    facts: [...PRISM, 'perp BA BC', 'eq BC AB 1.73205', 'mid M A C', "perp B'M (ABC)", "eq BB' AB 2"],
  },
  s11: {
    say: "Cho hình lập phương ABCD.A'B'C'D' cạnh 2a gọi M N lần lượt là trung điểm của A'B' và A'D' thiết diện cắt bởi mặt phẳng BDNM có diện tích bằng A 9a bình chia 2 B 9a bình C 3a bình D a bình căn 2",
    facts: [...CUBE, "mid M A' B'", "mid N A' D'", 'cop B D N M', 'sec (BDN)'],
  },
  s12: {
    say: 'cho tứ diện đều abcd cạnh bằng a gọi g là trọng tâm tam giác bcd và m là trung điểm của đoạn ag độ dài đoạn bm bằng a a chia 2 b a căn 2 chia 2 c a căn 6 chia 6 d a căn 3 chia 3',
    facts: [...REGTET, 'cen G B C D', 'mid M A G'],
  },
  s13: {
    say: 'Cho hình chóp S.ABCD đáy là hình bình hành điểm M nằm trên cạnh SA sao cho SA bằng 3SM mặt phẳng MCD cắt cạnh SB tại N tỉ số SN trên SB bằng A 1 phần 3 B 2 phần 3 C 1 phần 2 D 1 phần 4',
    facts: [...PAR, 'on M S A', 'eq SA SM 3', 'on N S B', 'cop M C D N'],
  },
  s14: {
    say: 'cho tứ diện s abc gọi m là trung điểm của sb điểm n thuộc cạnh sc sao cho sn bằng 2 lần nc đường thẳng mn cắt đường thẳng bc tại i tỉ số ib trên ic bằng a 2 b 3 c 3 phần 2 d 4',
    facts: ['mid M S B', 'on N S C', 'eq SN NC 2', 'line I M N', 'line I B C'],
  },
  s15: {
    say: 'trong không gian Oxyz cho ba điểm A 2 0 0 B 0 3 0 C 0 0 6 gọi H là hình chiếu vuông góc của gốc tọa độ O trên mặt phẳng ABC độ dài OH bằng A 1 B căn 14 phần 7 C 6 phần căn 14 D 3',
    facts: ['perp OA OB', 'perp OB OC', 'perp OC OA', 'eq OB OA 1.5', 'eq OC OA 3', 'foot H O (ABC)'],
  },
  s16: {
    say: 'Trong không gian với hệ tọa độ Oxyz cho tam giác ABC với A 1 1 1 B 3 1 1 C 1 5 1 và điểm S 1 1 4 gọi M là trung điểm của BC thể tích khối chóp S.ABC bằng A 4 B 12 C 8 D 24',
    facts: ['perp AB AC', 'eq AC AB 2', 'perp SA (ABC)', 'eq SA AB 1.5', 'mid M B C'],
  },
  s17: {
    say: 'trong không gian oxyz cho hình hộp abcd a phẩy b phẩy c phẩy d phẩy biết a 0 0 0 b 3 0 0 d 0 3 0 và a phẩy 0 0 3 gọi g là trọng tâm của tam giác a phẩy bd độ dài đoạn ag bằng a 1 b căn 3 c 3 d 2 căn 3',
    facts: [...CUBE, "cen G A' B D"],
  },
  s18: {
    say: 'cho hình chóp S.ABCD có đáy ABCD là hình vuông cạnh a mặt bên SAD là tam giác cân tại S và nằm trong mặt phẳng vuông góc với đáy gọi I là trung điểm của AD biết SI bằng a góc giữa mặt phẳng SBC và mặt đáy bằng A 30 độ B 45 độ C 60 độ D 90 độ',
    facts: [...SQ, 'eq SA SD', 'mid I A D', 'perpp (SAD) (ABCD)', 'eq SI AB'],
  },
  s19: {
    say: 'cho lăng trụ tam giác đều abc a phẩy b phẩy c phẩy có tất cả các cạnh bằng a gọi m là trung điểm của cc phẩy côsin của góc giữa hai đường thẳng a phẩy b và am bằng a 0 b căn 2 chia 4 c căn 10 chia 4 d 1 phần 2',
    facts: [...EQUI, ...PRISM, "perp AA' (ABC)", "eq AA' AB", "mid M C C'"],
  },
  s20: {
    say: 'Cho khối chóp S.ABC có góc ASB bằng góc BSC bằng góc CSA bằng 60 độ SA bằng a SB bằng 2a SC bằng 3a thể tích của khối chóp bằng A a mũ 3 căn 2 chia 2 B a mũ 3 căn 2 C a mũ 3 chia 2 D 3a mũ 3 căn 2 chia 2',
    facts: ['ang ASB 60', 'ang BSC 60', 'ang CSA 60', 'eq SB SA 2', 'eq SC SA 3'],
  },
  s21: {
    say: 'cho hình chóp s abc có sa vuông góc với mặt phẳng abc tam giác abc đều cạnh a sa bằng a căn 3 chia 2 gọi m là trung điểm bc góc giữa hai mặt phẳng sbc và abc bằng a 30 độ b 45 độ c 60 độ d 90 độ',
    facts: [...EQUI, 'perp SA (ABC)', 'eq SA AB 0.86603', 'mid M B C'],
  },
  s22: {
    say: 'cho hình chóp S.ABCD có đáy là hình thoi tâm O AC bằng 2a căn 3 BD bằng 2a hai mặt phẳng SAC và SBD cùng vuông góc với đáy SO bằng a căn 3 góc giữa đường thẳng SA và đáy bằng A 30 độ B 45 độ C 60 độ D 90 độ',
    facts: [...RHOM, 'mid O A C', 'mid O B D', 'eq AC BD 1.73205', 'perpp (SAC) (ABCD)', 'perpp (SBD) (ABCD)', 'eq SO BD 0.86603'],
  },

  // ---------------------------------------------------------------- không gian, tự luận
  s23: {
    say: 'cho hình chóp S.ABCD có đáy ABCD là hình bình hành gọi M là trung điểm của SC và N là điểm trên cạnh SB sao cho SN bằng 2NB a tìm giao điểm I của đường thẳng AM với mặt phẳng SBD b tìm giao điểm K của đường thẳng MN với mặt phẳng ABCD c chứng minh ba điểm K B C thẳng hàng',
    facts: [...PAR, 'mid M S C', 'on N S B', 'eq SN NB 2'],
  },
  s24: {
    say: 'cho tứ diện abcd trên cạnh ab lấy điểm m sao cho am bằng một phần ba ab gọi g là trọng tâm tam giác bcd và e là trung điểm của cd a chứng minh ba điểm b g e thẳng hàng b đường thẳng mg cắt mặt phẳng acd tại f chứng minh a e f thẳng hàng c tính tỉ số fg trên fm',
    facts: ['on M A B', 'eq AB AM 3', 'cen G B C D', 'mid E C D', 'line F M G', 'cop A C D F'],
  },
  s25: {
    say: 'Cho hình chóp S.ABCD đáy là hình thang với đáy lớn AB bằng 3 lần đáy nhỏ CD gọi I là giao điểm của AD và BC và O là giao điểm của AC và BD M là trung điểm của SB a tìm giao tuyến của hai mặt phẳng SAD và SBC b tìm giao điểm N của DM với mặt phẳng SAC c tính tỉ số OC trên OA',
    facts: ['par AB CD', 'eq AB CD 3', 'conv A B C D', 'line I A D', 'line I B C', 'on O A C', 'on O B D', 'mid M S B'],
  },
  s26: {
    say: 'cho hình chóp s abcd có đáy là hình vuông cạnh a tâm o cạnh bên sa vuông góc với đáy và sa bằng 2a kẻ ah vuông góc với so tại h gọi m là trung điểm của sa a chứng minh bd vuông góc với mặt phẳng sac b chứng minh ah vuông góc với mặt phẳng sbd c tính khoảng cách từ m đến mặt phẳng sbd',
    facts: [...SQ, 'mid O A C', 'mid O B D', 'perp SA (ABCD)', 'eq SA AB 2', 'foot H A SO', 'mid M S A'],
  },
  s27: {
    say: 'cho hình chóp S.ABC đáy ABC là tam giác đều cạnh 2a SA vuông góc với đáy SA bằng 3a gọi I là trung điểm BC kẻ AH vuông góc với SI tại H gọi G là trọng tâm tam giác SBC a chứng minh BC vuông góc với mặt phẳng SAI b tính khoảng cách từ A đến mặt phẳng SBC c tính khoảng cách từ G đến mặt phẳng ABC',
    facts: [...EQUI, 'perp SA (ABC)', 'eq SA AB 1.5', 'mid I B C', 'foot H A SI', 'cen G S B C'],
  },
  s28: {
    say: 'cho hình lăng trụ abc a phẩy b phẩy c phẩy gọi m là trung điểm của bc và g g phẩy lần lượt là trọng tâm của hai tam giác abc và a phẩy b phẩy c phẩy a chứng minh am song song với mặt phẳng a phẩy b phẩy c phẩy b chứng minh gg phẩy song song và bằng aa phẩy c gọi i là giao điểm của a phẩy m và ag phẩy tính tỉ số ai trên ig phẩy',
    facts: [...PRISM, 'mid M B C', 'cen G A B C', "cen G' A' B' C'", "line I A' M", "line I A G'"],
  },
  s29: {
    say: "Cho hình hộp chữ nhật ABCD.A'B'C'D' có AB bằng 4 AD bằng 3 AA' bằng 2 gọi M N lần lượt là trung điểm của AB và BC a xác định thiết diện của hình hộp khi cắt bởi mặt phẳng A'MN b chứng minh MN song song với A'C' c tính khoảng cách từ B đến mặt phẳng A'MN",
    facts: [...CUBOID, 'eq AD AB 0.75', "eq AA' AB 0.5", 'mid M A B', 'mid N B C', "sec (A'MN)"],
  },
  s30: {
    say: 'cho hình chóp S.ABCD có đáy là hình vuông cạnh a tam giác SAB vuông cân tại S và nằm trong mặt phẳng vuông góc với đáy gọi H là hình chiếu của S trên AB K là trung điểm của CD a chứng minh SH vuông góc với đáy b chứng minh CD vuông góc với mặt phẳng SHK c tính góc giữa hai mặt phẳng SCD và ABCD',
    facts: [...SQ, 'eq SA SB', 'perp SA SB', 'perpp (SAB) (ABCD)', 'foot H S AB', 'mid K C D'],
  },
  s31: {
    say: 'cho tứ diện abcd có ab vuông góc với mặt phẳng bcd tam giác bcd vuông tại c ab bằng a bc bằng a cd bằng a căn 2 gọi h là hình chiếu của b lên ac và k là hình chiếu của b lên ad a chứng minh cd vuông góc với bh b chứng minh ad vuông góc với mặt phẳng bhk c tính diện tích tam giác bhk',
    facts: ['perp AB (BCD)', 'perp CB CD', 'eq BC AB', 'eq CD AB 1.41421', 'foot H B AC', 'foot K B AD'],
  },
  s32: {
    say: 'Cho hình chóp S.ABCD đáy là hình chữ nhật có AB bằng a AD bằng 2a cạnh SA vuông góc với đáy SC tạo với mặt phẳng SAB một góc 30 độ a chứng minh tam giác SBC vuông b tính độ dài SA c tính thể tích khối chóp S.ABCD',
    facts: [...RECT, 'eq AD AB 2', 'perp SA (ABCD)', 'angp SC (SAB) 30'],
  },
  s33: {
    say: 'cho hình chóp S.ABC có đáy là tam giác ABC vuông cân tại B với BA bằng a hình chiếu vuông góc của S trên mặt đáy là điểm H thuộc cạnh AC sao cho HC bằng 2HA mặt bên SAB tạo với đáy góc 60 độ kẻ HK vuông góc với AB tại K a chứng minh AB vuông góc với mặt phẳng SHK b tính thể tích khối chóp c tính khoảng cách từ C đến mặt phẳng SAB',
    facts: ['perp BA BC', 'eq BA BC', 'on H A C', 'eq HC HA 2', 'perp SH (ABC)', 'angpp (SAB) (ABC) 60', 'foot K H AB'],
  },
  s34: {
    say: 'cho lăng trụ abcd a phẩy b phẩy c phẩy d phẩy có đáy abcd là hình chữ nhật tâm o ab bằng a ad bằng a căn 3 hình chiếu vuông góc của a phẩy trên mặt phẳng abcd trùng với o cạnh bên aa phẩy bằng 2a a tính thể tích khối lăng trụ b chứng minh bd vuông góc với aa phẩy c hay không giải thích c tính khoảng cách từ b phẩy đến mặt phẳng a phẩy bd',
    facts: [...BOX, 'perp AB AD', 'eq AD AB 1.73205', 'mid O A C', 'mid O B D', "perp A'O (ABCD)", "eq AA' AB 2"],
  },
  s35: {
    say: "Cho hình lập phương ABCD.A'B'C'D' cạnh a gọi O là tâm của mặt đáy ABCD M là trung điểm của AA' a chứng minh A'C vuông góc với mặt phẳng AB'D' b chứng minh A'C song song với mặt phẳng MBD c tính góc giữa hai mặt phẳng A'BD và ABCD",
    facts: [...CUBE, 'mid O A C', 'mid O B D', "mid M A A'"],
  },
  s36: {
    say: 'cho hình chóp s abcd đáy abcd là hình bình hành gọi m n p lần lượt là trung điểm của ab ad và sc a tìm giao điểm của cd với mặt phẳng mnp b tìm giao điểm q của sd với mặt phẳng mnp c dựng thiết diện của hình chóp cắt bởi mặt phẳng mnp',
    facts: [...PAR, 'mid M A B', 'mid N A D', 'mid P S C', 'sec (MNP)'],
  },
  s37: {
    say: 'cho tứ diện SABC có SA vuông góc với mặt phẳng ABC góc ABC bằng 90 độ gọi AH là đường cao của tam giác SAB và AK là đường cao của tam giác SAC biết SA bằng AB bằng BC bằng a a chứng minh tam giác AHK vuông tại H b chứng minh SC vuông góc với HK c tính góc giữa SC và mặt phẳng SAB',
    facts: ['perp SA (ABC)', 'ang ABC 90', 'foot H A SB', 'foot K A SC', 'eq SA AB', 'eq BC AB'],
  },
  s38: {
    say: 'cho hình chóp tứ giác đều s abcd có cạnh đáy bằng a cạnh bên bằng a căn 2 gọi m n p lần lượt là trung điểm của sa sb và cd a chứng minh mn song song với mặt phẳng scd b chứng minh mp song song với mặt phẳng sbc c tính góc giữa hai đường thẳng mn và sp',
    facts: [...SQ, ...SREG4, 'eq SA AB 1.41421', 'mid M S A', 'mid N S B', 'mid P C D'],
  },
  s39: {
    say: 'cho hình chóp S.ABCD có đáy là nửa lục giác đều AB song song với CD AB bằng 2a AD bằng DC bằng CB bằng a SA vuông góc với đáy SA bằng a căn 3 gọi I là trung điểm của AB a chứng minh tứ giác AICD là hình thoi b chứng minh BC vuông góc với mặt phẳng SAC c tính khoảng cách từ I đến mặt phẳng SBC',
    facts: ['par AB CD', 'conv A B C D', 'eq AB AD 2', 'eq DC AD', 'eq CB AD', 'perp SA (ABCD)', 'eq SA AD 1.73205', 'mid I A B'],
  },
  s40: {
    say: 'Cho hình lăng trụ tam giác ABC.A\'B\'C\' gọi M N lần lượt là trung điểm của BB\' và CC\' P là điểm trên cạnh AA\' sao cho AP bằng 3PA\' a tìm giao tuyến của hai mặt phẳng AMN và A\'B\'C\' b tìm giao điểm của đường thẳng PM với mặt phẳng ABC c xác định thiết diện của lăng trụ cắt bởi mặt phẳng PMN',
    facts: [...PRISM, "mid M B B'", "mid N C C'", "on P A A'", "eq AP PA' 3", 'sec (PMN)'],
  },
  s41: {
    say: 'cho hình chóp sabc có đáy là tam giác vuông tại c ac bằng 3a bc bằng 4a mặt bên sab vuông góc với đáy và sa bằng sb bằng ab gọi d là trung điểm của ab e là trọng tâm tam giác sab a chứng minh sd vuông góc với mặt phẳng abc b tính thể tích khối chóp c tính khoảng cách từ e đến mặt phẳng sbc',
    facts: ['perp CA CB', 'eq BC AC 1.33333', 'perpp (SAB) (ABC)', 'eq SA AB', 'eq SB AB', 'mid D A B', 'cen E S A B'],
  },
  s42: {
    say: 'trong không gian Oxyz cho tứ diện ABCD với A 0 0 0 B 4 0 0 C 0 4 0 D 0 0 4 gọi M là trung điểm của BC và H là hình chiếu của A lên đường thẳng DM a viết phương trình mặt phẳng BCD b tìm tọa độ điểm H c chứng minh AH vuông góc với mặt phẳng BCD',
    facts: ['perp AB AC', 'perp AC AD', 'perp AD AB', 'eq AB AC', 'eq AB AD', 'mid M B C', 'foot H A DM'],
  },
  s43: {
    say: 'trong không gian oxyz cho hình chóp s abcd có a 0 0 0 b 2 0 0 c 2 4 0 d 0 4 0 và s 0 0 4 gọi m là trung điểm của sc a chứng minh abcd là hình chữ nhật b tính khoảng cách từ a đến mặt phẳng sbd c tính côsin góc giữa hai đường thẳng bm và sd',
    facts: [...RECT, 'eq AD AB 2', 'perp SA (ABCD)', 'eq SA AB 2', 'mid M S C'],
  },
  s44: {
    say: 'Cho hình chóp S.ABCD có đáy là hình thoi cạnh a góc ADC bằng 120 độ cạnh bên SD vuông góc với đáy và SD bằng a gọi O là giao điểm hai đường chéo kẻ OK vuông góc với SB tại K a chứng minh AC vuông góc với SB b chứng minh góc AKC là góc giữa hai mặt phẳng SAB và SCB c tính số đo góc đó',
    facts: [...RHOM, 'ang ADC 120', 'perp SD (ABCD)', 'eq SD AB', 'mid O A C', 'mid O B D', 'foot K O SB'],
  },
  s45: {
    say: 'cho tứ diện abcd gọi m n lần lượt là trọng tâm của các tam giác abc và abd i là trung điểm của ab a chứng minh mn song song với cd b gọi k là giao điểm của cn và dm chứng minh tam giác kmn đồng dạng với tam giác kdc c tính tỉ số km trên kd',
    facts: ['cen M A B C', 'cen N A B D', 'mid I A B', 'on K C N', 'on K D M'],
  },

  // ---------------------------------------------------------------- phẳng, trắc nghiệm
  p01: {
    say: 'cho tam giác ABC vuông tại A có AB bằng 5 AC bằng 12 gọi M là trung điểm của BC và G là trọng tâm tam giác ABC độ dài đoạn AG bằng A 13 phần 3 B 13 phần 2 C 26 phần 3 D 6',
    facts: ['ang BAC 90', 'eq AB AC 0.41667', 'mid M B C', 'cen G A B C'],
  },
  p02: {
    say: 'cho đường tròn tâm o bán kính 6 hai bán kính oa và ob tạo với nhau góc 120 độ tiếp tuyến tại a và tiếp tuyến tại b cắt nhau tại m độ dài om bằng a 6 b 12 c 6 căn 3 d 3',
    facts: ['eq OA OB', 'ang AOB 120', 'perp MA OA', 'perp MB OB'],
  },
  p03: {
    say: 'Cho đường tròn tâm O đường kính AB hai điểm C D thuộc đường tròn nằm khác phía đối với AB biết góc ACD bằng 35 độ số đo góc BAD là A 35 độ B 55 độ C 70 độ D 45 độ',
    facts: ['mid O A B', 'eq OC OA', 'eq OD OA', 'conv A C B D', 'ang ACD 35'],
  },
  p04: {
    say: 'cho hình thang abcd vuông tại a và d biết ab bằng 4 cd bằng 9 và góc c bằng 45 độ chiều cao của hình thang bằng a 4 b 5 c 13 d 6',
    facts: ['ang DAB 90', 'ang CDA 90', 'par AB CD', 'conv A B C D', 'eq AB CD 0.44444', 'ang BCD 45'],
  },
  p05: {
    say: 'Cho tam giác ABC có đường phân giác trong AD với D thuộc BC biết AB bằng 6 AC bằng 9 và BC bằng 10 độ dài đoạn BD bằng A 4 B 6 C 5 D 3',
    facts: ['eq AB AC 0.66667', 'eq BC AB 1.66667', 'on D B C', 'eq BD DC 0.66667'],
  },
  p06: {
    say: 'cho hình vuông abcd cạnh a gọi e là điểm đối xứng của a qua b và f là trung điểm của bc độ dài đoạn ef bằng a a căn 5 chia 2 b a căn 2 c a căn 3 chia 2 d a',
    facts: [...SQ, 'mid B A E', 'mid F B C'],
  },
  p07: {
    say: 'từ điểm P ở ngoài đường tròn tâm O kẻ hai cát tuyến PAB và PCD biết PA bằng 3 AB bằng 5 PC bằng 4 khi đó độ dài CD bằng A 2 B 6 C 4 D 15 phần 4',
    facts: ['eq OA OB', 'eq OB OC', 'eq OC OD', 'on A P B', 'on C P D', 'eq PA AB 0.6', 'eq PC CD 2'],
  },
  p08: {
    say: 'trong mặt phẳng Oxy cho ba điểm A 0 0 B 6 0 C 0 8 tâm I của đường tròn nội tiếp tam giác ABC có tọa độ là A 2 2 B 3 4 C 2 3 D 1 1',
    facts: ['perp AB AC', 'eq AC AB 1.33333', 'ang BAI 45', 'ang ABI 26.565'],
  },
  p09: {
    say: 'cho tam giác đều abc cạnh 2a đường cao ah gọi d là điểm đối xứng với h qua ac độ dài đoạn ad bằng a a b a căn 3 c 2a d a căn 2',
    facts: [...EQUI, 'foot H A BC', 'eq AD AH', 'eq CD CH', 'conv A H C D'],
  },
  p10: {
    say: 'Cho tam giác ABC vuông tại A góc C bằng 30 độ đường trung trực của cạnh BC cắt AC tại E và cắt BC tại M biết AE bằng 3 độ dài EC bằng A 3 B 6 C 9 D 3 căn 3',
    facts: ['ang BAC 90', 'ang ACB 30', 'mid M B C', 'perp EM BC', 'on E A C'],
  },
  p11: {
    say: 'cho đường tròn tâm o và đường tròn tâm i tiếp xúc ngoài tại a bán kính lần lượt là 9 và 4 kẻ tiếp tuyến chung ngoài bc với b thuộc đường tròn tâm o và c thuộc đường tròn tâm i độ dài bc bằng a 12 b 13 c 6 d 5',
    facts: ['on A O I', 'eq OA IA 2.25', 'eq OB OA', 'eq IC IA', 'perp OB BC', 'perp IC BC'],
  },
  p12: {
    say: 'cho hình bình hành ABCD có góc A bằng 120 độ AB bằng a AD bằng 2a gọi M là trung điểm của AD số đo góc BMC bằng A 60 độ B 90 độ C 120 độ D 45 độ',
    facts: ['par AB CD', 'par AD BC', 'conv A B C D', 'ang DAB 120', 'eq AD AB 2', 'mid M A D'],
  },
  p13: {
    say: 'Cho tam giác ABC cân tại A nội tiếp đường tròn tâm O có góc BAC bằng 50 độ tiếp tuyến tại B của đường tròn cắt đường thẳng AC tại D số đo góc BDC bằng A 15 độ B 25 độ C 30 độ D 65 độ',
    facts: ['eq AB AC', 'ang BAC 50', 'eq OA OB', 'eq OB OC', 'perp BD OB', 'line D A C'],
  },
  p14: {
    say: 'cho tam giác abc vuông tại a đường cao ah gọi e là hình chiếu của h trên ab biết ah bằng 6 bh bằng 3 độ dài hc bằng a 12 b 9 c 18 d 8',
    facts: ['ang BAC 90', 'foot H A BC', 'on H B C', 'eq AH BH 2', 'foot E H AB'],
  },
  p15: {
    say: 'Cho hình chữ nhật ABCD tâm O có góc AOB bằng 60 độ và AB bằng 5 cm diện tích hình chữ nhật bằng A 25 B 25 căn 3 C 50 D 10 căn 3',
    facts: [...RECT, 'mid O A C', 'mid O B D', 'ang AOB 60'],
  },
  p16: {
    say: 'cho tam giác abc các đường trung tuyến bm và cn vuông góc với nhau tại g biết bm bằng 9 và cn bằng 12 độ dài cạnh bc bằng a 10 b 15 c 5 d 7 phẩy 5',
    facts: ['mid M A C', 'mid N A B', 'on G B M', 'on G C N', 'perp BM CN', 'eq BM CN 0.75'],
  },
  p17: {
    say: 'Trong mặt phẳng tọa độ Oxy cho hình vuông ABCD có A 1 1 và C 5 5 gọi M là trung điểm cạnh CD đường thẳng AM cắt đường chéo BD tại N tỉ số BN trên ND bằng A 2 B 3 C 1 phần 2 D 4 phần 3',
    facts: [...SQ, 'mid M C D', 'on N A M', 'on N B D'],
  },

  // ---------------------------------------------------------------- phẳng, tự luận
  p18: {
    say: 'cho đường tròn tâm O đường kính AB trên đường tròn lấy điểm C sao cho AC lớn hơn BC kẻ CH vuông góc với AB tại H từ O kẻ đường thẳng vuông góc với AC tại K và cắt tiếp tuyến tại A của đường tròn ở điểm D a chứng minh tứ giác CKOH nội tiếp b chứng minh DC là tiếp tuyến của đường tròn c BD cắt CH tại I chứng minh I là trung điểm của CH',
    facts: ['mid O A B', 'eq OC OA', 'foot H C AB', 'foot K O AC', 'perp DA AB', 'line D O K', 'on I B D', 'on I C H'],
  },
  p19: {
    say: 'cho tam giác abc có ba góc nhọn đường tròn tâm o đường kính bc cắt ab tại e và cắt ac tại f gọi h là giao điểm của bf và ce tia ah cắt bc tại d a chứng minh tứ giác aehf nội tiếp b chứng minh ad vuông góc với bc c chứng minh fb là phân giác của góc efd',
    facts: ['mid O B C', 'on E A B', 'on F A C', 'eq OE OB', 'eq OF OB', 'on H B F', 'on H C E', 'line D A H', 'on D B C'],
  },
  p20: {
    say: 'Qua điểm A nằm ngoài đường tròn tâm O vẽ hai tiếp tuyến AB và AC với B C là tiếp điểm vẽ cát tuyến ADE không đi qua tâm D nằm giữa A và E gọi I là trung điểm của DE a chứng minh năm điểm A B I O C cùng thuộc một đường tròn b chứng minh AB bình bằng AD nhân AE c BC cắt AE tại K chứng minh AK nhân AI bằng AD nhân AE',
    facts: ['eq OB OC', 'perp AB OB', 'perp AC OC', 'eq OD OB', 'eq OE OB', 'on D A E', 'mid I D E', 'on K B C', 'on K A E'],
  },
  p21: {
    say: 'cho tam giác abc vuông cân tại a trên cạnh ab lấy điểm d trên tia đối của tia ac lấy điểm e sao cho ae bằng ad a chứng minh be bằng cd b gọi m là trung điểm của be và n là trung điểm của cd chứng minh tam giác amn vuông cân c đường thẳng ed cắt bc tại f chứng minh ef vuông góc với bc',
    facts: ['ang BAC 90', 'eq AB AC', 'on D A B', 'on A E C', 'eq AE AD', 'mid M B E', 'mid N C D', 'line F E D', 'line F B C'],
  },
  p22: {
    say: 'Cho tam giác ABC vuông tại A đường cao AH trên tia HC lấy điểm D sao cho HD bằng HA đường vuông góc với BC tại D cắt AC tại E a chứng minh tam giác BEC đồng dạng với tam giác ADC b chứng minh AE bằng AB c gọi M là trung điểm của BE chứng minh tam giác BHM đồng dạng với tam giác BEC',
    facts: ['ang BAC 90', 'foot H A BC', 'on H B C', 'on D H C', 'eq HD HA', 'perp ED BC', 'on E A C', 'mid M B E'],
  },
  p23: {
    say: 'cho hình vuông abcd có tâm o gọi m là điểm bất kì trên cạnh bc đường thẳng am cắt đường thẳng cd tại n trên cạnh ab lấy điểm e sao cho be bằng cm a chứng minh tam giác oem vuông cân b chứng minh me song song với bn',
    facts: [...SQ, 'mid O A C', 'mid O B D', 'on M B C', 'line N A M', 'line N C D', 'on E A B', 'eq BE CM'],
  },
  p24: {
    say: 'cho tam giác ABC nhọn về phía ngoài tam giác dựng các hình vuông ABMN và ACPQ gọi I là trung điểm của NQ và H là chân đường cao kẻ từ A xuống BC a chứng minh ba điểm H A I thẳng hàng b chứng minh BQ bằng NC c chứng minh BQ vuông góc với NC',
    facts: ['eq AB BM', 'eq BM MN', 'eq MN NA', 'ang ABM 90', 'ang BAN 90', 'conv A B M N', 'eq AC CP', 'eq CP PQ', 'eq PQ QA', 'ang ACP 90', 'ang CAQ 90', 'conv A C P Q', 'mid I N Q', 'foot H A BC'],
  },
  p25: {
    say: 'Cho tam giác ABC có M là trung điểm của BC gọi D là điểm đối xứng với A qua M và E là điểm đối xứng với A qua đường thẳng BC a chứng minh tứ giác ABDC là hình bình hành b chứng minh ED song song với BC c chứng minh tứ giác BEDC là hình thang cân',
    facts: ['mid M B C', 'mid M A D', 'perp AE BC', 'eq BA BE'],
  },
  p26: {
    say: 'cho hình thang abcd có ab song song với cd và ab bằng một nửa cd gọi h là hình chiếu của d trên ac m là trung điểm của hc biết góc a và góc d bằng 90 độ a gọi n là trung điểm của dh chứng minh abmn là hình bình hành b chứng minh n là trực tâm tam giác adm c chứng minh góc bmd bằng 90 độ',
    facts: ['par AB CD', 'eq AB CD 0.5', 'conv A B C D', 'ang DAB 90', 'ang CDA 90', 'foot H D AC', 'mid M H C', 'mid N D H'],
  },
  p27: {
    say: 'cho nửa đường tròn tâm o đường kính ab lấy hai điểm c và d trên nửa đường tròn sao cho c thuộc cung ad gọi e là giao điểm của ac và bd f là giao điểm của ad và bc a chứng minh tứ giác ecfd nội tiếp b chứng minh ef vuông góc với ab c gọi i là trung điểm của ef chứng minh ic là tiếp tuyến của nửa đường tròn',
    facts: ['mid O A B', 'eq OC OA', 'eq OD OA', 'conv A B D C', 'line E A C', 'line E B D', 'on F A D', 'on F B C', 'mid I E F'],
  },
  p28: {
    say: 'Trong mặt phẳng Oxy cho tam giác ABC với A 2 6 B 0 0 C 8 0 gọi M là trung điểm của AC H là chân đường cao kẻ từ A và G là trọng tâm tam giác a viết phương trình đường thẳng BM b tìm tọa độ H c tìm tâm I của đường tròn ngoại tiếp tam giác ABC',
    facts: ['mid M A C', 'foot H A BC', 'on H B C', 'eq BH HC 0.33333', 'eq AH BC 0.75', 'cen G A B C'],
  },
  p29: {
    say: 'cho tam giác ABC đều nội tiếp đường tròn tâm O lấy điểm M thuộc cung nhỏ BC trên đoạn MA lấy điểm D sao cho MD bằng MB a tam giác MBD là tam giác gì b chứng minh tam giác ABD bằng tam giác CBM c chứng minh MA bằng MB cộng MC',
    facts: [...EQUI, 'eq OA OB', 'eq OB OC', 'eq OM OA', 'conv A B M C', 'on D M A', 'eq MD MB'],
  },
  p30: {
    say: 'cho tam giác abc cân tại a đường cao ah và bk cắt nhau tại i vẽ đường tròn tâm o đường kính ai a chứng minh k thuộc đường tròn tâm o b chứng minh hk là tiếp tuyến của đường tròn tâm o c biết bc bằng 6 và ah bằng 4 tính bán kính đường tròn',
    facts: ['eq AB AC', 'foot H A BC', 'foot K B AC', 'on I A H', 'on I B K', 'mid O A I', 'eq AH BC 0.66667'],
  },
  p31: {
    say: 'Cho đoạn thẳng AB và điểm C nằm giữa A và B trên cùng một nửa mặt phẳng bờ AB vẽ hai tam giác đều ACD và CBE gọi M và N lần lượt là trung điểm của AE và BD a chứng minh AE bằng BD b chứng minh tam giác CMN đều c gọi F là giao điểm của AD và BE chứng minh CDFE là hình bình hành',
    facts: ['on C A B', 'eq AC CD', 'eq CD DA', 'eq CB BE', 'eq BE EC', 'mid M A E', 'mid N B D', 'line F A D', 'line F B E'],
  },
  p32: {
    say: 'cho đường tròn tâm o bán kính r dây bc cố định bằng r căn 3 điểm a thay đổi trên cung lớn bc ba đường cao ad be cf đồng quy tại h kẻ đường kính ak gọi m là trung điểm bc a chứng minh tứ giác cdhe nội tiếp b chứng minh ab nhân ac bằng 2r nhân ad c tính độ dài om theo r',
    facts: ['eq OA OB', 'eq OB OC', 'eq BC OB 1.73205', 'foot D A BC', 'foot E B AC', 'foot F C AB', 'on H A D', 'on H B E', 'on H C F', 'mid O A K', 'mid M B C'],
  },
  p33: {
    say: 'Cho hình bình hành ABCD có AB bằng 2AD và góc A bằng 60 độ gọi E F lần lượt là trung điểm của AB và CD gọi I là điểm đối xứng với A qua D a chứng minh AEFD là hình thoi b chứng minh BFDE là hình bình hành c chứng minh tứ giác AIBD hay tam giác ABI đều',
    facts: ['par AB CD', 'par AD BC', 'conv A B C D', 'eq AB AD 2', 'ang DAB 60', 'mid E A B', 'mid F C D', 'mid D A I'],
  },
  p34: {
    say: 'cho tam giác abc vuông tại a có ab bằng 6 và ac bằng 8 đường phân giác bd từ c kẻ ce vuông góc với bd tại e a tính độ dài ad và dc b chứng minh tam giác abd đồng dạng với tam giác ecd c gọi i là giao điểm của ab và ce chứng minh bd vuông góc với ci tại trung điểm e',
    facts: ['ang BAC 90', 'eq AB AC 0.75', 'on D A C', 'eq AD DC 0.6', 'foot E C BD', 'line I A B', 'line I C E'],
  },
  p35: {
    say: 'cho đường tròn tâm O đường kính AB điểm M thuộc đường tròn sao cho MA nhỏ hơn MB tiếp tuyến tại M cắt đường thẳng AB tại S gọi H là hình chiếu của M trên AB và N là điểm đối xứng với M qua AB a chứng minh SN là tiếp tuyến của đường tròn b chứng minh SA nhân SB bằng SH nhân SO c tia phân giác của góc AMB cắt đường tròn tại E chứng minh OE vuông góc với AB',
    facts: ['mid O A B', 'eq OM OA', 'perp SM OM', 'line S A B', 'foot H M AB', 'mid H M N'],
  },
};
