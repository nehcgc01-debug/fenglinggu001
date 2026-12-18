"""Offline interaction checks on the one-file build. Optionally save screenshots."""
import json
import os
from pathlib import Path
import shutil
import subprocess
from playwright.sync_api import sync_playwright

url='https://windvale.test/'
out=Path(os.environ['WINDVALE_SHOTS']) if os.getenv('WINDVALE_SHOTS') else None
if out:out.mkdir(exist_ok=True,parents=True)
# Play to the last evening. A save without the new field represents an M8 game.
late=subprocess.check_output(['node','--input-type=module','-e',"""
import {Valley} from './src/sim/valley.js'
import {B} from './src/content/balance.js'
const s=new Valley(571,null,'story')
s.firstAction=B.start
const until=B.day*(B.seasonDays*3+B.longWinter)-6
while(s.t<until||s.scenes.length){
  while(s.scenes.length)s.commands.execute({type:'read'})
  s.advance(until-s.t)
}
const data=s.snapshot()
delete data.hearth
console.log(JSON.stringify(data))
"""],text=True)
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=shutil.which('chromium'),env={**os.environ,'HOME':'/tmp','XDG_CACHE_HOME':'/tmp'})
    for w,h in [(390,844),(1366,768),(320,568),(568,320),(768,1024),(667,375),(844,390)]:
        touch=w<1000
        ctx=browser.new_context(offline=True,viewport={'width':w,'height':h},has_touch=touch,
            reduced_motion='reduce' if w<390 or h<600 else 'no-preference')
        page=ctx.new_page()
        page.set_default_timeout(12000)
        errors,requests=[],[]
        page.on('pageerror',lambda exc:errors.append(str(exc)))
        page.on('request',lambda req:requests.append(req.url))
        page.route(url,lambda route:route.fulfill(path='dist-single/windvale.html',content_type='text/html; charset=utf-8'))
        page.goto(url)
        q=page.locator
        def click(selector):
            b=q(selector).first
            if touch:b.tap()
            else:b.click()
        def fire(key):click('[data-fire="'+key+'"]')
        def read():
            while q('dialog.scene').count():click('dialog.scene')
        def saved():return json.loads(page.evaluate('localStorage.getItem("windvale-game-1")'))
        def shot(tag):
            if out:page.screenshot(path=out/(tag+str(w)+'.png'))
        def check(tag):
            shot(tag)
            assert q('#panel').evaluate('e=>e.scrollWidth<=e.clientWidth+1'),tag
        def start():
            click('[data-slot=story]')
            read()
            click('#pause')
            assert q('#daily').evaluate('e=>e.scrollWidth<=e.clientWidth+1')
        try:
            start()
            shot('map')
            if w==1366:page.keyboard.press('f')
            else:click('#hearth')
            check('vote')
            assert q('.hfOption').count()==3 and q('.locked').count()==1
            first=w in [390,1366,568,768]
            if first:
                fire('pick-0')
                check('confirm')
                fire('confirm')
                check('receipt')
                assert saved()['store']['wood']==28 and saved()['hearth']['knots']==[0]
                fire('pair-0')
            else:fire('pick-2')
            check('pair')
            assert q('.hfFriend').count()==10
            fire('ask')
            q('.hfVisit').wait_for()
            check('meet')
            visit=saved()['hearth']['visits'][0]
            assert visit['patched']==first
            assert visit['tie']['to']==(24 if first else 16)
            click('.hfVisit [data-action=favour]')
            fire('idea-0' if first else 'idea-1')
            check('favour')
            fire('agree')
            assert len(saved()['hearth']['favours'])==1
            fire('vote')
            check('after')
            if not first:
                assert q('.locked').count()==0
                fire('pick-2')
                fire('confirm')
                assert saved()['hearth']['votes'][0]['choice']==2
                fire('vote')
            assert '后续' in q('.hfStory').inner_text()
            fire('pick-1')
            fire('confirm')
            fire('log')
            check('log')
            assert q('.hfLog details').count()==4
            assert saved()['hearth']['knots']==[]
            assert len(saved()['hearth']['votes'])==2
            page.reload()
            start()
            click('#hearth')
            fire('log')
            assert q('.hfLog details').count()==4
            fire('pair')
            assert q('[data-fire=ask]').is_disabled()
            if w in [1366,320]:
                page.add_init_script('localStorage.setItem("windvale-game-1",'+json.dumps(late)+')')
                page.goto(url)
                start()
                click('#hearth')
                for i in range(7):
                    if i:fire('vote')
                    fire('pick-0')
                    fire('confirm')
                assert len(saved()['hearth']['votes'])==7
                fire('log')
                check('winter')
                click('.hearth [data-action=close]')
                shot('village')
                click('#pause')
                for _ in range(10):
                    q('dialog[open].scene,dialog[open] .numbers').first.wait_for()
                    if q('dialog[open] .numbers').count():break
                    read()
                assert saved()['result']['hearth']['chapter']=='炉边之约'
                assert '沿街点灯' in q('#panel').inner_text() or '第一家走到最后一家' in q('#panel').inner_text()
                click('#panel [data-action=hearth]')
                assert q('.hfLog details').count()==7
                assert not q('[data-fire=confirm]').count()
            assert not errors and set(requests)=={url},(errors,requests)
            print(w,h,'hearth OK',flush=True)
        except Exception:
            print(w,h,errors,requests,flush=True)
            shot('failed')
            raise
        finally:ctx.close()
    browser.close()
