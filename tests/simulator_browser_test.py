"""Browser smoke test using only repository files; no camera or external downloads."""
import json
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
root=Path(__file__).resolve().parents[1]
files={"/Simulator.html":("Simulator.html","text/html"),"/src/simulator_core.js":("src/simulator_core.js","application/javascript"),"/src/simulator_ui.js":("src/simulator_ui.js","application/javascript"),"/src/core.js":("src/core.js","application/javascript"),"/src/simulator_supervision.js":("src/simulator_supervision.js","application/javascript"),"/src/simulator_vehicle.js":("src/simulator_vehicle.js","application/javascript"),"/DMS.html":("DMS.html","text/html")}
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"))
    page=browser.new_page(viewport={"width":1280,"height":900})
    errors=[]; unexpected=[]
    page.on("pageerror",lambda e: errors.append(str(e)))
    def route(r):
        from urllib.parse import urlparse
        u=urlparse(r.request.url)
        if u.netloc=="simulator.test" and u.path in files:
            path,mime=files[u.path]
            r.fulfill(status=200,body=(root/path).read_bytes(),content_type=mime)
        else:
            unexpected.append(r.request.url)
            r.abort()
    page.route("**/*",route)
    page.clock.install()
    page.goto("http://simulator.test/Simulator.html")
    expect(page.locator("#lane")).to_have_text("2 / 3")
    expect(page.locator("#status")).to_contain_text("Paused")
    assert page.locator("#scene").evaluate("(c)=>{const a=c.getContext('2d').getImageData(100,50,1,1).data;return a[3]===255;}")
    page.locator("#start").click()
    page.locator("#gaze").select_option("left")
    page.clock.run_for(300)
    page.locator("#left").click()
    page.clock.run_for(1500)
    expect(page.locator("#lane")).to_have_text("1 / 3")
    expect(page.locator("#maneuver")).to_have_text("—")
    page.locator("#gaze").select_option("forward")
    page.locator("#right").click()
    page.clock.run_for(420)
    expect(page.locator("#warning")).to_contain_text("CHECK RIGHT")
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
    assert int(page.locator("#speed").inner_text().split()[0])>50
    page.keyboard.press("Escape")
    expect(page.locator("#status")).to_contain_text("Paused")
    with page.expect_download() as download:
        page.locator("#export").click()
    data=json.loads(Path(download.value.path()).read_text())
    assert data["schema"]=="dms-simulator-context-2"
    assert data["source"]=="simulated_vehicle" and data["perception"]=="synthetic"
    assert sum(e["type"]=="crossing" for e in data["events"])==2
    assert data["paused"]
    assert [e["type"] for e in data["supervision"]["events"]]==["directional_check_observed","missed_directional_check"],data["supervision"]["events"]
    page.locator("#reset").click()
    expect(page.locator("#lane")).to_have_text("2 / 3")
    expect(page.locator("#speed")).to_have_text("50 km/h")
    # Invalid/missing camera bridge cannot qualify a check; no external model requested.
    page.locator("#perception").select_option("camera")
    expect(page.locator("#syntheticControls")).to_be_hidden()
    expect(page.locator("#cameraControls")).to_be_visible()
    page.locator("#start").click()
    page.clock.run_for(200)
    expect(page.locator("#warning")).to_contain_text("UNAVAILABLE")
    page.locator("#right").click()
    page.clock.run_for(650)
    expect(page.locator("#warning")).to_contain_text("RIGHT check not verified")
    # Same-origin bridge contract exercised using injected fixture messages, NOT a camera.
    page.locator("#reset").click()
    page.locator("#orientation").select_option("1")
    page.locator("#start").click()
    frame=page.frame_locator("#dmsFrame")
    expect(frame.locator("#state")).to_be_visible()
    def injection(zone, calibrated=True, offset=0, source="camera", epoch=99):
        frame.locator("body").evaluate("""(el,o)=>{const parent=window.parent;parent.postMessage({
          type:'dms-perception-v1',source:o.source,epoch:o.epoch,zone:o.zone,calibrated:o.calibrated,
          tEpochMs:parent.performance.timeOrigin+parent.performance.now()+o.offset,
          state:o.zone==='unknown'?'UNKNOWN':'MONITORING',activeWarning:null,buildFingerprint:'bridge-test-fixture'
        },location.origin)}""",dict(zone=zone,calibrated=calibrated,offset=offset,source=source,epoch=epoch))
    for _ in range(7):
        injection("left")
        page.clock.run_for(50)
    expect(page.locator("#sourceStatus")).to_contain_text("gaze left")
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
    injection("right",offset=-1000)
    page.clock.run_for(50)
    expect(page.locator("#warning")).to_contain_text("UNAVAILABLE")
    page.locator("#perception").select_option("synthetic")
    expect(page.locator("#cameraControls")).to_be_hidden()
    expect(page.locator("#syntheticControls")).to_be_visible()
    page.set_viewport_size({"width":390,"height":844})
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    assert not errors,errors
    assert not unexpected,unexpected
    browser.close()
    print("PASS: rendering, simulated left/right check, missing camera fail-closed, export, reset and responsive layout")
