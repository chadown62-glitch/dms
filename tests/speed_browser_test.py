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
    events=json.loads(Path(d.value.path()).read_text())['events'];assert any(x['state']=='DISTRACTED' and x['speedKmh']==130 and x['warningMs']==1500 for x in events);assert any(x['speedStatus']=='UNAVAILABLE' for x in events);assert not errors,errors;print('PASS: exported warning contains speed and threshold evidence')
    page.locator('#stop').click();page.locator('#speedAvailable').check();page.locator('#speed').fill('30');page.locator('#manual').select_option('forward');page.locator('#manualStart').click();page.clock.run_for(200)
    expect(page.locator('#state')).to_have_text('FORWARD')
    page.locator('#speed').fill('50');page.clock.run_for(200);expect(page.locator('#state')).to_have_text('FORWARD')
    page.locator('#speed').fill('90');page.clock.run_for(200);expect(page.locator('#state')).to_have_text('FORWARD')
    page.clock.run_for(500)
    expect(page.locator('#speedActual')).to_have_text('90 km/h (simulated)')
    expect(page.locator('#criticalLimit')).to_have_text('3.33')
    expect(page.locator('#cumulativeLimit')).to_have_text('3.33')
    with page.expect_download() as d:page.locator('#export').click()
    events=json.loads(Path(d.value.path()).read_text())['events']
    forward=[x for x in events if x['mode']=='manual' and x['state']=='FORWARD']
    assert [x['speedKmh'] for x in forward][-3:]==[30,50,90],forward
    assert [x['warningMs'] for x in forward][-3:]==[3500,3000,2000],forward
    assert [x['potentialMs'] for x in forward][-3:]==[2333,2000,1333],forward
    assert all(x['speedSource']=='synthetic' and x['speedStatus']=='AVAILABLE' for x in forward[-3:])
    assert any(x['speedSource']=='unavailable' and x['speedKmh'] is None for x in events)
    assert not errors,errors
    print('PASS: unchanged state logs speed/threshold changes once and exports potential threshold')
    # Fresh forward observations avoid active episode and rolling-history effects.
    page.locator('#stop').click();page.locator('#manualStart').click()
    expect(page.locator('#measuredSpeed')).to_contain_text('not connected')
    for kmh,limits in [(0,('3.00','4.50','7.50','7.50')),(30,('2.33','3.50','5.83','5.83')),(50,('2.00','3.00','5.00','5.00')),(90,('1.33','2.00','3.33','3.33')),(130,('1.00','1.50','2.50','2.50')),(180,('1.00','1.50','2.50','2.50'))]:
        page.locator('#speed').fill(str(kmh));page.clock.run_for(200)
        expect(page.locator('#speedActual')).to_have_text(f'{kmh} km/h (simulated)')
        for field,value in zip(('potentialLimit','warningLimit','criticalLimit','cumulativeLimit'),limits):
            expect(page.locator('#'+field)).to_have_text(value)
    page.locator('#speedAvailable').uncheck();page.clock.run_for(200)
    expect(page.locator('#speedActual')).to_contain_text('Unavailable')
    expect(page.locator('#potentialLimit')).to_have_text('1.00')
    print('PASS: all four displayed thresholds at six speed anchors and unavailable fallback')
    assert not errors,errors
    browser.close()
