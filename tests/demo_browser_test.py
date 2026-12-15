"""All scripted scenarios through the actual browser UI, with a controlled synthetic clock."""
import os,json
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
root=Path(__file__).resolve().parents[1]
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or ('/usr/bin/chromium' if Path('/usr/bin/chromium').is_file() else None),args=['--no-sandbox'])
    page=browser.new_page();errors=[];requests=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('request',lambda r:requests.append(r.url))
    page.set_content((root/'DMS.html').read_text());page.clock.install()
    expected=['FORWARD','FORWARD','DISTRACTED','CRITICAL','DISTRACTED','FORWARD','EYE_CLOSURE','UNKNOWN','FAULT','FORWARD','POTENTIAL','DISTRACTED','DISTRACTED','DISTRACTED','DISTRACTED']
    assert page.locator('#scenario option').count()==len(expected)
    for i,state in enumerate(expected):
        page.locator('#scenario').select_option(str(i));page.locator('#run').click()
        page.clock.run_for(8000)
        expect(page.locator('#result')).to_have_text(f'Expected {state}; observed {state} — PASS')
        assert page.locator('#state').get_attribute('data-state')==state
        with page.expect_download() as d:page.locator('#export').click()
        report=json.loads(Path(d.value.path()).read_text())
        assert report['currentMode']=='simulation' and report['visionEvidence'] is None,report
        assert report['events'][-1]['state']==state and report['events'][-1]['mode']=='simulation',report
        page.locator('#stop').click()
        expect(page.locator('#state')).to_have_text('UNKNOWN')
    assert not errors,errors
    assert not any(u.startswith(('http://','https://')) for u in requests),requests
    print('PASS: 15/15 full offline browser scenarios, export, reset and no HTTP requests')
    browser.close()
