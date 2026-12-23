import {describe, expect, it} from 'vitest';
import {labReducer, newLab} from '../utils/lab/chem/engine';
import {RULES} from '../utils/lab/chem/rules';
import {SPECIES} from '../utils/lab/chem/species';

const mix = (steps: [string, number][], heat = false, seconds = 120) => {
  let s = newLab();
  for (const [sub, amount] of steps) s = labReducer(s, {type: 'add', v: 0, sub, amount} as never);
  if (heat) for (let i = 0; i < 4; i++) s = labReducer(s, {type: 'heat', v: 0} as never);
  s = labReducer(s, {type: 'wait', seconds} as never);
  return s.vessels[0];
};

describe('phản ứng phổ thông giữa các chất trên kệ', () => {
  it('mã luật không trùng, chất nào cũng có trong bảng loài', () => {
    const ids = RULES.map((r) => r.id);
    expect(ids.filter((x, i) => ids.indexOf(x) !== i)).toEqual([]);
    for (const r of RULES) for (const s of [...Object.keys(r.reactants), ...Object.keys(r.products), ...(r.catalysts ?? []), ...(r.absent ?? [])]) expect(SPECIES[s], `${r.id}: ${s}`).toBeDefined();
  });

  it.each<[string, [string, number][], boolean]>([
    ['fe3-cu', [['fecl3', 5], ['cu', 0.2]], false],
    ['fe3-fe', [['fecl3', 5], ['fe', 0.2]], false],
    ['al-oh', [['naoh', 5], ['al', 0.1]], false],
    ['zn-oh', [['naoh10', 5], ['zn', 0.2]], false],
    ['fe3-i', [['fecl3', 1], ['ki', 2]], false],
    ['fe2-cl2', [['feso4', 2], ['cl2w', 2]], false],
    ['i2-thio', [['i2w', 1], ['na2s2o3_010', 2]], false],
    ['glucose-tollens', [['agno3', 1], ['nh3', 2], ['glucose', 1]], true],
    ['glucose-br2', [['br2w', 1], ['glucose', 2]], false],
    ['zn-nh3-ex', [['znso4', 0.5], ['nh3', 5]], false],
    ['agcl-nh3', [['agno3', 0.5], ['nacl', 1], ['nh3', 5]], false],
    ['fe3-co3', [['fecl3', 2], ['na2co3', 2]], false],
    ['p:Ag+S', [['agno3', 1], ['na2s', 1]], false],
    ['mno4-h2o2', [['kmno4', 1], ['h2so4', 1], ['h2o2', 1]], false],
    ['cuoh2-heat', [['cuso4', 1], ['naoh', 2]], true],
    ['phenolate-h', [['phenol', 1], ['naoh', 3], ['hcl', 5]], false],
    ['sucrose-hydro', [['saccharose', 2], ['h2so4', 1]], true],
    ['mg-hno3', [['hno3', 3], ['mg', 0.05]], false],
    ['lime:Cu2+', [['cuso4', 1], ['limewater', 2]], false],
  ])('%s xảy ra', (id, steps, heat) => {
    expect(mix(steps, heat).fired).toContain(id);
  });

  it('HNO₃ loãng không cho H₂; AgI không tan trong NH₃; saccharose không tráng bạc', () => {
    expect(mix([['hno3', 3], ['zn', 0.2]]).fired).not.toContain('ma:Zn+H');
    expect(mix([['agno3', 0.5], ['ki', 1], ['nh3', 5]]).moles.AgI).toBeGreaterThan(0);
    expect(mix([['agno3', 1], ['nh3', 2], ['saccharose', 1]], true).moles['Ag-mirror'] ?? 0).toBe(0);
  });
});
