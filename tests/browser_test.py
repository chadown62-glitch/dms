import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
root=Path(__file__).resolve().parents[1]
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or ('/usr/bin/chromium' if Path('/usr/bin/chromium').is_file() else None),args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':1280,'height':1000})
    errors=[]; requests=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.on('request',lambda r: requests.append(r.url))
    page.set_content((root/'DMS.html').read_text(),wait_until='load')
    expect(page.locator('#state')).to_have_text('UNKNOWN')
    assert page.locator('nav[aria-label="Studio navigation"] a').count()==5
    assert page.locator('meta[name="dms-build"]').get_attribute('content').isalnum()
    assert len(page.locator('meta[name="dms-build"]').get_attribute('content'))==40
    assert page.locator('#inputProfile').input_value()=='native'
    assert page.locator('#inferenceDelegate').input_value()=='CPU'
    assert not page.locator('#consent').is_checked()
    expect(page.locator('label').filter(has=page.locator('#consent'))).to_contain_text('metrics sent to Google')
    page.screenshot(path=str(root/'docs/dashboard.png'),full_page=True)
    page.locator('#scenario').select_option('2')
    page.locator('#run').click()
    expect(page.locator('#result')).to_contain_text('PASS',timeout=8000)
    expect(page.locator('#state')).to_have_text('DISTRACTED')
    print('PASS: offline simulation warns and matches expected state')
    page.locator('#stop').click(); expect(page.locator('#state')).to_have_text('UNKNOWN')
    page.locator('#manual').select_option('fault'); expect(page.locator('#state')).to_have_text('FAULT')
    page.locator('#manual').select_option('unknown'); expect(page.locator('#state')).to_have_text('UNKNOWN')
    print('PASS: reset and synthetic fault / tracking-loss controls')
    page.locator('#live').click();expect(page.locator('#message')).to_contain_text('approve');expect(page.locator('#state')).to_have_text('FAULT')
    assert not any(u.startswith('http') for u in requests),requests
    print('PASS: vision requires explicit network consent; no HTTP requests in simulation')
    with page.expect_download() as d:page.locator('#export').click()
    import json
    data=json.loads(Path(d.value.path()).read_text()); assert any(e['state']=='DISTRACTED' and e['mode']=='simulation' and e['speedSource']=='synthetic' for e in data['events']);assert all(e['reason'] and e['time'] for e in data['events'])
    assert data['prototype']=='0.4.0-rc.1'
    assert data['buildFingerprint']==page.locator('meta[name="dms-build"]').get_attribute('content')
    print('PASS: event log export contains simulated warning and release fingerprint')
    assert not errors,errors
    print('PASS: no uncaught browser errors')
    page.set_viewport_size({'width':390,'height':844});assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    print('PASS: narrow viewport has no horizontal overflow')
    browser.close()
