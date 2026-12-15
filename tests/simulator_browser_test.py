"""Browser smoke test using only repository files; no camera or external downloads."""
import json
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
root=Path(__file__).resolve().parents[1]
files={"/Simulator.html":("Simulator.html","text/html"),"/src/simulator_core.js":("src/simulator_core.js","application/javascript"),"/src/simulator_ui.js":("src/simulator_ui.js","application/javascript")}
with sync_playwright() as p:
    browser=p.chromium.launch()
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
    page.keyboard.press("ArrowLeft")
    page.clock.run_for(1500)
    expect(page.locator("#lane")).to_have_text("1 / 3")
    expect(page.locator("#maneuver")).to_have_text("—")
    page.keyboard.press("ArrowRight")
    page.clock.run_for(1500)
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
    assert data["schema"]=="dms-simulator-context-1"
    assert data["source"]=="simulated_vehicle" and data["perception"]=="not_connected"
    assert sum(e["type"]=="crossing" for e in data["events"])==2
    assert data["paused"]
    page.locator("#reset").click()
    expect(page.locator("#lane")).to_have_text("2 / 3")
    expect(page.locator("#speed")).to_have_text("50 km/h")
    page.set_viewport_size({"width":390,"height":844})
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    assert not errors,errors
    assert not unexpected,unexpected
    browser.close()
    print("PASS: browser rendering, controls, two crossings, export, reset and responsive layout")
