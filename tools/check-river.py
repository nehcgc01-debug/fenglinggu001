"""Exercise the shipped HTML offline, including touch controls and a day-18 catch-up."""
import json
import os
from pathlib import Path
import shutil
import subprocess
from playwright.sync_api import sync_playwright

url='https://windvale.test/'
out=Path(os.environ['WINDVALE_SHOTS']) if os.getenv('WINDVALE_SHOTS') else None
if out:
    out.mkdir(parents=True,exist_ok=True)
# A genuine unattended playthrough produces a v2 save with the entire mail stack.
late=subprocess.check_output(['node','--input-type=module','-e',"""
import { Valley } from './src/sim/valley.js'
import { B } from './src/content/balance.js'
const s=new Valley(571,null,'story'),limit=(3*B.seasonDays+B.longWinter)*B.day-5
while(s.t<limit){
  while(s.scenes.length)s.commands.execute({type:'read'})
  s.advance(limit-s.t)
}
const data=s.snapshot()
delete data.letters
console.log(JSON.stringify(data))
"""],text=True)
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=shutil.which('chromium'),
        env={**os.environ,'HOME':'/tmp','XDG_CACHE_HOME':'/tmp'})
    for w,h in [(1366,768),(390,844),(320,568),(568,320),(844,390),(768,1024)]:
        touch=w<1000
        ctx=browser.new_context(offline=True,viewport={'width':w,'height':h},has_touch=touch,
            reduced_motion='no-preference' if w in (1366,390) else 'reduce')
        page=ctx.new_page()
        page.set_default_timeout(8000)
        errors,requests=[],[]
        page.on('pageerror',lambda exc:errors.append(str(exc)))
        page.on('request',lambda req:requests.append(req.url))
        page.route(url,lambda route:route.fulfill(path='dist-single/windvale.html',content_type='text/html; charset=utf-8'))
        page.goto(url)
        q=page.locator
        def click(sel):
            b=q(sel).first
            if touch:b.tap()
            else:b.click()
        def shot(tag):
            if out:page.screenshot(path=out/(tag+str(w)+'.png'))
        def curtain():
            while q('dialog.scene').count():click('dialog.scene')
        def saved():
            return json.loads(page.evaluate('localStorage.getItem("windvale-game-1")'))
        def check_size(full=False):
            metrics=q('#panel').evaluate('e=>[e.scrollWidth-e.clientWidth,e.scrollHeight-e.clientHeight]')
            assert metrics[0]==0 and (not full or metrics[1]<=1),metrics
        send='[data-river=send]'
        wait='[data-step=wait]'
        try:
            click('[data-slot=story]')
            if w==1366:
                initial=q('.scene').bounding_box()['height']
                page.keyboard.press('Enter')
                assert '醒着的人' in q('.scene').inner_text()
                assert q('.scene').bounding_box()['height']==initial
                page.keyboard.press('Enter')
                assert not q('.scene').count()
            curtain()
            click('#pause')
            shot('valley')
            click('#river')
            check_size(True)
            assert q(send).is_disabled() and q('.vane i').bounding_box()['width']>10
            shot('start')
            click('.vane')
            assert '小禾' in q(send).inner_text()
            click('[data-river=undo]')
            assert q(send).is_disabled()
            click('[data-river=hint]')
            assert '阿木' in q(send).inner_text()
            click('[data-river=reset]')
            assert q(send).is_disabled()
            port=int(w in (390,568,768))
            for _ in range(1 if port else 3):click('.vane')
            click('.exit')
            click('#river')
            assert ('小禾' if port else '阿木') in q(send).inner_text()
            shot('route')
            click(send)
            q('.reply').wait_for()
            shot('reply')
            check_size()
            token=q('.souvenir').inner_text().split()[-1]
            data=saved()
            assert len(data['letters'])==1 and data['letters'][0]['port']==port
            assert data['letters'][0]['lit']==(port==0)
            assert (data['store']['food'],data['store']['wood'],data['faith'])==((47,24,24) if port else (35,32,26))
            click('.exit')
            page.reload()
            click('[data-slot=story]')
            curtain()
            click('#pause')
            click('#river')
            click('.savedLetter')
            assert token in q('.reply').inner_text()
            assert len(saved()['letters'])==1
            click('.exit')
            if w==1366:
                click('[data-step=skipAll]')
                click('#daily [data-find="小禾"]')
                click('[data-action=respond]')
                assert q('[data-choose="心意"]').input_value()=='visit'
                click('[data-tool="0"]')
                old=q('#time').inner_text()
                click(wait)
                page.wait_for_function("document.querySelector('[data-step=wait]').ariaPressed==='false'",timeout=15000)
                curtain()
                assert q('#time').inner_text()!=old
                now=q('#time').inner_text()
                page.wait_for_timeout(500)
                assert q('#time').inner_text()==now
                click(wait)
                click(wait)
                assert q(wait).get_attribute('aria-pressed')=='false'
            if w in (320,1366):
                page.emulate_media(reduced_motion='reduce')
                page.add_init_script('localStorage.setItem("windvale-game-1",'+json.dumps(late)+')')
                page.goto(url)
                click('[data-slot=story]')
                click('#pause')
                click('#river')
                for i in range(18):
                    if i:click('[data-river=new]')
                    check_size()
                    if i==1:assert '敲门声' in q('.stationery').inner_text()
                    if i==17:shot('winter')
                    for j in range(13):
                        if not q(send).is_disabled() and '✦' in q('.pilot b').inner_text():break
                        click('[data-river=hint]')
                    assert q(send).is_enabled()
                    click(send)
                    q('.reply').wait_for()
                assert all(r['lit'] for r in saved()['letters'])
                token=q('.souvenir').inner_text().split()[-1]
                click('[data-river=archive]')
                assert q('.savedLetter').count()==18
                shot('archive')
                click('.exit')
                click('#pause')
                q('.scene').wait_for()
                curtain()
                assert token in q('#panel').inner_text()
                assert len(saved()['letters'])==18 and saved()['result']['letter']
                click('[data-action=page-2]')
                click('[data-action=letter-17]')
                assert token in q('.reply').inner_text()
            assert not errors and set(requests)=={url},(errors,requests)
            print(w,h,'river OK',flush=True)
        except Exception:
            shot('failed')
            print(w,h,errors,flush=True)
            raise
        finally:
            ctx.close()
    browser.close()
