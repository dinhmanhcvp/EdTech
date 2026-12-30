/** Hình Lí, Hóa, Sinh vẽ tay → mô hình chạy được theo đúng hình. Nhận hình trên máy, chữ chỉ dùng để điền số. */
import type {SimulationBlueprint} from '@socratic/types';
import type {SceneData} from '../presets/types';
import {calm, level, mend, unhook, type Mended} from './mend';
import {bohr, organic, pedigree} from './chembio';
import {graphs} from './graph';
import type {Pt, StrokeLike} from './ink';
import {chain, charges, cells, circulation, fall, forces, lewis, orbit, pushOrHit, strings, thrownArc} from './more';
import {buoyancy, incline, lever, pendulum, pulley, springMass, type Fig, type Found} from './mech';
import {lens, mirror, refraction} from './optics';
import {bench, path} from './readLight';
import {punnett, web} from './readLife';
import {field, manyForces} from './readMany';
import {fieldScene, stepsScene, sumScene} from './sceneMany';
import {webScene} from './sceneWeb';
import {benchScene, pathScene} from './sceneLight';
import {bohrScene, organicScene, pedigreeScene} from './sceneChemBio';
import {crossScene} from './sceneCross';
import {dnaScene, doubleScene, nondisScene} from './sceneDna';
import {gameteScene, kidsScene, pairsScene, polygeneScene, polyScene, poolScene} from './sceneGene';
import {linkageScene} from './sceneLink';
import {linkage3Scene} from './sceneLink3';
import {chainScene, circulationScene} from './sceneLife';
import {borrow, galvanicScene, lewisScene, pushScene, throwScene} from './sceneMore';
import {buoyScene, inclineScene, leverScene, pendulumScene, pulleyScene, springScene} from './sceneMech';
import {energyScene, growthScene, lensScene, mirrorScene, motionScene, refractionScene} from './sceneOptics';
import {rigOf} from './readRig';
import {rigScene} from './sceneRig';
import {moleScene} from './sceneMole';
import {hasOthers, solenoid, solenoidScene} from './solenoid';
import {recognizeCircuit} from '../circuit/sketchCircuit';
import {fillSlots, leftover, look, notesFromText, notesOf, type Note} from './shapes';

export type Subject = 'PHYSICS' | 'CHEMISTRY' | 'BIOLOGY' | 'MATH' | undefined;
interface Kind {
  engine: 'PHYSICS' | 'CHEMISTRY' | 'BIOLOGY';
  title: string;
  scene: (f: Fig) => SceneData;
  /** câu hỏi mở đầu: đoán trước, thử, rồi phản biện */
  ask: string;
  /** dùng lại một bài có sẵn (cảnh 3D, lý thuyết, lời đọc theo mã này) */
  as?: string;
}
/** đề không nói xe thì lời kể gọi là vật (đạn và gỗ thì gọi đúng tên) */
const collideScene = (fig: Fig): SceneData => {
  const d = borrow('PHYS_COLLISION_1D')(fig);
  const who = fig.who as string | undefined;
  const tell = d.tell;
  if (!who || !tell) return d;
  const named = (x: string) => (who === 'bullet' ? x.replace('Hai xe dính vào nhau', 'Viên đạn cắm vào khối gỗ') : x).replace(/(?<!\p{L})xe(?!\p{L})/gu, 'vật').replace(/(?<!\p{L})Xe(?!\p{L})/gu, 'Vật');
  return {...d, tell: (...a) => named(tell(...a))};
};

export const KINDS: Record<string, Kind> = {
  solenoid: {engine: 'PHYSICS', title: 'Lõi sắt và ống dây vừa vẽ', scene: solenoidScene, as: 'PHYS_ELECTROMAGNET', ask: 'Trước khi đưa lõi qua ống dây: em đoán cảm ứng từ trong ống lớn nhất khi lõi ở đâu? Sau khi thử: ghi B khi lõi ở ngoài, vào một nửa và vào hết. Bạn em nói "lõi sắt tự sinh ra từ trường nên tắt dòng điện vẫn hút" — số liệu của em nói gì?'},
  lever: {engine: 'PHYSICS', title: 'Đòn bẩy vừa vẽ', scene: leverScene, ask: 'Trước khi dời vật: em đoán phải đặt vật nhẹ gần hay xa điểm tựa để thanh cân bằng? Sau khi thử: ghi khối lượng, cánh tay đòn hai bên em đọc được. Bạn em nói "vật nặng hơn luôn kéo thanh xuống", hãy dùng số của em để đồng ý hoặc phản bác.'},
  incline: {engine: 'PHYSICS', title: 'Mặt phẳng nghiêng vừa vẽ', scene: inclineScene, ask: 'Trước khi thả: em đoán vật nặng hay vật nhẹ tới chân dốc trước? Sau khi thử: ghi thời gian xuống dốc của hai khối lượng khác nhau. Bạn em nói "vật nặng xuống nhanh hơn", số của em nói gì?'},
  pendulum: {engine: 'PHYSICS', title: 'Con lắc đơn vừa vẽ', scene: pendulumScene, ask: 'Trước khi thử: em đoán đổi khối lượng hay đổi chiều dài dây sẽ làm chu kì thay đổi? Sau khi thử: ghi chu kì của hai chiều dài. Bạn em nói "quả nặng dao động nhanh hơn", hãy phản biện bằng số đọc được.'},
  spring: {engine: 'PHYSICS', title: 'Con lắc lò xo vừa vẽ', scene: springScene, ask: 'Trước khi tăng biên độ: em đoán chu kì tăng, giảm hay giữ nguyên? Sau khi thử: ghi chu kì ở hai biên độ. Bạn em nói "kéo xa hơn thì dao động lâu hơn", số của em nói gì?'},
  buoy: {engine: 'PHYSICS', title: 'Vật trong chất lỏng vừa vẽ', scene: buoyScene, ask: 'Trước khi đổi chất lỏng: em đoán lực đẩy tăng hay giảm khi chất lỏng nặng hơn? Sau khi thử: ghi trọng lượng và lực đẩy. Bạn em nói "vật chìm thì không có lực đẩy", hãy dùng số để phản bác.'},
  pulley: {engine: 'PHYSICS', title: 'Ròng rọc vừa vẽ', scene: pulleyScene, ask: 'Trước khi chạy: em đoán hệ sẽ chuyển động thế nào, lực kéo dây so với trọng lượng ra sao? Sau khi thử: ghi các số đọc được. Bạn em nói "ròng rọc nào cũng làm nhẹ đi một nửa", hãy phản biện.'},
  rig: {engine: 'PHYSICS', title: 'Hệ vật vừa vẽ', scene: rigScene, ask: 'Trước khi thả tay: em đoán từng vật đi về phía nào, dây nào căng nhất? Sau khi thử: ghi gia tốc và lực căng em đọc được. Bạn em nói "lực căng dây luôn bằng trọng lượng vật treo", số của em nói gì?'},
  lens: {engine: 'PHYSICS', title: 'Thấu kính vừa vẽ', scene: lensScene, ask: 'Trước khi dời vật: em đoán ảnh đổi thế nào khi vật tới gần kính? Sau khi thử: ghi d, d′ và tính chất ảnh ở hai vị trí. Bạn em nói "ảnh ảo thì luôn nhỏ hơn vật", số của em nói gì?'},
  mirror: {engine: 'PHYSICS', title: 'Tia sáng trên gương vừa vẽ', scene: mirrorScene, ask: 'Trước khi quay tia tới: em đoán góc giữa hai tia đổi bao nhiêu khi góc tới tăng 10°? Sau khi thử: ghi số đọc được. Bạn em đo góc tới từ mặt gương, bạn sai ở đâu?'},
  refraction: {engine: 'PHYSICS', title: 'Tia khúc xạ vừa vẽ', scene: refractionScene, ask: 'Trước khi tăng góc tới: em đoán góc khúc xạ có tăng theo đúng tỉ lệ không? Sau khi thử: ghi hai cặp góc. Bạn em nói "góc tới gấp đôi thì góc khúc xạ gấp đôi", hãy kiểm tra.'},
  bench: {engine: 'PHYSICS', title: 'Quang hệ vừa vẽ', scene: benchScene, ask: 'Trước khi dời vật: em đoán ảnh cuối cùng là thật hay ảo, cùng hay ngược chiều với vật? Sau khi thử: ghi vị trí ảnh qua từng kính. Bạn em nói "ảnh qua kính thứ nhất là ảnh ảo thì kính thứ hai không tạo ảnh được nữa", số liệu của em có đồng ý không?'},
  path: {engine: 'PHYSICS', title: 'Đường tia sáng vừa vẽ', scene: pathScene, ask: 'Trước khi quay tia tới: em đoán tia ló lệch về phía nào, có lúc nào tia không ló ra được không? Sau khi thử: ghi góc tới và góc khúc xạ ở từng mặt. Bạn em nói "góc tới càng lớn thì tia lệch càng nhiều", số liệu của em có đồng ý không?'},
  motion: {engine: 'PHYSICS', title: 'Đồ thị chuyển động vừa vẽ', scene: motionScene, ask: 'Trước khi chạy: em đoán đoạn nào vật chuyển động nhanh dần, đều, chậm dần? Sau khi chạy: ghi độ dốc và diện tích ở một đoạn. Bạn em nói "đồ thị đi xuống là vật đi lùi", đúng hay sai?'},
  energy: {engine: 'CHEMISTRY', title: 'Giản đồ năng lượng vừa vẽ', scene: energyScene, ask: 'Trước khi thêm xúc tác: em đoán đại lượng nào đổi, đại lượng nào giữ nguyên? Sau khi thử: ghi Eₐ và ΔH trước, sau. Bạn em nói "xúc tác làm phản ứng toả nhiều nhiệt hơn", số của em nói gì?'},
  organic: {engine: 'CHEMISTRY', title: 'Phân tử hữu cơ vừa vẽ', scene: organicScene, ask: 'Trước khi đổi nhóm: em đoán công thức phân tử thay đổi thế nào? Sau khi thử: ghi công thức và loại hợp chất của hai nhóm khác nhau. Bạn em đếm thiếu H vì "không thấy vẽ", hãy giải thích.'},
  bohr: {engine: 'CHEMISTRY', title: 'Vỏ nguyên tử vừa vẽ', scene: bohrScene, ask: 'Trước khi bớt electron: em đoán nguyên tố có đổi không? Sau khi thử: ghi điện tích và số electron lớp ngoài cùng. Bạn em nói "mất electron thì thành nguyên tố khác", hãy phản biện.'},
  growth: {engine: 'BIOLOGY', title: 'Đường tăng trưởng vừa vẽ', scene: growthScene, ask: 'Trước khi giảm sức chứa: em đoán lúc nào quần thể tăng nhanh nhất? Sau khi thử: ghi số cá thể ở lúc ấy. Bạn em nói "càng đông thì càng tăng nhanh", số của em nói gì?'},
  pedigree: {engine: 'BIOLOGY', title: 'Phả hệ vừa vẽ', scene: pedigreeScene, ask: 'Trước khi chọn giả thuyết: em đoán gene bệnh trội hay lặn, nằm trên NST nào? Sau khi thử: ghi người làm em loại một giả thuyết. Bạn em nói "bố mẹ khoẻ thì con chắc chắn khoẻ", hãy phản biện bằng sơ đồ.'},
  fall: {engine: 'PHYSICS', title: 'Vật rơi vừa vẽ', scene: borrow('PHYS_FREE_FALL'), as: 'PHYS_FREE_FALL', ask: 'Trước khi thả: em đoán bi sắt hay lông chim chạm đất trước khi không có không khí? Sau khi thử: ghi thời gian rơi ở hai độ cao. Bạn em nói "vật nặng rơi nhanh hơn", số của em nói gì?'},
  throw: {engine: 'PHYSICS', title: 'Quỹ đạo ném vừa vẽ', scene: throwScene, ask: 'Trước khi ném: em đoán góc nào cho tầm xa lớn nhất? Sau khi thử: ghi tầm xa ở ba góc. Bạn em nói "vật ném ngang rơi lâu hơn vật thả rơi", hãy dùng số để đồng ý hoặc phản bác.'},
  push: {engine: 'PHYSICS', title: 'Kéo vật trên sàn vừa vẽ', scene: pushScene, ask: 'Trước khi kéo: em đoán kéo nhẹ mà vật chưa trượt thì lực ma sát bằng bao nhiêu? Sau khi thử: ghi lực kéo lúc vật vừa trượt với hai khối lượng. Bạn em nói "vật đứng yên thì không có ma sát", số của em nói gì?'},
  collide: {engine: 'PHYSICS', title: 'Hai vật va chạm vừa vẽ', scene: collideScene, as: 'PHYS_COLLISION_1D', ask: 'Trước khi chạy: em đoán sau va chạm mỗi vật đi về phía nào? Sau khi thử: ghi tổng động lượng trước và sau. Bạn em nói "va chạm mềm làm mất động lượng", số của em nói gì?'},
  forces: {engine: 'PHYSICS', title: 'Hai lực vừa vẽ', scene: borrow('PHYS_FORCE_COMPOSITION', {mode: 'sum'}), as: 'PHYS_FORCE_COMPOSITION', ask: 'Trước khi đổi góc: em đoán hợp lực lớn lên hay nhỏ đi khi hai lực mở rộng góc? Sau khi thử: ghi hợp lực ở hai góc. Bạn em nói "hợp lực luôn bằng tổng hai lực", số của em nói gì?'},
  sum: {engine: 'PHYSICS', title: 'Nhiều lực vừa vẽ', scene: sumScene, ask: 'Trước khi nối đuôi các véctơ: em đoán vật có cân bằng không, nếu không thì đi về phía nào? Sau khi thử: ghi hợp lực trước và sau khi xoay một lực. Bạn em nói "càng nhiều lực thì hợp lực càng lớn", số của em có đồng ý không?'},
  field: {engine: 'PHYSICS', title: 'Hệ điện tích vừa vẽ', scene: fieldScene, ask: 'Trước khi dời điểm M: em đoán ở đâu điện trường bằng 0? Sau khi thử: ghi cường độ điện trường ở ba vị trí. Bạn em nói "chỗ điện trường bằng 0 thì điện thế cũng bằng 0", số của em nói gì?'},
  steps: {engine: 'CHEMISTRY', title: 'Phản ứng nhiều bước vừa vẽ', scene: stepsScene, ask: 'Trước khi hạ đỉnh: em đoán bước nào chậm nhất, vì sao? Sau khi thử: ghi năng lượng hoạt hoá từng bước trước và sau. Bạn em nói "hạ đỉnh nào cũng làm phản ứng nhanh lên như nhau", hãy phản biện bằng số liệu.'},
  web: {engine: 'BIOLOGY', title: 'Lưới thức ăn vừa vẽ', scene: webScene, ask: 'Trước khi bỏ một loài: em đoán loài nào tăng, loài nào mất theo, loài nào vẫn trụ được? Sau khi thử: ghi thay đổi của từng loài. Bạn em nói "mất một loài thì cả lưới sụp đổ", em đồng ý khi nào và phản bác khi nào?'},
  strings: {engine: 'PHYSICS', title: 'Vật treo hai dây vừa vẽ', scene: borrow('PHYS_FORCE_COMPOSITION', {mode: 'balance'}), as: 'PHYS_FORCE_COMPOSITION', ask: 'Trước khi dời đầu dây: em đoán dây càng nằm ngang thì lực căng tăng hay giảm? Sau khi thử: ghi lực căng ở hai góc. Bạn em nói "hai dây chia đôi trọng lượng nên mỗi dây chịu một nửa", đúng khi nào?'},
  charges: {engine: 'PHYSICS', title: 'Hai điện tích vừa vẽ', scene: borrow('PHYS_ELECTRIC_FIELD'), as: 'PHYS_ELECTRIC_FIELD', ask: 'Trước khi dời điện tích: em đoán lực đổi bao nhiêu lần khi khoảng cách giảm một nửa? Sau khi thử: ghi hai số đọc được. Bạn em nói "đường sức có thể cắt nhau", hãy phản biện bằng hình.'},
  orbit: {engine: 'PHYSICS', title: 'Chuyển động tròn vừa vẽ', scene: borrow('PHYS_CIRCULAR_MOTION', {mode: 'circle'}), as: 'PHYS_CIRCULAR_MOTION', ask: 'Trước khi đổi bán kính: em đoán tốc độ và gia tốc hướng tâm thay đổi thế nào? Sau khi thử: ghi số ở hai bán kính. Bạn em nói "quay đều nên không có gia tốc", hãy phản biện.'},
  electrolysis: {engine: 'CHEMISTRY', title: 'Bình điện phân vừa vẽ', scene: borrow('CHEM_ELECTROLYSIS'), as: 'CHEM_ELECTROLYSIS', ask: 'Trước khi đóng điện: em đoán chất nào xuất hiện ở mỗi điện cực? Sau khi thử: ghi khối lượng thu được ở hai cường độ dòng điện. Bạn em nói "cực âm hút ion âm", hãy phản biện.'},
  galvanic: {engine: 'CHEMISTRY', title: 'Pin điện hóa vừa vẽ', scene: galvanicScene, ask: 'Trước khi nhấc cầu muối: em đoán vôn kế thay đổi thế nào? Sau khi thử: ghi số chỉ lúc có và không có cầu muối. Bạn em nói "electron chạy qua cầu muối", hãy phản biện bằng điều em thấy.'},
  lewis: {engine: 'CHEMISTRY', title: 'Cấu trúc phân tử vừa vẽ', scene: lewisScene, ask: 'Trước khi xoay phân tử: em đoán phân tử thẳng, gấp khúc hay chóp? Sau khi xem: ghi góc liên kết và số cặp electron riêng. Bạn em nói "viết công thức thẳng hàng thì phân tử thẳng", hãy phản biện.'},
  mole: {engine: 'CHEMISTRY', title: 'Phân tử vừa vẽ', scene: moleScene, ask: 'Trước khi xoay phân tử: em đếm quanh nguyên tử trung tâm có mấy nhóm electron, và đoán hình dạng? Sau khi xem: ghi góc liên kết và số cặp electron riêng. Bạn em nói "cứ bốn nguyên tử bao quanh thì phân tử là tứ diện", số liệu của em có đồng ý không?'},
  cross: {engine: 'BIOLOGY', title: 'Sơ đồ lai vừa vẽ', scene: crossScene, ask: 'Trước khi chạy: em đoán tỉ lệ kiểu hình ở đời con? Sau khi thử: ghi số con mỗi loại khi mới có khoảng 20 con và khi đủ 200 con. Bạn em nói "tỉ lệ lí thuyết thế nào thì lần nào đếm cũng đúng như thế", số của em nói gì?'},
  linkage: {engine: 'BIOLOGY', title: 'Sơ đồ liên kết gene, hoán vị gene', scene: linkageScene, ask: 'Trước khi xem giao tử: em đoán loại giao tử nào nhiều hơn, vì sao? Sau khi thử: ghi các loại giao tử của dị hợp đều và dị hợp chéo. Bạn em nói "dị hợp hai cặp gene thì lúc nào cũng cho bốn loại giao tử bằng nhau", em phản biện thế nào?'},
  linkage3: {engine: 'BIOLOGY', title: 'Bản đồ ba gene liên kết', scene: linkage3Scene, ask: 'Trước khi đổi thẻ: em đoán trong tám loại giao tử, hai loại nào ít nhất? Sau khi thử: ghi gene bị đổi chỗ ở trao đổi chéo kép. Bạn em nói "gene viết đứng giữa trong đề thì nằm giữa trên nhiễm sắc thể", em phản biện thế nào?'},
  polygene: {engine: 'BIOLOGY', title: 'Tính trạng do nhiều cặp gene cộng gộp', scene: polygeneScene, ask: 'Trước khi gieo: em đoán có mấy bậc kiểu hình, bậc nào đông nhất? Sau khi thử: ghi bậc đông nhất và hai bậc hiếm nhất. Bạn em nói "cây dị hợp mọi cặp thì con phải cao bằng bố mẹ", hãy phản biện.'},
  pairs: {engine: 'BIOLOGY', title: 'Nhiều cặp gene phân li độc lập', scene: pairsScene, ask: 'Trước khi chạy: em đoán cặp gene nào làm số con đúng kiểu vơi đi nhiều nhất? Sau khi thử: ghi phần giữ lại ở từng cặp. Bạn em nói "bốn cặp gene thì cộng bốn phần lại", số liệu của em có đồng ý không?'},
  gamete: {engine: 'BIOLOGY', title: 'Giao tử của cơ thể và của một tế bào', scene: gameteScene, ask: 'Trước khi chạy: em đoán một tế bào sinh tinh và cả cơ thể cho mấy loại giao tử? Sau khi thử: ghi các loại em thấy ở hai trường hợp. Bạn em nói "một tế bào sinh tinh cho đủ mọi loại giao tử", em phản biện thế nào?'},
  pool: {engine: 'BIOLOGY', title: 'Quần thể qua các thế hệ', scene: poolScene, ask: 'Trước khi chạy: em đoán nhóm dị hợp và tần số allele đổi thế nào qua các thế hệ? Sau khi thử: so tự thụ phấn với giao phối ngẫu nhiên. Bạn em nói "allele lặn rồi sẽ biến mất", em cần thêm điều kiện gì mới đồng ý?'},
  poly: {engine: 'BIOLOGY', title: 'Giao tử của thể đa bội, thể ba', scene: polyScene, ask: 'Trước khi chạy: em liệt kê xem có mấy cách rút nhiễm sắc thể vào giao tử? Sau khi thử: ghi loại giao tử có nhiều cách rút nhất. Bạn em nói "có ba loại giao tử thì mỗi loại một phần ba", hãy phản biện.'},
  kids: {engine: 'BIOLOGY', title: 'Xác suất trong một gia đình nhiều con', scene: kidsScene, ask: 'Trước khi chạy: em đoán có mấy thứ tự sinh thỏa mãn đề? Sau khi thử: đếm số khung viền cam và so với cột bên dưới. Bạn em nói "con đầu bị bệnh rồi thì các con sau chắc chắn khỏe", hãy phản biện.'},
  dna: {engine: 'BIOLOGY', title: 'Gene và cặp nucleotide', scene: dnaScene, ask: 'Trước khi đổi thẻ: em đoán đột biến này làm đổi chiều dài hay đổi số liên kết hydrogen? Sau khi thử: ghi loại nucleotide tăng, loại giảm. Bạn em nói "đột biến nào cũng làm gene dài ra hoặc ngắn đi", em phản biện thế nào?'},
  double: {engine: 'BIOLOGY', title: 'Nhân đôi nhiều lần liên tiếp', scene: doubleScene, ask: 'Trước khi chạy: em đoán sau mỗi lần, số lượng tăng thêm hay gấp lên? Sau khi thử: ghi cái gì đổi, cái gì giữ nguyên. Bạn em nói "nhân đôi nhiều lần thì mạch cũ bị chia nhỏ dần rồi hết", hãy phản biện.'},
  nondis: {engine: 'BIOLOGY', title: 'Không phân li nhiễm sắc thể', scene: nondisScene, ask: 'Trước khi chạy: em đoán có mấy giao tử bị sai? Sau khi thử: so sai sót ở giảm phân I với giảm phân II. Bạn em nói "không phân li thì giao tử nào cũng thừa một chiếc", em phản biện thế nào?'},
  circulation: {engine: 'BIOLOGY', title: 'Sơ đồ tuần hoàn vừa vẽ', scene: circulationScene, ask: 'Trước khi dẫn hồng cầu đi: em đoán máu đổi màu ở đâu? Sau khi thử: ghi nơi máu nhận và nhả oxygen. Bạn em nói "động mạch nào cũng chứa máu đỏ tươi", hãy tìm một động mạch phản bác.'},
  chain: {engine: 'BIOLOGY', title: 'Chuỗi thức ăn vừa vẽ', scene: chainScene, ask: 'Trước khi bỏ một loài: em đoán loài nào tăng, loài nào giảm? Sau khi thử: ghi thay đổi của từng loài. Bạn em nói "bớt thú ăn thịt thì cây cỏ được lợi", đúng hay sai trong chuỗi này?'},
};
export const drawnId = (kind: string) => `DRAWN_${kind.toUpperCase()}`;
export const DRAWN_IDS = Object.keys(KINDS).map(drawnId);

export interface Drawn extends Found {
  /** cụm chữ cạnh hình và chữ đã đọc được */
  notes: Note[];
  /** chỉ số nét là chữ: giữ lại trên bảng */
  labels: number[];
  /** hình trước khi điền số, để điền lại khi AI đọc xong */
  raw: Fig;
}

/** điền số ghi trên hình; số chưa ghi thì suy theo tỉ lệ hình vẽ */
function fill(hit: Found, notes: Note[], reach: number): Fig {
  const signs: Record<string, 1 | -1> = {};
  const got = fillSlots(hit.slots, notes, reach, signs);
  const num = {...hit.fig.num, ...got};
  if (hit.fig.kind === 'lever') {
    const own = Object.keys(got).filter((k) => k[0] === 'd' && hit.fig.num[k] > 0);
    if (own.length) {
      // độ dài ghi trên bảng cho biết tỉ lệ thật của cả thanh
      const k = own.reduce((s, d) => s + got[d] / hit.fig.num[d], 0) / own.length;
      Object.keys(num).filter((d) => d[0] === 'd' && !(d in got)).forEach((d) => (num[d] = Number((hit.fig.num[d] * k).toPrecision(2))));
      const [l, r] = hit.fig.bar as [number, number];
      const loads = hit.fig.loads as {side: number}[];
      const need = (side: number) => Math.max(0, ...loads.map((q, i) => (q.side === side ? num[`d${i}`] : 0)));
      return {...hit.fig, num, bar: [Math.max(l * k, need(-1)), Math.max(r * k, need(1))]};
    }
  }
  if (hit.fig.kind === 'incline' && 'h' in num) {
    // cho chiều cao h: suy góc từ chiều dài, hoặc suy chiều dài từ góc
    const h = num.h;
    if ('len' in got && h < num.len) num.al = 'al' in got ? num.al : Math.round((Math.asin(h / num.len) * 1800) / Math.PI) / 10;
    else num.len = Number((h / Math.sin((num.al * Math.PI) / 180)).toPrecision(3));
    delete num.h;
  }
  // chiều mũi tên, dấu ghi trong vòng quyết định dấu của số viết cạnh
  if (hit.fig.kind === 'collide' || hit.fig.kind === 'charges' || hit.fig.kind === 'field') Object.keys(got).forEach((k) => hit.fig.num[k] < 0 && (num[k] = -Math.abs(got[k])));
  if (hit.fig.kind === 'buoy' && 'm' in num) {
    if (!('rho' in got)) num.rho = Number(((num.m / num.V) * 1e6).toPrecision(4));
    else if (!('V' in got)) num.V = Number(((num.m / num.rho) * 1e6).toPrecision(4));
    delete num.m;
  }
  // điện tích: dấu thầy cô viết rõ trong nhãn thắng dấu vẽ trong quả cầu, và lời kể nói ra
  const flip: string[] = [];
  if (hit.fig.kind === 'charges')
    Object.entries(signs).forEach(([k, s]) => {
      if (!(k in got) || k[0] !== 'q') return;
      num[k] = s * Math.abs(got[k]);
      if (hit.fig.num[k] * s < 0) flip.push(k);
    });
  const fig = flip.length ? {...hit.fig, num, flip} : {...hit.fig, num};
  return hit.refine ? hit.refine(fig, notes) : fig;
}

/**
 * Các cách hiểu hình vừa vẽ, khả dĩ nhất đứng đầu; rỗng = không phải hình Lí, Hóa, Sinh đã biết.
 * `read`: đọc một cụm nét chữ trên máy; `typed`: chữ gõ sẵn nằm cạnh hình.
 */
export function recognizeDrawn(ink: StrokeLike[], o: ReadOptions = {}): Drawn[] {
  const joined = (m: Mended, q: StrokeLike[] = m.ink) => {
    const {from} = m;
    const back = (idx: Iterable<number>) => [...idx].flatMap((i) => from[i]).sort((a, b) => a - b);
    return recognize(q, {...o, read: o.read && ((idx) => o.read!(back(idx)))}).map((h) => {
      const used = new Set(back(h.used));
      return {...h, used, labels: [...new Set(back(h.labels))].filter((i) => !used.has(i))};
    });
  };
  const whole = mend(ink);
  const cut = whole.ink.some((q, k) => q !== ink[whole.from[k][0]]);
  // đọc nguyên hình trước; nét đứt thì đọc bản đã nối; tay viết nghiêng thì đọc lại bản đã xoay thẳng; sau cùng bỏ móc đầu nét, làm mượt nét rung
  let first: Drawn[] = [];
  for (const go of [() => (cut ? joined(whole) : []), () => recognize(ink, o), () => joined(whole, level(whole.ink) ?? []), () => {
    const m = mend(ink, true);
    return m.ink.length < whole.ink.length ? joined(m) : [];
  }, () => recognize(unhook(ink), o), () => (first.length ? [] : recognize(calm(ink), o))]) {
    const hits = go();
    // bản đã nối, đã làm mượt có thể làm mất kí hiệu nhỏ của linh kiện khác: xét lại trên nét gốc
    if (hits[0]?.fig.kind === 'solenoid' && !hits[0].half) {
      const c = recognizeCircuit(ink);
      if (c && hasOthers(c)) return [];
    }
    if (hits[0]?.sure) return hits;
    if (!first.length) first = hits;
  }
  return first;
}
interface ReadOptions {
  read?: (idx: number[]) => string;
  typed?: Note[];
  subject?: Subject;
  /** nét trông như chữ viết: không tìm cuộn dây (chữ viết liền tay nhiều vòng lượn, đọc ra cuộn dây rất chắc mà sai) */
  words?: boolean;
}
function recognize(ink: StrokeLike[], o: ReadOptions): Drawn[] {
  const L = look(ink);
  if (!L || ink.length < 2) return [];
  const {subject} = o;
  // ống dây đứng trước lò xo: lõi chạm miệng ống trông như vật gắn đầu lò xo
  // lò xo đứng trước con lắc đơn: lò xo treo cũng là một nét thẳng đứng nối trần với vật
  const one = [...(subject === 'MATH' ? [] : [(q: typeof L) => thrownArc(q, subject)]), lever, incline, ...(o.words ? [] : [solenoid]), springMass, pendulum, buoyancy, pulley, bench, lens, mirror, refraction, bohr, pedigree].flatMap((f) => f(L) ?? []);
  // hệ ghép: nhận khi nó giải thích được nhiều nét hơn bộ đọc hình đơn (bộ đọc ròng rọc bỏ qua vật thứ ba treo bên dưới)
  const whole = subject === 'MATH' ? null : rigOf(L);
  let hits: Found[] = whole && (!one.length || whole.used.size > one[0].used.size || (whole.used.size === one[0].used.size && !['pulley', 'spring', 'incline', 'lever'].includes(one[0].fig.kind))) ? [whole] : one.slice(0, 1);
  // các hình đọc thêm đứng sau: không giành hình mà bộ đọc cũ đã nhận
  if (!hits.length && subject !== 'MATH')
    for (const f of [cells, field, charges, orbit, strings, pushOrHit, fall, punnett, circulation, chain, web]) {
      const h = f(L, subject);
      if (h) {
        hits = [h];
        break;
      }
    }
  if (!hits.length && subject === 'CHEMISTRY') hits = [lewis(L, subject)].filter((h): h is Found => !!h);
  if (!hits.length && subject !== 'MATH') hits = [organic(L, subject === 'CHEMISTRY')].filter((h): h is Found => !!h);
  if (!hits.length && subject !== 'MATH') hits = graphs(L);
  if (!hits.length && subject !== 'MATH') hits = [forces(L, subject) ?? manyForces(L, subject) ?? path(L) ?? lewis(L, subject)].filter((h): h is Found => !!h);
  const out = hits.map((h): Drawn => {
    const {labels} = leftover(L, h.used);
    const notes = [...(o.typed ?? []), ...notesOf(L, labels, o.read)];
    const fig = fill(h, notes, 0.55 * L.span);
    // đọc ra đủ chữ thì hết phải đoán
    return {...h, fig, sure: h.sure || fig.guess === false, notes, labels, raw: h.fig};
  });
  if (out.length < 2) return out;
  // cùng một đồ thị: chữ trên trục, rồi môn đang dạy quyết định
  const own = out.filter((h) => h.fig.q).concat(out.filter((h) => !h.fig.q && KINDS[h.fig.kind].engine === subject));
  return own.length ? own.slice(0, 1) : out.map((h) => ({...h, sure: false}));
}

/** AI đọc xong chữ trong vùng khoanh (không kèm vị trí): điền lại; null khi không có gì mới */
export function relabelDrawn(d: Drawn, text: string): Drawn | null {
  const spots = d.notes.map((n) => n.c);
  if (!spots.length) return null;
  const read = d.notes.filter((n) => n.text);
  const lines = text.split(d.fig.kind === 'chain' ? /\n|\\\\|→|\\(?:long)?rightarrow|\\to(?![a-z])|->/ : /\n|\\\\/).map((s) => s.trim()).filter(Boolean);
  // nhóm nguyên tử, chữ trên trục: ghép theo thứ tự đọc khi số cụm khớp nhau
  const notes = d.fig.mol || d.refine ? (lines.length === spots.length ? notesByOrder(lines, spots) : null) : notesFromText(text, spots, d.slots);
  if (!notes?.length) return null;
  const merged = [...notes, ...read.filter((n) => !notes.some((m) => m.c === n.c))];
  const span = Math.max(...d.tidy.flat().map((p) => p.x)) - Math.min(...d.tidy.flat().map((p) => p.x));
  const fig = fill({...d, fig: d.raw}, merged, Math.max(span, 200));
  return JSON.stringify(fig) === JSON.stringify(d.fig) ? null : {...d, fig, notes: merged};
}
const notesByOrder = (lines: string[], spots: Pt[]): Note[] => {
  const order = [...spots].sort((a, b) => (Math.abs(a.y - b.y) > 24 ? a.y - b.y : a.x - b.x));
  return lines.map((text, i) => ({c: order[i], text}));
};

/** mô tả ngắn cho trợ giảng AI */
const describe = (f: Fig) => {
  const nums = Object.entries(f.num).map(([k, v]) => `${k} = ${v}`).join(', ');
  return `${KINDS[f.kind].title}${nums ? ` (${nums})` : ''}`;
};
export function makeDrawnBlueprint(fig: Fig): SimulationBlueprint {
  const k = KINDS[fig.kind];
  return {
    engine: k.engine, templateId: drawnId(fig.kind), recognizedLatex: `\\text{${k.title}}`, ocrAlternatives: [], parameters: [],
    meta: {preset: 'SCENE_LAB', drawn: fig, mo_ta: describe(fig)}, socraticQuestion: k.ask, curriculumLevel: 'THPT_STANDARD',
  } as unknown as SimulationBlueprint;
}
export const drawnScene = (fig: Fig): SceneData => {
  const scene = KINDS[fig.kind].scene(fig);
  const flip = fig.flip as string[] | undefined;
  const tell = scene.tell;
  if (!flip || !tell) return scene;
  const who = flip.map((k) => k.replace(/\d/, (d) => '₀₁₂₃₄₅₆₇₈₉'[Number(d)])).join(', ');
  return {...scene, tell: (...a) => `${tell(...a)} Dấu của ${who} lấy theo nhãn ghi bên cạnh, khác dấu vẽ trong quả cầu.`};
};
