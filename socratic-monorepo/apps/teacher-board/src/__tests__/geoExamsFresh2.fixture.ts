/** Bộ đề hình thứ hai, độc lập với bộ đọc đề: chữ máy nghe + dữ kiện phần cho và bước dựng (không gồm điểm/quan hệ chỉ có trong câu hỏi). t: không gian, v: phẳng. */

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
const SREG3 = [...EQUI, 'eq SA SB', 'eq SA SC'];
const SREG4 = [...SQ, 'eq SA SB', 'eq SA SC', 'eq SA SD'];

export const FRESH2: Record<string, {say: string; facts: string[]}> = {
  // ---------------------------------------------------------------- không gian, trắc nghiệm
  t01: {
    say: 'cho khối chóp S.ABC có đáy là tam giác vuông cân tại A với AB dài 2a cạnh bên SC vuông góc với đáy và SC gấp rưỡi AB thể tích khối chóp bằng A 2a mũ 3 B 6a mũ 3 C 4a mũ 3 D a mũ 3',
    facts: ['perp AB AC', 'eq AB AC', 'perp SC (ABC)', 'eq SC AB 1.5'],
  },
  t02: {
    say: 'hình chóp s abcd có đáy là hình vuông có độ dài cạnh bằng a hai mặt bên sab và sad cùng vuông góc với đáy biết rằng sc bằng a căn 3 thể tích khối chóp là a a mũ 3 chia 3 b a mũ 3 c a mũ 3 căn 2 chia 3 d a mũ 3 căn 3 chia 3',
    facts: [...SQ, 'perpp (SAB) (ABCD)', 'perpp (SAD) (ABCD)', 'eq SC AB 1.73205'],
  },
  t03: {
    say: 'cho hình chóp tam giác đều S.ABC có cạnh đáy bằng a gọi trung điểm của BC là M biết mặt bên tạo với đáy một góc 45 độ thể tích của khối chóp bằng A a mũ 3 chia 24 B a mũ 3 chia 8 C a mũ 3 căn 3 chia 24 D a mũ 3 chia 12',
    facts: [...SREG3, 'mid M B C', 'angpp (SBC) (ABC) 45'],
  },
  t04: {
    say: 'cho hình hộp chữ nhật abcd a phẩy b phẩy c phẩy d phẩy trong đó ab bằng a bc bằng a góc giữa đường chéo bd phẩy và mặt đáy abcd bằng 45 độ thể tích khối hộp bằng a a mũ 3 căn 2 b a mũ 3 c 2a mũ 3 d a mũ 3 căn 2 chia 3',
    facts: [...CUBOID, 'eq BC AB', "angp BD' (ABCD) 45"],
  },
  t05: {
    say: 'Cho khối lăng trụ tam giác ABC.A\'B\'C\' có đáy ABC đều cạnh 2a hình chiếu của A\' xuống mặt đáy trùng với điểm H là điểm chính giữa của AB cạnh bên tạo với đáy góc 45 độ thể tích lăng trụ là A 3a mũ 3 B a mũ 3 C a mũ 3 căn 3 D 3a mũ 3 chia 2',
    facts: [...EQUI, ...PRISM, 'mid H A B', "perp A'H (ABC)", "angp AA' (ABC) 45"],
  },
  t06: {
    say: 'cho tứ diện abcd có ab vuông góc với mặt phẳng bcd tam giác bcd đều cạnh a và ab bằng a gọi m là trung điểm của cd tan của góc giữa đường thẳng am và mặt phẳng bcd bằng a 2 căn 3 chia 3 b căn 3 chia 2 c 1 d căn 3',
    facts: ['perp AB (BCD)', 'eq BC CD', 'eq BC BD', 'eq AB BC', 'mid M C D'],
  },
  t07: {
    say: 'cho hình chóp S.ABCD có đáy là hình chữ nhật với AB bằng 3 AD bằng 4 các cạnh bên đều có độ dài bằng 6 rưỡi chiều cao của khối chóp bằng A 6 B 5 C 4 phẩy 5 D căn 33',
    facts: [...RECT, 'eq AD AB 1.33333', 'eq SA SB', 'eq SA SC', 'eq SA SD', 'eq SA AB 2.16667'],
  },
  t08: {
    say: 'hình chóp S.ABC có SA vuông góc với đáy tam giác ABC có AB bằng a AC bằng 2a và góc BAC bằng 60 độ biết SA bằng a căn 3 góc giữa đường thẳng SB và mặt đáy bằng A 30 độ B 45 độ C 60 độ D 90 độ',
    facts: ['eq AC AB 2', 'ang BAC 60', 'perp SA (ABC)', 'eq SA AB 1.73205'],
  },
  t09: {
    say: 'cho hình chóp s abcd đáy là hình bình hành gọi g là trọng tâm tam giác abc trên cạnh sd lấy điểm m sao cho dm bằng một phần ba ds đường thẳng gm song song với mặt phẳng nào sau đây a sab b sbc c sac d sad',
    facts: [...PAR, 'cen G A B C', 'on M S D', 'eq DS DM 3'],
  },
  t10: {
    say: "Cho hình lập phương ABCD.A'B'C'D' gọi trung điểm của AB là M và trung điểm của B'C' là N góc giữa đường thẳng MN và mặt phẳng ABCD có tang bằng A căn 2 B căn 2 chia 2 C 1 phần 2 D 2",
    facts: [...CUBE, 'mid M A B', "mid N B' C'"],
  },
  t11: {
    say: 'cho hình chóp S.ABCD đáy ABCD là hình thoi cạnh a tam giác ABD đều SA vuông góc với đáy và SA bằng a góc giữa hai mặt phẳng SBD và ABCD có tang bằng A 2 căn 3 chia 3 B căn 3 chia 2 C 2 D căn 3',
    facts: [...RHOM, 'eq BD AB', 'perp SA (ABCD)', 'eq SA AB'],
  },
  t12: {
    say: 'một hình chóp s abc có sa bằng a sb bằng b sc bằng c đôi một vuông góc biết a bằng 2 b bằng 3 c bằng 4 bán kính mặt cầu ngoại tiếp hình chóp bằng a căn 29 chia 2 b căn 29 c 9 phần 2 d 3',
    facts: ['perp SA SB', 'perp SB SC', 'perp SC SA', 'eq SB SA 1.5', 'eq SC SA 2'],
  },
  t13: {
    say: 'trong không gian Oxyz cho hình chóp S.ABC có S 0 0 6 A 0 0 0 B 6 0 0 C 0 6 0 gọi G là trọng tâm tam giác SBC độ dài AG bằng A 2 căn 3 B 2 C 6 D 3 căn 2',
    facts: ['perp AB AC', 'perp AC AS', 'perp AS AB', 'eq AB AC', 'eq AB AS', 'cen G S B C'],
  },
  t14: {
    say: 'trong không gian oxyz cho hai điểm a 1 0 0 b 5 0 0 và điểm c 1 3 0 gọi d 1 0 4 thể tích tứ diện abcd bằng a 8 b 24 c 16 d 48',
    facts: ['perp AB AC', 'perp AC AD', 'perp AD AB', 'eq AB AD', 'eq AC AB 0.75'],
  },
  t15: {
    say: 'cho tứ diện đều ABCD cạnh a gọi M là điểm chính giữa của cạnh BC côsin của góc giữa hai đường thẳng AB và DM bằng A căn 3 chia 6 B căn 3 chia 2 C 1 phần 2 D căn 2 chia 2',
    facts: [...REGTET, 'mid M B C'],
  },
  t16: {
    say: 'cho lăng trụ đứng abc a phẩy b phẩy c phẩy có ab bằng a ac bằng a bc bằng a căn 3 cạnh bên bằng a góc giữa hai mặt phẳng a b phẩy c phẩy và a phẩy b phẩy c phẩy bằng a 30 độ b 60 độ c 45 độ d 90 độ',
    facts: [...PRISM, "perp AA' (ABC)", 'eq AC AB', 'eq BC AB 1.73205', "eq AA' AB"],
  },
  t17: {
    say: 'cho hình chóp S.ABCD có đáy là hình thang vuông tại A và D trong đó AB bằng AD bằng a còn CD bằng 2a hạ SA vuông góc với mặt đáy và SA bằng a khoảng cách từ A đến mặt phẳng SBC bằng bao nhiêu A a căn 6 chia 3 B a căn 2 chia 2 C a D a căn 3 chia 3',
    facts: ['par AB CD', 'perp AD AB', 'perp AD DC', 'conv A B C D', 'eq AB AD', 'eq CD AD 2', 'perp SA (ABCD)', 'eq SA AD'],
  },
  t18: {
    say: 'cho hình chóp s abcd có đáy là hình vuông cạnh a sa vuông góc với đáy gọi m là trung điểm của sb n là trung điểm của sd mặt phẳng amn cắt sc tại p tỉ số sp trên sc bằng a 1 phần 2 b 1 phần 3 c 2 phần 3 d 1 phần 4',
    facts: [...SQ, 'perp SA (ABCD)', 'mid M S B', 'mid N S D', 'on P S C', 'cop A M N P'],
  },
  t19: {
    say: 'cho hình chóp S.ABC gọi M N P lần lượt là trung điểm của SA SB SC tỉ số thể tích giữa khối chóp S.MNP và khối chóp S.ABC là A 1 phần 8 B 1 phần 4 C 1 phần 6 D 1 phần 2',
    facts: ['mid M S A', 'mid N S B', 'mid P S C'],
  },
  t20: {
    say: 'Cho hình chóp S.ABCD có đáy là hình vuông cạnh a tam giác SCD đều và mặt phẳng SCD vuông góc với đáy gọi trung điểm của CD là H khoảng cách từ H đến mặt phẳng SAB bằng A a căn 21 chia 7 B a căn 3 chia 2 C a căn 7 chia 7 D a',
    facts: [...SQ, 'eq SC CD', 'eq SD CD', 'perpp (SCD) (ABCD)', 'mid H C D'],
  },
  t21: {
    say: 'cho khối lăng trụ abc a phẩy b phẩy c phẩy có thể tích bằng 12 gọi m là trung điểm của aa phẩy thể tích khối chóp m bcc phẩy b phẩy bằng a 8 b 4 c 6 d 9',
    facts: [...PRISM, "mid M A A'"],
  },
  t22: {
    say: 'cho hình chóp S.ABCD có đáy là hình vuông tâm O SA vuông góc với đáy biết AB bằng a và SO bằng a căn 6 chia 2 góc giữa mặt phẳng SCD và mặt đáy bằng A 45 độ B 30 độ C 60 độ D 75 độ',
    facts: [...SQ, 'mid O A C', 'mid O B D', 'perp SA (ABCD)', 'eq SO AB 1.22474'],
  },

  // ---------------------------------------------------------------- không gian, tự luận
  t23: {
    say: 'cho hình chóp S.ABCD có đáy ABCD là hình bình hành trên cạnh SC lấy điểm M sao cho SM gấp đôi MC a tìm giao tuyến của hai mặt phẳng ABM và SCD b gọi N là giao điểm của SD với mặt phẳng ABM chứng minh MN song song với CD c tính tỉ số SN trên SD',
    facts: [...PAR, 'on M S C', 'eq SM MC 2'],
  },
  t24: {
    say: 'cho tứ diện abcd gọi trung điểm của ac là m trung điểm của bc là n trên đoạn bd dựng điểm p sao cho bp bằng ba lần pd a tìm giao điểm của cd với mặt phẳng mnp b tìm giao tuyến của hai mặt phẳng mnp và abd',
    facts: ['mid M A C', 'mid N B C', 'on P B D', 'eq BP PD 3'],
  },
  t25: {
    say: 'cho hình chóp s abc có đáy là tam giác vuông tại b cạnh sa vuông góc với đáy biết sa bằng 2a ab bằng a bc bằng a căn 3 hạ ah vuông góc với sb tại h a chứng minh bc vuông góc với mặt phẳng sab b chứng minh ah vuông góc với mặt phẳng sbc c tính góc giữa sc và mặt phẳng sab',
    facts: ['perp BA BC', 'perp SA (ABC)', 'eq SA AB 2', 'eq BC AB 1.73205', 'foot H A SB'],
  },
  t26: {
    say: 'Cho hình chóp S.ABCD có đáy là hình vuông độ dài cạnh bằng 2a tam giác SAD cân tại S nằm trong mặt phẳng vuông góc với đáy dựng H là trung điểm của AD góc giữa SB và đáy bằng 45 độ a chứng minh SH vuông góc với mặt phẳng ABCD b tính thể tích khối chóp c tính khoảng cách từ D đến mặt phẳng SBC',
    facts: [...SQ, 'eq SA SD', 'perpp (SAD) (ABCD)', 'mid H A D', 'angp SB (ABCD) 45'],
  },
  t27: {
    say: "cho hình lăng trụ đứng ABC.A'B'C' đáy ABC là tam giác vuông tại B AB bằng a BC bằng 2a cạnh bên AA' bằng a căn 2 gọi M là trung điểm của A'C' a chứng minh BC vuông góc với mặt phẳng ABB'A' b tính thể tích khối lăng trụ c tính khoảng cách giữa hai đường thẳng AB' và BC",
    facts: [...PRISM, "perp AA' (ABC)", 'perp BA BC', 'eq BC AB 2', "eq AA' AB 1.41421", "mid M A' C'"],
  },
  t28: {
    say: 'cho hình chóp s abcd có đáy abcd là hình thang đáy lớn ad đáy nhỏ bc và ad bằng hai lần bc gọi e là trung điểm của ad và m là trung điểm của sa a chứng minh bm song song với mặt phẳng scd b gọi i là giao điểm của ac và be chứng minh mi song song với mặt phẳng scd c tìm giao tuyến của hai mặt phẳng sab và scd',
    facts: ['par AD BC', 'eq AD BC 2', 'conv A B C D', 'mid E A D', 'mid M S A'],
  },
  t29: {
    say: 'cho hình chóp S.ABCD đáy là hình thoi tâm O cạnh a góc ABC bằng 60 độ hai mặt phẳng SAC và SBD cùng vuông góc với đáy biết SO bằng a a chứng minh AC vuông góc với SD b tính thể tích khối chóp c tính góc giữa mặt bên SAB và mặt đáy',
    facts: [...RHOM, 'ang ABC 60', 'mid O A C', 'mid O B D', 'perpp (SAC) (ABCD)', 'perpp (SBD) (ABCD)', 'eq SO AB'],
  },
  t30: {
    say: 'cho tứ diện OABC trong đó OA OB OC đôi một vuông góc và OA bằng a OB bằng a OC bằng 2a gọi M là trung điểm của AB a chứng minh mặt phẳng OMC vuông góc với mặt phẳng ABC b tính khoảng cách từ O đến mặt phẳng ABC c tính góc giữa OC và mặt phẳng ABC',
    facts: ['perp OA OB', 'perp OB OC', 'perp OC OA', 'eq OA OB', 'eq OC OA 2', 'mid M A B'],
  },
  t31: {
    say: "cho hình hộp ABCD.A'B'C'D' gọi M là trung điểm của AD và N là trung điểm của CD a chứng minh MN song song với mặt phẳng A'B'C'D' b chứng minh mặt phẳng MNB' cắt cạnh AA' tại một điểm tìm điểm đó c tìm giao tuyến của hai mặt phẳng B'MN và BCC'B'",
    facts: [...BOX, 'mid M A D', 'mid N C D'],
  },
  t32: {
    say: 'cho hình chóp s abc có mặt bên sbc là tam giác đều cạnh a và vuông góc với đáy đáy abc là tam giác vuông cân tại a gọi h là trung điểm của bc và k là hình chiếu của h lên sa a chứng minh sh vuông góc với mặt phẳng abc b chứng minh hk là đoạn vuông góc chung của sa và bc c tính độ dài hk',
    facts: ['eq SB BC', 'eq SC BC', 'perpp (SBC) (ABC)', 'perp AB AC', 'eq AB AC', 'mid H B C', 'foot K H SA'],
  },
  t33: {
    say: 'cho hình chóp S.ABCD có đáy là hình chữ nhật biết AB bằng a BC bằng 2a cạnh bên SA vuông góc với đáy và SA bằng a hạ AE vuông góc với SB tại E và AF vuông góc với SD tại F a chứng minh AE vuông góc với SC b chứng minh SC vuông góc với mặt phẳng AEF c tính góc giữa SC và mặt phẳng SAD',
    facts: [...RECT, 'eq BC AB 2', 'perp SA (ABCD)', 'eq SA AB', 'foot E A SB', 'foot F A SD'],
  },
  t34: {
    say: "cho lăng trụ tam giác đều ABC.A'B'C' có cạnh đáy bằng 4 cạnh bên bằng 6 trên cạnh BB' lấy điểm M sao cho BM bằng một phần ba BB' a tính thể tích khối lăng trụ b tính thể tích khối chóp M.ABC c xác định góc giữa mặt phẳng MAC và mặt đáy",
    facts: [...EQUI, ...PRISM, "perp AA' (ABC)", "eq AA' AB 1.5", "on M B B'", "eq BB' BM 3"],
  },
  t35: {
    say: 'cho tứ diện abcd gọi i và j lần lượt là trung điểm của ac và bc trên cạnh bd lấy điểm k sao cho bk bằng 2kd a tìm giao điểm e của cd và mặt phẳng ijk chứng minh de bằng dc b tìm giao điểm f của ad với mặt phẳng ijk chứng minh fa bằng 2fd',
    facts: ['mid I A C', 'mid J B C', 'on K B D', 'eq BK KD 2'],
  },
  t36: {
    say: 'cho hình chóp S.ABCD có đáy là nửa hình lục giác đều nội tiếp đường tròn đường kính AD bằng 2a SA vuông góc với đáy và SA bằng a căn 6 gọi O là trung điểm của AD a chứng minh tam giác ACD vuông b tính khoảng cách từ A đến mặt phẳng SCD c tính góc giữa hai mặt phẳng SCD và ABCD',
    facts: ['mid O A D', 'eq OA OB', 'eq OA OC', 'eq AB BC', 'eq BC CD', 'eq AB OA', 'conv A B C D', 'perp SA (ABCD)', 'eq SA OA 2.44949'],
  },
  t37: {
    say: 'cho hình chóp tứ giác đều S.ABCD cạnh đáy bằng a góc giữa cạnh bên và đáy bằng 45 độ gọi O là giao điểm hai đường chéo của đáy và M N lần lượt là điểm chính giữa của SA và BC a tính độ dài SO b tính góc giữa đường thẳng MN và mặt phẳng ABCD c chứng minh MN song song với mặt phẳng SCD',
    facts: [...SREG4, 'angp SA (ABCD) 45', 'mid O A C', 'mid O B D', 'mid M S A', 'mid N B C'],
  },
  t38: {
    say: 'cho hình chóp s abc có đáy là tam giác đều cạnh a hình chiếu của s trên mặt đáy là điểm h nằm trên cạnh ab với ah bằng một nửa hb góc giữa sc và đáy bằng 60 độ a tính độ dài ch b tính thể tích khối chóp c tính khoảng cách giữa hai đường thẳng sa và bc',
    facts: [...EQUI, 'on H A B', 'eq HB AH 2', 'perp SH (ABC)', 'angp SC (ABC) 60'],
  },
  t39: {
    say: "cho hình lập phương ABCD.A'B'C'D' cạnh a gọi O là tâm của hình vuông A'B'C'D' a chứng minh BD vuông góc với mặt phẳng ACC'A' b tính góc giữa đường thẳng BO và mặt phẳng ABCD c tính khoảng cách từ C' đến mặt phẳng A'BD",
    facts: [...CUBE, "mid O A' C'", "mid O B' D'"],
  },
  t40: {
    say: "cho hình lăng trụ ABCD.A'B'C'D' đáy là hình thoi cạnh a góc BAD bằng 60 độ biết A' cách đều ba điểm A B D và cạnh bên AA' bằng a a chứng minh hình chiếu H của A' trên đáy là trọng tâm tam giác ABD b tính thể tích khối lăng trụ",
    facts: [...BOX, 'eq AB AD', 'ang BAD 60', "eq A'A A'B", "eq A'A A'D", "eq AA' AB"],
  },
  t41: {
    say: 'cho hình chóp S.ABCD đáy là hình vuông cạnh a cạnh SA vuông góc với đáy góc giữa SD và đáy bằng 60 độ gọi M là trung điểm của BC a tính thể tích khối chóp S.ABMD b tính khoảng cách từ M đến mặt phẳng SCD c tính góc giữa SM và mặt đáy',
    facts: [...SQ, 'perp SA (ABCD)', 'angp SD (ABCD) 60', 'mid M B C'],
  },
  t42: {
    say: 'trong không gian oxyz cho ba điểm a 3 0 0 b 0 3 0 c 0 0 3 và o là gốc tọa độ gọi m là trung điểm của ab a viết phương trình mặt phẳng abc b tìm hình chiếu của o trên mặt phẳng abc c tính góc giữa hai mặt phẳng omc và oab',
    facts: ['perp OA OB', 'perp OB OC', 'perp OC OA', 'eq OA OB', 'eq OA OC', 'mid M A B'],
  },
  t43: {
    say: 'trong không gian Oxyz cho hình hộp chữ nhật OABC.DEFG có O 0 0 0 A 2 0 0 C 0 4 0 D 0 0 6 gọi M là trung điểm của EF a tìm tọa độ các đỉnh B E F G b tính khoảng cách từ O đến mặt phẳng ACD c tính côsin góc giữa OM và AC',
    facts: ['perp OA OC', 'perp OA OD', 'perp OC OD', 'eq OC OA 2', 'eq OD OA 3', 'par AB OC', 'eq AB OC', 'par AE OD', 'eq AE OD', 'par BF OD', 'eq BF OD', 'par CG OD', 'eq CG OD', 'mid M E F'],
  },
  t44: {
    say: 'cho hình nón đỉnh S tâm đáy O có đường cao SO bằng 4 bán kính đáy bằng 3 gọi AB là một đường kính của đáy và M là trung điểm của SA a tính độ dài đường sinh b tính diện tích xung quanh c tính góc giữa BM và mặt đáy',
    facts: ['mid O A B', 'perp SO AB', 'eq SO OA 1.33333', 'mid M S A'],
  },
  t45: {
    say: 'cho hình chóp S.ABCD có đáy ABCD là hình bình hành tâm O gọi M N P lần lượt là trung điểm của SA SD và AB a chứng minh mặt phẳng OMN song song với mặt phẳng SBC b chứng minh PO song song với mặt phẳng SAD c tìm giao điểm của đường thẳng CM với mặt phẳng SBD',
    facts: [...PAR, 'mid O A C', 'mid O B D', 'mid M S A', 'mid N S D', 'mid P A B'],
  },

  // ---------------------------------------------------------------- phẳng, trắc nghiệm
  v01: {
    say: 'cho tam giác ABC vuông tại A với AB dài 3 và AC dài 4 hạ đường cao AH độ dài BH bằng A 1 phẩy 8 B 2 phẩy 4 C 3 phẩy 2 D 1 phẩy 6',
    facts: ['perp AB AC', 'eq AC AB 1.33333', 'foot H A BC', 'on H B C'],
  },
  v02: {
    say: 'cho đường tròn tâm o đường kính ab bằng 8 lấy điểm c trên đường tròn sao cho bc bằng 4 số đo cung nhỏ ac bằng a 120 độ b 60 độ c 90 độ d 150 độ',
    facts: ['mid O A B', 'eq OC OA', 'eq BC AB 0.5'],
  },
  v03: {
    say: 'Cho tam giác ABC có AB bằng AC bằng 10 và BC bằng 12 gọi trung điểm của BC là M độ dài AM bằng A 8 B 6 C 4 D 2 căn 11',
    facts: ['eq AB AC', 'eq BC AB 1.2', 'mid M B C'],
  },
  v04: {
    say: 'cho hình thang cân abcd có hai đáy ab bằng 4 cd bằng 10 cạnh bên bằng 5 chiều cao hình thang bằng a 4 b 3 c 5 d 6',
    facts: ['par AB CD', 'conv A B C D', 'eq AD BC', 'eq CD AB 2.5', 'eq AD AB 1.25'],
  },
  v05: {
    say: 'cho hình bình hành ABCD gọi M là điểm chính giữa của cạnh CD đoạn AM cắt đường chéo BD tại I biết BD bằng 12 độ dài DI bằng A 4 B 6 C 3 D 8',
    facts: [...PAR, 'mid M C D', 'on I A M', 'on I B D'],
  },
  v06: {
    say: 'cho tam giác đều abc có cạnh bằng 4 trên cạnh bc lấy điểm m sao cho bm bằng 1 độ dài đoạn am bằng a căn 13 b căn 17 c 3 d căn 15',
    facts: [...EQUI, 'on M B C', 'eq BC BM 4'],
  },
  v07: {
    say: 'Cho đường tròn tâm O bán kính 10 điểm M cách O một khoảng bằng 26 kẻ tiếp tuyến MA đến đường tròn với A là tiếp điểm độ dài MA bằng A 24 B 16 C 36 D 20',
    facts: ['eq OM OA 2.6', 'perp MA OA'],
  },
  v08: {
    say: 'cho hình vuông abcd cạnh 6 gọi trung điểm của ab là m trung điểm của ad là n diện tích tam giác cmn bằng a 13 phẩy 5 b 9 c 18 d 12',
    facts: [...SQ, 'mid M A B', 'mid N A D'],
  },
  v09: {
    say: 'trong mặt phẳng Oxy cho tam giác OAB với O là gốc tọa độ A 4 0 B 0 3 bán kính đường tròn ngoại tiếp tam giác bằng A 2 phẩy 5 B 5 C 3 D 1',
    facts: ['perp OA OB', 'eq OB OA 0.75'],
  },
  v10: {
    say: 'Cho tam giác ABC có góc B bằng 45 độ góc C bằng 30 độ đường cao AH dài 4 độ dài cạnh BC bằng A 4 cộng 4 căn 3 B 8 C 4 căn 3 D 12',
    facts: ['ang ABC 45', 'ang ACB 30', 'foot H A BC', 'on H B C'],
  },
  v11: {
    say: 'cho tứ giác abcd nội tiếp đường tròn đường kính ac biết góc bac bằng 40 độ và góc dac bằng 25 độ số đo góc bcd bằng a 115 độ b 65 độ c 130 độ d 100 độ',
    facts: ['ang ABC 90', 'ang CDA 90', 'conv A B C D', 'ang BAC 40', 'ang DAC 25'],
  },
  v12: {
    say: 'cho hình chữ nhật ABCD trong đó AB gấp đôi BC gọi M là trung điểm của AB số đo góc DMC bằng A 90 độ B 60 độ C 45 độ D 120 độ',
    facts: [...RECT, 'eq AB AD 2', 'mid M A B'],
  },
  v13: {
    say: 'Cho tam giác ABC vuông tại A trung tuyến AM bằng 5 và AB bằng 6 diện tích tam giác ABC bằng A 24 B 48 C 30 D 12',
    facts: ['perp AB AC', 'mid M B C', 'eq AB AM 1.2'],
  },
  v14: {
    say: 'cho nửa đường tròn tâm o đường kính ab gọi c là điểm chính giữa của cung ab và m là một điểm trên cung bc số đo góc amc bằng a 45 độ b 30 độ c 60 độ d 90 độ',
    facts: ['mid O A B', 'perp OC AB', 'eq OC OA', 'eq OM OA', 'conv A B M C'],
  },
  v15: {
    say: 'cho tam giác ABC có AB bằng 9 AC bằng 12 lấy điểm M trên AB sao cho AM bằng 3 qua M kẻ đường thẳng song song với BC cắt AC tại N độ dài AN bằng A 4 B 6 C 3 D 8',
    facts: ['eq AC AB 1.33333', 'on M A B', 'eq AB AM 3', 'on N A C', 'par MN BC'],
  },
  v16: {
    say: 'Cho hai đường tròn tâm O và tâm I cắt nhau tại A và B biết OA bằng 15 IA bằng 13 và AB bằng 24 độ dài đoạn nối tâm OI bằng A 14 B 4 C 28 D 12',
    facts: ['eq OB OA', 'eq IB IA', 'eq OA IA 1.15385', 'eq AB IA 1.84615'],
  },
  v17: {
    say: 'cho hình thoi abcd cạnh 5 có đường chéo ac bằng 6 gọi o là tâm hình thoi kẻ oh vuông góc với ab tại h độ dài oh bằng a 2 phẩy 4 b 3 c 4 d 4 phẩy 8',
    facts: [...RHOM, 'eq AC AB 1.2', 'mid O A C', 'mid O B D', 'foot H O AB'],
  },

  // ---------------------------------------------------------------- phẳng, tự luận
  v18: {
    say: 'cho tam giác ABC nhọn có đường cao AH hạ HD vuông góc với AB tại D và HE vuông góc với AC tại E a chứng minh tứ giác ADHE nội tiếp b chứng minh AD nhân AB bằng AE nhân AC c chứng minh tứ giác BDEC nội tiếp',
    facts: ['foot H A BC', 'on H B C', 'foot D H AB', 'foot E H AC', 'on D A B', 'on E A C'],
  },
  v19: {
    say: 'cho đường tròn tâm o và điểm a nằm ngoài đường tròn sao cho oa bằng hai lần bán kính từ a vẽ hai tiếp tuyến ab ac với b c là tiếp điểm a chứng minh tứ giác aboc nội tiếp b chứng minh tam giác abc đều c đoạn oa cắt đường tròn tại i chứng minh i là tâm đường tròn nội tiếp tam giác abc',
    facts: ['eq OB OC', 'eq OA OB 2', 'perp AB OB', 'perp AC OC'],
  },
  v20: {
    say: 'Cho tam giác ABC vuông tại A lấy M là trung điểm của AC dựng đường tròn đường kính MC đường tròn này cắt BC tại E a chứng minh tứ giác ABEM nội tiếp b đường thẳng BM cắt đường tròn tại D chứng minh góc ACB bằng góc ADB',
    facts: ['perp AB AC', 'mid M A C', 'on E B C', 'perp ME BC'],
  },
  v21: {
    say: 'cho hình vuông abcd gọi m là trung điểm của cạnh ab trên tia đối của tia cb lấy điểm n sao cho cn bằng am a chứng minh tam giác dmn vuông cân b gọi i là trung điểm của mn chứng minh ba điểm a i c thẳng hàng',
    facts: [...SQ, 'mid M A B', 'on C B N', 'eq CN AM'],
  },
  v22: {
    say: 'cho tam giác ABC cân tại A có hai đường trung tuyến BM và CN cắt nhau tại G a chứng minh BM bằng CN b gọi H là trung điểm của BC chứng minh ba điểm A G H thẳng hàng c chứng minh MN song song với BC',
    facts: ['eq AB AC', 'mid M A C', 'mid N A B', 'on G B M', 'on G C N'],
  },
  v23: {
    say: 'Cho đường tròn tâm O đường kính AB trên tiếp tuyến tại B lấy điểm C đoạn AC cắt đường tròn tại D a chứng minh BD vuông góc với AC b chứng minh AB bình phương bằng AD nhân AC c gọi E là trung điểm của BC chứng minh DE là tiếp tuyến của đường tròn',
    facts: ['mid O A B', 'perp CB AB', 'on D A C', 'eq OD OA'],
  },
  v24: {
    say: 'cho tam giác abc vuông tại a biết ab bằng một nửa bc tia phân giác góc b cắt ac tại d gọi m là trung điểm của bc a chứng minh tam giác abd bằng tam giác mbd b chứng minh dm vuông góc với bc c tính số đo góc c',
    facts: ['perp AB AC', 'eq BC AB 2', 'on D A C', 'ang ABD 30', 'ang DBC 30', 'mid M B C'],
  },
  v25: {
    say: 'cho tam giác ABC có ba góc nhọn AB nhỏ hơn AC ba đường cao AD BE CF đồng quy tại H gọi M là trung điểm của BC và I là trung điểm của AH a chứng minh tứ giác BFHD nội tiếp b chứng minh IE vuông góc với ME c chứng minh năm điểm D E F M I cùng nằm trên một đường tròn',
    facts: ['foot D A BC', 'foot E B AC', 'foot F C AB', 'on D B C', 'on E A C', 'on F A B', 'on H A D', 'on H B E', 'on H C F', 'mid M B C', 'mid I A H'],
  },
  v26: {
    say: 'cho hình bình hành abcd có góc a nhọn hạ ah và ck cùng vuông góc với đường chéo bd tại h và k a chứng minh ah song song với ck b chứng minh tứ giác ahck là hình bình hành c gọi o là trung điểm của hk chứng minh a o c thẳng hàng',
    facts: [...PAR, 'foot H A BD', 'foot K C BD'],
  },
  v27: {
    say: 'Cho nửa đường tròn tâm O đường kính AB bằng 2R điểm C trên nửa đường tròn sao cho góc CAB bằng 30 độ tiếp tuyến của nửa đường tròn tại C cắt đường thẳng AB tại M a chứng minh tam giác ACM cân b chứng minh MB nhân MA bằng MC bình phương c tính độ dài MC theo R',
    facts: ['mid O A B', 'eq OC OA', 'ang CAB 30', 'perp MC OC', 'line M A B'],
  },
  v28: {
    say: 'cho tam giác ABC vuông ở A đường cao AH vẽ đường tròn tâm A bán kính AH từ B và C kẻ các tiếp tuyến BD CE với đường tròn trong đó D E là tiếp điểm khác H a chứng minh ba điểm D A E thẳng hàng b chứng minh BD cộng CE bằng BC c chứng minh DE tiếp xúc với đường tròn đường kính BC',
    facts: ['perp AB AC', 'foot H A BC', 'on H B C', 'eq AD AH', 'eq AE AH', 'perp BD AD', 'perp CE AE', 'conv B C E D'],
  },
  v29: {
    say: 'cho hình thang abcd có ab song song với cd hai đường chéo cắt nhau tại o biết ab bằng 4 và cd bằng 9 và góc dab bằng góc dbc a chứng minh tam giác oab đồng dạng với tam giác ocd b chứng minh tam giác abd đồng dạng với tam giác bdc c tính độ dài bd',
    facts: ['par AB CD', 'conv A B C D', 'eq CD AB 2.25', 'on O A C', 'on O B D', 'eq BD AB 1.5'],
  },
  v30: {
    say: 'Trong mặt phẳng tọa độ Oxy cho hình bình hành ABCD với A 0 0 B 6 0 D 2 4 gọi M là trung điểm của BC a tìm tọa độ đỉnh C b viết phương trình đường thẳng AM c tính diện tích hình bình hành',
    facts: [...PAR, 'ang DAB 63.435', 'eq AD AB 0.74536', 'mid M B C'],
  },
  v31: {
    say: 'cho tam giác abc đều nội tiếp đường tròn tâm o gọi m là điểm chính giữa của cung nhỏ bc a chứng minh ba điểm a o m thẳng hàng b chứng minh tứ giác obmc là hình thoi',
    facts: [...EQUI, 'eq OA OB', 'eq OB OC', 'eq OM OA', 'eq MB MC', 'conv A B M C'],
  },
  v32: {
    say: 'cho tam giác ABC gọi D là điểm trên cạnh BC sao cho BD bằng một phần ba BC và E là trung điểm của AD tia BE cắt AC tại F a chứng minh AF bằng một phần tư AC b biết diện tích tam giác ABC bằng 60 tính diện tích tam giác ABE',
    facts: ['on D B C', 'eq BC BD 3', 'mid E A D', 'on F A C', 'line F B E'],
  },
  v33: {
    say: 'Cho đường tròn tâm O và dây AB không đi qua tâm gọi I là trung điểm của AB tiếp tuyến tại A cắt tia OI tại M a chứng minh MB là tiếp tuyến của đường tròn b kẻ đường kính AC chứng minh BC song song với OM c biết OA bằng 5 và AB bằng 8 tính MA',
    facts: ['eq OA OB', 'mid I A B', 'eq AB OA 1.6', 'perp MA OA', 'line M O I'],
  },
  v34: {
    say: 'cho tam giác abc vuông cân tại a dựng phía ngoài tam giác hình vuông bcde gọi m là giao điểm của bd và ce a chứng minh tứ giác abmc là hình vuông b chứng minh ba điểm a m và trung điểm của bc thẳng hàng',
    facts: ['perp AB AC', 'eq AB AC', 'eq BC CD', 'eq CD DE', 'eq DE EB', 'ang CBE 90', 'ang BCD 90', 'conv B C D E', 'line M B D', 'line M C E'],
  },
  v35: {
    say: 'cho đường tròn tâm O đường kính AB lấy điểm H nằm giữa O và A sao cho AH bằng một nửa OA qua H dựng dây CD vuông góc với AB a chứng minh tam giác OAC đều b chứng minh tứ giác OCAD là hình thoi c tiếp tuyến tại C cắt tia OA ở M chứng minh A là trung điểm của OM',
    facts: ['mid O A B', 'mid H O A', 'eq OC OA', 'eq OD OA', 'perp CD AB', 'line H C D'],
  },
};
