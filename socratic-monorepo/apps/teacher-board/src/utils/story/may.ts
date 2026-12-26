/** Mô hình có bộ dựng hình riêng (khóa = mã lý thuyết của bộ dựng). Hình của chúng xoay, phóng được nên chỉ tả phần chắc chắn đúng. */
export const MAY = String.raw`
# PHYS_PROJECTILE
T: Mặt đất nằm ngang, bóng được ném chếch lên từ một điểm. Đường đi của bóng là đường cong vồng lên rồi hạ xuống, đối xứng hai bên đỉnh khi không có sức cản. Trên quả bóng có mũi tên vận tốc tách thành phần nằm ngang và phần thẳng đứng.
H: Theo phương ngang bóng đi đều, mỗi giây một đoạn như nhau. Theo phương đứng thì chậm dần, dừng một thoáng ở đỉnh rồi rơi nhanh dần. Hai việc ấy xảy ra cùng lúc nên thành đường cong.
V: Tung chùm chìa khóa cho bạn đứng xa: tay em phải hất vừa ra trước vừa lên cao.
? Tại đỉnh quỹ đạo, vận tốc của bóng có bằng không không? | Phần nằm ngang có đổi trong khi bay không? | Không, chỉ phần thẳng đứng bằng không | @vx
? Cùng tốc độ ném, góc nào cho bóng đi xa nhất nếu không có sức cản? | So góc 30°, 45°, 60°. | 45° | alpha=45;@Lr
? Ném ở góc 30° và 60°, tầm xa so với nhau thế nào? | Hai góc cộng lại bằng 90°. | Bằng nhau | alpha=60;@Lr

# PHYS_PENDULUM
T: Quả nặng treo ở đầu dây dưới một điểm cố định, đung đưa qua lại hai bên vị trí thẳng đứng.
H: Ở hai biên quả nặng dừng một thoáng, qua vị trí thấp nhất thì nhanh nhất. Thế năng và động năng đổi qua đổi lại. Có lực cản thì biên độ nhỏ dần.
V: Ngồi xích đu nhắm mắt: gió mạnh nhất ở điểm thấp nhất, và người như nhẹ bẫng ở hai đầu.
? Thay quả nặng gấp đôi thì chu kì có đổi không? | Khối lượng có mặt trong công thức chu kì không? | Không | @T
? Dây dài gấp bốn thì chu kì gấp mấy? | Chiều dài nằm trong căn bậc hai. | Gấp đôi | L=4;@L
? Đồng hồ quả lắc mang lên Mặt Trăng chạy nhanh hay chậm? | Trọng lực yếu hơn thì chu kì dài hay ngắn? | Chậm | g=1.6;@T

# PHYS_OPTICS_LENS
T: Trục chính là đường thẳng nằm ngang, thấu kính dựng đứng ở giữa. Vật AB là mũi tên đứng ở một phía, các tia sáng từ đầu vật đi qua thấu kính rồi gặp nhau hoặc tách ra, chỗ gặp nhau là ảnh.
H: Vật ở xa hơn tiêu cự của thấu kính hội tụ thì ảnh thật, ngược chiều, hứng được trên màn. Đưa vật vào gần hơn tiêu cự thì ảnh ảo, cùng chiều, lớn hơn vật.
V: Cầm kính lúp soi chữ nổi đưa xa dần: chữ to lên, rồi nhòe, rồi lộn ngược.
? Muốn dùng kính lúp phóng to chữ thì đặt chữ ở đâu? | Ảnh cùng chiều có ở khoảng nào? | Gần hơn tiêu cự | @f
? Vật đặt cách thấu kính hai lần tiêu cự thì ảnh lớn bằng bao nhiêu? | Khoảng cách ảnh lúc ấy bằng bao nhiêu? | Bằng vật | @k
? Che nửa thấu kính thì ảnh mất một nửa không? | Các tia qua nửa còn lại có đủ đi từ mọi điểm của vật không? | Không, ảnh vẫn đủ nhưng tối hơn | @img

# PHYS_INCLINED
T: Khối hộp nằm trên mặt dốc. Mũi tên trọng lực chỉ thẳng xuống đất, mũi tên phản lực vuông góc với mặt dốc, mũi tên ma sát nằm dọc mặt dốc.
H: Trọng lực tách làm hai phần: một phần kéo vật xuống dọc dốc, một phần ép vật vào mặt dốc. Dốc càng đứng thì phần kéo càng lớn và phần ép càng nhỏ, tới lúc thắng được ma sát thì vật trượt.
V: Nâng dần một đầu quyển sách có cục tẩy trên đó: tới một độ nghiêng thì cục tẩy bắt đầu trượt.
? Tăng khối lượng vật thì có dễ trượt hơn không? | Phần kéo và ma sát tăng cùng tỉ lệ hay không? | Không, góc bắt đầu trượt không phụ thuộc khối lượng | m=8;@m
? Khi góc bằng 90° thì phản lực bằng bao nhiêu? | Vật còn ép vào mặt dốc không? | Bằng không | alpha=75;@N
? Ma sát chỉ hướng nào khi vật trượt xuống? | Nó cản cái gì? | Hướng lên dọc mặt dốc | @Fms

# PHYS_RIPPLE_TANK
T: Mặt nước nhìn từ trên xuống. Hai nguồn chấm vào nước tạo các vòng tròn lan rộng, đan vào nhau thành những dải gợn mạnh và những dải gần như phẳng lặng xen kẽ.
H: Chỗ hai đỉnh sóng tới cùng lúc thì nước nhô cao gấp đôi. Chỗ đỉnh gặp đáy thì triệt tiêu, nước gần như đứng yên.
V: Thả hai ngón tay chấm nhịp xuống chậu nước, đặt que diêm nổi ở nhiều chỗ: có chỗ que nhảy mạnh, có chỗ gần như không động đậy.
? Điểm cách đều hai nguồn cùng pha thì dao động mạnh hay yếu? | Hai sóng tới đó cùng lúc không? | Mạnh nhất | deltaPhi=0;@max
? Hai nguồn đặt xa nhau hơn thì số đường gợn mạnh tăng hay giảm? | Đếm số bước sóng lọt giữa hai nguồn. | Tăng | d=220;@N
? Hiệu đường đi bằng nửa bước sóng thì chỗ đó thế nào? | Đỉnh gặp đỉnh hay đỉnh gặp đáy? | Gần như đứng yên | @min

# PHYS_RLC_PHASOR
T: Giản đồ các mũi tên chung gốc: điện áp trên điện trở nằm cùng hướng dòng điện, điện áp trên cuộn cảm hướng lên, điện áp trên tụ hướng xuống. Mũi tên tổng là điện áp toàn mạch.
H: Tăng tần số thì cuộn cảm cản nhiều hơn, tụ cản ít hơn. Khi hai phần ấy bằng nhau thì triệt tiêu, dòng điện lớn nhất, đó là cộng hưởng.
V: Đẩy xích đu đúng nhịp thì nó lên rất cao, đẩy sai nhịp thì chẳng ăn thua.
? Khi cộng hưởng, tổng trở bằng gì? | Cảm kháng trừ dung kháng bằng bao nhiêu? | Bằng điện trở R | @w0
? Mạch có tính cảm kháng thì điện áp sớm hay trễ pha hơn dòng điện? | Mũi tên tổng chếch lên hay xuống? | Sớm pha | omega=400;@phi
? Hai điện áp trên cuộn cảm và trên tụ có thể lớn hơn điện áp nguồn không? | Chúng ngược hướng và trừ bớt nhau. | Có, khi gần cộng hưởng | @UL

# ENGINE_GAS
T: Đồ thị áp suất theo thể tích, một đường khép kín là chu trình, chấm đỏ là trạng thái của khí lúc này. Diện tích bên trong đường khép kín là công thu được. Bên cạnh là xi lanh có pit-tông.
H: Khí nhận nhiệt thì nở ra đẩy pit-tông, nhả nhiệt thì bị nén lại. Đi hết một vòng khí trở về như cũ nhưng đã biến một phần nhiệt thành công.
V: Bóp chiếc bơm xe đạp khi bịt lỗ: càng bóp càng nặng tay và thân bơm nóng lên.
? Nén đẳng nhiệt thể tích còn một nửa thì áp suất thế nào? | Tích áp suất và thể tích có đổi không? | Gấp đôi | @p
? Động cơ nhiệt có thể đạt hiệu suất 100% không? | Có cần nguồn lạnh không? | Không | @etaC
? Muốn hiệu suất Carnot cao hơn thì làm gì? | Nhiệt độ hai nguồn nên gần hay xa nhau? | Tăng nhiệt độ nguồn nóng hoặc giảm nguồn lạnh | gas-th=900;@Th

# ENGINE_HARDY_WEINBERG
T: Trục ngang là tần số allele A từ 0 tới 1. Ba đường cong: đường AA đi lên về bên phải, đường aa đi xuống, đường Aa là cái vòm cao nhất ở chính giữa.
H: Nếu giao phối ngẫu nhiên và không có tác động nào khác thì tần số allele giữ nguyên qua các thế hệ, tỉ lệ kiểu gene theo p², 2pq và q².
V: Trộn đều hai túi bi rồi bốc từng cặp: tỉ lệ các cặp chỉ phụ thuộc tỉ lệ bi hai màu.
? Thể dị hợp nhiều nhất khi tần số allele bằng bao nhiêu? | Đỉnh của cái vòm. | 0,5 | hw-p=0.5;@Aa
? Cứ 10000 người có 1 người bạch tạng, tần số allele lặn là bao nhiêu? | Lấy căn bậc hai. | 0,01 | hw-p=0.99;@aa
? Người mang gene ẩn nhiều hơn hay người bệnh nhiều hơn khi allele lặn hiếm? | So 2pq với q². | Người mang gene ẩn nhiều hơn hẳn | hw-p=0.95;@Aa

# ENGINE_PUNNETT
T: Khung ô vuông: hàng trên cùng ghi giao tử của một bên, cột đầu ghi giao tử của bên kia, mỗi ô là một người con ghép từ hai giao tử. Các ô cùng kiểu hình có cùng màu.
H: Mỗi giao tử gặp nhau với khả năng như nhau, nên đếm số ô là ra tỉ lệ.
V: Bảng nhân: dò một hàng và một cột, chỗ gặp nhau là kết quả.
? Aa lai với Aa ra tỉ lệ kiểu hình nào? | Đếm ô có ít nhất một chữ A hoa. | 3 trội, 1 lặn
? Con aa nhận những gì từ bố và mẹ? | Mỗi người cho một chữ. | Một a từ bố và một a từ mẹ
? Bốn đứa con có chắc chắn đúng 3 trội 1 lặn không? | Tung đồng xu 4 lần có chắc 2 sấp không? | Không, đó là xác suất

# ENGINE_GRAPH
T: Hệ trục tọa độ, mỗi hàm số là một đường cong một màu. Bật các nút để đánh dấu nghiệm, giao điểm, cực trị, tiếp tuyến hoặc vùng diện tích.
H: Rê dọc đường cong thì tọa độ điểm thay đổi theo. Chỗ đường cong cắt trục ngang là nghiệm, chỗ quay đầu là cực trị.
V: Đặt ngón tay lên sợi dây uốn trên bàn rồi miết theo: chỗ cao nhất, chỗ thấp nhất và chỗ cắt mép bàn đều nhận ra được bằng tay.
? Nghiệm của phương trình nằm ở đâu trên hình? | Lúc ấy y bằng bao nhiêu? | Chỗ đường cong cắt trục ngang | @zero
? Hai đồ thị cắt nhau nói lên điều gì? | Tại đó hai hàm có giá trị thế nào? | Hai hàm bằng nhau tại đó | @inter
? Tiếp tuyến nằm ngang ở đâu? | Đạo hàm bằng mấy? | Ở điểm cực trị | @ext

# ENGINE_RIEMANN
T: Đường cong của hàm số, bên dưới là các cột chữ nhật cùng bề rộng xếp từ cận dưới tới cận trên.
H: Tăng số cột thì cột hẹp lại, tổng diện tích các cột tiến dần tới diện tích thật.
V: Đổ cát vào các ống đứng sát nhau để lấp dưới một mái vòm.
? Tăng số cột gấp đôi thì sai số giảm khoảng mấy lần khi lấy chiều cao ở giữa cột? | Sai số tỉ lệ nghịch với bình phương số cột. | Khoảng bốn lần | n=64;@err
? Hàm số nằm dưới trục ngang thì phần đó đóng góp dấu gì vào tích phân? | Chiều cao cột âm. | Dấu âm | @I
? Bề rộng mỗi cột bằng gì? | Chia đều. | Cận trên trừ cận dưới, chia cho số cột | @dx

# ENGINE_MATHPLOT
T: Hệ trục tọa độ với đường cong của hàm số. Các thanh trượt là các tham số của công thức.
H: Đổi biên độ thì đường cong cao thấp khác đi, đổi tần số thì nhịp sít lại hoặc giãn ra, đổi pha thì cả đường trượt ngang, thêm hằng số thì trượt lên xuống.
V: Lắc sợi dây: lắc mạnh thì gợn cao, lắc nhanh thì gợn sít.
? Biên độ gấp đôi thì chu kì có đổi không? | Nhịp do tham số nào quyết định? | Không | @A
? Tần số góc gấp đôi thì chu kì thế nào? | Hai pi chia cho nó. | Còn một nửa | @T
? Cộng thêm hằng số thì đồ thị đi đâu? | Mọi điểm được cộng thêm như nhau. | Dời lên hoặc xuống | @D

# ENGINE_GEOMETRY
T: Khối đa diện trong không gian, các đỉnh có ghi chữ cái, cạnh khuất vẽ nét đứt. Xoay được để xem mọi phía, trải phẳng được thành các mặt, và cắt được bằng một mặt phẳng để hiện thiết diện.
H: Dời hoặc nghiêng mặt phẳng cắt thì thiết diện đổi hình: tam giác, tứ giác, ngũ giác, lục giác. Kích thước khối đổi thì diện tích, thể tích đổi theo.
V: Cắt miếng đậu phụ: cắt thẳng thì mặt cắt là chữ nhật, cắt xiên một góc thì được tam giác, cắt chéo qua giữa thì có thể được lục giác.
? Thiết diện chéo ABC'D' của hình hộp chữ nhật là hình gì? | Cạnh AB có vuông góc với cạnh BC' không? | Hình chữ nhật | @ABC'D'
? Trong các thiết diện chứa hai cạnh đối của hình hộp chữ nhật, thiết diện nào lớn nhất? | Một cạnh của nó là cạnh khối, cạnh kia là đường chéo một mặt. | Thiết diện chứa hai cạnh dài nhất | @secS
? Cắt hình lập phương bằng một mặt phẳng, thiết diện có nhiều nhất mấy cạnh? | Mặt phẳng cắt mỗi mặt nhiều nhất một đoạn. | Sáu cạnh | @secP

# ENGINE_DOUBLE_PENDULUM
T: Hai thanh nối nhau như cánh tay có khuỷu, mỗi đầu thanh một quả nặng. Quả dưới vẽ ra một đường ngoằn ngoèo. Có thêm một con lắc thứ hai thả gần như giống hệt.
H: Lúc đầu hai con lắc đi trùng nhau, sau một lúc tách ra và mỗi con đi một kiểu. Lệch rất nhỏ lúc đầu thành khác hẳn về sau.
V: Thả hai chiếc lá từ cùng một chỗ, không bao giờ rơi đúng một nơi.
? Hai con lắc thả lệch nhau một phần nghìn radian, sau này thế nào? | Theo dõi khoảng cách giữa hai quả cuối. | Đi hoàn toàn khác nhau | @sep
? Chuyển động này có tuân theo định luật không, hay là ngẫu nhiên? | Thả lại đúng y như cũ thì sao? | Có tuân theo định luật, nhưng rất nhạy với điều kiện đầu | @E
? Thả ở góc rất nhỏ thì chuyển động thế nào? | Thử đặt hai góc gần 0. | Gần như đều đặn, không hỗn loạn | dp-a1=5;dp-a2=5

# ENGINE_CORIOLIS
T: Đĩa tròn quay, quả bóng được bắn thẳng từ tâm. Một hình nhìn từ ngoài, đường đi thẳng. Một hình nhìn từ người ngồi trên đĩa, đường đi cong.
H: Quả bóng thật ra đi thẳng, nhưng đĩa quay ở dưới nên người trên đĩa thấy nó lệch sang một bên.
V: Ngồi trên đu quay đang quay mà ném bóng cho bạn ngồi đối diện: bóng luôn trượt sang một bên.
? Người đứng ngoài đĩa thấy bóng đi thế nào? | Có lực thật nào kéo ngang quả bóng không? | Đi thẳng | @F
? Đĩa quay ngược lại thì đường cong lệch về đâu? | Đổi dấu tốc độ góc. | Lệch sang phía kia | cor-omega=-2;@w
? Vì sao bão ở Bắc bán cầu xoáy ngược chiều kim đồng hồ? | Gió bị lệch về phía nào khi thổi vào tâm? | Vì gió lệch sang phải do Trái Đất quay | @a

# ENGINE_FRAUNHOFER
T: Đồ thị độ sáng trên màn: các đỉnh nhọn cách đều nằm dưới một đường bao rộng hình vòm.
H: Càng nhiều khe thì các vạch sáng càng mảnh và rõ. Khe càng hẹp thì đường bao càng rộng, ánh sáng xòe ra nhiều hơn.
V: Nói qua khe cửa hé: đứng lệch sang bên vẫn nghe tiếng, vì sóng xòe ra khi qua khe hẹp.
? Tăng số khe thì vạch sáng rộng ra hay mảnh đi? | Nhiều khe cùng phải đồng ý mới sáng. | Mảnh đi | fr-n=30;@N
? Khe hẹp hơn thì ánh sáng xòe ra hay thu lại? | Nhớ âm thanh qua khe cửa. | Xòe ra | fr-b=0.5;@b
? Ánh sáng đỏ hay tím có các vạch cách xa nhau hơn? | Bước sóng nào dài hơn? | Đỏ | fr-lambda=700;@lam

# ENGINE_VSEPR
T: Một nguyên tử ở giữa, các nguyên tử khác nối vào nó bằng que, cặp electron riêng vẽ như cánh hoa phồng. Xoay được để xem mọi phía.
H: Các nhóm electron đẩy nhau nên dàn ra xa nhất có thể: 2 nhóm thẳng hàng, 3 nhóm thành tam giác phẳng, 4 nhóm thành tứ diện. Cặp electron riêng đẩy mạnh hơn nên bóp góc lại.
V: Buộc các quả bóng bay vào nhau ở cuống: 2 quả nằm thẳng, 3 quả thành ngôi sao phẳng, 4 quả tự xòe thành tứ diện.
? Vì sao góc trong phân tử nước nhỏ hơn trong methane? | Trên oxygen có mấy cặp electron riêng? | Vì hai cặp electron riêng đẩy mạnh hơn | @E
? Bốn nhóm electron không có cặp riêng thì dạng gì? | Nhớ bốn quả bóng bay. | Tứ diện | @shape
? Khí carbon dioxide có liên kết phân cực, vì sao cả phân tử không phân cực? | Hai bên kéo ngược nhau. | Vì hai liên kết đối xứng triệt tiêu | @mu

# ENGINE_DANIELL
T: Hai cốc dung dịch, mỗi cốc một thanh kim loại. Dây dẫn nối hai thanh qua vôn kế ở trên, cầu muối hình chữ U úp nối hai dung dịch.
H: Kẽm tan ra, nhường electron. Electron chạy qua dây sang thanh đồng, ion đồng nhận electron và bám thành đồng kim loại. Ion trong cầu muối dịch chuyển để hai cốc luôn trung hòa.
V: Hai bể nước cao thấp nối bằng ống: nước tự chảy và làm quay cánh quạt. Ở đây cái chảy là electron.
? Electron đi từ thanh nào sang thanh nào? | Kim loại nào dễ nhường hơn? | Từ kẽm sang đồng | @an
? Rút cầu muối ra thì sao? | Hai cốc còn trung hòa điện không? | Dòng điện ngừng | @E
? Thanh nào nhẹ dần, thanh nào nặng dần? | Bên nào tan, bên nào bám? | Kẽm nhẹ dần, đồng nặng dần | @dm

# ENGINE_LE_CHATELIER
T: Xi lanh có pit-tông chứa hỗn hợp khí màu nâu và không màu. Màu đậm hay nhạt cho biết cân bằng nghiêng về bên nào.
H: Nén lại thì cân bằng chạy về phía ít phân tử khí hơn, hỗn hợp nhạt dần sau khi đậm lên tức thì. Đun nóng thì chạy về phía thu nhiệt.
V: Chen vào ghế đang chật: mọi người tự ngồi sát lại, ôm nhau cho bớt chỗ.
? Nén thể tích lại thì cân bằng chuyển về phía nào? | Phía nào chiếm ít chỗ hơn? | Phía có ít mol khí hơn | lc-v=0.6;@dir
? Đun nóng thì hỗn hợp nâu lên hay nhạt đi? | Chiều tạo khí nâu thu hay tỏa nhiệt? | Nâu lên | lc-t=100;@T
? Thay đổi nào làm hằng số cân bằng đổi giá trị? | Trong nồng độ, áp suất, nhiệt độ. | Chỉ nhiệt độ | @Kp

# ENGINE_LP
T: Mặt phẳng tọa độ có nhiều đường thẳng, vùng thỏa mãn mọi điều kiện là một đa giác tô màu. Một đường thẳng khác là đường mức của hàm mục tiêu, trượt song song với chính nó.
H: Đẩy đường mức ra xa dần, chỗ cuối cùng nó còn chạm vào đa giác luôn là một đỉnh. Đó là phương án tốt nhất.
V: Trượt cây thước trên mặt bàn qua một miếng bìa đa giác: chỗ cuối cùng thước còn chạm là một góc của miếng bìa.
? Vì sao chỉ cần thử các đỉnh? | Thước rời miếng bìa ở đâu? | Vì giá trị lớn nhất, nhỏ nhất đạt ở đỉnh | @opt
? Thêm một điều kiện thì miền nghiệm rộng ra hay hẹp lại? | Lại cắt bớt một miếng bìa. | Hẹp lại hoặc giữ nguyên | @reg
? Các điểm trên cùng một đường mức có gì giống nhau? | Tên của nó là gợi ý. | Cùng giá trị hàm mục tiêu | @lvl

# ENGINE_COBWEB
T: Hai đường: đồ thị của hàm và đường chéo y bằng x. Từ giá trị đầu, một đường gấp khúc đi lên rồi sang ngang giữa hai đường, trông như mạng nhện.
H: Đường gấp khúc cuộn dần vào chỗ giao nhau thì dãy hội tụ, bung ra thì phân kì, chạy vòng quanh thì tuần hoàn, nhảy lung tung thì hỗn loạn.
V: Bấm máy tính phím căn bậc hai liên tục: số trên màn hình tiến dần về 1.
? Dãy hội tụ thì đứng lại ở đâu? | Đưa vào x mà ra đúng x. | Ở giao điểm của đồ thị với đường chéo | @fix
? Độ dốc tại điểm ấy phải thế nào để dãy cuộn vào? | Dốc quá thì bước nhảy to ra hay nhỏ đi? | Trị tuyệt đối nhỏ hơn 1 | @stab
? Đổi giá trị đầu thì điểm hội tụ có đổi không? | Thử hai điểm xuất phát gần nhau. | Thường không, nếu ở cùng vùng hút | @x0

# ENGINE_STOMATA
T: Hai tế bào hình hạt đậu úp vào nhau, giữa chúng là lỗ khí. Khí carbon dioxide đi vào, hơi nước đi ra qua lỗ ấy.
H: Đủ sáng và đủ nước thì hai tế bào no nước, cong lên, lỗ mở. Thiếu nước thì xẹp xuống, lỗ khép lại.
V: Bơm căng hai quả bóng dài buộc hai đầu vào nhau: chúng cong ra và hở một khe ở giữa.
? Trưa nắng gắt, đất khô thì khí khổng làm gì? | Giữ nước hay lấy khí quan trọng hơn lúc ấy? | Khép lại để giữ nước | stomata-moisture=10;@ap
? Khí khổng khép thì quang hợp bị ảnh hưởng thế nào? | Nguyên liệu nào đi vào qua đó? | Giảm, vì thiếu khí carbon dioxide | @co2
? Ban đêm khí khổng của đa số cây thế nào? | Cây có cần khí carbon dioxide để quang hợp lúc ấy không? | Khép lại | stomata-light=0;@turg

# ENGINE_OSMOSIS
T: Tế bào nằm trong dung dịch muối. Kích thước tế bào và mũi tên nước cho biết nước đang đi vào hay đi ra.
H: Bên ngoài mặn hơn thì nước rời tế bào, tế bào teo lại. Bên ngoài loãng hơn thì nước tràn vào, tế bào phồng lên, tế bào động vật có thể vỡ.
V: Ngâm dưa muối thì dưa nhăn và mềm; ngâm nho khô vào nước thì nho căng tròn.
? Hồng cầu thả vào nước cất thì sao? | Bên nào đặc hơn? Nước đi về đâu? | Phồng lên và vỡ | osmosis-c=0;@vol
? Vì sao truyền nước cho bệnh nhân phải dùng muối 0,9%? | Hồng cầu cần cân bằng với bên ngoài. | Vì đẳng trương với máu | osmosis-c=0.9;@pi
? Tế bào thực vật trong nước cất có vỡ không? | Bên ngoài màng còn có gì cứng? | Không, vì có thành tế bào | @turg

# ENGINE_LAC
T: Đoạn DNA có vùng khởi động, vùng vận hành và ba gene cấu trúc nối tiếp. Protein ức chế có thể đậu lên vùng vận hành chặn đường.
H: Không có lactose thì protein ức chế chặn đường, gene tắt. Có lactose thì nó rời ra, gene bật, vi khuẩn làm ra enzyme tiêu hóa lactose. Còn glucose thì gene vẫn chạy rất yếu.
V: Cửa hàng chỉ mở bếp khi có khách gọi món, không ai gọi thì tắt bếp cho đỡ tốn.
? Vì sao vi khuẩn không làm enzyme khi không có lactose? | Làm ra rồi có việc gì để làm không? | Để tiết kiệm năng lượng | @rep
? Có cả glucose và lactose thì vi khuẩn dùng gì trước? | Loại đường nào dễ dùng hơn? | Glucose | @glu
? Hỏng gene tạo protein ức chế thì sao? | Còn ai chặn cửa không? | Gene cấu trúc luôn hoạt động | @op

# ENGINE_BOXPLOT
T: Trục số nằm ngang, trên đó là chiếc hộp chứa nửa số liệu ở giữa, vạch trong hộp là trung vị, hai râu kéo ra hai phía, chấm lẻ bên ngoài là giá trị bất thường.
H: Kéo giá trị lớn nhất ra xa thì râu dài ra, xa quá thì nó thành chấm lẻ. Hộp và trung vị gần như không đổi.
V: Xếp cả lớp theo chiều cao rồi chia bốn nhóm bằng nhau: ranh giới giữa các nhóm là ba tứ phân vị.
? Bên trong hộp có bao nhiêu phần trăm số liệu? | Từ một phần tư tới ba phần tư. | 50% | @iqr
? Khi nào một giá trị bị coi là bất thường? | Cách mép hộp quá mấy lần bề rộng hộp? | Quá 1,5 lần khoảng tứ phân vị | @out
? Trung vị lệch về một phía của hộp nói lên điều gì? | Nửa nào của số liệu dày hơn? | Số liệu không đối xứng | @q2

# ENGINE_VARIATION
T: Bảng biến thiên ba hàng: x, dấu đạo hàm, và mũi tên lên xuống của hàm số, đi kèm đồ thị.
H: Đạo hàm dương thì mũi tên đi lên, âm thì đi xuống, chỗ đổi dấu là cực trị.
V: Đi dạo trên đồi với tờ giấy ghi: lên, đỉnh, xuống, thung lũng, lên.
? Dấu đạo hàm đổi từ âm sang dương thì có gì? | Xuống rồi lên. | Cực tiểu | @min
? Đạo hàm dương trên cả khoảng thì hàm số thế nào? | Đường đi chỉ có dốc lên. | Đồng biến | @up
? Cực đại có chắc là giá trị lớn nhất không? | Còn ngọn đồi nào cao hơn không? | Không chắc | @max

# ENGINE_LOTKA
T: Đồ thị hai đường lượn sóng theo thời gian: con mồi và thú săn. Đỉnh của thú săn luôn đến sau đỉnh của con mồi. Hình bên cạnh là vòng khép kín của hai số lượng.
H: Mồi nhiều thì thú săn no và đông lên, ăn nhiều làm mồi giảm, thú săn đói và giảm theo, mồi lại hồi phục.
V: Quán đông khách thì mở thêm quán, nhiều quán quá thì khách chia ra, quán đóng bớt, rồi khách lại đông.
? Vì sao đỉnh của thú săn tới sau đỉnh của con mồi? | Thú sinh sản cần thời gian và thức ăn. | Vì phải có nhiều mồi thì thú mới tăng | @T
? Diệt hết thú săn thì con mồi thế nào? | Còn ai kìm hãm? | Tăng vọt rồi hết thức ăn | @be
? Ở điểm cân bằng thì số lượng ra sao? | Sinh ra bằng gì? | Cả hai không đổi | @xs

# ENGINE_CFT
T: Năm vạch ngang là năm orbital d, bị tách thành hai nhóm: ba vạch thấp và hai vạch cao trong phức bát diện. Mũi tên là electron.
H: Phối tử mạnh kéo hai nhóm xa nhau, electron chịu ghép đôi ở dưới nên spin thấp. Phối tử yếu thì electron rải lên cả hai nhóm nên spin cao.
V: Nhà hai tầng: cầu thang thấp thì khách rải cả hai tầng, cầu thang quá cao thì khách chịu ngồi chung ghế tầng dưới.
? Phối tử cyanide mạnh thì phức spin cao hay thấp? | Cầu thang cao hay thấp? | Spin thấp | @spin
? Nhiều electron độc thân thì phức bị nam châm hút mạnh hay yếu? | Mỗi electron như một nam châm nhỏ. | Mạnh | @mu
? Màu của phức liên quan tới khoảng cách nào? | Electron nhảy từ đâu lên đâu? | Độ tách giữa hai nhóm | @delta

# ENGINE_ETC
T: Màng trong ti thể nằm ngang, trên màng có các phức protein nối tiếp và cỗ máy ATP synthase. Một phía màng tích nhiều ion H+.
H: Electron chuyền tay nhau dọc các phức, mỗi lần chuyền lại bơm H+ sang một bên. H+ chảy ngược về qua ATP synthase làm nó quay và ép ra ATP. Oxygen đứng cuối nhận electron thành nước.
V: Đập thủy điện: bơm nước lên hồ rồi cho chảy xuống làm quay tua-bin.
? Thiếu oxygen thì dây chuyền thế nào? | Ai nhận electron cuối cùng? | Bị tắc, ngừng tạo ATP | @o2
? Cyanide giết người rất nhanh vì sao? | Nó chặn ở đâu? | Chặn chuỗi truyền electron nên tế bào hết ATP | @cn
? Màng bị thủng để H+ chảy tự do thì ATP ra sao? | Nước hồ rò hết thì tua-bin có quay không? | Không tạo được ATP, năng lượng thành nhiệt | @dnp

# ENGINE_CYCLOHEXANE
T: Vòng sáu carbon gập như chiếc ghế tựa. Mỗi carbon có một liên kết dựng đứng gọi là trục và một liên kết chĩa ngang gọi là xích đạo.
H: Vòng lật từ ghế này sang ghế kia, liên kết trục thành xích đạo và ngược lại. Nhóm thế to thích chỗ xích đạo vì rộng rãi hơn.
V: Chiếc ghế bố gập: bẻ một đầu lên, đầu kia xuống.
? Vì sao vòng không nằm phẳng? | Góc thích hợp của carbon là bao nhiêu độ? | Để góc gần 109,5° và tránh che khuất | @ang
? Nhóm methyl ở vị trí nào bền hơn? | Chỗ nào ít va chạm hơn? | Xích đạo | @eq
? Khi vòng lật thì liên kết trục thành gì? | Ghế lật ngược. | Thành xích đạo | @ax

# ENGINE_SIGNAL
T: Màng tế bào nằm ngang, trên màng có thụ thể. Bên ngoài là phân tử tín hiệu, bên trong là dãy các phân tử truyền tin nối tiếp nhau.
H: Tín hiệu gắn vào thụ thể, thụ thể đổi hình và kích hoạt chất tiếp theo. Mỗi bước một phân tử kích hoạt nhiều phân tử nên tín hiệu lớn dần.
V: Một người gõ cửa, chủ nhà đánh thức ba người, mỗi người lại đánh thức ba người nữa.
? Hormone có cần chui vào tế bào mới gây tác dụng không? | Người gõ cửa có cần vào nhà không? | Không nhất thiết, nhiều loại chỉ gắn vào thụ thể trên màng | @lig
? Vì sao lượng rất nhỏ hormone gây đáp ứng lớn? | Mỗi bước nhân lên mấy lần? | Vì tín hiệu được khuếch đại qua từng bước | @camp
? Vì sao chỉ một số tế bào đáp ứng với một hormone? | Nhà nào có chuông mới nghe gõ. | Chỉ tế bào có thụ thể phù hợp | @gpcr

# ENGINE_OXYZ
T: Ba trục tọa độ trong không gian, một mặt cầu và một mặt phẳng. Nếu mặt phẳng cắt mặt cầu thì chỗ cắt là một đường tròn.
H: Đẩy mặt phẳng ra xa tâm, đường tròn giao tuyến nhỏ dần, co lại một điểm khi tiếp xúc rồi biến mất.
V: Cắt quả cam: cắt qua giữa thì lát to nhất, cắt gần vỏ thì lát bé tí.
? Mặt phẳng tiếp xúc mặt cầu khi nào? | So khoảng cách từ tâm với bán kính. | Khi khoảng cách từ tâm bằng bán kính | @d
? Đường tròn giao tuyến lớn nhất khi mặt phẳng đi qua đâu? | Lát cam to nhất. | Qua tâm | @r
? Từ khoảng cách và bán kính tính bán kính giao tuyến bằng định lí nào? | Tìm tam giác vuông có cạnh huyền là bán kính mặt cầu. | Pythagore | @H

# ENGINE_LATTICE
T: Ô mạng là hình lập phương, các quả cầu nguyên tử nằm ở đỉnh, và tùy kiểu mạng thì có thêm ở tâm khối hoặc tâm các mặt.
H: Nguyên tử ở đỉnh thuộc chung 8 ô, ở mặt thuộc chung 2 ô, ở tâm khối thuộc riêng một ô. Cộng các phần lại là số nguyên tử của ô.
V: Xếp cam trong thùng: xếp so le thì đặc hơn xếp thẳng hàng.
? Ô lập phương tâm khối có mấy nguyên tử? | 8 đỉnh, mỗi đỉnh một phần tám, cộng thêm giữa. | 2 | @nb
? Ô lập phương tâm mặt có mấy nguyên tử? | 6 mặt, mỗi mặt một nửa. | 4 | @nf
? Kiểu nào đặc khít hơn: tâm khối hay tâm mặt? | So 68% với 74%. | Tâm mặt | @eta

# ENGINE_REVOLUTION
T: Một đường cong quay quanh trục nằm ngang tạo thành khối tròn như cái bình. Khối được cắt thành nhiều đĩa mỏng xếp cạnh nhau.
H: Cộng thể tích các đĩa thì được gần đúng thể tích khối, đĩa càng mỏng càng đúng.
V: Bàn xoay làm gốm: tay giữ yên một đường cong, đất quay thành cái bình. Chồng đồng xu cũng là các đĩa như vậy.
? Mỗi đĩa là hình gì, bán kính bằng gì? | Chiều cao đường cong tại chỗ đó. | Hình trụ mỏng, bán kính bằng giá trị hàm số | @f
? Bán kính gấp đôi thì thể tích đĩa gấp mấy? | Diện tích hình tròn theo bình phương bán kính. | Gấp bốn | @S
? Cắt mỏng hơn thì sai lệch thế nào? | Bậc thang mịn hơn. | Nhỏ dần về không | @err

# ENGINE_DYNGEO
T: Tam giác ABC, ba đỉnh kéo được. Bên trong và xung quanh là các điểm đặc biệt: trọng tâm, trực tâm, tâm đường tròn ngoại tiếp, và các đường nối chúng.
H: Kéo một đỉnh, mọi thứ chạy theo, nhưng có những quan hệ không bao giờ đổi, ví dụ trọng tâm luôn chia trung tuyến theo tỉ lệ hai phần ba.
V: Đặt tấm bìa tam giác lên đầu ngón tay: chỗ giữ thăng bằng được là trọng tâm.
? Trực tâm nằm ở đâu khi tam giác vuông? | Hai đường cao trùng với gì? | Tại đỉnh góc vuông | @H
? Tâm đường tròn ngoại tiếp cách đều cái gì? | Nó đi qua ba điểm nào? | Ba đỉnh | @O
? Trọng tâm, trực tâm và tâm ngoại tiếp có quan hệ gì? | Nối chúng lại thử. | Thẳng hàng trên đường Euler | @eul

# ENGINE_BIO_DNA
T: Hai sợi xoắn quanh nhau như cầu thang xoắn ốc, mỗi bậc thang là một cặp base. Có thể tách dần hai sợi ra từ một đầu.
H: A luôn bắt với T bằng 2 liên kết, G luôn bắt với C bằng 3 liên kết. Khi nhân đôi, hai sợi tách ra như mở khóa kéo.
V: Cầu thang xoắn: hai tay vịn là hai mạch, bậc thang là cặp base. Sờ theo tay vịn thì em cứ đi vòng lên.
? Biết một mạch là A T G C thì mạch kia là gì? | Ai bắt cặp với ai? | T A C G | @at
? DNA có nhiều cặp G với C thì khó tách hơn, vì sao? | Đếm số liên kết mỗi cặp. | Vì có 3 liên kết hydrogen mỗi cặp | @gc
? Trong DNA mạch kép, A chiếm 20% thì G chiếm bao nhiêu? | A bằng T, G bằng C, tổng 100%. | 30% | @H

# ENGINE_BIO_LEAF
T: Lá cây dưới ánh sáng, có khí khổng nhận khí carbon dioxide và nhả oxygen, bên cạnh là đồ thị cường độ quang hợp.
H: Sáng hơn thì quang hợp mạnh hơn tới một mức. Ấm vừa phải là tốt nhất, nóng quá thì khí khổng khép và enzyme yếu đi.
V: Bếp ăn: lửa là ánh sáng, nguyên liệu là nước và khí carbon dioxide, món ăn là đường. Thiếu một thứ là bếp chậm lại.
? Oxygen cây nhả ra lấy từ nước hay từ khí carbon dioxide? | Phân tử nào bị tách ở pha sáng? | Từ nước | @R
? Trời rất nóng thì quang hợp giảm, vì sao? | Cửa nào khép lại? | Khí khổng khép và enzyme giảm hoạt tính | temperature=45;@st
? Tăng ánh sáng mà quang hợp không tăng nữa thì cần thêm gì? | Còn nguyên liệu nào thiếu? | Khí carbon dioxide hoặc nhiệt độ thích hợp | light=100;@I

# ENGINE_BIO_HEART
T: Quả tim co bóp theo nhịp, kèm đồ thị áp suất trong tâm thất trái và động mạch chủ theo thời gian.
H: Tâm thất bóp, áp suất vọt lên, van động mạch mở và máu phun ra. Tâm thất giãn, áp suất tụt, van đóng lại và máu từ tâm nhĩ đổ xuống.
V: Nắm tay lại rồi mở ra 75 lần mỗi phút, đó là việc tim em làm cả đời.
? Nhịp tim 75 lần mỗi phút thì một chu kì dài bao lâu? | 60/75. | 0,8 s | @T
? Tim đập quá nhanh có tốt không? | Thời gian đổ đầy máu còn bao nhiêu? | Không, tim không kịp đầy máu | @bpm
? Vì sao tim đập cả đời mà không mỏi? | Trong mỗi chu kì, thời gian nghỉ dài hay ngắn hơn thời gian co? | Vì thời gian giãn nghỉ dài hơn thời gian co | @CO

# ENGINE_BIO_POP
T: Đồ thị tần số allele qua các thế hệ, đi kèm tỉ lệ ba kiểu gene.
H: Không có chọn lọc thì đường nằm ngang. Chọn lọc chống kiểu gene lặn thì allele lặn giảm, lúc đầu nhanh, về sau rất chậm vì nó ẩn trong thể dị hợp.
V: Nhặt bỏ viên bi đen ra khỏi túi: lúc còn nhiều thì nhặt nhanh, còn vài viên lẫn sâu thì rất lâu mới gặp.
? Vì sao khó loại bỏ hẳn một allele lặn có hại? | Nó trốn ở kiểu gene nào? | Ẩn trong thể dị hợp | @Aa
? Không có tác nhân tiến hóa thì tần số allele thế nào? | Nhớ định luật Hardy Weinberg. | Không đổi | @p
? Chọn lọc mạnh hơn thì đường cong thế nào? | Dốc hơn hay thoải hơn? | Dốc hơn lúc đầu | @s

# ENGINE_CHEM_TITR
T: Đồ thị pH theo thể tích base thêm vào: nằm thấp và gần phẳng, rồi dựng đứng vọt lên, rồi lại gần phẳng ở trên cao. Bên cạnh là buret nhỏ giọt vào bình.
H: Lúc đầu acid còn nhiều, thêm base pH tăng rất ít. Gần điểm tương đương thì một giọt cũng làm pH nhảy vọt và chất chỉ thị đổi màu.
V: Đổ nước vào cốc đã gần tràn: đổ mãi không sao, tới giọt cuối thì tràn ra.
? Điểm tương đương nghĩa là gì? | Số mol acid và base lúc ấy thế nào? | Acid và base vừa phản ứng hết với nhau | @eq
? Vì sao gần cuối phải nhỏ từng giọt? | Đường cong ở đó dốc hay phẳng? | Vì pH nhảy rất nhanh, dễ quá tay | Vb=19;@now
? Acid mạnh với base mạnh thì pH tại điểm tương đương bằng bao nhiêu? | Trong bình chỉ còn muối trung hòa và nước. | Bằng 7 | @Veq

# ENGINE_CHEM_REACT
T: Các phân tử chuyển động và va chạm trong bình, đi kèm giản đồ năng lượng có ngọn đồi hoạt hóa.
H: Va chạm đủ mạnh và đúng hướng thì phản ứng. Nóng hơn thì nhiều va chạm đủ mạnh hơn, có xúc tác thì đồi thấp hơn.
V: Hai thẻ dán gai phải ép đủ mạnh và đúng mặt thì mới dính.
? Vì sao không phải va chạm nào cũng gây phản ứng? | Có đủ lực và đúng mặt không? | Vì cần đủ năng lượng và đúng hướng | @Ea
? Tăng nồng độ thì tốc độ thế nào? | Có nhiều hay ít lần gặp nhau hơn? | Tăng | concentration=4;@C
? Xúc tác làm thay đổi điều gì? | Đồi hay hai đầu? | Hạ năng lượng hoạt hóa, không đổi hiệu ứng nhiệt | @gain

# ENGINE_CHEM_MOL
T: Phân tử vẽ bằng quả cầu và que trong không gian, xoay được mọi phía.
H: Số nhóm electron quanh nguyên tử trung tâm quyết định hình dạng và góc liên kết.
V: Nặn đất và que tăm: 4 que cắm cách đều quanh cục đất thì thành tứ diện, dựng lên bàn đứng vững trên ba chân.
? Methane có hình dạng gì? | 4 que cách đều nhau. | Tứ diện đều
? Vì sao ammonia hình chóp mà không phẳng? | Trên nitrogen còn cặp electron nào? | Vì có một cặp electron riêng đẩy xuống
? Khí carbon dioxide thẳng hay gấp khúc? | Carbon có cặp electron riêng không? | Thẳng

# CHEM_BALANCE_SCALE
T: Chiếc cân hai đĩa: đĩa trái là các chất tham gia, đĩa phải là sản phẩm. Mỗi loại nguyên tử vẽ thành các viên cùng màu để đếm.
H: Đổi hệ số thì số viên trên đĩa đổi theo. Khi mỗi loại nguyên tử ở hai đĩa bằng nhau thì cân thăng bằng.
V: Xếp đồ chơi lắp ghép: tháo mô hình cũ ra bao nhiêu mảnh thì mô hình mới dùng đúng bấy nhiêu mảnh.
? Đốt sắt trong oxygen tạo Fe₂O₃, mỗi phân tử sản phẩm cần mấy nguyên tử sắt? | Đọc chỉ số đứng sau chữ Fe. | 2 nguyên tử
? Vì sao chỉ được đổi hệ số, không được đổi chỉ số trong công thức? | Đổi H₂O thành H₂O₂ thì còn là nước không? | Vì đổi chỉ số là thành chất khác
? Cân bằng xong thì khối lượng hai bên thế nào? | Số nguyên tử mỗi loại hai bên ra sao? | Bằng nhau

# CHEM_REACTION
T: Dụng cụ thí nghiệm đặt giữa bàn, các lọ hóa chất ghi công thức đứng bên cạnh. Nhãn nổi trên hình chỉ khí bay ra, chất rắn tạo thành và nhiệt độ.
H: Các chất gặp nhau thì liên kết cũ đứt ra, các nguyên tử nối lại theo cách khác thành chất mới. Dấu hiệu là đổi màu, có khí, có chất rắn mới hoặc nóng lên.
V: Thả viên sủi vào cốc nước: tay cầm cốc thấy lạnh, tai nghe tiếng xèo của khí thoát ra.
? Dấu hiệu nào cho biết đã có chất mới tạo thành? | Để ý màu, bọt khí, chất rắn và nhiệt độ trước và sau. | Đổi màu, có khí, có kết tủa hoặc tỏa nhiệt
? Khối lượng các chất trước và sau phản ứng thế nào nếu làm trong bình kín? | Có nguyên tử nào mất đi hay sinh thêm không? | Bằng nhau
? Muốn phản ứng xảy ra nhanh hơn thì làm thế nào? | Nghĩ tới nhiệt độ, nồng độ, độ nhỏ của hạt. | Đun nóng, tăng nồng độ, nghiền nhỏ chất rắn

# CHEM_SN2_MECHANISM
T: Nguyên tử carbon ở giữa. Nhóm tấn công tiến tới từ một phía, nhóm rời đi ở phía đối diện. Bên cạnh là giản đồ năng lượng có một đỉnh.
H: Nhóm tấn công tới gần thì liên kết mới hình thành cùng lúc liên kết cũ yếu dần, ba nhóm còn lại lật sang phía kia. Chỉ có một bước.
V: Chiếc ô bị gió thổi lật ngược: các nan ô cùng bật sang phía bên kia.
? Nhóm tấn công tới từ phía nào so với nhóm rời đi? | Chỗ nào còn trống để vào? | Phía sau lưng, đối diện nhóm rời đi
? Carbon có nhiều nhóm to xung quanh thì phản ứng nhanh hay chậm? | Lối vào rộng hay hẹp? | Chậm vì bị cản trở không gian
? Sau phản ứng, cấu hình quanh carbon thay đổi thế nào? | Nhớ chiếc ô. | Bị đảo ngược

`;
