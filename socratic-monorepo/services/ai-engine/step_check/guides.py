"""Nội dung Socratic cho từng kiểu sai: vì sao chỗ này cần xem lại, các câu hỏi dẫn từng bước, lí thuyết và công thức.

Quy ước: được nêu lí thuyết, công thức; KHÔNG nêu kết quả đúng của bài. Đơn vị viết bằng kí hiệu. Mỗi mục đủ chi tiết để học sinh tự sửa được.
"""
from __future__ import annotations

from typing import Any, Dict, List, NamedTuple

from .formulas import BY_ID


class Guide(NamedTuple):
    kind: str
    title: str
    why: str
    ask: List[str]
    theory: List[str]


G: Dict[str, Guide] = {
    # ---------------------------------------------------------------- tính toán, thay số, đơn vị
    "arith": Guide("calculation", "Phép tính chưa đúng", "Hai vế của một dấu bằng ở dòng này không bằng nhau. Cách làm có thể đúng, lỗi nằm ở phép tính.",
        ["Trong dòng này có những phép tính nào? Phép nào phải làm trước: nhân chia hay cộng trừ, trong ngoặc hay ngoài ngoặc?", "Em ước lượng nhanh kết quả: nó phải lớn hơn hay nhỏ hơn từng số trong phép tính? Số em viết có hợp với ước lượng đó không?", "Em thử làm ngược lại: từ kết quả vừa viết, dùng phép tính ngược thì có quay về số ban đầu không?"],
        ["Thứ tự phép tính: trong ngoặc trước, rồi lũy thừa và căn, rồi nhân chia, cuối cùng cộng trừ. Các phép cùng bậc làm từ trái sang phải."]),
    "arith_frac": Guide("calculation", "Tính sai phép chia hoặc phân số", "Phép chia ở dòng này cho kết quả khác với số em viết.",
        ["Số bị chia lớn hơn hay nhỏ hơn số chia? Vậy thương phải lớn hơn hay nhỏ hơn 1?", "Nếu có số thập phân, em nhân cả tử và mẫu với 10 hoặc 100 thì được phân số nào dễ tính hơn?", "Em lấy kết quả vừa viết nhân lại với mẫu: có ra đúng tử không? Nếu không, em lệch ở hàng nào của số thập phân?"],
        ["Tính chất phân số: $\\frac{a}{b} = \\frac{a \\cdot k}{b \\cdot k}$ với $k \\neq 0$. Kiểm tra phép chia bằng phép nhân: $\\frac{a}{b} = c$ khi và chỉ khi $a = b \\cdot c$."]),
    "arith_power": Guide("calculation", "Tính sai lũy thừa", "Chỗ có số mũ ở dòng này cho kết quả khác với số em viết. Các phép tính khác có thể vẫn đúng.",
        ["Số mũ cho biết phải nhân cơ số với chính nó mấy lần? Em viết phép nhân đó ra xem.", "Em có đang nhân cơ số với số mũ thay vì nhân cơ số với chính nó không?", "Số mũ áp vào những gì: chỉ một số, hay cả biểu thức trong ngoặc? Dấu âm có nằm trong lũy thừa không?"],
        ["$a^n$ là tích của $n$ thừa số $a$. Khi nhân hai lũy thừa cùng cơ số: $a^m \\cdot a^n = a^{m+n}$. Phân biệt $(-a)^2 = a^2$ với $-a^2$."]),
    "arith_log": Guide("calculation", "Tính sai logarit", "Giá trị của biểu thức logarit ở dòng này khác với số em viết, thường là do dấu của số mũ.",
        ["Em đọc phần logarit thành lời: phải nâng cơ số lên số mũ nào thì được số bên trong?", "Số bên trong lớn hơn hay nhỏ hơn 1? Vậy logarit của nó dương hay âm?", "Trước logarit có dấu trừ không? Hai dấu trừ đi liền nhau thì kết quả mang dấu gì?"],
        ["$\\log_a (a^n) = n$. Khi $a > 1$: số lớn hơn 1 có logarit dương, số nằm giữa 0 và 1 có logarit âm.", "$pH = -\\log[H^+]$: môi trường axit có $pH < 7$, môi trường bazơ có $pH > 7$ (ở 25 °C)."]),
    "combination": Guide("calculation", "Tính sai số tổ hợp hoặc chỉnh hợp", "Giá trị của kí hiệu tổ hợp, chỉnh hợp ở dòng này chưa đúng.",
        ["Bài chọn các phần tử có phân biệt thứ tự hay không? Vậy dùng tổ hợp hay chỉnh hợp?", "Em viết các thừa số ở tử: bắt đầu từ số nào, giảm dần mấy thừa số? Với tổ hợp thì còn phải chia cho gì?", "Em thử liệt kê với số nhỏ: chọn 2 bạn trong 3 bạn A, B, C được những cặp nào? AB và BA là một hay hai cách?"],
        ["$A_n^k = \\frac{n!}{(n-k)!}$ (có thứ tự); $C_n^k = \\frac{n!}{k!(n-k)!}$ (không thứ tự), nên $A_n^k = k! \\cdot C_n^k$."]),
    "substitute": Guide("calculation", "Thay số chưa khớp với công thức", "Công thức viết bằng chữ thì được, nhưng khi thay các số đã biết vào, kết quả không khớp với số em viết.",
        ["Em viết tên từng đại lượng trong công thức, rồi ghi bên cạnh giá trị đề cho. Đại lượng nào đang nằm ở tử, đại lượng nào ở mẫu?", "So dòng thay số với dòng công thức: mỗi chữ đã được thay đúng số của nó chưa? Có hai số nào bị đổi chỗ cho nhau không?", "Sau khi thay đúng, em tính lại từng phép một. Có thừa số nào như $\\frac{1}{2}$, số mũ 2 hay dấu trừ bị bỏ quên không?"],
        ["Trình tự an toàn: viết công thức chữ, ghi đại lượng kèm đơn vị, thay số vào đúng vị trí, rồi mới tính. Mỗi chữ chỉ thay bằng đúng giá trị của nó."]),
    "unit_convert": Guide("unit", "Chưa đổi về cùng hệ đơn vị", "Các số đang dùng không cùng hệ đơn vị, nên phép tính số có thể đúng mà kết quả vẫn sai.",
        ["Em ghi đơn vị ngay cạnh từng số trong phép tính. Có đại lượng nào đo bằng km, km/h, cm, g, mL, phút trong khi kết quả lại ghi theo m, s, kg, L không?", "Một đơn vị này bằng bao nhiêu đơn vị kia? Khi đổi, con số phải lớn lên hay nhỏ đi?", "Sau khi đổi, em rút gọn các đơn vị trong công thức như rút gọn chữ. Cuối cùng còn lại đơn vị nào, có đúng đơn vị em ghi ở kết quả không?"],
        ["Hệ SI: chiều dài m, thời gian s, khối lượng kg, lực N, năng lượng J.", "$1\\ \\text{km} = 1000\\ \\text{m}$ và $1\\ \\text{h} = 3600\\ \\text{s}$, nên đổi từ km/h sang m/s thì chia cho 3,6. $1\\ \\text{L} = 1000\\ \\text{mL}$, $1\\ \\text{kg} = 1000\\ \\text{g}$, $1\\ \\text{m} = 100\\ \\text{cm}$."]),
    "unit_wrong": Guide("unit", "Đơn vị không hợp với đại lượng", "Đơn vị {unit} không phải đơn vị của đại lượng $ {sym} $ đang tính.",
        ["Đại lượng em đang tính tên là gì? Nó cho biết điều gì về hiện tượng?", "Em thay đơn vị của từng đại lượng vào công thức vừa dùng rồi rút gọn. Còn lại đơn vị nào?", "Đơn vị em ghi là của đại lượng nào khác? Có phải em nhầm vì hai đại lượng dùng chung một chữ cái không?"],
        ["Kết quả của một đại lượng vật lí gồm số và đơn vị. Đơn vị của đại lượng này: {right}."]),
    "formula": Guide("concept", "Công thức chưa đúng", "Công thức ở dòng này dùng đúng các đại lượng nhưng quan hệ giữa chúng chưa đúng.",
        ["Mỗi chữ trong công thức là đại lượng nào, đơn vị gì? Thay đơn vị vào hai vế: hai vế có cùng đơn vị không?"], []),
    # ---------------------------------------------------------------- phương trình
    "sign_move": Guide("sign", "Sai dấu khi chuyển vế", "Dòng này không còn cùng nghiệm với dòng trên. Có một số hạng đổi vế mà dấu chưa đổi theo.",
        ["So hai dòng: số hạng nào vừa chuyển từ vế này sang vế kia? Trước dấu của nó là gì, sau dấu của nó là gì?", "Thay vì nói chuyển vế, em thử cộng hoặc trừ cùng một số vào cả hai vế để số hạng đó biến mất ở một bên. Bên kia khi đó phải viết thế nào?", "Em chọn một giá trị thỏa dòng này rồi thay ngược lên dòng trên. Hai vế có bằng nhau không? Nếu không, sửa dấu nào thì bằng?"],
        ["Quy tắc chuyển vế: khi chuyển một số hạng từ vế này sang vế kia thì phải đổi dấu số hạng đó. $A + B = C$ tương đương $A = C - B$.", "Cơ sở của quy tắc: cộng hoặc trừ cùng một biểu thức vào hai vế thì phương trình không đổi nghiệm."]),
    "divide": Guide("transform", "Nhầm cách làm mất hệ số của ẩn", "Hệ số đứng trước ẩn đang được nhân với ẩn, nhưng cách em khử nó chưa phải phép ngược của phép nhân.",
        ["Hệ số và ẩn đang nối với nhau bằng phép tính gì? Phép tính ngược của nó là phép nào?", "Muốn trước ẩn chỉ còn số 1, em làm gì với cả hai vế? Số nào chia cho số nào?", "Thay giá trị em vừa tìm vào dòng trên: nhân với hệ số có ra đúng vế phải không?"],
        ["Nếu $a x = b$ với $a \\neq 0$ thì chia cả hai vế cho $a$: $x = \\frac{b}{a}$. Không lấy $b - a$, cũng không lấy $\\frac{a}{b}$."]),
    "square_root": Guide("transform", "Lấy căn hai vế chưa đủ hoặc chưa đúng", "Từ một bình phương quay về ẩn thì phải xét đủ các số có cùng bình phương.",
        ["Những số nào bình phương lên cho đúng vế phải? Số âm bình phương thì được số dương hay số âm?", "Vế phải dương, bằng 0 hay âm? Mỗi trường hợp phương trình có mấy nghiệm?", "Em bình phương lại giá trị vừa viết: có ra vế phải của dòng trên không?"],
        ["Với $a > 0$: $x^2 = a$ tương đương $x = \\sqrt{a}$ hoặc $x = -\\sqrt{a}$. Với $a < 0$ thì vô nghiệm."]),
    "square_sum": Guide("transform", "Khai triển bình phương của tổng chưa đúng", "Bình phương của một tổng không bằng tổng các bình phương.",
        ["Em viết $(a+b)^2$ thành tích của hai ngoặc giống nhau rồi nhân từng số hạng. Có tất cả mấy tích?", "Trong các tích đó, hai tích nào giống nhau? Em đã viết chúng ở đâu trong dòng này chưa?", "Thử với số nhỏ: lấy $a = 1$, $b = 2$. $(1+2)^2$ và $1^2 + 2^2$ có bằng nhau không? Phần chênh lệch từ đâu ra?"],
        ["$(a + b)^2 = a^2 + 2ab + b^2$; $(a - b)^2 = a^2 - 2ab + b^2$. Số hạng $2ab$ là hai hình chữ nhật còn thiếu khi ghép hai hình vuông thành hình vuông lớn."]),
    "log_rule": Guide("transform", "Bỏ logarit chưa đúng", "Bước khử logarit ở dòng này cho giá trị không thỏa phương trình phía trên.",
        ["Em đọc phương trình logarit thành lời: cơ số nào, mũ lên bao nhiêu thì được biểu thức bên trong?", "Khi viết lại dưới dạng lũy thừa, số nào là cơ số, số nào là số mũ? Em có đang nhân hai số đó với nhau không?", "Biểu thức trong logarit cần điều kiện gì? Giá trị em tìm được có thỏa điều kiện đó không?"],
        ["$\\log_a b = c$ tương đương $b = a^c$, với $a > 0$, $a \\neq 1$, $b > 0$.", "$\\log_a (xy) = \\log_a x + \\log_a y$. Không có công thức tách logarit của một tổng."]),
    "transform": Guide("transform", "Biến đổi không tương đương", "Dòng này không cùng nghiệm với dòng ngay phía trên, nên phép biến đổi giữa hai dòng chưa đúng.",
        ["Từ dòng trên xuống dòng này em đã làm phép gì: cộng, trừ, nhân, chia, khai triển hay quy đồng? Em gọi tên đúng một phép.", "Phép đó đã làm với cả hai vế và với mọi số hạng chưa? Số hạng nào có thể bị bỏ sót?", "Em chọn một giá trị thỏa dòng trên và thay vào dòng này. Nếu không thỏa, so từng số hạng để tìm chỗ hai dòng khác nhau."],
        ["Hai phương trình tương đương khi có cùng tập nghiệm. Các phép giữ nguyên nghiệm: cộng, trừ cùng một biểu thức; nhân, chia hai vế với cùng một số khác 0."]),
    "roots": Guide("calculation", "Nghiệm tìm được không thỏa", "Giá trị ở dòng này thay vào phương trình phía trên không làm hai vế bằng nhau.",
        ["Em thay từng giá trị vừa viết vào phương trình ở dòng trên. Vế trái bằng bao nhiêu, vế phải bằng bao nhiêu?", "Em dùng cách nào để ra nghiệm: công thức nghiệm, phân tích thành nhân tử hay chia hệ số? Viết lại công thức chữ trước khi thay số.", "Các hệ số $a$, $b$, $c$ đã lấy đúng cả dấu chưa? Mẫu số là $a$ hay $2a$?"],
        ["Phương trình bậc nhất $a x + b = 0$ $(a \\neq 0)$: $x = -\\frac{b}{a}$.", "Phương trình bậc hai $a x^2 + b x + c = 0$: $\\Delta = b^2 - 4ac$; khi $\\Delta \\geq 0$ thì $x = \\frac{-b \\pm \\sqrt{\\Delta}}{2a}$. Có thể thử lại bằng Viète: tổng hai nghiệm bằng $-\\frac{b}{a}$, tích bằng $\\frac{c}{a}$."]),
    "extraneous": Guide("missing", "Còn nghiệm ngoại lai chưa loại", "Có giá trị thỏa phương trình đã biến đổi nhưng không thỏa phương trình ban đầu.",
        ["Trong bài em đã bình phương hai vế, khử mẫu hay bỏ logarit ở bước nào? Phép đó có thể sinh thêm nghiệm không?", "Điều kiện xác định của phương trình đầu là gì: biểu thức dưới căn, mẫu số, biểu thức trong logarit phải thế nào?", "Em thay từng giá trị vào phương trình ĐẦU TIÊN, không phải phương trình đã biến đổi. Giá trị nào làm một vế âm trong khi vế kia là căn bậc hai?"],
        ["$\\sqrt{A} = B$ tương đương $B \\geq 0$ và $A = B^2$. Nếu chỉ bình phương mà không đặt điều kiện $B \\geq 0$ thì phải thử lại nghiệm.", "Mẫu số phải khác 0; biểu thức trong logarit phải dương."]),
    "lost_root": Guide("missing", "Bị mất nghiệm", "Phương trình phía trên còn nghiệm khác mà bài chưa viết ra.",
        ["Ở bước nào em chia hai vế cho một biểu thức chứa ẩn, hoặc chỉ lấy một giá trị của căn? Nếu biểu thức đó bằng 0 thì sao?", "Em chuyển hết về một vế rồi đặt nhân tử chung. Tích bằng 0 thì có mấy khả năng?", "Bậc của phương trình là bao nhiêu? Nó có thể có tối đa mấy nghiệm, em đang có mấy nghiệm?"],
        ["$A \\cdot B = 0$ tương đương $A = 0$ hoặc $B = 0$.", "Không chia hai vế cho biểu thức có thể bằng 0; hãy chuyển vế rồi đặt nhân tử chung."]),
    "missing_family": Guide("missing", "Thiếu họ nghiệm lượng giác", "Trong một vòng tròn lượng giác còn góc khác cũng thỏa phương trình.",
        ["Em vẽ đường tròn lượng giác và đường thẳng ứng với giá trị của hàm số. Đường thẳng cắt đường tròn tại mấy điểm?", "Hai điểm đó đối xứng nhau qua trục nào? Từ góc thứ nhất, em viết góc thứ hai thế nào?", "Mỗi điểm trên đường tròn ứng với một họ nghiệm. Bài của em đã có đủ số họ chưa, chu kì cộng thêm là bao nhiêu?"],
        ["$\\sin x = \\sin \\alpha$ tương đương $x = \\alpha + k2\\pi$ hoặc $x = \\pi - \\alpha + k2\\pi$.", "$\\cos x = \\cos \\alpha$ tương đương $x = \\pm \\alpha + k2\\pi$; $\\tan x = \\tan \\alpha$ tương đương $x = \\alpha + k\\pi$ $(k \\in \\mathbb{Z})$."]),
    "no_root": Guide("concept", "Kết luận vô nghiệm chưa đúng", "Phương trình ở trên vẫn có giá trị thỏa mãn.",
        ["Dựa vào đâu em kết luận vô nghiệm: biệt thức âm, bình phương bằng số âm hay điều kiện không thỏa?", "Em tính lại đại lượng đó, chú ý dấu của $c$ khi nhân $-4ac$. Nó thật sự âm chứ?", "Em thử vài số nguyên nhỏ vào phương trình. Có số nào làm hai vế bằng nhau không?"],
        ["Phương trình bậc hai vô nghiệm trên $\\mathbb{R}$ khi $\\Delta = b^2 - 4ac < 0$. Khi $a$ và $c$ trái dấu thì $\\Delta$ luôn dương."]),
    "delta": Guide("calculation", "Tính sai biệt thức", "Giá trị $\\Delta$ ở dòng này không khớp với các hệ số của phương trình.",
        ["Em đưa phương trình về dạng $a x^2 + b x + c = 0$. Khi đó $a$, $b$, $c$ bằng bao nhiêu, kể cả dấu?", "$b$ âm thì $b^2$ âm hay dương? Tích $-4ac$ mang dấu gì khi $a$ và $c$ trái dấu?", "Em tính riêng $b^2$, tính riêng $4ac$, rồi mới trừ. Số nào khác với bài em đang viết?"],
        ["$\\Delta = b^2 - 4ac$. Khi $b$ chẵn có thể dùng $\\Delta' = b'^2 - ac$ với $b' = \\frac{b}{2}$. Không trộn hai công thức."]),
    "system": Guide("transform", "Phương trình không theo được từ hệ", "Dòng này không nhận nghiệm của hệ ban đầu, nên bước cộng, trừ hoặc thế chưa đúng.",
        ["Em đang cộng, trừ hai phương trình hay thế một ẩn? Viết hai phương trình thẳng cột rồi làm từng cột.", "Khi trừ cả một phương trình, dấu của từng số hạng đổi thế nào? Vế phải đã cộng hoặc trừ cùng kiểu với vế trái chưa?", "Ẩn nào phải biến mất sau bước này? Hai hệ số của nó bằng nhau hay đối nhau, vậy nên cộng hay trừ?"],
        ["Phương pháp cộng đại số: hệ số của một ẩn đối nhau thì cộng, bằng nhau thì trừ; làm trên cả hai vế.", "Nghiệm của hệ phải thỏa đồng thời mọi phương trình: thay lại vào cả hai để thử."]),
    # ---------------------------------------------------------------- bất phương trình
    "flip": Guide("sign", "Quên đổi chiều bất phương trình", "Hai dòng có cùng mốc nhưng chiều ngược nhau.",
        ["Để ra dòng này em đã nhân hoặc chia hai vế cho số nào? Số đó dương hay âm?", "Thử với số cụ thể: $2 < 3$. Nhân cả hai vế với $-1$ thì được hai số nào, số nào lớn hơn?", "Em lấy một số thuộc tập nghiệm vừa viết và thay vào bất phương trình ở dòng trên. Có thỏa không?"],
        ["Nhân hoặc chia hai vế của bất phương trình với số âm thì phải đổi chiều: $a < b$ và $c < 0$ suy ra $ac > bc$. Với số dương thì giữ chiều."]),
    "endpoint": Guide("missing", "Sai ở đầu mút", "Khoảng nghiệm đúng hai đầu nhưng dấu bằng chưa khớp với dòng trên.",
        ["Bất phương trình ở dòng trên có dấu bằng không?", "Em thay đúng giá trị ở đầu mút vào dòng trên. Nó có thỏa không?", "Vậy đầu mút đó được lấy hay không được lấy? Khi ấy dùng ngoặc vuông hay ngoặc tròn?"],
        ["Dấu $\\leq$, $\\geq$ ứng với ngoặc vuông (lấy đầu mút); dấu $<$, $>$ ứng với ngoặc tròn. Ở $-\\infty$, $+\\infty$ và ở chỗ mẫu bằng 0 luôn dùng ngoặc tròn."]),
    "domain": Guide("missing", "Quên điều kiện xác định", "Biến đổi đúng nhưng kết luận còn nhận cả những giá trị làm bất phương trình ban đầu không có nghĩa.",
        ["Bất phương trình ban đầu có logarit, căn thức hay mẫu số không? Biểu thức nào cần điều kiện?", "Em thử một số nằm trong kết luận của mình nhưng rất nhỏ, chẳng hạn một số âm lớn, rồi thay vào bất phương trình ĐẦU TIÊN. Có tính được không?", "Vậy kết luận cuối cùng phải là phần chung của những tập nào?"],
        ["$\\log_a u$ cần $u > 0$; $\\sqrt{u}$ cần $u \\geq 0$; phân thức cần mẫu khác 0.", "Nghiệm của bất phương trình là giao của tập tìm được với điều kiện xác định."]),
    "region": Guide("transform", "Tập nghiệm chưa đúng", "Khoảng nghiệm ở dòng này không khớp với bất phương trình phía trên.",
        ["Những giá trị nào làm vế trái bằng 0? Chúng chia trục số thành mấy khoảng?", "Trong mỗi khoảng em chọn một số dễ tính và thay vào. Khoảng nào cho dấu đúng yêu cầu?", "Với tam thức bậc hai, ngoài hai nghiệm nó cùng dấu hay trái dấu với hệ số $a$? Vậy nghiệm nằm trong hay ngoài khoảng hai nghiệm?"],
        ["Dấu tam thức $a x^2 + b x + c$ có hai nghiệm $x_1 < x_2$: cùng dấu với $a$ khi $x < x_1$ hoặc $x > x_2$, trái dấu với $a$ khi $x_1 < x < x_2$."]),
    # ---------------------------------------------------------------- giải tích, dãy số, xác suất, tọa độ
    "derivative": Guide("concept", "Đạo hàm chưa đúng", "Biểu thức đạo hàm ở dòng này không khớp với hàm số đã cho.",
        ["Em tách hàm số thành từng số hạng. Mỗi số hạng thuộc dạng nào: lũy thừa, tích, thương hay hàm hợp?", "Với mỗi lũy thừa: số mũ được đưa xuống nhân thế nào, số mũ mới bằng bao nhiêu? Số hạng hằng số có đạo hàm bằng mấy?", "Nếu bên trong là một biểu thức khác $x$, em đã nhân thêm đạo hàm của phần bên trong chưa?"],
        ["$(x^n)' = n x^{n-1}$; $(c)' = 0$; $(k u)' = k u'$.", "$(uv)' = u'v + uv'$; $\\left(\\frac{u}{v}\\right)' = \\frac{u'v - uv'}{v^2}$; hàm hợp: $y'_x = y'_u \\cdot u'_x$."]),
    "antiderivative": Guide("concept", "Nguyên hàm chưa đúng", "Lấy đạo hàm của kết quả không ra lại hàm số dưới dấu tích phân.",
        ["Em lấy đạo hàm của kết quả vừa viết. Nó khác hàm số dưới dấu tích phân ở hệ số hay ở số mũ?", "Khi lấy nguyên hàm của lũy thừa, số mũ tăng hay giảm 1? Sau đó phải chia cho số nào?", "Em có đang dùng nhầm quy tắc đạo hàm cho nguyên hàm không?"],
        ["$\\int x^n\\,dx = \\frac{x^{n+1}}{n+1} + C$ với $n \\neq -1$; $\\int \\frac{1}{x}\\,dx = \\ln|x| + C$; $\\int e^x\\,dx = e^x + C$.", "Cách thử: $F'(x) = f(x)$."]),
    "missing_c": Guide("missing", "Thiếu hằng số C", "Nguyên hàm vừa viết đúng về dạng nhưng mới là một nguyên hàm, chưa phải họ nguyên hàm.",
        ["Đạo hàm của $F(x)$ và của $F(x) + 5$ có khác nhau không?", "Vậy có bao nhiêu hàm số cùng nhận $f(x)$ làm đạo hàm? Em viết gọn tất cả bằng cách nào?", "Khi tính tích phân có cận thì hằng số đó có cần nữa không, vì sao?"],
        ["$\\int f(x)\\,dx = F(x) + C$ với $C$ là hằng số tùy ý."]),
    "integral": Guide("calculation", "Tích phân tính chưa đúng", "Kết quả của tích phân ở dòng này chưa khớp với hàm số và hai cận.",
        ["Nguyên hàm em dùng là gì? Em lấy đạo hàm lại để thử trước.", "Khi thay cận, em lấy giá trị ở cận nào trừ giá trị ở cận nào? Cận dưới bằng 0 thì nguyên hàm có chắc bằng 0 không?", "Trên đoạn này đồ thị nằm trên hay dưới trục hoành? Dấu của kết quả có hợp với hình đó không?"],
        ["$\\int_a^b f(x)\\,dx = F(b) - F(a)$.", "Khi tính diện tích: $S = \\int_a^b |f(x)|\\,dx$, phải xét dấu $f(x)$ trước."]),
    "limit": Guide("concept", "Giới hạn chưa đúng", "Kết quả giới hạn không khớp với biểu thức.",
        ["Em thay thẳng điểm giới hạn vào: được một số, hay gặp dạng $\\frac{0}{0}$, $\\frac{\\infty}{\\infty}$?", "Nếu gặp dạng vô định, tử và mẫu có nhân tử chung nào? Rút gọn rồi mới thay số thì được gì?", "Em lấy một số rất gần điểm đó và bấm máy: giá trị đang tiến về đâu?"],
        ["Dạng $\\frac{0}{0}$: phân tích thành nhân tử hoặc nhân liên hợp để khử nhân tử chung. Dạng $\\frac{\\infty}{\\infty}$: chia tử và mẫu cho lũy thừa cao nhất."]),
    "evaluate": Guide("calculation", "Tính giá trị hàm số chưa đúng", "Thay số vào hàm số chưa ra giá trị em viết.",
        ["Em viết lại hàm số và thay mọi chữ $x$ bằng số, đặt trong ngoặc. Có mấy chỗ phải thay?", "Lũy thừa tính trước hay phép nhân với hệ số tính trước? Số âm lũy thừa chẵn, lũy thừa lẻ mang dấu gì?", "Em thay vào hàm số ban đầu hay lỡ thay vào đạo hàm?"],
        ["Tính $f(a)$: thay $x$ bằng $(a)$ ở mọi vị trí, tính lũy thừa, rồi nhân chia, rồi cộng trừ. Giá trị cực trị là giá trị của $f$, không phải của $f'$."]),
    "identity": Guide("transform", "Biến đổi biểu thức chưa đúng", "Hai biểu thức nối với nhau bằng dấu bằng ở đây không bằng nhau với mọi giá trị của biến.",
        ["Em lấy một giá trị dễ tính của biến (như 1 hoặc 2) rồi thay vào hai biểu thức. Chúng ra hai số nào?", "Từ biểu thức trước sang biểu thức sau em dùng quy tắc nào: phân phối, hằng đẳng thức, quy đồng hay rút gọn?", "Khi bỏ ngoặc có dấu trừ phía trước, dấu các số hạng bên trong đổi thế nào? Khi rút gọn phân số, em chia cả tử và mẫu cho nhân tử hay cho số hạng?"],
        ["$a(b + c) = ab + ac$; $-(b - c) = -b + c$; $a^2 - b^2 = (a - b)(a + b)$.", "Chỉ rút gọn được nhân tử chung của cả tử và mẫu, không rút gọn từng số hạng của tổng."]),
    "sequence": Guide("concept", "Số hạng tổng quát chưa đúng", "Số lần cộng công sai (hoặc nhân công bội) để đi từ $u_1$ đến số hạng này chưa đúng.",
        ["Em viết lần lượt $u_1$, $u_2$, $u_3$. Từ $u_1$ đến $u_2$ phải đi mấy bước? Đến $u_3$ mấy bước?", "Vậy đến $u_{{{n}}}$ phải đi mấy bước? Con số đó hơn hay kém chỉ số bao nhiêu?", "Thử công thức của em với $n = 1$: nó có trả lại đúng $u_1$ không?"],
        ["Cấp số cộng: $u_n = u_1 + (n - 1)d$. Cấp số nhân: $u_n = u_1 \\cdot q^{n-1}$."]),
    "probability": Guide("concept", "Xác suất ngoài khoảng cho phép", "Xác suất em viết không nằm trong đoạn từ 0 đến 1, nên tử số hoặc không gian mẫu đang đếm chưa đúng.",
        ["Xác suất bằng số kết quả thuận lợi chia cho số kết quả của không gian mẫu. Số nào không thể lớn hơn số nào?", "Em đếm không gian mẫu theo cách nào: có thứ tự hay không thứ tự? Tử số đã đếm cùng cách đó chưa?", "Có kết quả nào bị đếm hai lần ở tử không?"],
        ["$P(A) = \\frac{n(A)}{n(\\Omega)}$ và $0 \\leq P(A) \\leq 1$. Tử và mẫu phải đếm theo cùng một kiểu (chỉnh hợp hoặc tổ hợp)."]),
    "vector": Guide("calculation", "Tọa độ vectơ chưa đúng", "Tọa độ vectơ không khớp với tọa độ hai điểm.",
        ["Em viết tọa độ điểm đầu và điểm cuối thẳng cột. Mỗi tọa độ của vectơ lấy số nào trừ số nào?", "Trừ một số âm thì viết thế nào? Em kiểm lại từng tọa độ một.", "Em thử cộng vectơ vừa tìm vào điểm đầu: có đến đúng điểm cuối không?"],
        ["$\\overrightarrow{AB} = (x_B - x_A;\\ y_B - y_A;\\ z_B - z_A)$."]),
    "vector_order": Guide("sign", "Ngược chiều vectơ", "Tọa độ em viết là của vectơ đối: mọi dấu đều ngược.",
        ["Vectơ đi từ điểm nào đến điểm nào? Chữ viết trước là điểm đầu hay điểm cuối?", "Vậy phải lấy tọa độ điểm cuối trừ điểm đầu, hay ngược lại?", "Em cộng vectơ của mình vào điểm đầu: có tới điểm cuối không, hay đi ra hướng ngược lại?"],
        ["$\\overrightarrow{AB}$ có điểm đầu $A$, điểm cuối $B$: lấy tọa độ $B$ trừ tọa độ $A$. $\\overrightarrow{BA} = -\\overrightarrow{AB}$."]),
    # ---------------------------------------------------------------- hóa học
    "balance": Guide("balance", "Phương trình chưa cân bằng", "Số nguyên tử của {elements} ở hai vế chưa bằng nhau.",
        ["Em lập bảng: mỗi nguyên tố một hàng, đếm số nguyên tử ở vế trái và vế phải. Hàng nào lệch?", "Nguyên tố lệch nằm trong chất nào ở mỗi vế? Nên đặt hệ số trước chất nào để hai bên có bội chung nhỏ nhất?", "Sau khi đặt hệ số, nguyên tố nào khác bị lệch theo? Em nên để H và O cân sau cùng hay trước tiên?"],
        ["Định luật bảo toàn khối lượng: số nguyên tử mỗi nguyên tố trước và sau phản ứng bằng nhau.", "Chỉ thêm hệ số đứng trước công thức, không sửa chỉ số trong công thức. Hệ số nhân với mọi nguyên tử của chất đó, kể cả nhóm trong ngoặc."]),
    "charge": Guide("balance", "Chưa bảo toàn điện tích", "Số nguyên tử hai vế đã bằng nhau nhưng tổng điện tích thì chưa.",
        ["Em cộng điện tích của mọi ion ở vế trái, nhớ nhân với hệ số. Vế phải thì sao?", "Vế nào dương hơn? Trong nửa phản ứng, electron mang điện âm nên đặt ở vế nào?", "Chất khử nhường electron, chất oxi hóa nhận electron. Số electron nhường và nhận đã bằng nhau chưa?"],
        ["Phương trình ion phải bảo toàn cả nguyên tố lẫn điện tích: tổng điện tích vế trái bằng tổng điện tích vế phải."]),
    "activity": Guide("concept", "Phản ứng này không xảy ra", "Kim loại {metal} không đủ mạnh để đẩy chất kia ra trong phản ứng đã viết.",
        ["Em viết dãy hoạt động hóa học. {metal} đứng trước hay sau nguyên tố mà em cho là bị đẩy ra?", "Muốn đẩy được, kim loại phải dễ hay khó nhường electron hơn nguyên tố kia?", "Trong thực tế, nhúng {metal} vào dung dịch đó em có thấy hiện tượng gì không: sủi bọt, đổi màu, bám kim loại?"],
        ["Dãy hoạt động: K, Na, Ca, Mg, Al, Zn, Fe, Ni, Sn, Pb, (H), Cu, Hg, Ag, Pt, Au.", "Kim loại đứng trước H mới đẩy được hydrogen khỏi HCl, $H_2SO_4$ loãng. Kim loại đứng trước đẩy được kim loại đứng sau khỏi dung dịch muối."]),
    "iron_valence": Guide("concept", "Sai số oxi hóa của sắt", "Phương trình có thể đã cân bằng nhưng muối sắt tạo thành chưa đúng.",
        ["$H^+$ trong axit này là chất oxi hóa mạnh hay yếu? Nó đủ sức đưa Fe lên số oxi hóa nào?", "Dung dịch sau phản ứng có màu lục nhạt hay vàng nâu? Màu đó ứng với ion sắt nào?", "Với chất oxi hóa mạnh như $Cl_2$, $HNO_3$ thì sản phẩm có khác không, vì sao?"],
        ["Fe tác dụng với HCl hoặc $H_2SO_4$ loãng tạo muối Fe(II) và $H_2$. Fe tác dụng với $Cl_2$, $HNO_3$, $H_2SO_4$ đặc nóng (axit dư) tạo muối Fe(III)."]),
    "molar_mass": Guide("concept", "Dùng sai khối lượng mol", "Khối lượng mol của {sub} trong phép tính này chưa đúng.",
        ["Trong một phân tử {sub} có những nguyên tố nào, mỗi nguyên tố mấy nguyên tử?", "Em nhân nguyên tử khối của từng nguyên tố với số nguyên tử rồi cộng lại. Chỉ số ngoài ngoặc nhân với những nguyên tử nào?", "Em có lấy nhầm nguyên tử khối của một nguyên tố thay cho cả phân tử, hoặc nhầm số hiệu nguyên tử với nguyên tử khối không?"],
        ["Khối lượng mol phân tử bằng tổng khối lượng mol các nguyên tử. $n = \\frac{m}{M}$, đơn vị của $M$ là g/mol."]),
    "mol_inverse": Guide("concept", "Nhầm nhân với chia khi tính số mol", "Số mol đang được tính bằng khối lượng nhân khối lượng mol.",
        ["Một mol {sub} nặng bao nhiêu gam? Khối lượng đề cho lớn hơn hay nhỏ hơn số đó?", "Vậy số mol phải lớn hơn hay nhỏ hơn 1? Kết quả của em có hợp lí không?", "Đơn vị gam chia cho g/mol ra đơn vị gì, còn gam nhân g/mol ra gì?"],
        ["$n = \\frac{m}{M}$ (mol). Ngược lại $m = n \\cdot M$ (g)."]),
    "mol_ratio": Guide("concept", "Sai tỉ lệ mol theo phương trình", "Số mol của {sub} không khớp với hệ số trong phương trình phản ứng.",
        ["Trong phương trình đã cân bằng, hệ số của {other} và của {sub} là bao nhiêu?", "Cứ mỗi mol {other} phản ứng thì có mấy mol {sub}? Em đã nhân theo tỉ lệ đó hay lỡ nhân ngược?", "Nếu đề cho lượng của cả hai chất đầu, em đã xét chất nào hết trước chưa? Sản phẩm tính theo chất hết hay chất dư?"],
        ["Với $a A + b B \\rightarrow c C$: $\\frac{n_A}{a} = \\frac{n_B}{b} = \\frac{n_C}{c}$ khi phản ứng vừa đủ.", "Khi có chất dư: so sánh $\\frac{n_A}{a}$ với $\\frac{n_B}{b}$, chất cho tỉ số nhỏ hơn là chất hết."]),
    "gas_mole": Guide("calculation", "Tính thể tích khí chưa đúng", "Thể tích khí không khớp với số mol đã có.",
        ["Số mol khí {sub} em tìm được ở trên là bao nhiêu? Em có dùng đúng số mol của chất khí chứ không phải chất khác?", "Ở điều kiện chuẩn, một mol khí chiếm bao nhiêu lít? Thể tích tính bằng phép nhân hay phép chia?", "Đề hỏi thể tích đo ở nhiệt độ và áp suất nào? Thể tích mol em dùng có ứng với điều kiện đó không?"],
        ["Ở điều kiện chuẩn (25 °C, 1 bar): $V = n \\cdot 24{,}79$ (L)."]),
    "gas_volume": Guide("concept", "Kiểm lại điều kiện của thể tích mol khí", "Phép tính dùng 22,4 L/mol, trong khi chương trình 2018 dùng điều kiện chuẩn 25 °C, 1 bar.",
        ["Đề bài nói khí đo ở điều kiện nào: 0 °C, 1 atm hay 25 °C, 1 bar?", "Ở nhiệt độ cao hơn, một mol khí chiếm thể tích lớn hơn hay nhỏ hơn?", "Vậy với điều kiện của đề, em phải dùng con số thể tích mol nào?"],
        ["Điều kiện chuẩn (đkc) 25 °C, 1 bar: 24,79 L/mol. Điều kiện tiêu chuẩn cũ (đktc) 0 °C, 1 atm: 22,4 L/mol."]),
    # ---------------------------------------------------------------- sinh học
    "cross": Guide("concept", "Tỉ lệ kiểu gen đời con chưa đúng", "Tỉ lệ kiểu gen em viết không khớp với phép lai phía trên.",
        ["Mỗi bên bố mẹ tạo ra những loại giao tử nào, tỉ lệ bao nhiêu?", "Em kẻ bảng Punnett: giao tử bố một cạnh, giao tử mẹ một cạnh. Có tất cả mấy ô?", "Kiểu gen dị hợp xuất hiện ở mấy ô? Em đã gộp ô nhận alen từ bố và ô nhận alen từ mẹ chưa?"],
        ["Quy luật phân li: mỗi giao tử chỉ mang một alen của cặp, hai loại giao tử của cơ thể dị hợp có tỉ lệ ngang nhau.", "Các cặp gen trên các cặp nhiễm sắc thể khác nhau phân li độc lập: tỉ lệ chung bằng tích các tỉ lệ của từng cặp."]),
    "pheno": Guide("concept", "Tỉ lệ kiểu hình chưa đúng", "Tỉ lệ kiểu hình không khớp với tỉ lệ kiểu gen của phép lai.",
        ["Alen nào trội? Những kiểu gen nào cùng cho kiểu hình trội?", "Em cộng phần của các kiểu gen cùng kiểu hình lại. Mỗi kiểu hình được bao nhiêu phần?", "Tổng số phần trong tỉ lệ của em có bằng số tổ hợp giao tử không?"],
        ["Trội hoàn toàn: $AA$ và $Aa$ cùng kiểu hình. Trội không hoàn toàn: ba kiểu gen cho ba kiểu hình khác nhau.", "Kiểu hình suy từ kiểu gen: gộp các kiểu gen có cùng biểu hiện rồi mới lập tỉ lệ."]),
    "complement": Guide("concept", "Sai nguyên tắc bổ sung", "Có ít nhất một vị trí trên mạch mới không ghép đúng với mạch khuôn.",
        ["Em viết hai mạch thẳng cột, từng nuclêôtit đối nhau. Cặp nào không đúng quy tắc?", "Mạch mới là DNA hay RNA? Trong RNA, adenine của mạch khuôn ghép với nuclêôtit nào?", "Chiều của hai mạch thế nào với nhau: cùng chiều hay ngược chiều $5' - 3'$?"],
        ["Trong DNA: A ghép với T, G ghép với X (C). Khi phiên mã: A của mạch khuôn ghép với U, T ghép với A, G ghép với X, X ghép với G.", "Hai mạch ngược chiều nhau; RNA polymerase đọc mạch khuôn theo chiều $3' \\rightarrow 5'$."]),
    "hardy_sum": Guide("calculation", "Tổng tần số chưa bằng 1", "Tần số các kiểu gen trong quần thể cộng lại phải đủ toàn bộ quần thể.",
        ["Ba kiểu gen này đã gồm hết mọi cá thể chưa? Vậy tổng tần số phải bằng bao nhiêu?", "Em tính lại tần số kiểu gen dị hợp: có hai cách nhận alen (từ bố hoặc từ mẹ), em đã nhân 2 chưa?", "Từ tần số alen $p$ và $q$, em viết khai triển $(p + q)^2$ ra. Có mấy số hạng?"],
        ["Quần thể cân bằng: $p^2 AA + 2pq Aa + q^2 aa = 1$, với $p + q = 1$. $p = p^2 + \\frac{2pq}{2}$."]),
}

# lỗi do AI phát hiện mà chưa kèm câu hỏi: dùng bộ hỏi theo loại lỗi
BY_KIND = {"calculation": "arith", "sign": "sign_move", "transform": "transform", "unit": "unit_convert", "balance": "balance"}
CONCEPT = Guide("concept", "Vận dụng kiến thức chưa đúng", "", [
    "Dòng này dựa trên định luật, định lí hay khái niệm nào? Em phát biểu lại bằng lời của mình.",
    "Định luật đó cần điều kiện gì mới dùng được? Đề bài có cho điều kiện ấy không?",
    "Em thử một trường hợp thật đơn giản: kết luận của em còn đúng không? Nếu không, chỗ nào phải sửa?"], [])
MISSING = Guide("missing", "Lập luận còn thiếu", "", [
    "Từ dòng trên sang dòng này, người đọc cần biết thêm điều gì mới hiểu được?",
    "Đề còn dữ kiện, điều kiện hay trường hợp nào em chưa dùng tới?",
    "Em viết thêm một câu bắt đầu bằng chữ “vì” trước kết luận này. Phần sau chữ “vì” là gì?"], [])
CARRY = "Bản thân phép biến đổi ở dòng này hợp lí, nhưng nó dùng kết quả của dòng sai phía trên. Sửa dòng sai đầu tiên rồi làm lại dòng này theo số mới."


def _fill(s: str, args: Dict[str, str]) -> str:
    """Chỉ thay {tên} có trong args; dấu ngoặc của LaTeX giữ nguyên."""
    for k, v in args.items():
        s = s.replace("{{{" + k + "}}}", "{" + v + "}").replace("{" + k + "}", v)
    return s


def guide_of(rule: str, args: Dict[str, str], formula: str = "") -> Dict[str, Any]:
    """{kind, title, explain, ask, theory} cho một dòng sai."""
    g = G.get(rule) or CONCEPT
    ask, theory = [_fill(x, args) for x in g.ask], [_fill(x, args) for x in g.theory if "{right}" not in x or args.get("right")]
    f = BY_ID.get(formula)
    if f:
        if rule == "formula":
            ask = [f.ask, *ask, "Em phát biểu công thức bằng lời, rồi viết lại bằng chữ trước khi thay số. Dòng nào phía dưới phải tính lại theo công thức mới?"]
        theory = [f.theory, *theory]
    return {"kind": g.kind, "title": g.title, "explain": _fill(g.why, args), "ask": ask, "theory": theory}


def guide_for_kind(kind: str) -> Guide:
    if kind == "missing":
        return MISSING
    return G[BY_KIND[kind]]._replace(title="", why="") if kind in BY_KIND and kind != "balance" else (G["balance"]._replace(why="") if kind == "balance" else CONCEPT)
