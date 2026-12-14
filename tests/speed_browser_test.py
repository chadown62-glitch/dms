import os
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
import json
root=Path(__file__).resolve().parents[1]
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or ('/usr/bin/chromium' if Path('/usr/bin/chromium').is_file() else None),args=['--no-sandbox']);page=browser.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.set_content((root/'DMS.html').read_text());page.clock.install()
    page.locator('#speedAvailable').check();page.locator('#speed').fill('30');page.locator('#manual').select_option('away');page.clock.run_for(2000);expect(page.locator('#warningLimit')).to_have_text('3.50');expect(page.locator('#state')).not_to_have_text('DISTRACTED');print('PASS: low speed manual threshold')
    page.locator('#speed').fill('130');page.clock.run_for(200);expect(page.locator('#state')).to_have_text('DISTRACTED');expect(page.locator('#warningLimit')).to_have_text('1.50');print('PASS: speed increase triggers warning without resetting timer')
    page.locator('#speed').fill('0');page.clock.run_for(100);expect(page.locator('#warningLimit')).to_have_text('1.50');expect(page.locator('#state')).to_have_text('DISTRACTED');print('PASS: lower speed does not erase current warning')
    page.locator('#speedAvailable').uncheck();page.clock.run_for(100);expect(page.locator('#speedActual')).to_contain_text('Unavailable');expect(page.locator('#warningLimit')).to_have_text('1.50');print('PASS: missing speed fallback visibly flagged')
    with page.expect_download() as d:page.locator('#export').click()
    events=json.loads(Path(d.value.path()).read_text())['events'];assert any(x['state']=='DISTRACTED' and x['speedKmh']==130 and x['warningMs']==1500 for x in events);assert any(x['speedStatus']=='UNAVAILABLE' for x in events);assert not errors,errors;print('PASS: exported warning contains speed and threshold evidence');browser.close()
