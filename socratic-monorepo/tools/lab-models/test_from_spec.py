"""Kiểm ranh giới tin cậy của from_spec (không cần Blender): `python -m pytest tools/lab-models/test_from_spec.py`."""
import json
from pathlib import Path

from from_spec import floating, validate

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
    assert floating([ruler, cup, base]) == ['Ruler']
