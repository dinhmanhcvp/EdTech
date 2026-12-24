/** Toán. Cách viết: xem `quizBank/index.ts`. */
export const TOAN = String.raw`
# MATH_UNIT_CIRCLE
@ Toán 11 · Góc lượng giác, giá trị lượng giác
? Điểm M trên đường tròn lượng giác có hoành độ cos α, tung độ sin α. sin²α + cos²α = 1; −1 ≤ sin α ≤ 1; sin(180° − α) = sin α.
= Điểm M chạy trên đường tròn lượng giác bán kính 1. | Vẽ nhanh điểm M của từng góc rồi hạ vuông góc xuống hai trục: bóng nào trùng nhau, bóng nào đối nhau?
+ Góc 200° có cả sin và cos đều âm | M nằm bên trái và phía dưới tâm nên cả hai tọa độ đều âm
- Hai góc có sin bằng nhau thì hai góc ấy phải bằng nhau | Góc 30° và 150° khác nhau mà cùng có sin bằng 0,5
+ Quay thêm một vòng 360° thì sin và cos đều không đổi | M trở về đúng chỗ cũ nên tọa độ như cũ
- Có một góc mà sin bằng 0,8 và cos cũng bằng 0,8 | 0,8² + 0,8² = 1,28, trong khi sin² + cos² luôn bằng 1
~ An nói: “Góc càng lớn thì sin càng lớn, vì sin 30° nhỏ hơn sin 60°.” Cặp góc nào đủ để bác bỏ câu nói đó? | Muốn bác bỏ thì cần một cặp mà góc lớn hơn lại có M thấp hơn. Cặp nào như vậy? | Chỉ cần một phản ví dụ: 150° lớn hơn 90° mà sin 150° = 0,5 nhỏ hơn sin 90° = 1.
> Câu nói của An là “với mọi cặp góc”. Bác bỏ một câu “với mọi” thì cần mấy ví dụ? | Đi quanh đường tròn từ 0° tới 180°: tung độ của M tăng ở đoạn nào, giảm ở đoạn nào? | Thử từng phương án: góc nào lớn hơn, sin của góc nào lớn hơn?
* 90° và 150°
. 45° và 60°
. 0° và 90°
! Trong một vòng, phương trình sin x = m có thể có hai nghiệm, một nghiệm hoặc không có nghiệm. Điều gì quyết định số nghiệm? | Kẻ đường nằm ngang ở độ cao m: nó gặp đường tròn ở mấy điểm? | Đường ngang ở độ cao m cắt đường tròn tại hai điểm khi m nằm giữa −1 và 1, chạm một điểm khi m bằng 1 hoặc −1, không gặp khi m vượt ra ngoài.
> Vẽ đường tròn bán kính 1 rồi đưa một đường nằm ngang từ trên cao xuống thấp dần: số giao điểm đổi mấy lần? | Tung độ của M lớn nhất và nhỏ nhất là bao nhiêu? | Viết điều kiện của m ứng với từng trường hợp em vừa thấy.
* So trị tuyệt đối của m với bán kính 1
. Dấu của m là dương hay là âm
. Giá trị m là số hữu tỉ hay vô tỉ
. Góc x đo bằng độ hay bằng radian

# MATH_TRIANGLE_SOLVER
@ Toán 10 · Hệ thức lượng trong tam giác
? Định lí sin: a/sin A = b/sin B = 2R. Định lí côsin: a² = b² + c² − 2bc·cos A. Diện tích S = ½ab·sin C. Tổng ba góc bằng 180° và sin(180° − x) = sin x.
= Giải tam giác khi biết một số cạnh và góc. | Thử dựng tam giác bằng thước và com-pa từ đúng các số đã cho: em dựng được mấy hình?
+ Biết ba cạnh thì tính được cả ba góc | Định lí cosin cho cos của từng góc, và mỗi giá trị cos chỉ ứng với một góc trong tam giác
- Biết ba góc thì tính được ba cạnh | Có vô số tam giác đồng dạng cùng ba góc ấy, to nhỏ khác nhau
- Có tam giác với ba cạnh 3, 4 và 8 | Tổng 3 cộng 4 nhỏ hơn 8 nên hai cạnh ngắn không với tới nhau
+ Cạnh lớn nhất luôn đối diện với góc lớn nhất | Góc mở càng rộng thì cạnh đối diện càng dài
~ Bình tính bằng định lí sin được sin B = 0,5 rồi kết luận ngay B = 30°. Bước nào còn thiếu? | Trong một tam giác, còn góc nào khác cũng có sin bằng 0,5? | Sin của góc tù và góc nhọn bù nhau bằng nhau, nên phải xét cả 150° rồi dùng tổng ba góc hoặc so cạnh để loại.
> Hai góc bù nhau có sin quan hệ thế nào? | Định lí sin cho em sin B hay cho em chính góc B? | Muốn biết giá trị nào dùng được thì phải kiểm tra điều kiện gì của ba góc trong tam giác?
* Chưa xét góc B bằng 150°
. Chưa đổi 0,5 sang radian
. Chưa tính lại cạnh b lần nữa
! Tam giác có hai cạnh 5 và 8, góc xen giữa tăng từ 60° lên 120°. Diện tích tam giác thay đổi thế nào giữa hai lúc ấy? | S = ½ab·sin C. Sin của hai góc ấy ra sao so với nhau? | Diện tích bằng nhau vì sin 60° = sin 120°; ở giữa nó lên lớn nhất khi góc bằng 90°, dù cạnh thứ ba cứ dài ra mãi.
> Trong công thức diện tích, khi góc đổi thì những đại lượng nào giữ nguyên? | 60° và 120° có quan hệ gì với nhau? | Từ 60° đến 120°, sin tăng mãi, giảm mãi hay đổi chiều ở đâu?
* Bằng nhau, và lớn nhất khi góc vuông
. Gấp đôi, vì góc xen giữa tăng gấp đôi
. Lớn hơn, vì cạnh thứ ba dài ra
. Nhỏ hơn, vì tam giác bị dẹt đi

# MATH_VECTOR_2D
@ Toán 10 · Vectơ
? Cộng vectơ theo quy tắc hình bình hành. a·b = |a||b|cos(a, b) và |a + b|² = |a|² + |b|² + 2a·b.
= Hai vectơ a và b trong mặt phẳng, đều khác vectơ không. | Lấy hai chiếc bút làm hai mũi tên, xoay thử các hướng: câu này còn đúng ở mọi hướng không?
+ Độ dài của a + b không bao giờ vượt quá tổng độ dài của a và b | Đi đường gấp khúc không thể ngắn hơn đi thẳng
- Nếu tích vô hướng của a và b âm thì hai vectơ ngược hướng | Chỉ biết góc giữa chúng là góc tù, ngược hướng là trường hợp riêng 180°
+ Hai vectơ vuông góc thì a + b và a − b dài bằng nhau | Đó là hai đường chéo của một hình chữ nhật
- Hai vectơ dài bằng nhau thì bằng nhau | Còn phải cùng hướng nữa
~ Chi kéo một cái hộp bằng hai dây, mỗi dây 10 N, và nói: “Hộp chắc chắn chịu lực 20 N.” Cần hỏi lại Chi điều gì để kiểm tra câu nói đó? | Hai lực 10 N kéo ngược nhau thì cộng lại ra bao nhiêu? | Độ dài của tổng phụ thuộc góc giữa hai vectơ: chỉ khi cùng hướng mới được 20 N, ngược hướng thì bằng 0.
> Độ lớn của tổng hai vectơ phụ thuộc những gì ngoài độ dài của chúng? | Vẽ hai dây kéo cùng hướng, vuông góc, rồi ngược hướng: hợp lực mỗi lần bằng bao nhiêu? | Trong lời của Chi, dữ kiện nào chưa được nói tới?
* Hai dây kéo tạo với nhau góc bao nhiêu
. Hai dây có dài bằng nhau hay không
. Chiếc hộp ấy nặng bao nhiêu kilôgam
! Hai vectơ có độ dài 3 và 4, tổng của chúng dài 5. Kết luận nào chắc chắn đúng? | |a + b|² = 9 + 16 + 2a·b. Tích vô hướng phải bằng bao nhiêu? | Từ 25 = 9 + 16 + 2a·b suy ra a·b = 0, nên hai vectơ vuông góc.
> Bình phương độ dài của tổng: 5² bằng bao nhiêu, so với phần 9 + 16? | Từ đó tích vô hướng a·b mang giá trị nào? | a·b = |a||b|cos φ: với giá trị ấy thì cos φ và góc φ ra sao?
* Hai vectơ vuông góc với nhau
. Hai vectơ cùng hướng với nhau
. Góc giữa hai vectơ là 60°
. Chưa đủ dữ kiện để kết luận

# MATH_VECTOR_3D
@ Toán 12 · Vectơ và tọa độ trong không gian
? a·b = |a||b|cos φ; |[a, b]| = |a||b|sin φ, và [a, b] vuông góc với cả a lẫn b. Ba vectơ đồng phẳng khi [a, b]·c = 0.
= Hai vectơ a, b trong không gian và tích có hướng của chúng. | Đặt hai cây bút trên bàn, cây thứ ba dựng vuông góc: hai cây dưới bàn xoay thì cây dựng đổi hướng hay chỉ đổi độ dài?
+ Tích có hướng vuông góc với cả a lẫn b | Đó chính là cách xác định hướng của nó
- Tích có hướng của a và b là một số | Nó là một vectơ; tích vô hướng mới là một số
+ Nếu tích có hướng bằng vectơ không và a, b khác không thì a, b cùng phương | Hình bình hành dựng trên chúng không có diện tích
- Đổi chỗ a và b thì tích có hướng không đổi | Nó đổi thành vectơ đối
~ Để chứng minh bốn điểm A, B, C, D cùng nằm trên một mặt phẳng, Dũng chỉ tính tích có hướng của AB và AC. Cần thêm việc gì mới đủ? | Tích ấy cho hướng vuông góc với mặt phẳng ABC. Làm sao biết D có nằm trong mặt phẳng đó? | Lấy tích vô hướng của vectơ vừa tìm với AD: bằng 0 thì AD vuông góc với pháp tuyến, nghĩa là D nằm trong mặt phẳng ABC.
> Ba điểm A, B, C bất kì có luôn nằm trên một mặt phẳng không? Vậy điểm nào mới cần kiểm tra? | Một vectơ nằm trong mặt phẳng thì tạo với pháp tuyến góc bao nhiêu? | Dùng phép tính nào để kiểm tra góc ấy?
* Kiểm tra tích vừa tìm có vuông góc với AD không
. Kiểm tra độ dài AD có bằng độ dài AB không
. Kiểm tra AD có cùng phương với AB không
! Giữ nguyên độ dài hai vectơ, xoay cho góc giữa chúng tăng từ 0° tới 90°. Tích vô hướng và độ dài tích có hướng thay đổi thế nào? | Một cái đi theo cos, một cái đi theo sin. | Tích vô hướng tỉ lệ với cos nên giảm về 0; độ dài tích có hướng tỉ lệ với sin nên tăng tới lớn nhất. Một cái đo độ cùng hướng, một cái đo độ vuông góc.
> Viết hai công thức độ dài: đại lượng nào không đổi khi xoay? | Từ 0° tới 90°, cos thay đổi thế nào, sin thay đổi thế nào? | Ghép lại: hai tích thay đổi cùng chiều hay ngược chiều?
* Tích vô hướng giảm, tích có hướng dài ra
. Tích vô hướng tăng, tích có hướng ngắn lại
. Cả hai cùng tăng theo góc
. Cả hai cùng giảm về không

# MATH_ANALYTIC_LINE_CIRCLE
@ Toán 10 · Đường thẳng và đường tròn trong mặt phẳng tọa độ
? So khoảng cách h từ tâm tới đường thẳng với bán kính R để biết số điểm chung. Nửa dây cung = √(R² − h²).
= Đường tròn tâm I bán kính R và đường thẳng d cách I một khoảng h. | Kẻ đường vuông góc từ I xuống d: độ dài ấy so với R cho em biết gì?
+ Nếu h bằng 0 thì d cắt đường tròn theo một đường kính | Đường thẳng đi qua tâm
- Nếu h nhỏ hơn R thì d chạm đường tròn tại đúng một điểm | Khi đó nó cắt ở hai điểm; chỉ h bằng R mới chạm một điểm
+ Bán kính vẽ tới tiếp điểm vuông góc với tiếp tuyến | Khoảng cách từ tâm ngắn nhất đúng tại tiếp điểm
- Nửa dây cung bằng R − h | Theo Pythagore, nửa dây bằng √(R² − h²)
~ Hà thay tọa độ vào, được phương trình bậc hai có biệt thức âm, rồi nói: “Mình tính sai, vì hai đường phải cắt nhau.” Nhận xét nào đúng? | Biệt thức âm nghĩa là có bao nhiêu điểm chung? | Biệt thức âm là một câu trả lời hợp lệ: không có điểm chung, vì khoảng cách từ tâm tới đường thẳng lớn hơn bán kính.
> Phương trình bậc hai có Δ < 0 thì có mấy nghiệm thực? | Mỗi nghiệm ứng với cái gì trên hình? | Đường thẳng và đường tròn có thể nằm ở những vị trí tương đối nào? Có bắt buộc cắt nhau không?
* Không sai, đường thẳng nằm ngoài đường tròn
. Tính sai, biệt thức không thể là số âm
. Không sai, đường thẳng là tiếp tuyến
! Đường tròn bán kính 5, đường thẳng cách tâm 3 thì dây cung dài 8. Dời đường thẳng cho cách tâm 4 thì dây cung dài bao nhiêu? | Lập tam giác vuông có cạnh huyền là bán kính, một cạnh là khoảng cách. | Nửa dây bằng √(25 − 16) = 3, nên dây dài 6. Khoảng cách tăng 1 mà dây giảm 2: dây không giảm đều theo khoảng cách.
> Kiểm lại cách tính với số đã cho: bán kính 5, khoảng cách 3 thì nửa dây dài bao nhiêu, có khớp với dây 8 không? | Giờ khoảng cách mới là 4, trong tam giác vuông ấy cạnh nào đổi, cạnh nào giữ nguyên? | Tính nửa dây trước, rồi mới suy ra cả dây.
* 6
. 7
. 4
. 3

# MATH_CONIC_LAB
@ Toán 10 · Ba đường conic
? Parabol y = ax² là tập hợp điểm cách đều tiêu điểm và đường chuẩn. Elip có MF₁ + MF₂ = 2a, hypebol có |MF₁ − MF₂| = 2a. Mỗi conic có tính chất phản xạ riêng gắn với tiêu điểm.
= Ba đường conic: elip, hypebol, parabol. | Cầm sợi dây hai đầu ghim vào hai tiêu điểm: cái gì được giữ nguyên khi bút chạy?
+ Trên elip, tổng khoảng cách từ M tới hai tiêu điểm không đổi | Chính là độ dài sợi dây
- Trên hypebol, tổng khoảng cách tới hai tiêu điểm không đổi | Với hypebol thì hiệu hai khoảng cách, lấy trị tuyệt đối, mới không đổi
+ Trên parabol, M cách đều tiêu điểm và đường chuẩn | Đó là định nghĩa parabol
- Hai tiêu điểm càng xa nhau thì elip có cùng trục lớn càng tròn | Càng xa thì càng dẹt; trùng nhau mới là đường tròn
~ Minh ném bóng, chụp ảnh đường bay rồi nói: “Nó cong một phía nên là nửa đường tròn.” Cách kiểm tra nào phân biệt được parabol với nửa đường tròn? | Hai đường khác nhau rõ nhất ở đâu: gần đỉnh, hay ở hai nhánh khi đi ra xa? | Trong parabol, độ tụt tỉ lệ với bình phương khoảng cách ngang tính từ đỉnh: đi ngang gấp đôi thì tụt gấp bốn. Đường tròn không theo quy luật ấy.
> Trên parabol y = ax², khi x gấp đôi thì y gấp mấy? | Nửa đường tròn khi đi ra xa trục thì có điểm dừng không, tiếp tuyến ở đó ra sao? | Đo đại lượng nào trên ảnh sẽ cho hai kết quả khác nhau với hai loại đường?
* Đo xem đi ngang gấp đôi thì độ tụt có gấp bốn không
. Đo xem hai nhánh trái và phải có đối xứng nhau không
. Đo xem điểm cao nhất có nằm ở chính giữa không
! Vì sao chảo thu sóng được làm theo hình parabol mà không phải elip? | Sóng từ vệ tinh tới gần như song song. Ta muốn chúng dồn về mấy điểm? | Tia song song với trục phản xạ trên parabol đều đi qua một tiêu điểm nên tín hiệu dồn về một chỗ; elip chỉ dồn được những tia xuất phát từ tiêu điểm kia.
> Elip có mấy tiêu điểm? Tia đi từ tiêu điểm này sẽ dội về đâu? | Tia tới từ vệ tinh có đi qua một tiêu điểm nào không, hay song song với nhau? | Vậy cần đường cong có tính chất phản xạ nào?
* Các tia song song với trục dồn về một tiêu điểm
. Parabol có diện tích lớn hơn mọi hình khác
. Các tia phản xạ đều ra song song với nhau
. Parabol có hai tiêu điểm nên thu được hai lần

# MATH_SET_LOGIC
@ Toán 10 · Mệnh đề và tập hợp
? Mệnh đề P ⇒ Q và mệnh đề đảo Q ⇒ P là hai mệnh đề khác nhau. Số phần tử: n(A ∪ B) = n(A) + n(B) − n(A ∩ B).
= Tập hợp và mệnh đề. | Vẽ hai vòng tròn chồng nhau, hoặc thử tìm một trường hợp làm câu đó sai: có tìm được không?
+ Phủ định của “Mọi học sinh trong lớp đều có xe” là “Có ít nhất một học sinh không có xe” | Chỉ cần một bạn là câu “mọi” đã sai
- Từ “Nếu trời mưa thì đường ướt” suy ra “Đường ướt thì trời mưa” | Đường có thể ướt vì xe tưới nước; mệnh đề đảo không tự đúng theo
- Số phần tử của hợp luôn bằng tổng số phần tử của hai tập | Chỉ đúng khi hai tập không có phần tử chung
+ Mệnh đề “Nếu P thì Q” và “Nếu không Q thì không P” cùng đúng hoặc cùng sai | Hai cách nói ấy tương đương
~ Quảng cáo viết: “Người thành công đều dậy sớm. Bạn hãy dậy sớm để thành công.” Lập luận này mắc lỗi nào? | Câu đầu nói từ đâu suy ra đâu? Câu sau dùng chiều nào? | Từ “thành công thì dậy sớm” không suy ra được “dậy sớm thì thành công”. Đó là lấy mệnh đề đảo làm mệnh đề đã cho.
> Viết câu đầu thành dạng P ⇒ Q: P là gì, Q là gì? | Câu sau đi từ đâu suy ra đâu? | Tìm một người dậy sớm mà không thành công: ví dụ ấy có trái với câu đầu không?
* Dùng mệnh đề đảo như thể nó đã được chứng minh
. Dùng phủ định sai của một mệnh đề “với mọi”
. Đếm hai lần những người thuộc cả hai nhóm
! Lớp 40 bạn: 25 bạn thích Toán, 22 bạn thích Lí. Số bạn thích cả hai môn ít nhất là bao nhiêu? | Hợp của hai nhóm nhiều nhất là bao nhiêu bạn? | Hợp không quá 40, mà 25 + 22 = 47, nên phần chồng ít nhất là 7. Nhiều nhất là 22, khi ai thích Lí cũng thích Toán.
> Viết công thức n(A ∪ B) và chuyển n(A ∩ B) sang một vế. | Hợp của hai nhóm có thể vượt quá sĩ số lớp không? | Phần giao nhỏ nhất khi hợp lớn nhất hay nhỏ nhất?
* 7
. 3
. 0
. 22

# MATH_COUNTING_TREE
@ Toán 10 · Quy tắc đếm, hoán vị, chỉnh hợp, tổ hợp
? Quy tắc nhân cho các bước liên tiếp, quy tắc cộng cho các trường hợp rời nhau. Aₙᵏ = n!/(n − k)! có kể thứ tự; Cₙᵏ = n!/[k!(n − k)!] không kể thứ tự.
= Quy tắc đếm, tổ hợp và tam giác Pascal. | Lấy số nhỏ, chẳng hạn 3 hoặc 4 đồ vật, rồi liệt kê hết ra: câu này còn đúng không?
+ Chọn 3 bạn trong 10 bạn cũng nhiều cách như chọn 7 bạn trong 10 bạn | Chọn người đi cũng là chọn người ở lại
- Chọn lớp trưởng và lớp phó từ 5 bạn có 10 cách | Hai chức vụ khác nhau nên thứ tự có ý nghĩa: 5 × 4 = 20 cách
+ Mỗi số trong tam giác Pascal bằng tổng hai số ngay trên nó | Hoặc phần tử mới được chọn, hoặc không
- Hai việc làm nối tiếp nhau thì cộng số cách lại | Nối tiếp thì nhân; chỉ khi chọn một trong hai việc mới cộng
~ Tính số cách chọn 2 bạn trực nhật từ 6 bạn, Lan lấy 6 × 5 = 30. Lan đếm dư ở đâu? | Cặp An và Bình với cặp Bình và An có khác nhau khi trực nhật không? | Mỗi cặp bị đếm hai lần theo hai thứ tự, nên phải chia đôi: 15 cách.
> Liệt kê thử với 3 bạn A, B, C: có bao nhiêu cách chọn 2 bạn, và phép 3 × 2 cho bao nhiêu? | Khi đếm “bạn thứ nhất” rồi “bạn thứ hai”, em đang kể thứ tự hay không? | Hai bạn cùng trực thì thứ tự có ý nghĩa gì không?
* Mỗi cặp bị đếm hai lần theo hai thứ tự
. Có bạn được chọn hai lần trong một cặp
. Quên cộng thêm trường hợp chỉ có một bạn
! Nhóm 5 bạn, chọn ít nhất một bạn đi dự trại, số lượng tùy ý. Cách đếm nào gọn và đúng nhất? | Mỗi bạn có mấy khả năng? Trường hợp nào không được tính? | Mỗi bạn đi hoặc không đi nên có 2⁵ = 32 cách, bỏ trường hợp không ai đi còn 31.
> Với mỗi bạn, có mấy lựa chọn? Năm bạn lựa chọn độc lập thì dùng quy tắc nào? | Trong số các cách vừa đếm, cách nào không thỏa “ít nhất một bạn”? | Thử lại với nhóm 2 bạn bằng cách liệt kê để kiểm công thức của em.
* 2⁵ − 1
. 5! − 1
. 5 × 2 + 1
. 5² − 1

# MATH_STAT_DESCRIPTIVE
@ Toán 10 · Các số đặc trưng của mẫu số liệu
? Trung bình = tổng/n; trung vị là giá trị đứng giữa khi xếp theo thứ tự. Độ lệch chuẩn đo mức các số liệu phân tán quanh trung bình.
= Trung bình, trung vị và độ phân tán của một mẫu số liệu. | Tự bịa một mẫu 5 số thật đơn giản rồi thử: câu này có đứng vững không?
- Trong một lớp, luôn có đúng một nửa số bạn cao hơn chiều cao trung bình | Đó là tính chất của trung vị; vài bạn rất cao có thể kéo trung bình lên
+ Cộng thêm 5 vào mọi số liệu thì độ lệch chuẩn không đổi | Cả mẫu dời đi như nhau, khoảng cách giữa chúng giữ nguyên
+ Một giá trị quá lớn ảnh hưởng tới trung bình nhiều hơn tới trung vị | Trung vị chỉ quan tâm thứ tự
- Hai lớp có cùng điểm trung bình thì học đều như nhau | Một lớp có thể toàn 7, lớp kia nửa 4 nửa 10
~ Công ty đăng tuyển: “Lương trung bình 20 triệu.” Cả công ty 10 người, giám đốc lương 110 triệu, chín người kia mỗi người 10 triệu. Nhận xét nào xác đáng? | Con số nào mô tả đúng nhất mức lương mà một người mới vào sẽ gặp? | Trung bình đúng là 20 triệu, nhưng một giá trị quá lớn kéo nó lên. Trung vị 10 triệu mới tả đúng phần đông.
> Tính lại trung bình của công ty: con số quảng cáo có sai về phép tính không? | Bao nhiêu người thực sự nhận mức lương gần 20 triệu? | Xếp 10 mức lương theo thứ tự: giá trị đứng giữa là bao nhiêu, khác trung bình vì sao?
* Tính đúng nhưng dễ gây hiểu lầm, nên nêu trung vị
. Tính sai, trung bình thật chỉ là 10 triệu
. Tính đúng, và phần đông nhận quanh 20 triệu
! Hai xạ thủ cùng điểm trung bình 8. Người thứ nhất có độ lệch chuẩn 0,5, người thứ hai 2. Cần một người chắc chắn đạt trên 6 điểm thì chọn ai, vì sao? | Các lần bắn của ai nằm gần con số 8 hơn? | Độ lệch chuẩn nhỏ nghĩa là các lần bắn tụ quanh 8 nên ít khi tụt xuống 6; trung bình bằng nhau không cho biết điều đó.
> Độ lệch chuẩn lớn nói gì về các lần bắn? | Điểm 6 cách trung bình 8 bao xa, bằng mấy lần độ lệch chuẩn của mỗi người? | Với ai thì rơi xuống dưới 6 là chuyện hiếm hơn?
* Người thứ nhất, vì kết quả ít dao động
. Người thứ hai, vì hay có lần điểm cao
. Ai cũng được, vì trung bình bằng nhau
. Chưa chọn được, vì chưa biết trung vị

# MATH_APPROX_ERROR
@ Toán 10 · Số gần đúng và sai số
? Sai số tuyệt đối Δ = |giá trị đúng − giá trị gần đúng|; sai số tương đối δ = Δ/|a|. Kết quả tính không thể chính xác hơn số liệu đo đưa vào.
= Làm tròn số và sai số khi đo. | Viết số đúng và số gần đúng cạnh nhau: chúng lệch nhau bao nhiêu, và lệch ấy so với cả số thì to hay nhỏ?
+ Làm tròn 3,14159 tới hàng phần trăm được 3,14 | Chữ số kế tiếp là 1 nên bỏ đi
- Sai số tuyệt đối nhỏ hơn thì phép đo luôn chính xác hơn | Phải so với độ lớn cần đo: lệch 1 mm trên con ốc 5 mm tệ hơn lệch 1 cm trên căn phòng 5 m
+ Làm tròn tới hàng phần mười thì sai số không quá 0,05 | Bằng nửa đơn vị của hàng ấy
- Viết 2,50 m và 2,5 m là cùng một độ chính xác | Viết 2,50 nghĩa là đã đo tới xăng-ti-mét
~ Nam bấm máy tính chia chu vi đo được 31,4 cm cho 3,14159 và ghi đường kính là 9,994938 cm. Điều gì không ổn? | Thước của Nam có đo được tới phần triệu xăng-ti-mét không? | Kết quả không thể chính xác hơn số đo đầu vào. Số đo có ba chữ số đáng tin thì kết quả nên ghi khoảng 9,99 cm hoặc 10,0 cm.
> Số 31,4 cm có mấy chữ số đáng tin? Chu vi thật có thể nằm trong khoảng nào? | Chia hai đầu khoảng ấy cho π, đường kính thay đổi từ chữ số nào? | Vậy máy tính hiện nhiều chữ số có làm phép đo chính xác hơn không?
* Ghi nhiều chữ số hơn mức phép đo cho phép
. Phải nhân với số pi chứ không được chia
. Phải làm tròn số pi thành 3 trước khi chia
! Cạnh hình vuông đo được 10 cm, sai số không quá 0,1 cm. Diện tích 100 cm² sai lệch tối đa khoảng bao nhiêu? | Thử tính diện tích khi cạnh thật là 10,1 cm. | 10,1² = 102,01 nên lệch khoảng 2 cm². Sai số tương đối của cạnh là 1%, của diện tích thành khoảng 2%.
> Tính (10 + 0,1)² rồi so với 10². | Khai triển (a + Δ)²: phần nào lớn, phần nào nhỏ có thể bỏ qua? | So sai số tương đối của diện tích với sai số tương đối của cạnh.
* Khoảng 2, tức là 2%
. Khoảng 0,1, như cạnh
. Khoảng 0,01, tức 0,01%
. Khoảng 10, tức là 10%

# MATH_SEQUENCE_LAB
@ Toán 11 · Dãy số, cấp số cộng, cấp số nhân, giới hạn
? Cấp số cộng: uₙ = u₁ + (n − 1)d. Cấp số nhân: uₙ = u₁qⁿ⁻¹. Khi |q| < 1, tổng của cấp số nhân lùi vô hạn S = u₁/(1 − q).
= Cấp số cộng, cấp số nhân và giới hạn của dãy số. | Viết ra năm số hạng đầu của một dãy cụ thể: chúng cộng thêm hay nhân lên, và đang đi về đâu?
+ Dãy 3, 6, 12, 24 là cấp số nhân có công bội 2 | Mỗi số gấp đôi số trước
- Dãy nào tăng mãi thì cũng lớn vượt mọi số | Dãy 0,9; 0,99; 0,999 tăng mãi mà không vượt quá 1
+ Tổng của 1/2 + 1/4 + 1/8 + … cộng mãi thì tiến tới 1 | Mỗi lần thêm đúng một nửa phần còn thiếu
- Dãy 1, −1, 1, −1, … có giới hạn bằng 0 vì trung bình bằng 0 | Các số hạng không tiến sát một số nào nên không có giới hạn
~ Bình nói: “Rùa đi trước 100 m, thỏ chạy nhanh gấp 10. Khi thỏ tới chỗ rùa thì rùa lại nhích thêm một đoạn, cứ thế vô hạn lần, nên thỏ không bao giờ đuổi kịp.” Lập luận hỏng ở đâu? | Cộng các đoạn 100, 10, 1, 0,1… thì tổng có vượt mọi số không? | Vô hạn chặng nhưng tổng quãng đường hữu hạn, khoảng 111 m, và tổng thời gian cũng hữu hạn. Hết khoảng thời gian ấy là thỏ bắt kịp.
> Thời gian chạy mỗi chặng sau bằng mấy phần thời gian chặng trước? | Các khoảng thời gian ấy tạo thành loại dãy số nào, công bội bao nhiêu? | Tổng vô hạn số hạng của dãy như vậy có thể là một số hữu hạn không?
* Vô hạn chặng không có nghĩa là thời gian vô hạn
. Thực ra số chặng là hữu hạn, chỉ khoảng 10 chặng
. Rùa sẽ dừng lại nghỉ nên khoảng cách về không
! Một cấp số nhân và một cấp số cộng cùng bắt đầu từ 100. Dãy thứ nhất mỗi bước nhân 1,1; dãy thứ hai mỗi bước cộng 15. Về lâu dài dãy nào lớn hơn, vì sao? | Mỗi bước dãy thứ nhất tăng thêm bao nhiêu khi nó đang là 100? Còn khi nó đã là 200? | Lúc đầu cấp số nhân chỉ thêm 10 nên bị bỏ lại, nhưng lượng thêm tỉ lệ với giá trị hiện có; khi vượt 150 thì mỗi bước nó thêm hơn 15 và sẽ vượt lên.
> Viết vài số hạng đầu của cả hai dãy: ban đầu dãy nào lớn hơn? | Mỗi bước dãy cộng thêm bao nhiêu, dãy nhân thêm bao nhiêu? | Khi nào thì lượng thêm của dãy nhân vượt lượng thêm của dãy cộng, và từ đó về sau thế nào?
* Cấp số nhân, vì lượng tăng mỗi bước lớn dần
. Cấp số cộng, vì mỗi bước thêm 15 lớn hơn 10
. Bằng nhau, vì hai dãy cùng bắt đầu từ 100
. Cấp số cộng, vì 1,1 gần như không đổi gì

# MATH_LIMIT_CONTINUITY
@ Toán 11 · Giới hạn, hàm số liên tục
? Giới hạn tại a xét x gần a nhưng khác a. Hàm liên tục tại a khi lim f(x) = f(a). Hàm liên tục trên đoạn mà đổi dấu ở hai đầu thì có nghiệm trong đoạn ấy.
= Giới hạn và tính liên tục của hàm số tại điểm a. | Che chính điểm a đi rồi nhìn hai bên: đồ thị đang chỉ tới độ cao nào?
+ Hàm số có thể có giới hạn tại a dù không xác định tại a | Giới hạn chỉ nói về các điểm xung quanh a
- Có giá trị tại a thì chắc chắn liên tục tại a | Giá trị ấy có thể lệch khỏi giới hạn
+ Nếu giới hạn trái khác giới hạn phải thì không có giới hạn tại a | Hai phía tiến tới hai độ cao khác nhau
- Hàm liên tục tại a thì có đạo hàm tại a | Hàm y = |x| liên tục tại 0 mà có mũi nhọn, không có đạo hàm ở đó
~ Hàm số f(x) = (x² − 1)/(x − 1). Chi thay x = 1, được 0/0, rồi kết luận: “Không có giới hạn tại 1.” Sai ở đâu? | Với x khác 1 thì phân thức ấy rút gọn thành gì? | Với x khác 1, phân thức bằng x + 1 nên tiến tới 2. Dạng 0/0 nghĩa là chưa kết luận được, phải biến đổi tiếp.
> Giới hạn tại 1 có quan tâm tới giá trị của hàm đúng tại x = 1 không? | Tính f(0,9); f(0,99); f(1,01): các số ấy tiến tới đâu? | Phân tích tử thành nhân tử thì giải thích được điều em vừa thấy ra sao?
* Dạng 0/0 chưa cho biết gì, phải rút gọn rồi xét
. Số 0 chia cho 0 bằng 1 nên giới hạn phải bằng 1
. Phải thay x = 0 trước rồi mới được thay x = 1
! Lúc 6 giờ em ở chân núi, 10 giờ ở đỉnh. Hôm sau xuống theo đúng đường ấy cũng từ 6 giờ tới 10 giờ. Có chỗ nào em đi qua vào đúng cùng một giờ của hai ngày không? | Tưởng tượng hai người, một lên một xuống, xuất phát cùng một buổi sáng. | Chắc chắn có. Hiệu hai độ cao là hàm liên tục, đổi dấu từ đầu tới cuối nên phải có lúc bằng 0, giống như hai người đi ngược chiều phải gặp nhau.
> Vẽ hai đồ thị độ cao theo giờ trên cùng một hệ trục: một đường đi từ chân lên đỉnh, một đường từ đỉnh xuống chân. | Có vẽ được hai đường nét liền như thế mà không chạm nhau không? | Tính chất nào của độ cao theo thời gian bảo đảm điều đó?
* Chắc chắn có, vì độ cao thay đổi liên tục
. Chỉ có khi em đi đều, không dừng nghỉ
. Chỉ có khi tốc độ hai ngày bằng nhau
. Không thể biết nếu thiếu số đo cụ thể

# MATH_SPACE_RELATIONS
@ Toán 11 · Quan hệ song song, vuông góc trong không gian
? Đường thẳng vuông góc với mặt phẳng khi nó vuông góc với hai đường cắt nhau nằm trong mặt phẳng ấy. Khi đó nó vuông góc với mọi đường nằm trong mặt phẳng.
= Quan hệ giữa đường thẳng và mặt phẳng trong không gian. | Lấy cây bút và quyển vở mà dựng thử: có cách đặt nào làm câu này sai không?
- Hai đường thẳng không cắt nhau thì song song | Chúng có thể chéo nhau, không cùng nằm trong mặt phẳng nào
+ Đường thẳng vuông góc với hai đường cắt nhau trong mặt phẳng thì vuông góc với mặt phẳng | Hai phương khác nhau đủ xác định cả mặt phẳng
- Hai đường thẳng cùng vuông góc với một đường thẳng thì song song | Hai cạnh gặp nhau ở góc phòng cùng vuông góc với cạnh thứ ba
+ Góc giữa đường thẳng và mặt phẳng không bao giờ quá 90° | Ta lấy góc với hình chiếu, là góc nhọn hoặc vuông
~ Để kiểm tra cây cột có thẳng đứng không, một bác thợ chỉ áp ê-ke vào một phía chân cột, thấy vuông rồi kết luận xong. Vì sao chưa đủ? | Cột vuông với một đường trên sàn mà vẫn nghiêng được về phía nào? | Vuông góc với một đường trên sàn thì cột vẫn có thể nghiêng sang hai bên. Phải kiểm tra thêm một phương khác trên sàn.
> Cầm một cây bút nghiêng trên bàn: có tìm được một đường trên bàn vuông góc với bút không? | Vậy vuông góc với một đường có loại được trường hợp cột nghiêng không? | Định lí về đường vuông góc với mặt phẳng đòi hỏi mấy đường, vị trí thế nào?
* Phải kiểm tra thêm một phương nữa trên sàn
. Phải kiểm tra ở nhiều độ cao trên thân cột
. Phải đo chiều cao cột rồi mới kết luận được
! Hình lập phương cạnh a. Đường chéo AC' và đường chéo mặt đáy BD chéo nhau. Góc giữa chúng bằng bao nhiêu, và lí do nào gọn nhất? | BD có vuông góc với những đường nào trong mặt phẳng chứa AC'? | BD vuông góc với AC vì là hai đường chéo hình vuông, và vuông góc với CC' vì CC' vuông góc với đáy. Vậy BD vuông góc với mặt phẳng ACC', nên vuông góc với AC'.
> Trong hình vuông ABCD, hai đường chéo AC và BD tạo góc bao nhiêu? | CC′ vuông góc với mặt đáy thì nó tạo với BD góc bao nhiêu? | BD vuông góc với hai đường cắt nhau của mặt phẳng nào, và AC′ có nằm trong mặt phẳng đó không?
* 90°, vì BD vuông góc với mặt phẳng ACC'
. 60°, vì các đường chéo mặt bằng nhau
. 45°, vì AC' nghiêng so với đáy
. Không xác định, vì chúng không cắt nhau

# MATH_DERIVATIVE_LAB
@ Toán 11 · Đạo hàm
? f′(a) = lim [f(a + h) − f(a)]/h khi h → 0: tốc độ thay đổi tại một điểm, cũng là hệ số góc của tiếp tuyến. Tỉ số chưa lấy giới hạn là tốc độ trung bình trên một khoảng.
= Đạo hàm là độ dốc của tiếp tuyến. | Đặt cây thước nằm sát đồ thị tại điểm đang xét: thước dốc lên, dốc xuống hay nằm ngang?
+ Đạo hàm của hàm hằng bằng 0 ở mọi điểm | Đồ thị nằm ngang nên không có độ dốc
- Giá trị hàm lớn thì đạo hàm lớn | Trên đỉnh đồi, độ cao lớn nhất mà độ dốc bằng 0
+ Hai hàm số hơn kém nhau một hằng số thì có đạo hàm bằng nhau | Dời đồ thị lên xuống không làm đổi độ dốc
- Tiếp tuyến chỉ được gặp đồ thị tại đúng một điểm | Tiếp tuyến có thể cắt lại đồ thị ở chỗ khác, như với hàm bậc ba
~ Đồng hồ xe chỉ 60 km/h. Dũng nói: “Vậy trong một giờ qua mình đã đi 60 km.” Dũng nhầm hai khái niệm nào? | Kim đồng hồ nói về một thời điểm hay về cả một khoảng thời gian? | Đồng hồ chỉ vận tốc tức thời, tức đạo hàm của quãng đường tại lúc ấy. Quãng đường trong một giờ phụ thuộc vận tốc của cả giờ đó.
> Trong một giờ qua, xe có dừng đèn đỏ, có tăng giảm tốc không? Kim đồng hồ có ghi lại những điều đó không? | Muốn biết quãng đường của cả giờ thì cần đại lượng nào nhân với 1 giờ? | Hai đại lượng ấy ứng với hệ số góc của tiếp tuyến hay của cát tuyến?
* Vận tốc tức thời với vận tốc trung bình
. Quãng đường đi với độ dịch chuyển
. Đơn vị kilômét với đơn vị giờ
! Với hàm số y = x², độ dốc cát tuyến qua x = 1 và x = 1 + h bằng 2 + h. Vì sao ta được phép nói độ dốc tiếp tuyến tại x = 1 là 2 mà không cần thay h = 0 vào thương ban đầu? | Thay h = 0 vào thương ban đầu thì được dạng gì? Còn 2 + h tiến tới đâu? | Thương ban đầu thành 0/0 khi h = 0. Ta xét h tiến tới 0 mà không bằng 0: khi ấy thương luôn bằng 2 + h nên tiến tới 2.
> Tính độ dốc cát tuyến khi h = 0,1; 0,01; 0,001. | Có lúc nào em phải cho h bằng đúng 0 không? | Định nghĩa giới hạn cho phép kết luận gì khi độ dốc ấy tiến sát một số?
* Vì 2 + h gần 2 tùy ý khi h đủ nhỏ mà vẫn khác 0
. Vì h bằng 0 nên hai điểm trùng nhau thành một điểm
. Vì đó là quy ước, làm tròn 2 + h xuống thành 2
. Vì mọi cát tuyến của parabol đều có độ dốc bằng 2

# MATH_FUNCTION_STUDY
@ Toán 12 · Khảo sát hàm số bằng đạo hàm
? f′ > 0 trên một khoảng thì f đồng biến trên khoảng đó, f′ < 0 thì nghịch biến. Trên đoạn [a; b], giá trị lớn nhất tìm trong số các điểm tới hạn và hai đầu mút.
= Khảo sát hàm số bằng dấu của đạo hàm. | Đi bộ dọc đồ thị từ trái sang phải: chỗ này em đang leo, đang xuống hay vừa quay đầu?
+ Đạo hàm đổi dấu từ âm sang dương thì tại đó có cực tiểu | Đang xuống rồi lên nên là đáy
- Đạo hàm bằng 0 tại x₀ thì hàm số đạt cực trị tại x₀ | Hàm y = x³ có đạo hàm bằng 0 tại 0 nhưng vẫn tăng qua đó
- Cực đại luôn lớn hơn cực tiểu | Cực trị chỉ xét quanh nó; ở hàm phân thức, cực đại có thể nhỏ hơn cực tiểu
+ Hàm số có thể đạt cực trị tại điểm không có đạo hàm | Trị tuyệt đối của x có cực tiểu tại 0
~ Tìm giá trị lớn nhất của hàm số trên đoạn từ 0 tới 3, Hà chỉ giải đạo hàm bằng 0, được một cực đại rồi kết luận ngay. Hà còn thiếu bước nào? | Leo một đoạn đường núi, chỗ cao nhất có thể nằm ở đâu ngoài các đỉnh? | Trên một đoạn, giá trị lớn nhất có thể nằm ở đầu mút, nên phải so giá trị tại các điểm tới hạn với giá trị tại hai đầu.
> Vẽ nhanh một hàm trên đoạn [0; 3] có một đỉnh ở giữa nhưng vọt lên rất cao ở cuối đoạn. | Đạo hàm bằng 0 giúp tìm được những điểm nào, bỏ sót những điểm nào? | Trước khi kết luận, cần lập danh sách những giá trị nào để so?
* So với giá trị của hàm số tại hai đầu mút
. Tính thêm đạo hàm cấp hai tại 0 và tại 3
. Tìm các đường tiệm cận của đồ thị hàm số
! Hàm số y = (2x + 1)/(x − 1) có đạo hàm âm tại mọi điểm xác định. Có được nói hàm số nghịch biến trên cả tập xác định không? | So giá trị tại x = 0 với giá trị tại x = 2. | Tại x = 0 hàm bằng −1, tại x = 2 hàm bằng 5: x tăng mà y tăng. Chỉ được nói nghịch biến trên từng khoảng, vì đồ thị đứt ở x = 1.
> Nghịch biến trên một tập nghĩa là với mọi x₁ < x₂ trong tập ấy thì phải có điều gì? | Tính f(0) và f(2): cặp này có thỏa điều trên không? | Điểm nào chia tập xác định thành hai phần, và trên mỗi phần thì sao?
* Không, chỉ nghịch biến trên từng khoảng
. Được, vì đạo hàm âm ở mọi điểm
. Không, vì đạo hàm bằng 0 tại x = 1
. Được, vì hệ số của x ở tử là số dương

# MATH_INTEGRAL_AREA
@ Toán 12 · Tích phân và ứng dụng
? Diện tích S = ∫|f(x)|dx, còn ∫f(x)dx tính phần nằm dưới trục với dấu âm. Độ dịch chuyển = ∫v dt; quãng đường = ∫|v| dt.
= Tính diện tích bằng cách chia thành nhiều cột rồi lấy tích phân. | Tô phần diện tích đang nói tới: nó nằm trên hay dưới trục ngang?
- Tích phân luôn bằng diện tích hình phẳng | Phần nằm dưới trục ngang được tính âm
+ Hàm số lẻ thì tích phân từ −2 tới 2 bằng 0 | Phần dương và phần âm triệt tiêu nhau
+ Chia càng nhiều cột thì tổng diện tích các cột càng sát diện tích thật | Các mẩu thừa và thiếu nhỏ dần
- Nếu tích phân trên một đoạn bằng 0 thì hàm số bằng 0 trên cả đoạn | Phần trên và phần dưới trục có thể bù cho nhau
~ Tính diện tích giữa đường y = x³ và trục ngang từ −1 tới 1, Lan bấm máy được 0 và ghi “Diện tích bằng 0”. Điều gì cho thấy kết quả vô lí, và sửa thế nào? | Hình ấy có hai phần thật sự tô được màu. Hai phần đóng góp ra sao vào tích phân? | Hai phần có dấu trái nhau nên triệt tiêu. Diện tích phải lấy tích phân của |x³|, được 1/4 + 1/4 = 1/2.
> Trên hình, phần từ −1 tới 0 nằm phía nào của trục ngang? Phần từ 0 tới 1 thì sao? | Tích phân tính phần nằm dưới trục với dấu gì? | Diện tích là số không âm. Cần sửa biểu thức dưới dấu tích phân thế nào?
* Hai phần triệt tiêu nhau, phải lấy trị tuyệt đối
. Máy tính hỏng, phải chia đoạn thành nhiều cột hơn
. Hàm bậc ba không có diện tích, nên bằng 0 là đúng
! Đồ thị vận tốc theo thời gian của một xe nằm trên trục trong 4 s đầu với diện tích 20 m, rồi nằm dưới trục trong 2 s sau với diện tích 5 m. Xe cách chỗ xuất phát bao xa, và đã chạy tổng cộng bao nhiêu mét? | Vận tốc âm nghĩa là xe chạy về phía nào? | Tích phân cho độ dịch chuyển 20 − 5 = 15 m; quãng đường là tổng các diện tích, 20 + 5 = 25 m.
> Diện tích trên trục và dưới trục, mỗi phần ứng với xe chạy theo chiều nào? | Vị trí cuối so với chỗ xuất phát: cộng hay trừ hai phần? | Số chỉ công tơ mét quãng đường: cộng hay trừ hai phần?
* Cách 15 m, đã chạy 25 m
. Cách 25 m, đã chạy 15 m
. Cách 25 m, đã chạy 25 m
. Cách 15 m, đã chạy 15 m

# MATH_QUADRIC_SURFACES
@ Mở rộng Toán 12 · Mặt cầu, mặt nón, mặt trụ và các mặt cong khác
? Nhận dạng mặt cong bằng các vết cắt theo nhiều hướng. Quay một đường quanh trục thì được mặt tròn xoay; mặt kẻ là mặt tạo bởi một họ đường thẳng.
= Nhận ra mặt cong qua các vết cắt. | Tưởng tượng dùng dao cắt ngang, rồi cắt dọc: mép cắt có hình gì?
+ Cắt mặt cầu bằng mặt phẳng nào gặp nó cũng được đường tròn hoặc một điểm | Mặt cầu tròn đều theo mọi hướng
- Mọi vết cắt của mặt trụ tròn đều là đường tròn | Cắt nghiêng được elip, cắt dọc được hình chữ nhật
+ Mặt yên ngựa có chỗ vừa là đáy theo hướng này vừa là đỉnh theo hướng kia | Đó là điểm yên ngựa ở giữa
- Chỉ cần biết một vết cắt là đủ biết mặt cong thuộc loại nào | Mặt cầu, mặt nón, mặt trụ đều có thể cho vết cắt tròn
~ Minh cắt một mặt bằng ba mặt phẳng nằm ngang, đều được đường tròn, rồi nói: “Đây là mặt cầu.” Vết cắt nào giúp phân biệt mặt cầu với mặt nón, mặt trụ? | Bán kính các đường tròn thay đổi thế nào khi đi lên? Cắt theo hướng nào thì thấy điều đó rõ nhất? | Cắt dọc qua trục: mặt cầu cho đường tròn, mặt nón cho hai đường thẳng cắt nhau, mặt trụ cho hai đường thẳng song song.
> Mặt cầu, mặt nón, mặt trụ khi cắt ngang đều cho hình gì? Vậy vết cắt ngang có phân biệt được chúng không? | Hãy tưởng tượng cắt dọc từng vật từ đỉnh xuống đáy: em thấy ba hình nào? | Vết cắt nào cho ba kết quả khác nhau?
* Một vết cắt dọc đi qua trục
. Một vết cắt ngang ở giữa hai vết cũ
. Một vết cắt ngang ở thật cao
! Tháp làm mát của nhà máy có dạng hypeboloit một tầng, trông cong mà lại dựng được bằng những thanh thép thẳng. Vì sao làm được vậy? | Lấy một bó tăm thẳng buộc ở giữa rồi vặn hai đầu ngược nhau, em thấy hình gì? | Trên mặt hypeboloit một tầng, qua mỗi điểm đều có đường thẳng nằm trọn trên mặt, nên các thanh thẳng đặt chéo nhau tạo ra mặt cong.
> Khi vặn bó tăm, từng cây tăm có bị cong không? | Cả bó trông cong ở đâu, và phần cong ấy do những đường nào ghép lại? | Vậy một mặt cong có thể chứa loại đường nào?
* Mặt ấy chứa những đường thẳng nằm trọn trên nó
. Thép thẳng tự uốn cong khi chịu sức nặng của tháp
. Mặt ấy thật ra là nhiều mảnh phẳng ghép lại
. Các vết cắt ngang của nó đều là đường thẳng

# MATH_QUADRATIC
@ Toán 10 · Hàm số bậc hai, phương trình bậc hai
? Δ = b² − 4ac cho số nghiệm; a > 0 thì bề lõm hướng lên. Chỉ được chia hai vế cho một biểu thức khi biết nó khác 0; an toàn hơn là chuyển vế rồi đặt nhân tử chung.
= Parabol y = ax² + bx + c với a khác 0. | Phác nhanh hình: bát ngửa hay bát úp, đỉnh ở trên hay dưới trục ngang?
+ Nếu a dương và đỉnh nằm dưới trục ngang thì phương trình có hai nghiệm | Bát ngửa mà đáy ở dưới trục nên hai nhánh đi lên cắt trục hai lần
- Nếu c bằng 0 thì phương trình vô nghiệm | Khi c = 0, x = 0 luôn là một nghiệm
+ Trục đối xứng đi qua đỉnh và nằm giữa hai nghiệm nếu có | Hai nghiệm cách đều trục đối xứng
- Tăng trị tuyệt đối của a thì parabol mở rộng hơn | Nó khép hẹp lại vì y tăng nhanh hơn
~ Để giải x² = 5x, Nam chia hai vế cho x, được x = 5. Lập luận hỏng ở chỗ nào? | Khi nào thì không được chia cho x? | Chia cho x tức là ngầm coi x khác 0 nên làm mất nghiệm x = 0. Phải chuyển vế, đặt nhân tử: x(x − 5) = 0.
> Thử x = 0 vào phương trình ban đầu: có thỏa không? | Phép chia hai vế cho x ngầm giả định điều gì về x? | Chuyển hết về một vế rồi đặt nhân tử chung thì được mấy trường hợp?
* Chia cho x khi x có thể bằng 0 nên mất nghiệm
. Phải chia hai vế cho 5 thì mới ra đúng nghiệm
. Phải khai căn hai vế rồi mới được chia cho x
! Biết a dương và f(1) âm. Không cần tính biệt thức, kết luận được gì về phương trình f(x) = 0? | Bát ngửa thì hai nhánh đi về đâu? Có điểm nào của nó đang nằm dưới trục? | Hai nhánh đi lên vô tận mà tại x = 1 đồ thị ở dưới trục, nên phải cắt trục hai lần, ở hai bên số 1.
> a > 0 thì khi x rất lớn hoặc rất nhỏ, f(x) mang dấu gì? | Tại x = 1 đồ thị nằm trên hay dưới trục hoành? | Đi từ điểm đó ra hai phía, đồ thị liền nét phải gặp trục mấy lần, ở đâu so với 1?
* Có hai nghiệm nằm về hai phía của số 1
. Có hai nghiệm và cả hai đều âm
. Vô nghiệm, vì có giá trị âm
. Có đúng một nghiệm, bằng 1

# MATH_EXP_LOG
@ Toán 11 · Hàm số mũ và hàm số lôgarit
? Hàm aˣ đồng biến khi a > 1, nghịch biến khi 0 < a < 1; điều đó quyết định chiều của bất phương trình. Tăng gấp đôi sau mỗi khoảng T: N = N₀·2^(t/T).
= Hàm mũ và hàm lôgarit với cơ số a dương, khác 1. | Thử với cơ số 2 và cơ số một phần hai, viết vài giá trị ra: câu này còn đúng cho cả hai không?
+ Đồ thị hàm mũ và hàm lôgarit cùng cơ số đối xứng nhau qua đường y = x | Hai hàm là ngược của nhau
- Lôgarit của một tổng bằng tổng các lôgarit | Lôgarit của một tích mới bằng tổng các lôgarit
- Lôgarit của số âm là một số âm | Lũy thừa của số dương luôn dương nên số âm không có lôgarit
+ Lôgarit của số nằm giữa 0 và 1, cơ số 10, là số âm | 10 phải có số mũ âm mới ra số nhỏ hơn 1
~ Giải bất phương trình (1/2)^x > (1/2)^3, An bỏ cơ số và viết x > 3. Vì sao sai? | Thử x = 4 vào bất phương trình xem đúng không. | Cơ số nhỏ hơn 1 thì hàm mũ giảm: số mũ càng lớn giá trị càng nhỏ, nên phải đổi chiều thành x < 3.
> Tính (1/2)² và (1/2)³: số mũ lớn hơn thì giá trị lớn hay nhỏ hơn? | Hàm (1/2)ˣ đồng biến hay nghịch biến? | Bỏ cơ số khi hàm nghịch biến thì chiều bất phương trình phải thế nào?
* Cơ số nhỏ hơn 1 nên phải đổi chiều
. Không bao giờ được bỏ cơ số hai vế
. Phải nhân hai vế với 2 trước đã
! Vi khuẩn cứ một giờ tăng gấp đôi và đầy bình sau 10 giờ. Lúc nào bình đầy một nửa, và điều này cảnh báo gì về tăng trưởng mũ? | Lùi lại một giờ thì số vi khuẩn bằng bao nhiêu phần? | Sau 9 giờ. Trước khi đầy một giờ bình vẫn còn trống một nửa, nên với tăng trưởng mũ, lúc nhận ra thì thường đã sát giới hạn.
> Gọi lượng vi khuẩn lúc đầy là N. Một giờ trước đó có bao nhiêu? | Hai giờ, ba giờ trước đó còn mấy phần? Lúc ấy nhìn vào bình có thấy đáng lo không? | Từ lúc thấy đáng lo tới lúc đầy còn bao nhiêu thời gian?
* Sau 9 giờ, nên dễ nhận ra vấn đề quá muộn
. Sau 5 giờ, vì một nửa bình ứng với nửa thời gian
. Sau 9 giờ, nên tốc độ tăng đang chậm lại dần
. Sau 1 giờ, vì giờ đầu tiên đã tăng gấp đôi

# MATH_OPTIMIZATION
@ Toán 12 · Giá trị lớn nhất, giá trị nhỏ nhất
? Viết đại lượng cần tối ưu thành hàm một biến kèm điều kiện của biến, giải f′(x) = 0 rồi so các giá trị. Hàm bậc hai y = ax² + bx + c đạt cực trị tại x = −b/(2a).
= Cắt bốn góc tấm bìa vuông rồi gấp thành hộp không nắp, tìm hộp lớn nhất. | Thử hai đầu: cắt gần như không gì cả, và cắt gần tới giữa tấm bìa. Thể tích ra sao?
+ Cắt góc rất nhỏ hoặc rất lớn thì thể tích đều gần 0 | Một đằng hộp quá thấp, một đằng đáy quá bé
- Hộp cao nhất thì chứa nhiều nhất | Càng cao thì đáy càng nhỏ
+ Tại cỡ cắt tốt nhất, thay đổi một chút cỡ cắt hầu như không làm đổi thể tích | Ở đỉnh, độ dốc bằng 0
- Hai cỡ cắt khác nhau không thể cho cùng một thể tích | Hai phía của đỉnh có những cặp cỡ cắt cho cùng thể tích
~ Chi thử cắt 2, 3, 4, 5 cm trên tấm bìa cạnh 24 cm, thấy 4 cm cho thể tích lớn nhất rồi nói: “Đã chứng minh 4 cm là tốt nhất.” Điều gì còn thiếu? | Giữa 4 và 5, chẳng hạn 4,2, Chi đã biết gì chưa? | Thử vài giá trị chỉ gợi ý. Còn vô số cỡ ở giữa chưa thử; phải xét đạo hàm trên cả khoảng mới chắc chắn.
> Chi đã thử bao nhiêu giá trị? Trong khoảng cho phép có tất cả bao nhiêu giá trị? | So bốn ví dụ thì chứng minh được cho những giá trị nào? | Công cụ nào của giải tích xét được mọi giá trị cùng lúc?
* Chưa xét các giá trị nằm giữa những số đã thử
. Chưa đo lại bằng thước chính xác hơn
. Chưa thử với một tấm bìa có màu khác
! Có 40 m lưới để rào một mảnh vườn hình chữ nhật, một cạnh dựa vào tường nên không cần rào. Kích thước nào cho diện tích lớn nhất? | Gọi x là cạnh vuông góc với tường. Cạnh còn lại bằng bao nhiêu? | Diện tích x(40 − 2x) lớn nhất khi x = 10, cạnh dọc tường 20 m, được 200 m². Hình vuông chỉ tối ưu khi phải rào cả bốn cạnh.
> Ba cạnh cần rào có tổng 40 m: viết cạnh dọc tường theo x. | Viết diện tích S(x), đó là hàm bậc mấy, bề lõm quay về đâu? | Tìm đỉnh của parabol ấy, rồi suy ra cạnh còn lại.
* 10 m vuông góc tường, 20 m dọc tường
. Hình vuông mỗi cạnh khoảng 13,3 m
. 5 m vuông góc tường, 30 m dọc tường
. Hình vuông với mỗi cạnh là 10 m

# MATH_FINANCE_GROWTH
@ Toán 11 · Ứng dụng hàm số mũ; Chuyên đề Toán 12 · Tài chính
? Lãi đơn: A = P(1 + nr). Lãi kép: A = P(1 + r)ⁿ. Quy tắc 72: số kì để tiền tăng gấp đôi vào khoảng 72/(lãi suất tính bằng %).
= Gửi tiết kiệm với lãi đơn và lãi kép. | Tính thử hai năm với 100 đồng và lãi 10%: mỗi cách được bao nhiêu?
+ Năm đầu tiên, lãi đơn và lãi kép bằng nhau | Chưa có tiền lãi nào để sinh thêm lãi
- Lãi kép 10% một năm thì sau 10 năm tiền tăng đúng gấp đôi | Đó là lãi đơn; lãi kép cho khoảng 2,59 lần
+ Cùng lãi suất ghi trên giấy, ghép lãi nhiều lần trong năm thì được nhiều tiền hơn | Tiền lãi vào vốn sớm hơn
- Giá tăng 10% rồi giảm 10% thì trở về giá cũ | 100 lên 110 rồi giảm 11, còn 99
~ Một ứng dụng quảng cáo: “Lãi chỉ 2% một ngày, vay 1 triệu mỗi ngày trả thêm có 20 nghìn.” Nếu không trả mà lãi nhập vào gốc, cách nghĩ nào đúng về món nợ sau 36 ngày? | Dùng quy tắc 72 chia cho 2 thì bao lâu nợ tăng gấp đôi? | Lãi kép 2% mỗi ngày làm nợ tăng gấp đôi sau khoảng 36 ngày. Con số nhỏ mỗi ngày che đi tốc độ tăng theo hàm mũ.
> Lãi nhập vào gốc thì ngày hôm sau tính lãi trên số nào? | Lãi đơn sau 36 ngày cộng thêm bao nhiêu phần trăm? Lãi kép phải nhiều hơn hay ít hơn? | Lấy quy tắc 72 để ước lượng rồi so với 36 ngày.
* Nợ đã tăng khoảng gấp đôi
. Nợ thêm đúng 72% tiền gốc
. Nợ thêm 20 nghìn đồng tất cả
! Lan gửi 10 triệu từ tuổi 20 rồi để yên, Hùng gửi 20 triệu từ tuổi 35 cùng lãi suất kép 7% một năm. Tới tuổi 60 ai có nhiều hơn? | Lãi 7% thì khoảng 10 năm tiền tăng gấp đôi. Số tiền của Lan được gấp đôi mấy lần trước khi Hùng bắt đầu? | Sau 15 năm, tiền của Lan đã thành khoảng 27,6 triệu, nhiều hơn 20 triệu của Hùng; từ đó hai khoản tăng cùng tỉ lệ nên Lan luôn nhiều hơn.
> Lan gửi trước Hùng bao nhiêu năm? | Trong khoảng ấy, 10 triệu của Lan đã thành khoảng bao nhiêu, so với 20 triệu của Hùng? | Từ tuổi 35 trở đi hai người cùng lãi suất: ai đang có nhiều hơn thì về sau thế nào?
* Lan, vì 15 năm gửi trước đáng giá hơn gấp đôi vốn
. Hùng, vì số vốn ban đầu nhiều gấp đôi của Lan
. Bằng nhau, vì cả hai cùng hưởng một mức lãi suất
. Hùng, vì tiền gửi sau ít bị ảnh hưởng của lãi kép

# MATH_PROBABILITY_LAB
@ Toán 10 · Xác suất; Toán 12 · Xác suất có điều kiện
? Hai biến cố độc lập: biến cố này xảy ra không làm đổi xác suất của biến cố kia. Xác suất có điều kiện: P(A | B) = P(AB)/P(B). Lập bảng theo số người giúp nhìn rõ hơn.
= Tung đồng xu, gieo xúc xắc cân đối nhiều lần. | Lần gieo sau có biết gì về những lần gieo trước không?
- Tung 10 lần thì chắc chắn được 5 lần ngửa | 5 chỉ là số hay gặp nhất, khoảng một phần tư số lần thử
+ Tung càng nhiều thì tỉ lệ ngửa càng gần một nửa | Đó là luật số lớn
+ Gieo hai xúc xắc, tổng bằng 7 dễ ra hơn tổng bằng 12 | Có 6 cách ra 7 mà chỉ có 1 cách ra 12
- Lâu rồi chưa ra mặt 6 thì lần sau dễ ra 6 hơn | Mỗi lần gieo độc lập, xác suất vẫn là một phần sáu
~ Một người chơi vé số nói: “Số 88 về nhiều nhất tháng trước nên tháng này nên mua số 88.” Người khác nói: “Nên tránh, vì nó về nhiều rồi.” Đánh giá nào đúng? | Quả bóng số có nhớ tháng trước nó đã ra mấy lần không? | Cả hai đều sai: các lần quay độc lập nên mỗi số vẫn có cơ hội như nhau; kết quả cũ không giúp đoán kết quả mới.
> Mỗi kì quay, lồng cầu có được làm lại từ đầu không? | Nếu tháng trước ra 88 nhiều lần, xác suất ra 88 ở lần quay tới bằng bao nhiêu? | Hai lời khuyên trái ngược nhau ấy cùng dựa trên một giả định nào?
* Cả hai sai, lần quay sau không phụ thuộc lần trước
. Người đầu đúng, số đang về nhiều sẽ còn về tiếp
. Người sau đúng, các số phải thay nhau cho đủ đều
! Một bệnh có 1% dân số mắc. Xét nghiệm phát hiện đúng 99% người bệnh và báo nhầm 5% người khỏe. Một người có kết quả dương tính thì khả năng mắc bệnh thật là bao nhiêu? | Lấy 10 000 người: bao nhiêu người bệnh dương tính, bao nhiêu người khỏe bị báo nhầm? | Trong 10 000 người có 99 người bệnh dương tính và 495 người khỏe bị báo nhầm; khả năng bệnh thật chỉ là 99 trên 594, khoảng 17%. Bệnh hiếm thì báo nhầm áp đảo.
> Trong 10 000 người, có bao nhiêu người bệnh, bao nhiêu người khỏe? | Trong mỗi nhóm, bao nhiêu người có kết quả dương tính? | Cộng lại để có tổng số người dương tính, rồi hỏi: người bệnh chiếm mấy phần trong tổng ấy?
* Khoảng 17%
. Khoảng 99%
. Khoảng 95%
. Khoảng 50%
`;
