"""Exercise both guide branches, the memory book and separate saves on the built HTML."""
import os
from pathlib import Path
import shutil
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=shutil.which('chromium'),
        env={**os.environ,'HOME':'/tmp','XDG_CACHE_HOME':'/tmp'})
    url='https://windvale.test/'
    out=Path(os.environ['WINDVALE_SHOTS']) if os.getenv('WINDVALE_SHOTS') else None
    for w,h in [(390,844),(1366,768),(320,568),(844,390),(568,320),(768,1024)]:
        ctx=browser.new_context(offline=True,viewport={'width':w,'height':h},has_touch=w<1000)
        page=ctx.new_page()
        page.set_default_timeout(6000)
        errors,requests=[],[]
        page.on('pageerror',lambda exc:errors.append(str(exc)))
        page.on('request',lambda req:requests.append(req.url))
        page.route(url,lambda route:route.fulfill(path='dist-single/windvale.html',content_type='text/html; charset=utf-8'))
        page.goto(url)
        def shot(tag):
            if out:
                out.mkdir(parents=True,exist_ok=True)
                page.screenshot(path=out/(tag+str(w)+'.png'))
        def click(sel):
            b=page.locator(sel).first
            if w<1000:b.tap()
            else:b.click()
        def curtain():
            while page.locator('dialog.scene').count():click('dialog.scene')
        def panel(action):
            click('#settings')
            click('#panel [data-action="'+action+'"]')
        def journal():
            if page.locator('#journal').is_visible():click('#journal')
            else:panel('journal')
        def close():
            click('#panel [data-action=close]')
        try:
            shot('menu')
            toggle=page.locator('.recordStart')
            assert toggle.get_attribute('aria-checked')=='false'
            click('.recordStart')
            assert toggle.get_attribute('aria-checked')=='true'
            click('[data-slot=story]')
            curtain()
            click('#pause')
            shot('day')
            click('.guideLine')
            shot('inspect')
            detail=page.locator('#detail').bounding_box()
            dock=page.locator('#tools').bounding_box()
            assert detail['height']>=160,detail
            assert detail['y']+detail['height']<=dock['y'],(detail,dock)
            assert page.locator('#detail h2').evaluate('(el)=>{const b=el.getBoundingClientRect();return el.contains(document.elementFromPoint(b.x+30,b.y+b.height/2))}')
            assert page.locator('#tools button').evaluate_all('buttons=>buttons.every(el=>{const b=el.getBoundingClientRect();return el.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2))})')
            assert '降雨' in page.locator('#daily').inner_text()
            click('[data-tool="1"]')
            assert '蓝图' in page.locator('#daily').inner_text()
            if w==1366:
                click('[data-tool="5"]')
                assert page.locator('[data-choose="村民"] option:checked').inner_text()=='阿木'
                click('[data-send=dream]')
                click('[data-step=bell]')
                click('#detail [data-action=close]')
                click('[data-step=west]')
                click('[data-action=planWest]')
            else:click('[data-tool="4"]')
            assert page.locator('#options .active').first.inner_text()=='木桥'
            page.locator('#westPin').wait_for()
            shot('bridge')
            click('#westPin')
            if w!=1366:click('[data-step=bell]')
            journal()
            assert '木材' in page.locator('.supply').inner_text()
            click('[data-action=reserveWest]')
            assert '已指定材料' in page.locator('.bridgePage').inner_text()
            shot('journal')
            click('[data-action=page-1]')
            assert page.locator('.chapter').count()==5
            click('[data-action=page-2]')
            assert '天色' in page.locator('#panel').inner_text()
            close()
            if w==1366:
                panel('save')
                panel('menu')
                assert '继续游戏' in page.locator('[data-slot=story]').inner_text()
                click('[data-slot=sandbox]')
                click('#pause')
                assert page.locator('#tools button').count()==9
                panel('save')
                panel('menu')
                page.reload()
                for mode in ('story','sandbox'):
                    assert '继续游戏' in page.locator('[data-slot='+mode+']').inner_text()
                shot('resume')
                click('[data-slot=story]')
                click('#pause')
                journal()
                assert '已指定材料' in page.locator('.bridgePage').inner_text()
                close()
                panel('restore')
                click('[data-action=confirm-restore]')
                assert page.locator('#tools button').count()==7
                assert page.evaluate("JSON.parse(localStorage.getItem('windvale-local-playtest-v1')).sessions.map(s=>s.mode)")==['story','sandbox','story','story']
                click('[data-tool="3"]')
                click('[data-mode=bridge]')
                page.locator('#westPin').wait_for()
                click('#westPin')
                page.locator('.scene').wait_for()
                curtain()
                journal()
                click('[data-action=page-1]')
                assert page.locator('.chapter .memory').count()>=2
                shot('memories')
            assert not errors and set(requests)=={url},(errors,requests)
            print(w,h,'OK',flush=True)
        except Exception:
            shot('failed')
            print(w,h,errors,flush=True)
            raise
        finally:ctx.close()
    ctx=browser.new_context(offline=True)
    page=ctx.new_page()
    page.route(url+'legacy',lambda r:r.fulfill(path='风铃谷.html',content_type='text/html; charset=utf-8'))
    page.route(url,lambda r:r.fulfill(path='dist-single/windvale.html',content_type='text/html; charset=utf-8'))
    page.goto(url+'legacy')
    page.evaluate("window.dispatchEvent(new Event('pagehide'))")
    saved="JSON.parse(localStorage.getItem('windvale-game-1'))"
    assert page.evaluate(saved).get('version')==1
    page.goto(url)
    page.locator('[data-mode-start=continue]').click(timeout=6000)
    assert page.evaluate(saved).get('version')==2
    assert page.evaluate(saved).get('mode')=='sandbox'
    print('Original v1 save resumed as sandbox OK')
    browser.close()
