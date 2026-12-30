/** Mô hình dựng từ hình vẽ tay. Cách viết: xem `quizBank/index.ts`. */
export const VE_TAY = String.raw`
# PHYS_CIRCUIT_SKETCH
@ Vật lí 11 · Mạch điện và điện trở; Khoa học tự nhiên 9 · Đoạn mạch nối tiếp, song song
? I = U/R. Nối tiếp: R = R₁ + R₂, cùng I. Song song: 1/R = 1/R₁ + 1/R₂, cùng U. Dây dẫn có điện trở nên có sụt áp U = I·R_dây.
= Mạch điện gồm nguồn, khóa, điện trở, ampe kế và vôn kế. | Tô theo đường dòng điện đi: các linh kiện chung một đường hay rẽ nhánh?
+ Hai điện trở song song có cùng hiệu điện thế hai đầu | Chúng nối chung hai điểm
- Vôn kế phải mắc nối tiếp với điện trở cần đo | Vôn kế mắc song song; ampe kế mới mắc nối tiếp
+ Trong mạch song song, nhánh có điện trở nhỏ hơn có dòng điện lớn hơn | Cùng hiệu điện thế, dòng tỉ lệ nghịch với điện trở
- Trong mạch nối tiếp, điện trở đứng gần cực dương nhận dòng điện lớn hơn | Dòng điện như nhau tại mọi điểm
~ Đèn trong nhà mắc song song. Bật thêm bếp điện thì đèn hơi tối đi. Hà nói “bếp giành mất dòng điện của đèn”. Giải thích nào chính xác hơn? | Dòng tổng tăng thì hiệu điện thế rơi trên đường dây chung thế nào? | Dòng tổng tăng làm sụt áp trên dây dẫn chung tăng, nên hiệu điện thế đến đèn giảm một chút. Nguồn không cấp một lượng dòng cố định để tranh nhau.
> Mắc song song thì đèn và bếp có chung hiệu điện thế không? | Bật bếp thì dòng tổng trên dây chung thay đổi thế nào? | U tới đèn = U nguồn − I·R_dây: phần trừ đi thay đổi ra sao?
* Dòng tổng tăng làm sụt áp trên đường dây chung lớn hơn
. Nguồn chỉ cấp một dòng cố định nên các đồ dùng phải chia nhau
. Bếp điện làm điện trở của bóng đèn tăng lên gấp đôi
! Nguồn 12 V (bỏ qua điện trở trong). R₁ = 6 Ω song song R₂ = 3 Ω, cụm ấy nối tiếp với R₃ = 4 Ω. Cường độ dòng điện qua R₁ là bao nhiêu? | Thu gọn cụm song song trước, tìm dòng chính, rồi quay lại chia dòng. | Cụm song song 2 Ω, tổng 6 Ω, dòng chính 2 A. Hiệu điện thế trên cụm 4 V nên dòng qua R₁ là 4/6 ≈ 0,67 A.
> Tính điện trở tương đương của R₁ song song R₂, rồi cộng R₃. | Tính dòng điện mạch chính, suy ra hiệu điện thế trên cụm song song. | Lấy hiệu điện thế ấy chia cho R₁, rồi kiểm lại bằng I₁ + I₂ = I.
* 0,67 A
. 1,33 A
. 2 A
. 1 A

# DRAWN_SOLENOID
@ Vật lí 12 · Từ trường của dòng điện; Khoa học tự nhiên 7 · Nam châm điện
? B = 4π·10⁻⁷·N·I/l, với N/l là số vòng trên mỗi mét. Sắt non bị từ hóa theo từ trường ngoài; nam châm vĩnh cửu có hai cực cố định, cùng cực đẩy, khác cực hút.
= Cuộn dây có dòng điện hút một lõi sắt. | Từ trường mạnh hay yếu do dòng điện, số vòng và lõi. Chiều dòng điện chỉ quyết định cái gì?
+ Đổi chiều dòng điện thì lõi sắt vẫn bị hút vào | Sắt bị từ hóa theo từ trường nên luôn bị hút
- Dòng điện càng nhỏ thì lõi sắt bị hút càng mạnh | Lực hút tăng theo dòng điện
+ Bên trong ống dây dài, từ trường gần như đều | Các đường sức gần song song và cách đều
- Thay lõi sắt bằng thanh nhựa thì vẫn bị hút như cũ | Nhựa không bị từ hóa đáng kể
~ Khóa cửa điện từ bật ra khi có dòng điện hút chốt sắt. Mất điện thì cửa vẫn khóa. Nam đề nghị thay chốt sắt bằng nam châm vĩnh cửu cho mạnh. Rủi ro nào cần nghĩ tới? | Nếu nối nhầm chiều dòng điện thì nam châm vĩnh cửu bị gì? | Nam châm vĩnh cửu có hai cực cố định nên có thể bị đẩy thay vì hút khi dòng điện đổi chiều. Chốt sắt thì chiều nào cũng bị hút.
> Sắt non trong cuộn dây bị từ hóa theo chiều nào? Đổi chiều dòng điện thì chiều ấy có đổi theo không? | Nam châm vĩnh cửu có tự đổi cực được không? | Nếu cực của cuộn dây cùng tên với cực nam châm ở gần nó thì lực thế nào?
* Dòng điện ngược chiều sẽ đẩy nam châm thay vì hút
. Nam châm vĩnh cửu làm cuộn dây không dẫn điện nữa
. Nam châm vĩnh cửu nhẹ quá nên không bị hút lúc nào
! Ống dây dài 20 cm có 400 vòng tạo từ trường B khi dòng điện là 1 A. Kéo dãn chính ống ấy thành 40 cm, giữ dòng 1 A. Từ trường trong lòng ống thay đổi thế nào? | Từ trường phụ thuộc số vòng hay số vòng trên mỗi mét? | Số vòng trên mỗi mét giảm một nửa nên từ trường còn một nửa.
> Kéo dãn ống thì tổng số vòng N có đổi không? | Số vòng trên mỗi mét N/l thay đổi mấy lần? | B tỉ lệ với N/l và I, I giữ nguyên, vậy B thế nào?
* Còn một nửa
. Tăng gấp đôi
. Không đổi
. Còn một phần tư

# DRAWN_LEVER
@ Khoa học tự nhiên 8 · Đòn bẩy, moment lực
? Cân bằng khi tổng m·d bên trái bằng tổng m·d bên phải, với d là khoảng cách tới điểm tựa. Nhiều vật cùng một phía thì cộng các tích lại.
= Đòn bẩy có các vật treo ở hai phía điểm tựa. | Lấy trọng lượng nhân khoảng cách tới điểm tựa cho từng vật, rồi so hai phía.
+ Vật nhẹ có thể nâng được vật nặng nếu đặt đủ xa điểm tựa | Tích trọng lượng và khoảng cách mới quyết định
- Hai vật nặng bằng nhau thì đòn bẩy luôn thăng bằng | Còn phải cách điểm tựa bằng nhau
+ Kéo cắt kim loại có cán dài hơn lưỡi để lợi về lực | Cánh tay đòn phía tay dài hơn
- Dời vật ra xa điểm tựa thì tác dụng làm quay của nó giảm | Tác dụng làm quay tăng
~ Bập bênh: bố 60 kg, con 20 kg. Con nói “không thể nào chơi cân được vì bố nặng gấp ba”. Hãy bác bỏ bằng một cách làm cụ thể. | Khối lượng gấp ba thì khoảng cách phải thế nào? | Bố ngồi gần trục hơn ba lần, ví dụ con cách 3 m thì bố cách 1 m: 60 × 1 = 20 × 3.
> Viết điều kiện cân bằng m₁d₁ = m₂d₂ cho bố và con. | Tỉ số khối lượng là bao nhiêu, vậy tỉ số khoảng cách phải là bao nhiêu? | Bố nên ngồi gần trục hơn hay xa trục hơn?
* Bố ngồi cách trục bằng một phần ba khoảng cách của con
. Bố ngồi cách trục gấp ba lần khoảng cách của con
. Hai bố con ngồi cách trục bằng nhau rồi bố co chân
! Thanh nhẹ, bên trái treo 3 kg cách điểm tựa 40 cm và 1 kg cách 20 cm. Bên phải cần treo vật bao nhiêu ở cách điểm tựa 35 cm để thăng bằng? | Cộng tác dụng làm quay của cả hai vật bên trái trước. | 3 × 40 + 1 × 20 = 140; 140/35 = 4 kg.
> Tính m·d cho từng vật bên trái rồi cộng lại. | Bên phải có một vật chưa biết ở 35 cm: viết phương trình cân bằng. | Có cần đổi cm ra m không, vì sao?
* 4 kg
. 3,4 kg
. 4,6 kg
. 5 kg

# DRAWN_INCLINE
@ Vật lí 10 · Lực ma sát, phân tích lực
? Thành phần trọng lực dọc dốc P·sin α, vuông góc dốc P·cos α; sin α = độ cao/chiều dài dốc. Vật đứng yên: ma sát nghỉ cân bằng các lực còn lại, tối đa là μₙN.
= Một vật đặt trên mặt dốc vẽ tay. | Vật đứng yên hay đang trượt? Hai trường hợp dùng hai loại ma sát khác nhau.
+ Dốc càng đứng thì thành phần trọng lực dọc dốc càng lớn | Tỉ lệ với sin góc nghiêng
- Phản lực của mặt dốc luôn bằng trọng lượng của vật | Chỉ bằng thành phần vuông góc với dốc
- Vật đứng yên trên dốc chứng tỏ không có lực nào kéo nó xuống | Có, nhưng ma sát nghỉ cân bằng với nó
+ Dốc trơn thì gia tốc trượt không phụ thuộc khối lượng | Gia tốc bằng g nhân sin góc
~ Đường đèo thường làm vòng vèo quanh núi thay vì đi thẳng lên. Có người bảo làm vậy tốn đường, vô lí. Lí do vật lí nào phản bác? | Cùng độ cao, đường dài hơn thì độ dốc và lực cần để leo thế nào? | Đường dài làm dốc thoải, lực kéo cần nhỏ hơn và ít nguy cơ trượt, dù công để lên cùng độ cao gần như không đổi.
> Lên cùng độ cao thì công chống trọng lực của hai con đường có khác nhau không? | sin α = độ cao/chiều dài dốc: đường dài hơn thì sin α thế nào? | Lực kéo cần để leo liên hệ với sin α ra sao? Động cơ có lực kéo vô hạn không?
* Đường dài hơn nên dốc thoải, cần lực kéo nhỏ hơn
. Đường dài hơn nên công cần để lên đỉnh núi nhỏ đi nhiều
. Đường vòng làm trọng lượng của xe giảm dần khi lên cao
! Vật 4 kg nằm yên trên dốc 30°, hệ số ma sát nghỉ 0,8, lấy g = 10 m/s². Lực ma sát nghỉ tác dụng lên vật là bao nhiêu? | Ma sát nghỉ có phải lúc nào cũng bằng giá trị cực đại không? | Vật nằm yên nên ma sát nghỉ vừa bằng thành phần dọc dốc: 40 × 0,5 = 20 N, nhỏ hơn giá trị cực đại khoảng 27,7 N.
> Phân tích trọng lực: thành phần dọc dốc bằng bao nhiêu niutơn? | Vật đứng yên thì ma sát nghỉ phải cân bằng với lực nào? | So số ấy với giá trị cực đại μN: vật có giữ được không? Ma sát thật bằng số nào trong hai số?
* 20 N
. 27,7 N
. 32 N
. 40 N

# DRAWN_PENDULUM
@ Vật lí 11 · Dao động điều hòa, chuyển hóa năng lượng
? Cơ năng bảo toàn: mgh = ½mv², với h = l(1 − cos α). Cơ năng ban đầu gồm thế năng ở chỗ thả và động năng lúc thả.
= Một con lắc đơn được kéo lệch rồi thả ra. | Theo dõi hai loại năng lượng: ở chỗ cao nhất và chỗ thấp nhất, loại nào lớn?
+ Thả từ độ cao lớn hơn thì qua chỗ thấp nhất nhanh hơn | Thế năng ban đầu lớn hơn
- Tại điểm thấp nhất, lực căng dây đúng bằng trọng lượng | Lớn hơn, vì còn cần lực hướng tâm
+ Biên độ giảm dần trong không khí là do lực cản lấy bớt cơ năng | Dao động tắt dần
- Dây ngắn thì con lắc đung đưa chậm hơn | Dây ngắn thì chu kì nhỏ, đung đưa nhanh hơn
~ Thầy thả quả nặng từ sát mũi mình rồi đứng yên, quả nặng quay về mà không chạm mũi. Cả lớp lo sợ. Định luật nào khiến thầy tự tin, và thầy phải tránh điều gì? | Quả nặng có thể lên cao hơn chỗ thả không? Nếu đẩy nó một cái thì sao? | Bảo toàn cơ năng: nó không thể lên cao hơn chỗ thả. Nhưng nếu đẩy thêm lúc thả thì có thêm năng lượng và sẽ đập vào mũi.
> Lúc thả, quả nặng có tốc độ bằng 0. Toàn bộ cơ năng ở dạng nào? | Muốn lên cao hơn chỗ thả thì cần thêm năng lượng từ đâu? | Nếu tay đẩy một cái lúc thả thì cơ năng ban đầu thay đổi thế nào, quả nặng về tới đâu?
* Bảo toàn cơ năng; không được đẩy thêm khi thả
. Bảo toàn động lượng; không được dùng dây quá dài
. Định luật III Newton; không được nhắm mắt lại
! Con lắc dài 1 m được thả từ góc 60°, lấy g = 10 m/s², bỏ qua lực cản. Tốc độ tại điểm thấp nhất là bao nhiêu? | Tính độ cao chênh lệch: h = l(1 − cos α). | Độ cao 1 × (1 − 0,5) = 0,5 m. Tốc độ bằng √(2 × 10 × 0,5) ≈ 3,2 m/s.
> Tính h = l(1 − cos α) với góc đã cho. | Viết mgh = ½mv² rồi rút v; khối lượng có còn không? | Thay số và ước lượng căn bậc hai.
* 3,2 m/s
. 4,5 m/s
. 10 m/s
. 1,6 m/s

# DRAWN_SPRING
@ Vật lí 11 · Dao động điều hòa; Vật lí 10 · Định luật Hooke
? T = 2π√(m/k). ½kA² = ½mv²max, hay vmax = ωA với ω = √(k/m).
= Vật nặng gắn vào lò xo và dao động. | Chu kì phụ thuộc khối lượng và độ cứng. Còn biên độ thì sao?
+ Kéo lệch nhiều hơn (trong giới hạn đàn hồi) thì chu kì không đổi | Đi xa hơn nhưng cũng nhanh hơn
- Vật dừng hẳn khi về tới vị trí cân bằng vì lực bằng 0 | Lúc ấy nó có tốc độ lớn nhất nên đi qua luôn
+ Khối lượng tăng gấp bốn thì chu kì tăng gấp đôi | Chu kì tỉ lệ với căn bậc hai của khối lượng
- Lò xo cứng hơn thì vật dao động chậm hơn | Lực kéo về mạnh hơn nên dao động nhanh hơn
~ Trên trạm vũ trụ không dùng được cân bàn. Người ta cho phi hành gia ngồi vào ghế gắn lò xo rồi đo chu kì dao động. Vì sao cách này đo được khối lượng? | Trong công thức chu kì của con lắc lò xo có g không? | Chu kì chỉ phụ thuộc khối lượng và độ cứng, không có g, nên đo chu kì là suy ra khối lượng ngay cả khi không trọng lượng.
> Cân bàn đo trọng lượng hay khối lượng? Trên trạm vũ trụ vì sao không dùng được? | Viết T = 2π√(m/k): có mặt g không? | Biết k và đo được T thì tính ngược ra đại lượng nào?
* Chu kì phụ thuộc khối lượng và độ cứng, không phụ thuộc g
. Chu kì phụ thuộc g, mà trên trạm vũ trụ g rất lớn
. Lò xo cân được trọng lượng của người dù ở đâu
! Lò xo độ cứng 100 N/m gắn vật 0,25 kg, kéo lệch 10 cm rồi thả nhẹ. Tốc độ lớn nhất của vật là bao nhiêu? | Thế năng đàn hồi lúc đầu chuyển thành gì khi qua vị trí cân bằng? | ω = √(k/m) = √(100/0,25) = 20 rad/s, tốc độ lớn nhất 20 × 0,1 = 2 m/s.
> Ở biên năng lượng nằm ở dạng nào, ở vị trí cân bằng nằm ở dạng nào? | Viết ½kA² = ½mv². | Đổi 10 cm ra mét rồi rút v.
* 2 m/s
. 4 m/s
. 0,5 m/s
. 20 m/s

# DRAWN_BUOY
@ Khoa học tự nhiên 8 · Lực đẩy Archimedes
? Lực đẩy F = ρ_lỏng·g·V_chìm. Vật nổi cân bằng: ρ_vật·V = ρ_lỏng·V_chìm. Thể tích chiếm chỗ của vật rỗng gồm cả phần rỗng bên trong.
= Một vật thả vào chất lỏng. | So khối lượng riêng của vật với của chất lỏng, rồi hỏi phần chìm chiếm chỗ bao nhiêu.
+ Khi vật nổi yên, lực đẩy bằng trọng lượng của vật | Hai lực cân bằng
- Vật nặng thì luôn chìm, vật nhẹ thì luôn nổi | Khối lượng riêng mới quyết định: cây gỗ lớn nổi, viên bi sắt nhỏ chìm
+ Trứng chìm trong nước ngọt nhưng nổi khi pha đủ muối | Khối lượng riêng của nước muối lớn hơn
- Vật chìm dưới đáy thì không còn chịu lực đẩy của nước | Vẫn chịu, chỉ là nhỏ hơn trọng lượng
~ Cục đất nặn thả vào nước thì chìm, nặn thành hình cái thuyền thì nổi. Lan nói “nặn mỏng ra thì nhẹ đi”. Dùng cân kiểm tra sẽ thấy gì, và giải thích đúng là gì? | Khối lượng có đổi không? Cái gì đổi khi có lòng thuyền? | Khối lượng không đổi. Dạng thuyền chiếm chỗ được nhiều nước hơn nên lực đẩy đủ lớn để cân bằng trọng lượng.
> Đặt cục đất và cái thuyền nặn từ chính cục đất ấy lên cân: số chỉ thế nào? | Cái nào chiếm chỗ nhiều nước hơn khi thả vào? | F = ρ·g·V_chìm: đại lượng nào đã tăng?
* Khối lượng không đổi, thuyền chiếm chỗ được nhiều nước hơn
. Khối lượng giảm đi, nên lực đẩy cần để nâng cũng nhỏ hơn
. Khối lượng tăng lên, nên nước phải đẩy lại mạnh hơn
! Khối gỗ có khối lượng riêng 600 kg/m³ thả nổi trong nước 1000 kg/m³. Bao nhiêu phần thể tích của gỗ nhô lên khỏi mặt nước? | Phần chìm trên cả khối bằng tỉ số nào? | Phần chìm là 600 : 1000 = 60%, nên phần nhô lên là 40%.
> Khối gỗ nổi yên thì hai lực nào bằng nhau? | Viết ρ_gỗ·V = ρ_nước·V_chìm rồi tính V_chìm/V. | Đề hỏi phần chìm hay phần nhô lên?
* 40%
. 60%
. 50%
. 4%

# DRAWN_PULLEY
@ Khoa học tự nhiên 8 · Máy cơ đơn giản; Vật lí 10 · Công và hiệu suất
? Ròng rọc cố định đổi hướng lực. Ròng rọc động lí tưởng giảm nửa lực, tăng gấp đôi quãng đường kéo dây. Công có ích A₁ = P·h, công toàn phần A = F·s, hiệu suất H = A₁/A.
= Kéo vật bằng ròng rọc cố định và ròng rọc động. | Đếm xem mấy đoạn dây cùng đỡ vật. Lợi về lực thì thiệt về gì?
+ Ròng rọc cố định chỉ đổi hướng của lực kéo | Lực kéo vẫn bằng trọng lượng vật khi bỏ qua ma sát
- Ròng rọc động giúp ta được lợi cả về công | Lợi hai lần về lực thì thiệt hai lần về đường đi
+ Có ma sát thì công kéo thực tế lớn hơn công nâng vật | Một phần hao phí thành nhiệt
- Càng thêm nhiều ròng rọc thì hiệu suất càng cao | Thêm ma sát và trọng lượng ròng rọc nên hiệu suất thường giảm
~ “Đằng nào công cũng không giảm thì dùng ròng rọc làm gì?” Trả lời nào thuyết phục? | Một người có kéo thẳng được vật 100 kg không? | Công không giảm nhưng lực cần dùng nhỏ đi, nên người yếu vẫn nâng được vật nặng và có thể đứng dưới đất kéo xuống an toàn.
> Công giữ nguyên thì lực và quãng đường đổi cho nhau thế nào? | Nâng thẳng vật 100 kg cần lực bao nhiêu? Một người bình thường làm được không? | Cái em cần bớt là công hay là lực?
* Lực cần dùng nhỏ đi nên nâng được vật quá sức kéo thẳng
. Vật được nâng nhẹ đi nên trọng lượng của nó giảm một nửa
. Thời gian kéo luôn ngắn hơn so với việc kéo thẳng vật
! Nâng vật 200 N lên cao 2 m bằng một ròng rọc động, lực kéo thực tế là 125 N. Hiệu suất của hệ là bao nhiêu? | Dây phải kéo dài bao nhiêu mét? | Kéo dây 4 m, công toàn phần 500 J, công có ích 400 J, hiệu suất 80%.
> Công có ích để nâng 200 N lên 2 m bằng bao nhiêu? | Dùng ròng rọc động thì đầu dây phải kéo một đoạn dài gấp mấy lần độ cao? | Công toàn phần = lực kéo thật × đoạn dây kéo. Lập tỉ số hiệu suất.
* 80%
. 62,5%
. 100%
. 160%

# DRAWN_RIG
@ Vật lí 10 · Định luật II Newton cho hệ vật
? Hai vật cùng độ lớn gia tốc: a = |m₁ − m₂|g/(m₁ + m₂). Xét riêng từng vật để tìm lực căng: T − mg = ±ma. Hợp lực bằng 0 thì vận tốc không đổi.
= Hai vật nối nhau bằng dây không dãn vắt qua ròng rọc nhẹ. | Coi cả hệ là một vật trước để tìm gia tốc, rồi tách từng vật để tìm lực căng.
+ Hai vật có gia tốc bằng nhau về độ lớn | Dây không dãn
- Lực căng dây luôn bằng trọng lượng của vật nặng hơn | Khi vật nặng đi xuống nhanh dần, lực căng nhỏ hơn trọng lượng của nó
+ Hai vật nặng bằng nhau đang đứng yên thì tiếp tục đứng yên | Hợp lực trên mỗi vật bằng 0
- Vật nặng hơn rơi xuống với gia tốc đúng bằng g | Vật kia kéo lại nên gia tốc nhỏ hơn g
~ Hai vật khối lượng bằng nhau, em đẩy nhẹ một bên rồi buông. Dũng đoán hệ sẽ dừng ngay vì hai bên cân bằng. Dự đoán nào đúng khi không có ma sát? | Hợp lực bằng 0 thì vật đang chuyển động sẽ thế nào? | Hợp lực bằng 0 nên hệ tiếp tục chuyển động đều. Cân bằng lực không có nghĩa là đứng yên.
> Hai trọng lượng bằng nhau thì hợp lực lên cả hệ bằng bao nhiêu? | Hợp lực bằng 0 thì gia tốc bằng bao nhiêu? | Gia tốc bằng 0 có nghĩa là vận tốc bằng 0, hay vận tốc không đổi?
* Hệ tiếp tục chuyển động đều với tốc độ vừa có
. Hệ dừng lại ngay vì hai bên đã cân bằng lực
. Hệ quay trở lại vị trí ban đầu rồi mới dừng
! Hai vật 3 kg và 2 kg vắt qua ròng rọc nhẹ, bỏ qua ma sát, lấy g = 10 m/s². Gia tốc và lực căng dây là bao nhiêu? | Coi hai vật là một hệ: lực nào làm hệ chuyển động, và lực ấy phải kéo bao nhiêu khối lượng? | Gia tốc (30 − 20) : 5 = 2 m/s². Lực căng 2 × (10 + 2) = 24 N, nằm giữa 20 N và 30 N.
> Tính hiệu hai trọng lượng, đó là lực làm cả hệ chuyển động. | Khối lượng của cả hệ là bao nhiêu? Suy ra gia tốc. | Xét riêng vật 2 kg đang đi lên: T − P₂ = m₂a.
* 2 m/s² và 24 N
. 2 m/s² và 30 N
. 10 m/s² và 25 N
. 5 m/s² và 20 N

# DRAWN_LENS
@ Khoa học tự nhiên 9 · Thấu kính
? 1/f = 1/d + 1/d′, k = −d′/d. Thấu kính hội tụ: vật trong tiêu cự và vật ngoài tiêu cự cho hai loại ảnh khác nhau. Thấu kính phân kì luôn cho ảnh ảo nhỏ hơn vật thật.
= Vẽ ảnh của một vật qua thấu kính. | Vẽ hai tia đặc biệt: tia qua quang tâm và tia song song trục chính.
+ Tia sáng qua quang tâm truyền thẳng | Không đổi hướng
- Thấu kính phân kì cho ảnh thật khi vật ở xa | Vật thật luôn cho ảnh ảo, nhỏ hơn vật
+ Đưa vật từ xa lại gần tiêu điểm của thấu kính hội tụ thì ảnh thật to dần | Ảnh cũng lùi ra xa thấu kính
- Mọi tia sáng qua thấu kính hội tụ đều đi qua tiêu điểm | Chỉ các tia tới song song với trục chính
~ Để kiểm tra một kính là hội tụ hay phân kì mà không tháo ra đo, Minh chỉ sờ xem rìa mỏng hay dày. Cách thử nào khác giúp xác nhận? | Nhìn chữ qua kính đặt sát trang giấy thì chữ to hay nhỏ đi? | Đặt gần trang chữ: chữ to hơn là hội tụ, nhỏ hơn là phân kì. Hoặc hứng ảnh cửa sổ lên tường: hứng được là hội tụ.
> Kính hội tụ đặt sát chữ thì chữ nằm trong hay ngoài tiêu cự? Ảnh lớn hay nhỏ hơn chữ? | Kính phân kì luôn cho ảnh lớn hay nhỏ hơn vật? | Vậy phép thử nào cho hai loại kính hai kết quả trái ngược?
* Đặt gần trang chữ xem chữ to ra hay nhỏ đi
. Cân xem kính nặng hơn hay nhẹ hơn 20 g
. Nhúng nước xem kính nổi lên hay chìm xuống
! Vật cao 2 cm đặt cách thấu kính hội tụ 5 cm, tiêu cự 10 cm. Ảnh thế nào? | Vật ở trong tiêu cự. Dùng 1/d′ = 1/f − 1/d. | 1/10 − 1/5 = −1/10, ảnh ảo cách 10 cm cùng phía vật, cao gấp đôi tức 4 cm, cùng chiều.
> So khoảng cách vật với tiêu cự: dự đoán ảnh thật hay ảo trước khi tính. | Tính 1/d′ = 1/f − 1/d. Dấu của d′ nói gì? | |d′|/d bằng bao nhiêu? Nhân với chiều cao vật.
* Ảo, cùng chiều, cao 4 cm
. Thật, ngược chiều, cao 4 cm
. Ảo, cùng chiều, cao 1 cm
. Thật, ngược chiều, cao 1 cm

# DRAWN_BENCH
@ Mở rộng Khoa học tự nhiên 9 · Thấu kính, dụng cụ quang học
? Ảnh của thấu kính trước là vật của thấu kính sau; số phóng đại của hệ k = k₁·k₂, k < 0 là ảnh ngược chiều. Độ phân giải bị giới hạn vì ánh sáng có bước sóng hữu hạn.
= Hệ hai thấu kính đặt đồng trục. | Làm từng chặng: ảnh qua kính thứ nhất là vật đối với kính thứ hai.
+ Kính lúp cho ảnh ảo lớn hơn vật | Vật đặt trong khoảng tiêu cự
- Trong kính hiển vi, mắt nhìn trực tiếp ảnh do vật kính tạo ra trên màn | Mắt nhìn ảnh ảo do thị kính tạo ra từ ảnh của vật kính
+ Dời thấu kính thứ nhất thì ảnh cuối cùng cũng thay đổi | Vật của kính thứ hai đã đổi chỗ
- Hai thấu kính đặt cạnh nhau thì số phóng đại cộng lại | Số phóng đại nhân với nhau
~ Quảng cáo: “Kính hiển vi 5000 lần, càng phóng to càng thấy rõ.” Vì sao phóng to chưa chắc rõ hơn? | Phóng to một bức ảnh mờ thì có thêm chi tiết không? | Độ rõ phụ thuộc khả năng phân biệt hai điểm gần nhau, bị giới hạn bởi bước sóng ánh sáng. Vượt giới hạn, ảnh chỉ to và mờ.
> Phóng to một ảnh mờ trên điện thoại thì có hiện thêm chi tiết không? | Hai điểm rất gần nhau trên mẫu vật cho hai đốm sáng thế nào trên ảnh? | Đại lượng nào quyết định còn phân biệt được hai điểm: độ phóng đại hay độ phân giải?
* Chi tiết bị giới hạn bởi khả năng phân biệt hai điểm gần nhau
. Phóng to làm ánh sáng đổi màu nên mắt không nhìn được
. Phóng to luôn rõ hơn, chỉ là mắt người chưa quen nhìn
! Thấu kính thứ nhất cho ảnh ngược chiều cao gấp 2 lần vật. Ảnh này qua thấu kính thứ hai cho ảnh ngược chiều với nó và cao gấp 3 lần nó. So với vật ban đầu, ảnh cuối thế nào? | Hai lần ngược chiều thì ra sao? Cộng hay nhân số lần phóng đại? | Hai lần lật ngược thành cùng chiều, cao gấp 2 × 3 = 6 lần.
> Ảnh thứ nhất cùng chiều hay ngược chiều vật? Ảnh cuối so với ảnh thứ nhất thì sao? | Lật ngược hai lần thì được chiều nào? | Chiều cao nhân với 2 rồi tiếp tục nhân hay cộng với 3?
* Cùng chiều, cao gấp 6 lần
. Ngược chiều, cao gấp 6 lần
. Cùng chiều, cao gấp 5 lần
. Ngược chiều, cao gấp 5 lần

# DRAWN_MIRROR
@ Khoa học tự nhiên 7 · Sự phản xạ ánh sáng
? Góc phản xạ = góc tới, đều đo từ pháp tuyến. Ảnh ảo đối xứng với vật qua gương. Dùng tam giác đồng dạng để so khoảng cách giữa hai điểm phản xạ với kích thước vật.
= Tia sáng gặp gương phẳng. | Đo góc từ pháp tuyến, không đo từ mặt gương.
+ Góc phản xạ bằng góc tới | Hai góc cùng tính so với pháp tuyến
- Tia tới hợp với mặt gương góc 30° thì góc tới bằng 30° | Góc tới là 60°, tính từ pháp tuyến
- Đứng càng xa gương thì ảnh của em trong gương càng nhỏ đi thật | Ảnh luôn cao bằng vật, chỉ trông nhỏ vì ở xa
+ Tờ giấy trắng cũng phản xạ ánh sáng, nhưng theo mọi hướng | Đó là phản xạ khuếch tán
~ Muốn soi được cả người, cửa hàng bảo phải mua gương cao bằng người. Phép vẽ tia sáng cho thấy gương ngắn nhất là bao nhiêu? | Vẽ tia từ đỉnh đầu và từ mũi chân tới mắt: hai điểm phản xạ cách nhau bao xa? | Hai điểm phản xạ cách nhau bằng nửa chiều cao người. Gương cao bằng nửa người, treo đúng chỗ là soi được cả người.
> Đánh dấu mắt, đỉnh đầu, mũi chân. Tia từ đỉnh đầu phản xạ vào mắt tại điểm nằm ở đâu so với hai vị trí ấy? | Làm tương tự với mũi chân. | Khoảng cách giữa hai điểm phản xạ bằng mấy phần chiều cao người? Có phụ thuộc đứng gần hay xa không?
* Bằng một nửa chiều cao người, treo đúng chỗ
. Bằng đúng chiều cao người, treo sát đất
. Bằng hai lần chiều cao người, đặt nghiêng
! Giữ nguyên tia tới, quay gương phẳng một góc 15° thì tia phản xạ quay một góc bao nhiêu? | Pháp tuyến quay bao nhiêu? Góc tới và góc phản xạ cùng đổi bao nhiêu? | Pháp tuyến quay 15° làm góc tới và góc phản xạ đều đổi 15°, nên tia phản xạ quay 30°.
> Gương quay 15° thì pháp tuyến quay bao nhiêu? | Tia tới giữ nguyên: góc tới mới tăng hay giảm bao nhiêu? | Hướng của tia phản xạ tính từ tia tới bằng hai lần góc tới: vậy nó thay đổi bao nhiêu?
* 30°
. 15°
. 45°
. 7,5°

# DRAWN_REFRACTION
@ Khoa học tự nhiên 9 · Khúc xạ ánh sáng và phản xạ toàn phần
? n₁sin i = n₂sin r. Phản xạ toàn phần khi ánh sáng đi từ môi trường chiết quang hơn và i ≥ i_gh, với sin i_gh = n₂/n₁. Mắt thấy ảnh trên đường kéo dài của tia tới mắt.
= Tia sáng đi qua mặt phân cách hai môi trường. | Đang đi vào môi trường có chiết suất lớn hơn hay nhỏ hơn?
+ Từ không khí vào nước, góc khúc xạ nhỏ hơn góc tới | Tia gãy lại gần pháp tuyến
- Tia tới vuông góc mặt nước cũng bị gãy khúc | Nó truyền thẳng
- Phản xạ toàn phần có thể xảy ra khi ánh sáng từ không khí vào nước | Chỉ xảy ra khi đi từ môi trường chiết suất lớn sang nhỏ
+ Nhìn từ trên xuống, đáy bể trông nông hơn thật | Tia từ đáy ra không khí bị gãy ra xa pháp tuyến
~ Người bắn cá bằng lao đứng trên bờ nhìn thấy cá và nhắm thẳng vào hình ảnh đó, thường bị trượt. Nên nhắm vào đâu? | Ảnh của cá nằm cao hơn hay thấp hơn con cá thật? | Do khúc xạ, ảnh cá nằm cao hơn vị trí thật, nên phải nhắm xuống thấp hơn chỗ nhìn thấy.
> Tia sáng từ cá ra không khí lệch lại gần hay ra xa pháp tuyến? | Mắt kéo dài tia nhận được theo đường thẳng thì thấy cá ở độ sâu nào? | Lao thì đi gần như thẳng: phải nhắm lệch so với ảnh về phía nào?
* Thấp hơn chỗ nhìn thấy cá
. Cao hơn chỗ nhìn thấy cá
. Đúng vào chỗ nhìn thấy cá
! Chiếu tia sáng từ thủy tinh (n = 1,5) ra không khí với góc tới 45°. Tia sáng sẽ thế nào? | Tính góc tới hạn: sin của nó bằng 1 : 1,5. | Góc tới hạn khoảng 41,8°, nhỏ hơn 45°, nên phản xạ toàn phần. Đây là nguyên lí của sợi quang.
> Ánh sáng đi từ môi trường chiết quang hơn hay kém hơn? | Tính sin i_gh = 1/1,5 rồi suy ra góc tới hạn. | So 45° với góc ấy.
* Phản xạ toàn phần, không ló ra ngoài
. Ló ra ngoài với góc khúc xạ 28°
. Ló ra ngoài với góc khúc xạ 45°
. Ló ra ngoài sát theo pháp tuyến

# DRAWN_PATH
@ Khoa học tự nhiên 9 · Khúc xạ, lăng kính
? n₁sin i = n₂sin r tại mỗi mặt; tia vuông góc với mặt thì đi thẳng. sin i_gh = 1/n khi ra không khí. Chiết suất thủy tinh khác nhau với mỗi màu nên các màu lệch khác nhau.
= Đường đi của tia sáng qua nhiều mặt liên tiếp. | Tại mỗi mặt vẽ pháp tuyến riêng rồi mới áp dụng định luật.
+ Qua tấm kính hai mặt song song, tia ló song song với tia tới | Hai lần khúc xạ bù nhau, chỉ dời ngang một đoạn
- Qua lăng kính, ánh sáng đỏ bị lệch nhiều hơn ánh sáng tím | Tím lệch nhiều hơn vì chiết suất với tím lớn hơn
+ Ánh sáng trắng qua lăng kính tách thành dải nhiều màu | Hiện tượng tán sắc
- Lăng kính nhuộm màu cho ánh sáng trắng | Màu đã có sẵn trong ánh sáng trắng
~ Có người nói thủy tinh đã “pha màu” vào ánh sáng. Newton cho riêng chùm màu lục qua lăng kính thứ hai thì vẫn chỉ ra màu lục. Kết quả này chứng tỏ gì? | Nếu thủy tinh pha màu thì chùm lục phải bị gì khi qua kính thứ hai? | Nếu kính pha màu thì chùm lục phải ra nhiều màu. Nó chỉ bị lệch mà không đổi màu, nên kính chỉ tách các màu có sẵn.
> Nếu thủy tinh “thêm màu” thì chùm lục qua lăng kính thứ hai phải ra những màu gì? | Kết quả thật là gì? | Vậy các màu thấy ở lăng kính thứ nhất đã có sẵn ở đâu?
* Lăng kính chỉ tách các màu có sẵn trong ánh sáng trắng
. Lăng kính thứ hai đã hỏng nên không pha được màu
. Màu lục là màu duy nhất có thật trong ánh sáng trắng
! Tia sáng chiếu vuông góc vào một mặt góc vuông của lăng kính thủy tinh có tiết diện là tam giác vuông cân (n = 1,5). Tia sáng đi ra thế nào? | Tia sáng gặp mặt huyền với góc tới bao nhiêu? Muốn biết nó có ra được không thì phải so góc ấy với góc nào? | Vào thẳng, gặp mặt huyền với góc tới 45° lớn hơn góc tới hạn nên phản xạ toàn phần, ra ở mặt kia vuông góc với tia tới.
> Tia vuông góc với mặt vào thì có bị lệch không? | Trong tam giác vuông cân, tia ấy gặp mặt huyền với góc tới bao nhiêu? | Tính góc tới hạn từ sin i_gh = 1/1,5 rồi so. Sau đó tia đi về hướng nào?
* Phản xạ toàn phần ở mặt huyền, tia ra lệch 90°
. Khúc xạ ra khỏi mặt huyền, tia ra lệch 45°
. Truyền thẳng qua cả lăng kính, tia ra không lệch
. Bị giữ lại bên trong lăng kính, không có tia ra

# DRAWN_MOTION
@ Vật lí 10 · Đồ thị vận tốc – thời gian, độ dịch chuyển – thời gian
? Đồ thị d–t: tung độ cho vị trí, độ dốc cho vận tốc. Đồ thị v–t: độ dốc cho gia tốc, diện tích dưới đồ thị cho độ dịch chuyển (tam giác ½·đáy·cao, chữ nhật dài × rộng).
= Đọc một đồ thị chuyển động vẽ tay. | Đọc tên trục đứng trước: đó là vận tốc hay độ dịch chuyển?
+ Trên đồ thị vận tốc, đoạn nằm ngang ứng với chuyển động thẳng đều | Vận tốc không đổi
- Trên đồ thị vận tốc, đoạn dốc xuống nghĩa là vật đi giật lùi | Vật đi chậm dần, chỉ đi lùi khi vận tốc âm
+ Diện tích dưới đồ thị vận tốc cho biết độ dịch chuyển | Vận tốc nhân thời gian
- Trên đồ thị độ dịch chuyển, đoạn nằm ngang nghĩa là vật chạy đều | Vật đứng yên
~ Đồ thị độ dịch chuyển của hai xe cắt nhau tại giây thứ 5. An nói lúc ấy hai xe chạy nhanh bằng nhau. Đúng ra điểm cắt cho biết gì? | Tại giao điểm, đại lượng trên trục nào của hai xe bằng nhau? Tốc độ đọc ở đâu? | Hai xe có cùng độ dịch chuyển, tức gặp nhau nếu cùng gốc. Tốc độ là độ dốc, tại đó hai đường dốc khác nhau.
> Trục đứng của đồ thị này ghi đại lượng gì? | Hai đường cắt nhau thì đại lượng ấy của hai xe thế nào? | Muốn so tốc độ tại giây thứ 5 thì nhìn vào đặc điểm nào của hai đường?
* Hai xe ở cùng một vị trí, tốc độ thì đọc ở độ dốc
. Hai xe chạy cùng tốc độ, vị trí thì đọc ở độ dốc
. Hai xe cùng dừng lại, gia tốc thì đọc ở độ dốc
! Xe tăng tốc đều từ 0 lên 10 m/s trong 4 s, chạy đều 6 s rồi giảm đều về 0 trong 5 s. Quãng đường tổng cộng là bao nhiêu? | Chia diện tích thành tam giác, chữ nhật, tam giác. | 20 + 60 + 25 = 105 m.
> Vẽ đồ thị v–t gồm ba đoạn rồi ghi đáy và cao của từng hình. | Diện tích tam giác đầu, hình chữ nhật giữa, tam giác cuối lần lượt là bao nhiêu? | Cộng lại. Đơn vị của diện tích ấy là gì?
* 105 m
. 150 m
. 60 m
. 75 m

# DRAWN_ENERGY
@ Hóa học 10 · Biến thiên enthalpy, năng lượng hoạt hóa
? Năng lượng hoạt hóa là độ cao từ chất đầu lên đỉnh. ΔH = E(sản phẩm) − E(chất đầu) = Eₐ(thuận) − Eₐ(nghịch).
= Đọc giản đồ năng lượng của phản ứng. | Đo hai khoảng: từ chất đầu lên đỉnh, và từ chất đầu tới sản phẩm.
+ Năng lượng hoạt hóa là chênh lệch giữa đỉnh và mức của chất đầu | Phần phải leo lên
- Sản phẩm nằm thấp hơn chất đầu thì phản ứng thu nhiệt | Đó là phản ứng tỏa nhiệt
+ Thêm xúc tác thì đỉnh thấp xuống mà hai đầu giữ nguyên | Biến thiên enthalpy không đổi
- Đỉnh của đường cong ứng với sản phẩm bền nhất | Đỉnh là trạng thái chuyển tiếp kém bền nhất
~ Đốt giấy phải châm lửa, cháy rồi thì tự cháy tiếp. Chi thắc mắc: “Đã tỏa nhiệt thì cần gì châm lửa?” Trả lời bằng giản đồ thế nào? | Que diêm giúp vượt qua chỗ nào? Sau đó nhiệt lấy ở đâu? | Châm lửa cấp năng lượng vượt đỉnh hoạt hóa ban đầu. Nhiệt tỏa ra sau đó đủ cho phần giấy bên cạnh vượt đỉnh.
> Trên giản đồ, từ chất đầu muốn sang sản phẩm phải đi qua chỗ nào trước? | Que diêm cung cấp năng lượng cho giai đoạn nào? | Sau khi vài phân tử đã phản ứng, nhiệt tỏa ra đi tới đâu?
* Châm lửa để vượt đỉnh, sau đó nhiệt tỏa ra đủ cho phần kế tiếp
. Châm lửa để biến phản ứng thu nhiệt thành phản ứng tỏa nhiệt
. Châm lửa để hạ thấp mức năng lượng của sản phẩm tạo thành
! Phản ứng thuận có năng lượng hoạt hóa 80 kJ/mol và biến thiên enthalpy −50 kJ/mol. Năng lượng hoạt hóa của phản ứng nghịch là bao nhiêu? | Từ mức sản phẩm leo lên đỉnh phải qua những đoạn nào? | Sản phẩm thấp hơn chất đầu 50, nên từ sản phẩm lên đỉnh là 80 + 50 = 130 kJ/mol.
> Vẽ giản đồ: chất đầu ở mức 0, đỉnh ở mức nào, sản phẩm ở mức nào? | Phản ứng nghịch xuất phát từ mức nào? | Độ cao từ mức ấy lên đỉnh là tổng hay hiệu của hai số đã cho?
* 130 kJ/mol
. 30 kJ/mol
. 80 kJ/mol
. 50 kJ/mol

# DRAWN_ORGANIC
@ Hóa học 11 · Công thức cấu tạo hợp chất hữu cơ, danh pháp
? Mỗi đầu mút và chỗ gấp là một carbon, số H điền cho đủ hóa trị 4. Alkane CₙH₂ₙ₊₂; mỗi vòng hoặc mỗi liên kết π bớt 2 H. Tên thay thế: chọn mạch chính trước, rồi đánh số, rồi gọi nhánh.
= Đọc công thức khung phân tử của hợp chất hữu cơ. | Mỗi đầu mút và mỗi chỗ gấp là một carbon, đủ bốn liên kết.
+ Trong công thức khung, hydrogen gắn với carbon không được vẽ ra | Ta tự thêm cho carbon đủ bốn liên kết
- Đường gấp khúc có 4 đoạn thẳng ứng với 4 carbon | Bốn đoạn có 5 điểm nên là 5 carbon
+ Một carbon mang liên kết đôi giữa mạch chỉ còn nối được với tối đa một hydrogen | Đã dùng 3 liên kết cho mạch
- Hai hình khung vẽ xoay khác nhau thì là hai chất khác nhau | Xoay hình không làm đổi thứ tự nối
~ Đặt tên cho một mạch nhánh, Nam chọn mạch vẽ nằm ngang làm mạch chính vì “dễ nhìn”. Quy tắc nào bị vi phạm? | Mạch chính là mạch nằm ngang hay mạch có đặc điểm gì? | Mạch chính là mạch carbon dài nhất, dù trên hình nó uốn lên hay xuống, rồi đánh số từ phía gần nhánh hơn.
> Quay tờ giấy 90° thì mạch nằm ngang thành mạch dọc: chất có đổi không? | Đếm số carbon của từng mạch có thể đi được từ đầu này tới đầu kia. | Quy tắc tên thay thế chọn mạch chính theo tiêu chí nào?
* Mạch chính phải là mạch dài nhất, dù nó gấp theo hướng nào
. Mạch chính phải là mạch có nhiều nhánh nằm phía trên nhất
. Mạch chính phải bắt đầu từ góc trái phía dưới của hình
! Công thức khung là một vòng sáu cạnh chỉ gồm liên kết đơn, có gắn một nhóm CH₃. Công thức phân tử là gì? | Vòng 6 carbon cộng 1 nhánh. Có một vòng thì bớt mấy H so với alkane? | 7 carbon, alkane là C₇H₁₆, có một vòng nên bớt 2 H: C₇H₁₄.
> Đếm số carbon: vòng có mấy, nhánh có mấy? | Alkane cùng số carbon có mấy H? | Đóng vòng thì mất mấy H so với alkane? Kiểm lại bằng cách điền H vào từng đỉnh.
* C₇H₁₄
. C₇H₁₆
. C₇H₈
. C₆H₁₂

# DRAWN_BOHR
@ Hóa học 10 · Cấu tạo vỏ nguyên tử; Khoa học tự nhiên 7 · Nguyên tử
? Nguyên tử có xu hướng đạt lớp ngoài cùng bền như khí hiếm. Điện tích ion = số proton − số electron. Mô hình là cách biểu diễn đơn giản, có phạm vi áp dụng.
= Sơ đồ nguyên tử có các vòng electron. | Lớp trong chứa tối đa 2, lớp thứ hai tối đa 8. Đếm electron lớp ngoài cùng.
+ Nguyên tử có 11 electron thì lớp ngoài cùng có 1 electron | 2, 8, 1
- Electron thật sự chạy trên những đường tròn như trên hình | Đó là mô hình đơn giản; thực tế chỉ có vùng xác suất
+ Hai nguyên tố có cùng số electron lớp ngoài cùng thường có tính chất hóa học giống nhau | Ví dụ lithium và sodium
- Khi sodium thành ion Na⁺ thì hạt nhân mất một proton | Nó mất một electron, hạt nhân không đổi
~ Mô hình các vòng tròn không đúng hẳn với thực tế, vậy vì sao vẫn được dạy? Đánh giá nào hợp lí về một mô hình khoa học? | Bản đồ có giống mặt đất không? Nó có ích không? | Mô hình đơn giản vẫn giải thích được số electron ngoài cùng và cách tạo ion. Nó có phạm vi dùng được, ngoài phạm vi ấy phải dùng mô hình tốt hơn.
> Mô hình các vòng electron giải thích được những điều gì? | Nó không giải thích hoặc mô tả sai điều gì? | Bản đồ tàu điện vẽ sai khoảng cách mà vẫn dùng tốt: vì sao?
* Vẫn có ích trong phạm vi nhất định, miễn là biết giới hạn của nó
. Sai một chỗ thì vô ích, không nên dùng trong bất kì trường hợp nào
. Được dạy thì phải đúng hoàn toàn, vì khoa học không bao giờ thay đổi
! Nguyên tử X có các lớp electron 2, 8, 6. X có xu hướng tạo ion nào và ion ấy có bao nhiêu electron? | Dễ nhận thêm 2 hay dễ cho đi 6? | X (sulfur) nhận 2 electron thành X²⁻, có 18 electron như khí hiếm argon.
> Lớp ngoài cùng của X có mấy electron, cần mấy để đạt cấu hình bền? | Nhận thêm hay cho đi thì cần ít electron hơn? | Tính điện tích và tổng số electron của ion.
* X²⁻, 18 electron
. X²⁺, 14 electron
. X⁶⁺, 10 electron
. X⁻, 17 electron

# DRAWN_GROWTH
@ Sinh học 12 · Tăng trưởng quần thể sinh vật
? Tỉ lệ tăng trưởng r = (sinh − tử + nhập cư − xuất cư)/N₀. Tốc độ tăng phụ thuộc nguồn sống, khí hậu, thiên địch và cạnh tranh.
= Đường cong tăng trưởng của quần thể vẽ tay. | Hình chữ J hay chữ S? Môi trường có giới hạn không?
+ Đường chữ J ứng với môi trường gần như không giới hạn | Tăng trưởng theo tiềm năng sinh học
- Đường chữ S đi ngang nghĩa là quần thể đã chết hết | Số lượng ổn định quanh sức chứa
+ Mật độ tăng cao thường làm cạnh tranh trong quần thể tăng | Vì vậy tốc độ tăng trưởng giảm dần
- Quần thể không bao giờ vượt quá sức chứa của môi trường | Có thể vượt tạm thời rồi giảm mạnh
~ Loài ốc bươu vàng nhập về tăng rất nhanh ở nước ta. Bạn Hà nói “loài nào mang tới nơi mới cũng tăng nhanh như thế”. Dữ kiện nào còn thiếu? | Ở nơi mới, ốc gặp hay không gặp những kẻ thù nào? Loài khác thì sao? | Phải xét thức ăn, khí hậu, thiên địch. Ốc bùng phát vì hợp khí hậu, nhiều thức ăn, ít thiên địch; nhiều loài nhập vào lại chết vì không hợp.
> Một loài mới tới cần những điều kiện gì để tăng nhanh? | Ốc bươu vàng gặp những điều kiện ấy ở nước ta ra sao? | Có loài nhập về rồi chết dần không? Vậy cần biết thêm gì về từng loài?
* Khí hậu, thức ăn và thiên địch ở nơi mới có hợp không
. Màu vỏ và kích thước của loài ấy khi mới mang về
. Tên khoa học và năm phát hiện ra loài ấy đầu tiên
! Quần thể có 500 cá thể. Trong một năm sinh 120, chết 70, nhập cư 20, xuất cư 30. Tỉ lệ tăng trưởng của quần thể năm đó là bao nhiêu? | Tính phần tăng thêm thực sự rồi chia cho số ban đầu. | 120 − 70 + 20 − 30 = 40 cá thể; 40/500 = 8%.
> Những con số nào làm quần thể tăng, những con số nào làm giảm? | Tính số cá thể tăng thêm thực sự trong năm. | Chia cho kích thước ban đầu rồi đổi ra phần trăm.
* 8%
. 10%
. 24%
. 4%

# DRAWN_PEDIGREE
@ Sinh học 12 · Phương pháp nghiên cứu phả hệ
? Gene lặn trên X: con trai nhận X từ mẹ và Y từ bố; con gái nhận một X từ mỗi người. Người dị hợp khỏe nhưng mang allele bệnh. Tính xác suất phải kể cả giới tính của con.
= Một phả hệ vẽ tay có người bệnh và người không bệnh. | Tìm gia đình nhỏ nào loại được một giả thuyết: trội hay lặn, trên X hay trên nhiễm sắc thể thường.
+ Bố mẹ đều bệnh sinh con khỏe thì bệnh do gene trội | Bố mẹ dị hợp, con nhận hai allele lặn
- Mẹ bị bệnh lặn liên kết X thì chỉ con gái bị bệnh | Tất cả con trai sẽ bị bệnh vì nhận X từ mẹ
+ Bố bị bệnh lặn liên kết X truyền allele bệnh cho tất cả con gái | Con gái nhận X của bố
- Người khỏe thì chắc chắn không mang allele gây bệnh | Có thể dị hợp mang gene lặn
~ Hai anh em họ yêu nhau, gia đình can ngăn vì “phong tục”. Ngoài phong tục, di truyền học nói gì? | Hai người có chung ông bà thì dễ cùng mang cái gì? | Họ có xác suất cao cùng mang một allele lặn có hại từ tổ tiên chung, nên con dễ mắc bệnh lặn. Luật cũng cấm kết hôn trong phạm vi ba đời.
> Hai người có chung ông bà: xác suất cùng nhận một allele hiếm từ ông hoặc bà cao hay thấp hơn hai người lạ? | Bệnh do gene lặn biểu hiện khi nào? | Vậy nguy cơ cho con khác với cặp không họ hàng ra sao?
* Dễ cùng mang allele lặn có hại nên con dễ mắc bệnh
. Gene của họ giống hệt nhau nên không thể có con được
. Con của họ chắc chắn mắc tất cả các bệnh di truyền
! Bệnh máu khó đông do gene lặn trên X. Mẹ khỏe mang gene bệnh, bố khỏe. Xác suất đứa con đầu lòng là con trai bị bệnh là bao nhiêu? | Phải đồng thời là con trai và nhận X nào của mẹ? | Xác suất con trai 1/2, nhận X mang gene bệnh 1/2, nên 1/4.
> Viết kiểu gene của mẹ và bố trên NST X, Y. | Lập bảng bốn tổ hợp con. | Tổ hợp nào vừa là con trai vừa bị bệnh? Chiếm mấy phần trong tất cả các con?
* 1/4
. 1/2
. 1/8
. 3/4

# DRAWN_THROW
@ Vật lí 10 · Chuyển động ném ngang, ném xiên
? Ngang: x = v₀t (đều). Đứng: h = ½gt², vᵧ = gt (rơi tự do). v = √(vₓ² + vᵧ²). Vật rời khỏi máy bay vẫn giữ vận tốc nó đang có.
= Một vật được ném đi, bỏ qua sức cản không khí. | Độ cao quyết định thời gian rơi, vận tốc ngang quyết định đi được bao xa.
+ Ném ngang từ cùng độ cao, vật ném mạnh hơn rơi xa hơn nhưng thời gian rơi như nhau | Thời gian chỉ phụ thuộc độ cao
- Càng lên cao, thành phần vận tốc ngang càng nhỏ | Thành phần ngang không đổi, chỉ thành phần đứng giảm
+ Hướng của vận tốc luôn tiếp tuyến với quỹ đạo | Quỹ đạo cong nên hướng thay đổi
- Vật nặng ném cùng vận tốc sẽ bay gần hơn vật nhẹ | Khi bỏ qua sức cản, khối lượng không ảnh hưởng
~ Máy bay cứu trợ bay ngang thả thùng hàng khi vừa tới ngay trên đầu người cần cứu. Vì sao thùng hàng không rơi trúng chỗ? | Lúc rời máy bay, thùng hàng có vận tốc ngang bằng bao nhiêu? | Thùng hàng có sẵn vận tốc ngang của máy bay nên tiếp tục bay tới trước. Phải thả sớm hơn một đoạn bằng vận tốc nhân thời gian rơi.
> Trước khi thả, thùng hàng chuyển động thế nào cùng máy bay? | Rời máy bay rồi, theo phương ngang có lực nào làm nó dừng ngay không? | Trong thời gian rơi nó đi thêm một đoạn ngang về phía nào?
* Thùng có sẵn vận tốc ngang của máy bay, phải thả sớm hơn
. Thùng bị gió giữ lại phía sau, phải thả muộn hơn
. Thùng rơi thẳng đứng, phải bay thấp hơn mới trúng
! Từ độ cao 20 m, ném ngang vật với tốc độ 15 m/s, lấy g = 10 m/s². Tầm xa và tốc độ khi chạm đất là bao nhiêu? | Tìm thời gian rơi, rồi tìm thành phần vận tốc đứng lúc chạm đất. | Rơi 2 s, đi xa 30 m. Thành phần đứng 20 m/s, tốc độ bằng √(15² + 20²) = 25 m/s.
> h = ½gt²: rơi hết 20 m mất bao lâu? | Tầm xa = v₀t bằng bao nhiêu? | vᵧ = gt lúc chạm đất, rồi ghép với v₀ theo Pythagore.
* 30 m và 25 m/s
. 30 m và 35 m/s
. 30 m và 20 m/s
. 60 m và 25 m/s

# DRAWN_PUSH
@ Vật lí 10 · Lực ma sát
? Ma sát trượt F = μₜN, nhỏ hơn ma sát nghỉ cực đại μₙN. a = (F_kéo − F_ms)/m; trên sàn ngang N = mg. Điểm tiếp xúc của bánh xe đang lăn đứng yên so với mặt đường.
= Kéo một thùng hàng trên sàn nằm ngang. | Thùng đã chuyển động chưa? Ma sát nghỉ thay đổi theo lực kéo, ma sát trượt thì không.
+ Khi thùng chưa nhúc nhích, ma sát nghỉ bằng lực kéo | Hai lực cân bằng
- Ma sát trượt tăng khi diện tích tiếp xúc tăng | Nó phụ thuộc áp lực và vật liệu, gần như không phụ thuộc diện tích
+ Để đẩy thùng bắt đầu chạy khó hơn giữ cho nó chạy | Ma sát nghỉ cực đại lớn hơn ma sát trượt
- Ma sát lúc nào cũng có hại | Không có ma sát thì ta không đi lại, không phanh xe được
~ Phanh gấp làm bánh xe khóa cứng, trượt trên đường. Hệ thống ABS không cho bánh khóa. Vì sao ABS thường rút ngắn quãng đường phanh trên đường khô và giữ được lái? | Bánh còn lăn thì ma sát với đường là loại nào? | Bánh còn lăn thì chỗ tiếp xúc không trượt, dùng được ma sát nghỉ lớn hơn ma sát trượt, và bánh vẫn đổi hướng được.
> Bánh đang lăn: điểm chạm đường có trượt so với mặt đường không? Đó là ma sát loại nào? | Bánh bị khóa và trượt: ma sát loại nào? So hai hệ số μₙ và μₜ. | Lực phanh lớn hơn thì quãng đường dừng thế nào? Vì sao bánh còn lăn thì vẫn bẻ lái được?
* Bánh lăn dùng được ma sát nghỉ, lớn hơn ma sát trượt
. Bánh lăn có ma sát nhỏ hơn nên xe dừng lại nhanh hơn
. Bánh lăn làm xe nhẹ đi nên quán tính của xe giảm
! Thùng 5 kg, hệ số ma sát trượt 0,3, lực kéo ngang 25 N, lấy g = 10 m/s². Gia tốc của thùng khi đang trượt là bao nhiêu? | Tính lực ma sát trước rồi tìm hợp lực. | Ma sát 0,3 × 50 = 15 N, hợp lực 10 N, gia tốc 2 m/s².
> Phản lực N của sàn bằng bao nhiêu? | Lực ma sát trượt = μN bằng bao nhiêu? | Hợp lực ngang chia cho khối lượng.
* 2 m/s²
. 5 m/s²
. 3 m/s²
. 8 m/s²

# DRAWN_FORCES
@ Vật lí 10 · Tổng hợp lực; Toán 10 · Tổng của hai vectơ
? F² = F₁² + F₂² + 2F₁F₂cos α. Hai lực vuông góc: F = √(F₁² + F₂²), tan φ = cạnh đối/cạnh kề. Hai lực bằng nhau: F = 2F₁cos(α/2).
= Hai lực đồng quy vẽ bằng hai mũi tên. | Dựng hình bình hành, rồi thử hai trường hợp cực: cùng hướng và ngược hướng.
+ Hai lực bằng nhau hợp góc 120° có hợp lực bằng mỗi lực | Hình bình hành gồm hai tam giác đều
- Độ lớn hợp lực luôn bằng tổng độ lớn hai lực | Chỉ khi hai lực cùng hướng
+ Góc giữa hai lực tăng dần từ 0° tới 180° thì hợp lực giảm dần | Từ tổng xuống hiệu
- Hai lực khác độ lớn có thể có hợp lực bằng 0 | Muốn bằng 0 thì phải bằng nhau và ngược chiều
~ Hai người kéo thuyền bằng hai dây từ hai bờ. Dũng đề nghị hai người đi cách xa bờ ra để “góc rộng cho khỏe”. Nhận xét đề nghị này. | Góc giữa hai dây lớn hơn thì hợp lực dọc sông thế nào? | Góc càng rộng thì hợp lực dọc sông càng nhỏ, phần lực còn lại triệt tiêu nhau. Nên dùng dây dài để góc hẹp lại.
> Chỉ phần nào của mỗi lực kéo thuyền đi dọc sông? | Phần ấy là F·cos của góc nào? Góc rộng ra thì cos tăng hay giảm? | Phần kéo ngang của hai người đi đâu?
* Góc rộng làm hợp lực dọc sông nhỏ đi, nên giữ góc hẹp
. Góc rộng làm hợp lực dọc sông lớn hơn, nên đứng xa ra
. Góc không ảnh hưởng, chỉ sức kéo của mỗi người quan trọng
! Hai lực 5 N và 12 N vuông góc với nhau. Độ lớn hợp lực và góc của nó so với lực 12 N khoảng bao nhiêu? | Dùng định lí Pythagore, rồi dùng tan. | √(5² + 12²) = 13 N. tan góc = 5/12 nên góc khoảng 22,6°, nghiêng về phía lực lớn.
> Vẽ hai lực vuông góc: hợp lực là cạnh nào của tam giác vuông? | Tính độ lớn bằng Pythagore. | tan của góc so với lực 12 N bằng cạnh đối chia cạnh kề: cạnh nào là 5, cạnh nào là 12?
* 13 N, khoảng 23°
. 17 N, khoảng 45°
. 13 N, khoảng 67°
. 7 N, khoảng 23°

# DRAWN_SUM
@ Vật lí 10 · Tổng hợp và phân tích lực; Toán 10 · Tọa độ của vectơ
? Fₓ = ΣFᵢcos αᵢ, Fᵧ = ΣFᵢsin αᵢ, F = √(Fₓ² + Fᵧ²). Lực cùng phương thì cộng đại số. So một kết quả với 0 phải đặt cạnh sai số của phép đo.
= Cộng nhiều lực bằng cách phân tích theo hai phương vuông góc. | Tách từng lực thành phần ngang và phần đứng, nhớ ghi dấu.
+ Lực 10 N nghiêng 60° so với phương ngang có thành phần ngang 5 N | 10 × cos 60°
- Có thể cộng trực tiếp độ lớn các lực rồi chia theo góc | Phải cộng theo từng phương
+ Thứ tự cộng các lực không ảnh hưởng kết quả | Phép cộng vectơ có tính giao hoán
- Các mũi tên nối đuôi nhau khép kín thì hợp lực rất lớn | Khép kín thì hợp lực bằng 0
~ Tính hợp lực bằng máy được phần ngang 0,02 N và phần đứng −0,01 N trong khi các lực cỡ 50 N. An kết luận hệ mất cân bằng. Nên đánh giá thế nào? | So 0,02 với sai số của lực kế. | Chênh lệch nhỏ hơn nhiều so với sai số đo, nên trong phạm vi sai số hệ cân bằng.
> Lực kế có sai số cỡ bao nhiêu niutơn khi đo các lực 50 N? | 0,02 N lớn hay nhỏ so với sai số ấy? | Phép đo thật có bao giờ cho tổng đúng bằng 0 không?
* Trong phạm vi sai số đo thì hệ đang cân bằng
. Khác 0 dù rất nhỏ thì hệ chắc chắn không cân bằng
. Phải nhân kết quả với 100 rồi mới kết luận được
! Ba lực trong một mặt phẳng: 10 N sang phải, 6 N lên trên, 2 N sang trái. Độ lớn hợp lực là bao nhiêu? | Gộp hai lực cùng phương trước. | Ngang 8 N, đứng 6 N, hợp lực 10 N.
> Theo phương ngang: 10 N sang phải và 2 N sang trái gộp lại còn bao nhiêu? | Theo phương đứng còn bao nhiêu? | Hai thành phần vuông góc ghép lại bằng công thức nào?
* 10 N
. 18 N
. 14 N
. 12 N

# DRAWN_STRINGS
@ Vật lí 10 · Cân bằng của vật chịu các lực đồng quy
? Vật đứng yên thì hợp lực của hai lực căng và trọng lực bằng 0. Tách theo hai phương: phương ngang, hai thành phần của lực căng triệt tiêu nhau; phương thẳng đứng, hai dây đối xứng cho 2T·sin α = P. Trong đó T là lực căng mỗi dây, P là trọng lượng của vật, α là góc giữa mỗi dây và phương ngang.
= Một vật treo bằng hai sợi dây. | Phần thẳng đứng của các lực căng phải cộng lại bằng trọng lượng.
+ Hai dây đối xứng thì lực căng bằng nhau | Phần ngang của chúng phải triệt tiêu nhau
- Hai dây thì mỗi dây luôn chịu đúng nửa trọng lượng | Chỉ đúng khi hai dây thẳng đứng
+ Dây càng gần nằm ngang thì lực căng càng lớn | Phần thẳng đứng của mỗi lực căng nhỏ đi
- Có thể kéo dây căng nằm ngang tuyệt đối khi có vật treo ở giữa | Khi ấy không còn thành phần nào đỡ trọng lượng
~ Treo bức tranh nặng bằng một sợi dây vắt qua đinh. Để “gọn”, Lan cắt dây ngắn sát mép trên tranh. Vì sao dây dễ đứt hơn? | Dây ngắn thì góc của dây so với phương ngang thế nào? | Dây ngắn gần nằm ngang nên lực căng tăng lên rất nhiều so với trọng lượng tranh. Dây dài hơn thì an toàn hơn.
> Vẽ hai trường hợp dây dài và dây ngắn cùng treo một bức tranh: góc với phương ngang khác nhau thế nào? | 2T·sin α = P: α nhỏ đi thì sin α thế nào? | P giữ nguyên, vậy T phải thay đổi ra sao?
* Dây gần nằm ngang hơn nên lực căng tăng mạnh
. Dây ngắn thì vật liệu của dây trở nên yếu hơn
. Dây ngắn làm trọng lượng của tranh tăng lên
! Vật nặng 100 N treo bằng hai dây đối xứng, mỗi dây hợp với phương ngang góc 30°. Lực căng mỗi dây là bao nhiêu? | 2T·sin 30° bằng gì? | 2T × 0,5 = 100 nên T = 100 N, mỗi dây chịu lực bằng cả trọng lượng vật.
> Theo phương đứng, mỗi dây đỡ được phần nào của lực căng? | Viết phương trình cân bằng cho cả hai dây. | sin 30° bằng bao nhiêu? Rút T.
* 100 N
. 50 N
. 57,7 N
. 200 N

# DRAWN_FIELD
@ Vật lí 11 · Điện trường, nguyên lí chồng chất
? E = k|Q|/r². Nhiều điện tích thì cộng vectơ. Trong vật dẫn cân bằng, điện tích nằm ở mặt ngoài. Không khí bị ion hóa khi điện trường đủ mạnh.
= Điện trường do vài điện tích điểm gây ra tại điểm M. | Vẽ mũi tên của từng điện tích: ra xa điện tích dương, lại gần điện tích âm.
+ Điện trường tại M là tổng vectơ của các điện trường thành phần | Nguyên lí chồng chất
- Điện tích thử lớn gấp đôi thì cường độ điện trường tại M gấp đôi | Lực gấp đôi còn cường độ điện trường không đổi
+ Hai điện tích bằng nhau, cùng dấu thì điện trường ở trung điểm bằng 0 | Hai vectơ ngược chiều, bằng nhau
- Hai điện tích trái dấu bằng nhau về độ lớn thì điện trường ở trung điểm bằng 0 | Hai vectơ cùng chiều nên cộng lại
~ Trời giông, ngồi trong ô tô vỏ kim loại an toàn hơn đứng dưới gốc cây. Một bạn giải thích “nhờ lốp cao su cách điện”. Giải thích nào đúng hơn? | Sét đã xuyên qua hàng km không khí cách điện, vài cm cao su có đáng kể không? | Vỏ kim loại dẫn dòng điện chạy ở mặt ngoài, điện trường bên trong gần bằng 0. Lốp cao su không chặn được sét.
> Lớp cao su vài cm so với khoảng không khí từ đám mây xuống đất: cái nào cách điện dày hơn? | Điện tích trên vỏ kim loại phân bố ở mặt trong hay mặt ngoài? | Vậy dòng sét sẽ đi theo đường nào quanh người ngồi trong xe?
* Vỏ kim loại dẫn điện ở mặt ngoài, bên trong điện trường gần bằng 0
. Lốp cao su cách điện nên sét không bao giờ đánh trúng ô tô
. Ô tô thấp hơn cây nên sét không thể phóng tới được
! Điện tích điểm Q gây ra cường độ điện trường 900 V/m tại điểm cách nó 10 cm. Tại điểm cách 30 cm, cường độ điện trường là bao nhiêu? | Khoảng cách gấp ba thì chia cho mấy? | Tỉ lệ nghịch với bình phương khoảng cách: 900 : 9 = 100 V/m.
> E tỉ lệ thế nào với khoảng cách r? | r tăng mấy lần từ 10 cm lên 30 cm? | Bình phương số lần ấy rồi chia.
* 100 V/m
. 300 V/m
. 2700 V/m
. 90 V/m

# DRAWN_GALVANIC
@ Hóa học 12 · Pin điện hóa
? Pin cần hai điện cực có thế khác nhau nhúng trong dung dịch điện li. E°(pin) = E°(cực dương) − E°(cực âm); kim loại có thế thấp hơn là cực âm và bị oxi hóa.
= Pin điện hóa ghép từ hai kim loại khác nhau. | So thế điện cực chuẩn: giá trị nhỏ hơn thì là cực âm.
+ Kim loại có tính khử mạnh hơn đóng vai trò cực âm | Nó nhường electron, bị ăn mòn
- Hai thanh cùng một kim loại nhúng cùng một dung dịch vẫn cho dòng điện | Không có chênh lệch thế nên không có dòng
+ Khối lượng cực âm giảm dần khi pin hoạt động | Kim loại tan thành ion
- Pin hết điện vì electron trong pin đã dùng hết | Vì chất phản ứng cạn dần, hệ tiến tới cân bằng
~ Cắm đinh kẽm và dây đồng vào quả chanh thì đèn LED nhỏ sáng khi nối vài quả. Hà nói “trong chanh có điện”. Thử cách nào để kiểm tra? | Nếu điện có sẵn trong chanh thì hai thanh đồng có làm đèn sáng không? | Thay bằng hai thanh đồng: đèn không sáng. Năng lượng đến từ phản ứng của kẽm; nước chanh chỉ là dung dịch điện li.
> Giả thuyết “điện có sẵn trong chanh” dự đoán gì khi thay cả hai thanh bằng cùng một kim loại? | Giả thuyết “hai kim loại khác nhau tạo ra điện” dự đoán gì? | Phép thử nào làm hai dự đoán ấy trái ngược?
* Cắm hai thanh cùng bằng đồng xem đèn có sáng không
. Cắm hai thanh vào quả chanh to hơn xem có sáng hơn
. Bổ quả chanh ra tìm xem điện nằm ở phần nào
! Cho thế điện cực chuẩn Mg²⁺/Mg −2,37 V; Fe²⁺/Fe −0,44 V; Ni²⁺/Ni −0,26 V. Pin Mg – Ni có suất điện động chuẩn bao nhiêu và kim loại nào tan? | Lấy giá trị lớn trừ giá trị nhỏ; cực âm là bên nào? | −0,26 − (−2,37) = 2,11 V, Mg là cực âm nên tan.
> Kim loại nào có thế thấp hơn trong cặp Mg và Ni? Nó là cực dương hay cực âm? | E°(pin) = E°(cực dương) − E°(cực âm): thay số, chú ý dấu trừ của số âm. | Ở cực âm xảy ra sự oxi hóa hay sự khử? Thanh nào mòn đi?
* 2,11 V, Mg tan
. 2,11 V, Ni tan
. 2,63 V, Mg tan
. 1,93 V, Mg tan

# DRAWN_LEWIS DRAWN_MOLE
@ Hóa học 10 · Liên kết cộng hóa trị, công thức Lewis
? Tổng electron hóa trị chia thành các cặp chung và cặp riêng. Quy tắc octet: C, N, O thường có 8 electron quanh nguyên tử (H có 2). Thiếu thì chuyển cặp riêng thành liên kết đôi, liên kết ba.
= Công thức Lewis và hình dạng phân tử. | Cộng số electron hóa trị, chia thành cặp dùng chung và cặp riêng.
+ Trong phân tử H₂O, oxygen còn hai cặp electron riêng | 8 electron hóa trị gồm 2 cặp chung, 2 cặp riêng
- Mỗi gạch nối trong công thức Lewis biểu diễn một electron | Mỗi gạch là một cặp electron dùng chung
+ Trong phân tử NH₃, cặp electron dùng chung lệch về phía nitrogen | Nitrogen có độ âm điện lớn hơn hydrogen
- Trong mọi phân tử, mỗi nguyên tử đều có đúng 8 electron ngoài cùng | Hydrogen chỉ cần 2, và có ngoại lệ như BF₃
~ Viết CO₂ thành O–C–O chỉ với liên kết đơn, Minh nói “ba nguyên tử đã nối nhau là đủ”. Kiểm tra gì để thấy chưa ổn? | Đếm electron quanh carbon: đủ 8 chưa? | Quanh carbon chỉ có 4 electron. Phải dùng hai liên kết đôi O=C=O thì cả ba nguyên tử mới đủ octet với 16 electron hóa trị.
> Quanh carbon trong O–C–O có mấy electron? | Tổng electron hóa trị của CO₂ là bao nhiêu, đã xếp hết chưa? | Muốn carbon đủ octet mà không thêm electron thì phải chuyển những cặp nào thành cặp chung?
* Số electron quanh carbon chưa đủ 8
. Số nguyên tử oxygen chưa đủ 3
. Tổng điện tích của phân tử chưa đủ 2
! Phân tử HCN có bao nhiêu cặp electron dùng chung và bao nhiêu cặp electron riêng? | Mỗi nguyên tử góp bao nhiêu electron hóa trị? Xếp chúng thế nào để cả C và N đều đủ octet? | H–C≡N: 1 + 3 = 4 cặp dùng chung, còn 2 electron là 1 cặp riêng trên nitrogen.
> Cộng electron hóa trị của H, C, N rồi chia thành cặp. | H chỉ tạo mấy liên kết? Carbon cần mấy liên kết để đủ octet? | Xếp xong còn lại mấy cặp, chúng nằm trên nguyên tử nào?
* 4 cặp chung, 1 cặp riêng
. 3 cặp chung, 2 cặp riêng
. 2 cặp chung, 3 cặp riêng
. 5 cặp chung, 0 cặp riêng

# DRAWN_LINKAGE3
@ Sinh học 12 · Bản đồ di truyền (phép lai ba gene là phần nâng cao)
? Bản đồ di truyền ghi thứ tự và khoảng cách giữa các gene trên một nhiễm sắc thể; 1 cM ứng với tần số hoán vị 1%. Nâng cao: với ba gene, lớp đông nhất là giao tử liên kết, lớp ít nhất là trao đổi chéo kép.
= Ba gene cùng nằm trên một nhiễm sắc thể được xếp theo khoảng cách trên bản đồ di truyền. | Hai gene càng xa nhau thì càng dễ bị tách bởi trao đổi chéo.
+ Hai gene cách nhau càng xa thì tần số hoán vị giữa chúng càng lớn | Đoạn giữa càng dài, càng nhiều chỗ có thể bắt chéo
- Một centimorgan là đơn vị đo chiều dài thật của phân tử DNA | cM là đơn vị tính theo tần số hoán vị, không phải độ dài đo bằng thước
+ Trong phép lai phân tích ba gene, hai lớp kiểu hình đông nhất mang giao tử liên kết | Phần lớn tế bào không trao đổi chéo ở cả hai đoạn
- Trao đổi chéo kép làm gene ở đầu mút đổi chỗ so với hai gene kia | Trao đổi ở cả hai đoạn chỉ làm gene nằm giữa đổi chỗ
~ Bản đồ cho A cách B 8 cM, B cách D 12 cM. Lan nói “A cách D chắc chắn là 4 cM”. Cần biết thêm gì? | B nằm giữa A và D thì A cách D tính thế nào? A nằm giữa thì sao? | Phải biết trật tự: B ở giữa thì A cách D 20 cM, chỉ khi D nằm giữa A và B hoặc A nằm giữa mới ra kết quả khác.
> Ba gene xếp trên một đường thẳng có mấy cách chọn gene đứng giữa? | Với mỗi cách, khoảng cách giữa hai gene đầu mút được cộng hay trừ? | Số liệu nào của đề giúp loại bớt cách xếp?
* Phải biết gene nào nằm giữa thì mới cộng trừ được
. Lúc nào cũng lấy hiệu hai khoảng cách
. Không bao giờ tính được từ hai khoảng cách
! Trên bản đồ, ba gene theo trật tự A – B – D với AB = 10 cM, BD = 20 cM, không có nhiễu. Tỉ lệ giao tử do trao đổi chéo kép (cả hai loại) là bao nhiêu? | Hai chỗ bắt chéo độc lập thì xác suất cùng xảy ra tính thế nào? | 0,1 × 0,2 = 0,02, tức 2%, chia cho hai loại đối nhau.
> Mỗi đoạn trao đổi chéo với tần số bao nhiêu? | Hai việc độc lập cùng xảy ra thì nhân hay cộng? | Kết quả đó chia đều cho mấy loại giao tử?
* 2%
. 30%
. 10%
. 1%

# DRAWN_CROSS
@ Sinh học 12 · Thí nghiệm của Mendel
? Lai phân tích Aa × aa cho 1/2 mỗi loại; n con độc lập thì xác suất nhân lên n lần. Nhóm máu: Iᴬ, Iᴮ đồng trội; i lặn (có sách viết Iᴼ); nhóm O chỉ có một kiểu gene.
= Sơ đồ lai vẽ bằng bảng ô vuông. | Viết giao tử của từng bên trước, rồi mới điền ô.
+ Cơ thể Aa giảm phân tạo hai loại giao tử với tỉ lệ bằng nhau | Một nửa A, một nửa a
- Lai AA với aa thì đời con có tỉ lệ 3 trội : 1 lặn | Toàn bộ là Aa, kiểu hình trội
+ Lai phân tích cho biết cá thể trội là đồng hợp hay dị hợp | Nếu có con lặn thì cá thể đó dị hợp
- Bảng ô vuông cho biết chính xác đứa con thứ mấy mang kiểu gene nào | Bảng chỉ cho xác suất
~ Cây hoa đỏ lai phân tích được 6 cây con đều hoa đỏ. Hà kết luận chắc chắn cây đỏ thuần chủng. Chắc tới mức nào? | Nếu cây ấy là Aa thì xác suất cả 6 con đều đỏ là bao nhiêu? | Nếu là Aa thì xác suất cả 6 con đều đỏ chỉ là (1/2)⁶ = 1/64, khoảng 1,6%: khó xảy ra nhưng không phải không thể. Vậy rất có thể thuần chủng, thêm cây con thì chắc hơn.
> Nếu cây ấy là AA thì đời con thế nào? Nếu là Aa thì mỗi con có xác suất hoa đỏ bao nhiêu? | Sáu con độc lập cùng đỏ thì xác suất là (1/2) lũy thừa mấy? | Số ấy có bằng 0 không? Muốn chắc hơn nữa thì làm gì?
* Khá chắc, vì cây dị hợp vẫn cho được kết quả này, dù hiếm
. Tuyệt đối chắc chắn, vì không có cây con nào hoa trắng
. Không thể kết luận gì, vì lai phân tích luôn cho 1 : 1
! Bố nhóm máu A, mẹ nhóm máu B sinh con đầu nhóm máu O. Xác suất con thứ hai có nhóm máu AB là bao nhiêu? | Con nhóm O cho biết kiểu gene của bố mẹ là gì? | Bố Iᴬi, mẹ Iᴮi. Đời con: 1/4 AB, 1/4 A, 1/4 B, 1/4 O. Vậy 1/4.
> Con nhóm O có kiểu gene gì, nhận allele nào từ mỗi người? | Vậy kiểu gene của bố và của mẹ là gì? | Lập bảng bốn ô: ô nào cho nhóm AB?
* 1/4
. 1/2
. 0
. 3/4

# DRAWN_LINKAGE
@ Sinh học 12 · Liên kết gene và hoán vị gene
? Giao tử liên kết mỗi loại (1 − f)/2, giao tử hoán vị mỗi loại f/2, f không quá 50%. Ruồi giấm đực không trao đổi chéo. Lai phân tích: tỉ lệ kiểu hình đời con đúng bằng tỉ lệ giao tử của cơ thể dị hợp.
= Cặp nhiễm sắc thể tương đồng mang hai gene, có hoặc không có chỗ bắt chéo. | Xem hai allele nào đang nằm chung trên một nhiễm sắc thể trước khi viết giao tử.
+ Cơ thể AB/ab không trao đổi chéo chỉ cho hai loại giao tử | Hai gene đi cùng nhiễm sắc thể: AB và ab
- Cơ thể Ab/aB cho giao tử liên kết là AB và ab | Liên kết giữ nguyên cách xếp: Ab và aB
+ Ruồi giấm đực dị hợp hai cặp gene liên kết chỉ cho giao tử liên kết | Ruồi giấm đực không trao đổi chéo
- Tần số hoán vị gene càng lớn khi hai gene nằm càng gần nhau | Càng xa nhau càng dễ có chỗ bắt chéo ở giữa
~ Lai phân tích một cây dị hợp hai cặp gene, đời con có bốn kiểu hình nhưng hai kiểu rất đông, hai kiểu rất ít. Nam nói “hai gene phân li độc lập, chỉ là do may rủi”. Lập luận nào đúng hơn? | Phân li độc lập thì bốn loại giao tử phải xấp xỉ nhau thế nào? | Hai gene cùng nằm trên một nhiễm sắc thể và có hoán vị: hai lớp đông là giao tử liên kết, hai lớp ít là giao tử hoán vị. Phân li độc lập thì bốn lớp phải gần bằng nhau.
> Cây đồng hợp lặn góp allele gì vào đời con? | Vậy kiểu hình đời con phản ánh giao tử của bên nào? | Bốn loại giao tử chênh nhau nhiều và đi thành từng cặp nói lên điều gì?
* Hai gene liên kết có hoán vị, lớp đông là giao tử liên kết
. Hai gene phân li độc lập, lệch là do số con thu được còn ít
. Hai gene liên kết hoàn toàn, lớp ít là do đột biến mới sinh
! Cơ thể Ab/aB giảm phân có hoán vị gene với tần số 30%. Tỉ lệ giao tử AB là bao nhiêu? | Với dị hợp chéo, AB thuộc loại liên kết hay hoán vị? | AB là giao tử hoán vị, mỗi loại hoán vị chiếm f/2 = 15%.
> Hai nhiễm sắc thể của cơ thể này mang những allele nào? | Giao tử AB có giống nhiễm sắc thể nào trong hai cái đó không? | Loại hoán vị chia đều tần số f cho mấy loại giao tử?
* 15%
. 35%
. 30%
. 25%

# DRAWN_CIRCULATION
@ Sinh học 11 · Vận chuyển các chất trong cơ thể động vật
? Máu chảy từ nơi áp lực cao sang nơi áp lực thấp; tâm thất trái đẩy máu đi khắp cơ thể, tâm thất phải chỉ lên phổi. Qua mao mạch, áp lực máu giảm mạnh. Động vật hằng nhiệt cần nhiều oxygen hơn.
= Sơ đồ hai vòng tuần hoàn ở người. | Bắt đầu từ một ngăn tim và đi theo mũi tên cho tới khi quay về chỗ cũ.
+ Máu từ phổi về tim đổ vào tâm nhĩ trái | Máu này giàu oxygen
- Máu trong tĩnh mạch phổi nghèo oxygen | Tĩnh mạch phổi chở máu giàu oxygen
+ Vòng tuần hoàn lớn dài hơn và cần áp lực cao hơn vòng nhỏ | Do tâm thất trái đẩy
- Mỗi giọt máu chỉ đi qua tim một lần trong một vòng đầy đủ | Nó qua tim hai lần: nửa phải rồi nửa trái
~ Cá có một vòng tuần hoàn, tim hai ngăn, vẫn sống khỏe. Nam hỏi: “Vậy hai vòng của người là thừa?” Lập luận theo nhu cầu năng lượng thế nào? | Máu qua mao mạch thì áp lực thế nào? Người có thân nhiệt ổn định cần nhiều hay ít oxygen? | Hai vòng giúp máu sau khi qua phổi được bơm lại với áp lực cao, cung cấp oxygen nhanh cho động vật hằng nhiệt. Cá là động vật biến nhiệt, được nước nâng đỡ nên cần ít hơn.
> Máu qua mao mạch phổi hoặc mang xong thì áp lực còn cao không? | Ở cá máu đi tiếp thẳng tới cơ thể, ở người máu đi đâu trước? | Người giữ thân nhiệt ổn định và hoạt động nhiều cần oxygen đến nhanh hay chậm?
* Máu được bơm lại sau khi qua phổi nên đi nhanh, hợp nhu cầu cao
. Vòng thứ hai chỉ để dự phòng khi vòng thứ nhất bị tắc nghẽn
. Người có nhiều máu hơn cá nên phải chia làm hai vòng cho đủ
! Trẻ sinh ra có lỗ thông giữa hai tâm thất. Phần lớn máu qua lỗ sẽ chảy theo chiều nào lúc đầu, và hậu quả là gì? | Bên nào có áp lực lớn hơn khi co? | Tâm thất trái áp lực cao hơn nên máu chảy sang phải, phổi nhận quá nhiều máu còn cơ thể nhận ít đi, tim phải làm việc nhiều hơn.
> Tâm thất nào đẩy máu đi xa hơn, thành dày hơn? | Có lỗ thông thì máu chảy từ bên áp lực nào sang bên áp lực nào? | Phần máu thêm ấy rồi đi tới cơ quan nào?
* Từ trái sang phải, phổi nhận quá nhiều máu
. Từ phải sang trái, phổi nhận quá nhiều máu
. Từ trái sang phải, cơ thể nhận quá nhiều máu
. Không chảy vì hai bên áp lực bằng nhau

# DRAWN_CHAIN
@ Sinh học 12 · Hệ sinh thái, chuỗi thức ăn
? Hiệu suất sinh thái = năng lượng bậc sau/năng lượng bậc liền trước × 100%. Sinh vật sản xuất là bậc dinh dưỡng 1. Mỗi lần chuyển bậc, phần lớn năng lượng mất qua hô hấp, chất thải.
= Một chuỗi thức ăn vẽ bằng các mũi tên. | Mũi tên chỉ từ con bị ăn sang con ăn. Mỗi mắt xích là bậc nào?
+ Sinh vật đứng đầu chuỗi thường là sinh vật sản xuất | Chúng đưa năng lượng ánh sáng vào hệ
- Mũi tên trong chuỗi chỉ từ con ăn sang con bị ăn | Mũi tên chỉ chiều năng lượng: từ con bị ăn sang con ăn
+ Có chuỗi thức ăn bắt đầu từ mùn bã hữu cơ | Ví dụ mùn → giun đất → gà
- Bậc dinh dưỡng cao nhất nhận được nhiều năng lượng nhất | Nhận được ít nhất
~ “Muốn nuôi được nhiều người hơn trên cùng diện tích thì nên ăn nhiều thịt bò cho bổ.” Dòng năng lượng nói gì? | Từ ngô sang bò rồi sang người mất mấy lần chuyển bậc? | Mỗi lần chuyển mất khoảng 90% năng lượng. Ăn trực tiếp thực vật thì cùng diện tích nuôi được nhiều người hơn, dù thịt vẫn cho protein và vi chất quý.
> Cùng một ruộng ngô: người ăn ngô trực tiếp thì mất mấy lần chuyển bậc? Ăn thịt bò nuôi bằng ngô thì mấy lần? | Mỗi lần chuyển bậc giữ lại khoảng mấy phần năng lượng? | Vậy cách ăn nào nuôi được nhiều người hơn trên cùng diện tích?
* Ăn thực vật bớt một bậc nên cùng diện tích nuôi nhiều người hơn
. Ăn thịt bò bớt một bậc nên cùng diện tích nuôi nhiều người hơn
. Hai cách như nhau vì năng lượng trong tự nhiên được bảo toàn
! Trong chuỗi thực vật → sâu → chim sâu → diều hâu, năng lượng tích lũy lần lượt là 12 000; 1200; 90; 9 (kcal/m²). Hiệu suất sinh thái giữa bậc 3 và bậc 2 là bao nhiêu? | Lấy bậc sau chia cho bậc nào? Bậc 3 là loài nào? | Chim sâu chia sâu: 90 : 1200 = 7,5%.
> Đánh số bậc dinh dưỡng, bắt đầu từ thực vật là bậc 1. | Năng lượng của bậc 2 và bậc 3 là bao nhiêu? | Lấy bậc sau chia cho bậc liền trước rồi đổi ra phần trăm.
* 7,5%
. 10%
. 0,75%
. 13,3%

# DRAWN_WEB
@ Sinh học 12 · Quần xã sinh vật, lưới thức ăn
? Mũi tên đi từ loài bị ăn sang loài ăn. Một loài thay đổi thì tác động lan tới cả con mồi, kẻ thù và các loài cạnh tranh của nó.
= Một lưới thức ăn gồm nhiều loài. | Che một loài đi rồi lần theo mọi mũi tên nối với nó.
+ Quần xã càng đa dạng thì lưới thức ăn thường càng ổn định | Loài mất đi có loài khác thay phần nào
- Mỗi loài chỉ thuộc một bậc dinh dưỡng duy nhất | Loài ăn tạp có thể thuộc nhiều bậc
+ Loài chủ chốt có thể ít cá thể nhưng ảnh hưởng rất lớn | Ví dụ rái cá biển kiểm soát cầu gai
- Mất một loài thực vật chỉ ảnh hưởng tới loài ăn trực tiếp nó | Ảnh hưởng lan tới các bậc trên
~ Để cứu một loài chim quý, có người đề nghị diệt hết rắn ăn trứng chim. Lưới thức ăn gợi ý phải kiểm tra điều gì trước? | Rắn còn ăn những con gì khác, và những con ấy có ăn trứng không? | Rắn cũng ăn chuột. Hết rắn, chuột tăng và có thể ăn trứng chim nhiều hơn. Phải xem mọi mối liên hệ của rắn trước khi can thiệp.
> Vẽ mọi mũi tên đi vào rắn: rắn ăn những loài nào? | Trong các loài ấy, loài nào cũng ăn trứng hoặc tranh thức ăn với chim? | Diệt rắn thì số lượng những loài đó thay đổi thế nào, trứng chim an toàn hơn hay kém đi?
* Rắn còn kìm hãm loài nào khác cũng ăn trứng chim
. Rắn có màu sắc gì và dài bao nhiêu khi trưởng thành
. Chim quý ấy có bao nhiêu tên gọi ở các vùng khác nhau
! Trong lưới: cỏ → thỏ → cáo; cỏ → chuột → cáo; chuột → rắn. Một dịch bệnh giết gần hết thỏ. Ngay sau đó, loài nào chịu áp lực tăng lên trực tiếp? | Cáo mất một nguồn thức ăn thì sẽ bắt con gì nhiều hơn? | Cáo chuyển sang ăn nhiều chuột hơn nên chuột bị săn nhiều hơn, rồi rắn cũng thiếu thức ăn.
> Cáo ăn những loài nào trong lưới? | Mất thỏ thì cáo phải lấy thức ăn từ đâu? | Phân biệt tác động đến ngay với tác động đến sau, chẳng hạn cỏ mọc tốt hơn.
* Chuột
. Cỏ
. Thỏ
. Không loài nào

# DRAWN_STEPS
@ Hóa học 12 · Chuyên đề 12.1 · Cơ chế phản ứng; Hóa học 10 · Tốc độ phản ứng
? Giai đoạn có năng lượng hoạt hóa lớn nhất là giai đoạn chậm và quyết định tốc độ chung. Nồng độ của chất tham gia giai đoạn ấy mới có mặt trong biểu thức tốc độ.
= Phản ứng xảy ra qua nhiều giai đoạn, vẽ thành đường năng lượng nhiều đỉnh. | Tìm chỗ phải leo cao nhất từ mức ngay trước nó.
+ Giai đoạn có năng lượng hoạt hóa lớn nhất thường quyết định tốc độ chung | Đó là giai đoạn chậm nhất
- Chỗ trũng giữa hai đỉnh là trạng thái chuyển tiếp | Chỗ trũng là tiểu phân trung gian; đỉnh mới là trạng thái chuyển tiếp
+ Biến thiên enthalpy chung chỉ phụ thuộc mức đầu và mức cuối | Không phụ thuộc số giai đoạn
- Xúc tác tốt phải hạ thấp tất cả các đỉnh như nhau | Hạ được đỉnh quyết định tốc độ là đủ hiệu quả
~ Bếp ăn có ba khâu: rửa rau 2 phút, nấu 15 phút, bày đĩa 1 phút mỗi suất. Chủ quán thuê thêm người rửa rau mà vẫn chậm. So sánh này giúp hiểu gì về phản ứng nhiều giai đoạn? | Khâu nào làm cả dây chuyền phải chờ? | Tốc độ chung do khâu chậm nhất quyết định. Tăng tốc khâu nhanh gần như vô ích, giống như phản ứng phải tác động vào giai đoạn chậm.
> Trong một giờ, mỗi khâu làm được bao nhiêu suất? | Khâu nào quyết định số suất ra khỏi bếp? | Trong phản ứng nhiều giai đoạn, khâu ấy ứng với giai đoạn có đặc điểm gì trên giản đồ năng lượng?
* Chỉ cải thiện giai đoạn chậm nhất thì cả quá trình mới nhanh lên
. Cải thiện giai đoạn đầu tiên thì cả quá trình luôn nhanh lên
. Cải thiện giai đoạn nào thì tốc độ chung cũng tăng như nhau
! Phản ứng hai giai đoạn: giai đoạn 1 có năng lượng hoạt hóa 90 kJ/mol, giai đoạn 2 là 30 kJ/mol. Chất B chỉ tham gia giai đoạn 2. Tăng gấp đôi nồng độ B thì tốc độ chung thay đổi thế nào? | B có mặt trong giai đoạn quyết định tốc độ không? | Giai đoạn 1 chậm và quyết định tốc độ, không có B, nên tốc độ chung hầu như không đổi. Đây là dấu hiệu nhận ra cơ chế SN1.
> So hai đỉnh năng lượng: giai đoạn nào khó vượt hơn, vậy giai đoạn nào chậm? | Tốc độ chung do giai đoạn nào quyết định? | B có mặt trong giai đoạn đó không?
* Hầu như không đổi
. Tăng gấp đôi
. Tăng gấp bốn
. Giảm một nửa

# DRAWN_POLYGENE
@ Sinh học 12 · Tương tác gene cộng gộp
? Khi nhiều gene tương tác cộng gộp, mỗi allele trội góp một phần như nhau vào kiểu hình. Vì thế đời con có nhiều bậc kiểu hình liên tục.
= Một dãy cây con xếp theo số allele trội, trên mỗi cây có cột đếm số lượng. | Kiểu hình phụ thuộc số allele trội chứ không phụ thuộc allele đó thuộc gene nào.
+ Hai cây có cùng số allele trội thì cao như nhau dù kiểu gene khác nhau | Mỗi allele trội góp một phần như nhau, bất kể thuộc cặp gene nào
- Khi bố mẹ dị hợp mọi cặp gene thì các bậc kiểu hình ở đời con đông như nhau | Bậc giữa có nhiều cách gom allele nhất nên đông nhất
+ Càng nhiều gene cùng quy định thì tính trạng càng có nhiều bậc | Số bậc bằng hai lần số cặp gene cộng một
- Tính trạng cộng gộp chỉ có hai kiểu hình trội và lặn | Kiểu hình thay đổi dần theo số allele trội
~ Hai cây cao trung bình lai với nhau cho cả cây rất thấp và rất cao. Bình nói "chắc là có đột biến". Em giải thích thế nào? | Hai cây trung bình có thể mang những allele nào? | Hai cây dị hợp nhiều cặp gene, đời con gom được rất ít hoặc rất nhiều allele trội.
> Cây cao trung bình có thể có những kiểu gene nào? | Giao tử nhiều allele trội nhất của mỗi cây là gì? | Hai giao tử ấy gặp nhau thì con cao hay thấp?
* Bố mẹ dị hợp nên có con gom được nhiều hoặc rất ít allele trội
. Đột biến xảy ra ở cả hai cây bố mẹ
. Cây con cao hơn chỉ vì được tưới nhiều nước
! Chiều cao do 2 cặp gene cộng gộp, mỗi allele trội làm cây cao thêm 10 cm, cây thấp nhất cao 80 cm. Lai hai cây dị hợp cả hai cặp gene thì phần cây con cao 100 cm là bao nhiêu? | 100 cm ứng với mấy allele trội? Có mấy cách gom? | Cao 100 cm là có 2 allele trội trong 4 chỗ: 6 cách trong 16 cách, tức 6/16.
> 100 cm hơn mức thấp nhất mấy phần? | Có mấy chỗ có thể chứa allele trội ở cây con? | Có bao nhiêu cách chọn chỗ cho chừng ấy allele trội?
* 6/16
. 4/16
. 1/16
. 9/16

# DRAWN_PAIRS
@ Sinh học 12 · Quy luật phân li độc lập
? Các cặp gene nằm trên các cặp nhiễm sắc thể khác nhau phân li độc lập. Vì vậy tính từng cặp rồi nhân các kết quả với nhau.
= Mỗi cặp gene có một khung lai riêng, thanh bên dưới ngắn dần khi xét thêm từng cặp. | Phần đúng kiểu ở mọi cặp bằng tích các phần của từng cặp.
+ Số loại kiểu gene ở đời con bằng tích số loại kiểu gene của từng cặp | Mỗi loại ở cặp này ghép được với mọi loại ở cặp kia
- Muốn tìm tỉ lệ con mang nhiều tính trạng thì cộng tỉ lệ của từng tính trạng | Các tính trạng phải xảy ra cùng lúc nên phải nhân
+ Cách nhân từng cặp chỉ đúng khi các gene nằm trên các cặp nhiễm sắc thể khác nhau | Gene liên kết không phân li độc lập
- Một cặp gene AA × aa làm số loại kiểu gene ở đời con tăng gấp ba | Cặp này chỉ cho một loại là Aa
~ Lai AaBb × Aabb, An tính cây A-B- chiếm 3/4 + 1/2. Kết quả ấy có gì vô lí? | Một phần của đời con có thể lớn hơn cả đời con không? | Tổng vượt quá 1; phải nhân 3/4 × 1/2.
> Tỉ lệ lớn nhất có thể có là bao nhiêu? | Cây A-B- phải thỏa mãn một hay cả hai điều kiện? | Hai điều kiện độc lập cùng xảy ra thì cộng hay nhân?
* Kết quả lớn hơn 1, vì hai điều kiện cùng xảy ra phải nhân
. Không có gì vô lí
. Phải lấy hiệu hai tỉ lệ thay cho tổng
! Phép lai AaBbDd × AabbDd cho đời con có bao nhiêu loại kiểu gene? | Đếm số loại kiểu gene ở từng cặp trước. | Cặp A có 3 loại, cặp B có 2 loại, cặp D có 3 loại: 3 × 2 × 3 = 18.
> Aa × Aa cho mấy loại kiểu gene? | Bb × bb cho mấy loại kiểu gene? | Ghép các cặp lại thì cộng hay nhân số loại?
* 18
. 27
. 8
. 12

# DRAWN_GAMETE
@ Sinh học 12 · Giảm phân và sự hình thành giao tử
? Cơ thể có n cặp gene dị hợp phân li độc lập cho 2ⁿ loại giao tử. Một tế bào sinh tinh không trao đổi chéo chỉ cho hai loại tinh trùng.
= Mỗi cặp gene dị hợp là một chỗ rẽ nhánh trên đường tạo giao tử. | Mỗi giao tử nhận một allele của mỗi cặp gene.
+ Cặp gene đồng hợp không làm tăng số loại giao tử | Hai allele giống nhau nên giao tử nào cũng nhận như nhau
- Một tế bào sinh tinh có kiểu gene AaBb không trao đổi chéo cho đủ bốn loại tinh trùng | Một tế bào chỉ có một cách xếp hàng nên cho hai loại
+ Một tế bào sinh trứng chỉ cho một trứng | Ba tế bào còn lại là thể cực
- Giao tử của cơ thể AaBb có thể mang cả A và a | Hai allele của một cặp tách nhau về hai giao tử
~ Một bạn quan sát một tế bào sinh tinh AaBb thấy chỉ có tinh trùng AB và ab, rồi kết luận hai gene liên kết. Kết luận ấy đã chắc chưa? | Một tế bào phân li độc lập có thể cho đúng hai loại ấy không? | Chưa: một tế bào phân li độc lập cũng chỉ cho hai loại; phải xét nhiều tế bào.
> Ở kì giữa I, các cặp nhiễm sắc thể xếp được mấy kiểu? | Một tế bào dùng được mấy kiểu trong số đó? | Muốn phân biệt thì cần quan sát thêm gì?
* Chưa chắc, phải quan sát nhiều tế bào
. Chắc chắn đúng
. Sai, vì tế bào này không giảm phân
! Cơ thể có kiểu gene AaBBDdee giảm phân bình thường cho tối đa bao nhiêu loại giao tử? | Đếm số cặp gene dị hợp. | Chỉ Aa và Dd dị hợp nên có 2² = 4 loại.
> Cặp nào có hai allele khác nhau? | Mỗi cặp ấy cho mấy lựa chọn? | Ghép các lựa chọn lại thành mấy loại?
* 4
. 16
. 8
. 2

# DRAWN_POOL
@ Sinh học 12 · Di truyền quần thể
? Quần thể ngẫu phối đạt cân bằng p² AA : 2pq Aa : q² aa. Tự thụ phấn làm giảm dị hợp nhưng không đổi tần số allele; chọn lọc làm đổi tần số allele.
= Mỗi hàng là một thế hệ, thanh màu chia theo phần của ba kiểu gene, dấu tam giác chỉ tần số allele trội. | Tần số allele và cấu trúc kiểu gene là hai điều khác nhau.
+ Tự thụ phấn liên tiếp làm nhóm dị hợp giảm một nửa sau mỗi thế hệ | Một nửa số con của cây dị hợp là đồng hợp
- Tự thụ phấn nhiều thế hệ làm allele lặn biến mất | Tần số allele không đổi, allele chỉ dồn về nhóm đồng hợp
+ Chỉ cần một thế hệ ngẫu phối là quần thể đạt cân bằng nếu không có tác động khác | Giao tử gặp nhau ngẫu nhiên theo tần số allele
- Loại bỏ mọi cá thể đồng hợp lặn thì allele lặn hết ngay ở thế hệ sau | Allele lặn còn nằm trong cá thể dị hợp
~ Trại giống loại hết con lông trắng (aa) qua nhiều lứa mà thỉnh thoảng vẫn đẻ ra con trắng. Người nuôi nghĩ mình loại sót. Em giải thích thế nào? | Con lông đen có thể mang allele nào mà không lộ ra? | Con đen dị hợp vẫn truyền allele lặn cho con.
> Con lông đen có những kiểu gene nào? | Hai con đen dị hợp phối với nhau thì con ra sao? | Vậy chỉ nhìn màu lông có loại hết được allele lặn không?
* Allele lặn còn ở những con đen dị hợp
. Mỗi lứa đều có đột biến mới
. Con trắng sinh ra do thức ăn
! Quần thể ban đầu có 0,4AA : 0,4Aa : 0,2aa tự thụ phấn hai thế hệ. Phần kiểu gene Aa còn lại là bao nhiêu? | Mỗi thế hệ nhóm dị hợp còn lại bao nhiêu phần? | 0,4 giảm một nửa hai lần còn 0,1.
> Cây Aa tự thụ thì bao nhiêu phần con vẫn là Aa? | Cây AA và aa tự thụ có cho con Aa không? | Lặp lại hai thế hệ thì còn bao nhiêu?
* 0,1
. 0,2
. 0,4
. 0,05

# DRAWN_POLY
@ Sinh học 12 · Đột biến số lượng nhiễm sắc thể: thể đa bội, thể ba
? Thể tứ bội cho giao tử lưỡng bội bằng cách rút hai trong bốn nhiễm sắc thể tương đồng. Các cách rút dễ xảy ra như nhau.
= Bốn nhiễm sắc thể tương đồng cùng nằm trong một tế bào, mỗi giao tử nhận hai chiếc. | Phải liệt kê mọi cách rút rồi mới gộp thành loại giao tử.
+ Cây AAaa cho giao tử Aa nhiều hơn giao tử AA | Có nhiều cách rút một A với một a hơn cách rút hai A
- Cây AAaa cho ba loại giao tử nên mỗi loại chiếm một phần ba | Số cách rút của mỗi loại khác nhau
+ Cây tứ bội chỉ cần một allele trội là mang kiểu hình trội khi trội hoàn toàn | Allele trội át allele lặn cùng gene
- Thể ba chỉ tạo được giao tử bình thường | Có cả giao tử nhận hai chiếc của cặp đó
~ Lai hai cây tứ bội quả đỏ AAaa với nhau, hai mươi cây con đầu tiên đều quả đỏ. Có bạn nói "vậy quả vàng không thể xuất hiện". Em nghĩ sao? | Cây quả vàng cần giao tử gì từ mỗi bên? | Vẫn có thể, chỉ là hiếm vì cả hai giao tử đều phải là aa.
> Cây quả vàng có kiểu gene gì? | Giao tử aa chiếm nhiều hay ít? | Hai giao tử hiếm gặp nhau thì hay gặp hay hiếm gặp?
* Vẫn có thể nhưng rất hiếm, cần gieo nhiều hơn
. Đúng, không bao giờ có quả vàng
. Sai, đáng lẽ một phần tư phải vàng
! Cây tứ bội Aaaa giảm phân cho giao tử lưỡng bội. Phần giao tử aa là bao nhiêu? | Đếm số cách rút hai chiếc trong bốn chiếc. | Có 6 cách rút, 3 cách rút được hai a: 3/6 = 1/2.
> Rút hai trong bốn chiếc có mấy cách? | Trong đó mấy cách không có A? | Lập tỉ số hai số ấy.
* 1/2
. 1/4
. 3/4
. 1/6

# DRAWN_KIDS
@ Sinh học 12 · Di truyền học người, xác suất trong phả hệ
? Mỗi lần sinh là độc lập. Xác suất có đúng k con mang đặc điểm trong n con phải tính cả số thứ tự sinh thỏa mãn.
= Mỗi khung nhỏ là một thứ tự sinh con có thể có trong một gia đình. | Kết quả của lần sinh trước không ảnh hưởng lần sinh sau.
+ Hai vợ chồng cùng dị hợp thì ở lần sinh nào nguy cơ con mắc bệnh lặn cũng như nhau | Mỗi lần thụ tinh là một lần gặp ngẫu nhiên mới
- Con đầu đã mắc bệnh thì ba con sau chắc chắn bình thường | Tỉ lệ 3 : 1 không phải lịch sinh con
+ Xác suất có ít nhất một con mắc bệnh tăng khi sinh nhiều con hơn | Càng nhiều lần thử càng dễ gặp ít nhất một lần
- Gia đình có hai con thì chắc chắn một trai một gái | Còn có thể hai trai hoặc hai gái
~ Một cặp vợ chồng dị hợp đã có hai con khỏe mạnh và nói "đã qua phần may rồi, con sau chắc sẽ bệnh". Em nói với họ thế nào? | Hai lần sinh trước có làm đổi kiểu gene của bố mẹ không? | Nguy cơ của lần sinh sau vẫn như lần đầu.
> Kiểu gene của bố mẹ có đổi sau mỗi lần sinh không? | Giao tử của lần sau có phụ thuộc giao tử lần trước không? | Vậy nguy cơ lần này so với lần đầu thế nào?
* Nguy cơ lần sinh sau vẫn như những lần trước
. Lần sau nguy cơ cao hơn vì đã có hai con khỏe
. Lần sau không còn nguy cơ nữa
! Bố mẹ cùng có kiểu gene Aa, allele a gây bệnh. Xác suất để trong hai người con có đúng một người bệnh là bao nhiêu? | Người bệnh có thể là con đầu hoặc con sau. | 2 × 1/4 × 3/4 = 6/16 = 3/8.
> Xác suất một con bệnh, một con không bệnh là bao nhiêu? | Có mấy thứ tự sinh cho đúng một người bệnh? | Các thứ tự ấy thì cộng hay nhân?
* 3/8
. 3/16
. 1/4
. 1/2

# DRAWN_DNA
@ Sinh học 12 · Cấu trúc gene và đột biến gene
? Trong gene hai mạch, A = T và G = C. Số liên kết hydrogen bằng 2A + 3G; thay một cặp không đổi chiều dài, mất hoặc thêm một cặp thì đổi.
= Một đoạn gene hai mạch, mỗi cặp nucleotide nối nhau bằng hai hoặc ba liên kết hydrogen. | A luôn đối diện T, G luôn đối diện C.
+ Thay một cặp A-T bằng một cặp G-C làm số liên kết hydrogen tăng thêm một | Cặp cũ có hai liên kết, cặp mới có ba liên kết
- Thay một cặp nucleotide làm gene dài ra | Số cặp không đổi nên chiều dài không đổi
+ Mất một cặp nucleotide làm các bộ ba phía sau bị đọc lệch | Mã di truyền đọc liên tục từng bộ ba
- Trong gene hai mạch, số A luôn bằng số G | A bằng T còn G bằng C
~ Gene đột biến dài bằng gene ban đầu nhưng nhiều hơn một liên kết hydrogen. Chi nói "chắc là thêm một cặp nucleotide". Em phản biện thế nào? | Thêm một cặp thì chiều dài ra sao? | Chiều dài không đổi nên là thay cặp A-T bằng G-C.
> Thêm một cặp thì gene dài hay ngắn đi? | Số liên kết tăng thêm khi thêm một cặp là bao nhiêu? | Loại đột biến nào giữ nguyên số cặp?
* Đó là thay một cặp A-T bằng một cặp G-C
. Đúng là thêm một cặp A-T
. Đó là mất một cặp G-C
! Một gene có 2400 nucleotide, trong đó A chiếm 30%. Số liên kết hydrogen của gene là bao nhiêu? | Tính số A, số G rồi dùng H = 2A + 3G. | A = 720, G = 480, H = 1440 + 1440 = 2880.
> A chiếm 30% thì G chiếm bao nhiêu phần trăm? | Số A và số G là bao nhiêu? | Mỗi loại cặp góp mấy liên kết?
* 2880
. 2400
. 3120
. 3600

# DRAWN_DOUBLE
@ Sinh học 12 · Tái bản DNA và nguyên phân
? Sau mỗi lần nhân đôi, số phân tử DNA gấp đôi theo nguyên tắc bán bảo toàn. Sau mỗi lần nguyên phân, số tế bào gấp đôi và bộ nhiễm sắc thể giữ nguyên.
= Một cây chia đôi liên tiếp, mỗi hàng là một lần nhân đôi hoặc một lần nguyên phân. | Mạch cũ được giữ nguyên, mạch mới lấy nguyên liệu từ môi trường.
+ Mỗi phân tử DNA con sau lần nhân đôi đầu tiên có một mạch cũ và một mạch mới | Mỗi mạch cũ làm khuôn cho một mạch mới
- Nhân đôi càng nhiều lần thì càng nhiều phân tử chứa mạch cũ | Chỉ có hai mạch cũ nên chỉ nằm ở hai phân tử
+ Tế bào con sinh ra qua nguyên phân có bộ nhiễm sắc thể như tế bào mẹ | Nhiễm sắc thể đã nhân đôi trước khi chia đều
- Ba lần nguyên phân từ một tế bào cho sáu tế bào | Mỗi lần số tế bào gấp đôi chứ không cộng thêm hai
~ DNA đánh dấu N15 nhân đôi nhiều lần trong môi trường N14. Dũng nói "đến lúc nào đó N15 sẽ hết". Em phản biện thế nào? | Hai mạch chứa N15 có bị cắt ra không? | Hai mạch N15 vẫn nguyên, nằm ở hai phân tử.
> Mạch cũ có bị phá đi khi nhân đôi không? | Sau lần đầu, mạch N15 nằm ở mấy phân tử? | Các lần sau có làm mất hai mạch ấy không?
* Luôn còn hai phân tử, mỗi phân tử có một mạch N15
. Đúng, vì N15 bị chia nhỏ dần
. Mọi phân tử đều còn một ít N15
! Một phân tử DNA nhân đôi liên tiếp 5 lần. Có bao nhiêu phân tử con được tạo hoàn toàn từ nguyên liệu mới? | Tính tổng số phân tử rồi bớt những phân tử còn mạch cũ. | 2⁵ = 32 phân tử, trừ 2 phân tử còn mạch cũ là 30.
> Sau 5 lần có tất cả mấy phân tử? | Mấy phân tử còn giữ một mạch cũ? | Các phân tử còn lại có mạch từ đâu?
* 30
. 32
. 31
. 8

# DRAWN_NONDIS
@ Sinh học 12 · Đột biến lệch bội
? Một cặp nhiễm sắc thể không phân li trong giảm phân tạo giao tử n + 1 và n − 1. Thụ tinh với giao tử bình thường cho thể ba và thể một.
= Từ một tế bào giảm phân, cặp nhiễm sắc thể đang xét không tách nhau ở một lần phân chia. | Bên thừa bao nhiêu thì bên kia thiếu bấy nhiêu.
+ Cặp nhiễm sắc thể không phân li ở giảm phân I thì cả bốn giao tử đều bất thường | Hai tế bào sau giảm phân I đã một thừa một thiếu
- Không phân li chỉ tạo ra giao tử thừa nhiễm sắc thể | Có giao tử thừa thì cũng có giao tử thiếu
+ Hội chứng Down có thể sinh ra khi giao tử mang hai nhiễm sắc thể 21 gặp giao tử bình thường | Hợp tử khi ấy có ba nhiễm sắc thể 21
- Thể ba là cơ thể có ba bộ nhiễm sắc thể đầy đủ | Đó là thể tam bội, thể ba chỉ thừa một chiếc ở một cặp
~ Một người con có bộ nhiễm sắc thể giới tính XYY, bố mẹ đều bình thường. Có bạn đoán lỗi xảy ra ở mẹ. Em nghĩ sao? | Nhiễm sắc thể Y chỉ đến từ ai? | Hai chiếc Y đều từ bố, do hai chromatid của Y không tách nhau ở giảm phân II.
> Mẹ có nhiễm sắc thể Y không? | Bố phải cho giao tử mang gì? | Giao tử ấy sinh ra khi sai ở lần phân chia nào?
* Lỗi ở bố, trong giảm phân II
. Lỗi ở mẹ, trong giảm phân I
. Lỗi ở mẹ, trong giảm phân II
! Một loài có 2n = 14. Một cặp nhiễm sắc thể không phân li ở giảm phân I, giao tử tạo ra gặp giao tử bình thường. Hợp tử có thể có bao nhiêu nhiễm sắc thể? | Giao tử bất thường có mấy chiếc? | Giao tử có 8 hoặc 6 chiếc, gặp giao tử 7 chiếc: 15 hoặc 13.
> Giao tử bình thường của loài có mấy chiếc? | Giao tử thừa và giao tử thiếu có mấy chiếc? | Cộng với giao tử bình thường thì được bao nhiêu?
* 15 hoặc 13
. 14 hoặc 15
. 16 hoặc 12
. 28 hoặc 14
`;
