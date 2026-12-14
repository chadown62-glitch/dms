"""Deliberately break safety-relevant rules in temporary copies; require suite to reject each."""
from pathlib import Path
from tempfile import TemporaryDirectory
import subprocess, shutil, re
root=Path(__file__).resolve().parents[1]
source=(root/'src/core.js').read_text()
mutants=[('merge gaze labels',"o==='glance'?'away':o","o"),('discard warning on fault',"this.last=t;this.prev='unknown';this.run=0;this.recovery=0;","this.last=t;this.prev='unknown';this.run=0;this.recovery=0;this.latched=null;"),('discard rolling history on fault',"this.last=t;this.prev='unknown';this.run=0;this.recovery=0;","this.last=t;this.prev='unknown';this.run=0;this.recovery=0;this.intervals=[];"),('allow too-long frame gap','dt>c.maxGapMs','dt>c.maxGapMs*10'),('early warning','this.run>=limits.warningMs','this.run>=limits.warningMs-100'),('late escalation','this.run>=limits.criticalMs','this.run>limits.criticalMs'),('disable cumulative detection','cumulative>=limits.cumulativeLimitMs','cumulative>=limits.cumulativeLimitMs*10'),('instant recovery','this.recovery>=c.recoveryMs','this.recovery>=0'),('accept impossible open ratio','f.openA<=.65','f.openA<=100'),('ignore calibration outliers','v[v.length-1]-v[0]>.07','v[Math.floor(v.length*.9)]-v[Math.floor(v.length*.1)]>.07'),('miscount rolling window','Math.max(a,t-this.cfg.windowMs)','a'),('disable eye closure rule','this.run>=c.closureMs','this.run>=c.closureMs*10')]
mutants += [('ignore speed','const v=sample.kmh;let factor=.5;','const v=50;let factor=.5;'),('relax on deceleration','Math.min(this.episodeFactor??this.speed.factor,this.speed.factor)','this.speed.factor'),('lenient missing speed',"status:'UNAVAILABLE',factor:.5","status:'UNAVAILABLE',factor:1.5"),('accept stale speed','t-sample.atMs<=500','t-sample.atMs<=5000'),('ignore historical speed in window','Math.min(m,i[2])','m'),('disable adaptive warning','this.run>=limits.warningMs','this.run>=c.warningMs')]
# Exercise R13 independently, including non-warning limits.
mutants += [
    ('ignore adaptive potential limit', 'Math.round(c.potentialMs*f)', 'Math.round(c.potentialMs)'),
    ('ignore adaptive critical limit', 'Math.round(c.criticalMs*f)', 'Math.round(c.criticalMs)'),
    ('ignore adaptive cumulative limit', 'Math.round(c.cumulativeMs*windowFactor)', 'Math.round(c.cumulativeMs)'),
]

def run_suite(tmp):
    command = ['node', '--test', '--test-reporter=tap',
               str(tmp/'tests/core.test.cjs'), str(tmp/'tests/speed.test.cjs')]
    result = subprocess.run(command, capture_output=True, text=True, timeout=120)
    counts = {}
    for key in ('tests', 'pass', 'fail', 'cancelled', 'skipped', 'todo'):
        matches = re.findall(r'^# '+key+r' (\d+)$', result.stdout, re.MULTILINE)
        assert len(matches) == 1, (key, result.stdout, result.stderr)
        counts[key] = int(matches[0])
    assert counts['tests'] > 0, counts
    assert counts['cancelled'] == counts['skipped'] == counts['todo'] == 0, counts
    assert counts['pass'] + counts['fail'] == counts['tests'], counts
    assert result.returncode == (1 if counts['fail'] else 0), (result.stdout, result.stderr)
    return result, counts

with TemporaryDirectory() as d:
    tmp = Path(d)
    (tmp/'src').mkdir()
    (tmp/'tests').mkdir()
    for test_file in ('core.test.cjs', 'speed.test.cjs'):
        shutil.copy(root/'tests'/test_file, tmp/'tests'/test_file)
    (tmp/'src/core.js').write_text(source)
    baseline, expected = run_suite(tmp)
    assert expected['fail'] == 0, (baseline.stdout, baseline.stderr)
    print(f"Baseline: {expected['tests']} tests passed")
    killed = 0
    for name, a, b in mutants:
        assert source.count(a) == 1, (name, source.count(a))
        (tmp/'src/core.js').write_text(source.replace(a, b, 1))
        r, counts = run_suite(tmp)
        assert counts['tests'] == expected['tests'], (name, counts, expected)
        failures = [line for line in r.stdout.splitlines() if line.startswith('not ok ')]
        assert len(failures) == counts['fail'], (name, r.stdout)
        killed += bool(failures)
        print(('KILLED' if failures else 'SURVIVED') + ': ' + name + (' — ' + failures[0] if failures else ''))
    print(f'{killed}/{len(mutants)} mutants rejected')
    assert killed == len(mutants)
