"""Run the bundled file offline. Browser contexts are isolated from a player's saves."""
import json
import os
from pathlib import Path
import shutil
import subprocess
from playwright.sync_api import sync_playwright

out=Path(os.environ['WINDVALE_SHOTS']) if os.getenv('WINDVALE_SHOTS') else None
if out:out.mkdir(exist_ok=True,parents=True)
html=Path(os.environ.get('WINDVALE_HTML','dist-single/windvale.html'))
url='https://windvale.test/'
# Seed an ordinary sandbox through its real commands for the late-game screen checks.
fixtures=json.loads(subprocess.check_output(['node','--input-type=module','-e',"""
import {Valley} from './src/sim/valley.js'
import {B} from './src/content/balance.js'
const s=new Valley(596),result=[]
Object.assign(s.store,{wood:140,stone:120,wool:40})
s.town.coin=100
function act(op,i,id){
  const a=s.commands.execute({type:'town',op,i,id,revision:s.town.revision})
  if(!a.ok)throw Error(a.error)
}
for(const [i,id] of [0,2,3,1,4,5].entries()){
  if(i>=4)act('expand',i)
  act('build',i,id)
}
act('upgrade',1)
for(let k=0;k<4;k++){
  if(k)s.advance(B.day*4)
  result.push(s.snapshot())
}
console.log(JSON.stringify(result))
"""],text=True))
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=shutil.which('chromium'),env={**os.environ,'HOME':'/tmp','XDG_CACHE_HOME':'/tmp'})
    for w,h in [(390,844),(1366,768),(320,568),(568,320),(667,375),(844,390),(768,1024)]:
        touch=w<1000
        ctx=browser.new_context(offline=True,viewport={'width':w,'height':h},has_touch=touch,reduced_motion='reduce')
        page=ctx.new_page()
        q=page.locator
        page.set_default_timeout(12000)
        errors,requests=[],[]
        page.on('pageerror',lambda exc:errors.append(str(exc)))
        page.on('request',lambda req:requests.append(req.url))
        page.route(url,lambda route:route.fulfill(path=html,content_type='text/html; charset=utf-8'))
        page.add_init_script('''
          const fixture=sessionStorage.getItem("fixture")
          if(fixture){
            localStorage.setItem("windvale-game-1",fixture)
            sessionStorage.removeItem("fixture")
          }
        ''')
        page.goto(url)
        def click(sel):
            b=q(sel).first
            if touch:b.tap()
            else:b.click()
        def action(key):click('[data-action="'+key+'"]')
        def do(key):click('[data-town="'+key+'"]')
        def saved():return json.loads(page.evaluate('localStorage.getItem("windvale-game-1")'))
        def shot(tag):
            if out:page.screenshot(path=out/(tag+str(w)+'.png'))
            if q('#panel[open]').count():assert q('#panel').evaluate('e=>e.scrollWidth<=e.clientWidth+1'),tag
        def start(mode):
            click('[data-slot='+mode+']')
            while q('dialog.scene').count():click('dialog.scene')
            click('#pause')
            assert q('#town').evaluate("""e=>{
              const b=e.getBoundingClientRect()
              for(const el of document.querySelectorAll('#inn,#river,#daily,#resources,#journal,#village,#actions')){
                const r=el.getBoundingClientRect()
                if(r.width&&b.bottom>r.top&&b.top<r.bottom&&b.right>r.left&&b.left<r.right)return false
              }
              return e.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2))
            }""")
        def solve():
            for _ in range(22):
                if q('.twStamps .got').count():break
                do('hint')
                click('.twHint')
            assert q('.twStamps .got').count()==1
            assert not q('[data-town=reset]').count()
            assert saved()['town']['fair']['done']
        def fixture(k):
            page.evaluate('a=>sessionStorage.setItem("fixture",JSON.stringify(a))',fixtures[k])
            page.reload()
            start('sandbox')
            click('#town')
        try:
            start('story')
            shot('map')
            if touch:click('#town')
            else:page.keyboard.press('b')
            shot('start')
            do('lot-0')
            do('plan-0')
            shot('preview')
            do('build')
            assert saved()['store']['wood']==21
            do('work')
            assert saved()['store']['wood']>=26
            do('lot-1');do('plan-2');do('build');do('work')
            assert saved()['town']['worked']==[0,2]
            do('move');do('lot-0')
            assert saved()['town']['lots'][0]['id']==2
            assert q('[data-town=work]').is_disabled()
            shot('street')
            do('marketTab');shot('market')
            do('order-0')
            assert saved()['town']['sales']==1 and q('[data-town=order-1]').is_disabled()
            do('buy-0')
            do('newsTab');shot('news')
            do('event-1')
            assert saved()['town']['pending']
            do('ledgerTab');shot('ledger')
            do('fairTab');shot('spring')
            do('hint');click('.twHint')
            assert saved()['town']['fair']['turns']==1
            old=saved()
            page.reload()
            start('story')
            click('#town');do('fairTab')
            assert '2 / 12' in q('.twStatus').inner_text()
            if w in (390,1366):
                solve()
                shot('stamp')
                click('[data-action=close]')
                click('#settings');action('new')
                q('#seed').fill(str(old['seed']))
                action('confirm-new')
                new=saved()
                assert new['seed']==old['seed']
                for key in ['offers','event','land','proposals']:
                    assert new['town'][key]==old['town'][key]
                assert new['town']['fair']['path']==old['town']['fair']['path']
                assert new['town']['fair']['turns']==0
                page.reload()
            if w in (1366,390,568,320):
                for k in ([0,1,2,3] if w==390 else [w%3+1]):
                    fixture(k)
                    do('plans');shot('plans'+str(k)+'-')
                    pick=fixtures[k]['town']['proposals'][w%2]
                    do('design-'+str(pick));do('project')
                    assert saved()['town']['project']==pick
                    do('lot-1');shot('landmark'+str(k)+'-')
                    if not k:
                        do('marketTab');shot('feast')
                        do('feast')
                        assert saved()['town']['meals']==1 and '春笋饭' in saved()['people'][0]['memory'][0]['text']
                    do('fairTab');shot('season'+str(k)+'-')
                    if w==390:solve()
            if w==1366:
                do('newsTab');do('event-1')
                pending=saved()['town']['pending'][0]
                do('wait')
                q('#panel[open] .tw').wait_for()
                after=saved()['town']
                assert after['day']==fixtures[k]['town']['day']+1 and not after['pending']
                assert any(pending in l['msg'] for l in after['log'])
            assert not errors and set(requests)=={url},(errors,requests)
            print(w,h,'OK')
        except Exception:
            page.screenshot(path='/tmp/windvale-town-error.png')
            print(errors)
            raise
        finally:ctx.close()
    page=browser.new_page(offline=True)
    page.set_default_timeout(6000)
    page.set_content(html.read_text())
    for sel in ['[data-slot=sandbox]','#town','[data-town=plan-1]','[data-town=build]','[data-town=work]']:
        page.locator(sel).click()
    assert '进度仅保留' in page.locator('.twNotice').first.inner_text()
    print('No storage OK')
    browser.close()
