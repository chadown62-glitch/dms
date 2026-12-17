"""Browser smoke test: local fixture and browser-emulated camera; no hardware or external models."""
import json
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
root=Path(__file__).resolve().parents[1]
files={"/Simulator.html":("Simulator.html","text/html"),"/src/simulator_core.js":("src/simulator_core.js","application/javascript"),"/src/simulator_ui.js":("src/simulator_ui.js","application/javascript"),"/src/core.js":("src/core.js","application/javascript"),"/src/simulator_supervision.js":("src/simulator_supervision.js","application/javascript"),"/src/simulator_vehicle.js":("src/simulator_vehicle.js","application/javascript"),"/DMS.html":("DMS.html","text/html")}
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"),args=["--use-fake-device-for-media-stream","--use-fake-ui-for-media-stream"])
    page=browser.new_page(viewport={"width":1280,"height":900})
    errors=[]; unexpected=[]
    page.on("pageerror",lambda e: errors.append(str(e)))
    def route(r):
        from urllib.parse import urlparse
        u=urlparse(r.request.url)
        if u.netloc=="localhost:8765" and u.path in files:
            path,mime=files[u.path]
            r.fulfill(status=200,body=(root/path).read_bytes(),content_type=mime)
        else:
            unexpected.append(r.request.url)
            r.abort()
    page.route("**/*",route)
    page.clock.install()
    page.goto("http://localhost:8765/Simulator.html")
    expect(page.locator("#lane")).to_have_text("2 / 3")
    expect(page.locator("#status")).to_contain_text("Paused")
    expect(page.locator("#cameraLaunch")).to_be_visible()
    expect(page.locator("#audioTest")).to_be_disabled()
    page.locator("#offlineChecks").click()
    expect(page.locator("#offlineResult")).to_have_text("8 / 8 offline checks passed")
    expect(page.locator("#left")).to_be_disabled()
    expect(page.locator("#alertPanel")).to_have_attribute("data-severity","paused")
    assert page.locator("#warning").bounding_box()["y"] < 300
    assert page.locator("#cameraLaunch").bounding_box()["y"] < 300
    # Full stationary driving view fits above the fold at a common laptop viewport.
    page.evaluate("scrollTo(0,0)")
    assert page.locator("#scene").evaluate("c=>{const r=c.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight+1}")
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    expect(page.locator('.header-nav a[href="#drivePanel"]')).to_have_attribute("aria-current","location")
    page.locator('.header-nav a[href="#audioPanel"]').click()
    expect(page.locator('.header-nav a[href="#audioPanel"]')).to_have_attribute("aria-current","location")
    page.locator('.header-nav a[href="#drivePanel"]').click()
    expect(page.locator('.header-nav a[href="#drivePanel"]')).to_have_attribute("aria-current","location")
    page.evaluate("scrollTo(0,0)")
    assert page.locator("#scene").evaluate("(c)=>{const a=c.getContext('2d').getImageData(100,50,1,1).data;return a[3]===255;}")
    expect(page.locator("#sceneQuality")).to_have_value("auto")
    assert page.locator("#scene").evaluate("c=>c.width===960&&c.height===540")
    page.locator("#sceneQuality").select_option("eco")
    page.clock.run_for(70)
    assert page.locator("#scene").evaluate("c=>c.width===768&&c.height===432")
    expect(page.locator("#renderStatus")).to_contain_text("20 FPS visual cap")
    page.locator("#sceneQuality").select_option("auto")
    page.clock.run_for(70)
    assert page.locator("#scene").evaluate("c=>c.width===960&&c.height===540")
    Path("artifacts").mkdir(exist_ok=True)
    page.screenshot(path="artifacts/simulator-dashboard.png",full_page=True)
    page.locator("#start").click()
    page.locator("#gaze").select_option("left")
    page.clock.run_for(300)
    expect(page.locator("#leftCheck")).to_have_text("Recent check observed")
    page.locator("#left").click()
    page.clock.run_for(1500)
    expect(page.locator("#lane")).to_have_text("1 / 3")
    expect(page.locator("#maneuver")).to_have_text("—")
    page.locator("#gaze").select_option("forward")
    page.locator("#right").click()
    page.clock.run_for(420)
    expect(page.locator("#warning")).to_contain_text("CHECK RIGHT")
    expect(page.locator("#alertPanel")).to_have_attribute("data-severity","warning")
    expect(page.locator("#alertEvents")).to_contain_text("lane crossing ahead")
    Path("artifacts").mkdir(exist_ok=True)
    page.screenshot(path="artifacts/simulator-warning-preview.png",full_page=True)
    page.locator("#audio").check()
    expect(page.locator("#audio")).to_be_checked()
    page.locator("#audio").uncheck()
    page.locator("#scene").focus()
    page.clock.run_for(1080)
    expect(page.locator("#lane")).to_have_text("2 / 3")
    page.keyboard.down("ArrowUp")
    page.clock.run_for(1000)
    page.keyboard.up("ArrowUp")
    assert int(page.locator("#speed").inner_text().split()[0].replace(",",""))>50
    page.keyboard.press("Escape")
    expect(page.locator("#status")).to_contain_text("Paused")
    with page.expect_download() as download:
        page.locator("#export").click()
    data=json.loads(Path(download.value.path()).read_text())
    assert data["schema"]=="dms-simulator-context-2"
    assert data["source"]=="simulated_vehicle" and data["perception"]=="synthetic"
    assert sum(e["type"]=="crossing" for e in data["events"])==2
    assert data["paused"]
    assert len(data["offlineChecks"])==8 and all(x["passed"] for x in data["offlineChecks"])
    phases=[(e["key"],e["stage"]) for e in data["alertTimeline"]]
    assert ("LANE_right","preview") in phases and ("LANE_right","crossed") in phases, phases
    assert data["alertTimeline"][-1]["key"]=="PAUSED"
    assert data["audioEvidence"]["enabled"] is False
    assert all(e["kind"] in ("alert","test") for e in data["audioEvidence"]["events"])

    assert [e["type"] for e in data["supervision"]["events"]]==["directional_check_observed","missed_directional_check"],data["supervision"]["events"]
    page.locator("#reset").click()
    expect(page.locator("#lane")).to_have_text("2 / 3")
    expect(page.locator("#speed")).to_have_text("50 km/h · NO LIMIT")
    # Invalid/missing camera bridge cannot qualify a check; no external model requested.
    page.locator("#cameraLaunch").click()
    expect(page.locator("#perception")).to_have_value("camera")
    expect(page.locator("#syntheticControls")).to_be_hidden()
    expect(page.locator("#cameraControls")).to_be_visible()
    assert page.locator("#scene").evaluate("c=>c.width===768&&c.height===432")
    expect(page.locator("#renderStatus")).to_contain_text("20 FPS visual cap")
    page.locator("#start").click()
    page.clock.run_for(200)
    expect(page.locator("#warning")).to_contain_text("UNAVAILABLE")
    page.locator("#right").click()
    page.clock.run_for(650)
    expect(page.locator("#warning")).to_contain_text("RIGHT check not verified")
    # Same-origin bridge contract exercised using injected fixture messages, NOT a camera.
    page.locator("#reset").click()
    expect(page.locator("#orientation")).to_be_disabled()
    page.locator("#start").click()
    frame=page.frame_locator("#dmsFrame")
    expect(frame.locator("#state")).to_be_visible()
    expect(frame.locator("#embeddedQuick")).to_be_visible()
    expect(frame.locator("#live")).to_be_visible()
    expect(frame.locator("#probeCamera")).to_be_visible()
    expect(frame.locator("#consent")).not_to_be_checked()
    expect(frame.locator("#calibrate")).to_be_disabled()
    page.screenshot(path="artifacts/simulator-camera-layout.png",full_page=True)
    assert frame.locator("#live").bounding_box()["y"] < 700, frame.locator("#live").bounding_box()
    expect(page.locator("#cameraHelp")).to_contain_text("Start camera")
    def injection(zone, calibrated=True, offset=0, source="camera", epoch=99, calibration_id=1, suggestion=0):
        frame.locator("body").evaluate("""(el,o)=>{const parent=window.parent;parent.postMessage({
          type:'dms-perception-v1',source:o.source,epoch:o.epoch,zone:o.zone,calibrated:o.calibrated,calibrationId:o.calibration_id,directionSuggestion:o.suggestion,
          tEpochMs:parent.performance.timeOrigin+parent.performance.now()+o.offset,
          state:o.zone==='unknown'?'UNKNOWN':'MONITORING',activeWarning:null,buildFingerprint:'bridge-test-fixture'
        },location.origin)}""",dict(zone=zone,calibrated=calibrated,offset=offset,source=source,epoch=epoch,calibration_id=calibration_id,suggestion=suggestion))
    injection("forward",suggestion=1)
    page.clock.run_for(50)
    expect(page.locator("#applyMapping")).to_be_enabled()
    page.locator("#applyMapping").click()
    expect(page.locator("#orientation")).to_have_value("1")
    page.locator("#sceneQuality").select_option("balanced")
    assert page.locator("#scene").evaluate("c=>c.width===960&&c.height===540")
    expect(page.locator("#orientation")).to_have_value("1")
    page.locator("#sceneQuality").select_option("auto")
    assert page.locator("#scene").evaluate("c=>c.width===768&&c.height===432")
    for _ in range(7):
        injection("left")
        page.clock.run_for(50)
    expect(page.locator("#sourceStatus")).to_contain_text("gaze left")
    expect(page.locator("#rawGaze")).to_contain_text("left (image coordinates)")
    page.locator("#left").click()
    for _ in range(14):
        injection("forward")
        page.clock.run_for(50)
    with page.expect_download() as bridged:
        page.locator("#export").click()
    bridge_data=json.loads(Path(bridged.value.path()).read_text())
    assert bridge_data["perception"]=="camera"
    assert bridge_data["supervision"]["events"][0]["type"]=="directional_check_observed",bridge_data
    assert bridge_data["perceptionBridge"]["buildFingerprint"]=="bridge-test-fixture"
    # New calibration and loss invalidate mapping; no inherited directional credit.
    injection("right",calibration_id=2,suggestion=-1)
    page.clock.run_for(50)
    expect(page.locator("#orientation")).to_have_value("0")
    expect(page.locator("#sourceStatus")).to_contain_text("gaze away")
    expect(page.locator("#applyMapping")).to_be_enabled()
    page.locator("#applyMapping").click()
    expect(page.locator("#orientation")).to_have_value("-1")
    injection("right",calibrated=False,calibration_id=2)
    page.clock.run_for(50)
    expect(page.locator("#orientation")).to_have_value("0")
    expect(page.locator("#orientation")).to_be_disabled()
    injection("right",offset=-1000)
    page.clock.run_for(50)
    expect(page.locator("#warning")).to_contain_text("UNAVAILABLE")
    page.locator("#perception").select_option("synthetic")
    expect(page.locator("#cameraControls")).to_be_hidden()
    expect(page.locator("#syntheticControls")).to_be_visible()
    page.set_viewport_size({"width":390,"height":844})
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    page.locator('.header-nav a[href="#garagePanel"]').click()
    expect(page.locator("#garagePreview")).to_be_visible()
    page.locator("#garage-car").select_option("rally")
    page.locator("#garage-paint").fill("#dc3455")
    page.locator("#garage-wheelStyle").select_option("rally")
    page.locator("#garage-rideHeight").fill("0.25")
    page.locator("#garage-spoiler").select_option("2")
    page.locator("#garage-livery").select_option("electric")
    page.locator("#garage-neon").select_option("violet")
    garage_data=page.evaluate("JSON.parse(localStorage.getItem('dms-garage-settings-v1'))")
    assert garage_data["car"]=="rally" and garage_data["paint"]=="#dc3455"
    assert garage_data["spoiler"]=="2" and garage_data["neon"]=="violet"
    assert page.evaluate("Array.from(document.querySelector('#garagePreview').getContext('2d').getImageData(0,0,480,300).data).some(v => v > 0)")
    page.locator("#garageReset").click()
    expect(page.locator("#garage-car")).to_have_value("coupe")
    page.locator('.header-nav a[href="#drivePanel"]').click()
    page.screenshot(path="artifacts/simulator-mobile.png",full_page=True)
    # Verify measured sporty acceleration, the automatic DCT dashboard and the 500 km/h stunt.
    page.locator("#viewToggle").click()
    expect(page.locator("#viewToggle")).to_have_attribute("aria-pressed","true")
    page.keyboard.press("v")
    expect(page.locator("#viewToggle")).to_have_attribute("aria-pressed","false")
    page.locator("#reset").click()
    page.locator("#start").click()
    page.locator("#scene").focus()
    page.keyboard.down("ArrowUp")
    for _ in range(420):
        page.clock.run_for(100)
        speed=float(page.locator("#speed").inner_text().split(" ")[0].replace(",",""))
        if speed>=500:
            break
    assert speed>=500, f"Sporty car did not reach the cinematic threshold: {speed} km/h"
    expect(page.locator("#gear")).to_have_text("7")
    expect(page.locator("#rpm")).to_contain_text("rpm")
    assert page.locator("#tachometer").evaluate("(el) => Number(el.value)")>0
    expect(page.locator("#speed")).to_contain_text("km/h · NO LIMIT")
    expect(page.locator("#viewToggle")).to_have_attribute("aria-pressed","true")
    page.clock.run_for(1600)
    expect(page.locator("#status")).to_contain_text("Passing the simulated train")
    with page.expect_download() as stunt_start:
        page.locator("#export").click()
    stunt_data=json.loads(Path(stunt_start.value.path()).read_text())
    assert stunt_data["speedKmh"]>500
    assert stunt_data["gear"]==7 and 850<=stunt_data["engineRpm"]<=12000
    assert stunt_data["stuntSequence"]["phase"]=="train_overtake",stunt_data["stuntSequence"]
    assert sum(e["type"]=="stunt_sequence_started" for e in stunt_data["events"])==1
    assert sum(e["type"]=="train_overtaken" for e in stunt_data["events"])==1
    page.screenshot(path="artifacts/simulator-third-person-train.png",full_page=True)
    page.clock.run_for(30000)
    speed=float(page.locator("#speed").inner_text().split(" ")[0].replace(",",""))
    assert speed>500 and speed<1000
    expect(page.locator("#status")).to_contain_text("Airborne in the simulation")
    with page.expect_download() as airborne:
        page.locator("#export").click()
    flight_data=json.loads(Path(airborne.value.path()).read_text())
    assert 500<flight_data["speedKmh"]<1000
    assert flight_data["maxSpeedKmh"] is None
    assert flight_data["speedLimit"]=="unlimited"
    assert flight_data["gear"]==7 and flight_data["engineRpm"]>0
    assert flight_data["stuntSequence"]["phase"]=="airborne"
    assert sum(e["type"]=="car_airborne" for e in flight_data["events"])==1
    page.screenshot(path="artifacts/simulator-third-person-flight.png",full_page=True)
    page.keyboard.up("ArrowUp")

    page.keyboard.up("ArrowUp")
    assert not errors,errors
    assert not unexpected,unexpected
    # Real browser camera API exercised against Chromium's emulated video device.
    # No actual hardware, no external model and no perception accuracy claim.
    probe=browser.new_page(viewport={"width":1280,"height":800})
    probe.route("**/*",route)
    probe.context.grant_permissions(["camera"],origin="http://localhost:8765")
    probe.goto("http://localhost:8765/Simulator.html")
    # Real Web Audio API scheduling in a paused, opt-in test. No physical speaker assertion.
    probe.locator("#audio").check()
    expect(probe.locator("#audioTest")).to_be_enabled()
    probe.locator("#audioTestType").select_option("CRITICAL")
    probe.locator("#audioTest").click()
    expect(probe.locator("#audioStatus")).to_contain_text("Test signal scheduled")
    with probe.expect_download() as sound_dl:
        probe.locator("#export").click()
    sound_data=json.loads(Path(sound_dl.value.path()).read_text())
    assert sound_data["audioEvidence"]["events"][-1]["kind"]=="test"
    assert sound_data["audioEvidence"]["events"][-1]["toneCount"]==3
    assert sound_data["audioEvidence"]["events"][-1]["result"]=="scheduled"
    probe.locator("#audio").uncheck()
    expect(probe.locator("#audioTest")).to_be_disabled()
    probe.locator("#cameraLaunch").click()
    camera=probe.frame_locator("#dmsFrame")
    expect(camera.locator("#live")).to_be_visible()
    assert camera.locator("#live").bounding_box()["y"] < 700
    camera.locator("#live").click()
    expect(camera.locator("#message")).to_contain_text("approve the external model")
    camera.locator("#discoverCameras").click()
    expect(camera.locator("#cameraReport")).to_contain_text("selectable camera(s)")
    camera.locator("#probeCamera").click()
    expect(camera.locator("#cameraReport")).to_contain_text("Probe passed: 3 distinct decoded frames",timeout=20000)
    expect(camera.locator("#calibrate")).to_be_disabled()
    probe.screenshot(path="artifacts/simulator-camera-setup.png",full_page=True)
    probe.locator("#perception").select_option("video")
    expect(camera.locator("#file")).to_be_visible()
    expect(camera.locator("#live")).not_to_be_visible()
    probe.locator("#perception").select_option("synthetic")
    expect(probe.locator("#cameraControls")).to_be_hidden()
    assert not unexpected,unexpected
    browser.close()
    print("PASS: unlimited acceleration, 6,000,000+ km/h, train drift flight cinematic and garage")
