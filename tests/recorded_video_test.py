"""Exercise actual browser decoding/frame callbacks with generated WebM and a stub model."""
import os
from pathlib import Path
from tempfile import TemporaryDirectory
import subprocess
from playwright.sync_api import sync_playwright,expect
root=Path(__file__).resolve().parents[1]
html=(root/'DMS.html').read_text()
stub='''window.inferenceTimes=[];window.closedModels=0;window.mockSDK={FilesetResolver:{forVisionTasks:async()=>({})},FaceLandmarker:{createFromOptions:async()=>({close(){window.closedModels++},detectForVideo(v,t){window.inferenceTimes.push(t);let a=Array.from({length:478},()=>({x:.5,y:.5}));for(const [i,x,y] of [[234,.25,.5],[454,.75,.5],[10,.5,.2],[152,.5,.8],[1,t>=3500?.62:.5,.53],[33,.32,.4],[133,.45,.4],[159,.385,.38],[145,.385,.42],[468,.385,.4],[362,.55,.4],[263,.68,.4],[386,.615,.38],[374,.615,.42],[473,.615,.4]])a[i]={x,y};return {faceLandmarks:[a]}}})}};'''
assert html.count("await import(SDK+'/vision_bundle.mjs')")==1
injected=html.replace("await import(SDK+'/vision_bundle.mjs')","await Promise.resolve(window.mockSDK)").replace('<head>','<head><script>'+stub+'</script>',1)
with TemporaryDirectory() as d:
    f=Path(d)/'synthetic.webm'
    subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-f','lavfi','-i','testsrc2=size=320x240:rate=25','-t','8','-c:v','libvpx','-deadline','realtime','-threads','2','-an',str(f)],check=True)
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or ('/usr/bin/chromium' if Path('/usr/bin/chromium').is_file() else None),args=['--no-sandbox']);page=browser.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.set_content(injected)
        page.locator('#speedAvailable').check();page.locator('#consent').check();page.locator('#file').set_input_files(f);expect(page.locator('#calibrate')).to_be_enabled(timeout=4000);page.locator('#calibrate').click();expect(page.locator('#state')).to_have_text('FORWARD',timeout=4000);print('PASS: generated video decoded and calibrated using actual frame callbacks',flush=True)
        expect(page.locator('#state')).to_have_text('DISTRACTED',timeout=6000);times=page.evaluate('inferenceTimes');assert len(times)>=50 and all(b>a for a,b in zip(times,times[1:]));assert times[-1]>=6500;print(f'PASS: warning on actual media timeline; {len(times)} strictly increasing processed frame times',flush=True)
        expect(page.locator('#message')).to_have_text('Recording completed.',timeout=4000);assert page.evaluate('closedModels')==1;assert not errors,errors;print('PASS: video completion closes model and returns to idle',flush=True)
        with page.expect_download() as d:page.locator('#export').click()
        import json
        events=json.loads(Path(d.value.path()).read_text())['events']
        assert any(e['mode']=='video' and e['state']=='DISTRACTED' and e['speedSource']=='synthetic' for e in events),events
        assert not any(e['mode']=='camera' for e in events),events
        print('PASS: decoded video warning has recorded-video source')
        browser.close()
