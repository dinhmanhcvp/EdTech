/** Vật lí. Cách viết: xem `story/index.ts`. Bố cục tả đúng theo hình đang vẽ; sửa hình thì sửa cả lời. */
export const LY = String.raw`
# PHYS_RADIOACTIVE_DECAY
T: Đồ thị có trục ngang là thời gian, trục đứng là phần trăm số hạt còn lại. Đường cong bắt đầu ở mức cao nhất bên trái rồi đổ xuống bên phải, lúc đầu dốc, càng về sau càng thoải và tiến sát trục ngang mà không chạm.
H: Mỗi hạt nhân tự phân rã vào một lúc không ai đoán trước được. Nhưng với rất nhiều hạt thì sau mỗi chu kì bán rã, số hạt còn lại luôn đúng bằng một nửa của lúc trước đó: còn một nửa, rồi một phần tư, rồi một phần tám.
V: Cầm một tờ giấy, gấp đôi lại rồi lại gấp đôi nữa. Mỗi lần gấp, diện tích còn một nửa của lần trước, chứ không phải bớt đi một miếng bằng nhau.
? Sau hai chu kì bán rã, mẫu có phân rã hết không? | Lần thứ hai, một nửa ấy là một nửa của cái gì: của số ban đầu hay của số đang còn? | Còn một phần tư, vì mỗi chu kì chỉ mất một nửa của số đang còn | @N
? Chất có chu kì bán rã dài hơn thì đường cong đổ xuống nhanh hơn hay chậm hơn? | Cần chờ bao lâu để mất một nửa? | Chậm hơn, vì phải lâu hơn mới mất một nửa | T=9000
? Nhà khảo cổ đo thấy chỉ còn 25% carbon 14 thì mẫu trải qua mấy chu kì? | Từ 100% phải chia đôi mấy lần để được 25%? | Hai chu kì | r=25;@age

# PHYS_EM_WAVE_3D
T: Một trục thẳng đi từ bên trái sang bên phải là hướng sóng truyền. Mặt phẳng đứng chứa đường hình sin màu đỏ là điện trường, các mũi tên của nó chỉ lên rồi chỉ xuống. Mặt phẳng nằm ngang chứa đường hình sin màu xanh là từ trường, mũi tên chỉ ra trước rồi ra sau. Hai đường cùng cắt trục ở các điểm giống nhau.
H: Khi sóng chạy tới, tại một chỗ cố định điện trường và từ trường lớn dần, cùng đạt cực đại một lúc, cùng về không một lúc rồi đổi chiều. Cả hai luôn vuông góc với nhau và vuông góc với hướng truyền.
V: Duỗi tay phải ra: ngón giữa, ngón trỏ, ngón cái làm ba cạnh vuông góc như góc của một chiếc hộp. Một ngón là điện trường, một ngón là từ trường, ngón còn lại là hướng sóng đi.
? Khi điện trường tại một điểm bằng không thì từ trường tại đó đang thế nào? | Dò theo trục, xem hai đường cắt trục ở những chỗ nào. | Cũng bằng không, vì hai trường dao động cùng pha | @E
? Bước sóng dài gấp đôi thì tần số đổi ra sao? | Tốc độ trong chân không có đổi không? Tích của bước sóng và tần số bằng gì? | Tần số còn một nửa, vì tích của chúng luôn bằng tốc độ ánh sáng | lam=4;@f
? Vì sao gọi đây là sóng ngang? | So hướng của các mũi tên với hướng truyền. | Vì điện trường và từ trường đều vuông góc với hướng truyền | @perp

# PHYS_TWO_MOVERS
T: Phía trên là đường hai làn, mỗi xe có mũi tên chỉ chiều đi; hai biển A, B đánh dấu hai đầu đường, ở B có thêm biển quay đầu khi xe phải quay lại. Phía dưới là đồ thị: trục ngang là thời gian, trục đứng là vị trí, mỗi xe là một đường, chấm trên đường chạy theo thời gian.
H: Xe chạy đều thì mỗi giây đi thêm một đoạn bằng nhau, đường trên đồ thị là đoạn thẳng. Hai xe ở cùng một chỗ là lúc hai đường cắt nhau: đi ngược chiều hoặc xe sau nhanh hơn thì khoảng cách thu hẹp, xe sau không nhanh hơn thì không đuổi kịp. Xe tới B rồi quay đầu thì đường gãy khúc đi xuống, lúc nghỉ thì đường nằm ngang.
V: Đặt hai ngón tay ở hai đầu mép bàn rồi cho chúng trượt lại phía nhau, một ngón nhanh, một ngón chậm: hai ngón chạm nhau gần phía ngón chậm hơn.
? Nếu xe 1 đi nhanh gấp đôi thì chỗ gặp dời về phía nào? | Trong cùng một khoảng thời gian, xe 1 lúc này đi được xa hơn hay gần hơn? | Dời về phía B và gặp sớm hơn | v1=80;@meet
? Đi cùng chiều, khi nào xe phía sau không bao giờ đuổi kịp? | So quãng đường hai xe đi thêm trong cùng một giây. | Khi xe sau không nhanh hơn xe trước | dir=same;chạy
? Trên đồ thị, điểm nào cho biết lúc và chỗ gặp nhau? | Lúc gặp thì hai xe có chung những gì? | Giao điểm của hai đường | @meet;chạy

# PHYS_RAIL_ROD
T: Hai thanh ray kim loại nằm ngang song song, đầu bên trái nối kín qua một bóng đèn hoặc một nguồn điện. Một thanh sáng màu vàng đặt ngang hai ray, hai đầu ghi M và N. Khắp vùng giữa là các kí hiệu tròn chỉ từ trường đi vào hoặc đi ra khỏi mặt hình. Mũi tên chỉ chiều vận tốc, chiều dòng điện và chiều lực.
H: Khi kéo thanh sang phải, mạch kín rộng ra, từ thông đổi nên có dòng điện làm đèn sáng, và lực từ lên thanh hướng ngược lại tay kéo. Khi nối nguồn thì ngược lại: dòng điện có trước, lực từ đẩy thanh trượt đi.
V: Quay tay một máy phát nhỏ đang thắp đèn thấy nặng tay hơn lúc không nối đèn, đó chính là lực cản ấy.
? Đổi chiều từ trường thì chiều dòng điện và chiều lực từ thế nào khi vẫn kéo sang phải? | Lực từ luôn phải làm gì đối với chuyển động? | Dòng điện đổi chiều, lực từ vẫn cản chuyển động | b=out;@F
? Kéo thanh nhanh gấp đôi thì đèn thế nào? | Trong mỗi giây, mạch kín rộng thêm bao nhiêu? | Suất điện động tăng gấp đôi, đèn sáng hơn | v=8;@I
? Nối nguồn thay cho bóng đèn thì thanh làm gì? | Đoạn dây có dòng điện đặt trong từ trường chịu gì? | Lực từ đẩy thanh chạy | mode=power;chạy

# PHYS_PHOTOELECTRIC
T: Giữa hình là một bóng thủy tinh đã hút chân không, bên trái có tấm kim loại cathode, bên phải có anode. Đèn ở góc trên bên trái chiếu chùm sáng vào cathode. Dưới bóng là mạch ngoài có nguồn và điện kế, dưới nữa là đồ thị dòng điện theo hiệu điện thế.
H: Mỗi hạt ánh sáng đập vào kim loại trao trọn năng lượng cho một electron. Đủ thắng công thoát thì electron bật ra bay sang anode thành dòng điện; không đủ thì không có gì bật ra dù đèn sáng đến đâu. Đặt hiệu điện thế ngược đủ lớn thì electron quay đầu và dòng tắt.
V: Ném bóng nhỏ vào quả dừa trên cây: một cú ném đủ mạnh thì dừa rơi, còn ném nhẹ nghìn lần liên tiếp cũng không rơi.
? Ánh sáng bước sóng dài hơn giới hạn, tăng độ sáng thì có electron không? | Độ sáng làm thay đổi số hạt ánh sáng hay năng lượng mỗi hạt? | Không, vì mỗi hạt vẫn không đủ năng lượng | lam=800;P=100
? Đổi hiệu điện thế thành âm thì dòng điện thế nào? | Lực điện lúc này kéo electron về phía nào? | Dòng yếu dần rồi tắt | U=-3;chạy
? Ánh sáng bước sóng ngắn hơn thì electron bật ra thế nào? | Phần năng lượng dư sau khi thắng công thoát đi đâu? | Electron có động năng cực đại lớn hơn | lam=250;@Ed

# PHYS_EARTH_SEASONS
T: Bên trái là Mặt Trời màu vàng ở giữa, quanh nó là đường quỹ đạo nét đứt có ghi bốn mốc 21 tháng 3, 21 tháng 6, 23 tháng 9 và 22 tháng 12, Trái Đất là chấm xanh nằm trên đường đó. Bên phải là Trái Đất phóng to, nửa quay về Mặt Trời thì sáng, nửa kia tối, trục nối cực Bắc với cực Nam nằm nghiêng. Góc dưới bên trái là kính soi góc của tia nắng lúc trưa.
H: Trái Đất đi một vòng quanh Mặt Trời hết một năm, trong khi trục luôn nghiêng về cùng một phía. Nửa năm Bắc bán cầu ngả về phía Mặt Trời: nắng chiếu gần thẳng đứng, ngày dài, là mùa hè. Nửa năm sau nó ngả ra xa: nắng xiên, ngày ngắn, là mùa đông. Nam bán cầu thì ngược lại.
V: Chiếu đèn pin thẳng góc vào lòng bàn tay thì vệt sáng nhỏ và ấm; nghiêng bàn tay đi, cũng lượng ánh sáng ấy trải ra rộng hơn nên mỗi chỗ ấm ít hơn.
? Nếu trục Trái Đất đứng thẳng, không nghiêng, thì các mùa sẽ thế nào? | Khi đó góc nắng lúc trưa ở quê em có đổi trong năm không? | Hầu như không còn mùa, ngày đêm quanh năm dài bằng nhau | tilt=0;@eps
? Mùa hè có phải vì Trái Đất ở gần Mặt Trời hơn không? | Cùng ngày đó Nam bán cầu đang là mùa gì? | Không, vì cùng lúc đó hai bán cầu có mùa trái ngược; nguyên nhân là trục nghiêng | @dec
? Ngày 21 tháng 6, đi càng gần cực Bắc thì ban ngày dài ra hay ngắn lại? | Phần nào của vòng vĩ tuyến ấy nằm trong nửa sáng? | Dài ra, tới gần cực thì sáng suốt 24 giờ | day=172;lat=70;@D

# PHYS_NEWTON_CRADLE
T: Một khung kim loại, trên đó treo một hàng năm quả cầu thép giống nhau, sát cạnh nhau. Những quả được nâng lên có màu cam nằm lệch sang trái, các quả đứng yên màu xám nằm thẳng hàng ở giữa.
H: Quả bên trái rơi xuống, đập vào hàng quả đang đứng yên. Các quả ở giữa hầu như không nhúc nhích, còn đúng bằng ấy quả ở đầu bên phải văng lên gần tới độ cao cũ, rồi rơi trở lại và mọi thứ lặp lại theo chiều ngược.
V: Xếp mấy đồng xu sát nhau trên bàn rồi búng một đồng vào đầu này: chỉ một đồng ở đầu kia bật ra, các đồng giữa nằm yên. Tiếng lách cách đều đều chính là từng lần va.
? Nâng hai quả thì bên kia mấy quả văng lên? | Nếu chỉ một quả bay ra với tốc độ gấp đôi, động lượng có bảo toàn không? Còn động năng? | Hai quả, vì chỉ như vậy động lượng và động năng mới cùng được bảo toàn | n=2;chạy
? Vì sao ngoài đời con lắc này rồi cũng dừng? | Nghe tiếng va là nghe năng lượng đi đâu? | Mỗi lần va và khi bay trong không khí, một phần cơ năng thành âm thanh và nhiệt | loss=0.2;@ak
? Nâng quả cầu cao hơn thì đại lượng nào ngay trước va chạm tăng? | Độ cao biến thành cái gì khi rơi xuống? | Vận tốc và động lượng, vì thế năng lớn hơn đổi thành động năng lớn hơn | th0=60;@v

# PHYS_FREE_FALL
T: Bên trái là ống thẳng đứng cạnh một cây thước, trong ống có hòn bi thép và một chiếc lông chim được thả cùng lúc. Vệt mờ đánh dấu vị trí sau những khoảng thời gian bằng nhau, càng xuống dưới các vệt càng cách xa nhau. Bên phải là hai đồ thị: phía trên là quãng đường theo thời gian, cong lên; phía dưới là vận tốc theo thời gian, là đường thẳng đi lên.
H: Vừa thả ra, vật rơi chậm rồi mỗi giây nhanh thêm gần 10 m/s. Khi đã hút hết không khí, bi thép và lông chim rơi ngang nhau và chạm đáy cùng lúc. Khi có không khí, lông chim bị cản mạnh nên rơi sau.
V: Buộc các hạt vào sợi dây sao cho khoảng cách tăng theo tỉ lệ một, ba, năm, bảy rồi thả xuống nền: em sẽ nghe các tiếng cộc cách đều nhau.
? Trong ống đã hút hết không khí, bi thép hay lông chim chạm đáy trước? | Vật nặng bị hút mạnh hơn, nhưng nó cũng khó tăng tốc hơn. Hai điều ấy bù nhau thế nào? | Chạm cùng lúc, vì gia tốc rơi không phụ thuộc khối lượng | air=vac;chạy
? Thả từ độ cao gấp bốn thì thời gian rơi gấp mấy? | Trong công thức quãng đường, thời gian đứng ở lũy thừa mấy? | Gấp hai, vì quãng đường tỉ lệ với bình phương thời gian | h=80;@T
? Trên Mặt Trăng, cùng độ cao, vật chạm đất sớm hơn hay muộn hơn? | Lực hút ở đó mạnh hay yếu hơn Trái Đất? | Muộn hơn, vì gia tốc rơi tự do nhỏ hơn khoảng sáu lần | g=moon;@g

# PHYS_KINEMATICS_1D
T: Phía trên là một chiếc xe trên đường thẳng có thước đo, gốc O ở bên trái, mũi tên trên xe cho biết vận tốc và gia tốc. Phía dưới có hai đồ thị: bên trái là độ dịch chuyển theo thời gian, bên phải là vận tốc theo thời gian, một chấm trên mỗi đồ thị chạy cùng lúc với xe.
H: Xe chạy tới đâu thì hai chấm đi theo tới đó. Chuyển động đều cho đồ thị độ dịch chuyển là đường thẳng và đồ thị vận tốc nằm ngang. Có gia tốc thì đồ thị độ dịch chuyển uốn cong còn đồ thị vận tốc nghiêng.
V: Ngồi trên xe buýt nhắm mắt: xe chạy đều thì em không thấy gì, xe tăng tốc thì lưng bị ép vào ghế, xe phanh thì người chúi về trước. Cái em cảm thấy là gia tốc, không phải vận tốc.
? Đồ thị vận tốc nằm ngang thì đồ thị độ dịch chuyển có dạng gì? | Mỗi giây xe đi thêm được bao nhiêu, có đổi không? | Đường thẳng nghiêng đều, vì mỗi giây đi thêm một đoạn bằng nhau | m=uniform;@slope
? Vận tốc đang dương mà gia tốc âm thì xe làm gì? | Mỗi giây vận tốc được cộng thêm một số âm. | Chậm dần, dừng lại rồi chạy ngược | m=accel;v0=8;a=-2;chạy
? Phần diện tích dưới đồ thị vận tốc cho biết điều gì? | Chiều cao là vận tốc, bề rộng là thời gian; nhân lại ra gì? | Độ dịch chuyển của xe | @area

# PHYS_RELATIVE_VELOCITY
T: Dòng sông nằm ngang giữa hình, bờ xuất phát ở dưới có bến A, bờ bên kia ở trên có bến đối diện. Con thuyền ở giữa mang ba mũi tên: vận tốc so với nước, vận tốc của dòng nước chỉ sang phải, và mũi tên tổng của hai mũi tên ấy là đường thuyền đi thật.
H: Thuyền hướng mũi sang bờ kia nhưng nước đẩy nó xuôi sang phải, nên nó đi chéo và cập bờ lệch khỏi bến đối diện. Muốn tới đúng bến thì phải chếch mũi ngược dòng.
V: Đi ngang qua một băng chuyền đang chạy: chân em bước thẳng nhưng tới mép bên kia thì đã bị đưa đi một đoạn.
? Nước chảy mạnh hơn, mũi thuyền vẫn vuông góc bờ, thì thời gian qua sông có đổi không? | Phần vận tốc nào đưa thuyền sang bờ kia? | Không đổi, vì dòng nước chảy dọc bờ không giúp cũng không cản việc sang ngang | th=0;vr=6;@T
? Muốn cập đúng bến đối diện thì mũi thuyền phải hướng về phía nào? | Phần vận tốc dọc bờ của thuyền phải làm gì với vận tốc nước? | Chếch ngược dòng để phần dọc bờ triệt tiêu vận tốc nước | th=-37;@vpar
? Nếu nước chảy nhanh hơn thuyền thì có thể sang đúng bến đối diện không? | Chếch hết cỡ thì phần ngược dòng lớn nhất là bao nhiêu? | Không, vì phần ngược dòng không thể lớn hơn vận tốc thuyền | vb=3;vr=6;@drift

# PHYS_MEASUREMENT_ERROR
T: Phía trên là một thanh gỗ đặt trên thước, đầu trái ở vạch 0. Phía dưới bên trái là trục số, mỗi chấm là kết quả một lần đo, các chấm chồng lên nhau quanh giá trị thật; vạch đỏ là giá trị trung bình. Phía dưới bên phải là kính lúp soi mép thanh gỗ trên vạch chia.
H: Đo đi đo lại cùng một vật, kết quả mỗi lần lệch một chút. Lấy trung bình thì những lần lệch qua bên trái và bên phải bù bớt cho nhau, nên trung bình gần giá trị thật hơn từng lần đo.
V: Dùng gang tay đo chiều dài mặt bàn năm lần: mỗi lần ra hơi khác. Gang tay to thì không đọc được phần lẻ, đó là sai số dụng cụ.
? Đo càng nhiều lần thì phần sai số nào giảm, phần nào không? | Thước có khắc thêm vạch khi em đo nhiều lần không? | Trung bình ổn định hơn nhờ sai số ngẫu nhiên bù nhau, còn sai số dụng cụ không đổi | n=30;@mean
? Dùng thước chia nhỏ hơn thì được lợi gì? | Kính lúp cho thấy khoảng cách giữa hai vạch cạnh nhau. | Sai số dụng cụ nhỏ hơn, vì nó lấy theo độ chia nhỏ nhất | res=0.01;@dc
? Đo 10 cm và đo 1 m cùng sai 1 mm, phép đo nào chính xác hơn? | So 1 mm với chính độ dài được đo. | Phép đo 1 m, vì sai số tỉ đối nhỏ hơn | @rel

# PHYS_FORCE_COMPOSITION
T: Trên mặt bàn kẻ ô có một chiếc vòng ở giữa. Từ vòng có mũi tên lực thứ nhất kéo sang phải và mũi tên lực thứ hai kéo chếch lên. Hai mũi tên là hai cạnh của hình bình hành, đường chéo màu xanh lá đi từ vòng là hợp lực. Ở chế độ cân bằng, vòng được hai sợi dây kéo chếch lên hai phía và một vật nặng kéo xuống.
H: Đổi góc giữa hai lực thì đường chéo dài ra hoặc ngắn lại. Hai lực cùng hướng cho hợp lực lớn nhất, ngược hướng cho hợp lực nhỏ nhất.
V: Hai bạn cùng kéo tay em: cùng về một phía thì mạnh nhất; mỗi bạn một phía ngược nhau thì gần như không đi đâu cả.
? Hai lực 10 N và 8 N có thể cho hợp lực nhỏ nhất là bao nhiêu? | Cho hai bạn kéo ngược chiều nhau. | 2 N, khi góc là 180° | mode=sum;F1=10;F2=8;a=180;@F
? Treo vật bằng hai dây, dây càng gần nằm ngang thì lực căng thế nào? | Phần nào của lực căng đỡ được trọng lượng? | Càng lớn, vì phần thẳng đứng nhỏ đi nên dây phải căng hơn | mode=balance;al=80;b=80;@T1
? Tăng góc giữa hai lực thì hợp lực tăng hay giảm? | Hai lực còn giúp nhau nhiều như trước không? | Giảm | mode=sum;a=150;@cosa

# PHYS_MOMENT_LEVER
T: Một thanh ngang đặt trên trụ đỡ ở giữa. Vật xanh treo bên trái, vật vàng treo bên phải, phía trên thanh có đường đo khoảng cách từ mỗi vật tới trụ đỡ. Dòng chữ trên cùng báo thanh cân bằng hay lệch về bên nào.
H: Mỗi vật làm thanh quay về phía của nó. Tác dụng quay bằng lực nhân khoảng cách tới trụ. Bên nào có tích lớn hơn thì bên đó đi xuống; hai tích bằng nhau thì thanh nằm ngang.
V: Mở cửa bằng cách đẩy ở mép xa bản lề thì nhẹ, đẩy sát bản lề thì rất nặng. Cùng một lực, tay đòn dài hơn thì quay dễ hơn.
? Vật 4 kg cách trụ 2 m. Vật 2 kg phải đặt cách trụ bao xa để cân bằng? | Tính tích khối lượng nhân khoảng cách bên trái. | 4 m | m1=4;d1=2;m2=2;d2=4;@bal
? Có thể dùng vật nhẹ nâng được vật nặng không? | Ngoài khối lượng còn cái gì trong tích? | Được, nếu vật nhẹ ở xa trụ hơn đủ nhiều | m1=8;d1=0.5;m2=1;d2=4;@d
? Dời cả hai vật ra xa gấp đôi thì thanh còn cân bằng không? | Hai tích cùng thay đổi thế nào? | Còn, vì hai moment cùng tăng gấp đôi | @M

# PHYS_NEWTON_LAWS
T: Một chiếc xe trên đường ngang, mũi tên xanh kéo sang phải là lực kéo, mũi tên đỏ sát mặt đường hướng ngược lại là lực ma sát. Ở chế độ máy Atwood, hai vật treo hai đầu một sợi dây vắt qua ròng rọc.
H: Lực kéo lớn hơn ma sát thì xe nhanh dần, phần lực còn dư càng lớn thì tăng tốc càng mạnh. Với ròng rọc, vật nặng hơn đi xuống, vật nhẹ hơn đi lên, cùng một gia tốc.
V: Đẩy xe hàng rỗng thì nó vọt đi, chất đầy hàng rồi đẩy mạnh như cũ thì nó nhích chậm hơn nhiều.
? Giữ nguyên lực kéo mà tăng khối lượng xe gấp đôi, bỏ qua ma sát, thì gia tốc thế nào? | Cùng một lực phải lo cho bao nhiêu khối lượng? | Còn một nửa | mode=cart;mu=0;m=10;@a
? Lực kéo đúng bằng ma sát trượt khi xe đang chạy thì xe dừng ngay chăng? | Hợp lực lúc đó là bao nhiêu? | Không, xe chạy tiếp với vận tốc không đổi | @Fnet
? Hai vật ở máy Atwood nặng bằng nhau thì chuyện gì xảy ra? | Hiệu khối lượng bằng bao nhiêu? | Gia tốc bằng không: hệ đứng yên hoặc chạy đều | mode=atwood;m=5;m2=5;@dm

# PHYS_SPRING_HOOKE
T: Một thanh ngang cố định ở trên, lò xo treo thẳng đứng xuống, đầu dưới móc vật nặng. Bên phải là vạch chưa treo và khoảng đo độ giãn. Có thể ghép hai lò xo nối tiếp hay song song.
H: Vật kéo lò xo dài ra cho tới khi lực đàn hồi kéo lên vừa bằng trọng lượng kéo xuống thì dừng. Vật nặng gấp đôi thì giãn gấp đôi.
V: Kéo sợi dây chun: kéo càng dài càng thấy nặng tay. Hai sợi chun chập song song thì cứng hơn, hai sợi nối đuôi nhau thì mềm hơn.
? Hai lò xo giống nhau nối tiếp thì cứng hơn hay mềm hơn một lò xo? | Mỗi lò xo có phải chịu cả trọng lượng không? Tổng độ giãn là bao nhiêu? | Mềm hơn, độ cứng còn một nửa vì mỗi lò xo đều giãn đủ | mode=series;@k
? Còn ghép song song thì sao? | Mỗi lò xo đỡ mấy phần trọng lượng? | Cứng hơn, độ cứng cộng lại | mode=parallel;@k
? Treo vật nặng gấp ba thì độ giãn thế nào? | Lực đàn hồi phải bằng gì khi vật đứng yên? | Gấp ba, trong giới hạn đàn hồi | m=3;@dl

# PHYS_FLUID_PRESSURE
T: Một bể nước lớn ở giữa, khối gỗ ở trên mặt nước mang mũi tên đẩy lên và mũi tên trọng lượng kéo xuống. Một chấm đỏ trong nước là điểm đo, thước độ sâu ở mép phải bể. Cột đứng bên phải cho biết phần áp suất do nước gây ra.
H: Càng xuống sâu, phần nước đè phía trên càng nhiều nên áp suất càng lớn. Mặt dưới của vật bị ép mạnh hơn mặt trên, phần chênh lệch ấy là lực đẩy lên. Vật nhẹ hơn chất lỏng thì nổi, nặng hơn thì chìm.
V: Lặn xuống bể bơi, tai càng xuống càng tức. Ấn quả bóng xuống nước, tay thấy nước đẩy nó lên.
? Xuống sâu gấp đôi thì áp suất toàn phần có gấp đôi không? | Ngay trên mặt nước áp suất đã bằng không chưa? | Không, vì còn áp suất khí quyển; chỉ phần do nước gấp đôi | h=8;@rgh
? Khối thép chìm trong nước có nổi trong thủy ngân không? | So khối lượng riêng của thép với của thủy ngân. | Có, vì thủy ngân nặng hơn thép | rho=13600;rhoO=7800;@Fa
? Khi vật nổi yên, lực đẩy so với trọng lượng thế nào? | Vật có đang nhanh dần lên hay xuống không? | Bằng nhau | rho=1000;rhoO=600;@P

# PHYS_WORK_ENERGY
T: Bên trái là con dốc cao ở phía trái thoải xuống phía phải, một khối hộp trượt trên dốc. Bên phải có ba cột: thế năng, động năng và nhiệt do ma sát; vạch nét đứt phía trên là năng lượng ban đầu.
H: Khối hộp trượt xuống: cột thế năng thấp dần, cột động năng cao dần. Có ma sát thì cột nhiệt cũng cao lên. Cộng ba cột lại lúc nào cũng chạm đúng vạch nét đứt.
V: Trượt cầu trượt: càng xuống càng nhanh, và tới chân thì quần áo hơi nóng lên vì cọ xát.
? Không có ma sát, vận tốc ở chân dốc có phụ thuộc khối lượng không? | Khối lượng xuất hiện ở cả hai phía của phép bảo toàn. | Không, chỉ phụ thuộc độ cao | mu=0;m=10;@v
? Có ma sát thì năng lượng có mất đi không? | Tìm cột thứ ba. | Không mất, một phần cơ năng thành nhiệt | mu=0.4;chạy
? Dốc thoải hơn nhưng cùng độ cao và không ma sát thì vận tốc chân dốc thế nào? | Thế năng ban đầu có đổi không? | Như nhau, chỉ là tới lâu hơn | mu=0;al=20;@h

# PHYS_COLLISION_1D
T: Trên đường ray thẳng có thước đo, xe xanh ở bên trái, xe cam ở bên phải. Trên đầu mỗi xe có số đo và mũi tên vận tốc, dòng chữ dưới cùng báo trước hay sau va chạm.
H: Hai xe tiến tới, chạm nhau trong chốc lát rồi đổi vận tốc. Va mềm thì dính vào nhau đi chung; va đàn hồi thì bật ra. Dù thế nào, tổng động lượng trước và sau vẫn bằng nhau.
V: Hai viên bi ve gõ vào nhau thì bật ra kêu tách một tiếng; hai cục đất nặn ném vào nhau thì dính lại và bẹp đi.
? Hai xe dính vào nhau thì động lượng hay động năng bị hao? | Chỗ bẹp, tiếng động lấy năng lượng từ đâu? | Động năng giảm, động lượng vẫn bảo toàn | e=0;@Ek2
? Hai xe nặng bằng nhau, va đàn hồi, một xe đang đứng yên thì sau va chạm ra sao? | Nhớ lại hai viên bi trên bàn. | Chúng đổi vận tốc cho nhau: xe tới dừng, xe kia chạy đi | m1=4;m2=4;v1=4;v2=0;e=1;chạy
? Xe nhẹ đâm vào xe rất nặng đang đứng yên thì xe nhẹ thế nào? | Quả bóng đập vào tường thì sao? | Bật ngược lại | m1=1;m2=10;v2=0;e=1;@u1

# PHYS_CIRCULAR_MOTION
T: Một đĩa tròn nhìn từ trên xuống, vật nhỏ nằm trên vòng tròn nét đứt quanh tâm. Mũi tên xanh lá là vận tốc, tiếp xúc với vòng tròn; mũi tên đỏ là gia tốc, chỉ vào tâm. Ở chế độ vệ tinh, vòng tròn bao quanh Trái Đất.
H: Vật chạy đều quanh tâm. Độ lớn vận tốc không đổi nhưng hướng đổi liên tục, nên vẫn có gia tốc luôn chỉ vào tâm. Mất lực hướng tâm thì vật bay thẳng theo phương tiếp tuyến.
V: Buộc vật nhẹ vào dây rồi quay quanh tay: tay luôn phải kéo dây vào. Thả tay ra thì vật bay thẳng ra theo hướng đang đi, không bay tỏa ra từ tâm.
? Quay đều mà vẫn có gia tốc, vì sao? | Vận tốc là mũi tên. Độ dài không đổi, còn cái gì đổi? | Vì hướng của vận tốc luôn thay đổi | mode=circle;@a
? Quay nhanh gấp đôi, tức chu kì còn một nửa, lực hướng tâm gấp mấy? | Tốc độ góc đứng ở lũy thừa mấy? | Gấp bốn | mode=circle;T=1;@F
? Vệ tinh lên cao hơn thì chạy nhanh hơn hay chậm hơn? | Lực hút ở xa mạnh hay yếu? | Chậm hơn và chu kì dài hơn | mode=sat;hk=36000;@vs

# PHYS_SHM
T: Phía trên là lò xo gắn vào tường bên trái, xe gắn đầu bên phải, vạch giữa là vị trí cân bằng, hai vạch hai bên là biên. Bên dưới bên trái là đồ thị li độ theo thời gian hình sóng, bên phải là hai cột thế năng và động năng.
H: Xe chạy qua vị trí cân bằng nhanh nhất, chậm dần ra biên, dừng một thoáng rồi quay lại. Thế năng lớn nhất ở biên, động năng lớn nhất ở giữa, hai cột thay nhau cao thấp. Có lực cản thì biên độ nhỏ dần.
V: Ngồi xích đu: ở hai đầu em như dừng lại một thoáng, ở điểm thấp nhất thì gió mạnh nhất.
? Ở vị trí nào vận tốc bằng không? | Trước khi quay đầu thì phải làm gì? | Ở hai biên | @x
? Kéo biên độ gấp đôi thì chu kì có dài gấp đôi không? | Đường dài hơn, nhưng tốc độ có như cũ không? | Không, chu kì không đổi vì tốc độ cũng tăng theo | A=10;@T
? Khi thế năng giảm thì cái gì tăng? | Nhìn hai cột thay nhau. | Động năng, tổng của chúng không đổi khi không có cản | b=0;@Wd

# PHYS_WAVE_MECH
T: Một sợi dây nằm ngang uốn hình sóng, đầu trái gắn vào cần rung. Một hạt trên dây được tô đỏ để theo dõi, phía trên có đoạn đo bước sóng, phía dưới có mũi tên chỉ chiều truyền. Có thể đổi sang sóng dọc hoặc sóng dừng.
H: Dạng sóng chạy sang phải nhưng từng hạt chỉ dao động quanh chỗ của nó: sóng ngang thì lên xuống, sóng dọc thì tới lui thành chỗ dày chỗ thưa. Sóng dừng thì có điểm đứng yên gọi là nút và điểm rung mạnh nhất gọi là bụng.
V: Cầm một đầu sợi dây thừng hất tay lên xuống: gợn chạy tới đầu kia nhưng dây thì vẫn trong tay em. Khán đài làm sóng người cũng vậy, ai ngồi chỗ nấy.
? Hạt đỏ có chạy theo sóng sang phải không? | Theo dõi riêng hạt ấy một lúc. | Không, nó chỉ dao động tại chỗ | mode=travel;chạy
? Giữ tốc độ truyền, tăng tần số thì bước sóng thế nào? | Trong một giây sóng đi được bấy nhiêu mét, chia cho nhiều đỉnh hơn. | Ngắn lại | mode=travel;f=1.5;@lam
? Trong sóng dừng, hai nút cạnh nhau cách nhau bao xa? | Một bó sóng là mấy phần bước sóng? | Nửa bước sóng | mode=standing;n=4;@half

# PHYS_ELECTRIC_FIELD
T: Hai quả cầu nhỏ: điện tích thứ nhất màu đỏ mang dấu cộng ở bên trái, điện tích thứ hai màu xanh mang dấu trừ ở bên phải. Các đường sức cong đi ra từ dấu cộng và đi vào dấu trừ, chỗ đường dày là nơi điện trường mạnh.
H: Trái dấu thì hút nhau, đường sức nối từ quả này sang quả kia. Cùng dấu thì đẩy nhau, đường sức của hai bên uốn tránh nhau. Lại gần thì lực tăng rất nhanh.
V: Hai nam châm khi quay cực khác tên thì hút dính vào nhau, quay cực cùng tên thì đẩy tay ra, càng sát càng khó giữ. Lực điện cũng hút, đẩy và mạnh lên khi lại gần như vậy.
? Đưa hai điện tích lại gần, khoảng cách còn một nửa, lực gấp mấy? | Khoảng cách đứng ở lũy thừa mấy? | Gấp bốn | d=0.5;@r2
? Hai điện tích cùng âm thì hút hay đẩy? | Dấu của tích hai số âm là gì? | Đẩy nhau | q1=-3;q2=-3;@sign
? Điện tích thứ nhất lớn gấp đôi thì lực nó chịu và lực quả kia chịu khác nhau không? | Nhớ định luật III Newton. | Hai lực luôn bằng nhau về độ lớn, ngược chiều | q1=4;q2=-2;@F

# PHYS_DC_CIRCUIT
T: Bên trái là vòng mạch hình chữ nhật: nguồn điện ở cạnh trái, hai điện trở ở cạnh trên, các chấm đỏ chạy trên dây chỉ chiều dòng điện từ cực dương qua mạch ngoài về cực âm. Bên phải là đồ thị hiệu điện thế hai cực theo cường độ dòng điện, là đường thẳng đi xuống.
H: Điện trở ngoài nhỏ đi thì dòng điện tăng, phần điện thế sụt ngay bên trong nguồn cũng tăng nên hiệu điện thế hai cực giảm.
V: Nước chảy trong ống: máy bơm là nguồn, đoạn ống hẹp là điện trở. Nối hai ống hẹp liên tiếp thì khó chảy hơn, đặt hai ống song song thì dễ chảy hơn.
? Mắc song song hai điện trở thì dòng qua nguồn tăng hay giảm so với nối tiếp? | Có thêm đường để đi thì khó hay dễ hơn? | Tăng, vì điện trở mạch ngoài nhỏ hơn | mode=parallel;@Rn
? Vì sao hiệu điện thế hai cực nguồn nhỏ hơn suất điện động khi mạch chạy? | Bên trong nguồn có điện trở không? | Vì một phần sụt trên điện trở trong | r=5;@Ir
? Khi điện trở trong bằng không thì hiệu suất bao nhiêu? | Lúc ấy có hao phí trong nguồn không? | 100% | r=0;@H

# PHYS_OSCILLOSCOPE
T: Máy dao động kí: màn hình lớn bên trái có lưới ô vuông và đường sáng hình sóng. Bên phải là hai núm xoay: núm chỉnh số vôn mỗi ô đứng và núm chỉnh thời gian mỗi ô ngang, bên dưới là chỗ cắm dây đo.
H: Đường sáng lên xuống theo điện áp. Đếm số ô ngang của một chu kì rồi nhân với thời gian mỗi ô là ra chu kì. Đếm số ô đứng từ đỉnh tới đáy rồi nhân với số vôn mỗi ô là ra điện áp đỉnh đỉnh.
V: Giống xem bản đồ: xoay núm là đổi tỉ lệ bản đồ, con đường ngoài đời không hề dài ra.
? Xoay núm số vôn mỗi ô lên gấp đôi, đường sáng thấp xuống. Điện áp thật có giảm không? | Số ô giảm, mỗi ô lại ứng với bao nhiêu vôn? | Không, chỉ thang đo đổi | vd=4;@U0
? Một chu kì chiếm 4 ô, mỗi ô 0,5 mili giây. Tần số bao nhiêu? | Tìm chu kì trước, rồi lấy nghịch đảo. | 500 héc | f=500;td=0.5;@T
? Tăng tần số tín hiệu thì trên màn hình thấy gì? | Trong cùng bề ngang có thêm bao nhiêu chu kì? | Các sóng sít lại, nhiều chu kì hơn | f=1000;@Nx

# PHYS_KINETIC_GAS_PARTICLES
T: Một chiếc bình hình chữ nhật, thành bên phải là pit-tông dịch được. Trong bình có nhiều chấm tròn là phân tử khí bay theo mọi hướng, va vào thành rồi bật lại.
H: Mỗi lần phân tử đập vào thành là một cú đẩy rất nhỏ, vô số cú đẩy cộng lại thành áp suất. Nóng hơn thì phân tử bay nhanh hơn, đập mạnh và dày hơn. Ép bình nhỏ lại thì chúng đập vào thành thường xuyên hơn.
V: Mưa rơi trên ô: từng giọt thì lộp bộp, mưa dày thì thành một lực đè đều lên tay cầm ô.
? Giữ nhiệt độ, ép thể tích còn một nửa thì áp suất thế nào? | Quãng đường giữa hai lần đập vào thành ngắn hay dài đi? | Gấp đôi | V=120;@V
? Tăng nhiệt độ thì điều gì ở phân tử thay đổi? | Nhiệt độ đo cái gì của chuyển động phân tử? | Động năng trung bình tăng, phân tử bay nhanh hơn | T=600;@vrms
? Bơm thêm khí vào bình thì sao? | Có nhiều hạt hơn cùng đập vào thành. | Áp suất tăng theo số hạt | N=80;@N

# PHYS_STATES_OF_MATTER
T: Một khung chứa các phân tử nước vẽ thành chấm tròn xanh, bên cạnh là nhiệt kế có mốc 0 °C và 100 °C, chữ bên phải báo đang là rắn, lỏng hay khí.
H: Khi lạnh, phân tử xếp thành hàng ngay ngắn và chỉ rung tại chỗ. Tới 0 °C chúng rời hàng, trượt lên nhau thành chất lỏng. Tới 100 °C chúng tách hẳn ra, bay khắp bình thành khí.
V: Lớp học trong giờ kiểm tra: ai ngồi chỗ nấy. Ra chơi: đi lại sát nhau trong lớp. Tan trường: chạy tỏa khắp sân.
? Khi nước đá đang tan, đun tiếp mà nhiệt độ không tăng. Nhiệt đi đâu? | Muốn các phân tử rời hàng thì cần làm gì? | Dùng để phá liên kết giữ các phân tử, không làm chúng nhanh hơn | T=275;@melt
? Chất rắn có phân tử đứng yên hoàn toàn không? | Quan sát kĩ một chấm khi còn ở thể rắn. | Không, chúng vẫn rung quanh chỗ của mình | T=220
? Vì sao khí nén được mà chất lỏng gần như không? | So khoảng trống giữa các chấm. | Vì phân tử khí cách nhau rất xa, còn trong chất lỏng chúng sát nhau | T=420;@boil

# PHYS_MAGNETIC_FIELD
T: Mặt phẳng phủ kín các dấu tròn có gạch chéo, nghĩa là từ trường đâm thẳng vào trang. Một hạt mang điện chạy trên vòng tròn. Ở chế độ hai dây dẫn, có hai dây thẳng song song với mũi tên lực trên mỗi dây.
H: Lực từ luôn vuông góc với vận tốc nên không làm hạt nhanh lên hay chậm đi mà chỉ bẻ hướng, hạt chạy thành vòng tròn. Hai dây có dòng điện cùng chiều thì hút nhau, ngược chiều thì đẩy nhau.
V: Dắt chó bằng dây khi nó chạy: dây luôn kéo ngang so với hướng chạy, nên nó chạy vòng quanh em.
? Từ trường mạnh hơn thì vòng tròn rộng ra hay hẹp lại? | Bẻ hướng mạnh hơn thì đường cong gắt hơn hay thoải hơn? | Hẹp lại | mode=lorentz;B=40;@R
? Hạt chạy nhanh gấp đôi thì một vòng mất ít thời gian hơn không? | Bán kính cũng thay đổi theo. | Không, chu kì không đổi vì vòng cũng dài gấp đôi | mode=lorentz;v=4;@Tper
? Hai dây có dòng điện ngược chiều thì sao? | Thử đổi dấu một dòng. | Đẩy nhau | mode=wire;I1=5;I2=-5;@Fl

# PHYS_EM_INDUCTION
T: Bên trái, các mũi tên song song là từ trường hướng sang phải, khung dây nhìn từ trên xuống là đoạn thẳng xoay quanh một trục. Bên phải có hai đồ thị hình sóng: phía trên là từ thông, phía dưới là suất điện động, hai đồ thị lệch nhau một phần tư chu kì.
H: Khung quay thì số đường sức xuyên qua khung lúc nhiều lúc ít. Từ thông biến đổi nhanh nhất đúng lúc nó bằng không, khi đó suất điện động lớn nhất; khi từ thông lớn nhất thì nó không đổi trong thoáng chốc nên suất điện động bằng không.
V: Hứng mưa bằng chiếc rổ: để ngang thì hứng được nhiều nhất, dựng đứng lên thì mưa lọt hết qua hai bên.
? Lúc từ thông lớn nhất thì suất điện động là bao nhiêu? | Ở đỉnh sóng, đường từ thông dốc hay nằm ngang? | Bằng không, vì suất điện động theo tốc độ biến đổi của từ thông | @e
? Quay nhanh gấp đôi thì suất điện động cực đại thế nào? | Từ thông đổi cùng lượng nhưng trong thời gian ngắn hơn. | Gấp đôi, và tần số cũng gấp đôi | f=4;@E0
? Giữ khung đứng yên trong từ trường rất mạnh thì có điện không? | Cái gì phải biến đổi? | Không, vì từ thông không đổi | @Phi

# PHYS_ELECTROMAGNET
T: Cuộn dây đồng nằm ngang ở giữa, hai đầu nối xuống nguồn điện bên dưới. Thanh lõi sắt ở bên trái, có thể đẩy vào lòng cuộn dây. Quanh cuộn dây là các đường sức từ cong khép kín và những kim nam châm nhỏ quay theo đường sức. Cột bên phải đo độ mạnh của từ trường.
H: Có dòng điện chạy, cuộn dây thành nam châm, một đầu là cực Bắc, đầu kia là cực Nam, và hút lõi sắt vào. Lõi vào càng sâu, từ trường càng mạnh lên rất nhiều. Đổi chiều dòng điện thì hai cực đổi chỗ, các kim quay ngược lại.
V: Cầm chiếc đinh gần nam châm: tay thấy đinh bị kéo đi, càng gần càng khó giữ. Tắt điện thì đinh rời ra.
? Đẩy lõi sắt vào giữa cuộn dây thì từ trường đổi thế nào? | Sắt có tự biến thành nam châm khi nằm trong từ trường không? | Mạnh lên rất nhiều, vì lõi sắt bị từ hóa và góp thêm | x=0;@B
? Đổi chiều dòng điện thì lõi sắt bị đẩy ra chăng? | Lúc đó cực của lõi sắt có đổi theo không? | Không, vẫn bị hút, vì lõi sắt cũng đổi cực theo | I=-3;@I
? Muốn nam châm điện khỏe hơn mà không tăng dòng điện thì làm gì? | Còn những đại lượng nào trong công thức? | Tăng số vòng dây, hoặc cho lõi sắt vào sâu | N=1000;@N

# PHYS_ALPHA_SCATTERING
T: Chùm hạt alpha bay từ bên trái sang theo các đường song song. Chấm đỏ nhỏ bên phải là hạt nhân, vòng nét đứt quanh nó là khoảng cách gần nhất mà hạt bắn thẳng tới được. Các đường cong cho thấy hạt bị bẻ hướng.
H: Đa số hạt đi xa hạt nhân nên bay gần như thẳng. Hạt nào nhắm gần tâm thì bị đẩy mạnh và lệch nhiều, hạt nhắm đúng tâm thì bật ngược trở lại. Vì rất ít hạt bật lại nên hạt nhân phải rất nhỏ.
V: Ném bi vào căn phòng tối chỉ có một cái cột nhỏ: hầu hết bi bay qua, thỉnh thoảng mới có một viên dội lại. Từ đó em biết trong phòng gần như trống nhưng có một vật cứng và nhỏ.
? Vì sao hầu hết hạt alpha đi thẳng qua lá vàng? | Nguyên tử có đặc kín không? | Vì nguyên tử gần như rỗng, hạt nhân rất nhỏ | @b
? Nếu nguyên tử giống bánh pudding, điện tích dương trải đều, thì có hạt nào bật lại không? | Lực đẩy khi ấy tập trung hay loãng? | Không, chúng chỉ lệch rất ít | thomson=1
? Tăng động năng hạt alpha thì nó tới gần hạt nhân hơn hay xa hơn? | Chạy lên dốc với đà lớn hơn thì sao? | Gần hơn | E=10;@d0

# PHYS_FISSION_REACTOR
T: Bên trái là vùng hoạt của lò: các thanh nâu dựng đứng là nhiên liệu, các thanh đen từ trên cắm xuống xen giữa là thanh điều khiển. Bên phải là các cột cho biết số phân hạch ở từng thế hệ.
H: Mỗi hạt nhân vỡ ra bắn thêm nơtron, nơtron lại làm vỡ hạt nhân khác. Hệ số nhân lớn hơn 1 thì các cột cao dần, bằng 1 thì đều, nhỏ hơn 1 thì tắt dần. Thanh điều khiển cắm sâu hơn thì nuốt nhiều nơtron hơn nên kéo hệ số nhân xuống.
V: Một người truyền tin cho hai người, mỗi người lại truyền cho hai người khác: tin lan rất nhanh. Nếu mỗi người chỉ truyền cho đúng một người thì tin cứ đều đều.
? Nhà máy điện muốn hệ số nhân bằng bao nhiêu để chạy ổn định? | Các cột phải cao như nhau. | Đúng bằng 1 | @crit
? Muốn dừng lò thì rút thanh điều khiển ra hay cắm vào? | Thanh ấy làm gì với nơtron? | Cắm sâu vào để hấp thụ nơtron | rod=100;@rod
? Hệ số nhân bằng 2 thì sau 8 thế hệ, số phân hạch gấp bao nhiêu? | Nhân đôi tám lần. | 256 lần | k0=2;rod=0;g=8;@Nn

# PHYS_YOUNG_INTERFERENCE
T: Đồ thị cường độ sáng dọc theo màn: trục ngang là vị trí trên màn, chính giữa là vân trung tâm. Đường cong lên xuống đều đặn, mỗi đỉnh là một vân sáng, mỗi chỗ chạm đáy là một vân tối.
H: Ánh sáng từ hai khe tới một điểm đi hai quãng đường khác nhau. Hai sóng tới cùng nhịp thì cộng lại thành sáng, trái nhịp thì triệt tiêu nhau thành tối. Vì vậy trên màn có các vạch sáng tối xen kẽ cách đều.
V: Hai loa phát cùng một tiếng: đi ngang qua trước mặt chúng, em nghe chỗ to chỗ nhỏ xen kẽ.
? Đưa hai khe lại gần nhau hơn thì các vân sít lại hay giãn ra? | Khoảng cách hai khe nằm ở tử hay ở mẫu của khoảng vân? | Giãn ra | a=0.3;@a
? Đổi từ ánh sáng tím sang ánh sáng đỏ thì khoảng vân thế nào? | Ánh sáng nào có bước sóng dài hơn? | Rộng ra | lam=700;@lam
? Tại vân tối, hai sóng ánh sáng tới đó thế nào với nhau? | Hiệu đường đi lẻ ra bao nhiêu bước sóng? | Ngược pha nên triệt tiêu, hiệu đường đi lệch nửa bước sóng | @xt

# PHYS_CAPACITOR
T: Đồ thị theo hiệu điện thế: đường thẳng đi lên từ gốc là điện tích, đường cong đi lên ngày càng dốc là năng lượng.
H: Hiệu điện thế càng lớn thì tụ tích càng nhiều điện. Năng lượng tăng nhanh hơn vì mỗi lần thêm điện tích lại phải đẩy vào chỗ đã có sẵn nhiều điện tích hơn.
V: Bơm bong bóng nước: lúc đầu dễ, càng đầy càng phải ấn mạnh.
? Hiệu điện thế gấp đôi thì năng lượng gấp mấy? | Trong công thức, hiệu điện thế đứng ở lũy thừa mấy? | Gấp bốn | @W
? Ghép song song hai tụ thì điện dung tăng hay giảm? | Diện tích bản tụ như được cộng thêm. | Tăng, bằng tổng | C2=80;@C
? Điện dung có đổi khi đổi hiệu điện thế không? | Tỉ số giữa điện tích và hiệu điện thế ra sao khi cả hai cùng tăng? | Không | @Q

# PHYS_HEAT_CALORIMETRY
T: Đồ thị nhiệt độ theo nhiệt lượng cung cấp, đi từ dưới bên trái lên trên bên phải như bậc thang: đoạn dốc, đoạn nằm ngang ở 0 °C, đoạn dốc, đoạn nằm ngang rất dài ở 100 °C, rồi đoạn dốc cuối.
H: Đun nước đá: nó ấm lên tới 0 °C thì dừng ở đó cho tới khi tan hết, sau đó nước mới nóng dần lên 100 °C, lại dừng ở đó cho tới khi hóa hơi hết rồi hơi mới nóng thêm.
V: Cốc nước đá để ngoài: chừng nào còn đá thì cầm vẫn lạnh như nhau. Nồi nước sôi để lửa to hơn cũng không nóng quá 100 °C, chỉ cạn nhanh hơn.
? Ở đoạn nằm ngang, bếp vẫn đun mà nhiệt độ không tăng, vì sao? | Lúc ấy trong nồi có mấy thể cùng tồn tại? | Nhiệt dùng để chuyển thể | @Qf
? Làm tan hết đá và làm sôi cạn cùng lượng nước ấy, việc nào tốn nhiệt hơn? | So độ dài hai đoạn nằm ngang. | Hóa hơi tốn hơn nhiều, khoảng bảy lần | @L
? Lượng nước đá gấp đôi thì nhiệt độ nóng chảy có đổi không? | Cái gì tăng: nhiệt độ hay lượng nhiệt? | Không đổi, chỉ cần nhiệt lượng gấp đôi | m=2;@Qt

# PHYS_THERMOMETER
T: Đồ thị đổi thang nhiệt độ: trục ngang là độ Celsius, các đường thẳng cho biết số chỉ tương ứng ở thang Kelvin và thang Fahrenheit. Vạch con trỏ đứng đánh dấu nhiệt độ đang xét.
H: Cùng một độ nóng, ba thang ghi ba con số khác nhau. Kelvin luôn hơn Celsius đúng 273 đơn vị nên hai đường song song. Fahrenheit tăng nhanh hơn, cứ 5 °C thì tăng 9 °F.
V: Đo cùng một cái bàn bằng gang tay và bằng thước: hai con số khác nhau nhưng cái bàn vẫn thế.
? Trời ấm thêm 10 °C thì tăng bao nhiêu kelvin? | Khoảng chia của hai thang có bằng nhau không? | 10 K | @K
? Nhiệt độ 0 °C có phải là không còn nhiệt không? | Đổi sang Kelvin xem còn bao nhiêu. | Không, vẫn còn 273 K | T=0;@ice
? Nước sôi ở bao nhiêu độ F? | Nhân 1,8 rồi cộng 32. | 212 °F | T=100;@F

# PHYS_TRANSFORMER_GRID
T: Đồ thị công suất hao phí theo điện áp truyền tải. Đường cong ở rất cao phía bên trái, nơi điện áp thấp, rồi tụt nhanh và nằm sát trục ngang ở phía điện áp cao.
H: Truyền cùng một công suất, điện áp càng cao thì dòng điện càng nhỏ, dây càng ít nóng. Vì hao phí theo bình phương dòng điện nên tăng điện áp mười lần thì hao phí giảm một trăm lần.
V: Chở gạo bằng xe đạp: mỗi chuyến chở được nhiều hơn thì số chuyến ít đi, đường ít mòn đi.
? Tăng điện áp truyền tải gấp 10 lần thì hao phí giảm mấy lần? | Dòng điện giảm mấy lần, rồi bình phương lên. | 100 lần | @dP
? Muốn tăng áp thì cuộn thứ cấp phải nhiều hay ít vòng hơn cuộn sơ cấp? | Tỉ số điện áp bằng tỉ số gì? | Nhiều vòng hơn | n=20;@U2
? Tăng áp lên thì dòng thứ cấp thế nào? Có được thêm năng lượng không? | Công suất hai bên của máy lí tưởng so với nhau ra sao? | Dòng giảm, công suất không tăng | @I2

# PHYS_NUCLEAR_BINDING
T: Trục ngang là số khối từ nhẹ tới nặng, trục đứng là năng lượng liên kết riêng. Đường cong vọt lên rất nhanh ở các hạt nhân nhẹ, đạt đỉnh quanh sắt, số khối 56, rồi hạ xuống thoai thoải về phía uranium.
H: Hạt nhân ở đỉnh là bền nhất. Hạt nhân nhẹ hợp lại thì đi lên đỉnh, đó là nhiệt hạch. Hạt nhân rất nặng vỡ ra thì cũng đi lên đỉnh, đó là phân hạch. Cả hai đều tỏa năng lượng.
V: Hai phía của một ngọn đồi ngược: hòn bi ở bờ nào cũng lăn về chỗ trũng nhất, và khi lăn thì tỏa năng lượng.
? Hạt nhân có năng lượng liên kết lớn hơn có chắc bền hơn không? | Chia đều cho số nuclôn thì sao? | Không, phải so năng lượng liên kết riêng | @eps
? Vì sao cả phân hạch lẫn nhiệt hạch đều tỏa năng lượng? | Mỗi quá trình đi từ phía nào về phía đỉnh? | Vì cả hai tạo hạt nhân bền hơn, gần đỉnh hơn | @Elk
? Khối lượng hạt nhân so với tổng khối lượng các nuclôn rời thì thế nào? | Phần thiếu đi đã biến thành gì? | Nhỏ hơn, phần hụt ứng với năng lượng liên kết | @dm

# PHYS_EM_SPECTRUM
T: Một dải các ô xếp từ trái sang phải theo bước sóng giảm dần: sóng vô tuyến, vi sóng, hồng ngoại, ánh sáng nhìn thấy, tử ngoại, tia X và tia gamma. Phần ánh sáng nhìn thấy tách thành các ô từ đỏ tới tím.
H: Tất cả là cùng một loại sóng, cùng tốc độ trong chân không. Đi về phía gamma thì bước sóng ngắn lại, tần số tăng và mỗi photon mang nhiều năng lượng hơn, nên đâm xuyên và gây hại mạnh hơn.
V: Phím đàn từ trái sang phải: cùng là âm thanh, chỉ khác độ trầm bổng. Hồng ngoại là hơi ấm em thấy trên da khi hơ tay gần bếp.
? Sóng của điều khiển ti vi và tia X khác nhau ở điểm cốt lõi nào? | Tốc độ trong chân không có khác không? | Khác bước sóng, tần số và năng lượng photon; tốc độ thì như nhau | @lam
? Ánh sáng đỏ hay tím có photon mang nhiều năng lượng hơn? | Màu nào tần số cao hơn? | Tím | @E
? Vì sao phải mặc áo chì khi chụp tia X mà không cần khi nghe radio? | So năng lượng từng photon. | Vì photon tia X đủ năng lượng ion hóa tế bào, sóng radio thì không | @f

# PHYS_HEAT_MIX
T: Một bình nhiệt lượng kế vỏ thép cắt dọc, giữa hai lớp vỏ là xốp cách nhiệt, trong bình có nước, que khuấy và nhiệt kế. Phía trên là vật sắp thả vào, được kẹp bằng kìm hoặc đựng trong cốc rót. Bên phải là đồ thị nhiệt độ theo thời gian, dưới đồ thị ghi nhiệt độ của từng vật.
H: Vật rơi vào nước, nắp đậy lại. Vật nóng nguội đi còn nước ấm lên, lúc đầu nhanh rồi chậm dần, tới khi cả hai cùng một nhiệt độ thì thôi.
V: Thả một chiếc thìa vừa nhúng nước sôi vào cốc nước mát: lát sau cầm thìa thấy chỉ còn hơi ấm, nước cũng ấm lên một chút.
? Vì sao miếng kim loại nguội đi rất nhiều mà nước chỉ ấm lên vài độ? | So khả năng giữ nhiệt trên mỗi kilogam của hai chất. | Vì tích khối lượng và nhiệt dung riêng của nước lớn hơn nhiều | @c
? Thêm nhiều nước hơn thì nhiệt độ chung dời về phía nào? | Cùng một phần nhiệt, lượng nước lớn đổi nhiệt độ nhiều hay ít? | Dời về gần nhiệt độ đầu của nước | m=2;chạy
? Đổi miếng đồng thành miếng nhôm cùng khối lượng thì nhiệt độ chung ra sao? | Chất nào cần nhiều nhiệt hơn để đổi một độ? | Cao hơn, vì nhôm có nhiệt dung riêng lớn hơn | vat=al;chạy

# PHYS_KETTLE
T: Một ấm kim loại có ô kính nhìn vào trong, đặt trên đế điện hoặc bếp gas, có vòi bên trái, quai bên phải và nhiệt kế cắm qua nắp. Bên phải là đồ thị nhiệt độ theo thời gian.
H: Bật lên, nhiệt kế dâng đều, bọt nhỏ bám đáy rồi to dần. Tới 100 °C nước sôi, hơi phụt ra vòi, nhiệt độ không tăng thêm và nếu vẫn đun thì nước vơi đi.
V: Đặt tay gần vòi ấm đang sôi thấy hơi nóng phả ra, còn tiếng reo của ấm đổi hẳn khi nước chuyển từ nóng sang sôi.
? Đun lượng nước gấp đôi bằng cùng một ấm thì mất bao lâu so với trước? | Nhiệt lượng cần tỉ lệ thế nào với khối lượng? | Lâu gấp đôi | m=3;chạy
? Vì sao điện năng ấm tiêu thụ lớn hơn nhiệt lượng nước nhận? | Nhìn những làn sóng thoát ra quanh ấm. | Vì một phần nhiệt truyền ra không khí và vỏ ấm | H=50;chạy
? Nước đã sôi mà vẫn đun thì nhiệt đi đâu? | Để ý mực nước và nhiệt kế. | Dùng để biến nước thành hơi | hoa=boil;chạy
`;
