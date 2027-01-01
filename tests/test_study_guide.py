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
const [buck, loop, pwm, grid] = stages;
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

    def test_entry_and_cache(self):
        html = (ROOT / 'index.html').read_text(encoding='utf-8')
        sw = (ROOT / 'sw.js').read_text(encoding='utf-8')
        self.assertLess(html.index('id="backToTop"'), html.index('scripts/project-radar.js'))
        self.assertLess(html.index('scripts/study.js'), html.index('scripts/project-radar.js'))
        self.assertTrue((ROOT / 'examples/buck_ccm.m').is_file())
        for asset in ('scripts/study.js', 'assets/study.css', 'examples/buck_ccm.m',
                      'scripts/project-radar.js', 'pwa.js'):
            path = html[html.index('./' + asset):].split('"', 1)[0]
            self.assertIn(path, sw)
        self.assertIn('power-radar-shell-', sw)
        self.assertNotIn('id="highlights"', html)
