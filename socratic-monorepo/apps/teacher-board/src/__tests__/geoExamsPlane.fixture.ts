/** Đề hình phẳng (lớp 7–10) như máy nghe trả về, kèm dữ kiện đề CHO để chấm hình bằng unmetFacts (xem geoFacts.ts). */
export const PLANE: Record<string, {say: string; facts: string[]}> = {
  p01: {
    say: 'cho tam giác ABC vuông tại A đường cao AH biết AB bằng 6 cm AC bằng 8 cm tính BC AH BH và CH',
    facts: ['ang BAC 90', 'foot H A BC', 'on H B C', 'eq AB AC 0.75'],
  },
  p02: {
    say: 'cho tam giác abc nhọn nội tiếp đường tròn tâm o các đường cao ad be cf cắt nhau tại h chứng minh tứ giác bfec nội tiếp và chứng minh oa vuông góc với ef',
    facts: ['on D B C', 'on E C A', 'on F A B', 'foot D A BC', 'foot E B CA', 'foot F C AB', 'on H A D', 'on H B E', 'on H C F', 'eq OA OB', 'eq OB OC'],
  },
  p03: {
    say: 'cho đường tròn tâm O bán kính R và điểm A nằm ngoài đường tròn từ A kẻ hai tiếp tuyến AB AC với đường tròn B C là các tiếp điểm gọi H là giao điểm của OA và BC chứng minh OA vuông góc với BC',
    facts: ['eq OB OC', 'perp AB OB', 'perp AC OC', 'line H O A', 'line H B C'],
  },
  p04: {
    say: 'cho nửa đường tròn tâm O đường kính AB lấy điểm C thuộc nửa đường tròn kẻ CH vuông góc với AB tại H gọi M là trung điểm của CH chứng minh tam giác ABC vuông',
    facts: ['mid O A B', 'eq OC OA', 'foot H C AB', 'on H A B', 'mid M C H'],
  },
  p05: {
    say: 'cho hình bình hành ABCD gọi E F lần lượt là trung điểm của AB và CD chứng minh tứ giác DEBF là hình bình hành và AF song song với CE',
    facts: ['par AB CD', 'par AD BC', 'conv A B C D', 'mid E A B', 'mid F C D'],
  },
  p06: {
    say: 'cho tam giác ABC cân tại A đường phân giác AD gọi E F lần lượt là hình chiếu của D trên AB và AC chứng minh DE bằng DF',
    facts: ['eq AB AC', 'mid D B C', 'foot E D AB', 'foot F D AC'],
  },
  p07: {
    say: 'cho hình thang cân ABCD đáy AB song song với CD AB nhỏ hơn CD kẻ các đường cao AH BK chứng minh DH bằng CK',
    facts: ['par AB CD', 'eq AD BC', 'conv A B C D', 'foot H A CD', 'foot K B CD', 'on H D C', 'on K D C'],
  },
  p08: {
    say: 'cho hình vuông ABCD cạnh 4 cm gọi M N lần lượt là trung điểm của AB và BC gọi I là giao điểm của CM và DN chứng minh CM vuông góc với DN',
    facts: ['eq AB BC', 'eq BC CD', 'eq CD DA', 'ang ABC 90', 'conv A B C D', 'mid M A B', 'mid N B C', 'on I C M', 'on I D N'],
  },
  p09: {
    say: 'cho tam giác ABC có góc A bằng 60 độ AB bằng 5 AC bằng 8 tính độ dài cạnh BC và bán kính đường tròn ngoại tiếp tam giác',
    facts: ['ang BAC 60', 'eq AB AC 0.625'],
  },
  p10: {
    say: 'cho tam giác ABC trung tuyến AM gọi G là trọng tâm trên tia đối của tia MG lấy điểm D sao cho MD bằng MG chứng minh BGCD là hình bình hành',
    facts: ['mid M B C', 'cen G A B C', 'mid M G D'],
  },
  p11: {
    say: 'trong mặt phẳng tọa độ Oxy cho tam giác ABC có A 1 2 B 3 4 C 5 0 viết phương trình đường cao AH và tìm tọa độ trọng tâm G',
    facts: ['eq AB AC 0.6325', 'eq AC BC'],
  },
  p12: {
    say: 'cho hình chữ nhật ABCD có AB bằng 8 cm BC bằng 6 cm kẻ AH vuông góc với BD tại H gọi M N lần lượt là trung điểm của DH và BC chứng minh AM vuông góc với MN',
    facts: ['ang ABC 90', 'ang BCD 90', 'ang CDA 90', 'conv A B C D', 'eq AB BC 1.3333', 'foot H A BD', 'mid M D H', 'mid N B C'],
  },
  p13: {
    say: 'cho đường tròn tâm O đường kính AB bằng 10 cm dây CD vuông góc với AB tại H biết AH bằng 2 cm tính độ dài dây CD',
    facts: ['mid O A B', 'eq OC OA', 'eq OD OA', 'perp CD AB', 'on H A B', 'on H C D', 'eq AH AB 0.2'],
  },
  p14: {
    say: 'cho tam giác ABC vuông tại A có AB nhỏ hơn AC đường trung trực của BC cắt AC tại D và cắt BC tại M chứng minh tam giác CMD đồng dạng với tam giác CAB',
    facts: ['ang BAC 90', 'mid M B C', 'perp MD BC', 'on D A C'],
  },
  p15: {
    say: 'cho hình thoi ABCD có góc A bằng 60 độ gọi O là giao điểm hai đường chéo kẻ OE vuông góc với AB chứng minh tam giác ABD đều',
    facts: ['eq AB BC', 'eq BC CD', 'eq CD DA', 'conv A B C D', 'ang DAB 60', 'mid O A C', 'mid O B D', 'foot E O AB'],
  },
  q01: {
    say: 'cho tam giác abc vuông tại a đường cao ah biết bh bằng 4 và ch bằng 9 độ dài đường cao ah bằng a 6 b 13 c 36 d căn 13',
    facts: ['ang BAC 90', 'foot H A BC', 'on H B C', 'eq BH CH 0.4444'],
  },
  q02: {
    say: 'Cho tam giác ABC đều cạnh 6 nội tiếp đường tròn tâm O bán kính đường tròn đó bằng A 2 căn 3 B 3 căn 3 C căn 3 D 6',
    facts: ['eq AB BC', 'eq BC CA', 'eq OA OB', 'eq OB OC'],
  },
  q03: {
    say: 'cho đường tròn tâm o bán kính 5 dây ab bằng 8 khoảng cách từ tâm o đến dây ab bằng a 3 b 4 c 5 d 6',
    facts: ['eq OA OB', 'eq AB OA 1.6'],
  },
  q04: {
    say: 'Từ điểm M nằm ngoài đường tròn tâm O kẻ hai tiếp tuyến MA MB với A B là tiếp điểm biết góc AMB bằng 50 độ số đo góc AOB bằng A 50 độ B 100 độ C 130 độ D 90 độ',
    facts: ['eq OA OB', 'perp MA OA', 'perp MB OB', 'ang AMB 50'],
  },
  q05: {
    say: 'cho tứ giác abcd nội tiếp đường tròn tâm o có góc a bằng 80 độ số đo góc c bằng a 80 độ b 100 độ c 120 độ d 160 độ',
    facts: ['eq OA OB', 'eq OB OC', 'eq OC OD', 'conv A B C D', 'ang DAB 80'],
  },
  q06: {
    say: 'Cho hình thang ABCD có hai đáy AB và CD với AB bằng 6 CD bằng 10 gọi M N lần lượt là trung điểm của AD và BC độ dài đoạn MN bằng A 8 B 16 C 4 D 2',
    facts: ['par AB CD', 'conv A B C D', 'eq AB CD 0.6', 'mid M A D', 'mid N B C'],
  },
  q07: {
    say: 'cho tam giác abc có m n lần lượt là trung điểm của ab và ac biết bc bằng 12 độ dài mn bằng a 24 b 12 c 6 d 4',
    facts: ['mid M A B', 'mid N A C'],
  },
  q08: {
    say: 'Cho hình thoi ABCD có hai đường chéo AC bằng 16 và BD bằng 12 độ dài cạnh hình thoi bằng A 10 B 14 C 20 D 28',
    facts: ['eq AB BC', 'eq BC CD', 'eq CD DA', 'conv A B C D', 'eq AC BD 1.3333'],
  },
  q09: {
    say: 'cho tam giác abc có trung tuyến am bằng 9 gọi g là trọng tâm của tam giác độ dài đoạn ag bằng a 3 b 6 c 4 phẩy 5 d 9',
    facts: ['mid M B C', 'cen G A B C', 'on G A M'],
  },
  q10: {
    say: 'Cho đường tròn tâm O đường kính AB điểm C thuộc đường tròn sao cho góc CAB bằng 30 độ số đo góc ABC bằng A 30 độ B 45 độ C 60 độ D 90 độ',
    facts: ['mid O A B', 'eq OC OA', 'ang CAB 30'],
  },
  q11: {
    say: 'cho hình chữ nhật abcd có ab bằng 4 bc bằng 3 bán kính đường tròn đi qua 4 đỉnh của hình chữ nhật là a 5 b 2 phẩy 5 c 3 phẩy 5 d 7',
    facts: ['ang ABC 90', 'ang BCD 90', 'ang CDA 90', 'conv A B C D', 'eq AB BC 1.3333'],
  },
  q12: {
    say: 'Cho tam giác ABC vuông tại A có góc B bằng 60 độ và BC bằng 10 độ dài cạnh AB bằng A 5 B 5 căn 3 C 10 căn 3 D 8',
    facts: ['ang BAC 90', 'ang ABC 60'],
  },
  q13: {
    say: 'cho tam giác abc cân tại a có góc a bằng 40 độ đường phân giác của góc b cắt cạnh ac tại d số đo góc bdc bằng a 75 độ b 70 độ c 110 độ d 105 độ',
    facts: ['eq AB AC', 'ang BAC 40', 'on D A C', 'ang ABD 35', 'ang DBC 35'],
  },
  q14: {
    say: 'Cho đường tròn tâm O và điểm A ở ngoài đường tròn kẻ tiếp tuyến AT và cát tuyến ABC với đường tròn biết AB bằng 4 và AC bằng 9 độ dài AT bằng A 6 B 13 C 5 D 36',
    facts: ['eq OT OB', 'eq OB OC', 'perp AT OT', 'on B A C', 'eq AB AC 0.4444'],
  },
  q15: {
    say: 'cho tam giác abc nhọn có ab nhỏ hơn ac các đường cao bd và ce cắt nhau tại h gọi m là trung điểm của bc và k là điểm đối xứng với h qua m a chứng minh tứ giác bhck là hình bình hành b chứng minh bk vuông góc với ab c chứng minh tam giác ade đồng dạng với tam giác abc',
    facts: ['foot D B AC', 'foot E C AB', 'on D A C', 'on E A B', 'on H B D', 'on H C E', 'mid M B C', 'mid M H K'],
  },
  q16: {
    say: 'Cho tam giác ABC vuông tại A đường cao AH gọi D và E lần lượt là hình chiếu của H trên AB và AC gọi M là trung điểm của BC a chứng minh tứ giác ADHE là hình chữ nhật b chứng minh AM vuông góc với DE c biết AB bằng 9 và AC bằng 12 tính DE',
    facts: ['ang BAC 90', 'foot H A BC', 'on H B C', 'foot D H AB', 'foot E H AC', 'mid M B C', 'eq AB AC 0.75'],
  },
  q17: {
    say: 'cho đường tròn tâm o đường kính ab trên tiếp tuyến tại a lấy điểm m khác a từ m kẻ tiếp tuyến thứ hai mc với đường tròn c là tiếp điểm gọi h là giao điểm của om và ac đoạn mb cắt đường tròn tại d a chứng minh om vuông góc với ac b chứng minh md nhân mb bằng mh nhân mo c chứng minh góc mhd bằng góc mbo',
    facts: ['mid O A B', 'perp MA AB', 'eq OC OA', 'perp MC OC', 'on H O M', 'on H A C', 'on D M B', 'eq OD OA'],
  },
  q18: {
    say: 'Cho nửa đường tròn tâm O đường kính AB kẻ hai tiếp tuyến Ax By cùng phía với nửa đường tròn lấy điểm M thuộc nửa đường tròn tiếp tuyến tại M cắt Ax tại C và cắt By tại D a chứng minh CD bằng AC cộng BD b chứng minh góc COD vuông c chứng minh tích AC nhân BD không đổi',
    facts: ['mid O A B', 'eq OM OA', 'perp CA AB', 'perp DB AB', 'on M C D', 'perp CD OM'],
  },
  q19: {
    say: 'cho tam giác abc nhọn nội tiếp đường tròn tâm o đường phân giác của góc a cắt đường tròn tại điểm thứ hai là d gọi i là giao điểm của od và bc a chứng minh d là điểm chính giữa cung bc b chứng minh od vuông góc với bc c chứng minh db bằng dc',
    facts: ['eq OA OB', 'eq OB OC', 'eq OD OA', 'eq DB DC', 'on I O D', 'on I B C'],
  },
  q20: {
    say: 'Cho hình vuông ABCD gọi E là điểm trên cạnh BC trên tia đối của tia DC lấy điểm F sao cho DF bằng BE a chứng minh tam giác ABE bằng tam giác ADF b chứng minh tam giác AEF vuông cân c gọi I là trung điểm của EF chứng minh ba điểm B D I thẳng hàng',
    facts: ['eq AB BC', 'eq BC CD', 'eq CD DA', 'ang ABC 90', 'conv A B C D', 'on E B C', 'on D F C', 'eq DF BE', 'mid I E F'],
  },
  q21: {
    say: 'cho tam giác abc dựng ra phía ngoài tam giác các hình vuông abde và acfg gọi m là trung điểm của bc a chứng minh bg bằng ce b chứng minh bg vuông góc với ce c chứng minh am vuông góc với eg',
    facts: ['eq AB BD', 'eq BD DE', 'eq DE EA', 'ang ABD 90', 'ang BAE 90', 'conv A B D E', 'eq AC CF', 'eq CF FG', 'eq FG GA', 'ang ACF 90', 'ang CAG 90', 'conv A C F G', 'mid M B C'],
  },
  q22: {
    say: 'Cho tam giác ABC nhọn ở phía ngoài tam giác vẽ các tam giác đều ABD và ACE gọi I là giao điểm của BE và CD a chứng minh BE bằng CD b tính số đo góc BIC c chứng minh IA là phân giác của góc DIE',
    facts: ['eq AB BD', 'eq BD DA', 'eq AC CE', 'eq CE EA', 'on I B E', 'on I C D'],
  },
  q23: {
    say: 'cho tam giác abc vuông tại a có góc b bằng 60 độ tia phân giác của góc b cắt ac tại d kẻ de vuông góc với bc tại e a chứng minh tam giác abd bằng tam giác ebd b chứng minh tam giác abe đều c so sánh ad và dc',
    facts: ['ang BAC 90', 'ang ABC 60', 'on D A C', 'ang ABD 30', 'ang DBC 30', 'foot E D BC', 'on E B C'],
  },
  q24: {
    say: 'Cho tam giác ABC cân tại A trên tia đối của tia BC lấy điểm D trên tia đối của tia CB lấy điểm E sao cho BD bằng CE a chứng minh tam giác ADE cân b kẻ BH vuông góc với AD và CK vuông góc với AE chứng minh BH bằng CK c gọi O là giao điểm của BH và CK tam giác OBC là tam giác gì',
    facts: ['eq AB AC', 'on B D C', 'on C B E', 'eq BD CE', 'foot H B AD', 'foot K C AE', 'line O B H', 'line O C K'],
  },
  q25: {
    say: 'cho hình bình hành abcd gọi o là giao điểm của hai đường chéo qua o kẻ một đường thẳng cắt ab tại m và cắt cd tại n a chứng minh om bằng on b chứng minh tứ giác amcn là hình bình hành',
    facts: ['par AB CD', 'par AD BC', 'conv A B C D', 'on O A C', 'on O B D', 'on M A B', 'on N C D', 'on O M N'],
  },
  q26: {
    say: 'Cho tam giác ABC trọng tâm G qua G kẻ đường thẳng song song với BC cắt AB tại D và cắt AC tại E gọi M là trung điểm của BC a chứng minh ba điểm A G M thẳng hàng b tính tỉ số AD trên AB c chứng minh G là trung điểm của DE',
    facts: ['cen G A B C', 'on D A B', 'on E A C', 'on G D E', 'par DE BC', 'mid M B C'],
  },
  q27: {
    say: 'cho tam giác abc nội tiếp đường tròn tâm o đường kính ak gọi h là trực tâm của tam giác abc và m là trung điểm của bc a chứng minh bhck là hình bình hành b chứng minh ba điểm h m k thẳng hàng c chứng minh ah bằng 2 om',
    facts: ['eq OA OB', 'eq OB OC', 'mid O A K', 'perp AH BC', 'perp BH AC', 'perp CH AB', 'mid M B C'],
  },
  q28: {
    say: 'Cho tam giác ABC ngoại tiếp đường tròn tâm I đường tròn đó tiếp xúc với các cạnh BC CA AB lần lượt tại D E F biết góc A bằng 90 độ AB bằng 3 AC bằng 4 a tính BC b chứng minh tứ giác AEIF là hình vuông c tính bán kính đường tròn nội tiếp',
    facts: ['ang BAC 90', 'eq AB AC 0.75', 'on D B C', 'on E C A', 'on F A B', 'foot D I BC', 'foot E I CA', 'foot F I AB', 'eq ID IE', 'eq IE IF'],
  },
  q29: {
    say: 'cho đường tròn tâm o và dây bc không đi qua tâm điểm a di động trên cung lớn bc các đường cao be và cf của tam giác abc cắt nhau tại h đường thẳng ef cắt đường tròn tại m và n a chứng minh tứ giác bcef nội tiếp b chứng minh am bằng an c chứng minh am bình phương bằng af nhân ab',
    facts: ['eq OA OB', 'eq OB OC', 'foot E B AC', 'foot F C AB', 'on E A C', 'on F A B', 'on H B E', 'on H C F', 'line M E F', 'line N E F', 'eq OM OA', 'eq ON OA'],
  },
  q30: {
    say: 'Cho đường tròn tâm O đường kính AB và điểm C nằm giữa O và B gọi M là trung điểm của AC qua M kẻ dây DE vuông góc với AB a chứng minh tứ giác ADCE là hình thoi b gọi K là giao điểm của DC và BE chứng minh tứ giác DMKB nội tiếp',
    facts: ['mid O A B', 'on C O B', 'mid M A C', 'perp DE AB', 'on M D E', 'eq OD OA', 'eq OE OA', 'line K D C', 'line K B E'],
  },
  q31: {
    say: 'cho tam giác abc vuông tại a ab nhỏ hơn ac lấy điểm m trên cạnh ac vẽ đường tròn đường kính mc cắt bc tại n đường thẳng bm cắt đường tròn đó tại d a chứng minh tứ giác badc nội tiếp b chứng minh mn vuông góc với bc c chứng minh ca là phân giác của góc ncd',
    facts: ['ang BAC 90', 'on M A C', 'on N B C', 'perp MN BC', 'line D B M', 'perp BD CD'],
  },
  q32: {
    say: 'Cho hình vuông ABCD cạnh 6 gọi E là trung điểm của cạnh BC đường thẳng AE cắt đường thẳng CD tại F qua A kẻ đường thẳng vuông góc với AE cắt đường thẳng CD tại K a chứng minh AK bằng AE b tính diện tích tam giác AKF',
    facts: ['eq AB BC', 'eq BC CD', 'eq CD DA', 'ang ABC 90', 'conv A B C D', 'mid E B C', 'line F A E', 'line F C D', 'perp AK AE', 'line K C D'],
  },
  q33: {
    say: 'cho hình thang vuông abcd vuông tại a và d có ab bằng 2 ad bằng 2 và cd bằng 4 kẻ bh vuông góc với cd tại h gọi m là trung điểm của bc a chứng minh abhd là hình vuông b chứng minh tam giác bdc vuông cân',
    facts: ['ang DAB 90', 'ang CDA 90', 'par AB CD', 'conv A B C D', 'eq AB AD', 'eq AB CD 0.5', 'foot H B CD', 'on H C D', 'mid M B C'],
  },
  q34: {
    say: 'Cho đường tròn tâm O đường kính AB lấy điểm M là điểm chính giữa cung AB và điểm N thuộc cung nhỏ MB tia AN cắt tia BM tại C gọi D là giao điểm của AM và BN a chứng minh tứ giác MDNC nội tiếp b chứng minh CD vuông góc với AB',
    facts: ['mid O A B', 'perp OM AB', 'eq OM OA', 'eq ON OA', 'line C A N', 'line C B M', 'line D A M', 'line D B N'],
  },
  q35: {
    say: 'cho tam giác abc đường trung trực của ab và đường trung trực của ac cắt nhau tại o gọi d là trung điểm của ab e là trung điểm của ac và m là trung điểm của bc a chứng minh ob bằng oc b chứng minh om vuông góc với bc',
    facts: ['mid D A B', 'mid E A C', 'perp OD AB', 'perp OE AC', 'mid M B C'],
  },
  q36: {
    say: 'Cho tam giác ABC vuông cân tại A gọi M là trung điểm của BC lấy điểm D thuộc đoạn BM kẻ BH và CK cùng vuông góc với đường thẳng AD tại H và K a chứng minh BH bằng AK b chứng minh tam giác MHK vuông cân',
    facts: ['ang BAC 90', 'eq AB AC', 'mid M B C', 'on D B M', 'foot H B AD', 'foot K C AD', 'line H A D', 'line K A D'],
  },
  q37: {
    say: 'cho hình chữ nhật abcd có ab bằng 2 ad gọi e là trung điểm của ab và f là trung điểm của cd gọi m là giao điểm của af và de n là giao điểm của bf và ce a chứng minh aefd là hình vuông b chứng minh emfn là hình vuông',
    facts: ['ang ABC 90', 'ang BCD 90', 'ang CDA 90', 'conv A B C D', 'eq AB AD 2', 'mid E A B', 'mid F C D', 'on M A F', 'on M D E', 'on N B F', 'on N C E'],
  },
  q38: {
    say: 'Cho tam giác ABC nhọn đường cao AH gọi M N lần lượt là trung điểm của AB và AC gọi D là điểm đối xứng của H qua M và E là điểm đối xứng của H qua N a chứng minh AHBD là hình chữ nhật b chứng minh ba điểm D A E thẳng hàng c chứng minh BDEC là hình chữ nhật',
    facts: ['foot H A BC', 'on H B C', 'mid M A B', 'mid N A C', 'mid M H D', 'mid N H E'],
  },
  q39: {
    say: 'cho nửa đường tròn tâm o đường kính ab bằng 2r c là điểm chính giữa của cung ab lấy điểm m thuộc cung bc kẻ ch vuông góc với am tại h gọi i là giao điểm của oh và bc a chứng minh tứ giác acho nội tiếp b chứng minh tam giác chm vuông cân',
    facts: ['mid O A B', 'eq OC OA', 'perp OC AB', 'eq OM OA', 'foot H C AM', 'on H A M', 'line I O H', 'line I B C'],
  },
  q40: {
    say: 'Cho tam giác ABC đều đường cao AH lấy điểm M bất kì trên cạnh BC kẻ MP vuông góc với AB và MQ vuông góc với AC gọi O là trung điểm của AM a chứng minh năm điểm A P M H Q cùng thuộc một đường tròn b tứ giác OPHQ là hình gì c tìm vị trí của M để PQ nhỏ nhất',
    facts: ['eq AB BC', 'eq BC CA', 'foot H A BC', 'on H B C', 'on M B C', 'foot P M AB', 'foot Q M AC', 'on P A B', 'on Q A C', 'mid O A M'],
  },
};
