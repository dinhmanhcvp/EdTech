/** Toán. Cách viết: xem `story/index.ts`. */
export const TOAN = String.raw`
# MATH_UNIT_CIRCLE
T: Bên trái là đường tròn bán kính bằng 1, tâm ở giữa hai trục vuông góc: trục ngang là cos, trục đứng là sin. Điểm M chạy trên đường tròn, từ M hạ một đoạn thẳng đứng xuống trục ngang. Bên phải là hai đồ thị sin và cos theo góc, vạch đứng đánh dấu góc hiện tại.
H: M đi ngược chiều kim đồng hồ từ điểm ngoài cùng bên phải. Bóng của M trên trục ngang là cos, độ cao của M là sin. Lên tới đỉnh thì sin bằng 1, cos bằng 0; sang bên trái thì cos âm; xuống dưới thì sin âm.
V: Tưởng tượng ngồi trên vòng đu quay: độ cao của em so với trục quay là sin, độ lệch sang phải hay trái là cos.
? Góc 150° và góc 30° có cùng sin hay cùng cos? | Hai điểm ấy có cùng độ cao không? | Cùng sin, còn cos đối nhau | a=150;rel=1;@r1
? Khi M ở nửa bên trái đường tròn thì cos mang dấu gì? | Bóng của M nằm phía nào của tâm? | Dấu âm | a=200;@cos
? Vì sao sin²α + cos²α luôn bằng 1? | Tìm tam giác vuông có cạnh huyền là bán kính. | Định lí Pythagore với cạnh huyền bằng 1 | @pyt

# MATH_TRIANGLE_SOLVER
T: Tam giác ABC có đỉnh A ở góc dưới bên trái, đỉnh B ở góc dưới bên phải, đỉnh C ở phía trên. Bên phải là bảng ghi độ dài ba cạnh và số đo ba góc.
H: Biết hai cạnh và góc xen giữa thì tam giác chỉ có một hình duy nhất. Nhưng biết hai cạnh và một góc không xen giữa thì có khi dựng được hai tam giác, có khi một, có khi không có.
V: Hai que nối nhau bằng khớp ở A: mở góc bao nhiêu thì đầu kia xa nhau bấy nhiêu, chỉ có một cách. Còn nếu một que đung đưa như con lắc thì nó có thể chạm nền ở hai chỗ.
? Góc A lớn lên, hai cạnh kề giữ nguyên, thì cạnh đối diện thế nào? | Mở rộng chiếc com-pa. | Dài ra | mode=sas;A=120;@a2
? Khi góc A bằng 90°, định lí cosin trở thành gì? | Cos của 90° bằng bao nhiêu? | Định lí Pythagore | mode=sas;A=90;@a2
? Vì sao biết cạnh, cạnh, góc không xen giữa lại có thể ra hai đáp số? | So cạnh a với chiều cao hạ từ C. | Vì cạnh a có thể chạm đường thẳng đáy ở hai điểm | mode=ssa;@h

# MATH_VECTOR_2D
T: Hệ trục tọa độ, hai mũi tên cùng xuất phát từ gốc: vectơ a màu xanh, vectơ b màu đỏ. Hai mũi tên là hai cạnh của hình bình hành, đường chéo màu xanh lá đi từ gốc là vectơ tổng.
H: Cộng hai vectơ là đi hết mũi tên này rồi đi tiếp mũi tên kia. Góc giữa hai vectơ nhọn thì tích vô hướng dương, vuông thì bằng 0, tù thì âm.
V: Bước 3 bước sang đông rồi 4 bước lên bắc: vectơ tổng là đường chim bay từ chỗ đầu tới chỗ cuối, dài 5 bước.
? Hai vectơ vuông góc thì tích vô hướng bằng bao nhiêu? | Cos của 90° là bao nhiêu? | Bằng 0 | ax=3;ay=1;bx=-1;by=3;@dot
? Độ dài vectơ tổng có luôn bằng tổng hai độ dài không? | So đường gấp khúc với đường chim bay. | Không, chỉ bằng khi hai vectơ cùng hướng | sum=1;@sum
? Hiệu của a và b là mũi tên nối từ đâu tới đâu? | Cộng thêm hiệu vào b thì phải ra a. | Từ ngọn của b tới ngọn của a | diff=1;@diff

# MATH_VECTOR_3D
T: Ba trục x, y, z vuông góc nhau từ gốc. Mũi tên a và mũi tên b cùng gốc tạo nên một hình bình hành nghiêng. Mũi tên thứ ba màu xanh lá là tích có hướng, dựng vuông góc với hình bình hành ấy.
H: Tích có hướng luôn vuông góc với cả hai vectơ, độ dài của nó bằng diện tích hình bình hành. Hai vectơ càng gần cùng phương thì hình bình hành càng dẹt và tích có hướng càng ngắn.
V: Đặt quyển vở nằm nghiêng, hai mép vở là hai vectơ, cây bút dựng vuông góc với mặt vở là tích có hướng.
? Hai vectơ cùng phương thì tích có hướng là gì? | Hình bình hành còn lại diện tích bao nhiêu? | Vectơ không | ax=1;ay=2;az=0;bx=2;by=4;bz=0;@par
? Đổi thứ tự hai vectơ thì tích có hướng thay đổi thế nào? | Bút dựng ở mặt trên hay mặt dưới quyển vở? | Đổi thành vectơ đối | @cross
? Muốn tìm vectơ pháp tuyến của mặt phẳng qua ba điểm thì làm thế nào? | Từ ba điểm lấy được mấy vectơ nằm trong mặt phẳng? | Lấy tích có hướng của hai vectơ nằm trong mặt phẳng | @perp

# MATH_ANALYTIC_LINE_CIRCLE
T: Hệ trục tọa độ, đường tròn màu xanh có tâm I đánh dấu bằng chấm, đường thẳng màu đỏ. Nếu đường thẳng cắt đường tròn thì hai giao điểm được đánh dấu.
H: So khoảng cách từ tâm tới đường thẳng với bán kính: nhỏ hơn thì cắt ở hai điểm, bằng thì chạm ở một điểm, lớn hơn thì không gặp nhau.
V: Úp chiếc bát xuống bàn rồi đưa cây thước lại gần: thước ở xa, thước vừa chạm mép bát, thước nằm đè ngang bát.
? Khi nào đường thẳng là tiếp tuyến? | So khoảng cách từ tâm với bán kính. | Khi khoảng cách từ tâm tới đường thẳng đúng bằng bán kính | @pos
? Dây cung dài nhất khi đường thẳng ở đâu? | Khoảng cách từ tâm lúc ấy là bao nhiêu? | Đi qua tâm, dây là đường kính | @chord
? Tăng bán kính mà không đổi đường thẳng thì số giao điểm có thể đổi thế nào? | Vòng tròn nở ra tới khi chạm đường thẳng. | Từ không, thành một, rồi hai giao điểm | R=5;@R

# MATH_CONIC_LAB
T: Hệ trục tọa độ, đường conic màu xanh. Với elip, hai tiêu điểm F1 và F2 nằm trên trục ngang hai bên gốc, điểm M trên đường cong nối bằng hai đoạn thẳng tới hai tiêu điểm.
H: M chạy trên elip thì tổng hai đoạn tới tiêu điểm không đổi. Trên hypebol thì hiệu hai đoạn không đổi. Trên parabol thì khoảng cách tới tiêu điểm luôn bằng khoảng cách tới đường chuẩn.
V: Ghim hai đầu một sợi dây lên bảng bằng hai đinh, căng dây bằng phấn rồi đưa đi một vòng: vết phấn là elip.
? M di chuyển trên elip, một đoạn dài ra thì đoạn kia thế nào? | Sợi dây có dài thêm không? | Ngắn đi đúng bấy nhiêu | kind=ellipse;t=2;@ell
? Khi hai nửa trục bằng nhau thì elip thành hình gì? | Hai tiêu điểm lúc ấy ở đâu? | Đường tròn, hai tiêu điểm trùng nhau ở tâm | kind=ellipse;a=5;b=5;@ee
? Parabol có mấy tiêu điểm và thêm đường gì? | Điểm M cách đều cái gì? | Một tiêu điểm và một đường chuẩn | kind=parabola;@par

# MATH_SET_LOGIC
T: Phía trên bên trái là hai vòng tròn giao nhau trong một khung chữ nhật: vòng A bên trái, vòng B bên phải, phần chồng lên nhau là giao. Bên phải là bảng chân trị. Phía dưới là trục số với các đoạn của tập A, tập B và phần giao.
H: Đếm hợp của hai tập thì phần chồng lên nhau bị đếm hai lần, nên phải trừ đi một lần.
V: Hai vòng dây đặt chồng lên nhau trên bàn, thả hạt vào: hạt nằm trong chỗ chồng nhau thuộc cả hai vòng.
? Lớp có 14 bạn thích bóng đá, 11 bạn thích cầu lông, 5 bạn thích cả hai. Bao nhiêu bạn thích ít nhất một môn? | Ai bị đếm hai lần? | 20 bạn | nA=14;nB=11;nAB=5;region=union;@uni
? Mệnh đề kéo theo sai trong trường hợp nào? | Lời hứa bị coi là thất hứa khi nào? | Chỉ khi giả thiết đúng mà kết luận sai | @imp
? Phần tử thuộc A mà không thuộc B nằm ở đâu trên hình? | Sờ theo vòng A, bỏ đi phần chồng. | Phần vòng A nằm ngoài vòng B | region=aminus;@reg

# MATH_COUNTING_TREE
T: Tam giác Pascal gồm các hàng viên bi có số, đỉnh là số 1, hàng dưới nhiều hơn hàng trên một viên, viên đang xét tô màu nâu. Ở chế độ quy tắc nhân thì là cây sơ đồ tách nhánh.
H: Mỗi số bằng tổng hai số ngay phía trên nó. Số ở hàng n, vị trí k chính là số cách chọn k phần tử từ n phần tử.
V: Thả bi qua các hàng đinh, mỗi lần rẽ trái hoặc phải: số đường đi tới mỗi ô chính là số trong tam giác.
? Chọn 2 bạn trong 5 bạn và chọn 3 bạn trong 5 bạn, cách nào nhiều hơn? | Chọn 2 bạn đi thì có bao nhiêu bạn ở lại? | Bằng nhau, đều là 10 | mode=pascal;n=5;k=3;@C
? Tổng các số ở hàng thứ n bằng bao nhiêu? | Mỗi phần tử có mấy lựa chọn: lấy hoặc không lấy? | 2 mũ n | @sum
? 3 áo và 2 quần thì có bao nhiêu bộ? | Mỗi áo đi được với mấy quần? | 6 bộ | mode=tree;m=3;l=2;@mul

# MATH_STAT_DESCRIPTIVE
T: Phía trên là biểu đồ cột, cột càng cao thì càng nhiều số liệu rơi vào khoảng đó. Phía dưới là hình hộp: hộp ở giữa chứa một nửa số liệu nằm giữa, vạch đỏ trong hộp là trung vị, vạch xanh nét đứt là trung bình.
H: Thêm một giá trị rất lớn vào mẫu thì trung bình bị kéo hẳn về phía đó, còn trung vị gần như đứng yên.
V: Cả lớp xếp hàng theo chiều cao, bạn đứng giữa hàng là trung vị. Thay bạn cao nhất bằng một người khổng lồ thì bạn đứng giữa vẫn là bạn ấy.
? Một người rất giàu chuyển tới xóm thì thu nhập trung bình và trung vị của xóm, cái nào đổi nhiều? | Cái nào tính theo giá trị, cái nào theo thứ tự? | Trung bình đổi nhiều | add=60;@mean
? Độ lệch chuẩn lớn nói lên điều gì? | Các số liệu nằm sát hay nằm xa trung bình? | Số liệu phân tán rộng | @sd
? Hộp ở giữa chứa bao nhiêu phần số liệu? | Từ tứ phân vị thứ nhất tới tứ phân vị thứ ba. | Một nửa | @iqr

# MATH_APPROX_ERROR
T: Trục số nằm ngang, vạch xanh dương là giá trị đúng, vạch đỏ là số gần đúng, vùng xanh lá là khoảng chắc chắn chứa giá trị đúng.
H: Quy tròn tới càng nhiều chữ số thì vùng xanh càng hẹp và hai vạch càng sát nhau.
V: Hỏi nhà bạn ở đâu: nói tên tỉnh thì vùng rất rộng, nói tên đường thì hẹp, nói số nhà thì gần như đúng chỗ.
? Quy tròn tới hàng phần trăm thì sai số tuyệt đối không quá bao nhiêu? | Nửa đơn vị của hàng ấy. | 0,005 | d=2;@bound
? Sai 1 m khi đo sân trường và khi đo cái bàn, lần nào tệ hơn? | Chia sai số cho độ lớn cần đo. | Đo cái bàn | @rel
? Thêm một chữ số thập phân thì sai số tối đa giảm mấy lần? | So 0,005 với 0,0005. | 10 lần | d=3;@abs

# MATH_SEQUENCE_LAB
T: Trục ngang là số thứ tự, trục đứng là giá trị, mỗi số hạng là một chấm. Cấp số cộng cho các chấm nằm trên một đường thẳng, cấp số nhân cho các chấm cong vọt lên hoặc bám dần về 0.
H: Cấp số cộng mỗi bước thêm một lượng như nhau. Cấp số nhân mỗi bước nhân với cùng một số. Dãy có giới hạn thì các chấm chui dần vào một dải hẹp và không ra nữa.
V: Lên cầu thang bậc đều nhau là cấp số cộng. Quả bóng nảy, mỗi lần còn một nửa độ cao, là cấp số nhân.
? Công bội bằng một nửa thì dãy đi về đâu? | Quả bóng nảy mãi thì cao bao nhiêu? | Về 0 | kind=csn;u1=4;r=0.5;@q
? Cộng vô hạn số có thể ra kết quả hữu hạn không? | Ăn nửa cái bánh, rồi nửa phần còn lại, cứ thế mãi. | Có, khi công bội có trị tuyệt đối nhỏ hơn 1 | kind=csn;u1=1;r=0.5;@sinf
? Thu hẹp dải quanh giới hạn thì có còn vô số chấm nằm trong dải không? | Bỏ đi bao nhiêu chấm đầu thì đủ? | Còn, chỉ có hữu hạn chấm đầu nằm ngoài | kind=lim;eps=0.1;@eps

# MATH_LIMIT_CONTINUITY
T: Đồ thị hàm số màu xanh, chỗ đang xét có một vòng tròn rỗng. Dải ngang màu xanh lá là khoảng sai cho phép quanh giới hạn, dải đứng màu cam là khoảng phải giữ x ở trong.
H: Thu hẹp dải ngang thì vẫn tìm được dải đứng đủ hẹp để đồ thị nằm gọn trong ô giao nhau. Làm được với mọi dải ngang thì giới hạn tồn tại.
V: Đi tới sát mép một cái hố: không cần đặt chân vào hố em vẫn biết mặt đất ở mép hố cao bao nhiêu.
? Hàm số không xác định tại một điểm thì có thể có giới hạn tại đó không? | Giới hạn nói về điểm đó hay về xung quanh nó? | Có | fn=hole;@lim
? Hàm bậc thang có giới hạn tại chỗ nhảy không? | Đi từ bên trái và đi từ bên phải tới độ cao nào? | Không, vì hai phía khác nhau | fn=step;@def
? Cần thêm điều gì để hàm số liên tục tại điểm đó? | Lấp vòng tròn rỗng bằng chấm ở độ cao nào? | Giá trị hàm tại đó phải bằng giới hạn | @cont

# MATH_SPACE_RELATIONS
T: Hình lập phương ABCD.A'B'C'D', mặt đáy ABCD ở dưới, mặt A'B'C'D' ở trên, A ở góc dưới phía trước bên trái, D ở phía sau. Các đoạn đang xét tô đậm màu xanh, ví dụ đường chéo khối AC' và đường chéo đáy AC.
H: Muốn tìm góc giữa đường thẳng và mặt phẳng thì hạ hình chiếu xuống mặt phẳng ấy, góc cần tìm là góc giữa đường thẳng và hình chiếu.
V: Căng sợi dây từ góc dưới của căn phòng lên góc trên đối diện: bóng của sợi dây trên sàn là đường chéo sàn. Góc giữa dây và bóng chính là góc cần tìm.
? Hình chiếu của AC' xuống đáy là đoạn nào? | C' rơi thẳng xuống điểm nào? | Đoạn AC | q=lineplane;@ac
? Cạnh hình lập phương dài gấp đôi thì góc giữa AC' và đáy có đổi không? | Tỉ số hai cạnh góc vuông có đổi không? | Không | q=lineplane;a=6;@lp
? Khoảng cách từ một điểm tới mặt phẳng đo theo đường nào? | Đường ngắn nhất tới sàn là đường nào? | Đường vuông góc với mặt phẳng | q=pointplane;@pp

# MATH_DERIVATIVE_LAB
T: Đồ thị hàm số màu xanh, trên đó có hai điểm: điểm đen là chỗ đang xét, điểm đỏ là điểm thứ hai. Đường thẳng đỏ đi qua hai điểm là cát tuyến, đường nét đứt màu xanh lá là tiếp tuyến tại điểm đen.
H: Kéo điểm đỏ về sát điểm đen, cát tuyến xoay dần rồi trùng với tiếp tuyến. Độ dốc của nó tiến tới đạo hàm.
V: Áp cây thước vào thành một cái bát rồi trượt đi: ở mỗi chỗ thước nghiêng một kiểu, độ nghiêng ấy là đạo hàm tại chỗ đó.
? Hai điểm càng gần nhau thì độ dốc cát tuyến tiến tới cái gì? | Lúc ấy đường thẳng giống đường nào? | Độ dốc tiếp tuyến, tức đạo hàm | h=0.01;@der
? Ở đỉnh hoặc đáy của đồ thị trơn, đạo hàm bằng bao nhiêu? | Đặt thước lên đỉnh đồi thì thước nằm thế nào? | Bằng 0 | fn=sq;x0=0;@tan
? Đạo hàm âm thì đồ thị đang đi lên hay đi xuống khi sang phải? | Con dốc có độ dốc âm là dốc gì? | Đi xuống | fn=sq;x0=-1.5;@sec

# MATH_FUNCTION_STUDY
T: Từ trên xuống: công thức hàm số, bước tập xác định, bước đạo hàm, bảng biến thiên có mũi tên đi lên và đi xuống, dưới cùng là đồ thị với các điểm cực trị đánh dấu chấm.
H: Dấu của đạo hàm quyết định hàm tăng hay giảm. Chỗ đạo hàm đổi dấu là chỗ đồ thị quay đầu: từ lên sang xuống là đỉnh, từ xuống sang lên là đáy.
V: Đi bộ qua đồi: đang leo lên rồi bắt đầu đi xuống, chỗ đổi chiều ấy là đỉnh đồi.
? Đạo hàm đổi dấu từ dương sang âm thì tại đó có gì? | Đang lên rồi xuống. | Cực đại | step=3;@ext
? Đạo hàm bằng 0 có chắc là có cực trị không? | Leo dốc, có chỗ nghỉ bằng phẳng rồi leo tiếp thì sao? | Không, đạo hàm phải đổi dấu | @crit
? Hàm phân thức có thêm loại đường nào mà đa thức không có? | Mẫu số bằng 0 thì đồ thị ra sao? | Đường tiệm cận | fn=rational;step=4;@asy

# MATH_INTEGRAL_AREA
T: Đường cong đỏ là đồ thị hàm số, phía dưới nó là các cột chữ nhật màu xanh đứng sát nhau từ đầu tới cuối đoạn đang xét.
H: Chia càng nhiều cột thì các bậc càng mịn, phần thừa và phần thiếu càng nhỏ, tổng diện tích các cột tiến tới đúng diện tích dưới đường cong.
V: Lát sân cong bằng gạch: gạch to thì mép sân lởm chởm, gạch nhỏ thì mép gần như trơn.
? Tăng số cột lên thì sai số thế nào? | Các mẩu thừa ra ở đầu cột to hay nhỏ đi? | Giảm dần về 0 | n=60;@err
? Hàm đang tăng, lấy chiều cao cột ở mép phải thì tổng lớn hơn hay nhỏ hơn diện tích thật? | Đầu cột nhô lên trên hay nằm dưới đường cong? | Lớn hơn | fn=sq;method=right;n=6;@S
? Bề rộng mỗi cột tính thế nào? | Chia đều đoạn cho số cột. | Độ dài đoạn chia cho số cột | @hdef

# MATH_QUADRIC_SURFACES
T: Một mặt cong vẽ bằng lưới dây xanh và đỏ quanh ba trục tọa độ. Tùy lựa chọn, đó là quả bầu dục, hình thắt eo như tháp làm nguội, mặt nón, cái bát, mặt yên ngựa, hoặc dải băng xoắn một mặt.
H: Cắt mặt ấy bằng các mặt phẳng nằm ngang rồi nhìn vết cắt: elip, đường tròn, hai nhánh hypebol. Vết cắt cho biết mặt thuộc loại nào.
V: Quả trứng, cái ống thắt eo, nón lá, cái bát, miếng khoai chiên cong, và băng giấy xoắn nửa vòng rồi dán lại.
? Cắt ngang cái bát paraboloit thì được hình gì? | Mực nước trong bát tròn có hình gì? | Đường tròn hoặc elip | s=paraboloid;@sec
? Ở giữa mặt yên ngựa, đi dọc thì lên, đi ngang thì sao? | Ngồi lên yên ngựa, chân em buông về phía nào? | Đi xuống | s=saddle;@eS
? Dải Möbius có mấy mặt? | Đặt ngón tay miết dọc dải không nhấc lên thì đi tới đâu? | Chỉ một mặt | s=mobius;@eM

# MATH_QUADRATIC
T: Hệ trục tọa độ và một parabol. Hệ số a dương thì đường cong như cái bát ngửa, a âm thì như cái bát úp. Đỉnh parabol là điểm thấp nhất hoặc cao nhất, hai bên đối xứng nhau.
H: Đổi a thì parabol mở rộng, khép hẹp hoặc lật úp. Đổi c thì cả đường cong dời lên xuống. Đường cong cắt trục ngang hai lần, chạm một lần hoặc không cắt, ứng với số nghiệm.
V: Ném quả bóng: đường bay là parabol úp, chỗ cao nhất là đỉnh.
? Đổi dấu hệ số a thì hình đổi thế nào? | Bát ngửa hay bát úp? | Lật ngược lại | a=-1;@a
? Biệt thức âm thì parabol nằm ở đâu so với trục ngang? | Có chạm trục không? | Nằm hẳn về một phía, không cắt trục | a=1;b=0;c=4;@D
? Tăng c lên 2 đơn vị thì đỉnh dời thế nào? | Mọi điểm cùng được cộng thêm 2. | Lên trên 2 đơn vị, không dời ngang | c=2;@c

# MATH_EXP_LOG
T: Hệ trục tọa độ có hai đường cong: hàm mũ luôn nằm trên trục ngang và đi qua điểm 0 phẩy 1, hàm lôgarit nằm bên phải trục đứng và đi qua điểm 1 phẩy 0. Hai đường là hình soi gương của nhau qua đường chéo y bằng x.
H: Cơ số lớn hơn 1 thì hàm mũ tăng, càng về sau tăng càng dữ, còn lôgarit tăng ngày càng chậm. Cơ số nhỏ hơn 1 thì cả hai cùng giảm.
V: Gấp đôi tờ giấy: độ dày tăng 2, 4, 8, 16 lần, rất nhanh thành không gấp nổi. Lôgarit là câu hỏi ngược lại: đã gấp mấy lần?
? Hàm mũ có bao giờ bằng 0 không? | Cứ chia đôi mãi thì có hết không? | Không, chỉ tiến sát 0 | a=0.5;@exp
? Vì sao đồ thị hàm mũ nào cũng qua điểm 0 phẩy 1? | Số nào mũ 0 thì bằng mấy? | Vì mọi cơ số mũ 0 đều bằng 1 | @fix
? Lôgarit cơ số 2 của 8 bằng bao nhiêu? | 2 nhân với chính nó mấy lần thì ra 8? | Bằng 3 | a=2;b=8;@sol

# MATH_OPTIMIZATION
T: Trục ngang là cạnh góc vuông bị cắt đi, trục đứng là thể tích hộp. Đường cong đi lên, đạt một đỉnh rồi đi xuống về 0.
H: Cắt góc rất nhỏ thì hộp rộng nhưng thấp, cắt góc rất to thì hộp cao nhưng đáy bé tí. Ở giữa có một cỡ cắt cho thể tích lớn nhất, đúng bằng một phần sáu cạnh tấm bìa.
V: Lấy tờ giấy vuông, cắt bốn góc rồi gập lên thành hộp; thử đổ gạo vào hộp cắt ít, cắt vừa, cắt nhiều để so.
? Vì sao cắt góc càng to không phải lúc nào cũng tốt hơn? | Khi thành hộp cao lên thì đáy hộp ra sao? | Vì đáy nhỏ đi nhanh hơn | @V
? Tại chỗ thể tích lớn nhất, đạo hàm bằng bao nhiêu? | Đứng ở đỉnh đồi thì mặt đất nghiêng về đâu? | Bằng 0 | @dV
? Tấm bìa cạnh 24 thì nên cắt góc cạnh bao nhiêu? | Lấy một phần sáu. | 4 | a=24;@xo

# MATH_FINANCE_GROWTH
T: Trục ngang là số năm, trục đứng là số tiền. Lãi đơn là đường thẳng đi lên. Lãi kép là đường cong, lúc đầu gần trùng với đường thẳng, càng về sau càng vọt lên cao hơn.
H: Lãi đơn mỗi năm thêm một số tiền như nhau. Lãi kép thì tiền lãi cũng đẻ ra lãi, nên mỗi năm thêm nhiều hơn năm trước.
V: Lăn quả cầu tuyết: càng to thì mỗi vòng lăn càng dính thêm nhiều tuyết.
? Những năm đầu hai cách tính chênh nhau nhiều hay ít? | Tiền lãi đẻ lãi lúc ấy đã nhiều chưa? | Ít, về sau mới tách xa | @C
? Lãi suất gấp đôi thì thời gian để tiền tăng gấp đôi thế nào? | Thử quy tắc lấy 72 chia cho lãi suất. | Khoảng một nửa | r=12;@dbl
? Gửi gấp đôi số vốn thì có nhanh gấp đôi số tiền hơn không? | Tỉ lệ tăng mỗi năm có đổi không? | Không, thời gian gấp đôi chỉ phụ thuộc lãi suất | P0=400;@P

# MATH_PROBABILITY_LAB
T: Phía trên là khay thử: đồng xu, xúc xắc hoặc túi bi tùy bài. Bên dưới là các thanh cho biết mỗi kết quả đã ra bao nhiêu phần, vạch trên thanh là xác suất lí thuyết. Dưới cùng là đường tần suất theo số lần thử, lúc đầu nhảy lung tung rồi êm dần quanh vạch lí thuyết.
H: Thử ít lần thì kết quả thất thường. Thử thật nhiều lần thì tần suất tiến về xác suất lí thuyết. Đó là luật số lớn.
V: Tung đồng xu 10 lần có thể ra 7 lần sấp, nhưng tung 1000 lần thì gần như chắc chắn quanh 500.
? Vừa ra năm mặt sấp liên tiếp, lần sau có dễ ra ngửa hơn không? | Đồng xu có nhớ những lần trước không? | Không, mỗi lần tung độc lập với nhau | exp=coin;@P
? Trong trò ba cánh cửa, nên đổi cửa hay giữ cửa? | Lúc đầu em chọn trúng với xác suất bao nhiêu? | Đổi cửa, xác suất thắng là hai phần ba | exp=monty;strategy=switch;@mh
? Tổng hai xúc xắc hay ra số nào nhất? | Số nào có nhiều cách ghép nhất? | Số 7 | exp=sum;chạy;@s7
`;
