/** Tên Hóa học hiện ra màn hình theo CT 2018 (acid, sodium, cathode…); tên cũ chỉ còn ở chỗ nhận chữ gõ, chữ nói. */
import {readdirSync, readFileSync} from 'node:fs';
import {join, relative} from 'node:path';
import {describe, expect, it} from 'vitest';
import {matchInstantStemBlueprint} from '../components/canvas/SmartboardCanvas';
import {matchChemEquation} from '../utils/chemBalanceBlueprint';
import {catalog} from '../utils/chemReact/complete';
import {GROUPS} from '../utils/chemReact/names';
import {propertyCard} from '../utils/chemReact/properties';
import {SUBSTANCES, showName} from '../utils/chemReact/substances';

const OLD =
  /(?<![\p{L}\d_])(?:[Aa]xit|AXIT|[Bb]azơ|BAZƠ|[Oo]xit|[Pp]eoxit|[Hh]iđro\p{L}*|[Hh]iđrat|[Nn]atri|[Kk]ali|[Ll]iti|[Aa]moni|[Mm]agie|[Cc]anxi|[Bb]ari|[Cc]rom|[Mm]angan|[Nn]iken|[Cc]lo|[Bb]rom|[Ii]ot|[Ff]lo|[Nn]itơ|[Cc]acbon\p{L}*|[Pp]hotpho\p{L}*|[Cc]atot|[Aa]not|[Cc]atôt|[Aa]nôt|\p{L}*(?:clorua|bromua|iotua|florua|sunfat|sunfit|sunfua|cacbonat|photphat|cromat|axetat|clorat)|[Nn]itrat|[Nn]itrit|[Ee]ste|[Aa]ncol|\p{L}*anđehit|[Xx]eton|[Aa]nken|[Aa]nkan|[Aa]nkin|[Mm]etan|[Ee]tilen|[Ee]tylen|[Aa]xetilen|[Bb]enzen|[Pp]olime|\p{L}*peptit|[Gg]lixerol|\p{L}+ozơ|[Ee]nzim|[Aa]moniac|[Pp]henolphtalein|[Oo]xi(?!\s*[-–]?\s*(?:h[óo][aá]|hoá|già|HÓA))|khí oxy)(?![\p{L}\d_])/gu;
const REGEX = /(?<=[\s(,:=!&|?[])\/(?![/* ])(?:\\.|\[(?:\\.|[^\]\\\n])*\]|[^/\\\n[])+\/[gimsuyv]*(?=[\s).,;:\]}]|$)/gm;
/** nơi nhận tên cũ người dùng viết, nói; `flo` trong mathExpr là tên biến */
const INPUT = ['utils/chemReact/names.ts', 'utils/chemReact/substances.ts', 'utils/viKeywords.ts', 'utils/voice/benchScore.ts', 'utils/voice/geoNames.ts', 'utils/mathExpr.ts', 'utils/problem/chemText.ts'];

const src = (d: string): string[] => readdirSync(d, {withFileTypes: true}).flatMap((e) => (e.name === '__tests__' ? [] : e.isDirectory() ? src(join(d, e.name)) : /\.tsx?$/.test(e.name) ? [join(d, e.name)] : []));

describe('tên Hóa học theo CT 2018', () => {
  it('mã nguồn hai ứng dụng không còn tên cũ ở chữ hiện ra', () => {
    const bad: string[] = [];
    for (const root of [join(__dirname, '..'), join(__dirname, '../../../student-app/src')])
      for (const f of src(root)) {
        const at = relative(root, f).replace(/\\/g, '/');
        if (INPUT.includes(at)) continue;
        readFileSync(f, 'utf8').split('\n').forEach((l, i) => {
          if (/^\s*push\('|SKIP_ALIAS/.test(l)) return; // complete.ts: khóa nhận chữ
          const hit = l.replace(REGEX, '').match(OLD);
          if (hit) bad.push(`${at}:${i + 1} ${hit.join(', ')}`);
        });
      }
    expect(bad).toEqual([]);
  });

  it('thẻ chất, nhãn chai, lựa chọn hỏi lại đều là tên mới; kim loại quen thuộc vẫn gọi tên Việt', () => {
    const shown = [...SUBSTANCES.flatMap((s) => [s.name, s.viName ?? '', showName(s.formula), s.cls, JSON.stringify(propertyCard(s))]), ...Object.values(GROUPS).flat(2), ...catalog().map((e) => `${e.kind} ${e.obs}`)];
    expect(shown.flatMap((t) => t.match(OLD) ?? [])).toEqual([]);
    expect(['NaCl', 'Na', 'Fe', 'H2O', 'HCl', 'CuSO4', 'KMnO4'].map(showName)).toEqual(['sodium chloride', 'sodium', 'sắt', 'nước', 'hydrochloric acid', 'copper(II) sulfate', 'potassium permanganate']);
    expect(propertyCard(SUBSTANCES.find((s) => s.formula === 'KMnO4')!).title).toBe('potassium permanganate (thuốc tím)');
  });

  it.each([
    ['cho sắt tác dụng với axit clohiđric', 'cho sắt tác dụng với hydrochloric acid'],
    ['natri hiđroxit + axit axetic', 'sodium hydroxide + acetic acid'],
    ['đồng sunfat + natri hiđroxit', 'copper(II) sulfate + sodium hydroxide'],
    ['đồng sunfat + natri hiđroxit', 'copper sulfate + sodium hydroxide'],
    ['etilen + nước brom', 'ethylene + nước bromine'],
    ['khí hiđro + khí clo', 'khí hydrogen + khí chlorine'],
    ['glucozơ tráng bạc', 'glucose tráng bạc'],
    ['ancol etylic + natri', 'ethyl alcohol + sodium'],
  ])('gõ tên cũ "%s" và tên mới "%s" ra cùng một phản ứng', (cu, moi) => {
    const r = [cu, moi].map((q) => matchChemEquation(q)?.meta.reaction);
    expect(r[0]).toBeTruthy();
    expect([r[1]?.left, r[1]?.right]).toEqual([r[0]!.left, r[0]!.right]);
  });

  it.each(['acid + NaOH', 'HCl + base', 'iron chloride + NaOH', 'alcohol + Na'])('tên nhóm "%s" thì hỏi lại', (q) => {
    expect(matchChemEquation(q)!.meta.choose!.options.length).toBeGreaterThan(1);
  });

  it.each([
    ['sản xuất amoniac', 'sản xuất ammonia'],
    ['sản xuất axit sunfuric', 'sản xuất sulfuric acid'],
    ['nước clo và muối bromide', 'nước chlorine và muối bromide'],
    ['phản ứng cộng vào anken', 'phản ứng cộng vào alkene'],
    ['khử oxit kim loại', 'khử oxide kim loại'],
    ['bơm natri kali', 'bơm sodium potassium'],
    ['phản ứng este hóa', 'phản ứng ester hóa'],
  ])('gõ "%s" hay "%s" đều mở cùng một mô hình', (cu, moi) => {
    const id = (q: string) => matchInstantStemBlueprint(q)?.templateId;
    expect(id(cu)).toBeTruthy();
    expect(id(moi)).toBe(id(cu));
  });
});
