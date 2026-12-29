/** Lời giảng, lời quản lớp nói khi đang mở mô hình hay hình vẽ: bảng phải đứng yên. */
import {act, cleanup, render} from '@testing-library/react';
import {beforeAll, describe, expect, it} from 'vitest';
import {preloadEngines} from '../engines/lazyEngines';
import {liveFind, liveState} from '../utils/liveModel';
import {trialBlueprint} from '../utils/trialModel';
import {geoSpeech} from '../utils/voice/geoSpeech';
import {clearVoicePending, voiceOrders} from '../utils/voice/modelVoice';
import {board, Harness} from './voiceBoard.harness';

const SAID = `các em mở sách giáo khoa trang 45
bạn Nam lên bảng làm bài 3
cả lớp trật tự nào
tổ một làm câu a, tổ hai làm câu b
hôm nay chúng ta học bài 25
còn 10 phút nữa là hết giờ
các em có 5 phút để làm bài
bạn nào làm xong rồi thì giơ tay
nói to lên cho cả lớp nghe
hai bạn cuối lớp nói nhỏ lại
lớp mình ồn quá
bài này hơi khó
bài này dài quá
câu này dễ lắm
tối về nhà làm bài 5 và bài 6
cô cho các em 3 điểm cộng
điểm cao nhất lớp là 9 phẩy 5
các em nhìn lên bảng
các em quan sát thật kĩ
chúng ta sang phần tiếp theo
ghi vào vở cho cô
vật nặng rơi nhanh hơn vật nhẹ là sai
góc nghiêng càng lớn thì vật trượt càng nhanh
khối lượng có ảnh hưởng tới gia tốc không
nếu tăng khối lượng lên 5 kg thì sao
vì sao khi giảm ma sát vật chạy nhanh hơn
nhiệt độ cao thì phản ứng xảy ra nhanh
hiệu điện thế 12 vôn thì dòng điện bằng bao nhiêu
điện trở phụ thuộc vào chiều dài dây dẫn
chu kì phụ thuộc vào chiều dài dây
gia tốc rơi tự do ở mặt đất khoảng 9,8
nước sôi ở 100 độ C
vận tốc ánh sáng là 300000 km trên giây
người lớn nặng khoảng 60 ki lô gam
ở độ cao 10 mét vật có thế năng lớn nhất
bạn Lan nói 30 độ là đúng rồi
đáp án của bạn là 20 mét trên giây
kết quả là 5 niu tơn
tại sao lại là 45 độ
em nào nhắc lại công thức tính lực ma sát
bây giờ cô sẽ cho vật chạy
vật đang chạy chậm dần đều
xe chạy từ A đến B mất 2 giờ
các bạn chạy lên đây
cho bạn Hoa nói
cho cả lớp xem lại
thả lỏng người ra nào
đứng lên các em
các em ngồi xuống
nghỉ giải lao 5 phút
trời hôm nay nóng quá
phòng này tối quá
bật quạt lên đi em
tắt điện đi em
đóng cửa lại giúp cô
tăng ca làm gì cho mệt
học kì này có 18 tuần
năm 1687 Newton công bố định luật
trong thí nghiệm này ta dùng hai điện trở
hai điện trở mắc song song thì điện trở tương đương nhỏ hơn
thấu kính phân kì cho ảnh ảo nhỏ hơn vật
thấu kính hội tụ dùng làm kính lúp
nồng độ càng đặc thì phản ứng càng nhanh
biên độ là độ lệch lớn nhất
tần số là số dao động trong một giây
em hãy so sánh hai trường hợp
hôm trước mình học đến đâu rồi
ai còn thắc mắc gì không
đúng rồi giỏi lắm
sai rồi em tính lại đi
không phải đâu em
à thế à
rồi xong
được rồi
cảm ơn các em
chào các em`.split('\n');
const MODELS = ['PHYS_INCLINED', 'PHYS_FREE_FALL', 'PHYS_PROJECTILE', 'PHYS_OPTICS_LENS', 'PHYS_DC_CIRCUIT', 'PHYS_PENDULUM', 'CHEM_REACTION_LAB', 'PHYS_SHM', 'PHYS_TWO_MOVERS', 'PHYS_RLC_PHASOR'];

beforeAll(async () => void (await preloadEngines()));
describe('lời giảng không động vào mô hình', () => {
  it.each(MODELS)('%s', async (id) => {
    cleanup();
    render(<Harness />);
    await act(async () => board.open(trialBlueprint(id)));
    await act(async () => void (await new Promise((r) => setTimeout(r, 50))));
    const st = liveState();
    expect(st).toBeTruthy();
    const wrong = SAID.flatMap((t) => {
      clearVoicePending();
      const last = st!.controls.find((c) => c.kind === 'number');
      const o = voiceOrders(t, st, liveFind, last ? [{do: 'set', key: last.key, value: Number(last.value), by: 1}] : []);
      return o ? [`${t} → ${JSON.stringify(o)}`] : [];
    });
    expect(wrong).toEqual([]);
  }, 30000);
});
it('lời giảng không động vào hình vẽ', () => {
  const base = geoSpeech('vẽ tam giác ABC', null)!.scene;
  const wrong = SAID.flatMap((t) => {
    const h = geoSpeech(t, base);
    return h && (h.fresh || h.done.length || h.act) ? [`${t} → ${h.done} ${JSON.stringify(h.act)}`] : [];
  });
  expect(wrong).toEqual([]);
});
