"""SCRUM-18 / SCRUM-19: browser camera preflight with mocked device APIs.
No external SDK, real camera or real accuracy claim."""
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
root=Path(__file__).resolve().parents[1]
html=(root/'DMS.html').read_text(encoding='utf-8')
mock="""window.calls=[];window.released=0;window.cb=null;window.permission='allow';window.resumePermission=null;
Object.defineProperty(window,'isSecureContext',{value:true});
Object.defineProperty(navigator,'mediaDevices',{value:{
enumerateDevices:async()=>[{kind:'audioinput',deviceId:'mic',label:'Microphone'},{kind:'videoinput',deviceId:'local-a',label:'Test RGB camera'},{kind:'videoinput',deviceId:'local-b',label:''}],
getUserMedia:constraints=>{calls.push(constraints);const tr=new EventTarget();tr.stop=()=>released++;tr.getSettings=()=>({width:640,height:480,frameRate:30,deviceId:'local-a'});window.track=tr;tr.readyState='live';tr.muted=false;
const stream={getTracks:()=>[tr],getVideoTracks:()=>[tr]};
if(permission==='deny')return Promise.reject(new DOMException('Denied','NotAllowedError'));
if(permission==='pending')return new Promise(resolve=>window.resumePermission=()=>resolve(stream));return Promise.resolve(stream);}}});
const v=HTMLVideoElement.prototype;
Object.defineProperty(v,'srcObject',{get(){return this._stream},set(x){this._stream=x}});
Object.defineProperty(v,'videoWidth',{get(){return 640}});Object.defineProperty(v,'videoHeight',{get(){return 480}});
v.play=async function(){if(document.getElementById('cameraView').hidden||!this.muted||!this.playsInline)throw new Error('Video must be visible, muted and inline before playback');};v.pause=()=>{};v.load=()=>{};v.requestVideoFrameCallback=f=>{window.cb=f;return 1};v.cancelVideoFrameCallback=()=>window.cb=null;
window.testClock=0;Object.defineProperty(v,'currentTime',{get(){return window.testClock;},set(x){window.testClock=x;}});
window.frame=(t,p,c,pt)=>{const f=cb;cb=null;if(!f)throw Error('Missing callback');if(c!==undefined)testClock=c/1000;f(performance.now(),{mediaTime:t/1000,presentedFrames:p,presentationTime:pt});};"""
with sync_playwright() as p:
    browser=p.chromium.launch(args=['--no-sandbox'])
    page=browser.new_page(); requests=[];errors=[]
    page.on('request',lambda r:requests.append(r.url));page.on('pageerror',lambda e:errors.append(str(e)))
    page.set_content(html.replace('<head>','<head><script>'+mock+'</script>',1))
    report=page.locator('#cameraReport');state=page.locator('#state')
    page.locator('#discoverCameras').click();expect(report).to_contain_text('2 selectable')
    assert page.evaluate('calls.length')==0
    assert page.locator('#cameraDevice option').count()==3
    page.locator('#cameraDevice').select_option('local-a')
    page.locator('#probeCamera').click();page.wait_for_function('cb!==null')
    assert page.evaluate('calls[0].video.deviceId.exact')=='local-a'
    assert page.evaluate('calls[0].audio') is False
    expect(state).to_have_text('UNKNOWN')
    page.evaluate('frame(0);frame(0);frame(100)')
    expect(report).not_to_contain_text('Probe passed')
    page.evaluate('frame(200)');expect(report).to_contain_text('Probe passed')
    expect(report).to_contain_text('640 × 480');assert page.evaluate('released')==1
    expect(state).to_have_text('UNKNOWN')
    assert not any(u.startswith('http') for u in requests)
    assert 'local-a' not in report.inner_text()
    print('PASS: listing is permission-neutral; exact device selection; three unique frames; no inference/network; release')
    page.locator('#probeCamera').click();page.wait_for_function('cb!==null')
    page.evaluate('frame(0);frame(100);frame(700);frame(800)')
    expect(report).not_to_contain_text('Probe passed')
    page.evaluate('frame(900)');expect(report).to_contain_text('Probe passed')
    assert page.evaluate('released')==2
    print('PASS: discontinuity resets consecutive-frame count')
    page.locator('#probeCamera').click();page.wait_for_function('cb!==null')
    page.evaluate('frame(100);frame(0)');expect(state).to_have_text('FAULT')
    expect(report).to_contain_text('backwards');assert page.evaluate('released')==3
    print('PASS: invalid media clock fails closed and releases')
    page.locator('#probeCamera').click();page.wait_for_function('cb!==null')
    page.evaluate('track.dispatchEvent(new Event("ended"))');expect(report).to_contain_text('disconnected')
    assert page.evaluate('released')==4
    print('PASS: disconnection releases stream')
    page.evaluate("permission='deny'");page.locator('#probeCamera').click()
    expect(report).to_contain_text('NotAllowedError');expect(state).to_have_text('FAULT')
    print('PASS: denied camera permission reported')
    page.evaluate("permission='pending'");page.locator('#probeCamera').click()
    page.wait_for_function('resumePermission!==null');page.locator('#stop').click();page.evaluate('resumePermission()')
    page.wait_for_function('released===5');expect(state).to_have_text('UNKNOWN')
    assert page.evaluate('cb===null')
    print('PASS: late permission after cancellation releases track')
    page.evaluate("permission='allow'");page.locator('#probeCamera').click();page.wait_for_function('cb!==null')
    page.evaluate('frame(0,1,0);frame(0,2,0);frame(0,3,100);frame(0,3,200);frame(0,4,100)')
    expect(report).not_to_contain_text('Probe passed')
    page.evaluate('frame(0,5,200);frame(0,6,300)')
    expect(report).to_contain_text('Probe passed');expect(report).to_contain_text('experimental presentation clock')
    assert page.evaluate('released')==6
    print('PASS: Safari constant mediaTime compatibility requires advancing presentation counter AND video clock')
    page.locator('#probeCamera').click();page.wait_for_function('cb!==null')
    page.evaluate('frame(0,1,0,1000);frame(0,2,0,1033);frame(0,2,0,1066);frame(0,3,0,1066)')
    expect(report).not_to_contain_text('Probe passed')
    page.evaluate('frame(0,4,0,1099)')
    expect(report).to_contain_text('Probe passed');expect(report).to_contain_text('compositor presentationTime')
    assert page.evaluate('released')==7
    print('PASS: advancing compositor clock with constant native and playback clocks; duplicate counter ignored')
    assert not errors,errors
    browser.close()
