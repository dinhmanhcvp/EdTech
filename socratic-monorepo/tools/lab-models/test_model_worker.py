"""Vòng dựng (không cần AI, Blender, vitest): bản sửa theo ảnh mà hỏng thì nộp bản đã đạt; đạt thì nộp bản sửa."""
import io
import urllib.error

import pytest

import model_worker as w


def play(monkeypatch, tmp_path, good_after_photo):
    log = []

    def call(server, path, body=None, timeout=0):
        log.append((path.rsplit('/', 1)[-1], body))
        kind = path.rsplit('/', 1)[-1]
        drafts = sum(1 for k, _ in log if k == 'draft')
        return {'plan': {'family': 'CURVE_LAB', 'near': ['A']}, 'draft': {'spec': {'n': drafts}}, 'critique': {'issues': ['chữ đè chữ']}}.get(kind, {})

    def gate(data, work):
        if 'n' not in data:
            return {'errors': [], 'near': ['{"id":"A"}']}
        # bản 1 hỏng, bản 2 đạt; các bản sau là sửa theo ảnh
        return {'errors': [] if data['n'] == 2 or (data['n'] > 2 and good_after_photo) else ['sai']}

    shot = tmp_path / 'a.png'
    shot.write_bytes(b'x')
    monkeypatch.setattr(w, 'call', call)
    monkeypatch.setattr(w, 'gate', gate)
    monkeypatch.setattr(w, 'photos', lambda work, tag: [shot])
    w.run('', {'id': 'j', 'keyword': 'k'}, tmp_path)
    return log


def test_ban_dat_khong_bi_mat_khi_sua_theo_anh_hong(monkeypatch, tmp_path):
    log = play(monkeypatch, tmp_path, False)
    assert log[-1] == ('finish', {'glb': '', 'spec': {'n': 2}})
    assert log[1] == ('draft', {'plan': {'family': 'CURVE_LAB', 'near': ['A']}, 'near': ['{"id":"A"}']})


def test_ban_sua_theo_anh_dat_thi_nop_ban_do(monkeypatch, tmp_path):
    log = play(monkeypatch, tmp_path, True)
    assert log[-1] == ('finish', {'glb': '', 'spec': {'n': 3}})
    assert ('draft', {'errors': ['Nhìn ảnh chụp: chữ đè chữ']}) in log


def test_chi_canh_3d_hong_thi_van_nop_ban_2d(monkeypatch, tmp_path):
    sent = []

    def call(server, path, body=None, timeout=0):
        kind = path.rsplit('/', 1)[-1]
        sent.append((kind, body))
        return {'plan': {'family': 'SCENE_LAB', 'near': []}, 'draft': {'spec': {'id': 'a', 'build': {}}}, 'critique': {'issues': ['nhãn mờ']}}.get(kind, {})

    monkeypatch.setattr(w, 'call', call)
    monkeypatch.setattr(w, 'gate', lambda data, work: {'errors': []})
    monkeypatch.setattr(w, 'build', lambda *a: (['chi tiết lơ lửng'], None, None))
    monkeypatch.setattr(w, 'photos', lambda work, tag: [shot])
    shot = tmp_path / 'a.png'
    shot.write_bytes(b'x')
    w.run('', {'id': 'j', 'keyword': 'k'}, tmp_path)
    assert sent[-1] == ('finish', {'glb': '', 'spec': {'id': 'a', 'build': {}, 'only2d': True}})  # bản sửa theo ảnh cũng giữ 2D


def test_ai_qua_tai_thi_thu_lai_dung_buoc_do_con_het_luot_thi_thoi(monkeypatch):
    replies = []

    def call(server, path, body=None):
        got = replies.pop(0)
        if isinstance(got, str):
            raise urllib.error.HTTPError('', 502, '', {}, io.BytesIO(got.encode()))
        return got

    slept = []
    monkeypatch.setattr(w, 'call', call)
    monkeypatch.setattr(w.time, 'sleep', slept.append)
    replies[:] = ['503 quá tải', {'spec': 1}]
    assert w.ask('', '/draft') == {'spec': 1} and slept == [60]
    replies[:] = ['hết lượt gọi AI cho việc này', {'spec': 1}]
    with pytest.raises(urllib.error.HTTPError) as e:
        w.ask('', '/draft')
    assert 'hết lượt gọi' in e.value.read().decode() and len(slept) == 1


def test_viec_sua_bo_qua_kiem_trung_ten_va_chon_ho(monkeypatch, tmp_path):
    log = []

    def call(server, path, body=None, timeout=0):
        kind = path.rsplit('/', 1)[-1]
        log.append((kind, body))
        return {'draft': {'spec': {'n': 1}}, 'critique': {'issues': []}}.get(kind, {})

    monkeypatch.setattr(w, 'call', call)
    monkeypatch.setattr(w, 'gate', lambda data, work: {'errors': []} if 'n' in data else pytest.fail('không được kiểm tên'))
    monkeypatch.setattr(w, 'photos', lambda work, tag: [])
    w.run('', {'id': 'j', 'keyword': 'k', 'baseId': 'm', 'baseVersion': 1, 'say': 's'}, tmp_path)
    assert [k for k, _ in log] == ['draft', 'finish']
    assert log[0][1] == {'plan': None, 'near': []}


def test_het_viec_thi_xin_viec_tu_sua(monkeypatch):
    replies = {'claim': [{'job': None}, {'job': {'id': 'a'}}], 'improve': [{'job': {'id': 'a'}}]}
    monkeypatch.setattr(w, 'call', lambda server, path, body=None: replies[path.rsplit('/', 1)[-1]].pop(0))
    assert w.next_job('') == {'id': 'a'}
