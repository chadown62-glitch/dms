'use strict';
const $=id=>document.getElementById(id), video=$('video'),canvas=$('overlay'),ctx=canvas.getContext('2d');
let engine=new DMS.Engine(), epoch=0,mode='idle',timer=0,watchdog=0,stream=null,model=null,base=null,samples=null,calibrationSummary=null,observationMetrics=null,pipelineMetrics=null,visionEvidence=null,lastFrame=0,lastMedia=-1,lastInference=0,frameRequest=null,stalled=false,prevState='',log=[],url=null;
// Only explicit same-origin simulator embedding; no frame images or landmarks cross this bridge.
const simulatorEmbedded=window.parent!==window&&location.origin!=='null'&&new URLSearchParams(location.search).get('simulator')==='1';
let simulatorSpeed=null;
let guidedTrial=null,calibrationId=0,directionSuggestion=0;
if(simulatorEmbedded)window.addEventListener('message',e=>{
 if(e.source!==window.parent||e.origin!==location.origin||e.data?.type!=='dms-simulator-speed-v1')return;
 const d=e.data;
 simulatorSpeed=d.active===true&&Number.isFinite(d.kmh)&&d.kmh>=0&&d.kmh<=130?{kmh:d.kmh,received:performance.now()}:null;
});
function manualSpeed(t){if(simulatorEmbedded)return simulatorSpeed&&performance.now()-simulatorSpeed.received<=500?{kmh:simulatorSpeed.kmh,atMs:t}:null;return $('speedAvailable').checked?{kmh:Number($('speed').value),atMs:t}:null;}
function simulatorPublish(zone,result,callbackStart=performance.now(),calibrated=false){
 if(!simulatorEmbedded)return;
 window.parent.postMessage({type:'dms-perception-v1',source:mode,epoch,zone,calibrated,calibrationId:calibrated?calibrationId:null,directionSuggestion:calibrated?directionSuggestion:0,tEpochMs:performance.timeOrigin+callbackStart,state:result.state,activeWarning:result.activeWarning,buildFingerprint:document.querySelector('meta[name="dms-build"]').content},location.origin);
}
function setText(id,value){const el=$(id),s=String(value);if(el.textContent!==s)el.textContent=s;}
function status(s){setText('message',s);}
function refreshQualitySummary(){const e=visionEvidence;setText('sessionSummary',e?`${e.active?'Active':'Ended'} ${e.source} · ${e.inferenceDelegate} · profile ${e.inputProfile} · decoded ${e.decodedSize?e.decodedSize.width+' × '+e.decodedSize.height:'—'} · input ${e.inferenceInputSize?e.inferenceInputSize.width+' × '+e.inferenceInputSize.height:'—'}`:'No vision session yet.');const m=observationMetrics?.snapshot();if(!m){setText('qualitySummary','No vision session yet.');return;}const total=Object.values(m.durationMs).reduce((a,b)=>a+b,0);const unknown=m.durationMs.unknown||0;const top=Object.entries(m.reasonDurationMs).filter(([k])=>!['forward','off_center','both_eyes_closed'].includes(k)).sort((a,b)=>b[1]-a[1]).slice(0,2).map(([k,v])=>k.replaceAll('_',' ')+': '+(v/1000).toFixed(1)+' s').join(' · ');setText('qualitySummary','All observed UNKNOWN: '+(total?(100*unknown/total).toFixed(1)+'%':'—')+' | Calibrated UNKNOWN: '+(m.calibratedUnknownFraction===null?'—':(100*m.calibratedUnknownFraction).toFixed(1)+'%')+' | Uncalibrated: '+(m.uncalibratedMs/1000).toFixed(1)+' s | Gaps: '+(m.unobservedGapMs/1000).toFixed(1)+' s'+(top?' | '+top:''));}
const QUALITY_GUIDANCE={
 both_apertures_low:'Both eye apertures are below the calibrated visibility limit. Check lighting, camera height, and natural eyelid visibility.',
 aperture_a_low:'Eye A aperture is below the calibrated visibility limit. Check angle, glare or partial obstruction.',
 aperture_b_low:'Eye B aperture is below the calibrated visibility limit. Check angle, glare or partial obstruction.',
 lid_only_not_confirmed:'Iris unavailable; eyelid evidence does not meet the calibrated bilateral closure rule.',
 eye_disagreement:'Eye landmarks disagree. Check glare, eyewear and camera angle.',
 head_x_transition:'Horizontal head proxy is between the forward and off-center limits.',
 head_y_transition:'Vertical head proxy is between the forward and off-center limits.',
 eye_x_transition:'Horizontal eye proxy is between the forward and off-center limits.',
 eye_y_transition:'Vertical eye proxy is between the forward and off-center limits.',
 multiple_transition_axes:'Several gaze proxies are in the uncertain transition band.',
 invalid_geometry:'Incomplete or implausible face landmarks. Keep the whole face in view.',
 multiple_faces:'Multiple faces in the observation region. Select a region only if it unambiguously contains the driver.',
 ambiguous_driver_zone:'Face crosses the selected region boundary or its position is uncertain.',
 no_face:'No face detected. Check the camera view.',
 driver_outside_zone:'The face is outside the selected driver region.',
 calibration_required:'Use Calibrate forward with a natural forward gaze.',
 stale_inference:'Inference is too old to use; recalibration is required.'
};
function showQualityDetail(detail){
 setText('qualityDetail',QUALITY_GUIDANCE[detail]||'Observation available. This is a relative proxy, not verified gaze accuracy.');
}
function refreshTrial(){
 const ready=!!base&&['camera','video'].includes(mode),s=guidedTrial?.snapshot();
 $('trialStart').disabled=!ready||!!s?.active;$('trialTarget').disabled=!!s?.active;$('trialCancel').disabled=!s?.active;
 if(s?.active){const a=s.active;setText('trialStatus',a.elapsedMs<1000?'Settle on target: '+a.target+' · recording begins shortly':'Recording '+a.target+' · '+Math.max(0,Math.ceil((4000-a.elapsedMs)/1000))+' s');}
 else if(!ready)setText('trialStatus','Connect and calibrate forward before recording a sample.');
 else setText('trialStatus','Choose a target, start, then hold the indicated gaze until the sample completes.');
 const rows=s?.records||[];directionSuggestion=ready?DMS.suggestDirectionMapping(rows,calibrationId):0;
 setText('trialMapping',directionSuggestion===1?'Paired samples suggest driver left = raw image left. Confirm in simulator.':directionSuggestion===-1?'Paired samples suggest driver left = raw image right. Confirm in simulator.':'Record left and right targets in the current calibration for a mapping suggestion.');
 const result=rows.length?rows.slice(-5).reverse().map(r=>r.target+' · '+r.status+(r.reason?' ('+r.reason.replaceAll('_',' ')+')':'')+' · '+Object.entries(r.durationsMs).map(([z,ms])=>z+' '+(ms/1000).toFixed(2)+' s').join(', ')).join(' | '):'No samples recorded.';
 setText('trialResults',result);
}
function cancelTrial(reason){guidedTrial?.cancel(reason);refreshTrial();}
$('trialStart').onclick=()=>{if(base&&['camera','video'].includes(mode))guidedTrial?.start($('trialTarget').value,calibrationId);refreshTrial();};
$('trialCancel').onclick=()=>cancelTrial('operator_cancelled');
function refreshPipelineSummary(){const p=pipelineMetrics?.snapshot();setText('pipelineSummary',p?`Processed ${p.processedFrames} frames · average ${p.averageProcessedFps===null?'—':p.averageProcessedFps.toFixed(1)} FPS · skipped browser presentations ${p.skippedPresentations??'unavailable'} · non-inference p95 ${p.otherProcessing?p.otherProcessing.p95Ms.toFixed(1)+' ms':'—'}`:'No processing measurements yet.');}
function show(r,publishUnknown=true){if(publishUnknown&&(r.state==='UNKNOWN'||r.state==='FAULT'))simulatorPublish('unknown',r);setText('speedActual',r.speedKmh===null?'Unavailable (strict fallback)':`${r.speedKmh} km/h (simulated)`);setText('potentialLimit',(r.potentialMs/1000).toFixed(2));setText('warningLimit',(r.warningMs/1000).toFixed(2));setText('criticalLimit',(r.criticalMs/1000).toFixed(2));setText('cumulativeLimit',(r.cumulativeLimitMs/1000).toFixed(2)); setText('state',r.state.replaceAll('_',' '));$('state').dataset.state=r.state;setText('reason',r.reason);setText('activeWarning',r.activeWarning?`Unresolved warning: ${r.activeWarning.replaceAll('_',' ')}`:'No unresolved warning');setText('away',(r.awayMs/1000).toFixed(2));setText('cumulative',(r.cumulativeMs/1000).toFixed(2));setText('closure',(r.closureMs/1000).toFixed(2));const key=JSON.stringify([mode,r.state,r.reason,r.activeWarning,r.speedStatus,r.speedKmh,r.warningMs,r.potentialMs,r.criticalMs,r.cumulativeLimitMs]);if(key!==prevState){prevState=key;log.unshift({time:new Date().toISOString(),mode,state:r.state,reason:r.reason,awayMs:r.awayMs,closureMs:r.closureMs,cumulativeMs:r.cumulativeMs,activeWarning:r.activeWarning,speedKmh:r.speedKmh,speedStatus:r.speedStatus,speedSource:r.speedKmh===null?"unavailable":"synthetic",warningMs:r.warningMs,potentialMs:r.potentialMs,criticalMs:r.criticalMs,cumulativeLimitMs:r.cumulativeLimitMs});log=log.slice(0,100);$('events').replaceChildren(...log.slice(0,8).map(x=>{let li=document.createElement('li');li.textContent=`${x.mode} · ${x.state} — ${x.reason}`;return li;}));} }
function unknown(reason,state='UNKNOWN'){engine.reset();show(engine.fail(reason,state));}
function closeModel(m){try{m?.close();}catch(e){console.warn(e);}}
function stop(reason='Stopped',state='UNKNOWN'){const prior=engine.output.activeWarning;if(visionEvidence&&['camera','video'].includes(mode)){visionEvidence.active=false;visionEvidence.calibrationValidAtEnd=!!base;refreshQualitySummary();refreshPipelineSummary();}epoch++;cameraDiscovery++;if(frameRequest!==null){video.cancelVideoFrameCallback?.(frameRequest);frameRequest=null;}clearTimeout(timer);clearInterval(watchdog);mode='idle';guidedTrial?.cancel('session_stopped');$('quality').textContent='Not observing';setText('qualityDetail','Not observing.');if(stream)stream.getTracks().forEach(t=>t.stop());stream=null;video.onended=null;video.onerror=null;video.pause();video.srcObject=null;video.removeAttribute('src');video.load();if(url)URL.revokeObjectURL(url);url=null;closeModel(model);model=null;base=null;samples=null;ctx.clearRect(0,0,canvas.width,canvas.height);$('cameraView').hidden=true;$('simView').hidden=false;$('calibrate').disabled=true;setText('fps','—');$('pipelineP95').textContent='—';$('simObservation').textContent='Idle';$('result').textContent='';engine.reset();const r=engine.fail(reason,state);if(state==='FAULT'&&prior)r.activeWarning=prior;show(r);status(reason);refreshTrial();}
function runSimulation(s){stop();mode='simulation';let id=epoch,t=0,i=0,elapsed=0;status('SIMULATED observations — no camera or AI model.');$('simView').hidden=false;function tick(){if(id!==epoch)return;let [obs,duration,kmh=50]=s.steps[i];$('simObservation').textContent=obs;show(engine.step(obs,t,kmh===null?null:{kmh,atMs:t}));t+=100;elapsed+=100;if(elapsed>=duration){i++;elapsed=0;}if(i===s.steps.length){$('result').textContent=`Expected ${s.expect}; observed ${engine.output.state} — ${s.expect===engine.output.state?'PASS':'FAIL'}`;status('Simulation completed.');return;}timer=setTimeout(tick,100);}tick();}
function manual(obs){if(mode!=='manual'){stop();mode='manual';status('Manual synthetic observations.');let id=epoch,t=0;function tick(){if(id!==epoch)return;show(engine.step($('manual').value,t,manualSpeed(t)));$('simObservation').textContent=$('manual').value;t+=100;timer=setTimeout(tick,100);}tick();}}

let cameraDiscovery=0;
function cameraReport(message){$('cameraReport').textContent=message;}
// Show the media element before playback; Safari may defer hidden video presentation.
function revealVideo(){video.muted=true;video.playsInline=true;$('cameraView').hidden=false;$('simView').hidden=true;}

// Live-camera compatibility only. Recorded video retains the native media timestamp.
// A presentation clock is not a sensor exposure timestamp. Require BOTH a newer
// presentation counter and advancing video.currentTime; never synthesize time
// from wall time or count a repeated counter. Stick to one fallback per session.
function cameraFrameClock(live){
 let last=-1,nativeLast=-1,acceptedClock=null,acceptedPresentation=null,acceptedFrames=null,fallback=null,offset=0;
 return function(metadata,videoSeconds){
  const native=metadata.mediaTime*1000,c=videoSeconds*1000,p=metadata.presentedFrames,pt=metadata.presentationTime;
  if(!Number.isFinite(native)||native<0||native<nativeLast)throw Error('Invalid or backwards video timestamp.');
  const counter=live&&Number.isSafeInteger(p)&&p>=0;
  const validClock=live&&Number.isFinite(c)&&c>=0;
  const validPresentation=live&&Number.isFinite(pt)&&pt>=0;
  if(counter&&acceptedFrames!==null&&p<acceptedFrames)throw Error('Backwards presentation counter.');
  const newFrame=counter&&acceptedFrames!==null&&p>acceptedFrames;
  let stamp=native,switched=false;
  if(fallback){
   const current=fallback==='presentation'?pt:c;
   const prior=fallback==='presentation'?acceptedPresentation:acceptedClock;
   if(!counter||!(fallback==='presentation'?validPresentation:validClock)||prior===null)throw Error('Presentation clock unavailable.');
   if(current<prior)throw Error('Backwards presentation clock.');
   if(!newFrame||current===prior)return null;
   stamp=current+offset;
  }else if(native===nativeLast){
   if(!newFrame)return null;
   // Prefer compositor presentation timestamps, which can advance per frame
   // even when privacy rounding makes currentTime coarse. No invented sensor time.
   if(validPresentation&&acceptedPresentation!==null&&pt>acceptedPresentation){
    fallback='presentation';offset=last-acceptedPresentation;stamp=pt+offset;
   }else if(validClock&&acceptedClock!==null&&c>acceptedClock){
    fallback='video';offset=last-acceptedClock;stamp=c+offset;
   }else return null;
   switched=true;
  }else if(counter&&acceptedFrames!==null&&p===acceptedFrames)return null;
  if(!Number.isFinite(stamp)||stamp<last)throw Error('Invalid or backwards effective frame clock.');
  if(stamp===last)return null;
  nativeLast=native;last=stamp;
  acceptedClock=validClock?c:null;acceptedPresentation=validPresentation?pt:null;acceptedFrames=counter?p:null;
  return {stamp,switched,source:fallback?'experimental presentation clock':'native media timestamp',detail:fallback==='presentation'?'compositor presentationTime':fallback==='video'?'video.currentTime':'mediaTime'};
 };
}

function cameraConstraints(){
 const video={width:{ideal:640},height:{ideal:480},frameRate:{ideal:30}};
 const selected=$('cameraDevice').value;if(selected)video.deviceId={exact:selected};
 return {video,audio:false};
}
async function discoverCameras(){
 const serial=++cameraDiscovery,select=$('cameraDevice'),previous=select.value;
 if(!window.isSecureContext||typeof navigator.mediaDevices?.enumerateDevices!=='function'){
  cameraReport('Device listing unavailable in this browser context. Use an approved secure context.');return;
 }
 try{
  const devices=await navigator.mediaDevices.enumerateDevices();if(serial!==cameraDiscovery)return;
  const cameras=devices.filter(d=>d.kind==='videoinput'&&typeof d.deviceId==='string'&&d.deviceId);
  select.replaceChildren(new Option('Browser default',''));
  cameras.forEach((d,i)=>select.add(new Option(d.label||'Camera '+(i+1),d.deviceId)));
  if(cameras.some(d=>d.deviceId===previous))select.value=previous;
  cameraReport(cameras.length+' selectable camera(s) reported. Labels and devices may be hidden until permission is granted; listing alone does not establish compatibility.');
 }catch(e){if(serial===cameraDiscovery)cameraReport('Device listing failed. Check browser permissions.');}
}
function describeCamera(tr){
 const s=tr.getSettings?.()||{};
 const w=Number.isFinite(s.width)?s.width:video.videoWidth,h=Number.isFinite(s.height)?s.height:video.videoHeight;
 const rate=Number.isFinite(s.frameRate)?'; negotiated '+s.frameRate+' fps':'';
 return (w>0&&h>0?w+' × '+h+' decoded video pixels':'resolution unavailable')+rate;
}
function cameraTrackError(tracks){
 if(tracks.length!==1)return 'Expected exactly one video track.';
 if(tracks[0].readyState!=='live')return 'Camera track is not live.';
 if(tracks[0].muted)return 'Camera track is already muted.';
 return null;
}
async function probeCamera(){
 stop();cameraDiscovery++;const id=epoch;mode='probe-loading';
 if(!window.isSecureContext||typeof navigator.mediaDevices?.getUserMedia!=='function'||typeof video.requestVideoFrameCallback!=='function'){
  stop('Camera probe unavailable in this browser context.','FAULT');cameraReport('Probe blocked: camera API or frame callbacks unavailable.');return;
 }
 cameraReport('Probe running: waiting for camera permission; no external model or inference.');
 const fail=(message)=>{if(id===epoch){stop(message,'FAULT');cameraReport('Probe failed: '+message);}};
 let stage='camera permission or stream acquisition';
 timer=setTimeout(()=>fail('Camera probe timed out during '+stage+'.'),15000);
 try{
  const candidate=await navigator.mediaDevices.getUserMedia(cameraConstraints());
  if(id!==epoch){candidate.getTracks().forEach(tr=>tr.stop());return;}
  stream=candidate;const tracks=stream.getVideoTracks();
  const trackError=cameraTrackError(tracks);if(trackError){fail(trackError);return;}
  const tr=tracks[0];
  tr.addEventListener('ended',()=>fail('Camera disconnected.'));
  tr.addEventListener('mute',()=>fail('Camera track muted.'));
  stage='video playback';revealVideo();video.srcObject=stream;
  await video.play();if(id!==epoch)return;
  stage='decoded frame delivery';mode='probe';
  status('Checking decoded camera frames; attention inference is disabled.');
  let count=0,last=-1,clockSource='native media timestamp';const readClock=cameraFrameClock(true);
  function onFrame(now,metadata){
   frameRequest=null;if(id!==epoch)return;
   try{
    const observation=readClock(metadata,video.currentTime);
    if(!observation){frameRequest=video.requestVideoFrameCallback(onFrame);return;}
    const {stamp,switched,source}=observation;clockSource=source+' ('+observation.detail+')';
    if(switched){count=0;last=-1;}
    if(stamp!==last){
     if(video.videoWidth>0&&video.videoHeight>0){count=last>=0&&stamp-last>DMS.DEFAULTS.maxGapMs?1:count+1;}
     else count=0;
     last=stamp;
    }
    if(count>=3){
     const result=describeCamera(tr);stop('Camera probe completed; stream released.');
     cameraReport('Probe passed: 3 distinct decoded frames; '+result+'; '+clockSource+'. Stream released. Not a performance or vision-accuracy test.');return;
    }
    frameRequest=video.requestVideoFrameCallback(onFrame);
   }catch(e){fail('Unable to inspect decoded frames: '+e.message);}
  }
  frameRequest=video.requestVideoFrameCallback(onFrame);
 }catch(e){fail('Camera access or playback failed ('+(e?.name||'Error')+').');}
}

const SDK='https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21';const MODEL='https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';
async function start(kind,file){stop();const id=epoch;calibrationSummary=null;observationMetrics=null;pipelineMetrics=null;visionEvidence=null;guidedTrial=null;refreshQualitySummary();refreshTrial();$('calibrationReport').textContent='No calibration attempt yet.';mode='loading';setText('delegateActual','Starting…');if(!$('consent').checked){stop('Please approve the external model download first.','FAULT');return;}if(typeof video.requestVideoFrameCallback!=='function'){stop('Browser does not support verified video-frame callbacks. Try a newer approved browser.','FAULT');return;}if(kind==='camera'&&(!window.isSecureContext||!navigator.mediaDevices?.getUserMedia)){stop('Camera API unavailable. Use approved HTTPS or localhost; local file access varies by browser.','FAULT');return;}
 status('Loading pinned vision runtime and model. No camera opened yet.');let loaded;let timeout=setTimeout(()=>{if(id===epoch)stop('Model startup timed out. Check network and retry.','FAULT');},45000);try{
 const {FilesetResolver,FaceLandmarker}=await import(SDK+'/vision_bundle.mjs');if(id!==epoch)return;
 const resolver=await FilesetResolver.forVisionTasks(SDK+'/wasm');if(id!==epoch)return;
 const requestedDelegate=$('inferenceDelegate').value,inputProfile=$('inputProfile').value;
 let inferenceDelegate=requestedDelegate==='CPU'?'CPU':'GPU',fallbackReason=null;
 const makeModel=delegate=>FaceLandmarker.createFromOptions(resolver,{baseOptions:{modelAssetPath:MODEL,delegate},runningMode:'VIDEO',numFaces:2,minFaceDetectionConfidence:.65,minFacePresenceConfidence:.65,minTrackingConfidence:.65});
 try{loaded=await makeModel(inferenceDelegate);}catch(e){if(id!==epoch)return;if(requestedDelegate!=='AUTO')throw e;fallbackReason='GPU initialization failed';inferenceDelegate='CPU';status('GPU unavailable; attempting CPU initialization.');loaded=await makeModel('CPU');}
 if(id!==epoch){closeModel(loaded);return;}model=loaded;loaded=null;
 setText('delegateActual',inferenceDelegate+(fallbackReason?' (CPU fallback after GPU initialization failed)':''));
 status(kind==='camera'?'Waiting for camera permission…':'Preparing local video…');if(kind==='camera'){let candidate=await navigator.mediaDevices.getUserMedia(cameraConstraints());if(id!==epoch){candidate.getTracks().forEach(t=>t.stop());return;}stream=candidate;const tracks=stream.getVideoTracks(),trackError=cameraTrackError(tracks);if(trackError)throw Error(trackError);for(const tr of tracks){tr.addEventListener('ended',()=>{if(id===epoch)stop('Camera disconnected.','FAULT');});tr.addEventListener('mute',()=>{if(id===epoch)stop('Camera track muted. Restart required.','FAULT');});}revealVideo();video.srcObject=stream;}else{revealVideo();url=URL.createObjectURL(file);video.src=url;}
 await video.play();if(id!==epoch)return;if(kind==='camera')cameraReport('Last live acquisition: '+describeCamera(stream.getVideoTracks()[0])+'. Not a hardware qualification.');mode=kind;visionEvidence={source:kind,sessionEpoch:id,driverZone:$('driverZone').value,requestedDelegate,inferenceDelegate,fallbackReason,inputProfile,decodedSize:null,inferenceInputSize:null,overlayInitiallyEnabled:$('landmarkOverlay').checked,active:true,startedAt:new Date().toISOString(),calibrationValidAtEnd:null};observationMetrics=new DMS.ObservationMetrics();guidedTrial=new DMS.GuidedObservationTrial();pipelineMetrics=new DMS.PipelineMetrics(kind);$('pipelineP95').textContent='—';calibrationSummary=null;$('calibrationReport').textContent='No calibration attempt yet.';$('quality').textContent='Waiting for observations…';lastFrame=performance.now();lastMedia=-1;lastInference=0;stalled=false;$('cameraView').hidden=false;$('simView').hidden=true;$('calibrate').disabled=false;status('Look straight at the intended forward reference and select Calibrate. Stationary test only.');unknown('Calibration required');
 const readClock=cameraFrameClock(kind==='camera');let frameWidth=null,frameHeight=null,overlayWasDrawn=false;let faceContinuity=new DMS.FaceContinuity();let inputCanvas=null,inputContext=null;
 const interrupt=(reason)=>{cancelTrial('vision_interrupted');engine.prev='unknown';engine.run=0;engine.episodeFactor=null;engine.recovery=0;show(engine.fail(reason,'FAULT'));};
 watchdog=setInterval(()=>{if(id===epoch&&performance.now()-lastFrame>500&&!stalled){stalled=true;const pending=!!samples&&!base;samples=pending?new DMS.CalibrationWindow():null;base=null;observationMetrics?.interrupt('watchdog_stall');$('quality').textContent='Frame stream stalled';interrupt('No fresh frames; recalibration required');setText('fps','—');ctx.clearRect(0,0,canvas.width,canvas.height);status(pending?'Frame stream stalled. Requested calibration will restart on fresh frames.':'Frame stream stalled. Recalibrate when frames resume.');}},100);
 function loop(now,metadata){frameRequest=null;if(id!==epoch)return;const callbackStart=performance.now();try{
  const observation=readClock(metadata,video.currentTime);
  if(!observation){frameRequest=video.requestVideoFrameCallback(loop);return;}
  const media=observation.stamp;
  if(observation.switched){const pending=!!samples&&!base;base=null;samples=pending?new DMS.CalibrationWindow():null;observationMetrics?.interrupt('timestamp_fallback');interrupt('Camera timestamp fallback; recalibration required');cameraReport('Live acquisition uses experimental presentation clock: '+observation.detail+' (not sensor time). Stationary prototype only.');status(pending?'Camera timestamp fallback activated. Restarting requested calibration.':'Camera timestamp fallback activated. Recalibrate.');}
  const wall=performance.now(),gap=lastMedia>=0&&(media-lastMedia>DMS.DEFAULTS.maxGapMs||wall-lastFrame>500);
  if(gap||stalled){const pending=!!samples&&!base;base=null;samples=pending?new DMS.CalibrationWindow():null;observationMetrics?.interrupt('frame_discontinuity');interrupt('Frame discontinuity; recalibration required');status(pending?'Frame stream interrupted. Restarting requested calibration.':'Frame stream interrupted. Recalibrate.');}
  stalled=false;lastMedia=media;lastFrame=wall;
  const w=video.videoWidth,h=video.videoHeight;
  if(!Number.isInteger(w)||!Number.isInteger(h)||w<=0||h<=0)throw Error('Invalid decoded frame dimensions.');
  if(frameWidth!==null&&(w!==frameWidth||h!==frameHeight)){
   base=null;samples=null;observationMetrics?.interrupt('resolution_change');
   interrupt('Frame dimensions changed; recalibration required');
   status('Video resolution changed. Recalibrate.');
  }
  frameWidth=w;frameHeight=h;
  const size=DMS.inferenceInputSize(w,h,inputProfile);let input=video;
  if(size.width!==w||size.height!==h){
   if(!inputCanvas){inputCanvas=document.createElement('canvas');inputContext=inputCanvas.getContext('2d',{alpha:false});if(!inputContext)throw Error('Inference resize canvas unavailable.');}
   if(inputCanvas.width!==size.width||inputCanvas.height!==size.height){inputCanvas.width=size.width;inputCanvas.height=size.height;}
   inputContext.drawImage(video,0,0,size.width,size.height);input=inputCanvas;
  }
  if(visionEvidence.decodedSize?.width!==w||visionEvidence.decodedSize?.height!==h){visionEvidence.decodedSize={width:w,height:h};visionEvidence.inferenceInputSize=size;}
  const inferenceStart=performance.now(),result=model.detectForVideo(input,media),inferenceMs=performance.now()-inferenceStart;
  const processingMs=performance.now()-callbackStart;
  if(!DMS.processingFresh(processingMs)){
   const pending=!!samples&&!base;base=null;samples=pending?new DMS.CalibrationWindow():null;faceContinuity=new DMS.FaceContinuity();
   observationMetrics.interrupt('stale_inference');observationMetrics.record(media,'unknown','stale_inference',false);cancelTrial('stale_inference');showQualityDetail('stale_inference');
   show(engine.step('fault',media,manualSpeed(media)));
   setText('quality','stale inference');setText('fps','—');lastInference=0;
   if(overlayWasDrawn){ctx.clearRect(0,0,canvas.width,canvas.height);overlayWasDrawn=false;}
   pipelineMetrics.record(callbackStart,inferenceMs,performance.now()-callbackStart,metadata.presentedFrames);
   refreshQualitySummary();refreshPipelineSummary();const p=pipelineMetrics.snapshot().callbackToDecision;setText('pipelineP95',p?p.p95Ms.toFixed(1)+' ms':'—');
   status(pending?'Inference exceeded the freshness limit. Restarting requested calibration on fresh frames.':'Inference exceeded the freshness limit. Recalibrate on fresh frames.');
   frameRequest=video.requestVideoFrameCallback(loop);return;
  }
  const faces=result.faceLandmarks||[],selected=DMS.selectDriverFace(faces,$('driverZone').value),face=selected.landmarks;const spatial=DMS.spatialSignature(face);const f=spatial?DMS.features(face,size.width,size.height):null;const selectedCount=face?1:selected.reason==='multiple_faces'||selected.reason==='ambiguous_driver_zone'?2:0;
  if(faceContinuity.update(media,!!f&&(!f.lidOnly||DMS.classify(f,base)==='closed'),!!spatial,spatial)&&base){base=null;samples=null;const reason=faceContinuity.reason;observationMetrics?.note(reason);interrupt(reason==='face_discontinuity'?'Discontinuous face return; recalibration required':'Prolonged face loss; recalibration required');status(reason==='face_discontinuity'?'Face returned at an inconsistent position. Recalibrate.':'Face geometry lost for an extended interval. Recalibrate.');}
  const drawOverlay=!!f&&$('landmarkOverlay').checked;
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}else if(drawOverlay||overlayWasDrawn)ctx.clearRect(0,0,canvas.width,canvas.height);
  overlayWasDrawn=drawOverlay;
  if(drawOverlay){ctx.fillStyle='#51e4c4';ctx.beginPath();for(const p of face){if(!Number.isFinite(p.x)||!Number.isFinite(p.y))continue;const x=p.x*canvas.width,y=p.y*canvas.height;ctx.moveTo(x+1.3,y);ctx.arc(x,y,1.3,0,Math.PI*2);}ctx.fill();}
  if(samples){
   const observation=samples.update(f,media,selectedCount,spatial);
   calibrationSummary=samples.snapshot();
   setText('calibrationReport',`${calibrationSummary.validSamples} valid frames · ${(calibrationSummary.validMs/1000).toFixed(1)} s valid evidence · ${calibrationSummary.resets} resets · ${calibrationSummary.windowRejected} rejected in current window`);
   if(observation.base){base=observation.base;calibrationId++;directionSuggestion=0;samples=null;status('Calibration completed. Off-center visual proxy active.');}
   else if(observation.reason)status('Calibration waiting: '+observation.reason+'. Retrying automatically.');
   else status(`Calibrating: ${calibrationSummary.validSamples} valid frames / 20 minimum; ${(calibrationSummary.validMs/1000).toFixed(1)} / 2.0 s of valid evidence. Look forward.`);
  }
  const obs=DMS.classify(f,base),quality=selected.reason||DMS.observationReason(f,base,selectedCount,obs);const detail=DMS.observationDetail(f,base,quality),rawZone=DMS.directionalProxy(f,base,obs,1);observationMetrics.record(media,obs,quality,!!base,detail);setText('quality',quality.replaceAll('_',' '));showQualityDetail(detail);if(guidedTrial.record(media,rawZone,detail,!!base)||$('trialStart').disabled!==!base)refreshTrial();if(observationMetrics.frames===1||observationMetrics.frames%15===0)refreshQualitySummary();const r=engine.step(obs,media,manualSpeed(media));show(r,false);simulatorPublish(r.state==='UNKNOWN'||r.state==='FAULT'?'unknown':rawZone,r,callbackStart,!!base);setText('fps',lastInference?(1000/(wall-lastInference)).toFixed(1):'—');lastInference=wall;
  pipelineMetrics.record(callbackStart,inferenceMs,performance.now()-callbackStart,metadata.presentedFrames);
  if(pipelineMetrics.frames===1||pipelineMetrics.frames%30===0){refreshPipelineSummary();const p=pipelineMetrics.snapshot().callbackToDecision;$('pipelineP95').textContent=p?p.p95Ms.toFixed(1)+' ms':'—';}
  frameRequest=video.requestVideoFrameCallback(loop);
 }catch(e){stop('Vision processing failed: '+e.message,'FAULT');}}
 video.onended=()=>{if(id===epoch)stop('Recording completed.');};video.onerror=()=>{if(id===epoch)stop('Video source failed.','FAULT');};frameRequest=video.requestVideoFrameCallback(loop);

 }catch(e){if(id===epoch)stop('Cannot start vision: '+e.message,'FAULT');else if(loaded)closeModel(loaded);}finally{clearTimeout(timeout);}}
$('inputProfile').onchange=()=>{if(['loading','camera','video'].includes(mode))stop('Inference input resolution changed. Start a new session and recalibrate.','FAULT');};$('inferenceDelegate').onchange=()=>{if(['loading','camera','video'].includes(mode))stop('Inference backend changed. Start a new session and recalibrate.','FAULT');setText('delegateActual','Not running');};$('driverZone').onchange=()=>{if(['loading','camera','video'].includes(mode))stop('Driver zone changed. Start a new session and recalibrate.','FAULT');};$('consent').onchange=()=>{if(!$('consent').checked&&['loading','camera','video'].includes(mode))stop('External vision consent withdrawn; camera/video stopped.','FAULT');};$('speed').oninput=()=>{$('speedValue').textContent=$('speed').value+' km/h';};$('run').onclick=()=>runSimulation(DMS.scenarios[Number($('scenario').value)]);$('manual').onchange=()=>manual();$('manualStart').onclick=()=>manual();$('stop').onclick=()=>{const probing=mode==='probe'||mode==='probe-loading';stop();if(probing)cameraReport('Probe cancelled; any late camera stream will be released.');};$('live').onclick=()=>start('camera');$('discoverCameras').onclick=()=>discoverCameras();$('probeCamera').onclick=()=>probeCamera();$('file').onchange=e=>{let f=e.target.files[0];if(f)start('video',f);e.target.value='';};$('calibrate').onclick=()=>{if(!['camera','video'].includes(mode))return;base=null;cancelTrial('operator_calibration');observationMetrics?.interrupt('operator_calibration');samples=new DMS.CalibrationWindow();calibrationSummary=samples.snapshot();$('calibrationReport').textContent='Starting calibration…';engine.prev='unknown';engine.run=0;engine.episodeFactor=null;engine.recovery=0;show(engine.fail('Calibration in progress'));status('Hold a natural forward gaze for at least 2 seconds.');};$('export').onclick=()=>{let u=URL.createObjectURL(new Blob([JSON.stringify({prototype:'0.4.0-rc.1',buildFingerprint:document.querySelector('meta[name="dms-build"]').content,currentMode:mode,visionEvidence:visionEvidence?{...visionEvidence,calibrationCurrentlyValid:visionEvidence.active&&!!base,calibrationId:base?calibrationId:null,overlayAtExport:$('landmarkOverlay').checked}:null,calibration:calibrationSummary,observationMetrics:observationMetrics?.snapshot()??null,pipelineMetrics:pipelineMetrics?.snapshot()??null,guidedObservation:guidedTrial?.snapshot()??null,events:[...log].reverse()},null,2)],{type:'application/json'}));let a=document.createElement('a');a.href=u;a.download='dms-events.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);};document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode!=='idle')stop('Paused because page became hidden. Restart required.','FAULT');});window.addEventListener('pagehide',()=>{if(mode!=='idle')stop('Page closed.');});for(let i=0;i<DMS.scenarios.length;i++)$('scenario').add(new Option(DMS.scenarios[i].name,i));show(engine.output);

// A focused embedded presentation, using the same real camera controls and handlers.
// The standalone DMS page retains its original layout. No permission is requested by opening this panel.
if(simulatorEmbedded){
 const replay=new URLSearchParams(location.search).get('source')==='video';
 const main=document.querySelector('main'),quick=document.createElement('section'),details=document.createElement('details');
 quick.id='embeddedQuick';quick.setAttribute('aria-label',replay?'Video replay controls':'Live camera controls');
 const heading=document.createElement('h2');heading.textContent=replay?'Video replay':'Camera connection';quick.append(heading);
 const step=document.createElement('p');step.className='embedded-step';step.textContent=replay?'1. Approve the model download. 2. Choose a test video. 3. Calibrate forward.':'1. Choose or probe a camera. 2. Approve the model download. 3. Start camera. 4. Calibrate forward.';quick.append(step);
 const move=(id,target=quick)=>target.append($(id));
 const label=(id,target=quick)=>{const el=document.querySelector('label[for="'+id+'"]');if(el)target.append(el);move(id,target);};
 const controls=(...ids)=>{const group=document.createElement('div');group.className='controls embedded-buttons';ids.forEach(id=>move(id,group));quick.append(group);};
 if(!replay){label('cameraDevice');controls('discoverCameras','probeCamera');move('cameraReport');}
 quick.append($('consent').closest('label'));
 if(replay){label('file');controls('calibrate','stop');}else controls('live','calibrate','stop');
 move('message');move('calibrationReport');
 const preview=document.createElement('div');preview.className='embedded-preview';move('cameraView',preview);quick.append(preview);
 const metrics=document.createElement('div');metrics.className='embedded-status';move('state',metrics);move('quality',metrics);quick.append(metrics);move('qualityDetail');move('guidedObservation');
 const settings=document.createElement('details');settings.className='embedded-settings';const settingsHeading=document.createElement('summary');settingsHeading.textContent='Camera performance settings (CPU by default)';settings.append(settingsHeading);label('inferenceDelegate',settings);label('inputProfile',settings);label('driverZone',settings);settings.append($('landmarkOverlay').closest('label'));move('delegateActual',settings);quick.append(settings);
 controls('export');
 const summary=document.createElement('summary');summary.textContent='Advanced DMS diagnostics';details.append(summary);
 const grid=main.querySelector('.grid');details.append(grid);
 main.replaceChildren(quick,details);
 document.documentElement.classList.add('simulator-embedded');
}
