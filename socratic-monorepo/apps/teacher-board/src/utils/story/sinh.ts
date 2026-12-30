/** Sinh học. Cách viết: xem `story/index.ts`. Hình người luôn quay mặt về phía người xem: bên phải cơ thể nằm bên trái hình. */
export const SINH = String.raw`
# BIO_ECOLOGICAL_LIMITS
T: Trục ngang là nhiệt độ môi trường, trục đứng là sức sống của loài. Đường cong hình quả chuông: bằng 0 ở điểm gây chết dưới bên trái, lên cao nhất ở điểm cực thuận, rồi rơi về 0 ở điểm gây chết trên bên phải.
H: Trong khoảng thuận lợi quanh đỉnh, sinh vật sống tốt nhất. Ra xa hai bên thì yếu dần, vượt hai đầu thì chết.
V: Nước tắm: lạnh quá run, nóng quá bỏng, ở giữa là dễ chịu nhất.
? Loài nào phân bố rộng hơn: loài có giới hạn 5 °C đến 42 °C hay loài 20 °C đến 35 °C? | Loài nào chịu được nhiều nơi hơn? | Loài có giới hạn rộng hơn | tmin=0;tmax=50;@width
? Tại điểm gây chết dưới, sức sống bằng bao nhiêu? | Đường cong chạm trục ở đâu? | Bằng 0 | @tmin
? Vì sao cá nhiệt đới dễ chết khi rét đậm? | Nhiệt độ nước đã ra ngoài khoảng nào? | Vì xuống dưới giới hạn dưới của chúng | tmin=20;@lim

# BIO_DIGESTIVE_SYSTEM
T: Đi từ trên xuống: miệng ở trên cùng, ống thực quản thẳng đứng, dạ dày hình túi cong. Gan màu nâu to nằm bên trái hình, tức bên phải cơ thể, túi mật nhỏ màu lục nằm dưới gan. Tụy nằm dưới dạ dày. Ruột non cuộn ngoằn ngoèo ở giữa, ruột già là ống to viền quanh như chiếc khung, cuối cùng là hậu môn.
H: Thức ăn được nhai và trộn nước bọt ở miệng, trôi qua thực quản nhờ các đợt co bóp, được nhào với acid ở dạ dày. Xuống ruột non, dịch tụy và mật giúp phân giải hết, chất dinh dưỡng ngấm vào máu qua các lông ruột. Ruột già hút lại nước, phần còn lại thải ra ngoài.
V: Dây chuyền tháo máy ngược: từng trạm tháo nhỏ dần cho tới khi các mảnh đủ bé để lọt qua thành ruột. Đặt tay lên bụng sau bữa ăn, có khi nghe tiếng ọc ọc của ruột đang nhào trộn.
? Phần lớn chất dinh dưỡng được hấp thụ ở đâu? | Chỗ nào có diện tích bề mặt lớn nhất? | Ruột non | @small
? Mật do cơ quan nào tạo ra, và nó làm gì với mỡ? | Túi mật chỉ là nơi chứa. | Gan tạo ra, mật chia mỡ thành giọt nhỏ | @liver
? Vì sao dạ dày không tự tiêu hóa chính nó? | Có lớp gì lót ở trong? | Vì có lớp chất nhầy bảo vệ | @stomach

# BIO_GENE_ENGINEERING
T: Phía trên là đoạn DNA người có gene cần lấy được tô nổi. Phía dưới là plasmid hình vòng tròn của vi khuẩn. Các bước sau diễn ra dần sang bên phải, cuối cùng là tế bào vi khuẩn chứa vòng DNA ghép.
H: Dùng cùng một loại enzyme cắt cả gene và plasmid để hai đầu khớp nhau, dán lại bằng enzyme nối, đưa vào vi khuẩn. Vi khuẩn sinh sôi và làm ra sản phẩm của gene người, ví dụ insulin.
V: Cắt một đoạn phim rồi dán vào cuộn phim khác: hai mép phải cắt cùng kiểu răng cưa thì mới khớp.
? Vì sao phải dùng cùng một enzyme cắt cho cả gene và plasmid? | Hai đầu cắt phải thế nào mới dán được? | Để tạo các đầu dính bổ sung với nhau | step=2
? Plasmid đóng vai trò gì? | Ai chở gene vào tế bào vi khuẩn? | Thể truyền mang gene | step=1
? Làm sao biết vi khuẩn nào đã nhận plasmid? | Plasmid có mang gene kháng kháng sinh. | Nuôi trên môi trường có kháng sinh, con nào sống là đã nhận | step=5

# BIO_FEEDBACK_LOOP
T: Trục ngang là thời gian sau bữa ăn, trục đứng là nồng độ glucose trong máu. Dải xanh nằm ngang là mức bình thường. Đường cong vọt lên khỏi dải sau khi ăn rồi hạ dần trở về. Bên dưới là bốn ô: tiếp nhận, điều khiển, thực hiện, kết quả.
H: Ăn xong đường huyết tăng, tụy tiết insulin, tế bào và gan cất đường đi nên đường huyết hạ. Khi đói đường huyết giảm, tụy tiết glucagon, gan nhả đường ra. Nhờ vậy nồng độ luôn quanh một mức.
V: Người giữ thăng bằng trên dây: nghiêng trái thì ngả phải, nghiêng phải thì ngả trái.
? Tắt cơ chế điều hòa thì đường cong thế nào? | Ai còn báo cho gan cất đường? | Tăng cao và không trở về bình thường | loop=0
? Tế bào kém nhạy với insulin thì đường huyết ra sao? | Có insulin nhưng tế bào không nghe lời. | Cao và về chậm, giống đái tháo đường típ 2 | sens=0.3;@trec
? Vì sao gọi là liên hệ ngược âm? | Đáp ứng cùng chiều hay ngược chiều với thay đổi ban đầu? | Vì đáp ứng chống lại sự thay đổi | @neg

# BIO_ENZYME_ACTIVITY
T: Trục ngang là nhiệt độ, trục đứng là hoạt tính. Đường cong lên thoai thoải tới đỉnh ở nhiệt độ tối ưu rồi rơi rất dốc.
H: Ấm lên thì phân tử chuyển động nhanh hơn, gặp nhau nhiều hơn nên enzyme làm việc mạnh hơn. Nóng quá thì enzyme mất hình dạng, không còn khớp với cơ chất nữa.
V: Chìa khóa vừa ổ thì mở được. Nung chảy chìa khóa đi thì hết mở, để nguội cũng không trở lại hình cũ, như lòng trắng trứng luộc.
? Sốt cao trên 41 °C nguy hiểm vì điều gì? | Enzyme trong người hợp nhất ở bao nhiêu độ? | Enzyme bắt đầu mất hoạt tính | @drop
? Làm lạnh rồi làm ấm lại thì enzyme có hoạt động lại không? Còn đun sôi rồi để nguội? | Cái nào làm hỏng hình dạng? | Lạnh thì hồi phục được, đun sôi thì không | @tden
? Vì sao nhánh xuống dốc hơn nhánh lên? | Mất hình dạng xảy ra từ từ hay nhanh? | Vì biến tính xảy ra rất nhanh khi vượt ngưỡng | @topt

# BIO_LIGHT_COMPENSATION
T: Trục ngang là cường độ ánh sáng, trục đứng là lượng khí carbon dioxide cây hấp thụ. Đường cong bắt đầu dưới 0 ở bên trái, cắt trục tại điểm bù, đi lên rồi phẳng ra ở điểm bão hòa. Có hai đường cho hai nhóm cây C3 và C4.
H: Trong tối cây chỉ hô hấp, nhả khí carbon dioxide. Sáng dần lên, quang hợp bù vừa đủ hô hấp là điểm bù. Sáng hơn nữa cây tích lũy chất hữu cơ, tới một mức thì tăng sáng cũng không nhanh hơn.
V: Ví tiền: tiền vào bằng tiền ra là điểm bù, vào nhiều hơn ra thì mới để dành được.
? Tại điểm bù ánh sáng cây có lớn lên không? | Tiền vào và tiền ra thế nào? | Không, vì quang hợp chỉ bằng hô hấp | @comp
? Vì sao tăng ánh sáng mãi mà quang hợp không tăng thêm? | Còn thứ gì khác bị thiếu? | Vì khí carbon dioxide và enzyme trở thành giới hạn | @sat
? Hô hấp mạnh hơn thì điểm bù dời về đâu? | Cần nhiều hay ít ánh sáng hơn để bù? | Dời về phía ánh sáng mạnh hơn | rd=5;@rd

# BIO_IMMUNE_RESPONSE
T: Trục ngang là số ngày, trục đứng là lượng kháng thể. Lần đầu là một gò thấp, tới chậm. Sau lần tiếp xúc thứ hai là một đỉnh cao vọt, tới nhanh và kéo dài.
H: Lần đầu gặp mầm bệnh, cơ thể mất nhiều ngày mới làm ra kháng thể. Tế bào nhớ được giữ lại. Lần sau gặp lại, chúng phản ứng ngay và mạnh hơn nhiều.
V: Lần đầu học bơi thì chật vật, nhiều năm sau xuống nước lại bơi được ngay.
? Vaccine không gây bệnh, vậy nó cho cơ thể cái gì? | Cái gì được giữ lại sau lần gặp đầu? | Tế bào nhớ | @mem
? Vì sao có loại vaccine phải tiêm nhắc lại? | Đỉnh sau so với đỉnh trước thế nào? | Để tạo đáp ứng thứ phát mạnh và bền hơn | boost=10;@sec
? Đáp ứng lần đầu chậm vì sao? | Phải tìm được ai rồi nhân lên? | Vì cần thời gian chọn và nhân dòng lympho đặc hiệu | @pri

# BIO_ACTION_POTENTIAL
T: Trục ngang là thời gian tính bằng mili giây, trục đứng là điện thế màng. Đường nằm ngang ở khoảng âm 70 milivôn, dựng đứng vọt lên tới dương 30 rồi lao xuống, hơi thấp hơn mức nghỉ rồi trở về.
H: Kích thích đủ mạnh thì cổng sodium mở, ion sodium ùa vào làm màng đảo cực. Sau đó cổng potassium mở, ion potassium đi ra kéo điện thế trở lại.
V: Xếp quân domino: đẩy nhẹ quá thì quân đầu lắc rồi đứng yên, đẩy đủ mạnh thì đổ cả hàng, và đẩy mạnh hơn nữa thì quân cũng đổ như thế.
? Kích thích dưới ngưỡng thì có xung không? | Quân domino đầu tiên có đổ không? | Không | stim=8;@thr
? Kích thích mạnh gấp đôi ngưỡng thì xung có cao gấp đôi không? | Nhớ quy tắc tất cả hoặc không. | Không, xung cao như nhau | stim=40;@stim
? Bao myelin giúp gì cho sợi thần kinh? | Xung đi từng bước nhỏ hay nhảy cóc? | Xung nhảy cóc nên truyền nhanh hơn | myelin=1

# BIO_POPULATION_GROWTH
T: Trục ngang là thời gian, trục đứng là số cá thể. Đường chữ J vọt thẳng lên trời. Đường chữ S lúc đầu đi gần trùng với nó, sau cong lại và nằm ngang ở vạch sức chứa.
H: Lúc đầu ít cá thể, thức ăn dư thừa nên tăng rất nhanh. Càng đông thì càng thiếu chỗ và thức ăn nên tăng chậm lại, rồi dừng quanh sức chứa của môi trường.
V: Bữa tiệc trong căn phòng nhỏ: lúc đầu khách vào ào ào, chật rồi thì chỉ có người ra mới có người vào.
? Quần thể tăng nhanh nhất khi số cá thể bằng bao nhiêu so với sức chứa? | Tìm chỗ dốc nhất của chữ S. | Bằng một nửa sức chứa | @rmax
? Vì sao trong tự nhiên hiếm gặp đường chữ J kéo dài? | Thức ăn có vô hạn không? | Vì nguồn sống có giới hạn | @J
? Sức chứa tăng thì đường chữ S đổi thế nào? | Mức nằm ngang ở đâu? | Nằm ngang ở mức cao hơn | K=1000;@K

# BIO_EUKARYOTE_CELL
T: Một túi hình bầu dục, viền ngoài là màng sinh chất. Nhân là khối tròn lớn ở gần giữa. Lưới nội chất là các nếp gấp ở bên phải nhân, bộ máy Golgi là chồng túi dẹt ở phía dưới bên phải, ti thể hình hạt đậu ở phía dưới bên trái, lysosome là túi tròn ở mép phải, ribosome là các hạt li ti rải rác.
H: Nhân gửi bản sao chỉ dẫn ra ngoài, ribosome theo đó làm protein, lưới nội chất gấp và chuyển đi, Golgi đóng gói rồi gửi tới nơi cần. Ti thể tạo năng lượng cho mọi việc.
V: Một nhà máy: nhân là phòng giám đốc, ribosome là công nhân, lưới nội chất là băng chuyền, Golgi là phòng đóng gói, ti thể là máy phát điện, lysosome là nơi xử lí rác.
? Tế bào cơ tim cần rất nhiều bào quan nào? | Việc co bóp suốt đời cần gì? | Ti thể | @mito
? Một protein được tiết ra ngoài đi qua những trạm nào? | Bắt đầu từ ribosome, rồi qua băng chuyền nào? | Ribosome, lưới nội chất, Golgi, màng | @golgi
? Màng sinh chất cho mọi chất đi qua như nhau không? | Người gác cổng làm việc gì? | Không, nó có tính thấm chọn lọc | @membrane

# BIO_HEART_CIRCULATION
T: Tim ở giữa gồm bốn buồng: hai tâm nhĩ ở trên, hai tâm thất ở dưới. Bên phải của tim nằm ở bên trái hình, tô xanh vì máu nghèo oxygen; bên trái của tim nằm ở bên phải hình, tô đỏ vì máu giàu oxygen. Phổi ở phía trên, các cơ quan ở phía dưới, mạch máu nối thành hai vòng.
H: Máu nghèo oxygen từ cơ thể về tâm nhĩ phải, xuống tâm thất phải, được bơm lên phổi lấy oxygen. Máu giàu oxygen về tâm nhĩ trái, xuống tâm thất trái, được bơm mạnh đi khắp cơ thể.
V: Đặt hai ngón tay lên cổ tay, mỗi nhịp đập là một lần tâm thất trái bóp. Hai tiếng thình thịch là tiếng các van đóng lại.
? Vì sao thành tâm thất trái dày hơn tâm thất phải? | Ai phải đẩy máu đi xa hơn? | Vì phải bơm máu đi khắp cơ thể | @lv
? Động mạch phổi chứa máu giàu hay nghèo oxygen? | Máu đang trên đường đi lấy hay đi giao oxygen? | Nghèo oxygen | @pa
? Khi chạy, tim đập nhanh hơn để làm gì? | Lượng máu bơm mỗi phút bằng nhịp tim nhân với gì? | Tăng cung lượng tim, đưa nhiều oxygen tới cơ | @hr

# BIO_NEPHRON
T: Phía trên bên trái là chiếc cốc tròn gọi là nang Bowman, trong cốc là búi mao mạch gọi là cầu thận, tiểu động mạch đi vào từ bên trái. Từ cốc, ống thận màu vàng uốn khúc đi xuống rồi nối vào ống góp đứng ở bên phải, dưới cùng là bể thận. Mao mạch bao quanh ống thận.
H: Máu bị ép qua cầu thận, nước và chất nhỏ lọt vào cốc, tế bào máu ở lại. Khi chảy dọc ống, cơ thể lấy lại gần hết nước, đường và muối cần thiết. Phần thừa thành nước tiểu.
V: Dọn hộp đồ: đổ tất cả ra bàn, nhặt lại thứ cần, phần còn lại bỏ đi.
? Mỗi ngày lọc khoảng 180 L mà chỉ tiểu chừng 1,5 L. Phần còn lại đi đâu? | Bước nhặt lại đồ. | Được tái hấp thu trở lại máu | @rea
? Vì sao nước tiểu người khỏe không có tế bào máu? | Lỗ lọc to hay nhỏ? | Vì tế bào máu quá lớn, không qua được màng lọc | @glomerulus
? Có đường trong nước tiểu gợi ý điều gì? | Đường huyết quá cao thì ống thận có nhặt lại kịp không? | Đường huyết quá cao, vượt khả năng tái hấp thu | @tubule

# BIO_FLOWER_STRUCTURE
T: Bông hoa cắt dọc. Dưới cùng là đài hoa màu xanh, bên trong là cánh hoa màu hồng mở ra hai bên. Hai nhị ở hai bên, mỗi nhị gồm chỉ nhị mảnh và bao phấn vàng trên đầu. Chính giữa là nhụy: núm nhụy trên cùng, vòi nhụy thẳng xuống, bầu nhụy phình ra ở đáy chứa noãn.
H: Hạt phấn rơi lên núm nhụy, mọc ống dài xuống tới noãn. Một tinh tử hợp với trứng thành phôi, tinh tử kia hợp với nhân lưỡng bội thành nội nhũ nuôi phôi.
V: Sờ vào hoa ly: núm nhụy dính tay, bao phấn để lại bột vàng trên ngón, bầu nhụy ở dưới cùng tròn và chắc.
? Sau khi thụ tinh, phần nào thành quả, phần nào thành hạt? | Trong quả có gì? | Bầu nhụy thành quả, noãn thành hạt | @ovary
? Vì sao gọi là thụ tinh kép? | Có mấy tinh tử tham gia? | Cả hai tinh tử đều thụ tinh | @en
? Núm nhụy dính để làm gì? | Hạt phấn nhẹ dễ bay. | Giữ hạt phấn | @stigma

# BIO_MITOSIS
T: Một tế bào hình bầu dục, trong nhân có các nhiễm sắc thể màu đỏ và xanh. Qua từng bước, chúng kép lên, xếp thành hàng ở giữa, tách về hai cực, rồi tế bào thắt lại thành hai.
H: Nhiễm sắc thể nhân đôi, co ngắn lại, xếp một hàng ở mặt phẳng giữa, mỗi cái tách đôi và được kéo về hai phía. Hai tế bào con có bộ nhiễm sắc thể giống hệt tế bào mẹ.
V: Photo hai bản tài liệu, xếp thành cặp, rồi chia cho hai bạn mỗi bạn một bản đủ trang.
? Tế bào có 4 nhiễm sắc thể, sau nguyên phân mỗi tế bào con có mấy? | Chia bản photo hay chia bản gốc? | Vẫn là 4 | step=6;@two
? Vì sao phải nhân đôi trước khi chia? | Nếu không photo thì mỗi bạn được mấy trang? | Để mỗi tế bào con có đủ bộ | step=2
? Ở kì sau, trong tế bào có bao nhiêu nhiễm sắc thể đơn? | Các chromatid vừa tách khỏi nhau. | Gấp đôi, tức 8 | step=5;@ana

# BIO_VIRUS_CYCLE
T: Con virus có đầu nhiều cạnh chứa DNA, đuôi như ống tiêm và các chân mảnh, đứng trên mặt tế bào vi khuẩn hình viên thuốc. Các bước sau cho thấy bên trong vi khuẩn.
H: Virus bám vào đúng thụ thể, tiêm DNA vào, bắt vi khuẩn làm ra các bộ phận của virus. Các bộ phận tự ráp lại thành virus mới, vi khuẩn vỡ ra và hàng trăm virus thoát ra ngoài.
V: Kẻ gian vào xưởng, thay bản vẽ bằng bản của mình, xưởng làm ra toàn hàng của hắn cho tới khi sập.
? Vì sao mỗi loại virus chỉ nhiễm một số loại tế bào? | Chân của nó bám vào cái gì? | Vì cần thụ thể phù hợp | step=1
? Virus tự làm ra protein của nó được không? | Nó mượn máy móc của ai? | Không, nó dùng bộ máy của tế bào chủ | step=3
? Vì sao kháng sinh không chữa được cúm? | Kháng sinh đánh vào bộ phận của vi khuẩn mà virus có không? | Vì virus không có các bộ phận đó

# BIO_DNA_FORK
T: Phân tử DNA nằm ngang gồm hai mạch song song nối nhau bằng các bậc màu, hai đầu ghi 5 phẩy và 3 phẩy ngược nhau. Khi tháo ra, nó thành hình chữ Y, mỗi nhánh có một mạch mới.
H: Hai mạch cũ tách ra, mỗi mạch làm khuôn cho một mạch mới. Mạch mới chỉ dài ra theo chiều 5 phẩy tới 3 phẩy, nên một bên chạy liền mạch, bên kia phải làm từng đoạn ngắn rồi nối lại.
V: Kéo khóa áo mở ra, rồi lắp cho mỗi bên một hàng răng mới.
? Vì sao có một mạch phải tổng hợp từng đoạn? | Máy chỉ chạy được một chiều, còn khuôn mở về chiều nào? | Vì enzyme chỉ kéo dài theo chiều 5 phẩy tới 3 phẩy | step=5;@dir
? Phân tử DNA con gồm mạch nào? | Có mấy mạch của mẹ? | Một mạch cũ và một mạch mới | step=7;@old
? Sau ba lần nhân đôi, có bao nhiêu phân tử còn giữ mạch gốc? | Mạch gốc có mấy mạch? | Hai | @n

# BIO_OSMOREGULATION_ADH
T: Trục ngang là thời gian, trục đứng là áp suất thẩm thấu của máu, dải xanh là mức bình thường. Đường cong lệch lên khi mất nước, lệch xuống khi uống quá nhiều, rồi trở về dải.
H: Mất nước thì máu đặc, vùng dưới đồi cho tuyến yên tiết hormone chống lợi tiểu, thận giữ nước lại, nước tiểu ít và sẫm. Uống nhiều thì ngược lại.
V: Nồi canh mặn thì cho thêm nước, nhạt thì đun cạn bớt. Khát nước chính là tiếng chuông báo máu đang đặc.
? Sau khi đá bóng ra nhiều mồ hôi, nước tiểu thế nào? | Thận đang giữ hay thải nước? | Ít và đậm màu | loss=50;@dev
? Vì sao uống rượu làm đi tiểu nhiều? | Rượu làm gì với hormone chống lợi tiểu? | Rượu ức chế hormone nên thận giữ nước kém | alcohol=1
? Cơ chế này ngưng hoạt động thì sao? | Đường cong có trở về không? | Máu không trở về mức bình thường | loop=0;@neg

# BIO_BLOOD_PRESSURE_REFLEX
T: Trục ngang là thời gian tính bằng giây, trục đứng là huyết áp, dải xanh là mức bình thường. Đường cong tụt xuống đột ngột khi mất máu hoặc đứng dậy nhanh, rồi được kéo trở lên.
H: Thụ thể ở thành mạch báo áp suất giảm, hành não cho tim đập nhanh và mạch co lại, huyết áp tăng trở lại. Huyết áp cao quá thì tim đập chậm, mạch giãn ra.
V: Đứng bật dậy sau khi ngồi lâu, em thấy choáng một thoáng rồi hết: đó là lúc phản xạ đang kéo huyết áp lên.
? Khi huyết áp giảm, nhịp tim thế nào? | Muốn đẩy áp suất lên thì phải bơm nhanh hay chậm? | Tăng lên | shock=-40;@neg
? Mạch kém đàn hồi thì hồi phục thế nào? | Mạch có co giãn kịp không? | Chậm hơn và lệch nhiều hơn | shock=-40;weak=1;@trec
? Vì sao người già nên đứng dậy từ từ? | Phản xạ của họ nhanh hay chậm? | Vì phản xạ chậm, dễ choáng ngã

# BIO_METABOLISM_PATHWAYS
T: Khung bầu là tế bào chất. Bên trái là phân tử glucose sáu carbon, ở giữa nó bị tách thành hai mảnh ba carbon, bên phải là hai ngả lên men: thành lactic hoặc thành rượu.
H: Tế bào tốn 2 ATP để mở đầu rồi thu về 4, lãi 2 ATP. Không có oxygen thì tế bào phải lên men để lấy lại NAD cho đường phân chạy tiếp.
V: Chạy nước rút, đùi mỏi rát: cơ đang thiếu oxygen và lên men lactic. Bột bánh nở phồng: nấm men nhả khí carbon dioxide.
? Lên men có tạo thêm ATP không? Vậy tế bào lên men để làm gì? | Thứ gì cần quay vòng cho đường phân? | Không, để tái tạo NAD | step=3;@nadh
? Muối dưa và làm sữa chua dùng kiểu lên men nào? | Vị chua từ đâu ra? | Lên men lactic | step=4;@lac
? Từ một glucose, đường phân lãi mấy ATP? | Thu 4, đã chi 2. | 2 ATP | @atp

# BIO_ANIMAL_DEVELOPMENT
T: Vòng đời bướm xếp thành bốn trạm: trứng trên lá, sâu, nhộng treo, bướm trưởng thành.
H: Trứng nở thành sâu ăn lá và lột xác nhiều lần. Sâu hóa nhộng, bên trong cơ thể được xây lại gần như hoàn toàn rồi chui ra thành bướm. Châu chấu thì khác: con non đã giống con lớn, chỉ thiếu cánh.
V: Phá một ngôi nhà tranh lấy vật liệu xây nhà gạch là biến thái hoàn toàn; xây thêm tầng vào nhà cũ là không hoàn toàn.
? Sâu và bướm ăn khác nhau, điều đó có lợi gì? | Bố mẹ và con có tranh thức ăn không? | Không cạnh tranh thức ăn với nhau | step=2
? Muốn diệt sâu hại thì ngắt vòng đời ở giai đoạn nào? | Giai đoạn nào phá hoại, giai đoạn nào đứng yên? | Diệt trứng, sâu non hoặc nhộng trước khi thành bướm đẻ trứng | step=1
? Châu chấu có giai đoạn nhộng không? | Con non của nó trông thế nào? | Không, nó biến thái không hoàn toàn

# BIO_ORIGIN_OF_LIFE
T: Các cảnh nối tiếp: núi lửa và sấm sét trong khí quyển cổ, bộ bình thủy tinh của Miller, giọt có màng bao chất hữu cơ, tế bào nhân sơ, rồi tế bào lớn nuốt vi khuẩn.
H: Năng lượng từ sét biến khí đơn giản thành chất hữu cơ, các chất nối thành phân tử lớn, được bọc trong màng, dần thành tế bào đầu tiên. Về sau tế bào lớn nuốt vi khuẩn mà không tiêu hóa, chúng thành ti thể và lục lạp.
V: Nhỏ dầu vào nước rồi lắc: các giọt tròn tự hình thành, giống những chiếc túi đầu tiên.
? Thí nghiệm Miller chứng tỏ điều gì? | Trong bình ban đầu có amino acid không? | Chất hữu cơ có thể hình thành từ chất vô cơ | step=2
? Bằng chứng nào cho thấy ti thể từng là vi khuẩn? | Ti thể có DNA riêng dạng gì? | Có DNA vòng, ribosome 70S và màng kép | step=5
? Ngày nay sự sống có tự sinh ra từ chất vô cơ như xưa không? | Khí quyển nay có gì mà xưa không có? | Hầu như không, vì điều kiện đã khác: có oxygen và có sinh vật tiêu thụ chất hữu cơ | step=1

# BIO_SUCCESSION_CYCLES
T: Nửa trên là bầu trời chứa phân tử nitrogen, nửa dưới là đất, góc dưới bên phải là đất ngập nước thiếu oxygen. Mũi tên nitrogen đi từ trời xuống đất, qua cây, rồi quay về trời.
H: Vi khuẩn nốt sần và sét biến nitrogen của không khí thành đạm. Vi khuẩn đất chuyển đạm thành nitrate cho rễ cây hút. Xác sinh vật phân hủy trả đạm về đất. Ở đất ngập úng, vi khuẩn khác biến nitrate thành nitrogen bay về trời.
V: Tiền trong một khu chợ: chuyền từ tay người này sang tay người khác, không mất đi.
? Cây có lấy trực tiếp nitrogen trong không khí được không? | Nitrogen có liên kết ba rất bền. | Không, phải nhờ vi khuẩn cố định đạm | step=2;@fix
? Vì sao trồng đậu làm đất tốt lên? | Rễ đậu có gì? | Có vi khuẩn nốt sần cố định đạm | step=2
? Vì sao phải làm đất tơi xốp, tránh ngập úng? | Vi khuẩn nào ưa thiếu oxygen? | Để hạn chế vi khuẩn phản nitrate làm mất đạm | step=5;@den

# BIO_MENDEL_EXTENDED
T: Phía trên là khay chứa các cá thể con vừa sinh ra. Bên dưới là các thanh cho mỗi loại kiểu hình: phần đã ra và vạch lí thuyết. Bên cạnh là đường tần suất theo số con.
H: Mỗi lần thử là một đứa con nhận ngẫu nhiên nửa bộ gene của bố, nửa bộ gene của mẹ. Ít con thì tỉ lệ lệch lung tung, đông con thì sát tỉ lệ lí thuyết.
V: Bốc mỗi túi một viên bi mà không nhìn, túi bố và túi mẹ, hai viên ghép lại thành một người con.
? Hoa đỏ lai với hoa trắng ra hoa hồng. Hai cây hồng lai với nhau ra tỉ lệ gì? | Có allele nào át hẳn allele kia không? | 1 đỏ, 2 hồng, 1 trắng | cross=incomplete;chạy;@inc
? Bố mẹ cùng nhóm máu AB có thể sinh con nhóm máu O không? | Con nhóm O cần nhận gì từ mỗi người? | Không | cross=abo;@abo
? Hoán vị gene càng nhiều nghĩa là hai gene nằm gần hay xa nhau? | Cắt một sợi dây, hai nút ở xa dễ bị tách hơn không? | Xa nhau | cross=linked;f=0.4;@ff

# BIO_CYTOPLASMIC_INHERITANCE
T: Phía trên, hạt phấn của cây bố đưa nhân vào quả trứng to có nhiều lục lạp của cây mẹ. Phía dưới là khay cây con, mỗi cây một kiểu lá.
H: Lá của con theo lục lạp của cây mẹ, hạt phấn của bố từ cây màu gì cũng không ảnh hưởng.
V: Trứng to mang cả đồ đạc trong nhà, tinh trùng hay hạt phấn chỉ mang theo một phong thư. Lục lạp nằm trong đồ đạc của mẹ.
? Mẹ lá xanh, bố lá trắng thì con màu gì? | Lục lạp của con đến từ ai? | Xanh | mother=green;chạy;@rule
? Đổi vai bố và mẹ cho nhau thì kết quả có giống không? | Tế bào chất lấy từ ai? | Khác, vì con theo mẹ | mother=white;chạy;@rev
? Mẹ lá đốm thì con có thể có những màu nào? | Lục lạp xanh và lục lạp trắng chia ngẫu nhiên. | Xanh, trắng hoặc đốm | mother=variegated;chạy

# BIO_GENETIC_CODE_TABLE
T: Bảng 64 ô, mỗi ô là một bộ ba chữ cái của mARN và tên amino acid tương ứng, tô màu theo nhóm tính chất. Có ba ô là mã kết thúc.
H: Ribosome đọc từng ba chữ một, mỗi bộ ba gọi một amino acid. Nhiều bộ ba khác nhau có thể cùng gọi một amino acid.
V: Từ điển có 64 từ nhưng chỉ có 20 nghĩa và ba dấu chấm câu.
? Bốn loại chữ, đọc ba chữ một, có bao nhiêu từ? | 4 nhân 4 nhân 4. | 64 | @all
? Vì sao đổi chữ thứ ba của bộ ba thường không gây hậu quả? | Các ô cùng cụm có chung amino acid không? | Vì mã di truyền có tính thoái hóa | @sense
? Đột biến biến một bộ ba thành mã kết thúc thì protein ra sao? | Câu bị chấm sớm. | Bị ngắn đi, thường mất chức năng | @stop

# BIO_EVIDENCE_PHYLOGENY
T: Các ô là các loài, mỗi ô ghi số amino acid của protein cytochrome C khác với người. Tinh tinh ghi 0, khỉ ghi 1, càng xa càng nhiều.
H: Loài tách khỏi nhánh của ta càng lâu thì tích lũy càng nhiều khác biệt.
V: Chép tay một bài thơ qua nhiều đời: hai bản chép càng xa nhau thì càng nhiều chỗ khác.
? Loài nào họ hàng gần người nhất trong bảng? | Tìm ô có số khác biệt nhỏ nhất. | Tinh tinh | @diff
? Vì sao nấm men cũng có cytochrome C? | Protein ấy làm việc gì mà ai cũng cần? | Vì mọi sinh vật hiếu khí có chung tổ tiên và cùng cần nó để hô hấp | @p
? Số khác biệt dùng làm đồng hồ được không? | Khác biệt tích lũy theo cái gì? | Có, nếu tốc độ đột biến gần như đều | @clk

# BIO_MEIOSIS
T: Tế bào mẹ có một cặp nhiễm sắc thể: một đỏ, một xanh. Chúng nhân đôi, áp sát nhau và trao đổi đoạn, tách ra hai tế bào, rồi mỗi tế bào lại chia thành hai, cuối cùng là bốn tế bào.
H: Lần chia thứ nhất tách hai chiếc trong cặp, lần chia thứ hai tách hai chromatid. Bốn giao tử mỗi cái chỉ có nửa bộ nhiễm sắc thể và không cái nào giống hệt nhau.
V: Bộ bài hai màu tráo một phần rồi chia cho bốn người, mỗi người một phần tư.
? Vì sao giao tử phải có nửa bộ nhiễm sắc thể? | Khi thụ tinh thì cộng lại được mấy? | Để hợp tử có lại bộ lưỡng bội | step=6;@hap
? Trao đổi chéo xảy ra ở kì nào và để làm gì? | Lúc nào hai chiếc áp sát nhau? | Kì đầu một, tạo tổ hợp gene mới | step=3
? Người có 23 cặp thì có thể tạo bao nhiêu loại giao tử, chưa kể trao đổi chéo? | Mỗi cặp có 2 cách chọn. | 2 mũ 23, hơn 8 triệu | @kin

# BIO_REFLEX_ARC
T: Bên trái là mảnh da chạm vào ngọn lửa, ở giữa phía trên là lát cắt tủy sống, bên phải là bắp cơ. Dây cảm giác nối da vào mặt sau tủy, dây vận động đi từ mặt trước tủy tới cơ.
H: Da nóng rát gửi xung theo dây cảm giác vào tủy, tủy chuyển ngay sang dây vận động, cơ co và tay giật ra. Tin lên tới não sau đó, nên em rụt tay rồi mới thấy đau.
V: Chạm phải nồi nóng: tay đã rụt lại trước khi kịp kêu lên.
? Vì sao tay rụt lại trước khi em thấy đau? | Tín hiệu có phải đi qua não rồi mới tới cơ không? | Vì phản xạ đi qua tủy sống, đường ngắn hơn | step=3;@tt
? Nếu dây vận động bị đứt thì người đó có thấy nóng không? Có rụt tay được không? | Dây nào còn, dây nào mất? | Vẫn thấy nóng nhưng không rụt tay được | step=4
? Gõ vào gối thì chân bật lên. Em có cố nhịn được không? | Ai ra lệnh: não hay tủy? | Khó, vì đó là phản xạ không điều kiện | step=5

# BIO_EAR_HEARING
T: Đi từ trái sang phải: vành tai loe ra, ống tai nằm ngang, màng nhĩ là màng mỏng chắn ngang, ba xương nhỏ nối nhau như đòn bẩy, rồi ốc tai cuộn như vỏ ốc. Phía trên ốc tai là ống bán khuyên, từ ốc tai có dây thần kinh đi lên não.
H: Âm thanh làm màng nhĩ rung, ba xương nhỏ khuếch đại, chất lỏng trong ốc tai dợn sóng làm các tế bào lông nghiêng đi và phát tín hiệu lên não. Đáy ốc tai nghe âm cao, đỉnh ốc tai nghe âm trầm.
V: Đặt tay lên thùng loa khi mở nhạc: em sờ được chính cái rung mà màng nhĩ đang nhận.
? Ba xương nhỏ làm việc gì? | Cây gậy dài bẩy hòn đá. | Khuếch đại và truyền rung động | @ossicles
? Vì sao nghe nhạc quá to lâu ngày thì điếc? | Tế bào lông có mọc lại không? | Vì tế bào lông bị hỏng và không tái tạo | @cochlea
? Ống bán khuyên có dùng để nghe không? | Quay nhiều vòng rồi dừng, em thấy gì? | Không, để giữ thăng bằng | @canals

# BIO_POPULATION_ECOLOGY
T: Tháp tuổi gồm ba tầng chữ nhật chồng lên nhau: dưới cùng là nhóm trước sinh sản, giữa là nhóm đang sinh sản, trên là nhóm sau sinh sản. Bề ngang mỗi tầng là số cá thể. Ở chế độ đánh dấu bắt lại thì là ao cá với những con được đánh dấu.
H: Đáy rộng thì sắp tới đông thêm, đáy hẹp thì sắp giảm. Muốn đếm cá trong ao: bắt một ít, đánh dấu, thả ra, lần sau bắt lại xem bao nhiêu phần có dấu rồi suy ra tổng số.
V: Muốn biết hũ có bao nhiêu hạt đậu: bốc 50 hạt tô màu, trộn lại, bốc một nắm xem có bao nhiêu hạt màu.
? Tháp đáy hẹp báo trước điều gì? | Ai sẽ sinh sản trong những năm tới? | Quần thể sẽ suy giảm | mode=pyr;kind=decline;@pre
? Đánh dấu 50 con, lần sau bắt 50 con thấy 5 con có dấu. Trong ao có bao nhiêu con? | 5 trên 50 là mấy phần? | Khoảng 500 con | mode=mr;M=50;n=50;@LP
? Con vật đánh dấu bị chết nhiều hơn thì ước lượng sai về phía nào? | Tỉ lệ có dấu thấp đi. | Ước lượng cao hơn thật | mode=mr;@M

# BIO_SCALE_CELL_TYPES
T: Bên trái là tế bào vi khuẩn nhỏ, có roi, vùng nhân không có màng và các vòng plasmid. Bên phải là tế bào nhân thực lớn hơn nhiều, có nhân tròn bọc màng và các bào quan. Ở chế độ còn lại là các khối lập phương to nhỏ.
H: Tế bào to lên thì thể tích tăng nhanh hơn bề mặt, nên mỗi phần bên trong có ít bề mặt để trao đổi chất hơn. Vì vậy tế bào thường nhỏ.
V: Khoai tây cắt nhỏ thì chín nhanh hơn củ nguyên, vì có nhiều mặt tiếp xúc với nước sôi hơn.
? Cạnh gấp đôi thì diện tích gấp mấy, thể tích gấp mấy? | 2 mũ 2 và 2 mũ 3. | Diện tích gấp 4, thể tích gấp 8 | mode=sv;L=2;@dbl
? Vì sao vi khuẩn sinh sôi rất nhanh? | Tỉ lệ bề mặt trên thể tích của nó lớn hay nhỏ? | Vì tỉ lệ lớn nên trao đổi chất nhanh | mode=sv;L=1;@sv
? Khác biệt rõ nhất giữa nhân sơ và nhân thực là gì? | Quanh DNA có cái gì? | Có hay không có màng nhân | mode=types;@nuc

# BIO_BIOMOLECULES
T: Tùy lựa chọn: các phân tử nước nối nhau bằng liên kết hydrogen, lớp kép phospholipid, chuỗi protein với bốn bậc cấu trúc, hoặc hai mạch nucleic acid.
H: Protein bắt đầu là chuỗi amino acid thẳng, xoắn hoặc gấp nếp, cuộn lại thành khối ba chiều, rồi nhiều khối ghép với nhau. Mất hình khối là mất chức năng.
V: Sợi dây điện thoại: dây thẳng là bậc 1, xoắn lò xo là bậc 2, vo lại thành cuộn là bậc 3, buộc nhiều cuộn với nhau là bậc 4.
? Vì sao lòng trắng trứng luộc đông lại? | Hình khối của protein có còn như cũ? | Protein bị biến tính | m=protein;lvl=3;@lv
? Đầu nào của phospholipid quay ra ngoài nước? | Phần nào ưa nước? | Đầu ưa nước | m=lipid;@head
? Đoạn DNA nhiều cặp G và C thì khó tách hơn, vì sao? | Đếm số liên kết hydrogen mỗi cặp. | Vì G với C có 3 liên kết, A với T chỉ có 2 | m=nucleic;@gc

# BIO_MEMBRANE_TRANSPORT
T: Màng tế bào nằm ngang giữa hình, gồm hai hàng đầu tròn xanh, giữa là các đuôi. Phía trên là bên ngoài có nhiều hạt đỏ, phía dưới là bên trong có ít hạt. Cột bên phải so nồng độ.
H: Hạt tự lọt từ nơi đông sang nơi thưa. Chất không tan trong mỡ thì phải đi qua kênh protein. Muốn đi ngược từ nơi thưa sang nơi đông thì tế bào phải tốn ATP.
V: Thả tay thì xe tự lăn xuống dốc là thụ động; muốn đẩy xe lên dốc thì phải tốn sức là chủ động.
? Hai bên nồng độ bằng nhau thì hạt còn đi qua không? | Đi sang và đi về có bằng nhau không? | Còn, nhưng hai chiều bằng nhau nên nồng độ không đổi | m=passive;out=5;in=5;@grad
? Tế bào hết ATP thì kiểu vận chuyển nào ngừng? | Kiểu nào đi ngược dốc? | Vận chuyển chủ động | m=active;atp=0;@atp
? Glucose vào tế bào bằng cách nào? | Nó có tan trong mỡ không? | Khuếch tán nhờ protein mang | m=facil;@prot

# BIO_PLANT_TROPISM
T: Một cây non mọc từ mặt đất, thân cong về phía mặt trời ở góc trên bên phải. Các chấm cam dọc thân là auxin, dồn nhiều ở phía tối.
H: Ánh sáng làm auxin dạt sang phía tối, tế bào phía tối dài nhanh hơn, thân bị đẩy cong về phía sáng. Ở rễ thì auxin nhiều lại kìm hãm nên rễ cong xuống đất.
V: Chèo thuyền mà bên trái chèo mạnh hơn thì thuyền rẽ sang phải.
? Auxin tập trung ở phía sáng hay phía tối của thân? | Phía nào dài ra nhanh hơn? | Phía tối | mode=photo;ang=60;@aux
? Cắt bỏ đỉnh ngọn thì thân có cong về phía sáng không? | Auxin làm ra ở đâu? | Không | mode=photo;tip=0;@tip
? Đặt chậu cây nằm ngang trong bóng tối thì sao? | Cái gì đang kéo auxin xuống dưới? | Thân cong lên, rễ cong xuống | mode=grav;chạy;@g

# BIO_TRANSCRIPTION_TRANSLATION
T: Bốn hàng ô xếp chồng lên nhau, đọc từ trái sang phải: mạch gốc DNA, mARN, bộ ba đối mã, và amino acid. Mỗi cột là một bộ ba.
H: DNA được chép thành mARN theo cặp bổ sung, ribosome đọc từng bộ ba và nối amino acid tương ứng. Thay một chữ có khi chỉ đổi một amino acid. Thêm hoặc bớt một chữ thì mọi bộ ba phía sau đều lệch.
V: Câu toàn từ ba chữ: bỏ đi một chữ cái ở đầu rồi vẫn đọc từng ba chữ thì cả câu phía sau vô nghĩa.
? Mất một nucleotide ở đầu gene hại hơn thay một nucleotide, vì sao? | Các bộ ba phía sau thế nào? | Vì dịch khung làm sai toàn bộ phần sau | kind=del;pos=4;@frame
? Mạch gốc là T A C thì mARN là gì? | A với U, T với A, G với C. | A U G | kind=none;@comp
? Bộ ba nào mở đầu dịch mã? | Đó cũng là mã của methionine. | A U G | kind=none;@aug

# BIO_CHROMOSOME
T: Hàng trên là nhiễm sắc thể trước đột biến, gồm các đoạn màu ghi chữ A tới G. Mũi tên đỏ chỉ xuống hàng dưới là sau đột biến. Với đột biến số lượng thì là các bộ nhiễm sắc thể thừa hoặc thiếu.
H: Mất đoạn thì thiếu chữ, lặp đoạn thì có chữ lặp lại, đảo đoạn thì một khúc quay ngược, chuyển đoạn thì khúc này sang nhiễm sắc thể khác.
V: Đoàn tàu bảy toa: tháo mất toa, nối thêm toa giống hệt, quay ngược một nhóm toa, hay móc toa sang đoàn tàu khác.
? Thứ tự A B E D C F G là dạng đột biến nào? | Khúc nào bị quay ngược? | Đảo đoạn | k=inv;@inv
? Người có hội chứng Down có bao nhiêu nhiễm sắc thể? | Thừa một chiếc số 21. | 47 | k=tri;@aneu
? Dưa hấu không hạt thuộc dạng nào? | Ba bộ thì chia đôi giao tử được không? | Tam bội | k=tri3;@poly

# BIO_PEDIGREE
T: Sơ đồ gia đình: hàng trên là bố, hình vuông, và mẹ, hình tròn, nối nhau bằng gạch ngang. Từ giữa có gạch xuống hàng con: con trai là hình vuông bên trái, con gái là hình tròn bên phải. Tô đen là mắc bệnh.
H: Bệnh do gene lặn có thể ẩn ở bố mẹ khỏe rồi hiện ra ở con. Bệnh lặn trên nhiễm sắc thể X thì con trai hay mắc hơn vì chỉ có một chiếc X.
V: Hai người cùng giấu một lá thư giống nhau trong túi: chỉ khi con nhận được cả hai lá thì điều bí mật mới lộ ra.
? Bố mẹ khỏe sinh con bệnh thì bệnh do gene trội hay lặn? | Nếu là trội thì bố hoặc mẹ phải thế nào? | Lặn | mode=ar;@ar
? Bố mẹ đều mang gene bệnh ở dạng ẩn thì xác suất con mắc bệnh là bao nhiêu? | Vẽ khung bốn ô. | Một phần tư | mode=ar;@p
? Vì sao mù màu hay gặp ở con trai? | Con trai có mấy nhiễm sắc thể X? | Vì chỉ cần một allele lặn trên X là biểu hiện | mode=xr;@son

# BIO_POPULATION_EVOLUTION
T: Trục ngang là số thế hệ, trục đứng là tần số allele A từ 0 tới 1. Năm đường gấp khúc màu khác nhau là năm quần thể giống hệt nhau lúc đầu, về sau mỗi đường đi một hướng.
H: Quần thể nhỏ thì may rủi làm tần số nhảy lung tung, có khi chạm 0 hoặc 1 rồi ở đó mãi. Quần thể lớn thì đường gần như phẳng. Có chọn lọc thì các đường cùng nghiêng về một phía.
V: Tung đồng xu 10 lần dễ lệch hẳn về một mặt, tung 1000 lần thì gần như cân.
? Vì sao loài còn ít cá thể dễ mất đa dạng di truyền? | Phiêu bạt mạnh ở quần thể to hay nhỏ? | Vì phiêu bạt di truyền mạnh | N=10;@drift
? Allele có lợi thì tần số đi về đâu? | Đặt hệ số chọn lọc dương. | Tăng dần về 1 | N=1000;s=0.2;@sel
? Tần số chạm 0 rồi thì có tự quay lại không nếu không có di nhập và đột biến? | Còn ai mang allele ấy không? | Không | N=10;m=0;@fix

# BIO_FOOD_WEB_ENERGY
T: Tháp năm bậc, dưới cùng rộng nhất là sinh vật sản xuất, lên trên hẹp dần tới bậc tiêu thụ cao nhất. Trên mỗi bậc ghi số kilôcalo.
H: Qua mỗi bậc chỉ còn khoảng một phần mười năng lượng, phần lớn đã dùng cho hô hấp và tỏa nhiệt. Chất độc khó phân hủy thì ngược lại, càng lên cao càng đậm đặc.
V: Chuyền xô nước thủng qua năm người: tới người cuối chỉ còn vài giọt.
? Vì sao chuỗi thức ăn hiếm khi dài quá năm bậc? | Tới bậc năm còn bao nhiêu năng lượng? | Vì năng lượng còn quá ít | @rem
? Cùng một cánh đồng, ăn ngô nuôi được nhiều người hơn hay nuôi bò rồi ăn thịt? | Thêm một bậc thì mất bao nhiêu? | Ăn ngô | @eta
? Vì sao chim ăn cá nhiễm DDT nặng nhất? | Chất độc có mất đi ở mỗi bậc không? | Vì chất độc tích lũy và đậm dần theo bậc | ddt=1;@ddt

# BIO_PLANT_GROWTH
T: Trục ngang là nồng độ auxin, tăng dần sang phải theo từng mười lần. Trục đứng là mức kích thích hay kìm hãm so với bình thường. Ba đường hình quả chuông: rễ ở bên trái, chồi ở giữa, thân ở bên phải.
H: Cùng một nồng độ mà thân được kích thích thì rễ có thể bị kìm hãm. Vượt quá mức tốt nhất thì cơ quan nào cũng bị kìm hãm.
V: Muối trong món ăn: vừa thì ngon, quá thì hỏng, và mỗi món cần một lượng khác nhau.
? Nồng độ tốt nhất cho thân thì làm gì với rễ? | Dò thẳng xuống đường của rễ. | Kìm hãm rễ | @stem
? Vì sao auxin nồng độ cao dùng làm thuốc diệt cỏ được? | Quá mức cực thuận thì sao? | Vì gây rối loạn, kìm hãm sinh trưởng | @dual
? Cơ quan nào nhạy nhất với auxin? | Đỉnh của ai ở nồng độ thấp nhất? | Rễ | @root

# BIO_HUMAN_REPRODUCTION
T: Trục ngang là ngày của chu kì, trục đứng là mức hormone. Một đỉnh nhọn ở giữa chu kì là hormone LH, sau đó là một gò rộng của progesterone.
H: Nửa đầu nang trứng lớn lên. Hormone LH tăng vọt làm trứng rụng. Nửa sau thể vàng tiết progesterone giữ niêm mạc tử cung dày; không có thai thì hormone tụt và bắt đầu kì mới.
V: Chuẩn bị phòng đón khách: dọn dẹp, trải nệm, khách không tới thì cất nệm đi rồi làm lại từ đầu.
? Chu kì 28 ngày thì rụng trứng khoảng ngày nào? | Đếm ngược 14 ngày từ cuối chu kì. | Ngày 14 | len=28;@ov
? Chu kì dài 34 ngày thì rụng trứng khi nào? | Pha sau rụng trứng gần như luôn dài bao nhiêu ngày? | Khoảng ngày 20 | len=34;@lut
? Hormone nào báo hiệu sắp rụng trứng? | Đỉnh nhọn giữa đồ thị là ai? | LH | @lh

# BIO_MICROBE_LAB
T: Trục ngang là giờ nuôi cấy, trục đứng là số tế bào theo thang lôgarit. Đường đi: nằm ngang một lúc, dốc thẳng lên, nằm ngang trên cao, rồi đi xuống.
H: Vi khuẩn làm quen môi trường ở pha tiềm phát, nhân đôi đều đặn ở pha lũy thừa, hết thức ăn thì số sinh ra bằng số chết ở pha cân bằng, cuối cùng chết nhiều hơn ở pha suy vong.
V: Quán ăn mới mở: vắng khách, rồi đông vùn vụt, rồi kín bàn, rồi hết hàng khách bỏ đi.
? Một vi khuẩn cứ 20 phút chia một lần, sau 2 giờ có bao nhiêu? | Chia mấy lần? 2 mũ mấy? | 64 | @div
? Muốn thu nhiều sinh khối thì dừng nuôi ở pha nào? | Lúc nào số tế bào cao nhất? | Cuối pha lũy thừa, đầu pha cân bằng | @stat
? Vì sao cơm để ngoài qua đêm dễ thiu? | Nhiệt độ ấm làm thời gian thế hệ dài hay ngắn? | Vì vi khuẩn nhân lên rất nhanh | gen=0.3;@exp

# BIO_MINERAL_NUTRITION
T: Trục ngang là liều phân bón, trục đứng là năng suất. Đường cong tăng nhanh, đạt đỉnh rồi đi xuống khi bón quá nhiều.
H: Thiếu khoáng thì cây còi, bón thêm là lớn nhanh. Đủ rồi thì bón nữa không thêm bao nhiêu. Thừa thì cây bị ngộ độc và rễ khó hút nước.
V: Ăn cơm: đói mà ăn thì khỏe, no rồi mà ép thêm thì đau bụng.
? Bón gấp đôi liều tốt nhất thì năng suất có gấp đôi không? | Tìm phía bên phải đỉnh. | Không, còn giảm | @tox
? Vì sao bón phân quá nhiều cây bị héo? | Đất mặn thì nước đi từ đâu tới đâu? | Vì nước không vào được rễ | kt=80;@kt
? Lá già vàng trước là dấu hiệu thiếu chất gì? | Chất nào di chuyển được từ lá già sang lá non? | Thường là thiếu đạm | @def

# BIO_PLANT_RESPIRATION
T: Trục ngang là nhiệt độ, trục đứng là cường độ hô hấp. Đường cong đi lên ngày càng dốc tới khoảng 35 °C tới 40 °C rồi rơi xuống.
H: Cứ ấm thêm 10 °C thì hô hấp nhanh gấp khoảng hai lần. Hạt khô thì hô hấp rất yếu, hạt ẩm thì hô hấp mạnh và nóng lên.
V: Thọc tay vào đống thóc ẩm ủ lâu: em thấy nóng, đó là nhiệt của hô hấp.
? Vì sao phải phơi khô thóc trước khi cất? | Hạt ẩm hô hấp mạnh hay yếu? | Để hô hấp yếu, đỡ hao chất và khỏi mốc | w=0.1;@w
? Vì sao để rau trong tủ lạnh tươi lâu hơn? | Giảm 10 °C thì hô hấp thế nào? | Hô hấp giảm khoảng một nửa | @Q
? Quá 45 °C thì hô hấp giảm vì sao? | Ai làm việc trong hô hấp? | Vì enzyme bị biến tính | @q10

# BIO_ANIMAL_BEHAVIOR
T: Trục ngang là số lần cho ăn kèm tiếng chuông, trục đứng là lượng nước bọt khi chỉ nghe chuông. Đường cong tăng nhanh rồi chậm dần tới gần 100, sau khi ngừng cho ăn thì hạ dần.
H: Chuông vang lên cùng thức ăn nhiều lần thì chó nghe chuông là tiết nước bọt. Rung chuông mãi mà không cho ăn thì phản xạ nhạt dần.
V: Nghe tiếng trống trường là em biết hết giờ. Trống đánh lung tung vài tuần thì chẳng ai để ý nữa.
? Lần đầu nghe chuông, chó có tiết nước bọt không? | Đã có mối liên hệ nào chưa? | Không | @learn
? Vì sao phải ôn bài đều đặn? | Ngừng củng cố thì đường cong đi đâu? | Vì phản xạ có điều kiện tắt dần nếu không củng cố | ext=12;@ext
? Rụt tay khi chạm lửa có phải học mới có không? | Em bé sơ sinh có làm được không? | Không, đó là phản xạ không điều kiện | @alpha

# BIO_REACTION_NORM
T: Trục ngang là nhiệt độ, trục đứng là mức biểu hiện của tính trạng. Một đường đổi nhiều là kiểu gene có mức phản ứng rộng, một đường gần phẳng là mức phản ứng hẹp, và một đường tụt mạnh quanh nhiệt độ chuyển màu là lông thỏ Himalaya.
H: Cùng một bộ gene mà môi trường khác thì kiểu hình khác. Thỏ Himalaya lông trắng ở thân ấm, đen ở tai, chân và mũi là nơi lạnh hơn.
V: Cùng một công thức bánh, lò nóng khác nhau thì bánh vàng nhạt hay nâu sẫm.
? Buộc túi đá lên lưng thỏ Himalaya đã cạo lông thì lông mọc lại màu gì? | Lạnh thì sắc tố thế nào? | Màu đen | @him
? Kiểu hình có truyền từ bố mẹ sang con không? | Cái gì nằm trong giao tử? | Không, bố mẹ truyền kiểu gene | @kh
? Tính trạng nào có mức phản ứng rộng: sản lượng sữa hay tỉ lệ bơ trong sữa? | Cho bò ăn tốt hơn thì cái nào đổi nhiều? | Sản lượng sữa | @norm

# BIO_RESPIRATORY_SYSTEM
T: Mũi ở trên cùng, khí quản là ống thẳng đi xuống giữa ngực, chia thành hai phế quản vào hai lá phổi hai bên. Trong phổi, phế nang là các túi nhỏ li ti như chùm nho. Dưới cùng là cơ hoành cong ngang.
H: Hít vào: cơ hoành hạ xuống, lồng ngực nở ra, không khí tràn vào. Ở phế nang, oxygen ngấm vào máu, khí carbon dioxide từ máu ra. Thở ra: cơ hoành vồng lên, phổi xẹp bớt.
V: Đặt tay lên bụng rồi hít sâu: bụng phồng ra vì cơ hoành đang đẩy xuống.
? Khi hít vào, cơ hoành đi lên hay đi xuống? | Lồng ngực cần rộng ra. | Đi xuống | @diaphragm
? Vì sao phổi cần hàng trăm triệu phế nang nhỏ thay vì một túi to? | Nhớ chuyện khoai tây cắt nhỏ. | Để có diện tích trao đổi khí rất lớn | @alveoli
? Thở nhanh mà nông có tốt bằng thở chậm và sâu không? | Mỗi nhịp thở có một phần khí nằm lại trong ống dẫn. | Không, vì nhiều khí không tới được phế nang | @va

# BIO_WATER_TRANSPORT_PLANT
T: Dưới cùng là đất và rễ có lông hút nhỏ như sợi tơ. Trong thân có hai ống chạy song song: ống xanh là mạch gỗ, ống vàng là mạch rây. Trên cùng là chiếc lá có khí khổng.
H: Nước từ đất vào lông hút, đi lên theo mạch gỗ và bay hơi qua khí khổng. Chính sự bay hơi ở lá kéo cả cột nước đi lên. Đường làm ra ở lá đi theo mạch rây xuống nuôi rễ và quả.
V: Hút nước bằng ống hút: miệng em là lá, ống hút là mạch gỗ.
? Lực nào kéo nước lên ngọn cây cao vài chục mét? | Ai đang hút ở đầu trên? | Lực kéo do thoát hơi nước ở lá | @stomata
? Mạch rây chở gì và đi về đâu? | Đường làm ra ở đâu, cần ở đâu? | Chở đường từ lá tới rễ, quả, hạt | @phloem
? Vì sao bứng cây trồng chỗ khác hay bị héo? | Phần nhỏ nào dễ đứt nhất? | Vì lông hút bị đứt | @hair

# BIO_SENSE_ORGANS
T: Nhãn cầu cắt dọc hình tròn. Phía trước ở bên trái là giác mạc trong suốt, sau nó là mống mắt có lỗ đồng tử, rồi thể thủy tinh như chiếc thấu kính. Mặt trong phía sau là võng mạc, chỗ hõm nhỏ là điểm vàng, từ đó có dây thần kinh đi ra.
H: Ánh sáng đi qua giác mạc và thể thủy tinh, hội tụ thành ảnh ngược trên võng mạc. Tế bào ở đó đổi ánh sáng thành tín hiệu lên não, não lật ảnh lại cho đúng.
V: Đưa ngón tay từ xa lại gần mặt, em thấy mắt mỏi dần: đó là cơ mắt đang bóp cho thể thủy tinh phồng lên.
? Nhìn vật ở gần, thể thủy tinh dẹt đi hay phồng lên? | Cần hội tụ mạnh hơn hay yếu hơn? | Phồng lên | @lens
? Mắt cận thì ảnh rơi ở đâu? | Trước hay sau võng mạc? | Trước võng mạc, nên đeo kính phân kì | @retina
? Ra nắng gắt, đồng tử thế nào? | Cần cho vào nhiều hay ít sáng? | Thu nhỏ lại | @iris

# BIO_NERVOUS_SYSTEM
T: Đại não lớn ở trên cùng, tiểu não nhỏ nằm phía sau dưới, thân não nối xuống tủy sống chạy dọc lưng. Từ tủy, dây thần kinh tỏa ra tay và chân, hai bên tủy có các hạch thần kinh.
H: Giác quan gửi tin theo dây thần kinh vào tủy và não, não xử lí rồi gửi lệnh ra cơ. Tiểu não giữ thăng bằng, thân não lo nhịp thở và nhịp tim.
V: Bưu điện trung tâm, đường quốc lộ và những con ngõ nhỏ tới từng nhà.
? Người say đi loạng choạng vì phần nào bị ảnh hưởng? | Phần nào giữ thăng bằng? | Tiểu não | @cerebellum
? Vì sao chấn thương thân não rất nguy hiểm? | Nó điều khiển việc gì ta không cần nghĩ tới? | Vì điều khiển thở và tim | @brainstem
? Tủy sống bị đứt ngang lưng thì phần nào mất cảm giác? | Đường quốc lộ bị cắt ở đâu? | Phần cơ thể phía dưới chỗ đứt | @spinal

# BIO_BODY_SYSTEMS
T: Dáng người đứng thẳng quay mặt về phía người xem. Não và tủy sống ở đầu và lưng, hai lá phổi ở ngực, tim giữa hai phổi, dạ dày và ruột ở bụng, hai thận hai bên lưng, khung xương bao quanh.
H: Các hệ phối hợp: khi em chạy, hệ vận động làm việc, hệ hô hấp lấy thêm oxygen, hệ tuần hoàn chở đi, hệ thần kinh chỉ huy, hệ bài tiết thải chất thừa.
V: Một đội bóng: mỗi người một vị trí, thiếu một người là cả đội rối.
? Khi chạy, những hệ nào phải làm việc mạnh hơn? | Em thấy gì ở ngực, ở da, ở chân? | Vận động, hô hấp, tuần hoàn, và hệ thần kinh điều khiển | @circulatory
? Hệ nào điều hòa chậm nhưng kéo dài bằng hormone? | Tuyến giáp, tuyến tụy thuộc hệ nào? | Hệ nội tiết | @endocrine
? Hai thận thuộc hệ nào? | Chúng thải ra cái gì? | Hệ bài tiết | @excretory

# BIO_SKELETON
T: Bộ xương người đứng thẳng quay mặt về phía người xem: hộp sọ trên cùng, cột sống chạy dọc giữa, lồng ngực gồm 12 đôi xương sườn, hai xương đòn và xương bả vai mang hai tay, khung chậu mang hai chân.
H: Xương đỡ cơ thể, che chở não, tim, phổi. Chỗ hai xương gặp nhau là khớp cho phép cử động, cơ kéo xương quanh khớp.
V: Sờ dọc sống lưng em thấy từng đốt lồi lên; sờ dưới cổ thấy hai xương đòn nằm ngang.
? Xương nào dài nhất cơ thể? | Đoạn từ hông tới gối. | Xương đùi | @femur
? Xương sườn cụt khác xương sườn thật ở điểm nào? | Đầu trước của nó có gắn vào đâu không? | Đầu trước tự do, không nối với xương ức | @ribs_floating
? Đĩa đệm giữa các đốt sống để làm gì? | Đế giày êm dùng làm gì? | Giảm xóc và cho cột sống uốn được | @disc

# BIO_BRAIN
T: Não nhìn từ bên cạnh. Đại não chiếm gần hết phía trên, chia thành thùy trán ở phía trước, thùy đỉnh ở trên, thùy thái dương ở bên, thùy chẩm ở phía sau. Tiểu não nằm phía sau, bên dưới. Thân não đi xuống thành tủy sống.
H: Mỗi vùng lo một việc chính: trán lo suy nghĩ và vận động, đỉnh lo xúc giác, thái dương lo nghe và nhớ, chẩm lo nhìn. Các vùng luôn trao đổi với nhau.
V: Đặt tay lên trán là thùy trán, lên trên tai là thùy thái dương, ra sau gáy là thùy chẩm, thấp hơn nữa là tiểu não.
? Ngã đập gáy có thể làm mắt mờ, vì sao? | Thùy nào ở phía sau đầu? | Vì thùy chẩm xử lí thị giác | @occipital
? Đọc chữ nổi bằng ngón tay thì tin đầu tiên tới thùy nào? | Thùy nào nhận cảm giác sờ? | Thùy đỉnh | @parietal
? Hai nửa não nói chuyện với nhau qua đâu? | Bó sợi lớn ở giữa. | Thể chai | @callosum

# BIO_HUMAN_BODY
T: Cơ thể nhìn từ phía trước. Não trong hộp sọ. Trong ngực có hai lá phổi, tim ở giữa hơi lệch sang trái cơ thể. Dưới cơ hoành là gan bên phải cơ thể, dạ dày và lách bên trái cơ thể. Ruột ở giữa bụng, hai thận nằm phía sau lưng, bàng quang dưới cùng.
H: Các cơ quan nằm sát nhau trong hai khoang: khoang ngực và khoang bụng, ngăn bởi cơ hoành.
V: Đặt tay lên ngực trái nghe tim đập, đặt tay dưới mạng sườn phải là vùng gan.
? Đau vùng bụng trên bên phải thì nghĩ tới cơ quan nào? | Cơ quan lớn nhất ở phía đó. | Gan hoặc túi mật | @liver
? Cơ nào ngăn ngực với bụng? | Khi nấc cụt cơ nào giật? | Cơ hoành | @diaphragm
? Thận nằm phía trước hay phía sau ổ bụng? | Đau lưng có khi do thận. | Phía sau, hai bên cột sống | @kidney

# BIO_MUSCLES
T: Hình người phủ cơ, xoay được để xem trước và sau. Phía trước có cơ ngực, cơ bụng, cơ nhị đầu, cơ tứ đầu đùi. Phía sau có cơ thang, cơ lưng rộng, cơ tam đầu, cơ mông, cơ bụng chân và gân gót.
H: Cơ chỉ biết kéo, không biết đẩy, nên thường làm việc thành cặp: cơ này co thì cơ kia duỗi.
V: Gập khuỷu tay và đặt tay kia lên bắp tay: em thấy cơ nhị đầu cứng và phồng lên.
? Khi duỗi thẳng tay, cơ nào co? | Cơ đối diện với cơ nhị đầu. | Cơ tam đầu | @triceps
? Kiễng chân thì cơ nào làm việc? | Sờ phía sau cẳng chân. | Cơ bụng chân, kéo qua gân gót | @gastrocnemius
? Cơ nào lớn và khỏe khi đứng dậy khỏi ghế? | Phần nào đẩy người lên? | Cơ mông lớn và cơ tứ đầu đùi | @gluteus

# BIO_CIRCULATION_BODY
T: Hình người trong suốt. Tim ở ngực, từ tim động mạch màu đỏ tỏa ra đầu, tay, thận và chân; tĩnh mạch màu xanh đi song song trở về tim.
H: Tim bơm máu vào động mạch chủ, chia nhỏ dần thành mao mạch, giao oxygen rồi theo tĩnh mạch về tim. Tĩnh mạch chân có van để máu không tụt xuống.
V: Bắt mạch ở cổ, ở cổ tay, ở mu bàn chân: cùng một nhịp tim truyền đi khắp nơi.
? Đứng lâu thì chân sưng, vì sao? | Máu ở chân phải đi lên chống lại cái gì? | Vì máu khó trở về tim ngược trọng lực | @leg_veins
? Bắt mạch ở cổ là sờ vào mạch nào? | Mạch nào đưa máu lên não? | Động mạch cảnh | @carotid
? Mạch nào đưa máu từ tim tới phổi? | Nó mang máu nghèo oxygen. | Động mạch phổi | @pulmonary

# BIO_NERVOUS_BODY
T: Hình người với não ở trên, tủy sống dọc lưng, từ đó các dây thần kinh màu vàng tỏa thành chùm ở vai xuống tay và ở thắt lưng xuống chân.
H: Dây thần kinh mang lệnh ra cơ và mang cảm giác về. Dây dài nhất đi từ thắt lưng xuống tận bàn chân.
V: Gõ nhẹ vào mặt trong khuỷu tay, em thấy tê rần tới ngón út: đó là dây thần kinh trụ.
? Đau lan từ mông xuống chân thường do dây nào? | Dây dài và to nhất cơ thể. | Dây thần kinh hông | @sciatic_n
? Chùm dây ở vai điều khiển phần nào? | Nó đi xuống đâu? | Cánh tay và bàn tay | @brachial_plexus
? Ngón cái tê khi gõ phím nhiều thường do dây nào bị chèn? | Dây nào chui qua ống cổ tay? | Dây thần kinh giữa | @median_n
`;
