"""Study guide rules and the production markup entry point."""
import subprocess
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


class StudyTest(unittest.TestCase):
    def test_study_rules(self):
        subprocess.run(["node", "-e", r"""
const assert = require('node:assert/strict');
const {fit, stages, day, link} = require('./scripts/study.js');
const [buck, loop, pwm, loss, llc, grid] = stages;
assert.equal(fit({full_name:'a/llc-converter'},llc).rank,10);
assert.equal(fit({full_name:'a/buck-inductor'},loss).rank,10);
const generic = {full_name:'other/tool', stars:100000, language:'MATLAB'};
const example = {...generic, full_name:'a/buck-converter'};
const lab = {full_name:'mohammadrezwankhan/matlab-simulink-energy-lab'};
assert.equal(fit(generic,buck).rank,0);
assert(fit(lab,buck).rank > fit(example,buck).rank);
assert(fit(example,buck).rank > fit({...example,language:'C'},buck).rank);
assert.equal(fit(example,grid).rank,0);
assert.equal(fit(lab,loop,'ignore').rank,-1);
assert.equal(fit({...lab,archived:true},pwm).rank,-1);
assert.match(fit(lab,buck).url,/converter-simulink-model$/);
assert.match(fit(lab,loop).url,/closed-loop/);
assert.match(fit(lab,pwm).url,/switching/);
assert.equal(day(-1,Date.parse('2026-12-31T16:00:00Z')),'2026-12-31');
assert.equal(day(0,Date.parse('2026-12-31T16:00:00Z')),'2027-01-01');
assert.equal(link('javascript:void(0)'),'#');
assert.equal(link('https://example.org/'),'https://example.org/');
"""], cwd=ROOT, check=True)

    def test_lab_content_and_exports(self):
        subprocess.run(["node", "-e", r"""
const assert = require('node:assert/strict');
const fs = require('node:fs');
const Study = require('./scripts/study.js');
const Lab = require('./scripts/lab.js');
const sw = fs.readFileSync('sw.js','utf8');
assert.deepEqual(Study.stages.map(s=>s.id),Object.keys(Lab.work));
for (const s of Study.stages) {
  const [keys,file] = Lab.work[s.id];
  assert.equal(s.steps.length,3);
  assert(keys.length>=3);
  assert(fs.existsSync('./examples/'+file));
  assert(sw.includes('./examples/'+file));
  const ris=Lab.ris(s.id);
  for(const key of keys){
    const url=Lab.library[key][3];
    assert.equal(new URL(url).protocol,'https:');
    assert(ris.includes('UR  - '+url));
  }
  assert.equal(ris.match(/^TY  - /gm).length,ris.match(/^ER  - /gm).length);
}
for(const spec of Lab.specs){
  assert.equal(Lab.judge(spec,''),'待填');
  for (const invalid of ['-1','NaN','0x14','1e100','12m','Infinity']){
    assert.equal(Lab.judge(spec,invalid),'检查输入');
  }
  assert.equal(Lab.judge(spec,spec[3]),'达标');
  assert.equal(Lab.judge(spec,spec[3]+(spec[0]==='eta'?-0.1:0.1)),'超限');
}
assert.equal(Lab.judge(Lab.specs[4],101),'检查输入');
const report=Lab.report(Study.stages,{grid0:true},{grid:'grid-test',mit:'mit-test'},{dc:0.44});
assert(report.includes('grid-test') && report.includes('mit-test'));
assert(report.includes('0.44 V | 超限'));
assert.equal(report.split('- [x] ').length,2);
"""],cwd=ROOT,check=True)

    def test_lab_ui_flow(self):
        subprocess.run(["node", "tests/lab_flow.cjs"], cwd=ROOT, check=True)

    def test_entry_and_cache(self):
        html = (ROOT / 'index.html').read_text(encoding='utf-8')
        sw = (ROOT / 'sw.js').read_text(encoding='utf-8')
        self.assertLess(html.index('id="backToTop"'), html.index('scripts/project-radar.js'))
        self.assertLess(html.index('scripts/study.js'), html.index('scripts/project-radar.js'))
        self.assertTrue((ROOT / 'examples/buck_ccm.m').is_file())
        for asset in ('scripts/study.js', 'scripts/lab.js', 'assets/study.css', 'examples/buck_ccm.m',
                      'scripts/project-radar.js', 'pwa.js'):
            path = html[html.index('./' + asset):].split('"', 1)[0]
            self.assertIn(path, sw)
        self.assertIn('power-radar-shell-', sw)
        self.assertNotIn('id="highlights"', html)
