/** Vật lí. Cách viết: xem `quizBank/index.ts`. */
export const LY = String.raw`
# PHYS_RADIOACTIVE_DECAY
@ Vật lí 12 · Hiện tượng phóng xạ
? N = N₀·2^(−t/T) = N₀·e^(−λt), với λ = ln2/T. Phân rã của mỗi hạt là ngẫu nhiên; công thức là quy luật thống kê. Tuổi suy từ tỉ số N/N₀: tỉ số càng nhỏ thì mẫu càng già.
= Một mẫu chất phóng xạ có chu kì bán rã T. | Chia đôi mấy lần thì tới lúc đang xét? Có điều kiện bên ngoài nào chen vào phép chia đôi ấy không?
+ Sau 3 chu kì bán rã, còn lại 12,5% số hạt nhân ban đầu | Chia đôi ba lần: 50%, 25%, 12,5%
- Đun nóng mẫu lên thì nó phân rã nhanh hơn | Phóng xạ là quá trình tự phát của hạt nhân, không phụ thuộc nhiệt độ hay áp suất
+ Hằng số phóng xạ càng lớn thì chu kì bán rã càng ngắn | T = ln2/λ, với λ là hằng số phóng xạ
- Hạt nhân nào đã tồn tại lâu thì sắp phân rã hơn hạt nhân mới sinh | Xác suất phân rã trong mỗi giây như nhau, hạt nhân không già đi
~ Mẫu chỉ có 8 hạt nhân phóng xạ. An nói: “Sau một chu kì bán rã chắc chắn còn đúng 4 hạt.” Nhận xét nào đúng? | Tung 8 đồng xu thì có chắc được đúng 4 mặt ngửa không? | Phóng xạ là quá trình ngẫu nhiên. Quy luật còn một nửa chỉ đúng gần chính xác khi số hạt rất lớn; với 8 hạt thì có thể còn 3, 5 hay số khác.
> Phân rã của một hạt có định trước được không? | Tung 8 đồng xu nhiều lần, số mặt ngửa mỗi lần có giống nhau không? Tung 8 triệu đồng thì tỉ lệ ổn định hơn hay kém hơn? | Vậy “còn một nửa” là lời nói về từng hạt, hay về trung bình của rất nhiều hạt?
* Chưa chắc, vì quy luật này chỉ chặt chẽ với số hạt rất lớn
. Đúng, vì định luật phóng xạ áp dụng cho mọi số hạt
. Sai, vì sau một chu kì thì cả 8 hạt đều phân rã hết
! Người ta xác định tuổi khúc gỗ cổ bằng carbon 14, nhưng mẫu bị lẫn rễ cây mới mọc. Tuổi tính ra sẽ lệch thế nào so với tuổi thật? | Rễ cây mới làm tỉ lệ carbon 14 trong mẫu cao lên hay thấp đi? | Rễ mới còn nhiều carbon 14 nên tỉ lệ đo được cao hơn, tưởng như mẫu mới phân rã ít; tuổi tính ra nhỏ hơn tuổi thật.
> Vật càng già thì tỉ số N/N₀ của carbon 14 càng lớn hay càng nhỏ? | Rễ cây mới có tỉ số này gần bằng bao nhiêu? | Trộn hai phần lại, tỉ số đo được dịch về phía nào, và người đo sẽ suy ra tuổi ra sao?
* Nhỏ hơn tuổi thật
. Lớn hơn tuổi thật
. Vẫn đúng tuổi thật
. Không tính được tuổi

# PHYS_TWO_MOVERS
@ Vật lí 10 · Chuyển động thẳng đều (Khoa học tự nhiên 7 · Tốc độ)
? Chuyển động thẳng đều: x = x₀ + v(t − t₀). Hai vật gặp nhau khi x₁ = x₂. Đi ngược chiều thì khoảng cách giảm theo tổng hai tốc độ, đi cùng chiều thì giảm theo hiệu hai tốc độ. Vật quay lại: tốc độ trung bình = quãng đường : thời gian, vận tốc trung bình = độ dịch chuyển : thời gian.
= Hai xe chuyển động thẳng đều trên cùng một con đường. | Xét xem trong mỗi giờ khoảng cách giữa hai xe đổi bao nhiêu.
+ Đi ngược chiều lại gần nhau thì khoảng cách giảm theo tổng hai tốc độ | Cả hai xe cùng góp phần rút ngắn
+ Trên đồ thị tọa độ theo thời gian, lúc gặp nhau là giao điểm hai đường | Tại đó hai xe có cùng tọa độ ở cùng thời điểm
- Đi cùng chiều thì xe sau luôn đuổi kịp xe trước nếu chờ đủ lâu | Xe sau phải nhanh hơn thì khoảng cách mới giảm
- Một xe đi từ A tới B rồi về A thì tốc độ trung bình và vận tốc trung bình cả chuyến bằng nhau | Về đúng chỗ cũ thì độ dịch chuyển bằng không, còn quãng đường đã đi thì không
~ Xe sau chạy 50 km/h đuổi theo xe trước chạy 40 km/h, đang cách 20 km. Một bạn nói: “Xe sau đi hết 20 km là tới, mất 20 chia 50 giờ.” Nhận xét nào đúng? | Trong lúc xe sau đi 20 km, xe trước làm gì? | Xe trước vẫn đi tiếp, mỗi giờ xe sau chỉ rút ngắn được hiệu hai tốc độ.
> Sau một giờ mỗi xe đi được bao xa? | Khoảng cách 20 km lúc này thay đổi bao nhiêu? | Muốn rút hết khoảng cách thì cần bao nhiêu lần như vậy?
* Sai, vì xe trước cũng đi tiếp nên phải chia cho hiệu hai tốc độ
. Đúng, vì xe sau chỉ cần đi hết đoạn đường đang cách xe trước
. Sai, vì phải chia khoảng cách cho tổng hai tốc độ của hai xe
! Hai nơi A, B cách nhau 110 km. Xe một đi từ A với 40 km/h, 30 phút sau xe hai đi từ B ngược chiều với 50 km/h. Kể từ lúc xe một đi, sau bao lâu hai xe gặp nhau? | Trong 30 phút đầu chỉ có một xe chạy. | Đoạn còn lại khi xe hai đi là 90 km, hai xe cùng rút ngắn mỗi giờ 90 km nên cần thêm 1 giờ.
> Sau 30 phút đầu, hai xe còn cách nhau bao xa? | Từ lúc đó mỗi giờ khoảng cách giảm bao nhiêu? | Thời gian cần tìm tính từ mốc nào?
* Sau 1,5 giờ
. Sau 1 giờ
. Sau 72 phút
. Sau 2 giờ

# PHYS_RAIL_ROD
@ Vật lí 12 · Lực từ và hiện tượng cảm ứng điện từ
? Thanh vuông góc với ray, B vuông góc với mặt phẳng mạch: ε = Blv, I = ε/R, F = BIl. Lực từ lên thanh có dòng điện cảm ứng luôn cản chuyển động của thanh (định luật Lenz).
= Thanh dẫn được kéo trượt đều trên hai ray nối kín bằng điện trở, trong từ trường vuông góc mặt phẳng ray. | Nghĩ xem điện năng trên điện trở lấy từ đâu.
+ Kéo nhanh gấp đôi thì suất điện động trong thanh tăng gấp đôi | ε = Blv tỉ lệ thuận với tốc độ
+ Lực từ tác dụng lên thanh ngược chiều với vận tốc của nó | Đúng định luật Lenz: cản nguyên nhân sinh ra dòng điện
- Thanh đã trượt đều thì không cần lực kéo nào nữa | Phải có lực kéo cân bằng với lực từ cản
- Đổi chiều từ trường thì lực từ sẽ đẩy thanh chạy nhanh thêm | Dòng điện cũng đổi chiều nên lực từ vẫn cản
~ Một bạn đề xuất: đẩy thanh một cái rồi buông, dòng điện cảm ứng sẽ thắp đèn mãi vì thanh tự chạy. Đánh giá thế nào? | Điện năng làm đèn sáng được lấy từ đâu? | Lực từ cản làm thanh chậm dần, động năng chuyển thành điện năng rồi hết.
> Khi buông tay, còn lực nào tác dụng theo phương chuyển động? | Lực ấy cùng chiều hay ngược chiều vận tốc? | Đèn sáng tiêu thụ năng lượng, năng lượng của thanh đổi ra sao?
* Không được, thanh chậm dần vì động năng chuyển thành điện năng
. Được, vì dòng điện cảm ứng tạo lực đẩy thanh tiếp tục chạy tới
. Được, vì từ trường cung cấp năng lượng mãi cho mạch điện kín
! Thanh dài 50 cm trượt đều 5 m/s trên hai ray trong từ trường 0,4 T vuông góc, điện trở mạch 2 Ω, bỏ qua ma sát. Lực kéo cần giữ thanh chạy đều bằng bao nhiêu? | Thanh chạy đều thì lực kéo cân bằng với lực nào? | ε = 1 V, I = 0,5 A, lực từ BIl bằng 0,1 N.
> Suất điện động trong thanh tính thế nào từ B, l, v? | Dòng điện qua mạch bao nhiêu? | Lực từ lên thanh có dòng ấy là bao nhiêu, lực kéo phải so với nó ra sao?
* Bằng 0,1 N
. Bằng 0,2 N
. Bằng 0,5 N
. Bằng 0,4 N

# PHYS_PHOTOELECTRIC
@ Vật lí 12 · Hiệu ứng quang điện (chuyên đề vật lí lượng tử)
? Photon có năng lượng ε = hf = hc/λ. Hiện tượng quang điện xảy ra khi λ ≤ λ₀ = hc/A. Phương trình Einstein: hc/λ = A + động năng ban đầu cực đại, và e·Uₕ bằng động năng cực đại ấy.
= Ánh sáng đơn sắc chiếu vào cathode của tế bào quang điện. | Tách hai câu hỏi: mỗi photon mạnh tới đâu, và có bao nhiêu photon.
+ Khi đã có quang điện, tăng cường độ sáng thì dòng bão hòa tăng | Nhiều photon hơn nên nhiều electron bật ra hơn mỗi giây
+ Bước sóng càng ngắn thì electron bật ra có động năng cực đại càng lớn | Photon mạnh hơn, trừ công thoát còn dư nhiều hơn
- Ánh sáng đỏ đủ mạnh thì làm bật được electron khỏi mọi kim loại | Mỗi photon đỏ không đủ thắng công thoát của nhiều kim loại
- Tăng cường độ sáng làm từng electron bật ra chuyển động nhanh hơn | Động năng cực đại chỉ phụ thuộc bước sóng và kim loại
~ Tấm kẽm tích điện âm mất dần điện tích khi chiếu đèn hồ quang, nhưng đặt tấm kính chắn giữa thì không mất nữa. Giải thích nào hợp lí? | Kính cho loại bức xạ nào đi qua, giữ lại loại nào? | Kính chặn tia tử ngoại, ánh sáng nhìn thấy còn lại không đủ năng lượng để làm bật electron khỏi kẽm.
> Đèn hồ quang phát ra những loại bức xạ nào? | Tấm kính giữ lại phần nào trong số đó? | Phần còn lọt qua có photon mạnh hay yếu so với công thoát của kẽm?
* Kính chặn tia tử ngoại, phần sáng còn lại không đủ năng lượng
. Kính làm chùm sáng yếu đi nên không còn đủ số photon cần thiết
. Kính tích điện dương và hút các electron trở lại mặt tấm kẽm
! Chiếu bức xạ 400 nm vào cathode có công thoát 2,1 eV. Cần đặt hiệu điện thế hãm cỡ bao nhiêu để dòng quang điện vừa tắt? | Đổi bước sóng ra năng lượng photon tính bằng eV trước. | Photon khoảng 3,1 eV, trừ công thoát còn khoảng 1 eV nên cần hãm bằng khoảng 1 V.
> Một photon 400 nm mang bao nhiêu eV? | Sau khi thắng công thoát còn dư bao nhiêu cho electron? | Hiệu điện thế nào thì lấy đi đúng phần động năng ấy?
* Khoảng 1,0 V
. Khoảng 3,1 V
. Khoảng 2,1 V
. Khoảng 5,2 V

# PHYS_EM_WAVE_3D
@ Vật lí 11 · Sóng điện từ; Vật lí 12 · Mô hình sóng điện từ
? E, B và hướng truyền từng đôi vuông góc, lập thành tam diện thuận; E và B dao động cùng pha. Sóng cơ cần môi trường vật chất để truyền, sóng điện từ thì không.
= Một sóng điện từ truyền trong chân không. | Nhớ lại ba điều: hai trường vuông góc với nhau, cùng pha, và cùng vuông góc với hướng truyền. Ý nào trái với ba điều ấy?
+ Khi vectơ cường độ điện trường đổi chiều thì vectơ cảm ứng từ cũng đổi chiều | Hai trường dao động cùng pha
- Sóng điện từ cần không khí hoặc dây dẫn mới truyền được | Nó truyền được trong chân không, như ánh sáng từ Mặt Trời tới Trái Đất
- Điện trường cực đại tại nơi từ trường bằng không | Hai trường cùng cực đại và cùng bằng không
+ Đi từ chân không vào nước, tần số sóng không đổi còn bước sóng ngắn lại | Tần số do nguồn quyết định, tốc độ trong nước nhỏ hơn nên bước sóng giảm
~ Đặt điện thoại đang bật chuông vào bình thủy tinh rồi hút hết không khí: vẫn gọi tới được nhưng không nghe thấy chuông. Thí nghiệm này là bằng chứng cho điều gì? | Cái gì vào được bình và cái gì không ra được khỏi bình? | Sóng điện từ mang cuộc gọi đi qua được chân không, còn sóng âm là sóng cơ nên cần môi trường.
> Cuộc gọi tới điện thoại nhờ loại sóng nào? Tiếng chuông tới tai nhờ loại sóng nào? | Khi hút hết không khí, loại sóng nào vẫn qua được khoảng trống? | Hai loại sóng ấy khác nhau ở điều kiện truyền nào?
* Sóng điện từ qua được chân không, sóng âm thì không
. Sóng điện từ và sóng âm đều cần không khí để truyền
. Thủy tinh chặn sóng điện từ nhưng để sóng âm đi qua
! Sóng điện từ truyền theo hướng từ nam ra bắc. Tại một điểm, lúc vectơ cường độ điện trường thẳng đứng hướng lên thì vectơ cảm ứng từ hướng về đâu? | Dùng tam diện thuận: điện trường, từ trường, hướng truyền. Quay bàn tay phải từ điện trường sang từ trường thì ngón cái chỉ hướng truyền. | Hướng về phía đông: quay từ hướng lên sang hướng đông thì ngón cái bàn tay phải chỉ về phía bắc, đúng hướng truyền.
> Chọn trước ba hướng: truyền về phía bắc, E thẳng đứng lên. B phải nằm trên trục nào để vuông góc với cả hai? | Trên trục ấy còn hai chiều. Thử từng chiều với bàn tay phải: quay từ E sang B thì ngón cái chỉ hướng nào? | Chiều nào cho ngón cái chỉ về phía bắc?
* Phía đông
. Phía tây
. Phía nam
. Hướng xuống

# PHYS_EARTH_SEASONS
@ Vật lí 10 · Chuyên đề Trái Đất và bầu trời; Địa lí 10
? Mùa do góc chiếu của tia sáng và độ dài ngày quyết định, cả hai thay đổi vì trục Trái Đất nghiêng và giữ nguyên phương. Tia càng gần vuông góc thì mỗi mét vuông nhận càng nhiều năng lượng.
= Trái Đất chuyển động quanh Mặt Trời với trục nghiêng không đổi phương. | Cầm quả bóng nghiêng đi một vòng quanh bàn, giữ nguyên phương nghiêng: nửa trên lúc nào ngả về phía bàn?
+ Khi Việt Nam là mùa hè thì Australia là mùa đông | Hai bán cầu lần lượt ngả về phía Mặt Trời
- Trục Trái Đất đổi hướng nghiêng theo từng mùa | Trục luôn nghiêng về cùng một phía trong không gian, chỉ vị trí Trái Đất thay đổi
+ Nắng chiếu càng xiên thì mỗi mét vuông mặt đất nhận được càng ít năng lượng | Cùng một chùm nắng phải trải ra diện tích rộng hơn
- Vào ngày xuân phân, chỉ có vùng xích đạo có ngày dài bằng đêm | Hôm đó mọi nơi đều có ngày và đêm dài xấp xỉ nhau
~ Nhiều người tin rằng mùa hè nóng vì Trái Đất ở gần Mặt Trời hơn. Dữ kiện nào bác bỏ điều đó mạnh nhất? | Tìm một dữ kiện cho thấy lúc gần Mặt Trời nhất thì ở nước ta lại là mùa gì. | Trái Đất gần Mặt Trời nhất vào đầu tháng 1, đúng mùa đông ở Bắc bán cầu. Vậy khoảng cách không phải nguyên nhân chính, mà là trục nghiêng.
> Nếu mùa do khoảng cách thì hai bán cầu phải có mùa giống nhau hay khác nhau trong cùng một tháng? | Trái Đất gần Mặt Trời nhất vào khoảng tháng mấy? | Tháng ấy ở nước ta là mùa gì, có khớp với giả thuyết không?
* Đầu tháng 1 Trái Đất gần Mặt Trời nhất mà ta đang mùa đông
. Mặt Trời ở rất xa nên hơi ấm truyền tới chậm nửa năm
. Trái Đất tự quay một vòng quanh trục hết một ngày đêm
! Nếu trục Trái Đất nghiêng 40° thay vì khoảng 23,4° thì khí hậu nước ta sẽ thay đổi theo hướng nào? | Độ cao Mặt Trời lúc trưa sẽ dao động trong năm nhiều hơn hay ít hơn? | Góc nắng và độ dài ngày thay đổi trong năm nhiều hơn, nên chênh lệch giữa mùa hè và mùa đông lớn hơn.
> Trục nghiêng gây ra mùa. Nếu trục không nghiêng thì có mùa không? | Trục nghiêng nhiều hơn thì đường vĩ độ có Mặt Trời lên thiên đỉnh di chuyển rộng hơn hay hẹp hơn? | Khi đó góc nắng và độ dài ngày ở nước ta giữa hai mùa chênh nhau thế nào?
* Chênh lệch giữa hè và đông lớn hơn
. Chênh lệch giữa hè và đông gần như mất
. Quanh năm đều nóng như mùa hè
. Hè và đông đổi chỗ cho nhau

# PHYS_NEWTON_CRADLE
@ Vật lí 10 · Định luật bảo toàn động lượng
? Động lượng của hệ: Σmv trước = Σmv sau. Va chạm đàn hồi còn giữ thêm động năng: Σ½mv² trước = Σ½mv² sau. Dự đoán đúng phải thỏa mãn cả hai.
= Con lắc Newton gồm năm quả cầu thép giống nhau, va chạm coi như đàn hồi. | Viết tổng động lượng ngay trước và ngay sau va chạm: hai bên có khớp không?
+ Ngay trước và ngay sau va chạm, tổng động lượng của các quả cầu bằng nhau | Thời gian va chạm rất ngắn, ngoại lực theo phương ngang không đáng kể
- Tại điểm cao nhất, quả cầu có động lượng lớn nhất | Ở đó vận tốc bằng 0 nên động lượng bằng 0
+ Nâng quả cầu lên cao gấp bốn thì tốc độ lúc chạm gấp hai | Tốc độ tỉ lệ với căn bậc hai của độ cao
- Các quả ở giữa không hề chịu lực vì chúng đứng yên | Chúng truyền lực cho nhau trong thời gian rất ngắn, lực hai phía gần cân bằng
~ Thả hai quả, Bình đoán: “Một quả bên kia sẽ văng ra với tốc độ gấp đôi, vì như thế động lượng vẫn bảo toàn.” Cần dùng định luật nào nữa để bác bỏ? | Tính động năng trước và sau trong dự đoán của Bình. | Động lượng khớp nhưng động năng sau sẽ gấp đôi động năng trước, năng lượng không tự sinh ra được. Va chạm đàn hồi phải giữ cả hai.
> Đặt mỗi quả m, tốc độ tới v: động lượng trước va chạm bằng bao nhiêu? Dự đoán của Bình có giữ được động lượng không? | Giờ tính ½mv² trước và sau theo dự đoán ấy: hai số có bằng nhau không? | Va chạm đàn hồi đòi giữ nguyên những đại lượng nào?
* Bảo toàn năng lượng
. Định luật III Newton
. Định luật vạn vật hấp dẫn
! Dán băng dính cho hai quả cuối dính liền nhau rồi thả một quả ở đầu này. Ngay sau va chạm, tổng động lượng và chuyển động của cặp quả dính nhau thế nào? | Cặp quả có khối lượng gấp đôi. Tổng động lượng có đổi không? | Tổng động lượng của cả hệ vẫn như trước va chạm. Cặp quả nặng gấp đôi nên bay ra với tốc độ nhỏ hơn quả được thả, và quả tới không dừng hẳn mà bật lại một chút.
> Có ngoại lực nào theo phương ngang tác dụng lên hệ trong lúc va chạm không? Vậy đại lượng nào được bảo toàn? | Cặp dính nhau nặng gấp mấy quả tới? | Cùng một động lượng mà khối lượng lớn hơn thì tốc độ thế nào?
* Tổng không đổi, cặp quả bay ra chậm hơn quả tới
. Tổng tăng gấp đôi vì có hai quả cùng bay ra
. Tổng không đổi, cặp quả bay ra nhanh bằng quả tới
. Tổng bằng 0 vì cặp quả quá nặng nên đứng yên

# PHYS_FREE_FALL
@ Vật lí 10 · Sự rơi tự do
? v = gt, h = ½gt², v² = 2gh; gia tốc rơi tự do không phụ thuộc khối lượng. Trong không khí còn có lực cản, phụ thuộc hình dạng và tốc độ. Muốn kiểm tra một yếu tố thì giữ nguyên các yếu tố khác.
= Thả một vật rơi tự do từ trạng thái nghỉ, lấy g = 10 m/s². | Lập bảng: sau 1 s, 2 s, 3 s vật nhanh bao nhiêu và rơi được bao xa?
+ Sau 3 s vật có vận tốc 30 m/s | Mỗi giây vận tốc tăng thêm 10 m/s
- Trong giây thứ hai vật rơi được 10 m | Sau 1 s rơi 5 m, sau 2 s rơi 20 m, nên riêng giây thứ hai rơi 15 m
+ Đồ thị vận tốc theo thời gian là đường thẳng đi qua gốc tọa độ | Gia tốc không đổi và vận tốc đầu bằng 0
- Vật nặng gấp đôi thì gia tốc rơi tự do gấp đôi | Trọng lực gấp đôi nhưng khối lượng cũng gấp đôi, nên gia tốc như nhau
~ Tờ giấy phẳng rơi chậm hơn hòn đá, Chi kết luận: “Vật nhẹ rơi chậm hơn.” Thí nghiệm nào kiểm tra được kết luận đó bằng cách chỉ thay đổi một yếu tố? | Làm sao giữ nguyên khối lượng của tờ giấy mà đổi lực cản không khí? | Vo tròn tờ giấy: khối lượng không đổi mà nó rơi nhanh hẳn lên. Vậy nguyên nhân là lực cản không khí, không phải khối lượng.
> Tờ giấy và hòn đá khác nhau ở những điểm nào ngoài khối lượng? | Muốn quy nguyên nhân cho một yếu tố thì những yếu tố khác phải ra sao? | Phương án nào chỉ đổi hình dạng mà không đổi khối lượng?
* Vo tròn tờ giấy rồi thả cùng một tờ giấy phẳng
. Thả hòn đá từ chỗ cao hơn tờ giấy phẳng
. Thả hai hòn đá giống nhau cùng một lúc
! Từ miệng giếng cạn, thả hòn đá và nghe tiếng chạm đáy sau 3 s. Lấy g = 10 m/s² và bỏ qua thời gian âm truyền, giếng sâu 45 m. Nếu tính cả thời gian âm truyền lên thì độ sâu thật thế nào? | Trong 3 s ấy, hòn đá rơi trọn 3 s hay ít hơn? | 3 s gồm cả lúc rơi lẫn lúc âm truyền lên, nên thời gian rơi thật ngắn hơn 3 s và giếng nông hơn 45 m, khoảng 41 đến 42 m.
> 3 s nghe được gồm hai giai đoạn nối tiếp nào? | Thời gian rơi thật so với 3 s thì lớn hơn hay nhỏ hơn? | h = ½gt²: t nhỏ hơn thì h tính lại sẽ thế nào so với 45 m?
* Nhỏ hơn 45 m
. Lớn hơn 45 m
. Vẫn đúng 45 m
. Gấp đôi 45 m

# PHYS_KINEMATICS_1D
@ Vật lí 10 · Chuyển động thẳng biến đổi đều
? Tốc độ trung bình = tổng quãng đường/tổng thời gian. Biến đổi đều: v = v₀ + at, v² − v₀² = 2as. Độ dốc đồ thị d–t là vận tốc; diện tích dưới đồ thị v–t là độ dịch chuyển.
= Một xe chuyển động thẳng; ta đọc đồ thị độ dịch chuyển và đồ thị vận tốc theo thời gian. | Hỏi hai điều: đang nhìn đồ thị nào, và cần đọc chiều cao, độ dốc hay diện tích?
+ Độ dốc của đồ thị độ dịch chuyển – thời gian cho biết vận tốc | Độ dốc là độ dịch chuyển chia cho thời gian
- Đồ thị vận tốc cắt trục thời gian nghĩa là xe về tới chỗ xuất phát | Đó là lúc vận tốc bằng 0, xe dừng để đổi chiều
- Gia tốc âm thì xe luôn chạy chậm dần | Nếu vận tốc cũng âm thì xe chạy nhanh dần theo chiều âm
+ Quãng đường đi được không bao giờ nhỏ hơn độ lớn của độ dịch chuyển | Hai giá trị bằng nhau khi đi thẳng không đổi chiều
~ Đi từ nhà tới trường với tốc độ 20 km/h, về với tốc độ 30 km/h, Dũng tính tốc độ trung bình cả đi lẫn về là 25 km/h. Sai ở đâu? | Lượt đi và lượt về, lượt nào tốn nhiều thời gian hơn? | Tốc độ trung bình là tổng quãng đường chia tổng thời gian. Lượt chậm kéo dài hơn nên kết quả là 24 km/h, không phải trung bình cộng.
> Chọn quãng đường cho dễ, chẳng hạn 60 km mỗi lượt: mỗi lượt đi hết mấy giờ? | Tổng quãng đường và tổng thời gian là bao nhiêu? | Chia hai tổng ấy rồi so với 25 km/h, giải thích vì sao lệch về phía nào.
* Hai lượt tốn thời gian khác nhau nên không được lấy trung bình cộng
. Vì về tới nhà nên tốc độ trung bình của cả chuyến phải bằng không
. Phải cộng hai tốc độ lại vì quãng đường dài gấp đôi một lượt
! Xe chạy 15 m/s thì phanh, chậm dần đều với gia tốc có độ lớn 5 m/s². Nếu tốc độ ban đầu gấp đôi, quãng đường phanh thay đổi thế nào? | Quãng đường phanh tỉ lệ với vận tốc đầu theo lũy thừa mấy? | s = v²/(2a): từ 22,5 m thành 90 m, tức gấp bốn. Vì vậy chạy nhanh nguy hiểm hơn ta tưởng.
> Khi xe dừng hẳn thì v = 0. Thay vào v² − v₀² = 2as, em được s theo v₀ thế nào? | v₀ nhân 2 thì v₀² nhân mấy? | Tính lại quãng đường phanh với cả hai tốc độ để kiểm tra.
* Gấp bốn, từ 22,5 m thành 90 m
. Gấp đôi, từ 22,5 m thành 45 m
. Không đổi, vì cùng một gia tốc phanh
. Gấp ba, từ 22,5 m thành 67,5 m

# PHYS_RELATIVE_VELOCITY
@ Vật lí 10 · Tốc độ và vận tốc (tổng hợp vận tốc)
? v₁₃ = v₁₂ + v₂₃ (cộng vectơ). Thời gian qua sông = bề rộng/thành phần vận tốc vuông góc với bờ. Hai hệ chuyển động đều so với nhau thì hiện tượng cơ học diễn ra như nhau.
= Thuyền qua sông có dòng nước chảy đều. | Tách vận tốc thành hai phần: ngang sông và dọc bờ. Phần nào liên quan tới điều đang hỏi?
+ Mũi thuyền vuông góc với bờ thì thời gian qua sông ngắn nhất | Khi đó toàn bộ vận tốc của thuyền so với nước dùng để sang ngang
- Nước chảy càng mạnh thì thuyền sang bờ bên kia càng lâu, dù mũi vẫn vuông góc bờ | Dòng nước chỉ đẩy dọc bờ, không ảnh hưởng thời gian sang ngang
+ Người ngồi yên trên thuyền vẫn chuyển động so với bờ | Vận tốc phụ thuộc hệ quy chiếu
- Thuyền 4 m/s, nước 3 m/s vuông góc nhau thì thuyền đi so với bờ với tốc độ 7 m/s | Phải cộng vectơ: √(4² + 3²) = 5 m/s
~ Trong toa tàu chạy đều, Hà tung quả bóng thẳng lên và nó rơi lại đúng tay. Hà nói: “Vậy tàu đang đứng yên.” Kết luận này sai vì sao? | Ngay lúc rời tay, quả bóng đã có sẵn vận tốc nào? | Bóng mang sẵn vận tốc của tàu, nên so với tàu nó chỉ lên rồi xuống. Tàu đứng yên hay chạy đều thì kết quả giống nhau, không phân biệt được.
> Người đứng dưới đường ray thấy quả bóng đi theo đường nào khi tàu chạy đều? | Theo phương ngang, có lực nào làm bóng chậm lại so với tàu không? | Hiện tượng trong toa tàu chạy đều có khác gì trong toa đứng yên không?
* Bóng cũng mang vận tốc của tàu, nên không phân biệt được
. Bóng nhẹ quá nên không khí trong toa giữ nó lại
. Tung chưa đủ cao, tung cao hơn thì bóng sẽ rơi về sau
! Thuyền chạy so với nước 5 m/s, nước chảy 3 m/s, sông rộng 80 m. Muốn cập đúng bến đối diện thì mất bao lâu? | Muốn không bị trôi thì mũi thuyền phải hướng thế nào so với dòng nước? Khi đó cả 5 m/s có còn dùng để sang ngang không? | Phần ngang còn √(5² − 3²) = 4 m/s, nên mất 20 s; lâu hơn 16 s khi để mũi vuông góc bờ và chấp nhận bị trôi.
> Vẽ tam giác vận tốc: cạnh nào là vận tốc thuyền so với nước, cạnh nào là dòng nước, hướng tổng phải thế nào để không trôi? | Trong tam giác vuông ấy, 5 m/s là cạnh huyền hay cạnh góc vuông? | Tính thành phần sang ngang rồi lấy bề rộng sông chia cho nó.
* 20 s
. 16 s
. 10 s
. 27 s

# PHYS_MEASUREMENT_ERROR
@ Vật lí 10 · Thực hành tính sai số trong phép đo
? Sai số ngẫu nhiên làm số đo phân tán; sai số hệ thống làm mọi số đo lệch về một phía. Với v = s/t thì sai số tỉ đối δv = δs + δt, trong đó δA = ΔA/A.
= Đo chiều dài nhiều lần bằng thước có độ chia nhỏ nhất 1 mm. | Phân biệt: lần này lệch bên này, lần kia lệch bên kia, hay lần nào cũng lệch về cùng một phía?
+ Đo nhiều lần rồi lấy trung bình giúp giảm ảnh hưởng của sai số ngẫu nhiên | Những lần lệch lên và lệch xuống bù bớt cho nhau
- Thước bị mòn mất 2 mm ở đầu, chỉ cần đo thật nhiều lần là kết quả đúng | Đó là sai số hệ thống, lần nào cũng lệch cùng một phía
- Kết quả ghi 25,0 ± 0,1 cm nghĩa là giá trị thật chắc chắn bằng 25,0 cm | Nó nằm trong khoảng từ 24,9 tới 25,1 cm
+ Đo bề dày 100 tờ giấy rồi chia 100 cho kết quả tốt hơn đo một tờ | Sai số của phép đo cũng được chia cho 100
~ Hai nhóm đo gia tốc rơi tự do. Nhóm A được 9,2; 9,2; 9,3. Nhóm B được 9,5; 9,9; 10,0. Giá trị đúng là 9,8. Nhận xét nào hợp lí? | Nhóm nào các số sát nhau? Nhóm nào trung bình gần 9,8? | Nhóm A đo rất chụm nhưng lệch hẳn một phía, dấu hiệu của sai số hệ thống. Nhóm B phân tán hơn nhưng trung bình đúng 9,8. Chụm chưa chắc đã đúng.
> Tính trung bình của từng nhóm rồi so với 9,8. | Nhóm nào các số sát nhau hơn? “Sát nhau” nói về loại sai số nào? | Cả ba số của một nhóm cùng lệch về một phía thì gợi ý loại sai số nào?
* Nhóm A chụm nhưng có thể mắc sai số hệ thống
. Nhóm A tốt hơn hẳn vì ba kết quả gần như nhau
. Nhóm B phải bỏ hết vì ba kết quả khác nhau
! Tính vận tốc từ quãng đường 100,0 cm (sai số 0,1 cm) và thời gian 0,50 s (sai số 0,01 s). Muốn kết quả chính xác hơn thì nên cải thiện phép đo nào trước? | So sai số tỉ đối: 0,1/100,0 với 0,01/0,50. | Quãng đường chỉ sai 0,1% còn thời gian sai 2%. Sai số tỉ đối của thương là tổng hai số ấy, nên thời gian mới là chỗ cần sửa.
> Tính sai số tỉ đối của quãng đường và của thời gian ra phần trăm. | Sai số tỉ đối của vận tốc bằng tổng hai số ấy: số nào đóng góp nhiều hơn? | Giảm một nửa số nhỏ hay giảm một nửa số lớn thì có lợi hơn?
* Phép đo thời gian
. Phép đo quãng đường
. Cả hai như nhau
. Không cần sửa gì

# PHYS_FORCE_COMPOSITION
@ Vật lí 10 · Tổng hợp và phân tích lực, cân bằng lực
? F² = F₁² + F₂² + 2F₁F₂cos α. Vật cân bằng khi tổng các lực theo mỗi phương đều bằng 0. Trên dốc, trọng lực có thành phần dọc dốc P·sin α và vuông góc dốc P·cos α.
= Hai lực đồng quy 6 N và 8 N tác dụng lên một vật. | Hợp lực nằm giữa hiệu và tổng của hai lực. Góc nào ứng với từng trường hợp?
+ Hợp lực có thể bằng 10 N | Khi hai lực vuông góc, √(6² + 8²) = 10 N
- Hợp lực có thể bằng 1 N | Nhỏ nhất là 2 N, khi hai lực ngược chiều
+ Thêm một lực thứ ba 10 N thích hợp thì vật có thể cân bằng | Lực ấy ngược chiều và bằng hợp lực của hai lực kia khi chúng vuông góc
- Hợp lực luôn lớn hơn mỗi lực thành phần | Khi góc tù đủ lớn, hợp lực nhỏ hơn cả hai lực
~ Phơi quần áo, Lan cố kéo dây thật thẳng ngang rồi treo vật nặng ở giữa, dây đứt. Lan nói: “Tại dây kém.” Giải thích vật lí nào thỏa đáng hơn? | Hai đoạn dây gần nằm ngang thì phần thẳng đứng của lực căng lớn hay nhỏ? | Dây càng gần nằm ngang thì phần thẳng đứng càng nhỏ, muốn đỡ cùng trọng lượng thì lực căng phải rất lớn. Để dây võng xuống thì lực căng nhỏ đi.
> Vẽ ba lực tại điểm treo: trọng lượng và hai lực căng. Phần nào của lực căng đỡ được vật? | Khi dây gần nằm ngang, sin của góc nghiêng lớn hay nhỏ? | Phần thẳng đứng phải giữ nguyên bằng trọng lượng, vậy lực căng phải thay đổi thế nào?
* Dây gần nằm ngang nên lực căng phải rất lớn
. Dây nằm ngang nên trọng lượng của vật tăng lên
. Dây nằm ngang nên không còn lực căng để đỡ vật
! Hộp nằm yên trên mặt phẳng nghiêng 30°. Tăng dần góc nghiêng mà hộp vẫn chưa trượt. Lực ma sát nghỉ thay đổi thế nào? | Hộp đứng yên thì ma sát nghỉ phải cân bằng với thành phần nào của trọng lực? | Ma sát nghỉ luôn bằng thành phần trọng lực dọc mặt nghiêng, mà thành phần ấy tăng theo sin của góc, nên ma sát nghỉ tăng tới khi chạm giới hạn thì hộp trượt.
> Vật còn đứng yên thì hợp lực dọc dốc bằng bao nhiêu? | Thành phần dọc dốc của trọng lực là P·sin α: tăng α thì nó thay đổi thế nào? | Ma sát nghỉ phải theo thành phần ấy cho tới giới hạn nào?
* Tăng dần để cân bằng thành phần dọc dốc
. Giảm dần vì áp lực lên mặt dốc giảm
. Không đổi vì hộp vẫn đứng yên một chỗ
. Bằng không vì hộp chưa chuyển động

# PHYS_MOMENT_LEVER
@ Vật lí 10 · Moment lực, cân bằng của vật rắn
? Moment lực M = F·d, với d là cánh tay đòn: khoảng cách từ trục quay tới giá của lực. Cân bằng khi tổng moment theo hai chiều quay bằng nhau. Trọng lượng của thanh đồng chất đặt ở trung điểm.
= Một thanh cứng quay được quanh trục, có các lực tác dụng. | Với mỗi lực, kẻ đường vuông góc từ trục tới giá của lực: đoạn ấy dài bao nhiêu?
+ Lực có giá đi qua trục quay thì không làm thanh quay | Cánh tay đòn bằng 0 nên moment bằng 0
- Lực lớn hơn thì luôn làm thanh quay mạnh hơn | Còn phụ thuộc cánh tay đòn
+ Đẩy cửa ở gần tay nắm nhẹ hơn đẩy ở gần bản lề | Cánh tay đòn dài hơn nên cần lực nhỏ hơn
- Dùng đòn bẩy nâng vật thì được lợi cả về lực lẫn về đường đi | Lợi bao nhiêu lần về lực thì thiệt bấy nhiêu lần về đường đi
~ Ốc quá chặt, Minh vặn không nổi bằng cờ lê ngắn nên lồng thêm ống dài vào cán. Bạn cho rằng ống dài làm “lực tay mạnh lên”. Nói thế nào mới chính xác? | Lực tay của Minh có đổi không? Cái gì trong tích lực nhân cánh tay đòn đã đổi? | Lực tay không đổi. Cánh tay đòn dài ra nên moment lực tăng, vì vậy ốc quay được.
> Viết M = F·d cho hai trường hợp ống ngắn và ống dài. | Trong hai trường hợp, tay Minh ấn mạnh khác nhau hay như nhau? | Ốc xoay được là nhờ đại lượng nào đủ lớn?
* Lực tay như cũ, moment lực tăng do cánh tay đòn dài hơn
. Lực tay tăng lên đúng bằng số lần ống dài hơn cán cũ
. Moment lực như cũ, chỉ có ma sát ở con ốc giảm đi
! Thanh đồng chất dài 4 m, nặng 10 kg, trục đỡ cách đầu trái 1 m. Phải treo vật bao nhiêu ở đầu trái để thanh nằm ngang? | Trọng lượng của thanh đặt ở đâu, cách trục bao xa? | Trọng tâm thanh ở giữa, cách trục 1 m về bên phải. Vật ở đầu trái cũng cách trục 1 m, nên cần đúng 10 kg.
> Trung điểm của thanh 4 m cách đầu trái bao nhiêu, cách trục đỡ bao nhiêu? | Trọng lượng của thanh làm thanh quay về phía nào? | Vật treo ở đầu trái có cánh tay đòn bao nhiêu? Viết hai moment bằng nhau.
* 10 kg
. 30 kg
. 5 kg
. 2,5 kg

# PHYS_NEWTON_LAWS
@ Vật lí 10 · Ba định luật Newton, lực ma sát
? a = F/m, với F là hợp lực đặt lên chính vật đang xét. Lực và phản lực bằng nhau, ngược chiều. Cân đồng hồ chỉ độ lớn lực mà người ép lên nó. Gia tốc cùng chiều với hợp lực, không nhất thiết cùng chiều chuyển động.
= Các vật chuyển động dưới tác dụng của lực. | Tìm hợp lực trước đã. Bằng 0 thì vận tốc giữ nguyên, khác 0 thì có gia tốc.
- Vật đang chuyển động thì phải có lực đẩy nó theo hướng chuyển động | Hợp lực bằng 0 thì vật vẫn chuyển động thẳng đều
+ Cặp lực và phản lực không triệt tiêu nhau vì đặt lên hai vật khác nhau | Chỉ các lực trên cùng một vật mới cân bằng nhau được
+ Cùng một lực kéo, xe có khối lượng gấp đôi thì gia tốc còn một nửa | Gia tốc tỉ lệ nghịch với khối lượng
- Xe tải đâm xe con thì xe tải tác dụng lực lớn hơn lên xe con | Hai lực bằng nhau; xe con khối lượng nhỏ nên gia tốc lớn và hư hại nặng hơn
~ Một bạn hỏi vặn: “Ngựa kéo xe bao nhiêu thì xe kéo lại ngựa bấy nhiêu, vậy làm sao xe chạy được?” Trả lời nào đúng chỗ? | Để biết xe có chạy không thì phải xét những lực đặt lên vật nào? | Phải xét riêng các lực đặt lên xe: lực kéo của ngựa lớn hơn ma sát thì xe có gia tốc. Lực xe kéo lại đặt lên ngựa, không tính cho xe.
> Lực ngựa kéo xe đặt lên vật nào? Lực xe kéo ngựa đặt lên vật nào? | Hai lực đặt lên hai vật khác nhau có triệt tiêu nhau được không? | Liệt kê riêng các lực đặt lên xe: khi nào tổng của chúng hướng về phía trước?
* Hai lực ấy đặt lên hai vật khác nhau, phải xét riêng từng vật
. Lực ngựa kéo xe thật ra lớn hơn lực xe kéo lại ngựa một chút
. Lực kéo lại xuất hiện chậm hơn nên xe kịp chạy trước
! Người nặng 50 kg đứng trên cân trong thang máy, lấy g = 10 m/s². Cân chỉ 60 kg. Thang máy đang làm gì? | Có những lực nào đặt lên người ấy? Cân chỉ độ lớn của lực nào trong số đó? | Hợp lực 100 N hướng lên nên gia tốc 2 m/s² hướng lên. Thang có thể đang đi lên nhanh dần, hoặc đi xuống chậm dần: gia tốc không cho biết chiều chuyển động.
> Lấy khối lượng nhân gia tốc g để có trọng lực, rồi đổi số chỉ 60 kg ra lực cân đẩy lên. | Tính độ lớn và hướng của hợp lực, suy ra gia tốc. | Gia tốc hướng lên thì vật có bắt buộc đang đi lên không? Nghĩ tới lúc thang đi xuống sắp dừng.
* Có gia tốc 2 m/s² hướng lên, chưa biết đang lên hay xuống
. Chắc chắn đang đi lên đều với vận tốc 2 m/s
. Chắc chắn đang đi xuống nhanh dần với gia tốc 2 m/s²
. Đang rơi tự do cùng với người đứng trên cân

# PHYS_SPRING_HOOKE
@ Vật lí 10 · Biến dạng của vật rắn, định luật Hooke
? Trong giới hạn đàn hồi F = k·Δl. Hai lò xo song song: k = k₁ + k₂; nối tiếp: 1/k = 1/k₁ + 1/k₂.
= Một lò xo có độ cứng 100 N/m, đang trong giới hạn đàn hồi. | Lực đàn hồi tính theo độ biến dạng, không phải theo chiều dài. Biến dạng ở đây là bao nhiêu?
+ Treo vật 1 kg thì lò xo dãn khoảng 10 cm, lấy g = 10 m/s² | Δl = F/k = 10/100 = 0,1 m
- Lò xo dài 30 cm thì lực đàn hồi gấp đôi lúc dài 15 cm | Lực tỉ lệ với độ dãn chứ không phải với chiều dài
- Cắt đôi lò xo thì mỗi nửa có độ cứng còn 50 N/m | Mỗi nửa cứng gấp đôi, 200 N/m, vì cùng một lực nó chỉ dãn một nửa
+ Kéo quá giới hạn đàn hồi thì thôi kéo, lò xo không trở về chiều dài cũ | Nó đã biến dạng dẻo
~ Nhóm em vẽ lực theo độ dãn, bốn điểm đầu thẳng hàng qua gốc, điểm thứ năm lệch hẳn. Nam đề nghị xóa điểm thứ năm đi cho đẹp. Cách xử lí nào khoa học? | Có những lí do gì khiến điểm cuối lệch? Làm sao biết là lí do nào? | Đo lại điểm ấy. Nếu vẫn lệch thì đó là kết quả thật: có thể lò xo đã vượt giới hạn đàn hồi, đúng là điều đáng ghi nhận.
> Một điểm lệch có thể do đo sai, cũng có thể do bản chất của lò xo. Làm gì để phân biệt? | Định luật Hooke đúng trong phạm vi nào? | Xóa điểm thứ năm thì mất đi thông tin gì?
* Đo lại, nếu vẫn lệch thì xét lò xo vượt giới hạn đàn hồi
. Xóa đi, vì định luật Hooke nói mọi điểm phải thẳng hàng
. Sửa điểm thứ năm cho nằm đúng trên đường thẳng đã vẽ
! Hai lò xo cùng độ cứng k. Treo vật bằng hai lò xo song song, rồi bằng hai lò xo nối tiếp. Độ dãn trường hợp sau gấp mấy lần trường hợp trước? | Song song thì mỗi lò xo chịu mấy phần trọng lượng? Nối tiếp thì sao? | Song song: mỗi lò xo chịu nửa trọng lượng, dãn một nửa. Nối tiếp: mỗi lò xo chịu cả trọng lượng, cộng lại dãn gấp đôi. Tỉ số là 4.
> Tính độ cứng tương đương khi song song và khi nối tiếp, theo k. | Cùng một trọng lượng P thì Δl = P/k_tđ trong mỗi trường hợp là bao nhiêu? | Lấy độ dãn sau chia cho độ dãn trước.
* 4 lần
. 2 lần
. 1 lần
. 8 lần

# PHYS_FLUID_PRESSURE
@ Vật lí 10 · Khối lượng riêng, áp suất chất lỏng; KHTN 8 · Lực đẩy Archimedes
? p = p₀ + ρgh. Lực đẩy Archimedes F = ρ_lỏng·g·V_chìm. Vật nổi khi lực đẩy cân bằng trọng lượng; vật chìm hẳn thì V_chìm bằng thể tích của vật.
= Chất lỏng đứng yên và các vật nhúng trong đó. | Áp suất chất lỏng phụ thuộc độ sâu và khối lượng riêng; lực đẩy phụ thuộc thể tích phần chìm. Ý này đang nói tới cái nào?
+ Hai điểm cùng độ sâu trong cùng một chất lỏng đứng yên có áp suất bằng nhau | Áp suất chỉ phụ thuộc độ sâu, không phụ thuộc hình dạng bình
- Nhúng chìm hẳn rồi, càng xuống sâu lực đẩy Archimedes càng lớn | Áp suất trên và dưới cùng tăng, phần chênh lệch không đổi
+ Tàu thép nổi được vì phần chìm chiếm chỗ một lượng nước nặng bằng cả tàu | Tàu rỗng nên khối lượng riêng trung bình nhỏ hơn nước
- Đáy bình rộng hơn thì áp suất ở đáy lớn hơn, dù mực nước như nhau | Áp suất chỉ theo độ sâu; bình rộng thì áp lực lớn hơn chứ áp suất thì không
~ Cốc nước đầy tới miệng, có cục nước đá đang nổi. Chi cam đoan khi đá tan nước sẽ tràn. Lập luận nào đúng? | Phần đá chìm chiếm chỗ một thể tích nước nặng bằng bao nhiêu so với cả cục đá? | Phần chìm chiếm chỗ một lượng nước nặng đúng bằng cục đá, nên khi tan, nước đá vừa lấp đầy chỗ ấy. Mực nước không đổi.
> Đá đang nổi thì lực đẩy bằng lực nào? | Vậy phần nước bị chiếm chỗ nặng bằng bao nhiêu so với cả cục đá? | Đá tan thành nước, lượng nước ấy chiếm thể tích bao nhiêu so với chỗ phần chìm để lại?
* Không tràn, nước tan ra vừa đủ lấp chỗ phần chìm
. Tràn, vì phần đá nổi phía trên biến thành nước thêm vào
. Mực nước hạ thấp hẳn, vì nước nhẹ hơn nước đá
! Treo vật vào lực kế: trong không khí chỉ 5 N, nhúng chìm hẳn trong nước chỉ 3 N. Khối lượng riêng của vật gấp mấy lần của nước? | Lực đẩy bằng trọng lượng của phần nước bị chiếm chỗ, tức nước có cùng thể tích với vật. | Lực đẩy 2 N là trọng lượng của nước cùng thể tích, vật nặng 5 N, nên khối lượng riêng gấp 2,5 lần nước.
> Hiệu hai số chỉ của lực kế cho em lực nào? | Lực ấy bằng trọng lượng của lượng nước có thể tích bằng bao nhiêu so với vật? | Hai vật cùng thể tích thì tỉ số khối lượng riêng bằng tỉ số nào?
* 2,5 lần
. 1,7 lần
. 0,6 lần
. 2 lần

# PHYS_WORK_ENERGY
@ Vật lí 10 · Động năng, thế năng, bảo toàn cơ năng
? Wt = mgh, Wđ = ½mv². Không ma sát thì Wt + Wđ không đổi; có ma sát thì phần cơ năng giảm đi biến thành nhiệt.
= Một vật trượt từ đỉnh dốc xuống. | Hỏi: có ma sát không? Nếu có thì phần cơ năng thiếu đi nằm ở đâu?
+ Không có ma sát, tốc độ ở chân dốc chỉ phụ thuộc độ cao của đỉnh | Thế năng mgh chuyển hết thành động năng, khối lượng rút gọn
- Vận tốc gấp đôi thì động năng gấp đôi | Động năng tỉ lệ với bình phương vận tốc nên gấp bốn
- Có ma sát thì định luật bảo toàn năng lượng không còn đúng | Cơ năng giảm nhưng năng lượng toàn phần vẫn bảo toàn, phần hao thành nhiệt
+ Trọng lực không sinh công khi vật đi ngang | Lực vuông góc với độ dịch chuyển
~ Quảng cáo một chiếc xe đồ chơi: “Thả từ dốc cao 1 m, xe tự leo lên dốc bên kia cao 1,2 m mà không cần pin.” Đánh giá nào đúng? | Ở độ cao 1,2 m xe cần thế năng bao nhiêu so với lúc đầu? | Muốn lên 1,2 m xe phải có cơ năng lớn hơn lúc đầu. Không có nguồn năng lượng nào thêm vào thì cùng lắm chỉ lên được 1 m, thực tế thấp hơn vì ma sát.
> So mgh ở độ cao 1 m với mgh ở độ cao 1,2 m. | Xe không có pin thì phần chênh lệch lấy từ đâu? | Kể thêm ma sát thì xe lên cao hơn hay thấp hơn chỗ thả?
* Không thể, vì cơ năng ban đầu không đủ
. Có thể, nếu dốc bên kia đủ thoải
. Có thể, nếu chiếc xe đủ nhẹ
! Vật 2 kg trượt từ độ cao 5 m xuống, tới chân dốc có tốc độ 8 m/s, lấy g = 10 m/s². Bao nhiêu phần trăm cơ năng ban đầu đã thành nhiệt? | Thế năng đầu bằng bao nhiêu, động năng cuối bằng bao nhiêu? | Thế năng đầu 100 J, động năng cuối 64 J, nên 36 J đã thành nhiệt, tức 36%.
> Tính mgh lúc đầu rồi tính ½mv² ở chân dốc. | Hai số lệch nhau bao nhiêu jun, phần ấy đã đi đâu? | Lấy phần mất chia cho giá trị nào thì ra phần trăm cơ năng ban đầu?
* 36%
. 20%
. 64%
. 80%

# PHYS_COLLISION_1D
@ Vật lí 10 · Động lượng và va chạm
? Bảo toàn động lượng: m₁v₁ + m₂v₂ = m₁v₁′ + m₂v₂′; dính nhau thì hai vận tốc sau bằng nhau. Lực trung bình F = Δp/Δt. Động năng ½mv² chỉ được giữ nguyên khi va chạm đàn hồi.
= Hai xe va chạm trên đệm khí nằm ngang, coi như không có ma sát. | Động lượng là vectơ: đã chọn chiều dương và ghi dấu cho từng vận tốc chưa?
+ Va chạm mềm làm giảm động năng nhưng không làm giảm tổng động lượng | Phần động năng mất đi thành nhiệt và làm biến dạng
- Hai xe cùng khối lượng lao vào nhau cùng tốc độ rồi dính lại thì tổng động lượng bị mất | Trước đó tổng đã bằng 0 vì hai vectơ ngược chiều
+ Độ biến thiên động lượng của hai xe bằng nhau về độ lớn và ngược chiều | Hệ quả của định luật III Newton
- Tổng động năng luôn bảo toàn trong mọi va chạm | Chỉ bảo toàn trong va chạm đàn hồi
~ Xe hơi đời mới có đầu xe dễ bẹp. Dũng chê: “Xe cứng như xe cũ mới an toàn.” Lập luận nào phản bác đúng? | Độ biến thiên động lượng như nhau. Nếu thời gian va chạm dài hơn thì lực thế nào? | Đầu xe bẹp dần làm va chạm kéo dài hơn. Cùng độ biến thiên động lượng mà thời gian dài hơn thì lực trung bình lên người nhỏ hơn.
> Xe dừng hẳn từ cùng một tốc độ thì Δp của hai loại xe khác nhau hay như nhau? | F = Δp/Δt: đầu xe bẹp dần làm Δt thay đổi thế nào? | Lực tác dụng lên người ngồi trong xe thay đổi ra sao?
* Đầu xe bẹp dần kéo dài va chạm nên lực nhỏ đi
. Đầu xe bẹp làm động lượng của xe không đổi hướng
. Đầu xe bẹp làm khối lượng của xe giảm đi nhiều
! Xe A 1 kg chạy 6 m/s đâm vào xe B 2 kg đứng yên rồi dính nhau. Vận tốc chung và phần động năng bị hao là bao nhiêu? | Tìm vận tốc chung từ bảo toàn động lượng rồi mới tính động năng hai lần. | Vận tốc chung 6/3 = 2 m/s. Động năng từ 18 J còn 6 J, hao 12 J, tức hai phần ba.
> Tổng động lượng trước va chạm bằng bao nhiêu? Sau khi dính nhau khối lượng chung là bao nhiêu? | Từ vận tốc chung tính động năng sau, rồi so với động năng trước. | Phần hao bằng mấy phần của động năng ban đầu?
* 2 m/s, hao hai phần ba
. 2 m/s, hao một phần ba
. 3 m/s, hao một nửa
. 6 m/s, không hao

# PHYS_CIRCULAR_MOTION
@ Vật lí 10 · Chuyển động tròn đều, lực hướng tâm
? Lực hướng tâm F = mv²/r = mω²r là hợp lực hướng vào tâm, không phải một loại lực mới. Ma sát nghỉ lớn nhất: F = μmg. Theo quán tính, vật không chịu lực thì đi thẳng.
= Một vật chuyển động tròn đều bán kính r. | Vẽ mũi tên vận tốc tại hai điểm khác nhau trên vòng tròn: chúng có giống nhau không?
+ Vận tốc luôn thay đổi dù tốc độ không đổi | Hướng của vectơ vận tốc luôn đổi
- Lực hướng tâm là một loại lực mới, thêm vào bên cạnh trọng lực và lực căng | Đó là tên gọi của hợp lực hướng vào tâm, do các lực sẵn có tạo ra
+ Đứt dây thì vật bay theo phương tiếp tuyến với quỹ đạo | Theo quán tính nó giữ vận tốc ngay lúc đó
- Quay nhanh gấp đôi với cùng bán kính thì lực hướng tâm gấp đôi | Lực tỉ lệ với bình phương tốc độ góc nên gấp bốn
~ Ngồi xe ôm cua, người bị ngả ra ngoài. Hà giải thích: “Có một lực kéo mình ra ngoài.” Người đứng bên đường sẽ giải thích thế nào? | Nếu không có gì giữ lại thì thân người đang có xu hướng đi theo đường nào? | Người có quán tính, muốn tiếp tục đi thẳng trong khi xe rẽ. Ghế và thành xe phải tác dụng lực vào phía trong để người rẽ theo.
> Người đứng bên đường thấy thân người muốn tiếp tục đi theo hướng nào khi xe bắt đầu rẽ? | Có vật nào đang kéo người ra ngoài không? Nếu có thì vật nào tạo ra lực ấy? | Lực mà yên xe tác dụng lên người hướng vào trong hay ra ngoài cua?
* Thân người theo quán tính đi thẳng còn xe thì rẽ
. Trọng lực đổi hướng ra ngoài khi xe rẽ
. Lực hướng tâm của xe đẩy người ra phía ngoài
! Đường cua bán kính 50 m, hệ số ma sát nghỉ giữa lốp và đường 0,5, lấy g = 10 m/s². Trời mưa hệ số còn một phần tư giá trị ấy. Tốc độ tối đa an toàn thay đổi thế nào? | Ma sát nghỉ đóng vai lực hướng tâm. Tốc độ tối đa tỉ lệ với hệ số ma sát theo lũy thừa mấy? | v = √(μgr) ≈ 15,8 m/s. Hệ số còn một phần tư thì tốc độ còn một nửa, khoảng 7,9 m/s.
> Viết μmg = mv²/r rồi rút v. Khối lượng có còn trong biểu thức không? | μ nằm trong hay ngoài dấu căn? | μ còn 1/4 thì √μ còn mấy phần?
* Còn một nửa
. Còn một phần tư
. Còn ba phần tư
. Không thay đổi

# PHYS_SHM
@ Vật lí 11 · Dao động điều hòa
? x = Acos(ωt + φ); v² = ω²(A² − x²), nhanh nhất ở vị trí cân bằng, bằng 0 ở biên. Cộng hưởng: biên độ dao động cưỡng bức lớn nhất khi tần số ngoại lực bằng tần số riêng.
= Con lắc lò xo dao động điều hòa quanh vị trí cân bằng. | Đi theo vật một vòng: ở biên và ở vị trí cân bằng, đại lượng nào bằng 0, đại lượng nào lớn nhất?
+ Ở biên, gia tốc có độ lớn cực đại còn vận tốc bằng 0 | Lực kéo về lớn nhất khi li độ lớn nhất
- Vận tốc và gia tốc luôn cùng chiều | Khi đi từ vị trí cân bằng ra biên, chúng ngược chiều nên vật chậm dần
- Biên độ gấp đôi thì cơ năng gấp đôi | Cơ năng tỉ lệ với bình phương biên độ nên gấp bốn
+ Trong một chu kì, vật đi được quãng đường bằng bốn lần biên độ | Đi từ biên này sang biên kia rồi về
~ An nói: “Vật đi từ vị trí cân bằng tới nửa biên độ và từ nửa biên độ tới biên, hai đoạn bằng nhau nên thời gian bằng nhau.” Chỗ nào không ổn? | Trên đoạn nào vật chạy nhanh hơn? | Gần vị trí cân bằng vật chạy nhanh, gần biên chạy chậm. Đoạn đầu mất một phần mười hai chu kì, đoạn sau mất một phần sáu chu kì, gấp đôi.
> Ở đâu vật chạy nhanh nhất, ở đâu vật dừng tức thời? | Hai đoạn dài bằng nhau, đoạn nào vật có tốc độ trung bình lớn hơn? | Trên vòng tròn quay đều tương ứng, hai đoạn ấy ứng với hai góc bằng nhau hay khác nhau?
* Tốc độ của vật thay đổi, đoạn gần biên lâu hơn
. Tốc độ của vật thay đổi, đoạn gần biên nhanh hơn
. Hai đoạn dài khác nhau nên thời gian phải khác nhau
! Đoàn quân đi đều bước qua cầu thường được lệnh đi tự do. Vì sao điều này liên quan tới dao động? | Bước chân đều tạo ra lực có tần số. Nguy hiểm khi tần số ấy gần với cái gì của cầu? | Lực tuần hoàn có tần số gần tần số riêng của cầu có thể gây cộng hưởng, biên độ dao động tăng mạnh. Đi lộn xộn thì không còn một tần số chung.
> Cầu có thể tự dao động với một tần số riêng. Tác động đều đặn từ bên ngoài làm cầu dao động kiểu gì? | Biên độ của dao động ấy lớn nhất khi nào? | Đi tự do thì các bước chân có còn đều một nhịp không?
* Tránh lực tuần hoàn trùng tần số riêng của cầu
. Đi đều bước làm tổng trọng lượng của đoàn tăng lên
. Đi tự do làm tần số riêng của cầu giảm về không
. Đi đều bước làm lực cản không khí lên cầu giảm

# PHYS_WAVE_MECH
@ Vật lí 11 · Mô tả sóng, sóng ngang, sóng dọc, sóng dừng
? v = λf. Sóng dừng trên dây hai đầu cố định: l = k·λ/2 với k là số bụng. Thời gian truyền t = s/v nên hai sóng có tốc độ khác nhau tới lệch nhau.
= Một sóng cơ lan truyền trên dây đàn hồi. | Theo dõi riêng một hạt trên dây rồi theo dõi riêng một đỉnh sóng: hai thứ ấy chuyển động khác nhau thế nào?
+ Hai điểm cách nhau một bước sóng trên phương truyền dao động cùng pha | Đó là định nghĩa của bước sóng
- Các phần tử dây chạy theo sóng từ đầu này sang đầu kia | Chúng chỉ dao động quanh chỗ của mình, sóng mang năng lượng đi
- Tăng tần số nguồn thì tốc độ truyền sóng trên dây tăng theo | Tốc độ do môi trường quyết định; tần số tăng thì bước sóng giảm
+ Trong sóng dừng, bụng và nút cạnh nhau cách nhau một phần tư bước sóng | Hai nút liền nhau cách nửa bước sóng, bụng ở giữa
~ Động đất gửi tới trạm hai loại sóng: sóng dọc tới trước, sóng ngang tới sau. Người ta dùng điều này để ước lượng khoảng cách tới tâm chấn. Lập luận nào làm cơ sở? | Hai xe chạy hai tốc độ, xuất phát cùng lúc cùng chỗ. Đi càng xa thì khoảng cách thời gian về đích ra sao? | Hai sóng có tốc độ khác nhau nên càng đi xa thì chênh lệch thời gian tới càng lớn. Đo chênh lệch ấy là tính ra khoảng cách.
> Hai sóng xuất phát cùng lúc, cùng chỗ. Viết thời gian tới trạm của mỗi sóng theo s và tốc độ của nó. | Hiệu hai thời gian phụ thuộc s thế nào? | Đo được hiệu thời gian thì suy ngược ra được gì?
* Càng xa tâm chấn, chênh lệch thời gian tới càng lớn
. Càng xa tâm chấn, hai sóng tới càng gần cùng lúc
. Sóng tới trước luôn mạnh hơn nên cho biết khoảng cách
! Dây đàn dài 60 cm hai đầu cố định đang có sóng dừng với 3 bụng, tần số 300 Hz. Muốn trên dây chỉ còn 1 bụng thì tần số phải là bao nhiêu? | Số bụng và tần số liên hệ với nhau thế nào khi tốc độ truyền sóng không đổi? | Hai đầu cố định thì tần số tỉ lệ với số bụng. Từ 3 bụng còn 1 bụng, tần số giảm ba lần còn 100 Hz.
> l = k·λ/2: với 3 bụng thì λ bằng bao nhiêu, tốc độ truyền sóng v = λf là bao nhiêu? | Dây và lực căng không đổi thì v có đổi không? | Với 1 bụng thì λ mới bằng bao nhiêu, suy ra tần số.
* 100 Hz
. 900 Hz
. 150 Hz
. 300 Hz

# PHYS_ELECTRIC_FIELD
@ Vật lí 11 · Lực tương tác giữa hai điện tích, điện trường
? E = k|Q|/r²; E tổng hợp là tổng vectơ của các điện trường thành phần, muốn bằng 0 thì chúng phải ngược chiều và bằng độ lớn. Vật trung hòa vẫn chứa cả điện tích dương lẫn âm.
= Hai điện tích điểm đứng yên trong chân không. | Tách hai câu hỏi: hút hay đẩy do dấu quyết định, mạnh hay yếu do độ lớn và khoảng cách quyết định.
+ Khoảng cách tăng gấp ba thì lực giảm chín lần | Lực tỉ lệ nghịch với bình phương khoảng cách
- Điện tích lớn tác dụng lên điện tích nhỏ một lực mạnh hơn chiều ngược lại | Hai lực luôn bằng nhau về độ lớn
+ Đường sức điện không bao giờ cắt nhau | Tại mỗi điểm vectơ cường độ điện trường chỉ có một hướng
- Nơi không đặt điện tích thử thì không có điện trường | Điện trường do điện tích nguồn sinh ra, có sẵn dù ta không thử
~ Thước nhựa cọ vào len hút được vụn giấy không nhiễm điện. Bình bảo: “Vậy vụn giấy phải tích điện trái dấu với thước.” Giải thích nào không cần giả định ấy? | Thước lại gần thì điện tích trong vụn giấy bị xê dịch thế nào? Phần gần thước mang dấu gì? | Thước làm điện tích trong giấy lệch đi, phần gần thước mang dấu trái với thước. Phần gần bị hút mạnh hơn phần xa bị đẩy, nên giấy bị hút dù tổng điện tích bằng 0.
> Vụn giấy trung hòa điện: bên trong nó có điện tích không? | Khi thước tích điện lại gần, điện tích khác dấu và cùng dấu trong giấy xê dịch về phía nào? | Lực Coulomb phụ thuộc khoảng cách. Phần gần và phần xa chịu lực bằng nhau không?
* Điện tích trong giấy bị lệch, phần gần bị hút mạnh hơn
. Thước nhựa truyền hết điện tích của nó sang vụn giấy
. Vụn giấy nhẹ nên không khí cuốn nó về phía thước
! Hai điện tích +q và +4q đặt cách nhau 30 cm. Tại điểm nào trên đoạn nối chúng thì cường độ điện trường tổng hợp bằng 0? | Điện trường tỉ lệ với điện tích chia bình phương khoảng cách. Điểm ấy gần điện tích nào hơn? | Khoảng cách tới +4q phải gấp đôi khoảng cách tới +q để hai điện trường bằng nhau: cách +q 10 cm, cách +4q 20 cm.
> Tại điểm cần tìm, hai vectơ E phải có quan hệ gì về chiều và độ lớn? | Gọi khoảng cách tới +q là x, tới +4q là 30 − x (cm). Viết hai độ lớn bằng nhau. | Lấy căn bậc hai hai vế để được một phương trình bậc nhất.
* Cách +q 10 cm
. Cách +q 15 cm
. Cách +q 20 cm
. Cách +q 6 cm

# PHYS_DC_CIRCUIT
@ Vật lí 11 · Nguồn điện, định luật Ohm, năng lượng và công suất điện
? I = E/(R + r); U = E − Ir; công suất mạch ngoài P = I²R; hiệu suất H = U/E = R/(R + r). Dòng gần bằng 0 thì U gần bằng E.
= Nguồn có suất điện động E, điện trở trong r nối với điện trở ngoài R. | Viết E = IR + Ir. Khi R đổi thì hai phần ấy chia lại thế nào?
+ Khi mạch hở, hiệu điện thế hai cực nguồn bằng suất điện động | Không có dòng nên không sụt trên điện trở trong
- Dòng điện bị bóng đèn tiêu thụ nên sau đèn nhỏ hơn trước đèn | Trong mạch nối tiếp dòng điện như nhau ở mọi chỗ; đèn tiêu thụ năng lượng, không tiêu thụ điện tích
+ Tăng R thì hiệu điện thế hai cực nguồn tăng | Dòng điện nhỏ đi nên phần sụt trên r giảm
- Mắc thêm một đèn song song thì điện trở mạch ngoài tăng | Thêm đường cho dòng điện nên điện trở tương đương giảm
~ Pin cũ đo bằng vôn kế vẫn được gần 1,5 V nhưng lắp vào đèn thì đèn không sáng. Lan kết luận đèn hỏng. Cần kiểm tra giả thuyết nào khác? | Vôn kế có điện trở rất lớn nên khi đo dòng gần bằng 0. Khi thắp đèn thì sao? | Pin cũ có điện trở trong lớn. Khi đo, dòng gần bằng 0 nên vẫn thấy 1,5 V; khi thắp đèn có dòng, phần lớn điện thế sụt ngay trong pin.
> Đo bằng vôn kế, dòng qua pin gần bằng bao nhiêu? Khi đó U và E khác nhau nhiều không? | Mắc đèn vào thì dòng lớn hơn nhiều: phần I·r thay đổi thế nào? | Đại lượng nào của pin làm cho U tụt mạnh khi có dòng?
* Điện trở trong của pin cũ đã tăng rất lớn
. Suất điện động của pin cũ đã tăng quá cao
. Vôn kế đo sai vì pin cũ có dòng quá lớn
! Nguồn 12 V, điện trở trong 2 Ω. Với điện trở ngoài nào thì công suất mạch ngoài lớn nhất, và khi ấy hiệu suất nguồn là bao nhiêu? | Thử R = 1 Ω, 2 Ω, 4 Ω rồi so công suất. | Công suất ngoài lớn nhất khi R = r = 2 Ω: dòng 3 A, công suất 18 W. Lúc đó một nửa năng lượng hao trong nguồn, hiệu suất chỉ 50%.
> Với từng giá trị R, tính I = E/(R + r) rồi P = I²R. | Công suất tăng rồi giảm hay chỉ tăng? Lớn nhất ở giá trị nào em đã thử, và so nó với r. | Ở giá trị ấy, tính H = R/(R + r).
* 2 Ω và 50%
. 2 Ω và 100%
. 4 Ω và 67%
. 1 Ω và 33%

# PHYS_OSCILLOSCOPE
@ Vật lí 11 · Thực hành đo tần số của sóng âm bằng dao động kí
? Chu kì T là thời gian ngắn nhất để trạng thái dao động lặp lại; T = số ô × thang thời gian; f = 1/T. Mỗi lần đọc vạch đều có sai số, khoảng nửa vạch chia nhỏ nhất, dù khoảng cần đo dài hay ngắn; sai số tương đối = sai số đọc / độ dài đo được.
= Dao động kí đang hiện một tín hiệu hình sin. | Trục ngang đếm thời gian, trục đứng đếm điện áp. Núm nào đổi tín hiệu, núm nào chỉ đổi cách nhìn?
+ Vặn núm thời gian mỗi ô không làm đổi tần số thật của tín hiệu | Nó chỉ đổi thang của trục ngang
- Âm to hơn thì trên màn hình các đỉnh sít nhau hơn | Âm to hơn thì biên độ cao hơn; các đỉnh sít lại là do tần số cao hơn
+ Một chu kì dài 5 ô, mỗi ô 0,4 ms thì tần số là 500 Hz | Chu kì 2 ms, nghịch đảo là 500 Hz
- Micro biến tín hiệu điện thành âm để màn hình vẽ | Micro biến dao động âm thành tín hiệu điện
~ Hai bạn đo cùng một âm thoa. An đọc được 440 Hz, Chi đọc được 880 Hz vì đếm từ đỉnh tới đáy gần nhất là một chu kì. Ai đúng, vì sao? | Từ đỉnh tới đáy, dao động đã lặp lại trạng thái cũ chưa? | An đúng. Từ đỉnh tới đáy mới là nửa chu kì, nên Chi lấy chu kì ngắn đi một nửa và tần số thành gấp đôi.
> Chu kì được tính giữa hai điểm có trạng thái thế nào với nhau? | Từ đỉnh tới đáy gần nhất chiếm mấy phần của một chu kì? | Nếu đọc T nhỏ đi hai lần thì f tính ra lệch thế nào?
* An đúng, vì từ đỉnh tới đáy chỉ là nửa chu kì
. Chi đúng, vì đáy cũng là một cực trị như đỉnh
. Cả hai đúng, vì một âm thoa phát ra hai tần số
! Muốn đo chu kì chính xác hơn trên cùng một màn hình, cách nào tốt nhất? | Sai số đọc vạch khoảng một phần nhỏ của ô. Làm sao để sai số ấy chia cho nhiều chu kì? | Đo độ dài của nhiều chu kì liên tiếp rồi chia cho số chu kì: sai số đọc vạch được chia nhỏ, giống đo 100 tờ giấy rồi chia 100.
> Mỗi lần đọc vạch, sai số khoảng bao nhiêu phần của ô, có phụ thuộc đo dài hay ngắn không? | Đo một chu kì và đo năm chu kì: sai số chia cho mỗi chu kì khác nhau ra sao? | Phương án nào tận dụng được điều đó mà không cần máy khác?
* Đo độ dài nhiều chu kì rồi chia cho số chu kì
. Phóng cho nửa chu kì phủ kín màn hình rồi nhân hai
. Vặn cho biên độ thật cao rồi đếm số ô đứng
. Tăng âm lượng của nguồn âm rồi đo một chu kì

# PHYS_KINETIC_GAS_PARTICLES
@ Vật lí 12 · Mô hình động học phân tử chất khí, áp suất khí
? pV = nRT; động năng trung bình của phân tử Wđ = (3/2)kT chỉ phụ thuộc nhiệt độ. Áp suất do phân tử va vào thành bình gây ra. Mô hình coi phân tử có kích thước không đáng kể và không đổi.
= Một lượng khí lí tưởng trong bình kín. | Hãy nghĩ tới từng phân tử: nó đập vào thành mạnh hơn, hay đập nhiều lần hơn?
+ Nhiệt độ tuyệt đối gấp đôi thì động năng tịnh tiến trung bình của phân tử gấp đôi | Động năng trung bình tỉ lệ thuận với nhiệt độ tuyệt đối
- Nhiệt độ tuyệt đối gấp đôi thì tốc độ trung bình của phân tử cũng gấp đôi | Động năng theo bình phương tốc độ nên tốc độ chỉ tăng khoảng 1,41 lần
- Đun từ 20 °C lên 40 °C ở thể tích không đổi thì áp suất gấp đôi | Phải tính theo kelvin: 293 K lên 313 K, áp suất chỉ tăng khoảng 7%
+ Ở cùng nhiệt độ, phân tử hydrogen chạy nhanh hơn phân tử oxygen | Động năng trung bình bằng nhau mà hydrogen nhẹ hơn
~ Bóng bay để ngoài nắng căng lên. Nam nói: “Vì các phân tử khí nở to ra.” Theo mô hình động học phân tử, nói thế nào mới đúng? | Trong mô hình, kích thước phân tử có thay đổi theo nhiệt độ không? Cái gì thay đổi? | Kích thước phân tử không đổi. Nóng lên thì phân tử chạy nhanh hơn, va vào vỏ mạnh và dày hơn, đẩy vỏ căng ra.
> Mô hình động học phân tử giả định gì về kích thước phân tử? | Nhiệt độ liên hệ với đại lượng chuyển động nào của phân tử? | Áp suất lên vỏ bóng do cái gì gây ra, và nó thay đổi thế nào khi trời nắng?
* Phân tử chạy nhanh hơn, va vào vỏ mạnh và dày hơn
. Có thêm phân tử khí từ bên ngoài chui vào trong bóng
. Các phân tử khí đẩy nhau mạnh hơn khi trời nắng
! Hai bình giống nhau cùng nhiệt độ, một chứa 1 mol helium, một chứa 1 mol neon. So sánh áp suất hai bình. | Phân tử neon nặng hơn nhưng chạy chậm hơn. Hai ảnh hưởng ấy bù nhau thế nào? | Bằng nhau. Áp suất phụ thuộc số phân tử trong một đơn vị thể tích và động năng trung bình, cả hai đều như nhau; khối lượng phân tử không có mặt.
> Viết pV = nRT cho từng bình. Những đại lượng nào giống nhau? | Trong công thức ấy có mặt khối lượng phân tử không? | Phân tử nặng chạy chậm hơn: động năng trung bình của chúng có khác nhau ở cùng nhiệt độ không?
* Bằng nhau
. Bình neon lớn hơn vì phân tử nặng hơn
. Bình helium lớn hơn vì phân tử nhanh hơn
. Chưa so sánh được nếu chưa biết thể tích

# PHYS_STATES_OF_MATTER
@ Vật lí 12 · Cấu trúc của chất, sự chuyển thể
? Khi chuyển thể, nhiệt trao đổi Q = mL dùng để phá vỡ hoặc lập lại liên kết giữa các phân tử, nhiệt độ không đổi. Ngưng tụ là quá trình ngược với hóa hơi.
= Nước ở ba thể rắn, lỏng, khí theo mô hình động học phân tử. | Phân biệt hai điều: phân tử chuyển động nhanh hay chậm, và chúng liên kết với nhau chặt hay lỏng.
+ Trong lúc nước đang sôi ở áp suất không đổi, nhiệt độ không tăng dù vẫn đun | Nhiệt dùng để tách phân tử ra khỏi nhau
- Phân tử trong chất rắn hoàn toàn đứng yên | Chúng dao động quanh vị trí cân bằng
+ Nước bay hơi được ở mọi nhiệt độ, không cần đợi sôi | Ở mặt thoáng luôn có phân tử đủ nhanh để thoát ra
- Khi nước hóa hơi, các phân tử nước vỡ thành hydrogen và oxygen | Phân tử vẫn là nước, chỉ khoảng cách giữa chúng tăng lên
~ Bong bóng lớn dần nổi lên khi nước sôi. Dũng nói bên trong là không khí. Bằng chứng nào cho thấy đó chủ yếu là hơi nước? | Đun sôi thật lâu thì không khí tan trong nước còn không? Bong bóng có hết không? | Không khí tan trong nước thoát ra hết từ sớm, mà nước sôi lâu vẫn đầy bong bóng và cạn dần. Vậy bong bóng là hơi nước.
> Lượng không khí tan trong nước có hạn hay vô hạn? | Nếu bong bóng là không khí thì đun lâu số bong bóng phải thế nào? | Mực nước trong nồi thay đổi ra sao trong lúc sôi, phần ấy đi đâu?
* Sôi rất lâu vẫn còn bong bóng và nước thì cạn dần
. Bong bóng trong suốt giống hệt như không khí
. Bong bóng nổi lên vì nhẹ hơn nước xung quanh
! Vì sao bị bỏng bởi hơi nước 100 °C thường nặng hơn bị bỏng bởi cùng khối lượng nước 100 °C? | Khi chạm da, hơi nước phải trải qua thêm quá trình nào mà nước không có? | Hơi nước ngưng tụ trên da, tỏa thêm nhiệt hóa hơi rất lớn, rồi mới nguội đi như nước nóng.
> Cả hai cùng nguội từ 100 °C xuống nhiệt độ da. Trước khi nguội, hơi nước phải làm gì? | Quá trình ấy thu nhiệt hay tỏa nhiệt? | So Q = Lm với Q = mcΔt khi cùng khối lượng: phần nào lớn hơn nhiều?
* Hơi ngưng tụ thành nước nên tỏa thêm rất nhiều nhiệt
. Hơi nước 100 °C thật ra nóng hơn nước 100 °C
. Phân tử hơi nước to hơn nên truyền nhiệt mạnh hơn
. Hơi nước có nhiệt dung riêng lớn hơn hẳn nước lỏng

# PHYS_MAGNETIC_FIELD
@ Vật lí 12 · Từ trường, lực từ tác dụng lên dây dẫn (hạt bay trong từ trường là phần mở rộng)
? F = BIl·sin α, với α là góc giữa dây và đường sức; chiều theo quy tắc bàn tay trái. Đảo chiều dòng điện thì từ trường của dây đảo chiều, còn nhiệt Q = I²Rt không phụ thuộc chiều dòng điện.
= Dây dẫn mang dòng điện đặt trong từ trường đều. | Dùng quy tắc bàn tay trái và nhớ rằng lực còn phụ thuộc góc giữa dây và cảm ứng từ.
+ Dây đặt song song với đường sức từ thì không chịu lực từ | Lực tỉ lệ với sin góc giữa dây và cảm ứng từ
- Lực từ luôn cùng hướng với đường sức từ | Lực vuông góc với cả dây lẫn cảm ứng từ
+ Đổi chiều cả dòng điện và từ trường thì chiều lực từ không đổi | Hai lần đảo chiều bù cho nhau
- Tăng dòng điện gấp đôi thì lực từ lên cùng đoạn dây giảm một nửa | Lực tỉ lệ thuận với cường độ dòng điện nên gấp đôi
~ Đặt dây có dòng điện phía trên kim la bàn, kim lệch đi. Một bạn nói do dây nóng lên làm không khí đẩy kim. Cách thử nào phân biệt được hai giả thuyết? | Đổi chiều dòng điện thì dây có nóng khác đi không? Kim sẽ thế nào nếu nguyên nhân là từ trường? | Đổi chiều dòng điện: độ nóng như cũ nhưng kim lệch sang phía ngược lại, chứng tỏ nguyên nhân là từ trường của dòng điện.
> Viết điều mỗi giả thuyết dự đoán khi đảo chiều dòng điện. | Nhiệt Q = I²Rt có đổi khi đảo chiều không? Từ trường của dây có đổi không? | Phép thử tốt là phép thử mà hai giả thuyết cho hai kết quả thế nào?
* Đổi chiều dòng điện rồi xem kim có lệch ngược lại không
. Tăng dòng điện rồi xem kim có lệch nhiều hơn không
. Thay kim la bàn bằng một chiếc kim khác nặng hơn
! Đoạn dây dài 20 cm vuông góc với từ trường 0,05 T, mang dòng 4 A. Quay dây tới khi hợp với đường sức góc 30° thì lực từ là bao nhiêu? | Tính lực lúc vuông góc trước, rồi nhân với sin của góc mới. | Lúc vuông góc, lực bằng 0,05 × 4 × 0,2 = 0,04 N. Ở góc 30° thì F = 0,04 × sin 30° = 0,02 N.
> Đổi 20 cm ra mét rồi tính F = BIl khi dây vuông góc với từ trường. | Khi quay dây, những đại lượng nào trong F = BIl·sin α giữ nguyên? | sin của góc mới bằng bao nhiêu phần của giá trị lớn nhất?
* 0,02 N
. 0,04 N
. 0,035 N
. 0 N

# PHYS_EM_INDUCTION
@ Vật lí 12 · Từ thông, cảm ứng điện từ, máy phát điện xoay chiều
? Φ = BScos α; suất điện động cảm ứng e = −ΔΦ/Δt chỉ có khi từ thông biến thiên. Trong vật dẫn, nó tạo dòng điện xoáy; dòng này chống lại nguyên nhân sinh ra nó và làm vật nóng lên.
= Một khung dây kín và một nam châm. | Hỏi một câu duy nhất: số đường sức xuyên qua khung có đang thay đổi không?
+ Đưa nam châm lại gần nhanh hơn thì suất điện động cảm ứng lớn hơn | Suất điện động tỉ lệ với tốc độ biến thiên từ thông
- Nam châm rất mạnh nằm yên trong khung dây thì sinh dòng điện lớn | Từ thông không đổi nên không có dòng cảm ứng
+ Đưa cực Bắc lại gần thì mặt khung phía nam châm trở thành cực Bắc | Theo định luật Lenz, dòng cảm ứng chống lại sự lại gần
- Từ thông qua khung lớn nhất thì suất điện động lớn nhất | Lúc đó từ thông đang ngừng tăng nên suất điện động bằng 0
~ Thả nam châm qua ống đồng dựng đứng, nó rơi rất chậm dù đồng không hút nam châm. Hà nghĩ ống có ma sát lớn. Thí nghiệm đối chứng nào bác bỏ được ý đó? | Cần một vật có cùng kích cỡ, cùng độ nhám nhưng không gây biến thiên từ thông. | Thả một thỏi thép không nhiễm từ hoặc nhôm cùng cỡ: nó rơi nhanh bình thường. Vậy nam châm chậm là do dòng cảm ứng trong ống tạo lực cản, theo định luật Lenz.
> Nếu nguyên nhân là ma sát thì vật không có từ tính cùng cỡ sẽ rơi nhanh hay chậm? | Nếu nguyên nhân là dòng điện cảm ứng thì vật không có từ tính sẽ rơi thế nào? | Phương án nào chỉ bỏ đi từ tính mà giữ nguyên kích cỡ và ống?
* Thả một thỏi nhôm cùng cỡ qua chính ống ấy
. Thả nam châm ấy qua một ống đồng dài hơn
. Thả nam châm ấy qua ống đồng lần thứ hai
! Bếp từ làm nóng nồi inox đáy từ nhưng mặt kính chỉ ấm lên. Vì sao nồi bằng gốm không đun được trên bếp từ? | Từ trường biến thiên cần vật liệu có tính chất gì mới tạo ra dòng điện? | Từ trường biến thiên chỉ tạo dòng điện cảm ứng trong vật dẫn điện. Gốm cách điện nên không có dòng xoáy, không tự nóng lên.
> Cuộn dây dưới mặt bếp tạo ra gì trong đáy nồi? | Muốn có dòng điện chạy vòng trong đáy nồi thì vật liệu phải thế nào? | Nồi inox và nồi gốm khác nhau ở tính chất ấy ra sao?
* Gốm không dẫn điện nên không có dòng cảm ứng
. Gốm chặn không cho từ trường đi qua đáy nồi
. Gốm dẫn nhiệt kém nên nồi nóng mà ta không biết
. Gốm nhẹ hơn inox nên từ thông qua nó nhỏ hơn

# PHYS_ELECTROMAGNET
@ KHTN 7 · Nam châm điện; Vật lí 12 · Từ trường
? Từ trường trong lòng ống dây tỉ lệ với số vòng trên mỗi mét và với cường độ dòng điện. I = U/R, và điện trở dây R = ρl/S. So sánh ảnh hưởng của một yếu tố thì phải giữ nguyên các yếu tố còn lại.
= Ống dây có lõi sắt non mang dòng điện. | Những gì làm từ trường mạnh lên, và những gì chỉ làm đổi chỗ hai cực?
+ Ngắt dòng điện thì lõi sắt non gần như mất từ tính | Sắt non không giữ từ tính lâu, nên nam châm điện bật tắt được
- Đổi chiều dòng điện làm nam châm điện yếu đi | Chỉ hai cực đổi chỗ, độ mạnh như cũ
+ Tăng số vòng dây mà giữ nguyên chiều dài ống và dòng điện thì từ trường mạnh hơn | Mỗi vòng dây góp thêm một phần từ trường
- Thay lõi sắt bằng lõi đồng cùng cỡ thì hút mạnh hơn vì đồng dẫn điện tốt | Đồng không bị từ hóa đáng kể nên lực hút yếu hẳn
~ Cần cẩu nhặt sắt vụn nên dùng nam châm điện hay nam châm vĩnh cửu? Lí do nào quyết định? | Nhấc sắt lên rồi thì việc tiếp theo là gì? | Cần thả sắt xuống đúng chỗ. Nam châm điện chỉ việc ngắt dòng là nhả, còn nam châm vĩnh cửu cứ giữ mãi.
> Kể hai việc cần cẩu phải làm với sắt vụn, theo thứ tự. | Loại nam châm nào điều khiển được lúc hút, lúc không? | Lực hút mạnh có ích gì nếu không làm được việc thứ hai?
* Nam châm điện, vì ngắt dòng là thả được sắt
. Nam châm vĩnh cửu, vì không tốn điện khi nâng
. Nam châm điện, vì nó hút được cả đồng và nhôm
! Để so sánh ảnh hưởng của số vòng dây lên độ mạnh của nam châm điện, nhóm em quấn cuộn 50 vòng và cuộn 100 vòng rồi nối lần lượt với cùng một pin. Kết quả có thể sai lệch vì yếu tố nào chưa được giữ nguyên? | Dây dài gấp đôi thì điện trở và dòng điện ra sao? | Cuộn 100 vòng dùng dây dài hơn nên điện trở lớn hơn và dòng điện nhỏ đi. Phải dùng biến trở và ampe kế để giữ dòng điện như nhau.
> Khi so hai cuộn, em muốn chỉ một yếu tố khác nhau: đó là yếu tố nào? | R = ρl/S: dây cuộn 100 vòng dài gấp mấy lần, điện trở thế nào? | Cùng một pin thì I = U/R của hai cuộn có bằng nhau không? Cần chỉnh lại bằng dụng cụ gì?
* Cường độ dòng điện qua hai cuộn
. Màu vỏ cách điện của hai cuộn
. Thứ tự làm hai lần thí nghiệm
. Chiều quấn dây của hai cuộn

# PHYS_ALPHA_SCATTERING
@ Vật lí 12 · Cấu trúc hạt nhân; Hóa học 10 · Thành phần của nguyên tử
? Lực đẩy giữa hạt alpha và hạt nhân: F = k·2Ze²/r². Góc lệch lớn chỉ có khi điện tích dương tập trung ở một vùng rất nhỏ. Một mô hình phải giải thích được mọi kết quả đo, kể cả kết quả hiếm.
= Thí nghiệm bắn hạt alpha qua lá vàng mỏng. | Mỗi kết quả quan sát được cho biết điều gì: kích thước, khối lượng hay dấu điện tích của hạt nhân?
+ Đa số hạt đi thẳng cho thấy phần lớn nguyên tử là khoảng trống | Chúng không gặp gì đáng kể trên đường đi
- Hạt alpha bật lại vì đâm vào các electron | Electron quá nhẹ, không thể làm hạt alpha bật ngược
+ Hạt alpha lệch là do lực đẩy giữa hai điện tích cùng dấu | Hạt alpha và hạt nhân vàng đều mang điện dương
- Thí nghiệm này chứng tỏ hạt nhân gồm proton và neutron | Nó chỉ cho thấy có hạt nhân nhỏ, nặng, mang điện dương; neutron tìm ra sau
~ Cứ khoảng 8000 hạt mới có một hạt bật ngược. Một bạn đề nghị bỏ qua vì quá ít, coi là sai số. Vì sao không được bỏ? | Theo mô hình cũ, số hạt bật ngược dự đoán là bao nhiêu? | Mô hình cũ, điện dương trải đều, dự đoán không có hạt nào bật ngược. Một hiện tượng hiếm nhưng lặp lại được và lí thuyết nói không thể có thì đủ để bác bỏ lí thuyết.
> Theo mô hình điện tích dương trải đều, lực đẩy lên hạt alpha lớn hay nhỏ? | Mô hình ấy dự đoán có bao nhiêu hạt bật ngược? | So dự đoán với số đo “1 trên 8000”: khác nhau ít hay khác nhau về bản chất?
* Vì theo mô hình cũ thì không hạt nào có thể bật ngược
. Vì số hạt bật ngược sẽ tăng dần khi bắn lâu hơn
. Vì mọi kết quả hiếm đều quan trọng hơn kết quả hay gặp
! Thay lá vàng (Z = 79) bằng lá nhôm (Z = 13) có cùng số nguyên tử trên một đơn vị diện tích, giữ nguyên chùm alpha. Số hạt lệch góc lớn thay đổi thế nào? | Lực đẩy phụ thuộc điện tích hạt nhân ra sao? | Điện tích hạt nhân nhôm nhỏ hơn nhiều nên lực đẩy yếu hơn, ít hạt bị lệch góc lớn hơn.
> Viết lực đẩy F = k·2Ze²/r²: đại lượng nào thay đổi khi đổi vàng sang nhôm? | Lực đẩy thay đổi mấy lần, tăng hay giảm? | Muốn lệch góc lớn thì hạt phải tới gần hạt nhân hơn hay xa hơn trước? Điều đó dễ xảy ra hơn hay khó hơn?
* Ít đi nhiều
. Nhiều lên
. Không đổi
. Tất cả bật lại

# PHYS_FISSION_REACTOR
@ Vật lí 12 · Phản ứng hạt nhân, công nghiệp hạt nhân
? Sau n thế hệ, số phân hạch nhân với kⁿ: k < 1 tắt dần, k = 1 ổn định, k > 1 tăng dần. Uranium 235 dễ phân hạch, uranium 238 thì không; tỉ lệ giữa hai loại quyết định phản ứng dây chuyền.
= Phản ứng phân hạch dây chuyền của uranium 235. | Đếm số neutron: mỗi phân hạch sinh ra mấy, mất đi mấy, còn mấy hạt gây phân hạch tiếp?
+ Trong lò phản ứng hoạt động ổn định, mỗi phân hạch trung bình gây ra đúng một phân hạch tiếp theo | Hệ số nhân bằng 1
- Thanh điều khiển làm chậm neutron để phản ứng mạnh hơn | Thanh điều khiển hấp thụ neutron; chất làm chậm mới làm neutron chậm lại
+ Nếu lượng uranium quá ít thì phản ứng dây chuyền tắt | Quá nhiều neutron thoát ra ngoài, dưới khối lượng tới hạn
- Phân hạch tỏa năng lượng vì khối lượng sau phản ứng lớn hơn trước | Khối lượng sau nhỏ hơn, phần hụt ứng với năng lượng tỏa ra
~ Một tin đồn: “Nhà máy điện hạt nhân có thể nổ như bom nguyên tử bất cứ lúc nào.” Lập luận khoa học nào phản biện đúng? | Bom cần nhiên liệu có tỉ lệ uranium 235 cao hay thấp? | Nhiên liệu lò có tỉ lệ uranium 235 thấp, chỉ vài phần trăm, không tạo được vụ nổ hạt nhân như bom. Rủi ro thật là quá nhiệt và rò rỉ phóng xạ, cần kiểm soát chặt.
> Phản ứng dây chuyền bùng nổ đòi hỏi neutron dễ gặp loại hạt nhân nào? | So tỉ lệ uranium 235 trong nhiên liệu lò với trong bom. | Không nổ như bom thì có nghĩa là không có rủi ro nào không? Rủi ro thật nằm ở đâu?
* Nhiên liệu có tỉ lệ uranium 235 thấp; rủi ro thật là quá nhiệt, rò rỉ
. Lò hạt nhân không có phản ứng dây chuyền nên không có rủi ro nào
. Lò hạt nhân dùng nhiệt hạch nên an toàn tuyệt đối với con người
! Hệ số nhân của lò là 1,01, mỗi thế hệ neutron dài 0,1 s. Sau khoảng 7 s công suất lò thay đổi thế nào, và bài học là gì? | Trong 7 s có bao nhiêu thế hệ? 1,01⁷⁰ khoảng bao nhiêu? | 70 thế hệ, 1,01⁷⁰ ≈ 2, nên công suất gấp đôi sau 7 s. Lệch rất nhỏ khỏi 1 vẫn tăng theo hàm mũ, nên phải điều khiển liên tục.
> Số thế hệ = thời gian/thời gian một thế hệ: tính cho 7 s. | Sau mỗi thế hệ công suất nhân với 1,01. Sau n thế hệ thì nhân với bao nhiêu? | Hệ số chỉ lệch 1% mà kết quả ra như vậy: người vận hành cần làm gì?
* Khoảng gấp đôi, nên phải điều khiển liên tục
. Tăng khoảng 1%, nên không cần để ý
. Tăng khoảng 7%, nên chỉ cần kiểm tra hằng ngày
. Không đổi, vì hệ số nhân gần bằng 1

# PHYS_YOUNG_INTERFERENCE
@ Vật lí 11 · Giao thoa sóng (giao thoa ánh sáng qua khe Young)
? Vân sáng khi hiệu đường đi d₂ − d₁ = kλ, tại x = kλD/a. Khoảng vân i = λD/a. Bước sóng ánh sáng nhìn thấy tăng dần từ tím tới đỏ.
= Thí nghiệm Young với ánh sáng đơn sắc. | Khoảng vân bằng bước sóng nhân khoảng cách tới màn, chia cho khoảng cách hai khe. Đại lượng nào trong ý này đã đổi?
+ Che một khe thì hệ vân giao thoa của hai khe biến mất | Cần hai sóng kết hợp gặp nhau mới giao thoa
- Vân tối là chỗ không có sóng ánh sáng nào tới | Có hai sóng tới nhưng ngược pha nên triệt tiêu
+ Thực hiện thí nghiệm trong nước thì khoảng vân nhỏ đi | Bước sóng trong nước ngắn hơn trong không khí
- Dùng hai bóng đèn riêng biệt thay hai khe thì vẫn thấy vân rõ | Hai đèn độc lập không phải hai nguồn kết hợp
~ Hai chỗ sáng nhất trên màn: ở giữa, và ở vân bậc một. Minh nói vân trung tâm là chỗ ánh sáng đi thẳng, các vân khác là do ánh sáng bị khe hắt sang. Thay ánh sáng đỏ bằng tím sẽ kiểm tra được gì? | Theo giao thoa, vân trung tâm và vân bậc một có dời chỗ không khi bước sóng đổi? | Vân trung tâm đứng yên còn vân bậc một dời lại gần, đúng theo tỉ lệ bước sóng. Vị trí vân phụ thuộc bước sóng là dấu hiệu của giao thoa, không phải ánh sáng bị hắt.
> Vị trí vân sáng bậc k là x = kλD/a. Với k = 0 thì λ có ảnh hưởng không? Với k = 1 thì sao? | Nếu là ánh sáng “hắt sang” thì chỗ sáng có phụ thuộc màu không? | Đổi đỏ thành tím, hai cách giải thích dự đoán khác nhau ở vân nào?
* Vân bậc một dời theo bước sóng, đúng như giao thoa dự đoán
. Mọi vân giữ nguyên chỗ, đúng như ánh sáng bị khe hắt sang
. Vân trung tâm dời đi, còn vân bậc một thì đứng yên một chỗ
! Dùng ánh sáng trắng thay ánh sáng đơn sắc thì trên màn thấy gì ở vân trung tâm và ở vân bậc một? | Tại vân trung tâm hiệu đường đi bằng 0 với mọi màu. Ở bậc một thì từng màu nằm ở đâu? | Ở trung tâm mọi màu cùng sáng nên thấy vân trắng. Ở bậc một mỗi màu có vị trí riêng, tím ở trong, đỏ ở ngoài, thành dải màu cầu vồng.
> Tại chính giữa màn, vân sáng của các màu nằm ở đâu? Các màu chồng lên nhau thì thấy màu gì? | Ở bậc một, x = λD/a: màu nào nằm gần giữa hơn, màu nào xa hơn? | Hãy vẽ thứ tự màu từ trong ra ngoài.
* Giữa trắng, bậc một là dải màu tím trong đỏ ngoài
. Giữa trắng, bậc một là dải màu đỏ trong tím ngoài
. Cả hai chỗ đều thấy vân trắng như nhau
. Giữa là dải màu, bậc một là vân trắng

# PHYS_CAPACITOR
@ Vật lí 11 · Tụ điện
? Q = CU; năng lượng W = ½CU² = Q²/(2C); ghép song song C = C₁ + C₂. Ngắt khỏi nguồn thì điện tích toàn phần không đổi. Công suất P = W/t.
= Một tụ điện được nạp bởi nguồn không đổi. | Hỏi: tụ còn nối với nguồn (hiệu điện thế giữ nguyên) hay đã ngắt (điện tích giữ nguyên)?
+ Tụ đã nạp, ngắt khỏi nguồn vẫn có thể gây giật | Nó vẫn giữ điện tích và năng lượng
- Điện dung tăng khi hiệu điện thế đặt vào tăng | Điện dung do cấu tạo của tụ quyết định; điện tích và hiệu điện thế cùng tăng
+ Hai tụ giống nhau ghép nối tiếp có điện dung tương đương bằng nửa mỗi tụ | Nghịch đảo của điện dung cộng lại
- Hiệu điện thế gấp đôi thì năng lượng tụ gấp đôi | Năng lượng tỉ lệ với bình phương hiệu điện thế nên gấp bốn
~ Đèn chớp máy ảnh dùng pin nhỏ mà lóe sáng rất mạnh. Lan cho rằng tụ điện đã “tạo thêm năng lượng”. Giải thích nào đúng? | Cùng một năng lượng, phóng ra trong thời gian ngắn hơn thì công suất thế nào? | Tụ tích năng lượng của pin trong vài giây rồi phóng ra trong khoảng 0,001 s. Năng lượng không tăng, công suất mới tăng vọt.
> Năng lượng tụ có được lấy từ đâu, trong bao lâu? | Tụ phóng hết phần ấy trong bao lâu? | P = W/t: cùng W, t nhỏ đi nhiều lần thì P thế nào? Có năng lượng nào được sinh thêm không?
* Tụ tích dần rồi phóng rất nhanh nên công suất lớn
. Tụ làm suất điện động của pin tăng lên nhiều lần
. Tụ lấy thêm năng lượng từ không khí xung quanh
! Tụ 4 µF nạp ở 100 V rồi ngắt khỏi nguồn, nối song song với một tụ 4 µF chưa tích điện. Hiệu điện thế và tổng năng lượng thay đổi thế nào? | Điện tích chia đều cho hai tụ. Dùng W = ½CU² cho từng tụ. | Điện tích chia đôi nên hiệu điện thế còn 50 V. Năng lượng từ 0,02 J còn 0,01 J; nửa kia hao thành nhiệt khi điện tích chạy qua dây.
> Điện tích ban đầu Q = CU là bao nhiêu? Sau khi ngắt nguồn, tổng điện tích có đổi không? | Điện dung của bộ hai tụ song song là bao nhiêu, suy ra U mới. | Tính W trước và W sau rồi so. Phần chênh lệch đã đi đâu?
* Còn 50 V, năng lượng còn một nửa
. Còn 50 V, năng lượng không đổi
. Vẫn 100 V, năng lượng gấp đôi
. Còn 25 V, năng lượng còn một phần tư

# PHYS_HEAT_CALORIMETRY
@ Vật lí 12 · Nhiệt dung riêng, nhiệt nóng chảy riêng, nhiệt hóa hơi riêng
? Tăng nhiệt độ: Q = mcΔt. Nóng chảy: Q = λm. Hóa hơi: Q = Lm. Hệ cách nhiệt: tổng nhiệt tỏa ra = tổng nhiệt thu vào.
= Đun nước đá từ −10 °C cho tới khi thành hơi nước. | Chia quá trình thành từng đoạn: đoạn nào nhiệt độ tăng, đoạn nào chỉ chuyển thể?
+ Cùng khối lượng, làm nóng nước thêm 1 °C tốn nhiệt hơn làm nóng nước đá thêm 1 °C | Nhiệt dung riêng của nước lớn gấp khoảng hai lần của nước đá
- Khi nước đá đang tan, nội năng của nó không đổi vì nhiệt độ không đổi | Nội năng tăng vì thế năng tương tác giữa các phân tử tăng
+ Đun mạnh lửa hơn thì nước sôi cạn nhanh hơn chứ không nóng hơn 100 °C | Ở áp suất không đổi, nhiệt độ sôi không đổi
- Vật nóng hơn luôn chứa nhiều nhiệt lượng hơn vật nguội | Nhiệt lượng là phần năng lượng truyền đi, không phải thứ chứa sẵn trong vật
~ Để làm nguội cốc nước, An bỏ 50 g nước 0 °C, Bình bỏ 50 g nước đá 0 °C, và An bảo hai cách như nhau vì cùng 0 °C. An bỏ sót điều gì? | Trước khi thành nước 0 °C, nước đá phải lấy thêm phần nhiệt nào? | Nước đá phải thu nhiệt nóng chảy, khoảng 334 J/g, trước khi ấm lên. Vì vậy cách của Bình làm nguội mạnh hơn nhiều.
> Viết nhiệt mà 50 g nước 0 °C thu vào để lên tới nhiệt độ cuối. | Với nước đá 0 °C, trước đoạn ấy còn thêm giai đoạn nào? | Giai đoạn đó nhiệt độ không tăng, vậy nó có cần nhiệt không?
* Nước đá còn thu thêm nhiệt để nóng chảy
. Nước đá nhẹ hơn nên chìm xuống chậm hơn
. Nước đá 0 °C thật ra lạnh hơn nước 0 °C
! Trộn 200 g nước 80 °C với 300 g nước 20 °C, bỏ qua mất mát nhiệt. Nhiệt độ cân bằng là bao nhiêu, và thực tế đo được sẽ lệch về phía nào? | Nhiệt nước nóng tỏa ra bằng nhiệt nước lạnh thu vào. Cốc và không khí có lấy bớt nhiệt không? | Cân bằng: 200 × (80 − t) = 300 × (t − 20), t = 44 °C. Thực tế thấp hơn chút vì cốc và không khí lấy bớt nhiệt.
> Gọi t là nhiệt độ cân bằng. Nước nóng giảm bao nhiêu độ, nước lạnh tăng bao nhiêu độ? | Viết phương trình nhiệt tỏa bằng nhiệt thu; nhiệt dung riêng có rút gọn được không? | Nếu cốc cũng lấy nhiệt thì t đo được cao hơn hay thấp hơn kết quả tính?
* 44 °C, thực tế thấp hơn một chút
. 50 °C, thực tế cao hơn một chút
. 44 °C, thực tế cao hơn một chút
. 56 °C, thực tế thấp hơn một chút

# PHYS_THERMOMETER
@ Vật lí 12 · Nhiệt độ, thang nhiệt độ, nhiệt kế
? T(K) = t(°C) + 273; t(°F) = 1,8t(°C) + 32. Hai vật cân bằng nhiệt thì cùng nhiệt độ; cảm giác nóng lạnh còn do tốc độ truyền nhiệt. Thang đều: số vạch tỉ lệ với độ tăng nhiệt độ.
= Các thang nhiệt độ Celsius, Kelvin và Fahrenheit. | Hỏi về một nhiệt độ hay về độ chênh lệch nhiệt độ? Hai câu hỏi ấy đổi thang khác nhau.
+ Nhiệt độ tăng thêm 1 K cũng là tăng thêm 1 °C | Độ chia của hai thang bằng nhau
- 20 °C nóng gấp đôi 10 °C | Tính theo kelvin chỉ là 293 so với 283
+ Không thể có nhiệt độ thấp hơn 0 K | Đó là độ không tuyệt đối, khoảng −273 °C
- Nhiệt kế chỉ đúng nhiệt độ của vật ngay khi vừa chạm vào | Phải chờ tới cân bằng nhiệt giữa nhiệt kế và vật
~ Sờ vào chân bàn sắt thấy lạnh hơn mặt bàn gỗ, Chi kết luận sắt có nhiệt độ thấp hơn. Đặt nhiệt kế đo cả hai để cả đêm trong phòng sẽ cho thấy gì? | Hai vật để lâu cùng một phòng thì nhiệt độ thế nào với nhau? | Hai vật cùng nhiệt độ vì đã cân bằng nhiệt với phòng. Sắt dẫn nhiệt tốt nên lấy nhiệt của tay nhanh hơn, ta thấy lạnh hơn.
> Để cả đêm trong cùng một phòng thì sắt và gỗ trao đổi nhiệt với không khí tới khi nào dừng? | Tay em đo nhiệt độ của vật, hay cảm nhận tốc độ tay mất nhiệt? | Sắt và gỗ, chất nào dẫn nhiệt từ tay đi nhanh hơn?
* Hai vật cùng nhiệt độ, sắt chỉ lấy nhiệt của tay nhanh hơn
. Sắt lạnh hơn thật, vì kim loại luôn lạnh hơn gỗ
. Gỗ lạnh hơn, vì gỗ giữ hơi lạnh của đêm lâu hơn
! Một nhiệt kế hỏng chỉ 2 °C khi nhúng vào nước đá đang tan và 98 °C khi nhúng vào hơi nước sôi. Khi nó chỉ 50 °C thì nhiệt độ thật là bao nhiêu? | Thang của nhiệt kế hỏng vẫn chia đều. Hai mốc nước đá tan và nước sôi cho em biết điều gì về mỗi vạch của nó? | (50 − 2)/96 × 100 = 50 °C. Ở đúng giữa thang hai sai lệch bù nhau; ở chỗ khác thì vẫn sai.
> Từ mốc nước đá tan tới mốc nước sôi, nhiệt kế hỏng có bao nhiêu vạch? Khoảng ấy ứng với bao nhiêu °C thật? | Mỗi vạch ứng với bao nhiêu °C thật? | Số chỉ 50 cách mốc dưới bao nhiêu vạch, đổi ra °C thật.
* 50 °C
. 48 °C
. 52 °C
. 46 °C

# PHYS_TRANSFORMER_GRID
@ Vật lí 12 · Ứng dụng hiện tượng cảm ứng điện từ (máy biến áp, truyền tải điện)
? Hao phí trên dây ΔP = I²R = P²R/U² (hệ số công suất bằng 1). Điện trở R = ρl/S. Máy biến áp lí tưởng: U₁/U₂ = N₁/N₂.
= Truyền tải điện năng đi xa bằng máy biến áp. | Giữ nguyên công suất truyền đi. Tăng điện áp thì dòng điện và nhiệt hao trên dây thay đổi ra sao?
+ Máy biến áp không hoạt động với dòng điện không đổi | Cần từ thông biến thiên trong lõi
- Tăng điện áp thì hao phí trên dây tăng vì điện áp cao nguy hiểm hơn | Dòng giảm nên hao phí giảm theo bình phương
- Máy tăng áp làm tăng công suất điện | Máy lí tưởng giữ nguyên công suất, dòng điện giảm tương ứng
+ Lõi sắt ghép từ các lá mỏng cách điện để giảm dòng điện xoáy | Dòng xoáy làm lõi nóng và hao năng lượng
~ Có người đề nghị giảm hao phí bằng cách thay toàn bộ dây tải bằng dây to gấp đôi tiết diện, thay vì tăng điện áp gấp đôi. So sánh nào đúng? | Tiết diện gấp đôi thì điện trở giảm mấy lần? Điện áp gấp đôi thì hao phí giảm mấy lần? | Dây to gấp đôi chỉ giảm hao phí hai lần mà tốn gấp đôi kim loại và cột đỡ. Tăng điện áp gấp đôi giảm hao phí bốn lần.
> Viết ΔP = P²R/U². Tiết diện gấp đôi làm đại lượng nào đổi, mấy lần? | Điện áp gấp đôi thì U² đổi mấy lần? | Cách nào giảm hao phí nhiều hơn, và cách nào tốn thêm kim loại?
* Tăng điện áp giảm hao phí bốn lần, dây to chỉ giảm hai lần
. Hai cách giảm như nhau, vì cùng thay đổi gấp đôi một thứ
. Dây to giảm hao phí bốn lần, tăng điện áp chỉ giảm hai lần
! Truyền 100 kW trên đường dây 10 Ω. Ở điện áp 2 kV, hao phí là 25 kW. Nâng lên 10 kV thì hao phí còn bao nhiêu? | Điện áp tăng mấy lần? Bình phương số lần ấy lên. | Điện áp gấp 5 nên dòng từ 50 A còn 10 A, hao phí giảm 25 lần, còn 1 kW.
> Từ 2 kV lên 10 kV, điện áp tăng mấy lần? | Trong ΔP = P²R/U², P và R giữ nguyên, vậy ΔP thay đổi theo lũy thừa mấy của U? | Áp vào 25 kW rồi kiểm lại bằng cách tính I = P/U và I²R.
* 1 kW
. 5 kW
. 12,5 kW
. 2,5 kW

# PHYS_NUCLEAR_BINDING
@ Vật lí 12 · Phản ứng hạt nhân và năng lượng liên kết
? Năng lượng liên kết Wlk = Δm·c²; năng lượng liên kết riêng = Wlk/A, càng lớn thì hạt nhân càng bền. Phản ứng tỏa năng lượng khi năng lượng liên kết riêng của sản phẩm lớn hơn.
= Năng lượng liên kết của hạt nhân. | Phân biệt năng lượng liên kết của cả hạt nhân với năng lượng tính cho mỗi nucleon.
+ Tách một hạt nhân thành các nucleon riêng rẽ thì cần cung cấp năng lượng | Đúng bằng năng lượng liên kết của nó
- Hạt nhân uranium bền hơn sắt vì có năng lượng liên kết lớn hơn | Phải so năng lượng liên kết riêng; của sắt lớn hơn
+ Khối lượng hạt nhân nhỏ hơn tổng khối lượng các nucleon tạo thành | Phần hụt ứng với năng lượng liên kết
- Trong hạt nhân, lực điện giữ các proton lại với nhau | Lực điện đẩy các proton ra; lực hạt nhân mới giữ chúng lại
~ Một bạn viết: “Phân hạch uranium và nhiệt hạch hydrogen là hai quá trình ngược nhau nên không thể cùng tỏa năng lượng.” Đồ thị năng lượng liên kết riêng phản bác câu này thế nào? | Uranium và hydrogen nằm ở hai phía nào của đỉnh? | Hydrogen ở sườn trái, uranium ở sườn phải. Hợp hạt nhẹ hay tách hạt nặng đều đi về phía đỉnh, nơi năng lượng liên kết riêng lớn hơn, nên đều tỏa năng lượng.
> Tìm vị trí của hydrogen, sắt và uranium trên đồ thị năng lượng liên kết riêng. | Phân hạch đưa hạt nhân đi về phía nào? Nhiệt hạch đưa về phía nào? | Phản ứng tỏa năng lượng khi năng lượng liên kết riêng tăng hay giảm?
* Hai quá trình đi từ hai phía cùng về đỉnh đồ thị
. Đồ thị là đường nằm ngang nên hai quá trình như nhau
. Hai quá trình cùng đi từ đỉnh đồ thị ra hai phía
! Hạt nhân A có 4 nucleon, năng lượng liên kết 28,4 MeV; hạt nhân B có 235 nucleon, năng lượng liên kết 1786 MeV. Hạt nào bền hơn, hơn kém nhau bao nhiêu trên mỗi nucleon? | Chia năng lượng cho số nucleon của từng hạt. | A có 7,1 MeV mỗi nucleon, B có 7,6 MeV mỗi nucleon, nên B bền hơn khoảng 0,5 MeV mỗi nucleon, dù chưa bằng vùng sắt khoảng 8,8.
> Tính 28,4 chia cho số nucleon của A, tính 1786 chia cho số nucleon của B. | Tổng năng lượng liên kết lớn có đủ để nói hạt bền hơn không? | So hai kết quả trên mỗi nucleon rồi kết luận.
* B bền hơn, khoảng 0,5 MeV mỗi nucleon
. A bền hơn, khoảng 0,5 MeV mỗi nucleon
. B bền hơn, khoảng 1758 MeV mỗi nucleon
. Bền như nhau, vì cùng là hạt nhân

# PHYS_EM_SPECTRUM
@ Vật lí 11 · Sóng điện từ, thang sóng điện từ
? c = λf; năng lượng một photon ε = hf = hc/λ. Muốn ion hóa thì mỗi photon phải mang đủ năng lượng. Vật ở nhiệt độ thường phát ra chủ yếu bức xạ hồng ngoại.
= Các bức xạ trong thang sóng điện từ. | Xếp chúng thành hàng theo bước sóng rồi xem ý này nói đúng thứ tự không.
+ Trong chân không, sóng vô tuyến và tia X có cùng tốc độ | Mọi sóng điện từ đều truyền với tốc độ ánh sáng
- Tia hồng ngoại có tần số lớn hơn tia tử ngoại | Hồng ngoại có bước sóng dài hơn nên tần số nhỏ hơn
+ Cơ thể người ở nhiệt độ bình thường phát ra tia hồng ngoại | Nhờ vậy camera nhiệt nhìn thấy người trong đêm
- Sóng siêu âm dùng để khám thai cũng là sóng điện từ | Siêu âm là sóng cơ, cần môi trường để truyền
~ Tin trên mạng: “Sóng wifi gây hại như tia X vì đều là bức xạ điện từ.” Câu hỏi nào giúp đánh giá đúng nhất? | Cùng một loại sóng nhưng khác nhau ở đại lượng nào quyết định khả năng ion hóa? | So tần số: photon wifi mang năng lượng nhỏ hơn tia X hàng trăm nghìn lần trở lên nên không ion hóa được nguyên tử. Cùng họ không có nghĩa là cùng tác hại.
> Hiện tượng ion hóa đòi hỏi mỗi photon phải có gì? | ε = hf: so tần số wifi (khoảng 10⁹ Hz) với tia X (khoảng 10¹⁸ Hz). | Câu hỏi nào trong các phương án nhắm đúng vào đại lượng quyết định ấy?
* Tần số của wifi có đủ cao để ion hóa nguyên tử không
. Wifi và tia X có cùng tốc độ trong chân không không
. Bao nhiêu người đã chia sẻ lại bản tin ấy
! Kính cửa sổ cho ánh sáng nhìn thấy qua nhưng chặn phần lớn tử ngoại B và hồng ngoại bước sóng dài. Điều gì dưới đây là hệ quả hợp lí? | Nắng vào phòng làm đồ vật nóng lên. Đồ vật phát ra bức xạ loại nào, có ra được không? | Đồ vật trong phòng hấp thụ ánh sáng rồi phát hồng ngoại bước sóng dài, bị kính giữ lại nên phòng nóng dần. Đó là nguyên lí nhà kính.
> Ánh nắng đi vào phòng chủ yếu ở loại bức xạ nào? | Đồ vật ấm lên sẽ phát ra loại bức xạ nào, kính có cho loại ấy đi ra không? | Năng lượng vào nhiều mà ra ít thì nhiệt độ trong phòng thế nào?
* Phòng kín có kính lớn nóng lên khi trời nắng
. Ngồi sau cửa kính dễ cháy nắng hơn ngoài trời
. Phòng có cửa kính luôn mát hơn ngoài trời nắng
. Ánh sáng qua kính chỉ còn lại màu đỏ và màu tím

# PHYS_HEAT_MIX
@ Vật lí 12 · Vật lí nhiệt: nội năng, nhiệt dung riêng; KHTN 8 · Năng lượng nhiệt
? Vật đổi nhiệt độ mà không chuyển thể: Q = mcΔt. Hệ cách nhiệt: tổng nhiệt lượng tỏa ra bằng tổng nhiệt lượng thu vào. Nhiệt tự truyền từ vật nóng sang vật lạnh tới khi cùng nhiệt độ.
= Thả một miếng kim loại nóng vào nước trong bình cách nhiệt. | Xét riêng từng vật: nó nhận hay mất nhiệt, m và c của nó là bao nhiêu?
+ Khi đã cân bằng, miếng kim loại và nước có cùng nhiệt độ | Còn chênh lệch nhiệt độ thì nhiệt còn truyền
+ Nhiệt lượng kim loại tỏa ra bằng nhiệt lượng nước thu vào nếu bỏ qua bình | Hệ cách nhiệt nên năng lượng không mất ra ngoài
- Nhiệt độ cân bằng luôn bằng trung bình cộng hai nhiệt độ đầu | Chỉ đúng khi hai bên có tích mc bằng nhau
- Vật có khối lượng lớn hơn luôn tỏa nhiều nhiệt hơn | Nhiệt lượng còn phụ thuộc c, độ biến thiên nhiệt độ và vật ấy nóng hay lạnh
~ Một bạn đo nhiệt dung riêng của đồng bằng cốc thủy tinh hở và được số lớn hơn bảng. Giải thích nào hợp lí? | Nhiệt đồng tỏa ra có vào hết nước không? Bạn ấy tính phần nào? | Một phần nhiệt ra cốc và không khí, nước ấm lên ít hơn; tính c từ nhiệt nước thu thì ra số nhỏ, tính từ phương trình có đủ cốc mới đúng.
> Trong phương trình bạn ấy viết, thiếu những nơi nhận nhiệt nào? | Nước ấm lên ít hơn hay nhiều hơn so với khi cách nhiệt tốt? | Từ c = Q/(mΔt), Q đem chia bị tính thiếu thì c ra lớn hay nhỏ?
* Kết quả ấy phải nhỏ hơn bảng, cần kiểm lại cách đo
. Cốc hấp thụ nhiệt thì luôn làm c đồng đo được lớn hơn
. Đồng ở trong cốc hở tự đổi nhiệt dung riêng
! Trộn m kg nước ở 80 °C với 3m kg nước ở 20 °C trong bình cách nhiệt. Nhiệt độ cân bằng gần mức nào? | Bên nào nhiều nước hơn thì nhiệt độ chung nằm gần bên ấy. Gần tới đâu? | 80 − t = 3(t − 20) nên t = 35 °C.
> Nước nóng giảm bao nhiêu độ, nước lạnh tăng bao nhiêu độ, viết theo t? | Hai khối lượng khác nhau mấy lần? | c có cần biết không khi hai bên cùng là nước?
* 35 °C
. 50 °C
. 65 °C
. 44 °C

# PHYS_KETTLE
@ Vật lí 12 · Nhiệt dung riêng, nhiệt hóa hơi riêng; KHTN 8 · Năng lượng nhiệt
? Đun nóng: Q = mcΔt. Điện năng A = Pτ, hiệu suất H = Q/A. Ở áp suất thường nước sôi ở 100 °C, khi sôi thu thêm Q = Lm để hóa hơi.
= Đun nước trong ấm điện từ nhiệt độ phòng tới khi sôi rồi đun thêm. | Đoạn nào nhiệt độ tăng, đoạn nào đứng yên, mỗi đoạn năng lượng dùng vào việc gì?
+ Khi nước đã sôi, đun tiếp thì nhiệt độ vẫn giữ ở 100 °C | Năng lượng nhận thêm dùng để hóa hơi
+ Cùng ấm, cùng nhiệt độ đầu, nước gấp đôi thì thời gian đun sôi gấp đôi nếu bỏ qua vỏ ấm | Q tỉ lệ thuận với m còn P không đổi
- Ấm công suất lớn hơn làm nước sôi ở nhiệt độ cao hơn | Nhiệt độ sôi do áp suất quyết định, công suất chỉ làm sôi nhanh hơn
- Hiệu suất của ấm bằng điện năng chia cho nhiệt lượng nước nhận | Phải lấy phần có ích chia cho phần tiêu thụ
~ Quảng cáo: “Ấm công suất gấp đôi giúp tiết kiệm một nửa điện cho mỗi lần đun.” Em đánh giá thế nào? | Điện năng bằng tích của hai đại lượng nào? Cả hai đổi ra sao? | Công suất gấp đôi thì thời gian còn khoảng một nửa, tích Pτ gần như không đổi nên điện tiêu thụ xấp xỉ như cũ.
> Lượng nước và nhiệt độ đầu giữ nguyên thì Q cần có đổi không? | P tăng gấp đôi thì τ đổi thế nào? | Tích Pτ lúc này so với trước ra sao?
* Sai, điện năng cho một lần đun gần như không đổi
. Đúng, vì thời gian đun giảm đi một nửa
. Đúng, vì ấm mạnh hơn nên ít thất thoát một nửa
! Ấm 1000 W, hiệu suất 80 % đun 2 kg nước từ 20 °C tới sôi, lấy c = 4200 J/(kg·K). Thời gian đun gần nhất là bao nhiêu? | Mỗi giây nước thật sự nhận bao nhiêu jun? | Q = 2·4200·80 = 672000 J, mỗi giây nhận 800 J nên τ = 840 s = 14 phút.
> Nước cần bao nhiêu jun để tới 100 °C? | Trong 1000 J ấm tiêu thụ mỗi giây, nước nhận được mấy phần? | Lấy phần nào chia cho phần nào để ra thời gian?
* 14 phút
. 11 phút
. 9 phút
. 18 phút
`;
