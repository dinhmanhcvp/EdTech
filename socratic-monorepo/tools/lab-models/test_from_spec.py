"""Kiểm ranh giới tin cậy của from_spec (không cần Blender): `python -m pytest tools/lab-models/test_from_spec.py`."""
import json
from pathlib import Path

from from_spec import PARTS, catalogue, floating, off_model, nudge, validate, where

SPEC = Path(__file__).parents[2] / 'apps/teacher-board/src/utils/userModels/mayEpThuyLuc.json'


def one(**op):
    return {'id': 'x', 'build': {'assemblies': [{'name': 'A', 'ops': [{'op': 'box', 'mat': 'iron', 'size': [1, 1, 1], **op}]}]}}


def test_pilot_recipe_is_valid():
    assert validate(json.loads(SPEC.read_text(encoding='utf-8'))) == []


def test_rejects_anything_outside_the_palette_and_limits():
    assert validate(one()) == []
    for bad in (one(op='exec'), one(mat='neon'), one(size=[1, 1, 999]), one(size=[1, 1, float('nan')]),
                one(repeat={'n': 10**6, 'step': [0, 0, 0]}), {**one(), 'id': '../../etc'}):
        assert validate(bad), bad
    many = one(repeat={'n': 100, 'step': [0.1, 0, 0]})
    many['build']['assemblies'][0]['ops'] *= 9
    assert any('quá nhiều' in e for e in validate(many))


def test_floating():
    base = ('Base', [0, 0, 0], [1, 1, 0.2])
    cup = ('Cup', [0.2, 0.2, 0.2], [0.4, 0.4, 0.6])
    ruler = ('Ruler', [0.5, 0.5, 1.0], [0.6, 0.6, 2.0])
    assert floating([ruler, cup, base]) == [ruler]


def test_borrowed_parts_exist_and_nothing_else_can_be_loaded():
    assert len(catalogue()) == sum(len(p) for p in PARTS.values())  # mọi tên trong bảng có thật trong GLB
    part = {'op': 'part', 'part': 'chem-parts/Beaker', 'scale': 0.8}
    spec = {'id': 'x', 'build': {'assemblies': [{'name': 'A', 'ops': [part]}]}}
    assert validate(spec) == []
    for bad in ({'part': '../../secret/Beaker'}, {'part': 'chem-parts/None'}, {'part': 7}, {'scale': 50}):
        assert validate({'id': 'x', 'build': {'assemblies': [{'name': 'A', 'ops': [{**part, **bad}]}]}}), bad


def test_noi_ro_cum_lo_lung_o_dau_va_vat_cam_ngoai_vat():
    boxes = [('Base', [-1, -1, 0], [1, 1, 0.2]), ('Arm', [0, -0.5, 3], [2, 0, 3.4])]  # trục Blender: z lên
    assert where(floating(boxes)) == {'Arm': [[0, 3, 0], [2, 3.4, 0.5]]}
    assert nudge(boxes, floating(boxes)) == {'Arm': [0, -2.8, 0]}
    assert nudge([('Base', [0, 0, 0], [1, 1, 1]), ('Dial', [0, -0.6, 0], [1, -0.3, 1])], [('Dial', [0, -0.6, 0], [1, -0.3, 1])]) == {'Dial': [0, 0, -0.3]}
    assert off_model(boxes, [[1, 3.2, 0.2], [1, 1.5, 0]]) == [1]
