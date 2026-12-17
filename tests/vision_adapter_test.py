"""Browser lifecycle integration: mocked landmark inference, controllable video callbacks.
Not a test of real model accuracy or physical camera hardware."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
root=Path(__file__).resolve().parents[1]
html=(root/'DMS.html').read_text()
mock='''export const FilesetResolver={forVisionTasks:async()=>({})};
export const FaceLandmarker={createFromOptions:async(_resolver,opts)=>{window.delegateAttempts.push(opts.baseOptions.delegate);if(window.failGpu&&opts.baseOptions.delegate==='GPU')throw Error('GPU unavailable');return {close(){window.closedModels++},detectForVideo(v,t){window.inferenceTimes.push(t);window.testWall+=window.inferenceDelay||0;window.inferenceInputs.push({tag:v.tagName,w:v.videoWidth||v.width,h:v.videoHeight||v.height});if(window.failInference)throw Error('injected inference failure');if(window.faceCount===0)return {faceLandmarks:[]};let a=Array.from({length:478},()=>({x:.5,y:.5}));for(const [i,x,y] of [[234,.25,.5],[454,.75,.5],[10,.5,.2],[152,.5,.8],[1,window.away?.62:.5,window.badGeometry?.95:.53],[33,.32,.4],[133,.45,.4],[159,.385,.38],[145,.385,.42],[468,.385,.4],[362,.55,.4],[263,.68,.4],[386,.615,.38],[374,.615,.42],[473,.615,.4]])a[i]={x,y};const place=(shift)=>a.map(p=>({x:p.x*.5+shift,y:p.y*.5+.25}));const layout=window.faceLayout;return {faceLandmarks:layout==='left'?[place(0)]:layout==='split'?[place(.5),place(0)]:layout==='right'?[place(.5)]:layout==='two-left'?[place(0),place(0)]:layout==='overlap'?[place(0),place(.25)]:window.faceCount===2?[a,a]:[a]};}};}};'''
# Explicit mock of browser device and frame APIs, no external traffic, all application code unchanged.
init='''window.inferenceTimes=[];window.inferenceDelay=0;window.inferenceInputs=[];window.delegateAttempts=[];window.failGpu=false;window.closedModels=0;window.faceCount=1;window.faceLayout='default';window.away=false;window.badGeometry=false;window.trackMode='live';window.failInference=false;window.stoppedTracks=0;window.permissionMode='allow';window.pendingPermission=null;window.frameCb=null;let id=0;
Object.defineProperty(window,'isSecureContext',{value:true});
Object.defineProperty(navigator,'mediaDevices',{value:{getUserMedia:()=>{const tr=new EventTarget();tr.stop=()=>window.stoppedTracks++;window.track=tr;tr.readyState=window.trackMode==='ended'?'ended':'live';tr.muted=window.trackMode==='muted';let tracks=window.trackMode==='empty'?[]:window.trackMode==='multiple'?[tr,Object.assign(new EventTarget(),{stop:()=>window.stoppedTracks++,readyState:'live',muted:false})]:[tr];let stream={getTracks:()=>tracks,getVideoTracks:()=>tracks};if(window.permissionMode==='deny')return Promise.reject(Error('permission denied'));if(window.permissionMode==='pending')return new Promise(r=>window.pendingPermission=()=>r(stream));return Promise.resolve(stream);}}});
const v=HTMLVideoElement.prototype;Object.defineProperty(v,'srcObject',{get(){return this._stream},set(x){this._stream=x}});window.frameWidth=640;window.frameHeight=480;Object.defineProperty(v,'videoWidth',{get(){return window.frameWidth}});Object.defineProperty(v,'videoHeight',{get(){return window.frameHeight}});v.play=async()=>{};v.pause=()=>{};v.load=()=>{};v.requestVideoFrameCallback=cb=>{window.frameCb=cb;return ++id};v.cancelVideoFrameCallback=()=>{window.frameCb=null};window.testClock=0;window.testWall=1;Object.defineProperty(performance,'now',{value:()=>window.testWall});Object.defineProperty(v,'currentTime',{get(){return window.testClock;},set(x){window.testClock=x;}});window.frame=(t,p,c,pt)=>{window.testWall+=10;let cb=window.frameCb;if(!cb)throw Error('no callback');window.frameCb=null;if(c!==undefined)testClock=c/1000;cb(performance.now(),{mediaTime:t/1000,presentedFrames:p,presentationTime:pt});};'''
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or ('/usr/bin/chromium' if Path('/usr/bin/chromium').is_file() else None),args=['--no-sandbox'])
    page=browser.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    # Sandbox denies top-level navigation. Substitute only external SDK import with a local mock.
    # All production timing, lifecycle, UI and landmark geometry code remains intact.
    stub=mock.replace('export const ','const ')+"\nwindow.mockSDK={FilesetResolver,FaceLandmarker};"
    assert html.count("await import(SDK+'/vision_bundle.mjs')")==1
    injected=html.replace("await import(SDK+'/vision_bundle.mjs')","await Promise.resolve(window.mockSDK)")
    page.set_content(injected.replace('<head>','<head><script>'+init+stub+'</script>',1))
    state=page.locator('#state');msg=page.locator('#message');warn=page.locator('#activeWarning')
    page.locator('#speedAvailable').check();page.locator('#consent').check();page.locator('#inferenceDelegate').select_option('CPU')
    def start():
        page.locator('#live').click();expect(page.locator('#calibrate')).to_be_enabled(timeout=3000);expect(state).to_have_text('UNKNOWN')
    def frames(a,b):page.evaluate('([a,b])=>{for(let t=a;t<=b;t+=100)frame(t)}',[a,b])
    start();frames(0,100);page.locator('#calibrate').click();frames(200,2100);expect(state).to_have_text('UNKNOWN');frames(2200,2200);expect(state).to_have_text('FORWARD');print('PASS: calibration uses at least 2 seconds of video time, not processing time')
    page.evaluate('window.away=true');frames(2300,5200);expect(state).to_have_text('POTENTIAL');frames(5300,5300);expect(state).to_have_text('DISTRACTED');print('PASS: exact 3-second media-clock warning via mocked landmarks')
    page.evaluate('window.faceCount=2');frames(5400,5400);expect(state).to_have_text('UNKNOWN');expect(warn).to_contain_text('DISTRACTED');print('PASS: multiple faces do not clear active warning')
    page.evaluate('window.faceCount=1;window.away=false');frames(5500,5900);expect(state).to_have_text('DISTRACTED');frames(6000,6000);expect(state).to_have_text('FORWARD');print('PASS: verified recovery after tracking loss')
    n=page.evaluate('inferenceTimes.length');frames(6000,6000);assert page.evaluate('inferenceTimes.length')==n;print('PASS: duplicate timestamp does not invoke model')
    page.evaluate('window.testWall+=600');expect(state).to_have_text('FAULT',timeout=2000);expect(msg).to_contain_text('stalled');frames(6100,6100);expect(state).to_have_text('UNKNOWN');print('PASS: stall invalidates calibration; fresh frame does not falsely restore forward')
    frames(6000,6000);expect(state).to_have_text('FAULT');expect(msg).to_contain_text('backwards');assert page.evaluate('stoppedTracks')==1;assert page.evaluate('closedModels')==1;print('PASS: backwards timestamp stops stream and closes model')
    start();page.evaluate('window.track.dispatchEvent(new Event("ended"))');expect(msg).to_contain_text('disconnected');assert page.evaluate('stoppedTracks')==2;print('PASS: camera disconnect cleans up')
    start();page.evaluate('window.failInference=true;frame(0)');expect(msg).to_contain_text('injected inference failure');assert page.evaluate('stoppedTracks')==3;page.evaluate('window.failInference=false');print('PASS: inference exception closes device')
    page.evaluate('window.permissionMode="deny"');page.locator('#live').click();expect(msg).to_contain_text('permission denied');expect(state).to_have_text('FAULT');print('PASS: permission rejection reported')
    page.evaluate('window.permissionMode="pending"');page.locator('#live').click();expect(msg).to_contain_text('Waiting for camera');page.locator('#stop').click();page.evaluate('pendingPermission()');page.wait_for_function('stoppedTracks===4');expect(state).to_have_text('UNKNOWN');assert page.evaluate('frameCb===null');print('PASS: late permission after stop releases track; no zombie session')
    page.evaluate('window.permissionMode="allow";window.faceCount=1;window.away=false;window.testClock=0')
    start();n=page.evaluate('inferenceTimes.length')
    page.evaluate('frame(0,1,0);frame(0,2,0);frame(0,3,100)')
    expect(page.locator('#cameraReport')).to_contain_text('experimental presentation clock')
    assert page.evaluate('inferenceTimes.length')==n+2
    page.evaluate('frame(0,3,200);frame(0,4,100)')
    assert page.evaluate('inferenceTimes.length')==n+2
    page.locator('#calibrate').click()
    page.evaluate('for(let i=2;i<=22;i++)frame(0,i+4,i*100)')
    expect(state).to_have_text('FORWARD')
    page.evaluate('window.testWall+=600');expect(state).to_have_text('FAULT',timeout=2000)
    print('PASS: constant native timestamp fallback calibrates; repeated clock/counter skipped; stall watchdog retained')
    page.locator('#stop').click()
    start()
    page.evaluate('frame(0,1,0,1000);frame(0,2,0,1034)')
    expect(page.locator('#cameraReport')).to_contain_text('compositor presentationTime')
    page.locator('#calibrate').click()
    page.evaluate('for(let i=3;i<=64;i++)frame(0,i,Math.floor(i/8)*250,1000+(i-1)*34)')
    expect(state).to_have_text('FORWARD')
    page.evaluate('frame(0,65,2000,3176)')
    expect(state).to_have_text('FORWARD')
    page.evaluate('window.testWall+=600');expect(state).to_have_text('FAULT',timeout=2000)
    page.locator('#stop').click()
    print('PASS: compositor clock supports calibration despite constant mediaTime and coarse currentTime')
    start();frames(0,100);page.locator('#calibrate').click();page.evaluate('window.faceCount=0');frames(200,200)
    expect(msg).to_contain_text('Exactly one visible face required');expect(state).to_have_text('UNKNOWN')
    page.evaluate('window.faceCount=1');frames(300,1200);page.evaluate('window.away=true');frames(1300,2300)
    expect(state).to_have_text('UNKNOWN')
    page.evaluate('window.away=false');page.locator('#calibrate').click();frames(2400,4400)
    expect(state).to_have_text('FORWARD');expect(msg).to_contain_text('Calibration completed')
    page.locator('#stop').click()
    print('PASS: rejected and unstable calibration retry without relaxing acceptance')
    start();frames(0,100);expect(page.locator('#quality')).to_have_text('calibration required')
    page.locator('#calibrate').click();frames(200,2200);expect(page.locator('#quality')).to_have_text('forward')
    page.locator('#landmarkOverlay').uncheck()
    # Disabling the overlay must not disable inference or change the observation.
    n=page.evaluate('inferenceTimes.length')
    page.evaluate('window.faceCount=2');frames(2300,2300);expect(page.locator('#quality')).to_have_text('multiple faces')
    assert page.evaluate('inferenceTimes.length')==n+1
    metrics=page.evaluate('observationMetrics.snapshot()')
    assert metrics['reasons']['multiple_faces']==1 and metrics['frames']==24 and not metrics['groundTruth'],metrics
    assert metrics['uncalibratedMs']>0 and metrics['calibratedMs']>0 and metrics['reasonDurationMs']['calibration_required']>0,metrics
    assert metrics['interruptions']['operator_calibration']==1,metrics
    page.locator('#landmarkOverlay').check()
    page.locator('#stop').click();expect(page.locator('#quality')).to_have_text('Not observing')
    print('PASS: observation diagnostics and session counters are separate from decisions')
    page.evaluate('window.faceCount=1;window.away=false')
    start();frames(0,100);page.locator('#calibrate').click();frames(200,2200);expect(state).to_have_text('FORWARD')
    page.evaluate('window.away=true');frames(2300,5300);expect(state).to_have_text('DISTRACTED')
    page.evaluate('window.frameWidth=1280;window.frameHeight=960;window.away=false');frames(5400,5400)
    expect(msg).to_contain_text('resolution changed');expect(state).to_have_text('UNKNOWN');expect(warn).to_contain_text('DISTRACTED')
    frames(5500,6200);expect(state).to_have_text('UNKNOWN');expect(warn).to_contain_text('DISTRACTED')
    page.locator('#calibrate').click();frames(6300,8300);expect(state).not_to_have_text('FORWARD')
    frames(8400,8800);expect(state).to_have_text('FORWARD')
    page.locator('#stop').click();page.evaluate('window.frameWidth=640;window.frameHeight=480')
    print('PASS: resolution change invalidates active calibration and retains warning until verified recovery')
    start();frames(0,100);page.locator('#calibrate').click();frames(200,1200)
    page.evaluate('window.frameWidth=1280;window.frameHeight=960');frames(1300,1300)
    expect(msg).to_contain_text('resolution changed');frames(1400,4000);expect(state).to_have_text('UNKNOWN')
    page.locator('#calibrate').click();frames(4100,6100);expect(state).to_have_text('FORWARD')
    page.evaluate('window.frameWidth=0');frames(6200,6200);expect(state).to_have_text('FAULT');expect(msg).to_contain_text('Invalid decoded frame dimensions')
    print('PASS: resolution change cancels in-progress calibration and invalid dimensions fail closed')
    page.evaluate('window.frameWidth=640;window.frameHeight=480;window.faceCount=1;window.away=false')
    start();frames(0,100);page.locator('#calibrate').click();frames(200,2200)
    expect(state).to_have_text('FORWARD')
    page.evaluate('window.away=true');frames(2300,5300);expect(state).to_have_text('DISTRACTED')
    page.evaluate('window.faceCount=0');frames(5400,5800)
    expect(msg).to_contain_text('Recalibrate');expect(warn).to_contain_text('DISTRACTED')
    page.evaluate('window.faceCount=1;window.away=false');frames(5900,6900)
    expect(state).to_have_text('UNKNOWN');expect(warn).to_contain_text('DISTRACTED')
    page.locator('#calibrate').click();frames(7000,9000);expect(state).not_to_have_text('FORWARD')
    frames(9100,9500);expect(state).to_have_text('FORWARD')
    page.locator('#stop').click()
    print('PASS: prolonged face loss requires new calibration and retains unresolved warning')
    # Session provenance: a finished vision run remains inspectable during simulation,
    # but a new failed vision attempt cannot export stale summaries as its own.
    import json
    def export_report():
        with page.expect_download() as d:page.locator('#export').click()
        return json.loads(Path(d.value.path()).read_text())
    data=export_report()
    assert data['currentMode']=='idle' and data['visionEvidence']['source']=='camera' and not data['visionEvidence']['active'],data
    assert data['visionEvidence']['calibrationValidAtEnd'] and not data['visionEvidence']['calibrationCurrentlyValid'],data
    assert data['pipelineMetrics']['source']=='camera' and data['calibration']['validSamples']>=20,data
    page.locator('#manualStart').click()
    data=export_report();assert data['currentMode']=='manual' and not data['visionEvidence']['active'],data
    page.locator('#stop').click();page.locator('#consent').uncheck();page.locator('#live').click()
    data=export_report()
    assert data['currentMode']=='idle' and all(data[k] is None for k in ['visionEvidence','calibration','observationMetrics','pipelineMetrics']),data
    print('PASS: vision evidence is scoped to the latest successful vision session and cleared on new attempt')
    # Invalid geometry produces UNKNOWN immediately; bounded spatial-face grace only preserves the reference.
    page.locator('#consent').check()
    page.evaluate('window.faceCount=1;window.away=false;window.badGeometry=false')
    start();frames(0,100);page.locator('#calibrate').click();frames(200,2200)
    expect(state).to_have_text('FORWARD')
    page.evaluate('window.badGeometry=true');frames(2300,2700)
    expect(page.locator('#quality')).to_have_text('invalid geometry');expect(state).to_have_text('UNKNOWN');assert page.evaluate('base!==null')
    frames(2800,3300);expect(msg).to_contain_text('Recalibrate')
    page.evaluate('window.badGeometry=false');frames(3400,4400)
    expect(state).to_have_text('UNKNOWN')
    page.locator('#stop').click()
    print('PASS: prolonged impossible geometry invalidates calibration')
    # A user-requested calibration remains in retry mode during face loss.
    start();frames(0,100);page.locator('#calibrate').click();frames(200,700)
    page.evaluate('window.faceCount=0');frames(800,1500)
    expect(state).to_have_text('UNKNOWN')
    page.evaluate('window.faceCount=1');frames(1600,3500);expect(state).to_have_text('UNKNOWN')
    frames(3600,3600);expect(state).to_have_text('FORWARD')
    page.locator('#stop').click()
    print('PASS: active calibration automatically retries from zero after prolonged face loss')
    # Camera acquisition must not proceed with absent, ended, muted or multiple tracks.
    for kind,message,released in [('empty','exactly one video track',0),('multiple','exactly one video track',2),('ended','not live',1),('muted','already muted',1)]:
        before=page.evaluate('stoppedTracks');models=page.evaluate('closedModels')
        page.evaluate('kind=>window.trackMode=kind',kind);page.locator('#live').click()
        expect(msg).to_contain_text(message);expect(state).to_have_text('FAULT')
        assert page.evaluate('stoppedTracks')==before+released
        assert page.evaluate('closedModels')==models+1 and page.evaluate('frameCb===null')
    print('PASS: four invalid live stream shapes are rejected and released')
    # Synthetic wall time is controlled independently of video time. Real watchdog
    # scheduling remains active; runner load cannot turn a valid mock into a stall.
    page.evaluate('window.trackMode="live";window.permissionMode="allow";window.faceCount=1;window.away=false')
    start();frames(0,100);page.locator('#calibrate').click();frames(200,2200)
    expect(state).to_have_text('FORWARD')
    page.evaluate('window.testWall+=501;frame(2300)')
    expect(state).to_have_text('UNKNOWN');expect(msg).to_contain_text('interrupted')
    page.locator('#stop').click()
    print('PASS: wall-clock discontinuity with valid media time invalidates calibration')
    # A pending operator-requested calibration survives a transient stream gap
    # only as intent. All previous samples are discarded. Accepted references
    # remain invalidated, as checked in the preceding scenario.
    start();frames(0,100);page.locator('#calibrate').click();frames(200,1000)
    assert page.evaluate('samples.snapshot().validSamples')==9
    page.evaluate('frame(1500)')
    assert page.evaluate('samples!==null&&base===null')
    assert page.evaluate('samples.snapshot().validSamples')==1
    frames(1600,3400);expect(state).to_have_text('UNKNOWN')
    frames(3500,3500);expect(state).to_have_text('FORWARD')
    page.locator('#stop').click()
    start();frames(0,100);page.locator('#calibrate').click();frames(200,1000)
    page.evaluate('window.testWall+=600');expect(state).to_have_text('FAULT',timeout=2000)
    assert page.evaluate('samples!==null&&samples.snapshot().validSamples===0')
    frames(1100,3000);expect(state).to_have_text('UNKNOWN')
    frames(3100,3100);expect(state).to_have_text('FORWARD')
    page.locator('#stop').click()
    print('PASS: pending calibration restarts with fresh evidence after stream gap and watchdog')
    # Withdrawal during acquisition and active vision must release resources, even
    # when the permission response arrives after the user revoked consent.
    page.evaluate('window.permissionMode="pending"');before=page.evaluate('stoppedTracks')
    page.locator('#live').click();expect(msg).to_contain_text('Waiting for camera')
    page.locator('#consent').uncheck();expect(msg).to_contain_text('consent withdrawn')
    page.evaluate('pendingPermission()');page.wait_for_function('n=>stoppedTracks===n',arg=before+1)
    assert page.evaluate('frameCb===null');expect(state).to_have_text('FAULT')
    page.locator('#consent').check();page.evaluate('window.permissionMode="allow"');start()
    before=page.evaluate('stoppedTracks');models=page.evaluate('closedModels')
    page.locator('#consent').uncheck();expect(msg).to_contain_text('consent withdrawn')
    expect(state).to_have_text('FAULT')
    assert page.evaluate('stoppedTracks')==before+1 and page.evaluate('closedModels')==models+1 and page.evaluate('frameCb===null')
    print('PASS: withdrawal cancels pending acquisition and stops active vision')
    # Explicit spatial zone: bystander outside does not affect the selected
    # observation; ambiguous or missing driver is never silently replaced.
    page.locator('#consent').check()
    page.locator('#driverZone').select_option('left')
    page.evaluate('window.faceLayout="left";window.faceCount=1;window.away=false;window.badGeometry=false;window.permissionMode="allow";window.trackMode="live"')
    start();frames(0,100);page.locator('#calibrate').click();frames(200,2200)
    expect(state).to_have_text('FORWARD')
    page.evaluate('window.faceLayout="split"');frames(2300,2600);expect(state).to_have_text('FORWARD')
    page.evaluate('window.faceLayout="overlap"');frames(2700,2700);expect(state).to_have_text('UNKNOWN');expect(page.locator('#quality')).to_have_text('ambiguous driver zone')
    page.evaluate('window.faceLayout="two-left"');frames(2800,2800);expect(state).to_have_text('UNKNOWN');expect(page.locator('#quality')).to_have_text('multiple faces')
    page.evaluate('window.faceLayout="right"');frames(2900,3200);expect(state).to_have_text('UNKNOWN');expect(page.locator('#quality')).to_have_text('driver outside zone')
    assert page.evaluate('base===null')
    page.evaluate('window.faceLayout="split"');frames(3300,3500);expect(state).to_have_text('UNKNOWN')
    page.locator('#calibrate').click();frames(3600,5600);expect(state).to_have_text('FORWARD')
    page.locator('#driverZone').select_option('right');expect(state).to_have_text('FAULT');expect(msg).to_contain_text('Driver zone changed')
    assert page.evaluate('frameCb===null')
    print('PASS: explicit driver zone permits outside bystander; ambiguity/loss/restart remain conservative')
    # A clock transition must restart an explicitly requested calibration,
    # never silently calibrate a previously accepted reference.
    page.locator('#consent').check()
    page.locator('#driverZone').select_option('all')
    page.evaluate('window.faceLayout="default";window.faceCount=1;window.away=false;window.testClock=0')
    start();page.evaluate('frame(0,1,0)');page.locator('#calibrate').click()
    page.evaluate('frame(0,2,100)')
    expect(page.locator('#cameraReport')).to_contain_text('experimental presentation clock')
    assert page.evaluate('samples!==null&&base===null')
    page.evaluate('for(let i=3;i<=21;i++)frame(0,i,(i-1)*100)')
    expect(state).to_have_text('UNKNOWN')
    page.evaluate('frame(0,22,2100)')
    expect(state).to_have_text('FORWARD')
    page.locator('#stop').click()
    print('PASS: clock fallback restarts pending calibration without counting prior clock samples')
    # Backend startup is explicit; automatic GPU failure retries CPU only at initialization.
    page.locator('#driverZone').select_option('all')
    page.locator('#inferenceDelegate').select_option('AUTO')
    page.evaluate('window.faceLayout="default";window.failGpu=true;window.delegateAttempts=[];window.faceCount=1')
    start();assert page.evaluate('delegateAttempts')==['GPU','CPU']
    expect(page.locator('#delegateActual')).to_contain_text('CPU fallback')
    assert page.evaluate('visionEvidence.inferenceDelegate')=='CPU'
    page.locator('#stop').click()
    page.evaluate('window.failGpu=false;window.delegateAttempts=[]')
    start();assert page.evaluate('delegateAttempts')==['GPU']
    expect(page.locator('#delegateActual')).to_have_text('GPU')
    assert page.evaluate('visionEvidence.inferenceDelegate')=='GPU'
    page.locator('#inferenceDelegate').select_option('CPU');expect(state).to_have_text('FAULT')
    assert page.evaluate('frameCb===null')
    print('PASS: GPU preference, startup fallback and backend-change lifecycle')
    # A different spatial return after a brief disappearance cannot
    # inherit an accepted reference, even though its relative gaze is equal.
    page.locator('#driverZone').select_option('all')
    page.evaluate("window.faceLayout='left';window.faceCount=1;window.away=false;window.badGeometry=false")
    start();frames(0,100);page.locator('#calibrate').click();frames(200,2200)
    expect(state).to_have_text('FORWARD')
    page.evaluate('window.faceCount=0');frames(2300,2300);expect(state).to_have_text('UNKNOWN')
    page.evaluate("window.faceCount=1;window.faceLayout='right'");frames(2400,2400)
    expect(state).to_have_text('UNKNOWN')
    assert page.evaluate('base===null')
    expect(msg).to_contain_text('inconsistent position')
    assert page.evaluate('observationMetrics.snapshot().interruptions.face_discontinuity')==1
    page.locator('#stop').click()
    print('PASS: discontinuous short face return invalidates old reference')
    # Explicit resize profile passes a full-frame canvas to inference without
    # changing the observation thresholds or using a stale reference.
    page.evaluate("window.frameWidth=640;window.frameHeight=480;window.faceCount=1;window.faceLayout='default';window.away=false;CanvasRenderingContext2D.prototype.drawImage=function(...args){window.lastDraw=args.slice(1)}")
    page.locator('#inputProfile').select_option('480')
    start();frames(0,100);page.locator('#calibrate').click();frames(200,2200)
    expect(state).to_have_text('FORWARD')
    assert page.evaluate('inferenceInputs.at(-1)')=={'tag':'CANVAS','w':480,'h':360}
    assert page.evaluate('lastDraw')==[0,0,480,360]
    assert page.evaluate('visionEvidence.inferenceInputSize')=={'width':480,'height':360}
    assert page.evaluate('visionEvidence.decodedSize')=={'width':640,'height':480}
    page.evaluate('window.faceCount=2');frames(2300,2300);expect(state).to_have_text('UNKNOWN')
    page.locator('#inputProfile').select_option('native');expect(state).to_have_text('FAULT')
    assert page.evaluate('frameCb===null&&base===null')
    page.evaluate('window.faceCount=1');start();frames(0,100)
    assert page.evaluate('inferenceInputs.at(-1)')=={'tag':'VIDEO','w':640,'h':480}
    page.locator('#stop').click()
    print('PASS: full-frame resize input, strict multi-face policy and profile lifecycle')
    # Synchronous inference can block timer callbacks. Reject a late result
    # immediately on return, preserve an unresolved warning, and never
    # use stale geometry to establish a calibration.
    start();frames(0,100);page.locator('#calibrate').click();frames(200,2200)
    expect(state).to_have_text('FORWARD')
    page.evaluate('window.away=true');frames(2300,5300);expect(state).to_have_text('DISTRACTED')
    page.evaluate('window.away=false;window.inferenceDelay=400');frames(5400,5400)
    expect(state).to_have_text('FAULT');expect(warn).to_contain_text('DISTRACTED')
    expect(page.locator('#quality')).to_have_text('stale inference')
    assert page.evaluate('base===null&&observationMetrics.snapshot().reasons.stale_inference===1')
    page.evaluate('window.inferenceDelay=0');frames(5500,5500);expect(state).to_have_text('UNKNOWN')
    expect(warn).to_contain_text('DISTRACTED')
    page.locator('#stop').click()
    start();frames(0,100);page.locator('#calibrate').click();frames(200,1000)
    page.evaluate('window.inferenceDelay=400');frames(1100,1100);expect(state).to_have_text('FAULT')
    assert page.evaluate('base===null&&samples.snapshot().validSamples===0')
    page.evaluate('window.inferenceDelay=0');frames(1200,3100);expect(state).to_have_text('UNKNOWN')
    frames(3200,3200);expect(state).to_have_text('FORWARD')
    page.locator('#stop').click()
    print('PASS: stale inference rejected; warning retained; pending calibration restarts')
    start();frames(0,100);page.locator('#calibrate').click();frames(200,2200)
    expect(state).to_have_text('FORWARD')
    page.locator('#guidedObservation summary').click()
    expect(page.locator('#trialStart')).to_be_enabled()
    page.locator('#trialTarget').select_option('forward')
    page.locator('#trialStart').click()
    frames(2300,6300)
    expect(page.locator('#trialResults')).to_contain_text('forward · completed')
    data=export_report()
    assert data['guidedObservation']['groundTruth'] is False
    r=data['guidedObservation']['records'][0]
    assert r['observedMs']==3000 and r['durationsMs']=={'forward':3000},r
    assert data['observationMetrics']['detailDurationMs']['forward']>0
    page.locator('#trialTarget').select_option('left')
    page.locator('#trialStart').click();frames(6400,6500)
    page.evaluate('window.testWall+=600')
    expect(state).to_have_text('FAULT',timeout=2000)
    expect(page.locator('#trialResults')).to_contain_text('aborted')
    expect(page.locator('#trialStart')).to_be_disabled()
    page.locator('#stop').click()
    print('PASS: guided self-reported sample uses fresh calibrated frames, exports duration, aborts on stall')
    assert not errors,errors;print('PASS: no uncaught application errors during injected vision faults')
    browser.close()
