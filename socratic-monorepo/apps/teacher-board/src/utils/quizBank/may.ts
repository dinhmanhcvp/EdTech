/** Các mô hình có bộ dựng riêng. Cách viết: xem `quizBank/index.ts`. */
export const MAY = String.raw`
# PHYS_PROJECTILE
@ Vật lí 10 · Chuyển động ném
? Tách hai phương độc lập. Ngang: x = v₀cos α·t. Đứng: vᵧ = v₀sin α − gt, y = v₀sin α·t − ½gt². Tầm cao H = (v₀sin α)²/(2g).
= Một quả bóng được ném xiên, bỏ qua sức cản không khí. | Tách thành hai chuyển động: ngang và đứng. Lực nào tác dụng theo từng phương?
+ Thành phần vận tốc theo phương ngang không đổi trong suốt lúc bay | Không có lực theo phương ngang
- Tại điểm cao nhất, gia tốc của bóng bằng 0 | Trọng lực vẫn tác dụng nên gia tốc vẫn là g hướng xuống
+ Ném góc 30° và 60° cùng tốc độ thì tầm xa bằng nhau | Hai góc phụ nhau cho cùng tầm xa trên mặt đất phẳng
- Trong lúc bay có lực ném tiếp tục đẩy bóng về phía trước | Rời tay rồi thì chỉ còn trọng lực, bóng đi ngang nhờ quán tính
~ Cùng lúc, một viên bi được thả rơi, một viên khác được bắn ngang từ cùng độ cao. An chắc chắn viên thả rơi chạm đất trước vì “đường đi ngắn hơn”. Lập luận nào bác bỏ? | Theo phương đứng, hai viên có vận tốc đầu và gia tốc giống nhau không? | Cả hai có vận tốc đầu theo phương đứng bằng 0 và cùng gia tốc g nên chạm đất cùng lúc. Vận tốc ngang không ảnh hưởng thời gian rơi.
> Chỉ xét phương thẳng đứng: vận tốc đầu của mỗi viên bi là bao nhiêu? | Gia tốc theo phương ấy của mỗi viên là bao nhiêu? | Đường đi dài hơn có nói gì về thời gian khi hai phương độc lập với nhau?
* Theo phương đứng hai viên rơi hệt nhau nên chạm đất cùng lúc
. Viên bắn ngang bay nhanh hơn nên luôn chạm đất trước
. Viên thả rơi nặng hơn nên mới chạm đất trước
! Ném bóng với tốc độ 20 m/s, góc 30° so với phương ngang, lấy g = 10 m/s². Độ cao lớn nhất và thời gian bay (về lại độ cao ném) là bao nhiêu? | Tính thành phần đứng của vận tốc đầu trước. | Thành phần đứng 10 m/s: lên cao nhất sau 1 s, độ cao 5 m, bay tổng cộng 2 s.
> v₀sin α bằng bao nhiêu? | Lên tới đỉnh thì vᵧ = 0: mất bao lâu, lên cao bao nhiêu? | Thời gian lên và thời gian xuống có bằng nhau khi về lại độ cao ném không?
* 5 m và 2 s
. 20 m và 4 s
. 5 m và 1 s
. 15 m và 2 s

# PHYS_PENDULUM
@ Vật lí 11 · Dao động điều hòa, dao động tắt dần
? T = 2π√(l/g) khi góc lệch nhỏ. Đồng hồ quả lắc đếm số dao động rồi đổi ra thời gian. Sai số của phép đo n chu kì được chia cho n.
= Con lắc đơn dao động với góc nhỏ. | Chu kì phụ thuộc những gì? Thử thay từng thứ một trong đầu.
+ Tăng chiều dài dây gấp bốn thì chu kì tăng gấp đôi | Chu kì tỉ lệ với căn bậc hai của chiều dài
- Quả nặng gấp đôi thì dao động nhanh gấp đôi | Chu kì không phụ thuộc khối lượng
+ Tại vị trí thấp nhất, động năng lớn nhất | Thế năng đã chuyển hết thành động năng
- Khi có lực cản không khí, chu kì giảm dần về 0 | Biên độ giảm dần, chu kì gần như không đổi
~ Nhóm em đo chu kì bằng cách bấm giờ một dao động, ba lần được 1,8; 2,2; 1,9 s. Cách nào cải thiện mà không cần mua đồng hồ mới? | Sai số bấm tay gần như cố định mỗi lần đo. Làm sao chia nhỏ nó ra? | Đo thời gian 20 dao động rồi chia 20: sai số bấm giờ được chia cho 20.
> Mỗi lần bấm, sai số khoảng bao nhiêu giây, có phụ thuộc đo một hay nhiều dao động không? | Nếu đo n dao động rồi chia cho n thì phần sai số của mỗi chu kì thế nào? | Phương án nào làm được điều đó với đồng hồ đang có?
* Đo thời gian 20 dao động rồi chia cho 20
. Kéo con lắc lệch góc thật lớn để dễ nhìn
. Bấm giờ một dao động nhưng nhờ người nhanh tay hơn
! Con lắc đồng hồ chạy đúng ở mặt đất. Đưa lên Mặt Trăng, nơi g chỉ bằng khoảng 1/6 ở Trái Đất, thì sau 1 giờ thật nó chỉ khoảng bao nhiêu phút? | Đồng hồ quả lắc đo thời gian bằng cách đếm dao động. T = 2π√(l/g): g nhỏ đi thì mỗi dao động dài ra hay ngắn lại? | Chu kì dài gấp khoảng 2,45 lần nên đồng hồ chạy chậm, chỉ khoảng 60 : 2,45 ≈ 24 phút.
> Trong T = 2π√(l/g), g còn 1/6 thì T nhân với bao nhiêu? | Đồng hồ đếm dao động: trong 1 giờ thật nó đếm được nhiều hay ít hơn trước? | Lấy 60 phút chia cho tỉ số em vừa tìm.
* 24 phút
. 10 phút
. 60 phút
. 147 phút

# PHYS_OPTICS_LENS
@ Khoa học tự nhiên 9 · Thấu kính
? 1/f = 1/d + 1/d′; số phóng đại k = −d′/d. d′ > 0 là ảnh thật, d′ < 0 là ảnh ảo. Năng lượng được bảo toàn: thấu kính chỉ đổi hướng tia sáng.
= Thấu kính hội tụ có tiêu cự 10 cm. | So khoảng cách vật với tiêu cự: ngoài hay trong tiêu điểm?
+ Vật cách thấu kính 30 cm cho ảnh thật, ngược chiều | Vật nằm ngoài tiêu cự
- Ảnh ảo hứng được trên màn | Ảnh ảo không hứng được trên màn, chỉ nhìn thấy qua kính
+ Vật cách thấu kính 20 cm cho ảnh cao bằng vật | Vật ở hai lần tiêu cự
- Che nửa thấu kính thì ảnh chỉ còn một nửa | Ảnh vẫn đủ nhưng tối hơn
~ Dùng kính lúp phơi nắng làm cháy lá khô. Chi nói: “Kính lúp tạo thêm nhiệt cho nắng.” Nói thế nào đúng với bảo toàn năng lượng? | Tổng năng lượng nắng đi qua kính có tăng không? Nó được dồn vào đâu? | Kính không tạo thêm năng lượng mà gom ánh sáng của cả mặt kính vào một điểm nhỏ ở tiêu điểm, nên chỗ ấy rất nóng.
> Diện tích kính hứng được bao nhiêu nắng? Kính có nguồn năng lượng riêng không? | Phía sau kính, chùm sáng rộng ra hay thu hẹp lại? | Cùng một năng lượng mà dồn vào diện tích nhỏ hơn thì chỗ ấy nóng thế nào?
* Kính gom năng lượng vào một điểm nhỏ chứ không tạo thêm
. Kính làm ánh sáng chạy chậm lại nên nắng nóng hơn
. Kính biến ánh sáng nhìn thấy thành ngọn lửa nhỏ
! Đặt vật cách thấu kính hội tụ tiêu cự 10 cm một khoảng 15 cm. Ảnh cách thấu kính bao nhiêu và cao gấp mấy lần vật? | Dùng 1/f = 1/d + 1/d′, rồi so d′ với d. | 1/10 − 1/15 = 1/30 nên ảnh cách 30 cm, cao gấp 30 : 15 = 2 lần, ảnh thật ngược chiều.
> Từ 1/f = 1/d + 1/d′, viết 1/d′ theo f và d. | Thay f = 10 cm, d = 15 cm, quy đồng rồi tính d′. | Lấy độ lớn của d′/d để biết ảnh cao gấp mấy lần.
* 30 cm, gấp 2 lần
. 6 cm, bằng 0,4 lần
. 30 cm, bằng 0,5 lần
. 25 cm, gấp 1,7 lần

# PHYS_INCLINED
@ Vật lí 10 · Lực ma sát, các định luật Newton
? Dọc dốc: P·sin α; vuông góc dốc: N = P·cos α; ma sát nghỉ lớn nhất μₙN, ma sát trượt μₜN. Gia tốc khi trượt xuống a = g(sin α − μₜcos α).
= Vật đặt trên mặt phẳng nghiêng có ma sát. | Phân tích trọng lực thành phần dọc dốc và phần vuông góc dốc. Mỗi phần thay đổi thế nào theo góc?
+ Góc nghiêng tăng thì áp lực của vật lên mặt dốc giảm | Thành phần vuông góc tỉ lệ với cos góc nghiêng
- Vật nặng hơn thì trượt ở góc nhỏ hơn | Trọng lực và ma sát cùng tăng theo khối lượng, góc trượt không đổi
- Vật đang trượt xuống thì lực ma sát hướng xuống dốc | Ma sát trượt ngược chiều chuyển động, hướng lên dốc
+ Vật đứng yên trên dốc thì hợp lực tác dụng lên nó bằng 0 | Ma sát nghỉ cân bằng với phần trọng lực dọc dốc
~ Muốn tìm hệ số ma sát nghỉ giữa gỗ và ván mà không có lực kế, Minh nâng dần ván tới khi khối gỗ bắt đầu trượt rồi đo góc. Vì sao cách này được? | Ở góc ngay trước khi trượt, tỉ số giữa hai thành phần trọng lực bằng gì? | Lúc sắp trượt, ma sát nghỉ cực đại bằng phần dọc dốc nên hệ số ma sát bằng tan của góc, không cần biết khối lượng.
> Ngay trước khi trượt, ma sát nghỉ đang bằng bao nhiêu phần của giá trị lớn nhất? | Viết P·sin α = μN với N = P·cos α. Khối lượng còn lại trong phương trình không? | Rút μ theo góc: vậy cần đo đại lượng nào?
* Hệ số ma sát nghỉ bằng tan của góc bắt đầu trượt
. Hệ số ma sát nghỉ bằng khối lượng nhân với góc trượt
. Hệ số ma sát nghỉ luôn bằng 1 tại góc bắt đầu trượt
! Vật trượt trên dốc 30°, hệ số ma sát trượt 0,2, lấy g = 10 m/s². Gia tốc khoảng bao nhiêu, và nếu khối lượng gấp đôi thì gia tốc thế nào? | a = g(sin α − μcos α). Có chữ m không? | 10 × (0,5 − 0,2 × 0,866) ≈ 3,3 m/s². Khối lượng rút gọn nên gia tốc không đổi.
> Viết định luật II dọc dốc: mg·sin α − μmg·cos α = ma. | Chia hai vế cho m: gia tốc có còn phụ thuộc khối lượng không? | Thay sin 30° và cos 30° để tính.
* 3,3 m/s², không đổi
. 3,3 m/s², tăng gấp đôi
. 5 m/s², không đổi
. 6,7 m/s², giảm một nửa

# PHYS_RIPPLE_TANK
@ Vật lí 11 · Giao thoa sóng
? Hai nguồn cùng pha: cực đại khi d₂ − d₁ = kλ, cực tiểu khi d₂ − d₁ = (k + ½)λ. Trên đoạn nối hai nguồn S₁S₂, hiệu đường đi nằm trong khoảng −S₁S₂ < d₂ − d₁ < S₁S₂.
= Hai nguồn kết hợp cùng pha trên mặt nước. | Tính hiệu đường đi tới điểm đang xét rồi chia cho bước sóng.
+ Điểm trên đường trung trực của hai nguồn dao động với biên độ cực đại | Hiệu đường đi bằng 0
- Nơi giao thoa triệt tiêu là nơi sóng không truyền tới | Hai sóng cùng tới nhưng ngược pha
+ Hiệu đường đi bằng 2,5 lần bước sóng thì điểm đó là cực tiểu | Số bán nguyên lần bước sóng
- Hai nguồn có tần số khác nhau vẫn cho hệ vân đứng yên | Không phải hai nguồn kết hợp nên vân không ổn định
~ Tai nghe chống ồn phát thêm âm thanh để làm yên tĩnh. Hà không tin: “Thêm âm thì phải ồn hơn.” Giải thích nào đúng? | Hai sóng gặp nhau có luôn cộng mạnh lên không? | Tai nghe phát sóng ngược pha với tiếng ồn, hai sóng triệt tiêu tại tai. Cộng sóng phụ thuộc pha chứ không chỉ độ lớn.
> Hai sóng gặp nhau có thể tăng cường, cũng có thể thế nào nữa? | Muốn chúng triệt tiêu thì đỉnh của sóng này phải gặp phần nào của sóng kia? | Tai nghe phải phát âm có tần số và pha ra sao so với tiếng ồn?
* Âm phát thêm ngược pha nên triệt tiêu tiếng ồn
. Âm phát thêm to hơn nên che lấp tiếng ồn
. Âm phát thêm làm tiếng ồn dội trở lại nguồn
! Hai nguồn cùng pha cách nhau 10 cm, bước sóng 3 cm. Trên đoạn nối hai nguồn có bao nhiêu điểm dao động cực đại? | Hiệu đường đi trên đoạn này nằm trong khoảng nào? Đếm số bội nguyên của bước sóng trong khoảng đó, nhớ cả số 0. | Bội nguyên của 3 nằm giữa −10 và 10: −9, −6, −3, 0, 3, 6, 9, tức 7 điểm.
> Điều kiện cực đại: d₂ − d₁ = kλ. Trên đoạn S₁S₂ hiệu này lớn nhất và nhỏ nhất bằng bao nhiêu? | Viết bất phương trình cho k rồi chia cho λ. | Liệt kê các số nguyên k, đừng quên số 0 và các số âm.
* 7
. 3
. 6
. 8

# PHYS_RLC_PHASOR
@ Vật lí 12 · Dòng điện xoay chiều (mạch RLC thuộc Chuyên đề 12.1)
? Z = √(R² + (Z_L − Z_C)²); I = U/Z; U² = U_R² + (U_L − U_C)². Công suất trung bình P = I²R: cuộn cảm và tụ điện không tiêu thụ.
= Đoạn mạch điện trở, cuộn cảm, tụ điện mắc nối tiếp vào điện áp xoay chiều. | So cảm kháng với dung kháng: bên nào lớn hơn, hay bằng nhau?
+ Khi cảm kháng bằng dung kháng, cường độ hiệu dụng đạt cực đại | Tổng trở nhỏ nhất, bằng R
- Tăng tần số thì dung kháng của tụ tăng | Dung kháng tỉ lệ nghịch với tần số
+ Điện áp hiệu dụng trên cuộn cảm có thể lớn hơn điện áp hiệu dụng của nguồn | Điện áp trên L và C ngược pha, trừ bớt nhau
- Cuộn cảm thuần tiêu thụ công suất trung bình đáng kể | Công suất trung bình trên cuộn cảm thuần bằng 0
~ Đo điện áp hiệu dụng: trên R 30 V, trên L 80 V, trên C 40 V. Nam cộng lại thành 150 V rồi nói vôn kế nguồn chỉ 50 V là hỏng. Nam sai ở đâu? | Ba điện áp có đạt cực đại cùng lúc không? | Ba điện áp lệch pha nên phải cộng vectơ: √(30² + (80 − 40)²) = 50 V. Vôn kế không hỏng.
> So với dòng điện, điện áp trên R, L, C sớm hay trễ pha bao nhiêu? | Hai điện áp ngược pha nhau thì gộp lại bằng tổng hay hiệu? | Vẽ giản đồ vectơ với ba số đã cho rồi tính độ dài vectơ tổng.
* Ba điện áp lệch pha nên không được cộng thẳng
. Vôn kế chỉ đo được một phần ba điện áp nguồn
. Điện áp trên tụ phải lớn hơn trên cuộn cảm
! Mạch có R = 30 Ω, cảm kháng 80 Ω, dung kháng 40 Ω, điện áp hiệu dụng 100 V. Cường độ hiệu dụng và công suất tiêu thụ là bao nhiêu? | Tính tổng trở trước. Phần nào của mạch tiêu thụ công suất? | Tổng trở 50 Ω, dòng 2 A, công suất I²R = 4 × 30 = 120 W, không phải 200 W.
> Tính Z_L − Z_C trước, rồi Z = √(R² + (Z_L − Z_C)²). | I = U/Z bằng bao nhiêu? | Công suất dùng I²R hay UI? Vì sao cuộn cảm và tụ không tiêu thụ?
* 2 A và 120 W
. 2 A và 200 W
. 0,67 A và 67 W
. 3,3 A và 333 W

# ENGINE_GAS
@ Vật lí 12 · Khí lí tưởng, định luật I nhiệt động lực học
? pV/T = hằng số (lượng khí không đổi), T = t + 273. Nguyên lí I: ΔU = A + Q. Động cơ nhiệt nhận Q₁ từ nguồn nóng, sinh công A, trả Q₂: hiệu suất H = (Q₁ − Q₂)/Q₁.
= Một lượng khí lí tưởng trong xi lanh có pit-tông. | Đại lượng nào được giữ nguyên? Dùng nhiệt độ kelvin.
+ Nén đẳng nhiệt làm thể tích giảm một nửa thì áp suất tăng gấp đôi | Tích áp suất và thể tích không đổi
- Đun nóng khí ở áp suất không đổi từ 100 °C lên 200 °C thì thể tích gấp đôi | Phải dùng kelvin: 473 : 373 ≈ 1,27 lần
+ Nén nhanh khí trong ống bơm làm khí nóng lên | Công ta thực hiện làm tăng nội năng
- Khí dãn nở đẳng nhiệt thì nội năng của khí giảm | Nhiệt độ không đổi nên nội năng khí lí tưởng không đổi
~ Một video giới thiệu “động cơ chạy bằng hơi nóng của không khí, biến 100% nhiệt thành công”. Căn cứ vào nhiệt động lực học, đánh giá thế nào? | Động cơ chạy theo chu trình có phải nhả nhiệt ở đâu không? | Động cơ nhiệt luôn phải nhả một phần nhiệt cho nguồn lạnh, nên hiệu suất luôn nhỏ hơn 100%. Bảo toàn năng lượng thôi chưa đủ.
> Động cơ chạy theo chu trình phải trở về trạng thái đầu. Muốn vậy khí có phải nhả nhiệt không? | H = (Q₁ − Q₂)/Q₁: muốn H = 100% thì Q₂ phải bằng bao nhiêu? | Điều đó có thực hiện được không theo nguyên lí II?
* Không thể, vì luôn phải nhả một phần nhiệt cho nguồn lạnh
. Có thể, vì năng lượng được bảo toàn nên không mất đi đâu
. Có thể, nếu làm động cơ thật nhỏ để không có ma sát
! Khí ở 27 °C, áp suất 1 atm, thể tích 2 L. Nén còn 0,5 L thì áp suất là 5 atm. Nhiệt độ lúc đó là bao nhiêu? | Tỉ số pV/T không đổi. Đổi 27 °C ra kelvin trước. | T = 300 × (5 × 0,5) : (1 × 2) = 375 K, tức 102 °C.
> Đổi 27 °C ra kelvin. | Viết p₁V₁/T₁ = p₂V₂/T₂ rồi rút T₂. | Thay số, sau đó đổi ngược ra °C. Nén nhanh thì khí nóng lên hay lạnh đi, kết quả có hợp lí không?
* 102 °C
. 375 °C
. 33,75 °C
. 27 °C

# ENGINE_HARDY_WEINBERG
@ Sinh học 12 · Di truyền quần thể
? p² (AA) + 2pq (Aa) + q² (aa) = 1, p + q = 1. Khi q rất nhỏ thì q² còn nhỏ hơn nhiều so với 2pq. Người Aa mang allele lặn mà không biểu hiện.
= Quần thể ngẫu phối ở trạng thái cân bằng di truyền, hai allele A và a. | Viết ba tỉ lệ p², 2pq, q² rồi thử với con số cụ thể.
+ Tần số allele không đổi qua các thế hệ nếu không có nhân tố tiến hóa | Đó là nội dung định luật Hardy – Weinberg
- Allele lặn sẽ mất dần vì bị allele trội lấn át | Trội lặn chỉ là biểu hiện, tần số không tự thay đổi
+ Khi allele lặn hiếm, phần lớn bản sao của nó nằm ở người dị hợp | 2pq lớn hơn q² nhiều lần khi q nhỏ
- Tự thụ phấn nhiều đời làm tăng tỉ lệ dị hợp | Tự thụ phấn làm giảm dị hợp, tăng đồng hợp
~ Đề xuất: “Cấm tất cả người bị bệnh do gene lặn hiếm sinh con thì vài đời là hết bệnh.” Ngoài chuyện đạo đức, lập luận sinh học này sai ở đâu? | Phần lớn allele gây bệnh đang nằm ở những người nào? | Phần lớn allele bệnh nằm ở người khỏe mang gene ẩn nên tần số giảm vô cùng chậm. Đề xuất vừa trái đạo đức vừa không hiệu quả.
> Người bệnh có kiểu gene gì? Người khỏe có thể mang allele bệnh không? | Với q nhỏ, chẳng hạn q = 0,01, so 2pq với q². | Cấm người bệnh sinh con thì động tới bao nhiêu phần của số allele bệnh?
* Đa số allele bệnh nằm ở người khỏe mang gene ẩn
. Allele bệnh sẽ tự biến thành allele trội sau vài đời
. Người bệnh không mang allele lặn nên cấm là thừa
! Một bệnh do gene lặn trên nhiễm sắc thể thường gặp ở 1 trong 10 000 người, quần thể cân bằng. Khoảng bao nhiêu người mang gene ẩn trong 10 000 người? | Từ q² = 1/10 000 tìm q rồi tính 2pq. | q = 0,01, p = 0,99, 2pq ≈ 0,0198, tức khoảng 198 người, gấp gần 200 lần số người bệnh.
> q² = 1/10 000 thì q bằng bao nhiêu? p gần bằng bao nhiêu? | Người mang gene ẩn có kiểu gene gì, tỉ lệ ấy là p², 2pq hay q²? | Nhân với 10 000 người rồi so với số người bệnh.
* 198
. 1
. 100
. 2

# ENGINE_PUNNETT
@ Sinh học 12 · Thí nghiệm của Mendel
? Hai cặp gene phân li độc lập: xác suất chung bằng tích các xác suất riêng. Aa × Aa cho 3/4 trội, 1/4 lặn. Lai phân tích phản ánh trực tiếp tỉ lệ giao tử của cây mang tính trạng trội.
= Phép lai hai cặp gene phân li độc lập AaBb × AaBb, trội hoàn toàn. | Tính riêng từng cặp rồi nhân hai xác suất với nhau.
+ Mỗi bên bố mẹ tạo bốn loại giao tử với tỉ lệ bằng nhau | AB, Ab, aB, ab
- Đời con có 4 loại kiểu gene | Có 3 × 3 = 9 loại kiểu gene, 4 loại kiểu hình
+ Xác suất đời con đồng hợp lặn cả hai cặp là 1/16 | 1/4 × 1/4 = 1/16
- Con thứ nhất kiểu hình lặn thì con thứ hai chắc chắn kiểu hình trội | Mỗi lần sinh là độc lập
~ Lai phân tích cây AaBb được 4 loại kiểu hình nhưng tỉ lệ 41 : 9 : 9 : 41 chứ không phải 1 : 1 : 1 : 1. Bạn em bảo “do ít cây nên lệch”, trong khi đã đếm 1000 cây. Giả thuyết nào nên xét? | Với 1000 cây, lệch ngẫu nhiên có thể lớn tới mức ấy không? | Độ lệch quá lớn so với cỡ mẫu nên giả thuyết phân li độc lập bị bác. Hai gene liên kết trên cùng nhiễm sắc thể, có hoán vị gene khoảng 18%.
> Nếu hai gene phân li độc lập, 1000 cây phải chia thế nào cho bốn loại? | Số cây thật lệch bao nhiêu so với con số ấy, có thể do ngẫu nhiên không? | Hai nhóm lớn và hai nhóm nhỏ bằng nhau từng đôi gợi ý giao tử nào nhiều, giao tử nào ít?
* Hai gene cùng nằm trên một nhiễm sắc thể và có hoán vị
. Hai gene nằm trên hai nhiễm sắc thể khác nhau
. Allele lặn đã đột biến thành allele trội ở mọi cây
! Từ phép lai AaBb × AaBb, xác suất đời con có kiểu hình trội về tính trạng A, lặn về tính trạng B là bao nhiêu? | Trội về A là bao nhiêu, lặn về B là bao nhiêu? | 3/4 × 1/4 = 3/16.
> Xét riêng Aa × Aa: xác suất kiểu hình trội là bao nhiêu? | Xét riêng Bb × Bb: xác suất kiểu hình lặn là bao nhiêu? | Hai cặp độc lập thì ghép hai xác suất bằng phép tính nào?
* 3/16
. 9/16
. 1/16
. 3/4

# ENGINE_GRAPH
@ Toán 12 · Khảo sát và vẽ đồ thị hàm số
? Số nghiệm của f(x) = m bằng số giao điểm của đồ thị với đường ngang y = m. Lập bảng biến thiên từ dấu của f′(x) để tìm cực đại, cực tiểu và giới hạn ở vô cực.
= Đồ thị hàm số y = x³ − 3x. | Tính đạo hàm, tìm chỗ bằng 0 rồi đọc hình.
+ Hàm số có hai điểm cực trị tại x = −1 và x = 1 | Đạo hàm 3x² − 3 đổi dấu tại hai điểm ấy
- Giá trị cực đại 2 là giá trị lớn nhất của hàm số trên ℝ | Khi x tiến ra dương vô cực, hàm số tăng không giới hạn
+ Đồ thị nhận gốc tọa độ làm tâm đối xứng | Hàm số lẻ
- Phương trình x³ − 3x = 5 có ba nghiệm | Đường y = 5 nằm trên cực đại 2 nên chỉ cắt một điểm
~ Vẽ đồ thị một hàm số trên máy ở khung x từ −2 đến 2, Lan kết luận hàm chỉ có một nghiệm. Vì sao chưa thể yên tâm? | Ngoài khung nhìn thì đồ thị thế nào? Cần công cụ gì để chắc? | Máy chỉ vẽ một khung. Phải xét đạo hàm, giới hạn ở vô cực, dấu của hàm để chứng minh số nghiệm trên toàn tập xác định.
> Màn hình cho thấy x trong khoảng nào? Ngoài khoảng ấy hàm có tồn tại không? | Đồ thị có thể quay lại cắt trục ở x = 10 mà em không thấy không? | Dấu của đạo hàm cho biết điều gì mà hình vẽ không cho biết?
* Hình chỉ hiện một khung, phải xét cả sự biến thiên ngoài khung
. Máy tính luôn vẽ sai các đồ thị của hàm bậc ba
. Số nghiệm phải bằng đúng số điểm cực trị của hàm số
! Tìm tất cả giá trị m để phương trình x³ − 3x = m có đúng ba nghiệm phân biệt. | Đường ngang y = m phải nằm giữa hai giá trị nào? | Giá trị cực tiểu −2, cực đại 2, nên −2 < m < 2.
> Tính y′ = 3x² − 3 và tìm nghiệm. | Giá trị của hàm tại hai điểm ấy là bao nhiêu, cái nào là cực đại, cái nào là cực tiểu? | Đường ngang y = m cắt đồ thị ba lần khi m nằm ở đâu so với hai giá trị đó?
* −2 < m < 2
. −1 < m < 1
. m > 2 hoặc m < −2
. −2 ≤ m ≤ 2

# ENGINE_RIEMANN
@ Toán 12 · Tích phân
? ∫f(x)dx là giới hạn của tổng f(xᵢ)Δx; phần dưới trục góp giá trị âm. Diện tích hình phẳng S = ∫|f(x)|dx. Quãng đường khi v ≥ 0: s = ∫v dt.
= Xấp xỉ tích phân bằng tổng diện tích các cột. | Phân biệt: diện tích luôn dương, còn tích phân thì có dấu.
+ Chia càng nhiều cột thì tổng càng gần tích phân | Với hàm số liên tục trên đoạn
- Tích phân của một hàm số luôn là một số dương | Phần đồ thị dưới trục hoành đóng góp giá trị âm
+ Tích phân của x từ −1 đến 1 bằng 0 | Hai phần đối dấu triệt tiêu nhau
- Với hàm đồng biến, lấy chiều cao ở mép trái cột thì tổng lớn hơn tích phân | Mép trái thấp nhất trong cột nên tổng nhỏ hơn
~ Tính diện tích giữa đồ thị y = x³ và trục hoành trên đoạn [−1; 1], Bình được 0 rồi nộp bài. Kiểm tra nhanh nào giúp phát hiện lỗi? | Trên hình có hai mảnh thật sự, diện tích có thể bằng 0 không? | Diện tích của một hình có thật phải dương. Phải lấy tích phân của giá trị tuyệt đối: 2 × 1/4 = 1/2.
> Tô màu hai mảnh trên hình: mỗi mảnh có diện tích dương không? | Vậy con số 0 có thể là diện tích của cả hình không? | Hàm y = x³ mang dấu gì trên từng nửa đoạn, tích phân đã làm gì với dấu ấy?
* Diện tích hình có thật phải dương nên kết quả 0 là sai
. Diện tích phải là số nguyên nên kết quả 0 là đúng
. Diện tích phải nhỏ hơn 0 vì có phần nằm dưới trục
! Một xe có vận tốc v(t) = 3t² (m/s) với t từ 0 đến 2 s. Quãng đường đi được là bao nhiêu? | Vận tốc không đổi dấu, quãng đường là diện tích dưới đồ thị vận tốc. | Tích phân của 3t² từ 0 tới 2 là t³ = 8 m. Lấy vận tốc cuối 12 m/s × 2 s = 24 m là sai vì vận tốc thay đổi.
> Vẽ đồ thị v(t) = 3t² từ 0 tới 2: quãng đường là phần nào của hình? | Tìm nguyên hàm của 3t². | Thay hai cận. Vì sao lấy vận tốc cuối nhân thời gian lại không đúng?
* 8 m
. 24 m
. 12 m
. 6 m

# ENGINE_MATHPLOT
@ Toán 11 · Hàm số lượng giác và đồ thị
? y = f(x + c) dịch đồ thị sang trái c; y = f(kx) co ngang k lần. Viết f(kx + c) = f(k(x + c/k)) để thấy khoảng dịch thật khi trục ngang đã co k lần. y = A·sin(ωx) + B có chu kì 2π/ω, dao động quanh B.
= Hàm số y = 3sin(2x) + 1. | Mỗi con số làm đổi một thứ: 3, 2 và 1 làm đổi gì?
+ Giá trị lớn nhất của hàm số bằng 4 | 3 × 1 + 1
- Chu kì của hàm số bằng 4π | T = 2π/2 = π
+ Hàm số không phải hàm lẻ | Đồ thị bị đẩy lên 1 đơn vị nên không đối xứng qua gốc
- Giá trị nhỏ nhất của hàm số bằng −3 | 3 × (−1) + 1 = −2
~ Từ đồ thị y = sin x, để được y = sin(2x + π/2), Hà nói “dịch sang trái π/2 rồi co lại một nửa”, An nói “co lại một nửa rồi dịch sang trái π/4”. Ai đúng? | Viết 2x + π/2 thành 2(x + ?) rồi thử với một điểm cụ thể. | Cả hai đúng: thứ tự khác nhau thì khoảng dịch khác nhau. 2x + π/2 = 2(x + π/4).
> Tìm x sao cho 2x + π/2 = 0: đó là điểm ứng với gốc của đồ thị sin x. | Làm theo cách của Hà, điểm gốc đi tới đâu? Làm theo cách của An, đi tới đâu? | Thay một giá trị x vào cả hai kết quả để kiểm tra.
* Cả hai cùng đúng vì thứ tự biến đổi khác nhau
. Chỉ Hà đúng vì số trong ngoặc là π/2
. Chỉ An đúng vì luôn phải co lại trước
! Mực nước cảng h(t) = 2cos(πt/6) + 5 (m), t tính bằng giờ (h). Tàu cần nước sâu ít nhất 6 m. Từ t = 0 đến t = 12, tàu ở trong cảng được tổng cộng bao nhiêu giờ? | Giải cos(πt/6) ≥ 1/2 trên một chu kì 12 giờ. | cos ≥ 1/2 khi πt/6 ≤ π/3 hoặc ≥ 5π/3, tức t ≤ 2 hoặc t ≥ 10. Tổng cộng 4 giờ.
> Viết điều kiện h(t) ≥ 6 rồi rút về cos(πt/6) ≥ một số. | Trên một chu kì, cos lớn hơn số ấy ở những khoảng góc nào? | Đổi các khoảng góc thành khoảng giờ rồi cộng độ dài.
* 4 giờ
. 2 giờ
. 8 giờ
. 6 giờ

# ENGINE_GEOMETRY
@ Toán 11 · Quan hệ song song, vuông góc trong không gian
? Hai đường thẳng chéo nhau khi không cùng nằm trong một mặt phẳng nào. Hai mặt đáy của hình lập phương song song với nhau. Hình lập phương cạnh a có đường chéo mặt a√2, đường chéo khối a√3.
= Hình lập phương ABCD.A′B′C′D′ cạnh a và các mặt phẳng cắt. | Mặt phẳng cắt mấy mặt của khối thì thiết diện có mấy cạnh.
+ Thiết diện có thể là lục giác | Mặt phẳng cắt đủ sáu mặt
- Thiết diện có thể là hình bảy cạnh | Khối chỉ có sáu mặt nên nhiều nhất sáu cạnh
+ Hai giao tuyến của mặt phẳng cắt với hai mặt đối diện song song với nhau | Hai mặt song song bị mặt phẳng thứ ba cắt theo hai giao tuyến song song
- Hai đường thẳng không cắt nhau trong không gian thì song song | Chúng còn có thể chéo nhau
~ Trên hình vẽ phẳng, hai đường AC và B′D′ trông như cắt nhau. Dũng ghi “AC cắt B′D′”. Làm sao kiểm tra? | Hai đường ấy nằm trên hai mặt nào? | AC nằm trên đáy dưới, B′D′ nằm trên đáy trên, hai mặt song song nên không có điểm chung: chúng chéo nhau. Hình vẽ phẳng làm mất chiều sâu.
> Hình vẽ phẳng bỏ mất thông tin về chiều nào? | AC nằm ở mặt nào của khối, B′D′ nằm ở mặt nào? | Hai mặt ấy có điểm chung không? Vậy hai đường có thể có điểm chung không?
* Chúng nằm trên hai mặt phẳng song song nên không thể cắt nhau
. Đo trên hình vẽ xem hai đường có đi qua một điểm không
. Hai đường chéo của hình lập phương thì luôn cắt nhau
! Thiết diện của hình lập phương cạnh a cắt bởi mặt phẳng (ABC′D′) có diện tích là bao nhiêu? | Đó là hình gì? Cạnh nào là cạnh khối, cạnh nào là đường chéo mặt? | Hình chữ nhật có cạnh AB = a và BC′ = a√2, diện tích a²√2.
> Nối các đỉnh A, B, C′, D′ theo thứ tự: hình ấy có mấy cạnh, các góc thế nào? | AB dài bao nhiêu? BC′ là đường chéo của hình vuông cạnh a thì dài bao nhiêu? | Tính diện tích bằng tích hai cạnh kề.
* a²√2
. a²
. a²√3
. 2a²

# ENGINE_DOUBLE_PENDULUM
@ Mở rộng Vật lí 10 · Bảo toàn cơ năng, giới hạn của dự đoán
? Cơ năng của cả hệ W = Wđ + Wt được bảo toàn khi không có ma sát; từng quả thì không. Hệ hỗn độn vẫn tuân theo định luật xác định, nhưng chênh lệch ban đầu được khuếch đại nhanh.
= Hai con lắc kép giống nhau thả ở hai góc lệch nhau rất nhỏ. | Phân biệt “tuân theo định luật” với “dự đoán được về lâu dài”.
+ Chuyển động của con lắc kép vẫn tuân theo các định luật Newton | Không có yếu tố may rủi trong phương trình
- Đo góc ban đầu càng chính xác thì dự đoán đúng mãi mãi | Sai số nhỏ tới đâu cũng lớn dần, chỉ kéo dài được thời gian dự đoán
+ Khi không có ma sát, tổng động năng và thế năng của hệ không đổi | Cơ năng bảo toàn
- Hai con lắc tách xa nhau chứng tỏ một trong hai chịu thêm lực lạ | Do khác biệt ban đầu được khuếch đại
~ “Dự báo thời tiết ngày mai khá đúng mà dự báo sau 30 ngày thì sai, vậy ngành khí tượng kém.” Mô hình này giúp phản biện thế nào? | Sai số nhỏ trong số đo hôm nay sẽ thế nào sau 30 ngày? | Khí quyển nhạy với điều kiện ban đầu như con lắc kép: sai số đo nhỏ lớn dần theo thời gian. Giới hạn nằm ở bản chất hệ, không chỉ ở người dự báo.
> Hai con lắc kép thả gần giống hệt nhau: sau vài giây còn giống nhau không? | Số đo thời tiết hôm nay có chính xác tuyệt đối không? | Sai số ấy sau 1 ngày và sau 30 ngày khác nhau ra sao? Đó là lỗi của người dự báo hay bản chất của hệ?
* Hệ nhạy với điều kiện ban đầu nên sai số lớn dần theo thời gian
. Khí quyển không tuân theo định luật nào nên không dự báo được
. Số liệu 30 ngày quá nhiều nên máy tính không kịp xử lí
! Thả con lắc kép từ trạng thái nghỉ, không ma sát. Quả nặng dưới có thể lên cao hơn vị trí ban đầu của chính nó không? | Cơ năng của ai được bảo toàn: từng quả hay cả hệ? | Có thể: cơ năng của cả hệ bảo toàn, còn từng quả thì trao đổi năng lượng cho nhau. Quả trên xuống thấp thì quả dưới có thể lên cao hơn.
> Không ma sát thì đại lượng nào của cả hệ không đổi? | Quả trên có thể truyền bớt năng lượng cho quả dưới không? | Nếu quả trên xuống thấp hơn lúc đầu thì phần thế năng nó mất đi có thể ở đâu?
* Có, vì hai quả trao đổi năng lượng, chỉ tổng của hệ bảo toàn
. Không, vì cơ năng của từng quả nặng luôn được bảo toàn riêng
. Có, vì khi hỗn loạn thì năng lượng tự sinh thêm ra được
. Không, vì quả dưới luôn mất năng lượng cho quả trên

# ENGINE_CORIOLIS
@ Mở rộng Vật lí 10 · Hệ quy chiếu, tính tương đối của chuyển động; Địa lí 10
? Trong hệ quy chiếu quay, vật đi thẳng trông như đi cong. Gia tốc Coriolis a = 2ωv: Trái Đất quay một vòng mất 24 giờ nên ω rất nhỏ. Góc quay φ = 360°·t/T.
= Lăn một quả bóng qua một đĩa đang quay, bỏ qua ma sát. | Ai đang quan sát: người đứng ngoài hay người ngồi trên đĩa?
+ Người đứng ngoài đĩa thấy bóng đi thẳng | Không có lực theo phương ngang tác dụng lên bóng
- Người trên đĩa thấy bóng cong vì có người đẩy nó sang bên | Vì chính người quan sát đang quay
+ Quỹ đạo của một vật phụ thuộc hệ quy chiếu | Cùng một chuyển động có thể trông thẳng hoặc cong
- Ở Nam bán cầu, vật chuyển động bị lệch cùng phía như ở Bắc bán cầu | Bắc bán cầu lệch phải, Nam bán cầu lệch trái
~ Clip cho thấy nước bồn rửa ở Bắc bán cầu xoáy một chiều, Nam bán cầu xoáy chiều ngược lại “do Trái Đất quay”. Vì sao cần nghi ngờ? | Hiệu ứng này đủ mạnh ở quy mô cơn bão. Ở cái bồn 40 cm trong vài giây thì sao? | Ở bồn nhỏ, ảnh hưởng của Trái Đất quay yếu hơn rất nhiều so với hình dạng bồn và cách rót nước. Phải thử nhiều lần với nước để thật yên mới kết luận được.
> Trái Đất quay một vòng mất bao lâu? Trong vài giây nước thoát, nó quay được góc bao nhiêu? | So với dòng xoáy có sẵn do rót nước hay hình dạng bồn thì tác động ấy lớn hay nhỏ? | Phải làm thí nghiệm thế nào (bồn, thời gian để yên) mới thấy được hiệu ứng?
* Ở bồn nhỏ, hình dạng bồn và cách rót nước ảnh hưởng mạnh hơn hẳn
. Trái Đất không quay nên nước không thể nào xoáy được
. Nước ở hai bán cầu có khối lượng riêng rất khác nhau
! Bóng chạy thẳng 4 m qua tâm đĩa với tốc độ 2 m/s, trong khi đĩa quay đều một vòng mất 8 s. Khi bóng ra khỏi đĩa thì đĩa đã quay được góc bao nhiêu? | Bóng mất bao lâu để đi hết 4 m? | Bóng đi 2 s, đĩa quay 2/8 vòng, tức 90°. Đó là lí do người trên đĩa thấy đường bóng bị cong nhiều.
> Thời gian bóng đi = quãng đường/tốc độ: bằng bao nhiêu? | Trong thời gian ấy đĩa quay được mấy phần của một vòng? | Đổi phần vòng ra độ.
* 90°
. 45°
. 180°
. 360°

# ENGINE_FRAUNHOFER
@ Mở rộng Vật lí 11 · Giao thoa ánh sáng, nhiễu xạ
? Khoảng vân i = λD/a; vân sáng bậc k ở x = ki. Với cách tử, mỗi bước sóng cho cực đại ở một góc riêng, nên ánh sáng nhiều màu bị tách ra.
= Ánh sáng đơn sắc qua các khe rất hẹp. | Đổi thứ gì: bước sóng, khoảng cách khe, độ rộng khe hay số khe?
+ Khe càng hẹp thì ánh sáng càng xòe rộng ra sau khe | Đó là hiện tượng nhiễu xạ
- Ánh sáng luôn truyền thẳng nên sau khe hẹp chỉ có một vệt đúng bằng khe | Khi khe cỡ bước sóng thì nhiễu xạ rất rõ
+ Với cùng hai khe, ánh sáng đỏ cho khoảng vân rộng hơn ánh sáng tím | Bước sóng đỏ dài hơn
- Vân sáng là nơi chỉ có ánh sáng từ một khe chiếu tới | Là nơi ánh sáng từ các khe tới cùng pha
~ Nghiêng mặt đĩa CD dưới đèn thấy dải màu cầu vồng. Bạn Nam nói trên đĩa có sơn nhiều màu. Phép thử đơn giản nào bác bỏ? | Màu sơn có thay đổi khi nghiêng đĩa hay khi đổi nguồn sáng không? | Nghiêng đĩa thì màu chạy; chiếu laser đỏ thì chỉ thấy các đốm đỏ. Màu do giao thoa ánh sáng từ các rãnh rất nhỏ, không phải sơn.
> Màu sơn thay đổi thế nào khi em nghiêng đĩa? | Nếu màu có từ ánh sáng trắng bị tách ra thì khi nguồn chỉ có một màu, em thấy gì? | Phép thử nào cho hai giả thuyết hai kết quả khác nhau?
* Chiếu laser đỏ lên đĩa: chỉ còn các đốm màu đỏ
. Lau đĩa bằng khăn khô: màu trên đĩa vẫn còn nguyên
. Để đĩa trong tối: không thấy màu nào trên mặt đĩa
! Hai khe cách nhau 0,5 mm, màn cách 1,5 m, bước sóng 0,6 µm. Khoảng cách từ vân sáng trung tâm tới vân sáng bậc 3 là bao nhiêu? | Tính khoảng vân trước. | Khoảng vân 0,6 × 1,5 : 0,5 = 1,8 mm, bậc 3 cách 5,4 mm.
> Đổi 0,5 mm; 1,5 m; 0,6 µm về cùng một đơn vị. | Tính khoảng vân i = λD/a. | Vân bậc 3 cách vân trung tâm mấy khoảng vân?
* 5,4 mm
. 1,8 mm
. 0,6 mm
. 6,3 mm

# ENGINE_VSEPR
@ Hóa học 10 · Chuyên đề 10.1 · Hình học phân tử
? Các cặp electron hóa trị quanh nguyên tử trung tâm đẩy nhau ra xa nhất. Đếm cả cặp dùng chung lẫn cặp riêng; cặp riêng đẩy mạnh hơn nên ép góc nhỏ lại.
= Dạng hình học của phân tử theo số cặp electron quanh nguyên tử trung tâm. | Đếm cả cặp liên kết lẫn cặp electron riêng quanh nguyên tử trung tâm.
+ Phân tử CH₄ có dạng tứ diện đều | Bốn cặp liên kết đẩy nhau đều
- Phân tử NH₃ phẳng vì có ba liên kết | Còn một cặp electron riêng nên có dạng chóp tam giác
+ Góc liên kết trong H₂O nhỏ hơn trong CH₄ | Hai cặp electron riêng đẩy mạnh hơn, ép góc lại
- Mọi phân tử có liên kết phân cực đều là phân tử phân cực | CO₂ và CCl₄ đối xứng nên không phân cực
~ BF₃ và NF₃ đều có dạng công thức XF₃. Chi đoán hai phân tử có hình dạng giống nhau. Cần kiểm tra điều gì? | Quanh B và quanh N có mấy cặp electron? | Quanh B chỉ có 3 cặp liên kết nên phẳng tam giác; quanh N có thêm một cặp riêng nên chóp tam giác. Công thức giống nhau chưa đủ để suy ra hình dạng.
> Boron có mấy electron hóa trị, nitrogen có mấy? | Sau khi tạo ba liên kết với F, nguyên tử nào còn electron chưa dùng? | Phần còn dư ấy có đẩy các liên kết không?
* Số cặp electron riêng trên nguyên tử trung tâm
. Khối lượng nguyên tử của nguyên tử trung tâm
. Số neutron trong hạt nhân của fluorine
! Xếp theo góc liên kết giảm dần: CO₂, H₂O, CH₄, BF₃. | Hai vùng electron thì thẳng, ba vùng thì phẳng, bốn vùng thì tứ diện. | CO₂ 180° > BF₃ 120° > CH₄ 109,5° > H₂O 104,5°.
> Với mỗi phân tử, đếm số vùng electron quanh nguyên tử trung tâm. | Số vùng ấy cho góc lí tưởng bao nhiêu? | Hai phân tử cùng bốn vùng thì cặp electron riêng làm góc thay đổi thế nào?
* CO₂, BF₃, CH₄, H₂O
. BF₃, CO₂, CH₄, H₂O
. CO₂, CH₄, BF₃, H₂O
. H₂O, CH₄, BF₃, CO₂

# ENGINE_DANIELL
@ Hóa học 12 · Thế điện cực và nguồn điện hóa học
? Cực âm: Zn → Zn²⁺ + 2e; cực dương: Cu²⁺ + 2e → Cu. Dòng điện chỉ có khi electron đi qua dây dẫn. Số mol electron nhường = số mol electron nhận; n = m/M.
= Pin điện hóa Zn – Cu đang hoạt động. | Theo electron: ai nhường, đi đường nào, ai nhận?
+ Ở anode xảy ra quá trình oxi hóa Zn | Zn nhường 2 electron thành Zn²⁺
- Electron đi từ thanh đồng sang thanh kẽm qua dây dẫn | Đi từ kẽm sang đồng
+ Bỏ cầu muối thì dòng điện nhanh chóng ngừng lại | Hai dung dịch mất cân bằng điện tích
- Nồng độ Cu²⁺ trong cốc đồng tăng dần | Cu²⁺ nhận electron thành Cu nên nồng độ giảm
~ Nhúng thẳng thanh kẽm vào dung dịch CuSO₄ cũng có đúng phản ứng ấy. Vậy vì sao phải tách thành hai cốc? | Khi nhúng thẳng, electron chuyển ngay tại chỗ. Ta có dùng được nó không? | Tách hai nửa phản ứng buộc electron chạy qua dây dẫn, tạo dòng điện dùng được. Nhúng thẳng thì năng lượng tỏa ra dưới dạng nhiệt.
> Khi nhúng thẳng, electron đi từ Zn sang Cu²⁺ qua đâu? | Muốn thắp đèn thì electron phải đi qua đâu? | Tách hai cốc buộc electron chọn con đường nào?
* Để buộc electron chạy qua dây dẫn thành dòng điện dùng được
. Để phản ứng tỏa nhiều nhiệt hơn khi nhúng thẳng vào nhau
. Để kẽm không bị tan ra trong lúc pin đang hoạt động
! Khi thanh kẽm giảm 6,5 g thì thanh đồng tăng bao nhiêu gam? Lấy Zn = 65, Cu = 64. | Số electron kẽm nhường bằng số electron ion đồng nhận. | 0,1 mol Zn nhường 0,2 mol electron, đủ tạo 0,1 mol Cu, tức 6,4 g.
> 6,5 g Zn là bao nhiêu mol? Nhường bao nhiêu mol electron? | Mỗi ion Cu²⁺ nhận mấy electron, vậy có bao nhiêu mol Cu bám vào? | Đổi ra gam rồi so với phần Zn mất đi.
* 6,4 g
. 6,5 g
. 12,8 g
. 3,2 g

# ENGINE_LE_CHATELIER
@ Hóa học 11 · Cân bằng hóa học
? Nguyên lí Le Chatelier: cân bằng chuyển dịch theo chiều chống lại tác động. Nén khí làm nồng độ mọi chất tăng ngay, còn chuyển dịch cần thời gian. Nhiệt độ ảnh hưởng tới cả vị trí cân bằng lẫn tốc độ.
= Cân bằng 2NO₂ (nâu đỏ) ⇌ N₂O₄ (không màu), chiều thuận tỏa nhiệt. | Hệ chống lại thay đổi: tăng cái gì thì nó đi theo chiều làm giảm cái ấy.
+ Ngâm ống vào nước đá thì màu nhạt đi | Hạ nhiệt làm cân bằng chuyển theo chiều tỏa nhiệt, tạo N₂O₄
- Tăng nhiệt độ làm hằng số cân bằng của chiều thuận tăng | Chiều thuận tỏa nhiệt nên hằng số giảm khi nóng lên
+ Nén thể tích thì cân bằng chuyển theo chiều tạo N₂O₄ | Chiều làm giảm số mol khí
- Khi cân bằng đã chuyển dịch xong, nồng độ các chất trở lại như lúc đầu | Hệ đạt trạng thái cân bằng mới với nồng độ khác
~ Vừa đẩy pit-tông nén khí, màu đậm lên tức thì rồi mới nhạt dần. An chỉ thấy lúc đậm lên nên nói nguyên lí Le Chatelier sai. Giải thích hai giai đoạn thế nào? | Ngay lúc nén, số phân tử NO₂ đã kịp thay đổi chưa? | Ngay lúc nén, nồng độ tăng vì thể tích giảm nên đậm lên; sau đó cân bằng mới chuyển về phía N₂O₄ nên nhạt dần. Phải quan sát đủ thời gian.
> Ngay khi thể tích giảm, số phân tử NO₂ chưa đổi: nồng độ của nó thế nào? | Sau đó cân bằng chuyển về phía nhiều hay ít phân tử khí hơn? | Mỗi giai đoạn làm màu đậm lên hay nhạt đi?
* Đậm vì thể tích giảm, sau đó nhạt vì cân bằng chuyển dịch
. Đậm vì tạo thêm N₂O₄, sau đó nhạt vì khí thoát ra ngoài
. Đậm vì nhiệt độ giảm, sau đó nhạt vì nhiệt độ tăng
! N₂ + 3H₂ ⇌ 2NH₃ có chiều thuận tỏa nhiệt. Vì sao nhà máy vẫn chọn khoảng 400–450 °C chứ không để nhiệt độ phòng? | Hiệu suất cân bằng và tốc độ phản ứng thay đổi ngược nhau ra sao? | Nhiệt độ thấp lợi cho cân bằng nhưng phản ứng quá chậm. 400–450 °C cùng xúc tác và áp suất cao là chỗ dung hòa giữa tốc độ và hiệu suất.
> Chiều thuận tỏa nhiệt: hạ nhiệt độ thì cân bằng chuyển về phía nào? | Hạ nhiệt độ thì tốc độ phản ứng thế nào? | Nhà máy cần nhiều sản phẩm hay cần nhiều sản phẩm trong mỗi giờ?
* Dung hòa: nhiệt độ thấp lợi cân bằng nhưng quá chậm
. Nhiệt độ cao làm cân bằng chuyển về phía tạo NH₃
. Ở nhiệt độ phòng NH₃ là chất rắn nên khó thu
. Xúc tác chỉ làm tăng hiệu suất khi nhiệt độ cao

# ENGINE_LP
@ Toán 10 · Hệ bất phương trình bậc nhất hai ẩn; Chuyên đề Toán 12
? F = ax + by trên miền đa giác đạt giá trị lớn nhất, nhỏ nhất tại một đỉnh. Đỉnh là giao điểm của hai đường biên và phải thỏa mãn mọi bất phương trình. Bài toán số nguyên cần xét thêm.
= Tìm giá trị lớn nhất của F = ax + by trên một miền đa giác. | Tưởng tượng trượt đường thẳng F = k song song với chính nó. Chỗ chạm cuối cùng ở đâu?
+ Giá trị lớn nhất đạt được tại ít nhất một đỉnh của đa giác | Biểu thức bậc nhất không đạt cực đại ở riêng bên trong
- Điểm tối ưu luôn là đỉnh xa gốc tọa độ nhất | Còn phụ thuộc hệ số a, b
+ Thêm một điều kiện thì giá trị lớn nhất không thể tăng lên | Miền nghiệm chỉ hẹp lại hoặc giữ nguyên
- Bài toán luôn có đúng một điểm tối ưu | Nếu đường mức song song với một cạnh thì cả cạnh đều tối ưu
~ Bài toán số xe chở hàng cho nghiệm tối ưu x = 3,6; y = 2,2 xe. Minh làm tròn thành 4 và 2 rồi nộp. Cần kiểm tra gì? | Điểm sau khi làm tròn còn nằm trong miền không? | Điểm (4; 2) có thể vi phạm điều kiện, hoặc không phải điểm nguyên tốt nhất. Phải thử các điểm nguyên trong miền và so giá trị F.
> Số xe có thể là 3,6 không? Bài toán thật cần loại số nào? | Thay điểm đã làm tròn vào từng bất phương trình: có điều kiện nào bị vi phạm không? | Nếu vẫn thỏa thì có chắc nó là tốt nhất trong các điểm nguyên không?
* Điểm làm tròn có còn thỏa mãn mọi điều kiện không
. Điểm làm tròn có phải là một đỉnh của đa giác không
. Hai số x, y có cùng là số chẵn hay không
! Tìm giá trị lớn nhất của F = 3x + 2y với x ≥ 0, y ≥ 0, x + y ≤ 4, x + 3y ≤ 6. | Tìm bốn đỉnh rồi thay vào F. | Các đỉnh (0;0), (4;0), (3;1), (0;2) cho F lần lượt 0; 12; 11; 4. Lớn nhất là 12 tại (4;0).
> Vẽ hai đường x + y = 4 và x + 3y = 6 cùng hai trục, tô miền thỏa mãn. | Tìm tọa độ các đỉnh, kể cả giao điểm của hai đường xiên. | Lập bảng giá trị F tại từng đỉnh.
* 12
. 11
. 8
. 18

# ENGINE_COBWEB
@ Mở rộng Toán 11 · Dãy số, giới hạn của dãy số
? Nếu dãy uₙ₊₁ = f(uₙ) có giới hạn hữu hạn L và f liên tục thì L = f(L). Chiều ngược lại không đúng: giải được L chưa chứng tỏ dãy có giới hạn. Với uₙ₊₁ = quₙ + d, dãy hội tụ khi |q| < 1.
= Dãy số cho bởi số hạng đầu và công thức truy hồi. | Tính thử vài số hạng đầu rồi mới nhận xét.
+ Dãy cho bằng công thức truy hồi hoàn toàn xác định khi biết số hạng đầu | Mỗi số hạng tính được từ số hạng trước
- Dãy bị chặn thì chắc chắn có giới hạn | Dãy (−1)ⁿ bị chặn nhưng không có giới hạn
+ Nếu dãy uₙ₊₁ = f(uₙ) có giới hạn L và f liên tục thì L = f(L) | Lấy giới hạn hai vế
- Giải được phương trình L = f(L) thì dãy chắc chắn hội tụ về L | Phải chứng minh dãy có giới hạn trước đã
~ Cho u₁ = 1, uₙ₊₁ = 2uₙ + 1. Hà đặt giới hạn L, giải L = 2L + 1 được L = −1 rồi kết luận dãy tiến tới −1. Dấu hiệu nào cho thấy vô lí? | Tính vài số hạng đầu: 1, 3, 7… Chúng đang đi về đâu? | Các số hạng dương và tăng mãi, không thể tiến về −1. Dãy không có giới hạn hữu hạn nên không được đặt L.
> Tính thêm hai số hạng nữa: chúng dương hay âm, tăng hay giảm? | Dãy số dương tăng dần có thể tiến tới một số âm không? | Phương trình L = f(L) được dùng khi đã biết trước điều gì?
* Các số hạng dương và tăng mãi, dãy không có giới hạn hữu hạn
. Các số hạng giảm dần, nên giới hạn phải nhỏ hơn cả −1
. Phương trình L = 2L + 1 không có nghiệm nào cả
! Cho dãy u₁ = 10, uₙ₊₁ = 0,5uₙ + 2. Biết dãy có giới hạn, giới hạn đó là bao nhiêu? Nếu đổi u₁ thành 100 thì sao? | Giải L = 0,5L + 2. Trong phương trình ấy có mặt u₁ không? | L = 4. Đổi số hạng đầu không làm đổi giới hạn vì khoảng cách tới 4 giảm một nửa sau mỗi bước.
> Nếu dãy có giới hạn L thì uₙ và uₙ₊₁ cùng tiến tới đâu? Viết phương trình cho L. | Giải phương trình bậc nhất ấy. | Tính thử vài số hạng khi u₁ = 100: khoảng cách tới L thay đổi thế nào sau mỗi bước?
* 4, và vẫn là 4
. 4, và thành 40
. 2, và vẫn là 2
. 10, và thành 100

# ENGINE_STOMATA
@ Sinh học 11 · Trao đổi nước ở thực vật
? Tế bào hạt đậu trương nước thì khí khổng mở. CO₂ đi vào và hơi nước đi ra qua cùng một cửa. Thoát hơi nước tạo lực kéo ở mạch gỗ và lấy nhiệt của lá. Cây C3, C4, CAM cố định CO₂ theo cách khác nhau.
= Sự đóng mở của khí khổng. | Tế bào hạt đậu đang trương nước hay mất nước? Điều đó do yếu tố nào gây ra?
+ Tế bào hạt đậu trương nước thì khí khổng mở | Thành phía trong dày hơn nên tế bào cong ra
- Khí khổng đóng hoàn toàn thì cây vẫn quang hợp bình thường mãi | Thiếu CO₂ đi vào nên quang hợp giảm
+ Khi thiếu nước, hormone abscisic acid tăng làm khí khổng đóng | Giúp cây giảm mất nước
- Khí khổng của mọi loài cây đều mở ban ngày, đóng ban đêm | Cây CAM như xương rồng mở về đêm
~ “Thoát hơi nước làm cây mất nước nên là quá trình hoàn toàn có hại.” Phản biện nào đầy đủ hơn? | Nếu khí khổng khép kín thì lá nóng lên ra sao, CO₂ vào bằng đường nào? | Thoát hơi nước là động lực kéo nước và khoáng lên, làm mát lá, và khí khổng mở mới cho CO₂ vào. Nó là cái giá cần trả, chỉ hại khi mất quá nhiều.
> Nước từ rễ lên ngọn cây cao hàng chục mét nhờ lực nào? | Lá phơi nắng mà không thoát hơi nước thì nhiệt độ lá ra sao? | Khí khổng đóng để giữ nước thì khí nào không vào được? Hậu quả cho quang hợp là gì?
* Nó kéo nước lên, làm mát lá và đi cùng việc lấy CO₂
. Nó giúp cây thải hết CO₂ thừa sinh ra khi hô hấp
. Nó chỉ xảy ra ban đêm nên cây không hề thiếu nước
! Người ta trồng xương rồng (CAM) và ngô (C4) trong phòng khô nóng. Vì sao xương rồng mất ít nước nhất? | Mở khí khổng lúc nào thì không khí ít nóng, ít khô hơn? | Cây CAM mở khí khổng ban đêm khi mát và ẩm hơn, lấy CO₂ cố định tạm rồi ban ngày đóng khí khổng mà vẫn quang hợp.
> Thoát hơi nước mạnh nhất vào lúc nào trong ngày? | Cây CAM lấy CO₂ vào lúc nào, cất ở dạng nào để dùng sau? | So với ngô, thời điểm mở cửa ấy khác nhau thế nào?
* Nó mở khí khổng ban đêm, đóng ban ngày
. Nó không có khí khổng nên không mất nước
. Nó quang hợp vào ban đêm nhờ ánh trăng
. Nó mở khí khổng cả ngày để làm mát thân

# ENGINE_OSMOSIS
@ Sinh học 10 · Trao đổi chất qua màng sinh chất
? Nước đi từ nơi nồng độ chất tan thấp sang nơi nồng độ chất tan cao qua màng. Ưu trương: tế bào mất nước; nhược trương: tế bào nhận nước; đẳng trương: khối lượng không đổi.
= Tế bào đặt trong các dung dịch khác nhau. | So nồng độ chất tan trong và ngoài: nước đi về phía nào?
+ Trong dung dịch đẳng trương, nước vẫn qua lại màng nhưng lượng vào bằng lượng ra | Cân bằng động
- Tế bào thực vật đặt trong nước cất sẽ vỡ | Thành tế bào giữ lại nên nó chỉ trương lên
+ Uống nước biển làm người ta càng khát | Nước biển ưu trương kéo nước ra khỏi tế bào
- Thẩm thấu cần protein bơm và ATP | Đó là vận chuyển thụ động
~ Ngâm thịt cá với nhiều muối giữ được lâu. Lan nói muối là chất độc giết vi khuẩn. Cơ chế nào khớp hơn với bài thẩm thấu? | Tế bào vi khuẩn gặp môi trường rất mặn thì mất gì? | Môi trường ưu trương làm vi khuẩn mất nước, co nguyên sinh nên không sinh trưởng được. Đường nồng độ cao cũng bảo quản được, chứng tỏ không phải do độc.
> So nồng độ chất tan bên trong vi khuẩn với lớp muối đậm đặc bên ngoài. | Nước đi về phía nào? | Mứt giữ được lâu nhờ đường: đường có độc không? Hai cách có chung cơ chế nào?
* Vi khuẩn mất nước nên không sinh trưởng được, đường đặc cũng vậy
. Muối đốt cháy vi khuẩn, nên chỉ có muối mới bảo quản được
. Vi khuẩn hút quá nhiều nước rồi vỡ ra khi gặp muối
! Các lát khoai cùng khối lượng ngâm trong dung dịch đường. Ở 0,2 M khối lượng tăng 5%, ở 0,4 M giảm 5%. Nồng độ chất tan tương đương của khoai khoảng bao nhiêu? | Ở nồng độ nào thì khối lượng không đổi? | Khối lượng không đổi khi hai bên đẳng trương. Nội suy giữa +5% và −5% được khoảng 0,3 M.
> Khối lượng tăng nghĩa là nước vào hay ra? Dung dịch khi ấy loãng hay đặc hơn khoai? | Khối lượng không đổi khi hai bên thế nào với nhau? | Vẽ hai điểm (0,2; +5%) và (0,4; −5%) rồi tìm chỗ đường nối cắt trục 0%.
* 0,3 M
. 0,2 M
. 0,4 M
. 0,6 M

# ENGINE_LAC
@ Sinh học 12 · Điều hòa biểu hiện gene
? Promoter là nơi RNA polymerase bám để phiên mã; operator là nơi protein ức chế bám; gene điều hòa tạo protein ức chế. Lactose làm protein ức chế rời operator. Phiên mã và dịch mã tốn ATP và nguyên liệu.
= Hoạt động của operon Lac ở vi khuẩn E. coli. | Protein ức chế đang gắn vào đâu? RNA polymerase có đi qua được không?
+ Khi không có lactose, protein ức chế gắn vào vùng operator | Ngăn phiên mã các gene cấu trúc
- Khi có lactose, gene điều hòa ngừng tạo protein ức chế | Gene điều hòa vẫn hoạt động, chỉ protein ức chế bị bất hoạt
+ Ba gene cấu trúc Z, Y, A được phiên mã thành một mRNA chung | Đặc trưng của operon
- Lactose gắn trực tiếp vào DNA để bật gene | Nó (dạng allolactose) gắn vào protein ức chế
~ Một chủng đột biến luôn tạo enzyme phân giải lactose dù không có lactose. Bình khẳng định “vùng promoter bị hỏng”. Vì sao giả thuyết ấy không hợp? | Promoter hỏng thì RNA polymerase có gắn được không? | Promoter hỏng thì gene không phiên mã được, enzyme sẽ mất. Luôn tạo enzyme gợi ý protein ức chế hỏng hoặc operator đột biến.
> Promoter là chỗ bám của phân tử nào? | Nếu chỗ ấy hỏng thì phiên mã tăng hay ngừng? | Enzyme luôn được tạo ra nghĩa là khâu nào của “phanh” không còn làm việc?
* Promoter hỏng thì phải mất enzyme chứ không phải luôn có
. Promoter hỏng thì vi khuẩn sẽ biến thành loài khác
. Promoter hỏng thì lactose không vào tế bào được nữa
! Vì sao việc chỉ bật operon Lac khi có lactose lại có lợi cho vi khuẩn? | Mỗi phân tử protein tạo ra tốn gì? | Tổng hợp protein tốn nhiều ATP và amino acid. Không tạo enzyme thừa giúp tiết kiệm, sinh trưởng nhanh hơn, được chọn lọc giữ lại.
> Để tạo một phân tử enzyme, tế bào phải dùng những gì? | Khi không có lactose, enzyme ấy có việc gì để làm không? | So hai vi khuẩn, một con luôn tạo, một con chỉ tạo khi cần: con nào sinh sôi nhanh hơn?
* Tiết kiệm năng lượng và nguyên liệu, sinh trưởng nhanh hơn
. Giúp vi khuẩn tạo ra được lactose khi môi trường thiếu
. Ngăn không cho lactose đi vào làm hại tế bào vi khuẩn
. Giúp gene Z biến thành gene phân giải glucose

# ENGINE_BOXPLOT
@ Toán 10 · Các số đặc trưng đo mức độ phân tán
? Khoảng tứ phân vị Δ_Q = Q₃ − Q₁. Giá trị bất thường nằm ngoài đoạn [Q₁ − 1,5Δ_Q; Q₃ + 1,5Δ_Q]. Trung bình cộng dùng mọi giá trị, trung vị chỉ dùng vị trí ở giữa.
= Tóm tắt một mẫu số liệu bằng tứ phân vị và biểu đồ hộp. | Hộp chứa phần giữa của số liệu. Một giá trị rất lớn ảnh hưởng tới số nào?
+ Khoảng tứ phân vị cho biết độ trải của 50% số liệu ở giữa | Bằng Q₃ − Q₁
- Trung vị luôn bằng trung bình cộng | Chỉ bằng khi số liệu phân bố cân đối
- Thêm một giá trị rất lớn làm khoảng tứ phân vị tăng rất mạnh | Nó gần như không đổi, khoảng biến thiên mới tăng mạnh
+ Hai mẫu có cùng trung vị vẫn có thể phân tán rất khác nhau | Phải xem thêm khoảng tứ phân vị
~ Công ty có 9 nhân viên lương 8 triệu, giám đốc lương 200 triệu, quảng cáo “lương trung bình hơn 27 triệu”. Số nào mô tả trung thực hơn cho người xin việc? | Một giá trị rất lớn kéo số nào lên? | Trung vị là 8 triệu, đúng với hầu hết nhân viên. Trung bình bị giá trị bất thường kéo lên nên gây hiểu lầm dù tính không sai.
> Xếp 10 mức lương theo thứ tự: giá trị ở giữa là bao nhiêu? | Nếu giám đốc lương 2 tỉ thì trung bình đổi thế nào, trung vị đổi thế nào? | Người xin việc nhiều khả năng nhận mức lương nào?
* Trung vị, vì không bị một giá trị quá lớn kéo lên
. Trung bình, vì đã tính đủ mọi người trong công ty
. Khoảng biến thiên, vì cho biết mức lương lớn nhất
! Một mẫu số liệu có Q₁ = 20, Q₃ = 28. Giá trị nào sau đây là giá trị bất thường? | Tính khoảng tứ phân vị rồi đi thêm 1,5 lần ra hai phía. | Khoảng tứ phân vị là 8, ngưỡng là 20 − 12 = 8 và 28 + 12 = 40. Chỉ 41 nằm ngoài.
> Tính Δ_Q = Q₃ − Q₁. | Tính Q₁ − 1,5Δ_Q và Q₃ + 1,5Δ_Q. | Giá trị nào trong các phương án nằm ngoài đoạn ấy?
* 41
. 38
. 10
. 29

# ENGINE_VARIATION
@ Toán 12 · Tính đơn điệu và cực trị của hàm số
? f′ < 0 trên một khoảng thì f nghịch biến trên chính khoảng đó. Cực trị là nơi f′ đổi dấu: qua nghiệm bội lẻ thì đổi dấu, qua nghiệm bội chẵn thì không.
= Đọc bảng biến thiên và dấu của đạo hàm. | Dấu đạo hàm hai bên điểm ấy có khác nhau không?
+ Đạo hàm đổi dấu từ dương sang âm khi qua x₀ thì hàm số đạt cực đại tại x₀ | Đang tăng rồi giảm
- Đạo hàm bằng 0 tại x₀ thì x₀ chắc chắn là điểm cực trị | Ví dụ y = x³ tại 0, đạo hàm không đổi dấu
+ Hàm số có thể đạt cực trị tại điểm không có đạo hàm | Ví dụ y = |x| tại 0
- Giá trị cực đại luôn lớn hơn mọi giá trị cực tiểu | Có hàm số mà cực đại nhỏ hơn cực tiểu, ví dụ y = x + 1/x
~ Hàm y = 1/x có đạo hàm âm trên từng khoảng xác định. Dũng viết “nghịch biến trên ℝ \ {0}” và suy ra f(−1) > f(1). Thử số cho thấy gì? | Tính f(−1) và f(1). | f(−1) = −1 nhỏ hơn f(1) = 1, mâu thuẫn. Chỉ được nói nghịch biến trên từng khoảng (−∞; 0) và (0; +∞).
> Tính f(−1) và f(1) rồi so với điều Dũng suy ra. | Hai số −1 và 1 nằm trên cùng một khoảng xác định không? | Kết luận từ dấu của đạo hàm có hiệu lực trên tập nào?
* f(−1) nhỏ hơn f(1), nên chỉ được kết luận trên từng khoảng
. f(−1) lớn hơn f(1), nên cách viết của Dũng là đúng
. f(−1) bằng f(1), nên hàm số này là hàm không đổi
! Hàm số có đạo hàm f′(x) = (x − 1)²(x − 3)(x + 2). Hàm số có bao nhiêu điểm cực trị? | Qua nghiệm nào thì đạo hàm đổi dấu? Nghiệm bội chẵn thì sao? | Đổi dấu tại 3 và −2, không đổi dấu tại 1 vì có bình phương. Có 2 điểm cực trị.
> Tìm các nghiệm của f′ và ghi bội của từng nghiệm. | (x − 1)² mang dấu gì ở hai bên x = 1? | Lập bảng xét dấu rồi đếm số lần f′ đổi dấu.
* 2
. 3
. 4
. 1

# ENGINE_LOTKA
@ Sinh học 12 · Quan hệ giữa các loài, biến động số lượng (mô hình vật ăn thịt – con mồi là phần mở rộng)
? Con mồi tăng thì vật ăn thịt tăng theo sau, rồi con mồi giảm: hai đường lệch pha nhau. Hai đại lượng thay đổi cùng lúc chưa chứng tỏ cái này gây ra cái kia; cần xét các nguyên nhân khác và nơi đối chứng.
= Biến động số lượng của con mồi và vật ăn thịt. | Ai tăng trước, ai tăng theo sau? Nguyên nhân nào kéo kết quả nào?
+ Đỉnh số lượng vật ăn thịt thường đến sau đỉnh của con mồi | Cần thời gian để sinh sản sau khi có nhiều thức ăn
- Vật ăn thịt chỉ gây hại cho quần thể con mồi | Nó loại con yếu, bệnh và giữ mật độ con mồi không quá cao
+ Con mồi cũng ảnh hưởng ngược lại tới số lượng vật ăn thịt | Ít mồi thì vật ăn thịt giảm
- Số lượng hai loài luôn cùng tăng và cùng giảm một lúc | Hai đường lệch nhau về thời gian
~ Thấy sói tăng cùng lúc với hươu giảm, Nam kết luận sói là nguyên nhân duy nhất. Cần xem thêm những dữ liệu nào? | Hươu còn có thể giảm vì những lí do nào khác? | Cần dữ liệu về cỏ, thời tiết, dịch bệnh, săn bắn và so với vùng không có sói. Hai đại lượng đi cùng nhau chưa chứng minh nguyên nhân duy nhất.
> Kể ít nhất ba lí do khác khiến hươu giảm. | Hai đại lượng cùng thay đổi có chứng tỏ cái này gây ra cái kia không? | Một vùng tương tự nhưng không có sói sẽ cho biết điều gì?
* Thức ăn, dịch bệnh, săn bắn và một vùng không có sói
. Số lượng sói của những năm sau ở cùng một khu rừng
. Kích thước trung bình của sói và hươu trong khu rừng
! Phun thuốc diệt được 80% sâu và 80% ong kí sinh diệt sâu. Vài tuần sau sâu lại đông hơn trước khi phun. Vì sao? | Loài nào hồi phục trước, khi kẻ thù của nó còn ít? | Sâu có thức ăn dồi dào và sinh sản nhanh, còn ong cần sâu mới phục hồi nên chậm hơn. Trong lúc thiếu thiên địch, sâu bùng phát.
> Sau khi phun, còn 20% sâu và 20% ong. Sâu lúc này gặp ít hay nhiều kẻ thù? | Ong muốn đông lại thì trước hết cần gì để ăn, để đẻ trứng vào? | Vậy loài nào tăng trước và tăng tới đâu trước khi bị kìm lại?
* Thiên địch hồi phục chậm hơn nên sâu không bị kìm hãm
. Thuốc làm sâu còn sống to hơn nên trông có vẻ đông
. Ong kí sinh bị diệt nên chuyển sang nuôi sâu non
. Sâu đã chết sống lại sau khi thuốc hết tác dụng

# ENGINE_CFT
@ Hóa học 12 · Sơ lược về phức chất (giải thích theo mức năng lượng d là phần mở rộng)
? Màu của phức chất phụ thuộc ion trung tâm và phối tử. Màu nhìn thấy là phần ánh sáng còn lại sau khi chất hấp thụ, tức màu phụ trên vòng tròn màu. Phản ứng thế phối tử có thể thuận nghịch.
= Màu và cấu tạo của phức chất kim loại chuyển tiếp. | Màu ta thấy là phần ánh sáng bị hấp thụ hay phần còn lại?
+ Phức chất có màu khi hấp thụ một phần ánh sáng nhìn thấy | Phần còn lại tới mắt ta
- Thay phối tử H₂O bằng NH₃ không làm đổi màu dung dịch Cu²⁺ | Màu đổi từ xanh nhạt sang xanh lam đậm
+ Phức bát diện có nguyên tử trung tâm liên kết với 6 phối tử (loại chỉ cho một cặp electron) | Số phối trí bằng 6
- Phối tử phải là ion âm | Phân tử trung hòa như NH₃, H₂O, CO cũng là phối tử
~ Miếng giấy tẩm CoCl₂ màu xanh khi khô, hồng khi ẩm. Bạn nói “nước nhuộm hồng tờ giấy”. Phép thử nào cho thấy đó là thay đổi thuận nghịch của phức chất? | Nếu là thuốc nhuộm thì sấy khô có trở lại xanh không? | Sấy khô thì giấy xanh trở lại, làm ẩm lại hồng. Nước là phối tử gắn vào và rời khỏi Co²⁺ làm đổi màu.
> Nếu nước chỉ mang màu tới nhuộm giấy thì sấy khô giấy có đổi màu không? | Nước có thể gắn vào Co²⁺ và rời ra khi nóng không? | Phép thử nào lặp lại được nhiều lần khô – ẩm?
* Sấy khô thì giấy trở lại màu xanh
. Ngâm lâu hơn thì giấy hồng đậm hơn
. Cắt đôi thì hai nửa giấy cùng màu
! Một phức chất hấp thụ mạnh ánh sáng vùng vàng – cam. Dung dịch của nó có màu gần với màu nào nhất? | Trên vòng tròn màu, màu nào đối diện với vàng – cam? | Màu bù của vàng – cam là xanh lam đến xanh tím, nên dung dịch có màu xanh lam.
> Ánh sáng trắng mất đi phần vàng – cam thì còn lại những màu nào? | Trên vòng tròn màu, tìm màu nằm đối diện. | Màu mắt thấy là phần bị hấp thụ hay phần còn lại?
* Xanh lam
. Vàng cam
. Đỏ
. Không màu

# ENGINE_ETC
@ Sinh học 10 · Hô hấp tế bào
? Electron đi qua chuỗi truyền tới oxygen; năng lượng giải phóng dùng để bơm H⁺ ra ngoài màng trong. H⁺ chảy về qua ATP synthase thì tạo ATP. Năng lượng không dùng vào việc gì thì tỏa thành nhiệt.
= Chuỗi truyền electron ở màng trong ti thể. | Theo dõi hai dòng: electron đi về đâu, H⁺ đi về đâu?
+ Oxygen là chất nhận electron cuối cùng và tạo thành nước | Thiếu oxygen thì chuỗi dừng
- Phần lớn ATP của hô hấp hiếu khí được tạo ở đường phân | Phần lớn được tạo ở chuỗi truyền electron
+ H⁺ chảy qua ATP synthase cung cấp năng lượng để tổng hợp ATP | Như nước chảy qua tua bin
- CO₂ ta thở ra được tạo ở chuỗi truyền electron | Nó được tạo ở giai đoạn oxi hóa pyruvic acid và chu trình Krebs
~ Có thời người ta bán chất DNP để giảm cân, chất này làm H⁺ rò qua màng ti thể. Người dùng sốt cao, có người tử vong. Giải thích nào đúng? | H⁺ rò thẳng về thì năng lượng thành ATP hay thành gì? | Năng lượng không tạo được ATP mà tỏa ra thành nhiệt, cơ thể đốt nhiều chất nhưng thiếu ATP và quá nóng. “Đốt mỡ” không đồng nghĩa với an toàn.
> Bình thường H⁺ chảy về qua đâu thì tạo được ATP? | Với DNP, H⁺ đi về bằng đường khác: có đi qua ATP synthase không? | Năng lượng của dòng H⁺ khi ấy chuyển thành dạng nào?
* Năng lượng tỏa thành nhiệt thay vì tạo ATP nên cơ thể quá nóng
. ATP tạo ra quá nhiều nên cơ thể hoạt động mạnh rồi kiệt sức
. Mỡ tan vào máu làm máu đặc lại nên tim không bơm được
! Cyanide chặn khâu cuối chuyển electron cho oxygen. Vì sao thở oxygen nguyên chất vẫn không cứu được tế bào ngay? | Thiếu oxygen hay không dùng được oxygen? | Oxygen vẫn tới nhưng tế bào không dùng được vì electron không chuyển sang oxygen, chuỗi dừng, ATP cạn. Phải có thuốc giải độc.
> Oxygen làm nhiệm vụ gì ở cuối chuỗi? | Cyanide chặn khâu trước hay sau khi oxygen nhận electron? | Tăng lượng oxygen có mở lại được khâu bị chặn không?
* Oxygen vẫn có nhưng electron không chuyển được sang nó
. Cyanide biến oxygen thành khí carbon dioxide trong phổi
. Hồng cầu bị vỡ hết nên không còn gì chở oxygen đi
. Oxygen nguyên chất làm ti thể phân chia chậm lại

# ENGINE_CYCLOHEXANE
@ Mở rộng Hóa học 11 · Alkane và cấu tạo không gian
? Cycloalkane có công thức CₙH₂ₙ, giống alkene. Liên kết π dễ cộng Br₂ nên làm mất màu nước bromine; liên kết σ C–C ở vòng lớn thì không. Benzene có hệ electron π dùng chung cho cả vòng.
= Vòng cyclohexane trong không gian. | Mỗi carbon trong vòng nối với mấy nguyên tử, bằng liên kết gì, góc bao nhiêu?
+ Mỗi carbon trong cyclohexane tạo bốn liên kết đơn | Giống carbon trong alkane
- Sáu nguyên tử carbon của cyclohexane nằm trên một mặt phẳng | Vòng gấp thành dạng ghế để góc gần 109,5°
+ Cyclohexane có ít hơn hexane hai nguyên tử hydrogen | C₆H₁₂ so với C₆H₁₄, vì khép vòng
- Cyclohexane làm mất màu nước bromine nhanh như hexene | Nó không có liên kết đôi
~ Công thức vẽ trên giấy của cyclohexane và benzene đều là hình lục giác, An cho rằng hai chất tính chất như nhau. Điểm khác biệt cấu tạo nào quan trọng? | Trong hình lục giác của benzene còn kí hiệu gì nữa? | Benzene có hệ liên kết π chung cho cả vòng, phẳng, C₆H₆. Cyclohexane chỉ có liên kết đơn, C₆H₁₂. Hình vẽ rút gọn che mất khác biệt này.
> Đếm số H của benzene và cyclohexane. | Vòng tròn hay các nét đôi trong hình benzene biểu diễn điều gì? | Khác biệt ấy ảnh hưởng tới hình dạng phẳng hay gấp của vòng ra sao?
* Benzene có hệ liên kết π, cyclohexane chỉ có liên kết đơn
. Benzene có sáu carbon, cyclohexane chỉ có năm carbon
. Benzene không có hydrogen, cyclohexane thì có
! Hợp chất C₆H₁₂ không làm mất màu nước bromine. Kết luận nào hợp lí nhất về cấu tạo? | Công thức này thiếu 2 H so với alkane. Hai khả năng là gì, bromine loại khả năng nào? | Thiếu 2 H do có một liên kết đôi hoặc một vòng. Không mất màu bromine nên có một vòng no.
> Alkane 6 carbon có mấy H? C₆H₁₂ thiếu mấy H? | Thiếu 2 H có thể do những kiểu cấu tạo nào? | Kiểu nào làm mất màu nước bromine? Thí nghiệm đã loại kiểu nào?
* Có một vòng no
. Có một liên kết đôi
. Là alkane mạch hở
. Là hợp chất thơm

# ENGINE_SIGNAL
@ Sinh học 10 · Thông tin giữa các tế bào
? Tiếp nhận → truyền tin → đáp ứng. Tế bào chỉ đáp ứng khi có thụ thể, và đáp ứng tùy bộ protein bên trong. Khuếch đại: mỗi bước, số phân tử nhân với một hệ số.
= Quá trình truyền tin trong tế bào. | Ba giai đoạn: tiếp nhận, truyền tin, đáp ứng. Ý này ở giai đoạn nào?
+ Chỉ tế bào có thụ thể phù hợp mới đáp ứng với hormone | Thụ thể đặc hiệu với tín hiệu
- Mọi hormone đều phải đi vào nhân thì mới có tác dụng | Hormone tan trong nước gắn vào thụ thể trên màng
+ Một phân tử tín hiệu có thể gây đáp ứng rất lớn | Tín hiệu được khuếch đại qua từng bước
- Cùng một hormone luôn gây đáp ứng giống nhau ở mọi loại tế bào | Tùy loại tế bào, đáp ứng có thể khác nhau
~ Adrenaline làm tim đập nhanh nhưng lại làm gan phân giải glycogen. Hà thắc mắc: “Một chất sao gây hai việc? Chắc sách sai.” Trả lời thế nào? | Tín hiệu như chuông báo. Lính cứu hỏa và học sinh nghe cùng chuông có làm giống nhau không? | Mỗi loại tế bào có thụ thể và bộ máy đáp ứng riêng, nên cùng tín hiệu mà việc làm khác nhau. Hai việc đều phục vụ tình huống khẩn cấp.
> Tế bào tim và tế bào gan có cùng bộ protein bên trong không? | Hormone chỉ mang tín hiệu hay mang luôn việc phải làm? | Vậy đáp ứng được quyết định ở khâu nào của quá trình truyền tin?
* Mỗi loại tế bào có bộ máy đáp ứng riêng với cùng tín hiệu
. Adrenaline tự đổi thành hai chất khác nhau ở tim và gan
. Tim và gan nhận adrenaline từ hai tuyến khác nhau
! Một phân tử hormone khởi động chuỗi truyền tin 4 bước nối tiếp. Ở mỗi bước, một phân tử hoạt hóa được 10 phân tử tiếp theo. Sau bước thứ tư có tối đa bao nhiêu phân tử được hoạt hóa ở cuối chuỗi? | Nhân hay cộng qua từng bước? | 10 × 10 × 10 × 10 = 10 000. Vì vậy lượng hormone rất nhỏ cũng đủ gây đáp ứng lớn.
> Sau bước 1 có bao nhiêu phân tử? Sau bước 2 thì sao? | Mỗi phân tử ở bước trước đều hoạt hóa 10 phân tử: em nhân hay cộng? | Viết kết quả sau 4 bước dưới dạng lũy thừa của 10.
* 10 000
. 40
. 1000
. 14

# ENGINE_OXYZ
@ Toán 12 · Phương trình mặt cầu, mặt phẳng trong không gian Oxyz
? d(I, (P)) = |ax₀ + by₀ + cz₀ + d|/√(a² + b² + c²). Mặt phẳng cắt mặt cầu theo đường tròn bán kính r = √(R² − d²) khi d < R.
= Mặt cầu tâm I bán kính R và mặt phẳng (P) cách I một khoảng d. | So d với R: lớn hơn, bằng hay nhỏ hơn?
+ Nếu d < R thì (P) cắt mặt cầu theo một đường tròn | Bán kính là √(R² − d²)
- Nếu d = 0 thì (P) tiếp xúc mặt cầu | Khi ấy (P) đi qua tâm, đường tròn giao tuyến lớn nhất
+ Nếu d = R thì bán kính tới tiếp điểm vuông góc với (P) | Tính chất của mặt phẳng tiếp xúc
- d càng lớn (vẫn nhỏ hơn R) thì đường tròn giao tuyến càng lớn | Càng xa tâm thì càng nhỏ
~ Tính bán kính đường tròn giao tuyến, Minh ra r = 6 trong khi mặt cầu có R = 5. Không cần tính lại, em phát hiện sai bằng cách nào? | Có đường tròn nào nằm trên mặt cầu mà to hơn cả đường tròn lớn nhất không? | Giao tuyến lớn nhất là khi mặt phẳng qua tâm, bán kính bằng R. Vậy r không thể vượt quá 5.
> Đường tròn lớn nhất nằm trên mặt cầu có bán kính bao nhiêu? | r = √(R² − d²): biểu thức này lớn nhất khi nào, bằng bao nhiêu? | Vậy có giới hạn nào để kiểm nhanh mọi đáp số?
* Đường tròn giao tuyến không thể có bán kính lớn hơn R
. Bán kính giao tuyến phải luôn bằng đúng một nửa R
. Bán kính giao tuyến phải là số lẻ khi R là số lẻ
! Mặt cầu tâm I(1; 2; 3), bán kính 5. Mặt phẳng (P): 2x − y + 2z + 3 = 0 cắt mặt cầu theo đường tròn bán kính bao nhiêu? | Tính khoảng cách từ I tới (P) trước. | d = |2 − 2 + 6 + 3| : 3 = 3, r = √(25 − 9) = 4.
> Thay tọa độ I vào công thức khoảng cách: tử bằng bao nhiêu, mẫu bằng bao nhiêu? | Có d và R rồi, vẽ tam giác vuông gồm R, d và r. | Cạnh nào là cạnh huyền? Dùng Pythagore.
* 4
. 3
. 2
. 5

# ENGINE_LATTICE
@ Hóa học 12 · Cấu tạo tinh thể kim loại (đếm nguyên tử trong ô mạng là phần mở rộng)
? Nguyên tử ở đỉnh ô góp 1/8, ở mặt góp 1/2, ở cạnh góp 1/4, ở tâm góp 1. Đường chéo mặt a√2, đường chéo khối a√3. Tính chất của chất rắn phụ thuộc cả loại nguyên tử lẫn cách chúng sắp xếp.
= Ô mạng cơ sở của tinh thể. | Nguyên tử ở vị trí này thuộc chung bao nhiêu ô?
+ Nguyên tử ở đỉnh ô lập phương đóng góp 1/8 cho ô đó | Đỉnh thuộc chung 8 ô
- Ô lập phương tâm khối có 9 nguyên tử thuộc riêng nó | 8 × 1/8 + 1 = 2
+ Kim loại dẻo vì các lớp ion trượt lên nhau mà electron tự do vẫn giữ chúng lại | Liên kết kim loại không bị đứt
- Tinh thể muối ăn cũng dẻo như kim loại vì cùng là mạng tinh thể | Lớp ion trượt thì cùng dấu gặp nhau, đẩy vỡ tinh thể
~ Kim cương và than chì đều chỉ có carbon mà một chất rất cứng, một chất mềm. Lan nói “chắc carbon của hai chất khác nhau”. Bằng chứng nào cho thấy khác biệt ở chỗ khác? | Đốt cháy hoàn toàn cả hai thì được gì? | Đốt cả hai đều chỉ ra CO₂, vậy cùng nguyên tố. Khác nhau ở cách sắp xếp: mạng tứ diện so với các lớp trượt lên nhau.
> Đốt cháy chất chứa carbon thì sản phẩm nào cho biết nguyên tố? | Hai chất cho cùng một sản phẩm duy nhất thì nguyên tử của chúng giống hay khác nhau? | Vậy độ cứng khác nhau phải do điều gì?
* Đốt cháy cả hai đều chỉ tạo CO₂, vậy khác ở cách sắp xếp
. Kim cương đắt hơn than chì, vậy khác ở số proton
. Than chì có màu đen, vậy trong đó có lẫn sắt
! Đồng kết tinh kiểu lập phương tâm diện, cạnh ô a. Số nguyên tử trong một ô và bán kính nguyên tử theo a là bao nhiêu? | Các nguyên tử chạm nhau dọc theo cạnh hay theo đường chéo mặt? | 8 × 1/8 + 6 × 1/2 = 4 nguyên tử. Chạm nhau theo đường chéo mặt: 4r = a√2 nên r = a√2/4.
> Ô tâm diện có nguyên tử ở mấy đỉnh, mấy mặt? Mỗi vị trí góp mấy phần? | Trên một mặt vuông, những nguyên tử nào chạm nhau? | Đường chéo mặt a√2 bằng mấy lần bán kính?
* 4 và a√2/4
. 2 và a√3/4
. 4 và a/2
. 14 và a√2/4

# ENGINE_REVOLUTION
@ Toán 12 · Ứng dụng tích phân tính thể tích
? V = π∫f²(x)dx. Lát cắt giữa hai đường f ≥ g ≥ 0 có diện tích bằng diện tích hình tròn ngoài trừ diện tích hình tròn trong. (a − b)² khác a² − b².
= Thể tích khối tròn xoay khi quay hình phẳng quanh trục Ox. | Cắt một lát mỏng: lát ấy là hình gì, bán kính bằng gì?
+ Mỗi thiết diện vuông góc với Ox là một hình tròn bán kính f(x), với f(x) > 0 | Diện tích π[f(x)]²
- Bán kính ở mọi chỗ gấp đôi thì thể tích gấp đôi | Diện tích lát gấp bốn nên thể tích gấp bốn
+ Quay nửa hình tròn quanh đường kính được khối cầu | Có thể dùng để chứng minh công thức thể tích khối cầu
- Thể tích bằng π(∫f(x)dx)² | V = π∫f²(x)dx: bình phương trước rồi mới lấy tích phân
~ Hình giới hạn bởi y = x và y = x² trên [0; 1] quay quanh Ox. Hà tính π∫(x − x²)²dx. Hình lát cắt cho thấy sai ở đâu? | Lát cắt là hình tròn đặc hay hình vành khăn? | Lát cắt là vành khăn: diện tích π(x² − x⁴), tức lấy hiệu hai bình phương, không phải bình phương của hiệu.
> Vẽ hai đường trên [0; 1]: đường nào ở trên? | Cắt khối bằng mặt phẳng vuông góc với Ox: lát cắt có lỗ ở giữa không? | Diện tích lát cắt = diện tích hình tròn ngoài trừ hình tròn trong. Có giống π(x − x²)² không?
* Lát cắt là vành khăn nên phải lấy hiệu hai bình phương
. Lát cắt là hình vuông nên phải bỏ số π đi
. Lát cắt là hình tròn đặc nên phải lấy tổng hai hàm số
! Hình phẳng giới hạn bởi y = √x, trục Ox, x = 0 và x = 4 quay quanh Ox. Thể tích là bao nhiêu? | Bình phương của √x là gì? | π∫₀⁴ x dx = π × 8 = 8π.
> Bán kính của lát cắt tại x là bao nhiêu? Diện tích lát cắt bằng gì? | Viết V = π∫ từ 0 tới 4 của biểu thức ấy. | Tìm nguyên hàm rồi thay cận.
* 8π
. 16π
. 4π
. 64π/3

# ENGINE_DYNGEO
@ Toán 10 · Hệ thức lượng trong tam giác; Toán 9 · Đường tròn ngoại tiếp, nội tiếp
? S = pr = abc/(4R), p là nửa chu vi. Tâm đường tròn ngoại tiếp tam giác vuông là trung điểm cạnh huyền. Ví dụ cụ thể có thể bác bỏ một mệnh đề nhưng không chứng minh được nó cho mọi trường hợp.
= Các điểm đặc biệt của tam giác khi kéo một đỉnh. | Thử với ba loại tam giác: nhọn, vuông, tù.
+ Trọng tâm luôn nằm bên trong tam giác | Nó chia mỗi trung tuyến theo tỉ lệ 2 : 1
- Tâm đường tròn ngoại tiếp luôn nằm bên trong tam giác | Tam giác tù thì nó nằm bên ngoài
+ Trong tam giác vuông, trực tâm trùng với đỉnh góc vuông | Hai cạnh góc vuông là hai đường cao
- Kéo hình trên máy thấy đúng mọi trường hợp là đã chứng minh xong | Thử bao nhiêu cũng chưa bao quát mọi trường hợp, phải lập luận
~ Kéo đỉnh A mười lần, lần nào ba đường cao cũng cắt nhau tại một điểm. Nam ghi “đã chứng minh”. Giá trị thật của việc kéo thử là gì? | Mười trường hợp đúng có loại trừ trường hợp thứ mười một không? | Kéo thử giúp phát hiện và tin vào dự đoán, và chỉ một phản ví dụ là đủ bác bỏ. Chứng minh phải dựa trên suy luận cho tam giác bất kì.
> Có bao nhiêu tam giác khác nhau? Nam đã thử bao nhiêu? | Nếu chỉ một tam giác không thỏa thì mệnh đề “mọi tam giác” thế nào? | Kéo thử hữu ích ở bước nào của việc làm toán?
* Giúp nêu dự đoán, còn chứng minh phải suy luận cho mọi tam giác
. Đủ thay cho chứng minh nếu kéo thử từ mười lần trở lên
. Không có giá trị gì vì hình trên máy luôn bị sai số
! Tam giác có ba cạnh 5, 12, 13. Bán kính đường tròn ngoại tiếp và nội tiếp lần lượt là bao nhiêu? | Tam giác này có gì đặc biệt? Diện tích S = pr, p là nửa chu vi. | Tam giác vuông nên R = 13/2 = 6,5. Diện tích 30, nửa chu vi 15 nên r = 2.
> Kiểm tra 5² + 12² với 13². | Tâm đường tròn ngoại tiếp của tam giác loại ấy nằm ở đâu? | Tính diện tích, nửa chu vi p, rồi dùng S = pr.
* 6,5 và 2
. 6,5 và 4
. 13 và 2
. 6 và 2,5

# ENGINE_BIO_DNA
@ Sinh học 10 · Nucleic acid; Sinh học 12 · Chức năng của DNA
? DNA mạch kép: A = T, G = C; DNA có T, RNA có U. A–T nối bằng 2 liên kết hydrogen, G–C bằng 3: H = 2A + 3G. Tổng N = 2A + 2G.
= Cấu trúc phân tử DNA mạch kép. | Dùng nguyên tắc bổ sung: biết một loại thì suy ra loại nào?
+ Số nucleotide loại A bằng số loại T | Vì A luôn bắt cặp với T
- Hai mạch của DNA có trình tự giống hệt nhau | Chúng bổ sung và ngược chiều nhau
+ DNA giàu cặp G–C cần nhiệt độ cao hơn để tách mạch | Mỗi cặp G–C có 3 liên kết hydrogen
- DNA của hai loài khác nhau được tạo từ các loại nucleotide khác nhau | Cùng bốn loại A, T, G, C, chỉ khác trình tự
~ Phân tích vật chất di truyền của một virus được A 23%, G 26%, C 18%, U 33%. Bạn kết luận “đây là DNA mạch kép, máy đo sai chút”. Hai dấu hiệu nào bác bỏ? | Có U hay T? Tỉ lệ A có bằng loại bổ sung với nó không? | Có U nên là RNA. A khác U và G khác C nên không phải mạch kép mà là mạch đơn.
> Base nào chỉ có ở RNA, base nào chỉ có ở DNA? | Ở phân tử mạch kép, tỉ lệ A so với base bổ sung của nó phải thế nào? | So các cặp số 23 và 33, 26 và 18: chênh lệch có nhỏ như sai số đo không?
* Có U nên là RNA; A khác U, G khác C nên là mạch đơn
. Có G nên là RNA; tổng bằng 100% nên là mạch đơn
. Có A nên là DNA; G lớn hơn C nên là mạch kép
! Một gene dài 3000 nucleotide (cả hai mạch), loại A chiếm 20%. Tổng số liên kết hydrogen là bao nhiêu? | Tính số A, số G rồi nhân 2 và 3. | A = T = 600, G = C = 900. Liên kết hydrogen: 2 × 600 + 3 × 900 = 3900.
> A chiếm 20% của 3000 là bao nhiêu? Suy ra T. | Phần còn lại chia đều cho G và C. | Mỗi cặp A–T góp 2, mỗi cặp G–C góp 3: có bao nhiêu cặp mỗi loại?
* 3900
. 3600
. 3000
. 7800

# ENGINE_BIO_LEAF
@ Sinh học 11 · Quang hợp ở thực vật
? Pha sáng: nước bị phân li, tạo ATP, NADPH và một chất khí. Chu trình Calvin: dùng CO₂, ATP, NADPH tạo đường. O₂ duy trì sự cháy, CO₂ thì không.
= Quang hợp ở lá cây. | Pha sáng làm ra gì, pha tối dùng những gì?
+ O₂ thoát ra trong quang hợp có nguồn gốc từ nước | Do quang phân li nước ở pha sáng
- Pha tối của quang hợp chỉ xảy ra vào ban đêm | Nó cần ATP và NADPH của pha sáng nên thường xảy ra ban ngày
+ Diệp lục hấp thụ ít ánh sáng lục nên lá có màu lục | Ánh sáng lục bị phản xạ và truyền qua nhiều hơn
- Nhiệt độ càng cao thì quang hợp càng mạnh | Quá nóng thì enzyme mất hoạt tính, khí khổng đóng
~ Thí nghiệm: cây rong trong nước chiếu sáng có bọt khí. Dũng nói bọt khí là CO₂ vì “sinh vật nào cũng thở ra CO₂”. Kiểm tra thế nào? | Khí nào làm que đóm còn tàn đỏ bùng cháy? | Thu khí rồi đưa que đóm tàn đỏ vào: que bùng cháy, đó là O₂. Che tối thì bọt ngừng, chứng tỏ khí liên quan tới ánh sáng.
> Có ánh sáng thì cây rong làm quá trình nào mạnh hơn: quang hợp hay hô hấp? | Mỗi quá trình thải ra khí gì? | Que đóm tàn đỏ phản ứng khác nhau thế nào với hai khí ấy?
* Thử bằng que đóm tàn đỏ, que bùng cháy là O₂
. Nhìn màu bọt khí, khí không màu thì chắc là CO₂
. Đếm số bọt khí, càng nhiều thì càng chắc là CO₂
! Dùng nước có oxygen đánh dấu ¹⁸O và CO₂ thường cho cây quang hợp. ¹⁸O xuất hiện đầu tiên ở đâu? | Phân tử nước bị tách ra ở pha nào, sản phẩm là gì? | Nước bị phân li ở pha sáng cho O₂, nên ¹⁸O có trong khí O₂ thoát ra chứ không ở glucose.
> Nước tham gia vào pha nào của quang hợp? | Ở đó nước bị tách thành những gì? | Nguyên tử oxygen của nước đi theo sản phẩm nào? Của CO₂ đi vào đâu?
* Trong khí O₂ thoát ra
. Trong phân tử glucose
. Trong phân tử ATP
. Trong khí CO₂ còn dư

# ENGINE_BIO_HEART
@ Sinh học 11 · Hệ tuần hoàn, chu kì tim
? Chu kì tim T = 60/nhịp tim (s). Lưu lượng tim = nhịp tim × thể tích tâm thu. Khi tim đập nhanh, thời gian dãn bị rút ngắn nhiều hơn thời gian co. Phần thời gian co = thời gian co/T.
= Một chu kì tim ở người trưởng thành dài khoảng 0,8 s. | Tim đang co hay dãn? Van nào mở, van nào đóng?
+ Tâm nhĩ co trước, tâm thất co sau | Xung truyền từ nút xoang nhĩ xuống nút nhĩ thất chậm lại một chút
- Khi tâm thất co, van nhĩ thất mở ra | Van nhĩ thất đóng, van động mạch mở
+ Trong một chu kì, thời gian dãn chung giúp tim nghỉ và nhận máu | Khoảng 0,4 s
- Tim đập càng nhanh thì thời gian nghỉ của tim càng dài | Thời gian dãn bị rút ngắn nhiều nhất
~ Nhịp tim 200 lần mỗi phút, một bạn nói “bơm nhiều lần nên máu đi nhiều hơn, càng tốt”. Vì sao có thể ngược lại? | Tâm thất cần thời gian để làm gì trước khi co? | Thời gian dãn quá ngắn nên tâm thất chưa kịp đầy máu, mỗi nhịp đẩy ít máu, lưu lượng có thể giảm và cơ tim cũng ít được nuôi.
> Nhịp 200 lần/phút thì mỗi chu kì dài bao nhiêu giây? | Tâm thất nhận máu vào giai đoạn nào? Giai đoạn ấy còn lại bao lâu? | Lưu lượng = nhịp × lượng máu mỗi nhịp: khi một số tăng, một số giảm thì tích thế nào?
* Tâm thất chưa kịp đầy máu nên mỗi nhịp đẩy đi ít hơn
. Máu bị nóng lên quá mức nên không chở được oxygen
. Van tim biến mất tạm thời khi tim đập quá nhanh
! Nhịp tim 75 lần mỗi phút thì một chu kì dài 0,8 s, trong đó tâm thất co 0,3 s. Trong 24 giờ, tâm thất co tổng cộng khoảng bao nhiêu giờ? | Tâm thất co chiếm mấy phần của mỗi chu kì? | 0,3 : 0,8 = 37,5% của 24 giờ, tức 9 giờ; còn lại 15 giờ nghỉ. Vì vậy tim đập cả đời mà không mỏi.
> Lấy 0,3 chia cho 0,8: tâm thất co chiếm mấy phần thời gian? | Tỉ lệ ấy có giữ nguyên suốt cả ngày nếu nhịp tim không đổi không? | Nhân với 24 giờ.
* 9 giờ
. 15 giờ
. 24 giờ
. 3 giờ

# ENGINE_BIO_POP
@ Sinh học 12 · Di truyền quần thể, chọn lọc tự nhiên
? Tần số allele a = aa + ½Aa, tính trên những cá thể tham gia sinh sản. Chọn lọc làm tăng tần số allele của những cá thể sống sót; áp lực càng mạnh thì thay đổi càng nhanh.
= Tần số allele của quần thể qua các thế hệ. | Có nhân tố nào đang tác động? Nó có nhìn thấy allele lặn trong kiểu gene dị hợp không?
+ Chọn lọc đào thải kiểu hình lặn làm tần số allele lặn giảm ngày càng chậm | Khi hiếm, allele lặn nằm phần lớn trong thể dị hợp
- Quần thể đạt cân bằng di truyền là quần thể đang tiến hóa mạnh | Khi cân bằng, tần số allele không đổi
+ Di – nhập gene có thể đưa allele mới vào quần thể | Do cá thể hoặc giao tử từ nơi khác tới
- Đột biến làm tần số allele thay đổi rất nhanh | Tần số đột biến ở mỗi gene rất thấp nên thay đổi chậm
~ Nông dân dùng mãi một loại thuốc trừ sâu, vài năm sau thuốc hết tác dụng. Người bán khuyên tăng liều gấp ba. Dựa vào chọn lọc, lời khuyên nào tốt hơn? | Tăng liều thì những con nào sống sót? | Tăng liều chọn lọc mạnh hơn cho sâu kháng thuốc. Nên luân phiên loại thuốc, dùng thiên địch, chừa vùng không phun để giữ allele mẫn cảm.
> Vì sao thuốc hết tác dụng: từng con sâu quen thuốc, hay những con chịu được đã sinh sôi? | Tăng liều gấp ba thì áp lực chọn lọc thay đổi thế nào? | Làm sao để những con còn nhạy thuốc vẫn sống sót và giao phối?
* Luân phiên biện pháp và chừa vùng không phun thuốc
. Tăng liều mỗi năm một ít cho sâu quen dần với thuốc
. Phun chính thuốc ấy nhưng tăng số lần phun gấp đôi
! Quần thể có 0,36 AA : 0,48 Aa : 0,16 aa. Toàn bộ aa bị chết trước tuổi sinh sản. Tần số allele a ở thế hệ con là bao nhiêu? | Chỉ những kiểu gene nào tạo giao tử? Tính lại tỉ lệ trong nhóm ấy. | Còn AA 0,36 và Aa 0,48, tổng 0,84. Tần số a = 0,24 : 0,84 ≈ 0,286, giảm từ 0,4.
> aa chết hết thì còn những kiểu gene nào sinh sản? Tổng tỉ lệ của chúng là bao nhiêu? | Chia lại để tổng bằng 1. | Tần số a = ½ × tỉ lệ Aa mới.
* 0,286
. 0,4
. 0
. 0,24

# ENGINE_CHEM_TITR
@ Hóa học 11 · Chuẩn độ acid – base
? Tại điểm tương đương: n(acid) = n(base), với acid và base một nấc C₁V₁ = C₂V₂. Kết quả lặp lại phải sát nhau (chênh không quá khoảng 0,1 mL) mới đáng tin.
= Chuẩn độ dung dịch HCl bằng dung dịch NaOH đã biết nồng độ. | Tại điểm tương đương, số mol H⁺ và OH⁻ quan hệ thế nào?
+ Tại điểm tương đương, số mol NaOH đã dùng bằng số mol HCl ban đầu | Phản ứng theo tỉ lệ 1 : 1
- Với acid mạnh và base mạnh, pH tại điểm tương đương lớn hơn 7 | Bằng 7 ở 25 °C
+ Gần điểm tương đương, thêm một giọt có thể làm pH thay đổi vài đơn vị | Đó là bước nhảy pH
- Tráng bình tam giác bằng chính dung dịch HCl cần chuẩn độ trước khi làm | Làm vậy sẽ thừa HCl; chỉ tráng bằng nước cất
~ Ba lần chuẩn độ được 20,1; 20,0; 23,4 mL. Hà lấy trung bình cả ba. Nên xử lí thế nào? | Lần nào lệch hẳn? Có thể do đâu? | Lần 23,4 có thể đã nhỏ quá điểm cuối hoặc đọc sai. Nên làm thêm vài lần tới khi các kết quả sát nhau rồi lấy trung bình những lần đó, và ghi chú lần bị loại.
> So ba số: hai số nào sát nhau, số nào lệch, lệch bao nhiêu mL? | Lần lệch có thể do đâu: đọc vạch, còn bọt khí, nhỏ quá tay? | Lấy trung bình cả ba thì kết quả bị kéo về phía nào? Bỏ một số có cần lí do không?
* Làm thêm vài lần, chỉ lấy trung bình các kết quả sát nhau
. Lấy trung bình cả ba vì số liệu nào cũng phải dùng
. Chỉ lấy kết quả 23,4 vì đó là lần đo sau cùng
! Chuẩn độ 20 mL dung dịch HCl cần 25 mL NaOH 0,10 M. Nồng độ HCl là bao nhiêu? | Tính số mol NaOH trước. | 0,0025 mol NaOH phản ứng với 0,0025 mol HCl trong 0,020 L, nồng độ 0,125 M.
> Số mol NaOH = C × V (đổi mL ra L). | Phương trình phản ứng cho tỉ lệ mol HCl : NaOH bằng bao nhiêu? | Lấy số mol HCl chia cho thể tích của nó.
* 0,125 M
. 0,080 M
. 0,100 M
. 0,250 M

# ENGINE_CHEM_REACT
@ Hóa học 10 · Tốc độ phản ứng hóa học
? Phản ứng cần va chạm đủ năng lượng và đúng hướng. v = k[A]ᵐ[B]ⁿ. Tốc độ tăng theo nồng độ, nhiệt độ, diện tích bề mặt; chất xúc tác hạ năng lượng hoạt hóa.
= Các phân tử va chạm và phản ứng với nhau. | Đếm hai thứ: số va chạm mỗi giây và phần va chạm vượt được năng lượng hoạt hóa.
+ Tăng nồng độ làm số va chạm mỗi giây tăng | Có nhiều phân tử hơn trong cùng thể tích
- Xúc tác làm giảm biến thiên enthalpy của phản ứng | Nó hạ năng lượng hoạt hóa, còn enthalpy không đổi
+ Với phản ứng có chất khí, tăng áp suất thường làm phản ứng nhanh hơn | Phân tử khí bị ép lại gần nhau hơn
- Phản ứng nào tỏa nhiều nhiệt thì cũng xảy ra nhanh | Tốc độ phụ thuộc năng lượng hoạt hóa, không phụ thuộc nhiệt tỏa ra
~ Bột mì bay trong kho kín có thể nổ khi gặp tia lửa, trong khi bao bột mì để yên khó cháy. Yếu tố nào giải thích khác biệt? | Cùng khối lượng, bột bay lơ lửng tiếp xúc với không khí khác bột trong bao thế nào? | Bột bay có diện tích tiếp xúc với oxygen rất lớn, cháy cực nhanh và tỏa nhiệt dồn dập. Cùng một chất, khác diện tích bề mặt thì khác tốc độ.
> Phản ứng cháy của bột mì xảy ra ở đâu: bên trong hạt hay ở bề mặt? | Cùng khối lượng, chia nhỏ và rải ra thì tổng bề mặt thay đổi thế nào? | Bột trong bao tiếp xúc với không khí ở mấy phần của số hạt?
* Diện tích tiếp xúc với oxygen lớn hơn rất nhiều
. Bột mì bay lên biến thành một chất dễ cháy hơn
. Bột mì bay lên có năng lượng hoạt hóa bằng không
! Phản ứng có tốc độ v = k[A][B]². Nồng độ A tăng gấp 3 và nồng độ B giảm một nửa thì tốc độ thay đổi thế nào? | Thay từng thừa số: A góp mấy lần, B bình phương góp mấy lần? | 3 × (1/2)² = 0,75, tốc độ còn 75% so với ban đầu.
> Thay [A] bằng 3[A] thì v nhân với bao nhiêu? | Thay [B] bằng ½[B]: vì có bình phương nên v nhân với bao nhiêu? | Nhân hai hệ số lại rồi so với 1.
* Còn 0,75 lần
. Tăng 1,5 lần
. Tăng 6 lần
. Không đổi

# ENGINE_CHEM_MOL
@ Hóa học 10 · Liên kết cộng hóa trị; Chuyên đề 10.1 · Hình học phân tử
? Liên kết cộng hóa trị là sự xen phủ của các đám mây electron, các nguyên tử vẫn dao động. Phân tử phân cực khi tổng vectơ moment lưỡng cực của các liên kết khác 0. Mọi mô hình đều lược bớt một số chi tiết.
= Cấu tạo và hình dạng của các phân tử đơn giản. | Viết công thức Lewis trước, đếm cặp dùng chung và cặp riêng.
+ Phân tử NH₃ có một cặp electron riêng trên nitrogen | Nhờ vậy nó có dạng chóp tam giác
- Liên kết ba gồm ba liên kết σ | Gồm một liên kết σ và hai liên kết π
+ Phân tử CO₂ thẳng vì quanh carbon chỉ có hai vùng electron | Hai vùng đẩy nhau xa nhất là 180°
- Độ dài liên kết C≡C lớn hơn C–C | Liên kết ba ngắn hơn và mạnh hơn
~ Mô hình que và quả cầu cho thấy các nguyên tử cách xa nhau, nối bằng que cứng. Khi dùng mô hình này, điều gì cần nhớ là không giống thật? | Trong phân tử thật có que không? Các nguyên tử có đứng yên không? | Que chỉ biểu diễn cặp electron dùng chung; các đám mây electron xen phủ nhau và nguyên tử luôn dao động. Mô hình đúng về góc và thứ tự nối, không đúng về mọi mặt.
> Trong mô hình, que biểu diễn điều gì? Ngoài đời có vật rắn nào nối hai nguyên tử không? | Các nguyên tử trong phân tử thật có đứng yên và cách xa như hai quả cầu không? | Mô hình đúng ở điểm nào, đơn giản hóa ở điểm nào?
* Que chỉ là kí hiệu, thực ra các đám mây electron xen phủ nhau
. Số lượng nguyên tử trong mô hình luôn sai so với công thức
. Góc giữa các que được chọn tùy ý nên không có ý nghĩa
! Phân tử nào sau đây không phân cực dù chứa liên kết phân cực: NH₃, H₂O, CCl₄, HCl? | Phân tử nào có hình dạng đối xứng để các liên kết phân cực triệt tiêu? | CCl₄ dạng tứ diện đều nên bốn liên kết phân cực triệt tiêu nhau.
> Vẽ hình dạng từng phân tử. | Đặt mũi tên moment lưỡng cực trên mỗi liên kết. | Phân tử nào có tổng các mũi tên bằng 0 nhờ đối xứng?
* CCl₄
. NH₃
. H₂O
. HCl

# CHEM_BALANCE_SCALE CHEM_REACTION
@ Khoa học tự nhiên 8 · Định luật bảo toàn khối lượng, phương trình hóa học
? Tổng khối lượng chất phản ứng = tổng khối lượng sản phẩm, tính cả chất khí. Cân bằng: số nguyên tử mỗi nguyên tố ở hai vế bằng nhau; nên cân bằng nguyên tố đứng một mình sau cùng.
= Cân bằng phương trình hóa học. | Đếm riêng từng loại nguyên tử ở hai vế, chỉ được đổi hệ số đứng trước.
+ Tổng khối lượng các chất trước và sau phản ứng bằng nhau | Số nguyên tử mỗi loại không đổi
- Số phân tử trước và sau phản ứng luôn bằng nhau | Ví dụ 2H₂ + O₂ → 2H₂O: ba phân tử thành hai
- Có thể sửa H₂O thành H₂O₂ để cân bằng oxygen | Đổi chỉ số là đổi sang chất khác
+ Hệ số cho biết tỉ lệ số phân tử các chất tham gia và tạo thành | Đó cũng là tỉ lệ số mol
~ Đốt củi, tro nhẹ hơn củi nhiều. Một bạn kết luận định luật bảo toàn khối lượng sai. Thí nghiệm nào kiểm tra công bằng? | Có chất nào bay đi mà chưa được cân không? | Đốt trong bình kín đặt trên cân: số chỉ không đổi. Khi đốt ngoài trời, CO₂ và hơi nước bay đi, oxygen lấy từ không khí chưa được tính.
> Củi cháy tạo ra những chất nào? Chất nào ở thể khí? | Người cân tro đã cân những chất ấy chưa? Có tính oxygen lấy từ không khí không? | Phải bố trí thế nào để không chất nào vào hay ra?
* Đốt trong bình kín đặt trên cân, theo dõi số chỉ
. Đốt nhiều củi hơn rồi cân lại lượng tro nhiều hơn
. Đốt củi ướt rồi so tro với tro của củi khô
! Cân bằng C₄H₁₀ + O₂ → CO₂ + H₂O với các hệ số nguyên nhỏ nhất. Hệ số của O₂ là bao nhiêu? | Cân bằng C và H trước, đếm O sau, rồi khử phân số. | C₄H₁₀ + 13/2 O₂ → 4CO₂ + 5H₂O, nhân đôi: hệ số của O₂ là 13.
> Với 1 phân tử C₄H₁₀, cần mấy CO₂ và mấy H₂O? | Đếm tổng số nguyên tử O ở vế phải: chẵn hay lẻ? | O₂ có 2 nguyên tử O. Nhân cả phương trình với số nào để hệ số thành số nguyên?
* 13
. 6,5
. 9
. 26

# CHEM_SN2_MECHANISM
@ Hóa học 12 · Chuyên đề 12.1 · Cơ chế phản ứng hữu cơ; Hóa học 11 · Dẫn xuất halogen
? Chất nào có mặt trong bước quyết định tốc độ thì xuất hiện trong biểu thức tốc độ. OH⁻ trong nước thế halogen; KOH trong ethanol đun nóng tách HX.
= Phản ứng thế nucleophile một bước ở dẫn xuất halogen. | Liên kết mới hình thành và liên kết cũ đứt xảy ra lần lượt hay cùng lúc?
+ Liên kết với nhóm OH hình thành đồng thời với việc đứt liên kết C–X | Phản ứng chỉ có một giai đoạn
- Dẫn xuất halogen bậc ba phản ứng theo cơ chế này nhanh nhất | Ba nhóm lớn che chắn nên rất khó tấn công
+ Nhóm tấn công tới từ phía đối diện với nhóm halogen | Ít bị cản và đẩy nhất
- Phản ứng của CH₃Br với NaOH tạo ra ethanol | Tạo methanol CH₃OH
~ Đo tốc độ: gấp đôi nồng độ CH₃Br thì tốc độ gấp đôi; gấp đôi nồng độ OH⁻ thì tốc độ cũng gấp đôi. Số liệu này ủng hộ cơ chế nào? | Chất nào có mặt trong bước quyết định tốc độ? | Cả hai chất đều có mặt trong bước quyết định tốc độ, phù hợp với cơ chế một bước (SN2). Nếu là hai bước (SN1) thì tốc độ không phụ thuộc OH⁻.
> Viết v = k[CH₃Br]ᵐ[OH⁻]ⁿ: số liệu cho m và n bằng bao nhiêu? | Nếu bước chậm chỉ có CH₃Br thì tăng OH⁻ có làm tốc độ đổi không? | Vậy trong bước quyết định tốc độ có mặt những chất nào?
* Một bước, cả hai chất cùng tham gia bước quyết định tốc độ
. Hai bước, chỉ CH₃Br tham gia bước quyết định tốc độ
. Hai bước, chỉ OH⁻ tham gia bước quyết định tốc độ
! Đun CH₃CH₂CH₂Br với dung dịch NaOH trong nước thu được sản phẩm hữu cơ chính là gì? | Nhóm nào thay thế cho Br? Môi trường nước hay môi trường ethanol? | Trong nước, OH thay thế Br, tạo propan-1-ol. Trong ethanol đun nóng thì mới chủ yếu tách HBr thành propene.
> Carbon gắn với Br mang một phần điện tích gì? Nhóm nào trong dung dịch sẽ tấn công vào đó? | Trong nước thì phản ứng thế hay phản ứng tách chiếm ưu thế? | Thay Br bằng nhóm ấy rồi gọi tên sản phẩm, nhớ đánh số vị trí.
* Propan-1-ol
. Propan-2-ol
. Propene
. Propane
`;
