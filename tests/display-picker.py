"""Isolated Marketplace UI with synthetic topology. No desktop or renderer ACK."""
from pathlib import Path
from playwright.sync_api import sync_playwright

dist = Path(__file__).resolve().parents[1] / "frontend/dist"
screens = [dict(id=k, name=k, number=i+1, primary=i==0,
                bounds=dict(x=(i-1)*1920,y=0,width=1920,height=1080))
           for i,k in enumerate(["left","right"])]
writes = []
def fixture(route):
    req = route.request
    path = req.url.split("test.invalid/")[1]
    if path in ["marketplace.html","gallery.js","particle-client.js"]:
        return route.fulfill(path=dist/path)
    if not path.startswith("api/"):
        return route.fulfill(status=204)
    if req.method == "POST":
        writes.append((path,req.post_data_json,req.headers))
        if path=="api/host/layout":
            return route.fulfill(json=dict(settings={"revision":2,"layout":req.post_data_json["layout"]}))
        return route.fulfill(status=409,json={"error":{"code":"REVISION_CONFLICT"}})
    route.fulfill(json={
        "api/marketplace":{"items":[]},
        "api/snapshot":{"revision":3,"desired":{"visual":{}}},
        "api/host/layout":{"available":True,"settings":{"revision":1,"layout":{"mode":"single","targets":[],"askOnApply":False}}},
        "api/host/displays":{"available":True,"displays":screens,"settings":{"revision":2,"placement":{"target":"primary","enabled":True}}}
    }.get(path,{}))

with sync_playwright() as pw:
    browser=pw.chromium.launch(channel="chromium")
    page=browser.new_page()
    page.set_default_timeout(5000)
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.route("**/*",fixture)
    page.add_init_script("window.__ATMOS_NATIVE_MANAGER__=true")
    for lang in ["zh-TW","zh-CN","en","ja","ko"]:
        for w,h in [(390,844),(1100,800)]:
            page.set_viewport_size(dict(width=w,height=h))
            page.goto("https://test.invalid/marketplace.html")
            page.evaluate("lang=>localStorage.setItem('atmos.gallery.locale',lang)",lang)
            page.reload()
            page.locator("#apply").click()
            panel=page.locator("#displayPicker")
            panel.wait_for()
            assert panel.evaluate("el=>el.scrollWidth<=el.clientWidth && el.scrollHeight<=el.clientHeight")
            assert panel.locator(".screens button").count()==2
            page.keyboard.press("Escape")
            panel.wait_for(state="hidden")
            assert not writes
    page.locator("#apply").click()
    page.locator(".modes button").nth(1).click()
    page.locator(".screens button").nth(1).click()
    page.locator(".actions button").last.click()
    page.wait_for_function("document.querySelector('main').shadowRoot.querySelector('#apply').disabled===false")
    assert [x[0] for x in writes]==["api/host/layout","api/commands","api/host/layout"], writes
    assert writes[1][2]["x-atmos-scope"]==writes[1][2]["x-atmos-target"]=="right"
    assert writes[-1][1]["layout"]["mode"]=="single"
    assert "설정이 변경" in page.locator("output").inner_text()
    assert not errors, errors
    print("10 layouts, Escape, independent routing and conflict passed")
    browser.close()
