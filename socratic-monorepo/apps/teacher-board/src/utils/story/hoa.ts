/** Hóa học. Cách viết: xem `story/index.ts`. */
export const HOA = String.raw`
# CHEM_ATOM_STRUCTURE
T: Các hàng ô vuông xếp từ dưới lên theo năng lượng tăng dần: 1s ở dưới cùng, rồi 2s, 2p, 3s, 3p, 4s, 3d, 4p. Mỗi ô chứa nhiều nhất hai mũi tên, một lên một xuống, mỗi mũi tên là một electron. Bên phải ghi tên và số hiệu nguyên tử.
H: Electron vào chỗ thấp trước. Trong một hàng có nhiều ô thì mỗi ô nhận một electron trước đã, rồi mới ghép đôi.
V: Lên xe buýt: ai cũng chọn hàng gần cửa trước, và mỗi người ngồi riêng một ghế đôi cho tới khi hết ghế trống mới ngồi cạnh người khác.
? Nitrogen có 3 electron ở phân lớp 2p thì xếp thế nào? | Nhớ chuyện ghế đôi trên xe buýt. | Mỗi ô một electron, cùng chiều mũi tên | z=7;@hund
? Vì sao một ô không có ba electron? | Một mũi tên lên, một mũi tên xuống, còn kiểu nào nữa? | Vì nguyên lí Pauli chỉ cho hai electron có spin ngược nhau | @pauli
? Potassium có electron cuối cùng vào 3d hay 4s? | Hàng nào thấp hơn trên hình? | 4s | z=19;@auf

# CHEM_BONDING
T: Phân tử vẽ thành các quả cầu nối nhau bằng gạch: mỗi gạch là một cặp electron dùng chung. Các chấm nhỏ cạnh nguyên tử là cặp electron chưa liên kết.
H: Hai nguyên tử lại gần thì hút nhau, tới khoảng cách vừa phải thì bền nhất; ép gần quá thì đẩy nhau. Chênh lệch độ âm điện lớn thì electron bị kéo hẳn sang một bên thành liên kết ion.
V: Hai bạn cùng giữ một quả bóng là dùng chung. Một bạn khỏe hơn giật hẳn quả bóng về mình là cho nhận.
? Phân tử nitrogen có mấy cặp electron dùng chung? | Mỗi nguyên tử N còn thiếu mấy electron để đủ 8? | Ba cặp | m=N2;@ord
? Vì sao phân tử nước gấp khúc mà không thẳng? | Đếm số cặp electron chưa liên kết trên oxygen. | Vì hai cặp electron riêng trên oxygen đẩy các liên kết lại gần nhau | m=H2O;@lone
? Sodium chloride là liên kết gì? | So độ âm điện của sodium và chlorine. | Liên kết ion | m=NaCl;@den

# CHEM_REDOX
T: Phía trên là cốc dung dịch với thanh kim loại nhúng vào. Phía dưới có hai khung: khung đỏ bên trái là chất khử, khung xanh bên phải là chất oxi hóa, mũi tên ở giữa mang các hạt electron chạy từ trái sang phải. Dưới cùng là phương trình hóa học.
H: Chất khử nhường electron nên số oxi hóa tăng, chất oxi hóa nhận electron nên số oxi hóa giảm. Số electron nhường luôn bằng số electron nhận.
V: Chuyền bóng: có người chuyền thì phải có người bắt, và số bóng chuyền đi bằng số bóng bắt được.
? Chất bị oxi hóa là chất nhường hay nhận electron? | Số oxi hóa của nó tăng hay giảm? | Nhường electron | r=zncu;@red
? Thả thanh đồng vào dung dịch silver nitrate thì thấy gì? | Kim loại nào hoạt động mạnh hơn? | Bạc bám lên đồng, dung dịch xanh dần | r=cuag;chạy
? Vì sao phải cân bằng số electron trước rồi mới cân bằng phương trình? | Electron có thể mất đi giữa đường không? | Vì electron được bảo toàn | @cons

# CHEM_HALOGEN_LAB
T: Giá gỗ có ba ống nghiệm. Ống thứ nhất đựng muối halide, ống thứ hai đựng thuốc thử, ống bên phải là nơi trộn hai chất.
H: Trộn với silver nitrate: chloride cho kết tủa trắng, bromide vàng nhạt, iodide vàng đậm, còn fluoride thì không kết tủa. Trộn với nước chlorine thì chlorine đẩy bromine và iodine ra khỏi muối, dung dịch đổi màu.
V: Kết tủa như bột phấn khuấy vào nước: đục lên rồi lắng xuống đáy, cầm ống lên lắc thấy cặn sánh lại.
? Ba lọ mất nhãn chứa muối chloride, bromide, iodide. Dùng thuốc thử nào phân biệt được cả ba? | Thuốc thử nào cho ba màu kết tủa khác nhau? | Silver nitrate | reagent=ag;salt=I;mix=1;@col
? Bromine có đẩy được chlorine ra khỏi sodium chloride không? | Chất nào có tính oxi hóa mạnh hơn? | Không | salt=Cl;reagent=br2;mix=1;@ox
? Vì sao không nhận ra ion fluoride bằng silver nitrate? | Silver fluoride tan hay không tan? | Vì silver fluoride tan tốt | salt=F;reagent=ag;mix=1;@ppt

# CHEM_VIRTUAL_TESTTUBE
T: Giá gỗ có ba ống nghiệm: ống thứ nhất là dung dịch cần nhận biết, ống thứ hai là thuốc thử, ống bên phải là hỗn hợp sau khi nhỏ.
H: Nhỏ thuốc thử vào, có khi xuất hiện kết tủa màu, có khi sủi bọt khí, có khi không có gì. Cho dư thuốc thử thì kết tủa nhôm và kẽm lại tan ra.
V: Kết tủa thì sờ thấy cặn mịn như bột; khí thoát ra thì nghe xèo xèo như mở chai nước ngọt; khí ammonia thì có mùi khai.
? Kết tủa của ion đồng với sodium hydroxide có màu gì? | Nhớ màu dung dịch copper(II) sulfate. | Xanh lam | sol=Cu;reagent=naoh;mix=1;@oh
? Phân biệt ion nhôm với ion magnesium bằng sodium hydroxide thế nào? | Nhỏ thêm cho dư thì kết tủa nào tan? | Cho dư, kết tủa nhôm tan còn kết tủa magnesium không tan | sol=Al;reagent=naoh;mix=1;excess=1;@amph
? Nhỏ acid vào muối carbonate thì nghe và thấy gì? | Khí nào thoát ra? | Sủi bọt khí carbon dioxide | sol=CO3;reagent=hcl;mix=1;@gas

# CHEM_SPECTRA
T: Đồ thị phổ hồng ngoại: trục ngang là số sóng giảm dần từ 4000 bên trái xuống 500 bên phải, đường cong nằm trên cao và thụt xuống thành các hõm. Mỗi hõm ứng với một loại liên kết. Vạch cam là chỗ đang đọc.
H: Mỗi liên kết rung ở tần số riêng và hấp thụ đúng ánh sáng ấy, để lại một hõm trên phổ. Nhóm OH cho hõm rộng, nhóm C đôi O cho hõm sâu và nhọn quanh 1700.
V: Gõ vào từng cốc nước đầy vơi khác nhau: mỗi cốc kêu một nốt. Nghe nốt thì đoán được cốc nào.
? Thấy hõm nhọn rất sâu quanh 1700 thì trong chất có nhóm gì? | Nhóm nào có ở cả aldehyde, ketone và acid? | Nhóm C đôi O | mode=ir;c=acetone;@co
? Phân biệt ethanol với acetone bằng phổ hồng ngoại thế nào? | Chất nào có nhóm OH? | Ethanol có hõm OH rộng quanh 3300, acetone thì không | mode=ir;c=ethanol;@oh
? Trên phổ khối, peak ứng với cả phân tử cho biết gì? | Con số ấy là khối lượng của ai? | Phân tử khối của chất | mode=ms;@Mp

# CHEM_ALKALI_EARTH
T: Đèn khí ở giữa, ngọn lửa bốc thẳng lên. Bên phải là sợi dây kim loại chấm muối đưa vào ngọn lửa. Ngọn lửa đổi màu theo loại muối, tên ion ghi ở trên cùng.
H: Nhiệt đẩy electron lên mức cao. Khi rơi về mức thấp, nó phát ra ánh sáng có màu riêng: lithium đỏ, sodium vàng, potassium tím, calcium đỏ cam, barium lục.
V: Đẩy viên bi lên bậc thang rồi để nó rơi xuống: mỗi độ cao cho một tiếng khác nhau. Pháo hoa nhiều màu là nhờ trộn nhiều muối kim loại.
? Ngọn lửa vàng chói thường báo có kim loại nào? | Muối ăn rơi vào bếp ga thì lửa màu gì? | Sodium | ion=Na;@lam
? Ánh sáng tím của potassium có năng lượng photon lớn hay nhỏ hơn ánh sáng đỏ của lithium? | Bước sóng nào ngắn hơn? | Lớn hơn | ion=K;@E
? Vì sao mỗi kim loại cho một màu riêng? | Khoảng cách giữa các bậc thang có giống nhau không? | Vì các mức năng lượng của mỗi nguyên tố khác nhau | @trans

# CHEM_ORGANIC_STRUCTURE
T: Công thức khung: mạch carbon là đường gấp khúc, mỗi góc và mỗi đầu mút là một nguyên tử carbon, hydrogen không ghi. Nhóm chức được tô nền tròn. Tên và công thức phân tử ở bên dưới.
H: Nhóm chức quyết định tính chất hóa học. Cùng công thức phân tử mà nối khác nhau thì thành chất khác, gọi là đồng phân.
V: Cùng một bộ que xếp hình, ghép cách khác thì thành đồ vật khác.
? Butane và isobutane khác nhau ở đâu? | Đếm số carbon rồi xem mạch thẳng hay có nhánh. | Cùng công thức phân tử, khác mạch carbon | m=isobutane;@iso
? Nhóm chức nào làm giấm có vị chua? | Tên của acid acetic nói lên điều gì? | Nhóm carboxyl | m=acetic;hl=1;@grp
? Benzene có độ bất bão hòa bằng mấy? | Một vòng và ba liên kết đôi. | Bằng 4 | m=benzene;@k

# CHEM_LIPID_SOAP
T: Ở giữa là giọt dầu mỡ màu nâu. Quanh nó là các phân tử xà phòng xếp như tia mặt trời: đuôi cắm vào dầu, đầu tròn xanh hướng ra nước. Vài phân tử còn bơi rời bên ngoài. Cột bên phải cho biết nồng độ xà phòng.
H: Khi đủ xà phòng, các phân tử vây kín giọt dầu thành quả cầu nhỏ gọi là micelle, nước cuốn cả quả cầu đi. Nước cứng thì xà phòng bị kết tủa nên kém bọt.
V: Tay dính mỡ rửa nước không thì vẫn nhờn. Thêm xà phòng rồi xoa, tay hết nhờn vì mỡ đã bị bọc lại và trôi đi.
? Đầu nào của phân tử xà phòng cắm vào dầu? | Phần nào giống dầu mỡ hơn? | Đuôi hydrocarbon | c=130;@tail
? Vì sao dùng quá ít xà phòng thì không sạch mỡ? | Có đủ phân tử để vây kín giọt dầu không? | Chưa tới nồng độ tạo micelle | c=50;@cmc
? Giặt bằng nước cứng thì sao? | Ion calcium làm gì với xà phòng? | Tạo kết tủa, tốn xà phòng và ít bọt | hard=1;@hard

# CHEM_CARBOHYDRATE
T: Vòng sáu cạnh của glucose: đỉnh trên bên phải là oxygen, đỉnh ngoài cùng bên phải là carbon số 1, các nhóm OH chĩa lên hoặc xuống. Có thể đổi sang dạng mạch hở là một chuỗi sáu carbon.
H: Trong nước, mạch hở tự cuộn lại thành vòng. Khi khép vòng, nhóm OH ở carbon số 1 quay xuống thì gọi là alpha, quay lên thì gọi là beta. Hai dạng chuyển qua lại lẫn nhau.
V: Chiếc thắt lưng để thẳng hoặc cài lại thành vòng: vẫn là chiếc thắt lưng ấy. Khóa cài có thể ở mặt trên hoặc mặt dưới.
? Dạng alpha và beta khác nhau ở nhóm nào? | Nhìn carbon số 1. | Hướng của nhóm OH ở carbon số 1 | form=beta;@an
? Vì sao glucose có phản ứng tráng bạc? | Dạng mạch hở có nhóm chức gì ở đầu? | Vì có nhóm aldehyde ở dạng mạch hở | form=open;@cho
? Tinh bột và cellulose đều từ glucose mà ta chỉ tiêu hóa được tinh bột, vì sao? | Chúng nối bằng dạng alpha hay beta? | Tinh bột nối alpha, cellulose nối beta mà ta không có enzyme cắt | form=alpha;@cyc

# CHEM_POLYMER
T: Một hàng ô chữ nhật nối đuôi nhau trong ngoặc vuông, mỗi ô là một mắt xích giống hệt nhau, chữ n nhỏ ở góc cho biết số mắt xích.
H: Trùng hợp: các phân tử nhỏ mở liên kết đôi rồi nắm lấy nhau, không bỏ đi gì. Trùng ngưng: mỗi lần nối thì tách ra một phân tử nhỏ, thường là nước.
V: Móc các kẹp giấy thành sợi xích dài. Mỗi kẹp là một mắt xích.
? Trùng hợp khác trùng ngưng ở điểm nào? | Có gì bị bỏ ra khi nối không? | Trùng ngưng tách ra phân tử nhỏ như nước | p=nylon;@water
? Số mắt xích gấp đôi thì phân tử khối thế nào? | Sợi xích thêm mắt thì cân nặng thay đổi ra sao? | Gấp đôi | p=pe;n=8;@M
? Phân tử nhỏ phải có đặc điểm gì để trùng hợp được? | Tay nào mở ra để nắm? | Có liên kết đôi hoặc vòng kém bền | p=pvc;@rx

# CHEM_ELECTROLYSIS
T: Bể dung dịch có hai điện cực: cathode nối cực âm ở bên trái, anode nối cực dương ở bên phải, nguồn điện ở phía trên. Trong dung dịch, ion dương trôi sang cathode, ion âm trôi sang anode. Đồng bám trên cathode, khí sủi trên anode.
H: Dòng điện ép phản ứng không tự xảy ra phải xảy ra. Ion dương nhận electron ở cathode, ion âm hoặc nước nhường electron ở anode. Điện chạy càng lâu, càng mạnh thì chất bám càng nhiều.
V: Nam châm hai đầu kéo hai loại bi về hai phía. Bên anode nghe sủi lăn tăn, bên cathode kim loại dày lên.
? Kim loại bám ở điện cực nào? | Ion kim loại mang điện gì? | Cathode | cell=cuso4;@cath
? Thời gian điện phân gấp đôi thì khối lượng đồng thế nào? | Lượng electron chạy qua tăng mấy lần? | Gấp đôi | cell=cuso4;tm=60;@m
? Điện phân dung dịch muối ăn có thu được sodium kim loại không? | Ở cathode, nước hay ion sodium dễ nhận electron hơn? | Không, nước bị khử tạo khí hydrogen | cell=nacl;@cath

# CHEM_ENERGETICS
T: Trục ngang là tiến trình phản ứng từ chất đầu bên trái tới sản phẩm bên phải, trục đứng là năng lượng. Đường cong leo lên một ngọn đồi rồi đi xuống. Thêm xúc tác thì có đường thứ hai với ngọn đồi thấp hơn.
H: Các chất phải vượt qua đỉnh đồi mới thành sản phẩm. Sản phẩm nằm thấp hơn chất đầu thì phản ứng tỏa nhiệt, nằm cao hơn thì thu nhiệt.
V: Đẩy hòn đá qua gò đất: phải tốn sức đẩy lên đỉnh, qua đỉnh rồi thì tự lăn xuống. Xúc tác giống như đào một lối đi thấp hơn qua gò.
? Xúc tác có làm thay đổi nhiệt của phản ứng không? | Hai đầu của đường cong có dời đi không? | Không, chỉ hạ đỉnh đồi | cat=60;@cat
? Phản ứng tỏa nhiệt thì sản phẩm nằm cao hay thấp hơn chất đầu? | Năng lượng đã đi ra ngoài. | Thấp hơn | dH=-100;@dH
? Vì sao than không tự cháy ở nhiệt độ phòng dù cháy tỏa nhiều nhiệt? | Có vượt được đỉnh đồi chưa? | Vì năng lượng hoạt hóa cao | Ea=250;@Ea

# CHEM_KINETICS
T: Trục ngang là thời gian, trục đứng là nồng độ chất đầu. Đường cong bắt đầu cao bên trái rồi giảm dần về 0. Phản ứng nhanh thì đường cong rơi dốc, chậm thì gần như nằm ngang.
H: Tăng nhiệt độ hoặc thêm xúc tác thì nhiều phân tử đủ năng lượng vượt đỉnh đồi hơn, phản ứng nhanh hơn hẳn.
V: Viên sủi thả vào nước nóng kêu xèo xèo dữ dội, thả vào nước lạnh thì sủi lăn tăn.
? Tăng nhiệt độ thì phản ứng nhanh lên chủ yếu vì va chạm nhiều hơn hay vì va chạm mạnh hơn? | Mấy phần trăm va chạm vượt được năng lượng hoạt hóa? | Chủ yếu vì nhiều phân tử đủ năng lượng vượt năng lượng hoạt hóa | T=360;@k
? Bảo quản thức ăn trong tủ lạnh dựa vào điều gì? | Phản ứng làm hỏng thức ăn nhanh hay chậm khi lạnh? | Nhiệt độ thấp làm tốc độ phản ứng giảm | T=280;@T
? Xúc tác có bị dùng hết không? | Nó tham gia rồi được trả lại hay biến mất? | Không | cat=20;@cat

# CHEM_EQUILIBRIUM_GENERAL
T: Trục ngang là thời gian, trục đứng là thương số phản ứng Q. Một đường nằm ngang là hằng số K. Đường của Q xuất phát cao hoặc thấp hơn rồi uốn dần tới sát đường K.
H: Q nhỏ hơn K thì phản ứng đi theo chiều thuận để tạo thêm sản phẩm, Q lớn hơn K thì đi ngược lại. Tới khi bằng nhau thì hai chiều chạy nhanh như nhau, trông như đứng yên.
V: Hai bể nước thông nhau: mực bên cao chảy sang bên thấp cho tới khi bằng nhau. Nước vẫn qua lại nhưng mực nước không đổi.
? Khi cân bằng, phản ứng có dừng hẳn không? | Tốc độ hai chiều so với nhau thế nào? | Không, hai chiều vẫn chạy với tốc độ bằng nhau | @K
? Lúc đầu Q lớn hơn K thì phản ứng đi về phía nào? | Đang thừa hay thiếu sản phẩm? | Chiều nghịch | logK=0;logQ0=2;@dir
? K rất lớn nói lên điều gì? | Lúc cân bằng, sản phẩm nhiều hay ít? | Phản ứng gần như đi hết về phía sản phẩm | logK=2;@Q

# CHEM_ACID_BASE
T: Trục ngang là nồng độ, trục đứng là độ pH. Có đường của acid mạnh, đường của acid yếu nằm cao hơn, và đường của dung dịch đệm nằm gần như phẳng.
H: Acid mạnh phân li hết nên pH thấp hơn acid yếu cùng nồng độ. Dung dịch đệm thì pH gần như không đổi khi pha loãng.
V: Nếm giấm loãng thì chua nhẹ, cùng lượng acid mạnh thì cháy da. Dung dịch đệm như tấm đệm mút: ấn vào vẫn giữ hình.
? Cùng nồng độ, acid mạnh hay acid yếu có pH thấp hơn? | Loại nào nhả ra nhiều ion H+ hơn? | Acid mạnh | @strong
? Khi lượng acid và base liên hợp bằng nhau thì pH của đệm bằng bao nhiêu? | Lôgarit của 1 bằng mấy? | Bằng pKa | ratio=1;@buf
? pKa lớn hơn nghĩa là acid mạnh hơn hay yếu hơn? | Nó nhả H+ dễ hay khó? | Yếu hơn | pKa=9;@pKa

# CHEM_BOILING_POINTS
T: Trục ngang là số nguyên tử carbon, trục đứng là nhiệt độ sôi. Có bốn đường cùng đi lên: thấp nhất là alkane, rồi aldehyde, rồi alcohol, cao nhất là acid carboxylic.
H: Mạch càng dài thì phân tử càng nặng, càng bám nhau nên sôi ở nhiệt độ cao hơn. Cùng độ dài mạch, chất có liên kết hydrogen thì sôi cao hơn hẳn.
V: Các mảnh dán gai dính nhau thì khó giật ra, còn hai tờ giấy trơn thì tách ra dễ dàng.
? Vì sao ethanol sôi cao hơn nhiều so với propane dù nặng gần bằng nhau? | Phân tử nào dính nhau bằng liên kết hydrogen? | Vì có liên kết hydrogen giữa các nhóm OH | @hb
? Vì sao acid sôi cao hơn alcohol cùng số carbon? | Hai phân tử acid có thể nắm nhau bằng mấy tay? | Vì chúng ghép đôi bằng hai liên kết hydrogen | @ord
? Mạch carbon dài thêm thì nhiệt độ sôi thế nào? | Phân tử to thì hút nhau mạnh hay yếu? | Tăng | @n

# CHEM_AMINO_PROTEIN
T: Trục ngang là pH từ 0 tới 14, trục đứng là điện tích của amino acid. Đường cong bắt đầu ở cộng 1 bên trái, qua một đoạn gần như bằng 0 ở giữa, rồi xuống trừ 1 bên phải.
H: Môi trường acid thì phân tử nhận thêm H+ nên mang điện dương, môi trường base thì mất H+ nên mang điện âm. Ở điểm đẳng điện thì điện tích tổng bằng 0 và nó không chạy về cực nào.
V: Miếng bọt biển ở chỗ nhiều nước thì ngậm nước, ở chỗ khô thì nhả nước. Ở đây nước là H+.
? Ở pH thấp, amino acid chạy về cực nào? | Lúc ấy nó mang điện gì? | Cực âm, vì mang điện dương | pH=1;@mig
? Ở điểm đẳng điện thì sao? | Điện tích tổng bằng mấy? | Không dịch chuyển | pH=6;@pI
? Điểm đẳng điện tính từ hai pKa thế nào? | Nó nằm chính giữa. | Trung bình cộng của hai pKa | @pKa1

# CHEM_PERIODIC_TABLE
T: Bảng gồm nhiều ô vuông: 18 cột là các nhóm, 7 hàng là các chu kì. Kim loại chiếm bên trái và ở giữa, phi kim ở góc trên bên phải, khí hiếm ở cột cuối cùng bên phải.
H: Đi từ trái sang phải trong một hàng, nguyên tử nhỏ lại và giữ electron chặt hơn. Đi từ trên xuống trong một cột, nguyên tử to ra và dễ mất electron hơn.
V: Lịch tháng: mỗi cột là cùng một thứ trong tuần nên có việc giống nhau, mỗi hàng là một tuần.
? Vì sao các nguyên tố trong cùng một cột có tính chất giống nhau? | Đếm số electron ở lớp ngoài cùng. | Vì có cùng số electron hóa trị
? Nguyên tử nào to hơn: sodium hay chlorine? | Chúng cùng hàng, ai có nhiều proton hơn để kéo electron vào? | Sodium
? Nguyên tố có độ âm điện lớn nhất nằm ở góc nào của bảng? | Bỏ qua cột khí hiếm. | Góc trên bên phải, là fluorine

# CHEM_ELECTROCHEM_SERIES
T: Các ô xếp thành dãy từ kim loại hoạt động mạnh nhất tới kém nhất: lithium, potassium ở đầu, vàng ở cuối, hydrogen đứng ở giữa làm mốc bằng 0.
H: Kim loại đứng trước đẩy được kim loại đứng sau ra khỏi muối. Kim loại đứng trước hydrogen thì đẩy được hydrogen ra khỏi acid loãng.
V: Trò kéo co giành electron: ai đứng cuối dãy thì giữ chặt, ai đứng đầu dãy thì dễ buông tay.
? Thả đinh sắt vào dung dịch copper(II) sulfate có phản ứng không? | Sắt đứng trước hay sau đồng? | Có, đồng bám lên đinh | @cu
? Pin kẽm đồng có suất điện động chuẩn bao nhiêu? | Lấy thế của cực dương trừ thế của cực âm. | 1,10 V | @E
? Vì sao đồng không tan trong acid clohiđric loãng? | Đồng đứng trước hay sau hydrogen? | Vì đứng sau hydrogen

# CHEM_TRANSITION_COMPLEX
T: Các ô tô đúng màu của ion trong nước: đồng hai xanh lam, sắt hai lục nhạt, sắt ba vàng nâu, nickel lục, cobalt hồng, còn kẽm và scanđi không màu.
H: Phân lớp d chưa đầy thì electron nhảy giữa hai mức, hấp thụ một phần ánh sáng trắng, phần còn lại là màu ta thấy. Phân lớp d rỗng hoặc đầy thì không nhảy được nên không màu.
V: Mắt kính màu: kính giữ lại một số màu và cho màu còn lại đi qua.
? Vì sao dung dịch kẽm không màu? | Phân lớp d của nó đã đầy chưa? | Vì d đã đầy 10 electron nên không có bước nhảy | @d10
? Dung dịch hấp thụ ánh sáng cam thì ta thấy màu gì? | Màu nào đối diện với cam? | Xanh lam | @dd
? Ion scanđi ba cộng có electron d nào không? | Cấu hình của nó giống khí hiếm nào? | Không, nên không màu | @d0

# CHEM_INDUSTRIAL_PROCESS
T: Dây chuyền chạy từ trái sang phải qua các tháp và lò: lò đốt, tháp tiếp xúc, tháp hấp thụ, bể pha loãng.
H: Đốt lưu huỳnh hoặc quặng pyrite được khí sulfur dioxide. Khí này gặp oxygen trên xúc tác vanadium oxide ở khoảng 450 °C thành sulfur trioxide. Cho acid đặc hấp thụ nó thành oleum, rồi pha loãng ra acid sunfuric.
V: Bếp ăn dây chuyền: người sơ chế, người nấu, người bày đĩa; phần thừa quay lại nồi.
? Vì sao không cho sulfur trioxide tan thẳng vào nước? | Phản ứng tỏa nhiệt mạnh sẽ tạo ra gì trong không khí? | Tạo sương mù acid khó hấp thụ, nên dùng acid đặc | step=3;@f3
? Phản ứng tỏa nhiệt, sao không chạy ở nhiệt độ thật thấp cho lợi cân bằng? | Tốc độ lúc ấy ra sao? | Vì quá chậm, 450 °C là chỗ dung hòa | step=2;@f2
? Khi pha loãng acid phải đổ cái gì vào cái gì? | Nước mà sôi bùng lên thì bắn đi đâu? | Đổ từ từ acid vào nước, không làm ngược lại | step=4;@f4

# CHEM_ORGANIC_REACTIONS
T: Bên trái là phân tử propene có liên kết đôi và phân tử HBr. Mũi tên dẫn sang hai hướng tạo thành hai cation, rồi tới sản phẩm chính bên phải.
H: Liên kết đôi chộp lấy H trước. H gắn vào carbon đã nhiều H hơn vì để lại cation bền hơn ở carbon giữa. Sau đó ion bromide gắn vào chính chỗ dương ấy.
V: Hai con đường cùng tới đích, một đường đèo cao, một đường đèo thấp: hầu hết mọi người đi đường đèo thấp.
? Hydrogen gắn vào carbon nào của liên kết đôi? | Carbon nào đang có nhiều hydrogen hơn? | Carbon đầu mạch, có nhiều hydrogen hơn | step=2
? Vì sao cation ở giữa mạch bền hơn cation ở đầu mạch? | Có bao nhiêu nhóm đẩy electron về phía nó? | Vì có hai nhóm alkyl đẩy electron về | step=3
? Sản phẩm chính là 1-bromopropan hay 2-bromopropan? | Bromine gắn vào đâu? | 2-bromopropan | step=5

# CHEM_SCIENCE_PROCESS
T: Sáu trạm nối thành vòng: đặt vấn đề, giả thuyết, thiết kế thí nghiệm, thu dữ liệu, phân tích, công bố.
H: Từ một thắc mắc, ta đoán trước câu trả lời, nghĩ cách thử, đo đạc, xem số liệu có ủng hộ không. Nếu không thì quay lại sửa giả thuyết.
V: Nấu canh thấy nhạt: đoán là thiếu muối, thêm một chút, nếm lại, rồi quyết định.
? Một giả thuyết tốt phải có đặc điểm gì? | Nếu không cách nào chứng tỏ nó sai được thì sao? | Phải kiểm tra được bằng thí nghiệm | step=2
? Vì sao trong thí nghiệm chỉ nên đổi một yếu tố mỗi lần? | Đổi hai thứ cùng lúc thì biết do thứ nào? | Để biết chắc nguyên nhân | step=3
? Kết quả trái với giả thuyết thì thí nghiệm có vô ích không? | Ta biết thêm được điều gì? | Không, nó giúp sửa giả thuyết | step=5

# CHEM_SEPARATION
T: Bên trái là lò nung dầu thô, ống dẫn vào chân một tháp cao. Dọc tháp có các tầng lấy sản phẩm: trên đỉnh là khí, rồi xăng, dầu hỏa, điêzen, mazut, dưới đáy là cặn nhựa đường.
H: Dầu thô bị nung thành hơi bay lên tháp. Càng lên cao tháp càng nguội, chất nào tới tầng có nhiệt độ thấp hơn nhiệt độ sôi của nó thì ngưng lại và chảy ra ở tầng đó.
V: Vung nồi canh đọng nước: hơi gặp chỗ nguội thì thành giọt.
? Chất nào ra ở tầng cao nhất? | Chất nào khó ngưng nhất? | Khí hóa lỏng, vì nhiệt độ sôi thấp nhất | @lpg
? Vì sao nhựa đường nằm lại ở đáy? | Phân tử của nó to hay nhỏ? | Vì phân tử rất lớn, nhiệt độ sôi quá cao nên không bay hơi | @residue
? Đi từ đỉnh xuống đáy tháp, mạch carbon dài ra hay ngắn lại? | So xăng với điêzen. | Dài ra | @diesel

# CHEM_METALLURGY
T: Lò cao hình tháp: trên đỉnh là cửa đổ quặng, than cốc và đá vôi; giữa là ba vùng nóng dần xuống dưới; gần đáy là vùng cháy có ống thổi khí nóng; dưới cùng là nồi chứa gang lỏng, xỉ nổi ở trên.
H: Khí nóng thổi vào đốt than cốc tạo khí carbon monoxide bay lên. Khí này lấy dần oxygen của quặng đang rơi xuống, quặng thành sắt, hòa thêm carbon thành gang lỏng chảy xuống đáy.
V: Hai dòng người đi ngược chiều trên cầu thang: quặng đi xuống, khí đi lên, gặp nhau suốt quãng đường nên trao đổi được nhiều.
? Chất nào thật sự lấy oxygen của quặng sắt? | Than cốc cháy tạo ra khí gì? | Khí carbon monoxide | @c
? Vì sao phải cho đá vôi vào lò? | Trong quặng còn lẫn đất cát. | Để tạo xỉ kéo tạp chất ra | @charge
? Vì sao gang lỏng nằm dưới xỉ? | So khối lượng riêng. | Vì gang nặng hơn xỉ | @hearth

# CHEM_SOLUTION_MIX
T: Trên bàn có cân điện tử với thuyền đựng chất tan ở bên trái, cốc thủy tinh đựng nước và đũa khuấy ở giữa. Tùy cách làm còn có bình định mức cổ dài có vạch, pipette, chai dung dịch gốc hoặc hai cốc rót vào một cốc lớn. Một kính lúp phóng to một giọt dung dịch cho thấy các hạt chất tan.
H: Chất tan được cân hoặc đong, cho vào nước rồi khuấy cho tan hết. Khi pha loãng, một lượng dung dịch gốc được hút sang bình rồi thêm nước tới vạch: số hạt chất tan không đổi mà chỗ ở rộng ra. Khi trộn, hạt chất tan của hai cốc dồn chung vào một cốc.
V: Pha nước chanh đường: cùng một thìa đường, đổ thêm nước thì nhạt đi, nhưng đường trong cốc không hề mất.
? Thêm nước vào dung dịch thì số hạt chất tan thay đổi ra sao? | Nước mang thêm hạt chất tan nào vào không? | Số hạt giữ nguyên, chỉ thể tích tăng | mode=loang;chạy
? Trộn cốc đặc với cốc loãng, nồng độ mới nằm ở đâu so với hai nồng độ cũ? | Nếu hai cốc giống hệt nhau thì trộn xong nồng độ có đổi không? | Nằm giữa hai nồng độ ban đầu | mode=tron;chạy
? Cho thêm mãi chất rắn vào một cốc nước thì chuyện gì xảy ra? | Để ý đáy cốc khi khối lượng cân rất lớn. | Tới độ tan thì phần dư không tan nữa | m=60;w=100;chạy
`;
