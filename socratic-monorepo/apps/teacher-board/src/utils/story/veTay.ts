/** Hình thầy cô vẽ tay (hình nào mượn nguyên cảnh của mô hình có sẵn thì dùng lời của mô hình đó, xem `KINDS[…].as`). Bố cục do người vẽ quyết định nên `T` tả cách đọc hình; số liệu cụ thể do mô hình tự đọc. */
export const VE_TAY = String.raw`
# PHYS_CIRCUIT_SKETCH
T: Mạch điện giữ đúng chỗ thầy cô đã vẽ: nguồn, dây dẫn và các linh kiện nối với nhau thành vòng kín. Các hạt nhỏ chạy trong dây theo chiều dòng điện: chỗ dòng lớn thì chạy nhanh, chỗ hở mạch thì đứng yên. Đèn nhận công suất lớn thì sáng mạnh, nhỏ thì mờ.
H: Mạch khép kín thì dòng điện đi từ cực dương của nguồn, qua các linh kiện rồi về cực âm. Gặp chỗ rẽ thì dòng chia ra, nhánh dễ đi được phần nhiều hơn. Chỗ nào hở, như khóa đang mở, thì cả phần mạch ấy ngừng.
V: Dòng nước trong ống: điện trở là đoạn ống hẹp, nối tiếp là đi qua lần lượt, song song là chia thành hai ống cùng lúc.
? Nếu mở khóa hoặc tháo một bóng đèn thì những chỗ nào mất điện? | Lần theo đường đi của dòng điện, có còn vòng kín nào không? | Chỉ các phần không còn vòng kín
? Ampe kế phải mắc thế nào với linh kiện cần đo, còn vôn kế? | Cái nào đo thứ chảy qua, cái nào đo độ chênh hai đầu? | Ampe kế nối tiếp, vôn kế song song
? Tăng một điện trở nối tiếp thì dòng qua nguồn tăng hay giảm? | Đường đi khó hơn hay dễ hơn? | Giảm

# DRAWN_SOLENOID
T: Cuộn dây nằm ở chỗ thầy cô vừa vẽ, nối với nguồn điện. Lõi sắt ở một phía cuộn dây và đẩy được vào lòng cuộn.
H: Có dòng điện, cuộn dây thành nam châm và hút lõi sắt vào, lõi càng vào sâu thì từ trường càng mạnh.
V: Đưa chiếc đinh lại gần nam châm: tay thấy bị kéo đi, càng gần càng khó giữ.
? Đưa lõi sắt vào thì từ trường mạnh lên hay yếu đi? | Sắt có thành nam châm khi ở trong cuộn dây không? | Mạnh lên nhiều
? Đổi chiều dòng điện thì lõi có bị đẩy ra không? | Cực của lõi có đổi theo không? | Không, vẫn bị hút
? Muốn nam châm khỏe hơn thì làm những cách nào? | Dòng điện, số vòng dây, lõi. | Tăng dòng, thêm vòng dây, có lõi sắt

# DRAWN_LEVER
T: Thanh đòn tựa trên điểm đỡ, các vật và các lực đặt đúng chỗ đã vẽ.
H: Mỗi lực làm thanh quay quanh điểm tựa, tác dụng bằng độ lớn của lực nhân khoảng cách tới điểm tựa. Chiều nào mạnh hơn thì thanh quay theo chiều ấy.
V: Chơi bập bênh: bạn nhẹ ngồi xa hơn thì cân được bạn nặng.
? Muốn nâng vật nặng bằng lực nhỏ thì đặt điểm tựa gần đâu? | Cánh tay đòn của vật nặng nên dài hay ngắn? | Gần vật nặng
? Hai bạn 30 kg và 40 kg ngồi bập bênh, ai phải ngồi gần trục hơn? | So hai tích. | Bạn 40 kg
? Vật đặt đúng điểm tựa có làm thanh quay không? | Khoảng cách bằng bao nhiêu? | Không

# DRAWN_INCLINE
T: Vật nằm trên mặt dốc đã vẽ, các mũi tên lực xuất phát từ vật: trọng lực chỉ thẳng xuống, phản lực vuông góc mặt dốc; dốc nhám thì có thêm ma sát dọc mặt dốc.
H: Phần trọng lực dọc dốc kéo vật xuống. Nó lớn hơn ma sát nghỉ cực đại thì khối hộp trượt nhanh dần, nhỏ hơn thì đứng yên. Viên bi thì dốc nào cũng lăn xuống.
V: Nâng dần một đầu quyển sách có cục tẩy ở trên cho tới khi cục tẩy trượt.
? Dốc nghiêng hơn thì phần ép vào mặt dốc tăng hay giảm? | Dốc dựng đứng thì vật còn ép không? | Giảm
? Vật đứng yên trên dốc thì ma sát bằng bao nhiêu? | Các lực dọc dốc phải thế nào? | Bằng đúng phần trọng lực kéo dọc dốc
? Vật nặng gấp đôi thì gia tốc trượt có gấp đôi không? | Khối lượng có triệt tiêu không? | Không, như nhau

# DRAWN_PENDULUM
T: Vật nhỏ treo ở đầu dây dưới điểm treo đã vẽ, đung đưa sang hai bên.
H: Vật nhanh nhất ở điểm thấp nhất, dừng một thoáng ở hai biên. Dây càng dài thì đung đưa càng chậm.
V: Cầm móc khóa treo dây rồi lắc: rút ngắn dây lại thì nó lắc nhanh hơn hẳn.
? Muốn con lắc chạy chậm lại thì đổi cái gì? | Vật nặng hay dây dài? | Tăng chiều dài dây
? Dây dài gấp bốn thì chu kì gấp mấy? | Căn bậc hai của 4. | Gấp đôi
? Vật nặng hơn thì chu kì có đổi không? | Thử với hai vật khác nhau. | Không

# DRAWN_SPRING
T: Lò xo một đầu gắn cố định, đầu kia gắn vật như hình đã vẽ. Vật chạy qua lại quanh vị trí cân bằng.
H: Kéo ra thì lò xo kéo về, ép vào thì lò xo đẩy ra. Vật vượt qua vị trí cân bằng vì còn đà, rồi lại bị kéo về, cứ thế lặp lại.
V: Kéo sợi chun rồi thả: tay thấy lực càng mạnh khi kéo càng dài.
? Lực đàn hồi lớn nhất ở đâu? | Chỗ nào lò xo biến dạng nhiều nhất? | Ở biên
? Vật nặng hơn thì dao động nhanh hay chậm? | Kéo cái xe nặng có nhanh nhẹn không? | Chậm hơn
? Lò xo cứng hơn thì chu kì thế nào? | Nó giật về mạnh hơn. | Ngắn hơn

# DRAWN_BUOY
T: Bình chất lỏng và vật nằm đúng chỗ đã vẽ. Mũi tên lực đẩy chỉ lên, mũi tên trọng lượng chỉ xuống.
H: Vật nặng hơn phần chất lỏng nó chiếm chỗ thì chìm, nhẹ hơn thì nổi lên tới khi phần chìm vừa đủ đỡ trọng lượng.
V: Ấn quả bóng xuống chậu nước, tay thấy nước đẩy lên rất mạnh.
? Vật nổi yên thì lực đẩy so với trọng lượng thế nào? | Nó có đang chuyển động không? | Bằng nhau
? Vì sao tàu thép nổi được? | Tính cả khoang rỗng thì trung bình nặng hay nhẹ hơn nước? | Vì chiếm chỗ nhiều nước hơn trọng lượng của nó
? Nước biển và nước ngọt, bơi ở đâu dễ nổi hơn? | Nước nào nặng hơn? | Nước biển

# DRAWN_PULLEY
T: Các ròng rọc, dây và vật nặng nằm đúng như hình vẽ. Mũi tên ở đầu dây là lực kéo.
H: Kéo dây xuống thì vật đi lên. Ròng rọc cố định chỉ đổi hướng kéo. Mỗi ròng rọc động chia đôi lực nhưng phải kéo dây dài gấp đôi.
V: Kéo gàu nước giếng qua ròng rọc: kéo xuống dễ hơn nhấc thẳng lên.
? Dùng ròng rọc động có được lợi về công không? | Lực giảm một nửa, quãng đường thì sao? | Không, thiệt quãng đường bấy nhiêu
? Đếm số đoạn dây đỡ vật để làm gì? | Trọng lượng được chia cho ai? | Mỗi đoạn chịu một phần bằng nhau
? Ròng rọc cố định có lợi gì? | Kéo xuống hay nhấc lên dễ hơn? | Đổi hướng lực cho thuận tay

# DRAWN_RIG
T: Các vật, dây, ròng rọc, mặt dốc nối với nhau đúng như hình vẽ. Mỗi vật mang mũi tên lực của nó, mỗi dây có một lực căng.
H: Khi thả ra, phía bị kéo mạnh hơn đi xuống hoặc trượt đi, phía kia bị dây kéo theo. Dây không giãn nên các vật nối nhau cùng nhanh như nhau.
V: Hai đội kéo co cầm chung một sợi dây: bên mạnh hơn lùi lại, bên kia bị lôi theo cùng tốc độ.
? Vì sao hai vật nối bằng dây không giãn có cùng độ lớn gia tốc? | Dây có dài ra được không? | Vì trong cùng thời gian chúng đi những đoạn bằng nhau | chạy
? Lực căng dây có bằng trọng lượng của vật đang rơi xuống không? | Vật đang nhanh dần xuống thì lực nào lớn hơn? | Không, nhỏ hơn trọng lượng
? Muốn cả hệ đứng yên thì cần điều kiện gì? | Hai phía kéo nhau thế nào, có ma sát không? | Lực kéo hai phía chênh nhau không quá ma sát nghỉ cực đại

# DRAWN_LENS
T: Trục chính nằm ngang, thấu kính dựng đứng, vật là cây nến ở đúng chỗ đã vẽ. Các tia sáng từ ngọn nến qua kính, chỗ chúng gặp nhau là chỗ có ảnh.
H: Với kính hội tụ, dời vật lại gần tiêu điểm thì ảnh chạy ra xa và to lên, qua tiêu điểm thì ảnh lật sang cùng phía với vật và cùng chiều.
V: Đưa kính lúp từ trang giấy ra xa mắt dần: chữ to lên rồi lộn ngược.
? Ảnh thật và ảnh ảo khác nhau ở điểm nào? | Có hứng được lên màn không? | Ảnh thật hứng được trên màn
? Vật nằm trong khoảng tiêu cự của thấu kính hội tụ thì ảnh thế nào? | Nhớ kính lúp. | Ảo, cùng chiều, lớn hơn vật
? Thấu kính phân kì có cho ảnh thật của vật thật không? | Tia ló chụm lại hay xòe ra? | Không

# DRAWN_BENCH
T: Trên cùng một trục nằm ngang có vật và nhiều dụng cụ quang xếp theo thứ tự đã vẽ: thấu kính, gương. Tia sáng đi lần lượt qua từng dụng cụ, mỗi chỗ gặp nhau là một ảnh.
H: Ảnh do dụng cụ thứ nhất tạo ra trở thành vật của dụng cụ thứ hai, cứ thế tiếp tục. Dời một dụng cụ thì mọi ảnh phía sau đều đổi.
V: Trò chuyền tin: người sau chỉ nghe được điều người ngay trước nói lại.
? Vật của thấu kính thứ hai là gì? | Nó nhận tia sáng từ đâu tới? | Ảnh do thấu kính thứ nhất tạo ra
? Số phóng đại của cả hệ tính thế nào? | Phóng 2 lần rồi phóng tiếp 3 lần. | Nhân các số phóng đại với nhau
? Hai thấu kính ghép sát thì tương đương với cái gì? | Độ tụ cộng lại thế nào? | Một thấu kính có độ tụ bằng tổng hai độ tụ

# DRAWN_MIRROR
T: Mặt gương ở đúng chỗ đã vẽ, đường nét đứt vuông góc với gương là pháp tuyến. Tia tới đi vào một bên pháp tuyến, tia phản xạ đi ra bên kia.
H: Xoay tia tới thì tia phản xạ xoay theo, hai góc với pháp tuyến luôn bằng nhau. Giữ nguyên đèn mà quay gương thì tia phản xạ quét nhanh gấp đôi gương.
V: Đập quả bóng xuống sàn chếch bao nhiêu thì nó nảy ra chếch bấy nhiêu ở phía bên kia.
? Tia tới vuông góc với gương thì tia phản xạ đi đâu? | Góc tới bằng mấy? | Quay ngược lại đường cũ
? Góc tới tính từ mặt gương hay từ pháp tuyến? | Đường nét đứt để làm gì? | Từ pháp tuyến
? Gương quay đi 10° thì tia phản xạ quay bao nhiêu? | Góc tới và góc phản xạ cùng đổi. | 20°

# DRAWN_REFRACTION
T: Đường nằm ngang là mặt phân cách hai môi trường, đường nét đứt vuông góc với nó là pháp tuyến. Tia sáng tới mặt phân cách thì gãy khúc.
H: Sang môi trường chiết suất lớn hơn, như từ không khí vào nước, tia gãy lại gần pháp tuyến. Sang môi trường chiết suất nhỏ hơn thì gãy ra xa, tới một góc nào đó thì không ra được nữa mà phản xạ hết.
V: Đẩy xe từ sân gạch xéo vào bãi cát: bánh chạm cát trước bị chậm lại nên xe quay hướng.
? Chiếc thìa trong cốc nước trông như bị gãy, vì sao? | Tia sáng từ phần chìm ra mắt đi thẳng không? | Vì ánh sáng khúc xạ khi ra khỏi nước
? Khi nào xảy ra phản xạ toàn phần? | Đi từ môi trường nào sang môi trường nào? | Từ chiết suất lớn sang nhỏ và góc tới lớn hơn góc tới hạn
? Tia tới vuông góc mặt phân cách thì có gãy không? | Hai bánh xe chạm cát cùng lúc. | Không

# DRAWN_PATH
T: Tia sáng đi qua hình đã vẽ: các lớp trong suốt, lăng kính hoặc các gương. Ở mỗi mặt gặp phải, tia gãy hoặc bật lại, góc ghi ngay tại chỗ đó.
H: Theo từng chặng: gặp mặt nào thì áp dụng định luật tại mặt ấy, rồi đi tiếp tới mặt sau. Đổi góc tới đầu tiên thì cả đường đi đổi theo.
V: Bi-a: bi chạm băng thứ nhất rồi băng thứ hai, muốn biết điểm cuối phải lần theo từng lần chạm.
? Tia đi qua tấm kính có hai mặt song song thì ló ra theo hướng nào? | Gãy vào rồi gãy ra ngược lại. | Song song với tia tới, chỉ bị dời ngang
? Lăng kính bẻ tia sáng về phía nào? | Nhìn chỗ dày hơn. | Về phía đáy
? Vì sao ánh sáng trắng qua lăng kính tách ra thành nhiều màu? | Màu nào gãy nhiều hơn? | Vì chiết suất khác nhau với mỗi màu

# DRAWN_MOTION
T: Trục ngang là thời gian, trục đứng là đại lượng ghi trên trục đã vẽ. Đường gấp khúc hoặc cong là chuyển động, một chấm chạy trên đường cùng lúc với vật.
H: Mỗi đoạn là một kiểu chuyển động: nằm ngang, đi lên, đi xuống. Độ dốc và diện tích dưới đường đều có nghĩa.
V: Miết ngón tay dọc đường vẽ: chỗ dốc là đổi nhanh, chỗ phẳng là không đổi.
? Trên đồ thị vận tốc, đoạn nằm ngang nghĩa là vật đứng yên hay chạy đều? | Vận tốc bằng bao nhiêu ở đó? | Chạy đều, chỉ đứng yên khi vận tốc bằng không
? Quãng đường tìm ở đâu trên đồ thị vận tốc? | Nhân bề cao với bề ngang. | Diện tích dưới đồ thị
? Đoạn đồ thị đi xuống nghĩa là gì? | Vận tốc đang tăng hay giảm? | Vận tốc giảm dần

# DRAWN_ENERGY
T: Đường năng lượng đi từ mức của chất đầu bên trái, leo lên đỉnh rồi xuống mức của sản phẩm bên phải, đúng độ cao đã vẽ.
H: Chất đầu phải được cấp đủ năng lượng để vượt đỉnh. Sau đỉnh, năng lượng tỏa ra khi đi xuống.
V: Đẩy hòn đá qua gò đất: phải gắng sức tới đỉnh gò, qua đỉnh rồi thì nó tự lăn xuống.
? Sản phẩm nằm thấp hơn chất đầu thì phản ứng tỏa hay thu nhiệt? | Phần chênh lệch đi đâu? | Tỏa nhiệt
? Xúc tác thay đổi phần nào của hình? | Hai đầu có dời không? | Chỉ đỉnh thấp xuống
? Năng lượng hoạt hóa đo từ đâu tới đâu? | Đứng ở chân đồi nhìn lên. | Từ chất đầu tới đỉnh

# DRAWN_ORGANIC
T: Bên trái là công thức khung đã vẽ: mỗi góc và mỗi đầu mạch là một nguyên tử carbon, hai vạch song song là liên kết đôi, chữ ở đầu mạch là nhóm chức. Bên phải là chính phân tử ấy dựng bằng quả cầu và thanh nối, xoay được.
H: Đếm góc để ra số carbon, thêm hydrogen cho đủ bốn liên kết mỗi carbon thì ra công thức phân tử.
V: Bộ que ghép: mỗi mấu nối có đúng bốn lỗ cắm.
? Mỗi góc trên hình là nguyên tử gì? | Vì sao không ghi chữ? | Carbon
? Liên kết đôi làm số hydrogen tăng hay giảm? | Mỗi carbon chỉ có bốn chỗ. | Giảm
? Nhóm chức quyết định điều gì? | Alcohol và ether cùng công thức phân tử nhưng khác gì? | Tính chất hóa học

# DRAWN_BOHR
T: Hạt nhân ở giữa, các vòng tròn quanh nó là các lớp electron, các chấm trên vòng là electron.
H: Lớp trong đầy trước: 2 electron, rồi 8, rồi tiếp tục ra ngoài. Lớp ngoài cùng quyết định tính chất hóa học.
V: Rạp hát: hàng ghế gần sân khấu kín chỗ trước.
? Nguyên tử có 11 electron thì lớp ngoài cùng có mấy? | Trừ đi 2 rồi trừ 8. | 1
? Nguyên tử có 7 electron ngoài cùng thích cho hay nhận? | Đủ 8 thì gần hơn cách nào? | Nhận thêm 1
? Các nguyên tố cùng nhóm giống nhau ở điểm nào? | Nhìn vòng ngoài. | Số electron lớp ngoài cùng

# DRAWN_GROWTH
T: Trục ngang là thời gian, trục đứng là số cá thể. Đường đã vẽ có dạng chữ J hoặc chữ S, có thể có vạch ngang là sức chứa.
H: Còn rộng chỗ thì càng đông càng tăng nhanh, đường vọt lên thành chữ J. Môi trường có giới hạn thì gần tới sức chứa đường chậm lại rồi dừng quanh vạch đó, thành chữ S.
V: Khách vào một căn phòng nhỏ: lúc đầu ào ào, sau phải có người ra mới có người vào.
? Đường chữ S phẳng ra vì sao? | Thức ăn và chỗ ở còn đủ không? | Vì chạm sức chứa của môi trường
? Lúc nào quần thể tăng nhanh nhất? | Tìm chỗ dốc nhất. | Khi số cá thể bằng nửa sức chứa
? Muốn khai thác cá lâu dài thì nên giữ đàn ở mức nào? | Mức nào đẻ nhanh nhất? | Quanh nửa sức chứa

# DRAWN_PEDIGREE
T: Hình vuông là nam, hình tròn là nữ, tô đỏ sẫm là mắc bệnh. Gạch ngang nối vợ chồng, gạch xuống dẫn tới các con, đời trên ở trên, đời dưới ở dưới.
H: Lần theo từng gia đình nhỏ để loại dần các giả thuyết về gene gây bệnh.
V: Kể chuyện gia đình từ ông bà tới cháu, đời nào ở tầng ấy.
? Bố mẹ khỏe sinh con bệnh thì gene bệnh trội hay lặn? | Bố mẹ có đang giấu gene không? | Lặn
? Con gái bệnh mà bố khỏe thì gene lặn có nằm trên X không? | Bố cho con gái X nào? | Không, vậy nằm trên nhiễm sắc thể thường
? Người khỏe có em bị bệnh lặn thì có chắc mang gene bệnh không? | Đã biết người ấy khỏe thì loại đi ô nào? | Không chắc, xác suất hai phần ba

# DRAWN_THROW
T: Vật xuất phát ở điểm đã vẽ, đường cong là quỹ đạo tới khi chạm đất.
H: Phương đứng chịu trọng lực, phương ngang đi đều nếu bỏ qua lực cản, ghép lại thành đường cong. Có lực cản thì vật chậm dần theo phương ngang nên rơi gần hơn.
V: Hất hòn bi khỏi mép bàn: nó vừa đi ra xa vừa rơi xuống.
? Hai viên bi cùng rời mép bàn, một viên được hất ngang, một viên thả rơi. Viên nào chạm đất trước? | Phương đứng của hai viên có khác nhau không? | Cùng lúc | chạy
? Ở điểm cao nhất, gia tốc bằng bao nhiêu? | Trọng lực có tạm nghỉ không? | Vẫn bằng g
? Muốn vật bay xa hơn thì đổi gì? | Tốc độ, góc, độ cao. | Tăng tốc độ ném hoặc chọn góc hợp lí

# DRAWN_PUSH
T: Vật trên mặt sàn ngang, mũi tên lực kéo theo hướng đã vẽ, mũi tên ma sát ngược lại.
H: Kéo nhẹ thì ma sát nghỉ vừa bằng lực kéo và vật đứng yên. Kéo mạnh quá ngưỡng thì vật trượt nhanh dần, còn ma sát trượt giữ nguyên, không lớn theo lực kéo nữa. Xe có bánh chỉ chịu ma sát lăn, nhỏ hơn nhiều, nên kéo nhẹ cũng chạy.
V: Đẩy cái tủ: ấn nhẹ thì nó không nhúc nhích, phải ấn mạnh quá một mức nào đó nó mới trượt.
? Kéo 10 N mà vật chưa trượt thì ma sát nghỉ là bao nhiêu? | Vật đứng yên thì hợp lực bằng mấy? | 10 N
? Kéo chếch lên có lợi gì? | Vật ép xuống sàn nhiều hay ít hơn? | Giảm lực ép nên giảm ma sát
? Vật đang chạy đều thì lực kéo và ma sát thế nào? | Có gia tốc không? | Bằng nhau

# DRAWN_FORCES
T: Hai mũi tên lực chung gốc đúng hướng đã vẽ, hình bình hành dựng trên chúng, đường chéo là hợp lực.
H: Góc giữa hai lực nhỏ thì hợp lực lớn, góc lớn thì hợp lực nhỏ.
V: Hai người kéo chung một chiếc thuyền từ hai bờ kênh.
? Hai lực vuông góc 3 N và 4 N cho hợp lực bao nhiêu? | Tam giác vuông. | 5 N
? Hợp lực có thể nhỏ hơn mỗi lực thành phần không? | Cho hai người kéo gần ngược nhau. | Có
? Muốn giữ vật đứng yên thì cần thêm lực nào? | Bằng bao nhiêu, hướng nào? | Lực bằng và ngược hướng với hợp lực

# DRAWN_SUM
T: Nhiều mũi tên lực cùng xuất phát từ một điểm theo đúng các hướng đã vẽ. Hợp lực là mũi tên đậm.
H: Tách mỗi lực thành phần ngang và phần đứng, cộng riêng từng phương rồi ghép lại thành hợp lực.
V: Nhiều bạn cùng kéo một chiếc vòng bằng dây: vòng đi về phía mạnh hơn, đứng yên khi mọi phía cân nhau.
? Hợp lực bằng không thì vật thế nào? | Có chắc là đứng yên không? | Đứng yên hoặc chuyển động thẳng đều
? Vì sao nên tách lực theo hai phương vuông góc? | Phần ngang có giúp gì cho phần đứng không? | Vì hai phương không ảnh hưởng nhau, cộng dễ hơn
? Nối đuôi các mũi tên mà khép kín thành vòng thì sao? | Điểm cuối trùng điểm đầu. | Hợp lực bằng không

# DRAWN_STRINGS
T: Vật nặng treo bằng các dây theo đúng hướng đã vẽ.
H: Các lực căng kéo lên phải vừa đủ giữ trọng lượng kéo xuống. Dây càng nằm ngang thì càng căng.
V: Hai bạn cùng xách một chiếc xô: đứng sát nhau thì nhẹ, đứng xa nhau thì mỏi tay.
? Dây phơi càng căng ngang thì dễ đứt hơn, vì sao? | Phần thẳng đứng của lực căng còn bao nhiêu? | Vì lực căng phải lớn hơn để đủ phần đỡ
? Hai dây nghiêng khác nhau, dây nào căng hơn? | Dây nào gần thẳng đứng hơn gánh nhiều hơn. | Dây gần thẳng đứng hơn
? Treo bằng hai dây thẳng đứng thì mỗi dây chịu bao nhiêu? | Vật ở chính giữa. | Một nửa trọng lượng

# DRAWN_FIELD
T: Nhiều điện tích đặt đúng chỗ đã vẽ. Điểm M dời được, tại M có mũi tên điện trường của từng điện tích và mũi tên tổng.
H: Mỗi điện tích góp một mũi tên, càng gần càng dài. Cộng tất cả lại là điện trường tại M.
V: Đứng giữa mấy chiếc quạt: gió em thấy là tổng gió của tất cả các quạt.
? Ở chính giữa hai điện tích dương bằng nhau, điện trường là bao nhiêu? | Hai mũi tên có ngược nhau không? | Bằng không
? Ba điện tích bằng nhau ở ba đỉnh tam giác đều, điện trường ở tâm thế nào? | Ba mũi tên cách đều nhau 120°. | Bằng không
? Điện trường bằng không thì điện thế có bằng không không? | Điện thế cộng như số, không có hướng. | Không nhất thiết

# DRAWN_GALVANIC
T: Hai cốc dung dịch đặt cạnh nhau, mỗi cốc nhúng một thanh kim loại. Dây dẫn phía trên nối hai thanh qua vôn kế, cầu muối hình chữ U úp bắc ngang hai cốc và nhấc lên được.
H: Kim loại hoạt động hơn tan ra và đẩy electron qua dây sang thanh kia, ở đó ion kim loại nhận electron rồi bám vào.
V: Hai bể nước cao thấp nối ống, nước tự chảy.
? Cực âm của pin là kim loại nào? | Ai nhường electron? | Kim loại hoạt động mạnh hơn
? Cầu muối để làm gì? | Hai cốc có tích điện không? | Giữ dung dịch trung hòa, khép kín mạch
? Hai kim loại càng xa nhau trong dãy điện hóa thì hiệu điện thế thế nào? | Độ cao hai bể chênh nhiều hơn. | Càng lớn

# DRAWN_LEWIS DRAWN_MOLE
T: Phân tử dựng từ công thức đã vẽ: nguyên tử là quả cầu, gạch nối là liên kết, chấm đôi là cặp electron riêng, hình dạng xòe ra đúng góc thật.
H: Các cặp electron quanh mỗi nguyên tử đẩy nhau ra xa nhất, tạo nên hình dạng và góc liên kết. Phía có độ âm điện lớn hơn hơi âm hơn.
V: Buộc mấy quả bóng bay chung một cuống: chúng tự xòe ra cách đều.
? Đếm số nhóm electron quanh nguyên tử trung tâm rồi đoán hình dạng xem sao. | Hai nhóm, ba nhóm, bốn nhóm thì xòe thế nào? | Thẳng, tam giác phẳng, tứ diện
? Cặp electron riêng làm góc liên kết rộng ra hay hẹp lại? | Nó chiếm nhiều chỗ hơn. | Hẹp lại
? Phân tử có liên kết phân cực thì cả phân tử có chắc phân cực không? | Các phía có kéo cân nhau không? | Không, nếu đối xứng thì triệt tiêu

# DRAWN_CROSS
T: Bên trái là mẹ ở trên, bố ở dưới. Bên phải là khung lai: hàng đầu là giao tử của bố, cột đầu là giao tử của mẹ, mỗi ô là một kiểu gene của con. Dưới cùng là các thanh đếm số con từng loại.
H: Hai giao tử bất kì gặp nhau với khả năng như nhau. Đếm ô là ra tỉ lệ.
V: Bốc mỗi túi một viên bi rồi ghép thành đôi.
? Bố mẹ dị hợp một cặp gene thì mấy phần con mang tính trạng lặn? | Đếm ô không có chữ hoa. | Một phần tư
? Hai cặp gene phân li độc lập thì có mấy loại giao tử từ AaBb? | Mỗi cặp có 2 cách chọn. | 4 loại
? Muốn biết cây trội là AA hay Aa thì lai với cây nào? | Cây nào không giấu được gì? | Cây aa, gọi là lai phân tích

# DRAWN_LINKAGE
T: Mỗi cơ thể có một khung riêng: bốn thanh đứng là bốn chromatid của một cặp nhiễm sắc thể tương đồng, trên mỗi thanh có chữ của hai gene; dấu gạch chéo ở giữa là chỗ bắt chéo, phía dưới là các giao tử kèm tỉ lệ. Khi có đủ hai cơ thể thì thêm khung lai và các thanh tỉ lệ kiểu hình.
H: Hai gene trên cùng một nhiễm sắc thể thường đi cùng nhau; trao đổi chéo ở một phần tế bào làm chúng đổi chỗ và tạo giao tử hoán vị.
V: Hai chuỗi hạt xâu sẵn: muốn đổi hạt cho nhau thì phải cắt cả hai chuỗi ở cùng một chỗ rồi nối chéo.
? Cơ thể dị hợp đều và dị hợp chéo có cho cùng loại giao tử liên kết không? | Nhìn xem hai chữ nào nằm chung trên một thanh. | Không, giao tử liên kết theo đúng cách xếp allele
? Giao tử hoán vị có khi nào nhiều hơn giao tử liên kết không? | Mỗi tế bào bắt chéo chỉ đổi đoạn ở hai trong bốn chromatid. | Không, nhiều nhất là bằng nhau
? Muốn đọc được giao tử của cơ thể dị hợp thì lai nó với cơ thể nào? | Cơ thể nào chỉ góp allele lặn? | Cơ thể đồng hợp lặn, gọi là lai phân tích

# DRAWN_LINKAGE3
T: Phía trên là một cặp nhiễm sắc thể tương đồng nằm ngang, mỗi chiếc gồm hai chromatid, trên đó có ba gene đặt cách nhau theo khoảng cách bản đồ, có chỗ bắt chéo khoanh tròn. Phía dưới là bốn cột giao tử: không trao đổi, đơn đoạn I, đơn đoạn II, trao đổi kép.
H: Trao đổi chéo ở một đoạn đổi gene đầu mút; đổi ở cả hai đoạn cùng lúc chỉ đổi gene nằm giữa nên loại này hiếm nhất.
V: Hai đoàn tàu ba toa chạy song song: đổi toa cuối thì móc lại một chỗ, đổi riêng toa giữa phải móc lại hai chỗ.
? Trong tám loại giao tử, loại nào ít nhất? | Loại đó cần mấy chỗ bắt chéo cùng lúc? | Loại trao đổi chéo kép
? So loại nhiều nhất với loại ít nhất, gene đổi chỗ đứng ở đâu? | Hai gene còn lại có đi cùng nhau không? | Gene đổi chỗ nằm giữa
? Hai gene đầu mút cách nhau tính thế nào? | Đi từ đầu này tới đầu kia qua gene giữa. | Cộng hai đoạn

# DRAWN_CIRCULATION
T: Tim cắt dọc ở giữa, hai lá phổi ở trên, các cơ quan ở dưới, mạch máu nối thành hai vòng. Nửa phải của tim chứa máu nghèo oxygen, nửa trái chứa máu giàu oxygen, giữa hai nửa có vách ngăn.
H: Tim phải đẩy máu lên phổi lấy oxygen, tim trái đẩy máu giàu oxygen đi khắp người rồi máu trở về tim phải.
V: Xe đưa thư chạy hai tuyến: một tuyến về kho lấy hàng, một tuyến đi giao từng nhà.
? Máu qua tim mấy lần trong một vòng đầy đủ? | Đếm từ tâm thất trái về lại tâm thất trái. | Hai lần | chạy
? Tĩnh mạch phổi mang máu giàu hay nghèo oxygen? | Máu vừa ở đâu ra? | Giàu oxygen
? Vì sao phải ngăn nửa trái với nửa phải của tim? | Trộn lẫn thì cơ quan nhận được bao nhiêu oxygen? | Để cơ quan nhận máu nhiều oxygen nhất

# DRAWN_CHAIN
T: Các loài xếp thành hàng ngang, sinh vật sản xuất ở đầu bên trái, mũi tên đi từ loài bị ăn sang loài ăn nó. Dưới mỗi loài là cột số lượng và năng lượng, dưới cùng là lớp đất có nấm và vi khuẩn phân giải.
H: Năng lượng đi theo mũi tên, mỗi bước chỉ còn khoảng một phần mười.
V: Chuyền xô nước thủng qua nhiều người.
? Mất loài ở giữa chuỗi thì loài ngay trước và ngay sau thế nào? | Ai mất kẻ thù, ai mất thức ăn? | Loài trước tăng, loài sau giảm
? Vì sao có ít hổ mà nhiều hươu? | Năng lượng tới bậc trên còn bao nhiêu? | Vì bậc trên nhận ít năng lượng hơn
? Mũi tên chỉ từ cỏ sang thỏ hay từ thỏ sang cỏ? | Năng lượng đi từ đâu tới đâu? | Từ cỏ sang thỏ

# DRAWN_WEB
T: Mỗi loài là một hình ở đúng chỗ đã vẽ, các mũi tên nối loài bị ăn với loài ăn nó, đan thành lưới.
H: Bớt một loài thì ảnh hưởng lan khắp lưới: con mồi của nó tăng, kẻ ăn nó phải tìm thức ăn khác hoặc giảm. Loài có nhiều đường thức ăn thì ít bị ảnh hưởng hơn.
V: Mạng nhện: gảy một sợi thì cả mạng rung.
? Loài nào nếu mất đi thì ảnh hưởng nhiều nhất? | Loài nào có nhiều mũi tên nối tới hoặc đi ra nhất? | Loài nối với nhiều loài khác
? Lưới có nhiều đường thức ăn thì bền hơn hay kém bền hơn? | Mất một món thì còn món khác không? | Bền hơn
? Trong lưới, sinh vật nào chỉ có mũi tên đi ra? | Ai không ăn ai? | Sinh vật sản xuất

# DRAWN_STEPS
T: Đường năng lượng đi từ chất đầu bên trái tới sản phẩm bên phải, có nhiều ngọn đồi nối nhau. Mỗi ngọn đồi là một bước phản ứng, mỗi hố giữa hai ngọn đồi là một chất trung gian. Ngọn khó leo nhất, tô đậm, là bước chậm nhất.
H: Các phân tử phải leo lần lượt từng ngọn. Ngọn khó leo nhất giữ cả đoàn lại nên quyết định tốc độ chung. Hạ đúng ngọn ấy thì phản ứng nhanh hẳn lên.
V: Đoàn người leo qua nhiều con dốc nối nhau: cả đoàn tới nơi sớm hay muộn là do con dốc khó nhất.
? Phản ứng có ba ngọn đồi thì có mấy chất trung gian? | Đếm số hố nằm giữa các ngọn. | Hai
? Bước nào quyết định tốc độ của cả phản ứng? | So độ cao phải leo từ hố ngay trước lên đỉnh. | Bước có năng lượng hoạt hóa lớn nhất
? Hạ các ngọn đồi xuống thì enthalpy của phản ứng có đổi không? | Điểm đầu và điểm cuối có dời không? | Không
`;
