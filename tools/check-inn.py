"""Run the shipped offline version on desktop, touch, short landscape, and a legacy save."""
from pathlib import Path
import json
import os
import shutil
import subprocess
from playwright.sync_api import sync_playwright

out=Path(os.environ['WINDVALE_SHOTS']) if os.getenv('WINDVALE_SHOTS') else None
if out:out.mkdir(parents=True,exist_ok=True)
url='https://windvale.test/'
# Generate a late, previously unplayed v2 world through real clock ticks, then
# plan a feasible journey with actual storage and no wool or letter requirement.
late,orders,expected=json.loads(subprocess.check_output(['node','--input-type=module','-e',"""
import { Valley } from './src/sim/valley.js'
import { B } from './src/content/balance.js'
import { quote,nextBuild } from './src/story/inn.js'
const s=new Valley(571,null,'story'),limit=(3*B.seasonDays+B.longWinter)*B.day-8
while(s.t<limit){
  while(s.scenes.length)s.commands.execute({type:'read'})
  s.advance(limit-s.t)
}
const data=s.snapshot(),orders=[]
delete data.inn
for(let index=0;index<9;index++){
  let order
  for(let h=0;h<5&&!order;h++)for(let m=0;m<64&&!order;m++){
    const bags=[0,1,2,3,4,5].filter(i=>m&(1<<i)),host=(index+h)%5
    const q=quote(s,index,host,bags)
    if(q&&!q.error&&q.served.every(Boolean))order={type:'expedition',host,bags,index}
  }
  if(!order||!s.commands.execute(order).ok)throw Error('Unreachable journey '+index)
  if(nextBuild(s)){
    order.plan=nextBuild(s).plans[1].id
    if(!s.commands.execute({type:'rebuild',plan:order.plan}).ok)throw Error(order.plan)
  }
  orders.push(order)
}
console.log(JSON.stringify([data,orders,s.store]))
"""],text=True))
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=shutil.which('chromium'),
        env={**os.environ,'HOME':'/tmp','XDG_CACHE_HOME':'/tmp'})
    for w,h in [(1366,768),(390,844),(320,568),(568,320),(844,390),(768,1024),(667,375)]:
        touch=w<1000
        ctx=browser.new_context(offline=True,viewport={'width':w,'height':h},has_touch=touch,
            reduced_motion='no-preference' if w in (1366,390) else 'reduce')
        page=ctx.new_page()
        page.set_default_timeout(7500)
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
        def tap(name):click('[data-inn="'+name+'"]')
        def shot(tag):
            if out:page.screenshot(path=out/(tag+str(w)+'.png'))
        def read():
            while q('dialog.scene').count():click('dialog.scene')
        def saved():
            return json.loads(page.evaluate('localStorage.getItem("windvale-game-1")'))
        def check_size(full=False):
            m=q('#panel').evaluate('e=>[e.scrollWidth-e.clientWidth,e.scrollHeight-e.clientHeight]')
            assert m[0]==0 and (not full or m[1]<=1),m
        def leave(): click('.innPage [data-action=close]')
        try:
            click('[data-slot=story]')
            read()
            click('#pause')
            shot('map')
            if w==1366:
                # Actual roadside wagon instead of the HUD or keyboard shortcut.
                x,y=q('#world').evaluate('e=>[innerWidth*(.5-84/e.width),innerHeight*(.5+15/e.height)]')
                page.mouse.click(x,y)
            else:click('#inn')
            q('.innPage').wait_for()
            check_size(True)
            assert q('[data-inn=go]').is_disabled()
            tap('tip')
            assert '试试' in q('.packTip').inner_text()
            tap('bag-5')
            assert '羊毛' in q('.packTip').inner_text()
            tap('bag-5')
            tap('bag-0')
            assert '12' in q('.packTip').inner_text()
            tap('bag-2')
            assert '两站' in q('[data-inn=go]').inner_text()
            shot('pack')
            single=w in (390,568,768)
            if single:tap('bag-2')
            leave()
            click('#inn')
            assert q('[data-inn=go]').is_enabled()
            tap('go')
            if w==390:
                leave()
                page.wait_for_timeout(1200)
                click('#inn')
                tap('book')
                tap('read-0')
            q('.haul').wait_for()
            check_size()
            shot('receipt')
            assert len(saved()['inn']['trips'])==1
            assert saved()['store']['wood']==(36 if single else 32)
            assert saved()['store']['food']==(32 if single else 42)
            assert saved()['faith']==(24 if single else 26)
            tap('build')
            assert q('[data-inn=confirm]').is_disabled()
            tap('pick-stove' if single else 'pick-cart')
            check_size()
            shot('plans')
            tap('confirm')
            assert saved()['inn']['plans']==(['stove'] if single else ['cart'])
            leave()
            shot('rebuilt')
            page.reload()
            click('[data-slot=story]')
            read()
            click('#pause')
            if w==1366:page.keyboard.press('j')
            else:click('#inn')
            tap('read-0')
            assert q('article').count()==(1 if single else 2)
            assert len(saved()['inn']['trips'])==1
            leave()
            if w in (1366,320):
                page.emulate_media(reduced_motion='reduce')
                page.add_init_script('localStorage.setItem("windvale-game-1",'+json.dumps(json.dumps(late))+')')
                page.goto(url)
                click('[data-slot=story]')
                click('#pause')
                click('#inn')
                for order in orders:
                    if order['index']:tap('trip')
                    tap('lead-'+str(order['host']))
                    for cargo in order['bags']:tap('bag-'+str(cargo))
                    check_size()
                    if order['index']==8:shot('winter')
                    assert '两站' in q('[data-inn=go]').inner_text()
                    tap('go')
                    if 'plan' in order:
                        tap('build')
                        tap('pick-'+order['plan'])
                        tap('confirm')
                tap('book')
                assert q('.ledger button:enabled').count()==9
                assert saved()['store']==expected
                assert len(saved()['inn']['plans'])==3
                shot('ledger')
                leave()
                click('#pause')
                # A late first intervention can trigger a batch of memories
                # before the last day closes. Read each batch through the journal.
                for _ in range(10):
                    q('dialog[open].scene, dialog[open] .numbers').first.wait_for()
                    if q('dialog[open] .numbers').count():break
                    read()
                assert '黄狗' in q('#panel').inner_text() and saved()['result']['inn']
                click('#panel [data-action=inn]')
                assert not q('[data-inn=go]').count()
            assert not errors and set(requests)=={url},(errors,requests)
            print(w,h,'inn OK',flush=True)
        except Exception:
            shot('failed')
            print(w,h,errors,flush=True)
            raise
        finally:ctx.close()
    browser.close()
