"""After npm run dev, compare sprite pixels on a common ground at native resolution."""
from pathlib import Path
import shutil
import os
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=shutil.which('chromium'),env={**os.environ,'HOME':'/tmp','XDG_CACHE_HOME':'/tmp'})
    page=browser.new_page(viewport=dict(width=1366,height=768))
    errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.goto('http://127.0.0.1:5173/')
    page.locator('[data-mode-start=story]').click()
    while page.locator('.scene').count():page.locator('.scene').click()
    page.keyboard.press('Space')
    page.mouse.move(0,0)
    out=Path('docs/img')
    page.screenshot(path=out/'village.png',clip=dict(x=312,y=165,width=748,height=464))
    page.locator('#roster').click()
    assert page.locator('.leadRow').count()==5
    page.locator('#panel').screenshot(path=out/'roster.png')
    page.locator('.leadRow').nth(1).click()
    assert '阿木' in page.locator('#detail h2').inner_text()
    result=page.evaluate("""async ()=>{
      const {Art}=await import('/src/art/sprites.js')
      const {portrait}=await import('/src/art/portraits.js')
      const names=['阿木','小禾','南风','白露','月白']
      const el=document.createElement('section')
      el.style='position:fixed;top:0;left:0;z-index:2000;background:#462e28;color:#ffe8b9;padding:16px;display:grid;grid-template-columns:repeat(5,110px);gap:12px;align-items:center;text-align:center;font-size:16px'
      document.body.append(el)
      for(const name of names){
        const title=document.createElement('b');title.textContent=name;el.append(title)
      }
      for(const mood of ['calm','happy','low'])for(const name of names){
        const img=document.createElement('img')
        img.src=portrait(name,mood);img.width=96;img.style.margin='auto';el.append(img)
        await img.decode()
      }
      const ids=names.map(n=>'lead'+n).concat(Array.from({length:8},(_,i)=>'person'+i))
      let count=0,min=Infinity,cross=Infinity,similar=[]
      for(const back of [0,1])for(const f of [0,1,2]){
        const layers=ids.map(name=>{
          const c=document.createElement('canvas');c.width=26;c.height=30
          const g=c.getContext('2d'),im=Art[name+f+back]
          g.drawImage(im,(26-im.width)/2,30-im.height)
          return new Uint32Array(g.getImageData(0,0,26,30).data.buffer)
        })
        for(let i=0;i<layers.length;i++)for(let j=0;j<i;j++){
          const d=layers[i].reduce((n,v,k)=>n+(v!==layers[j][k]),0)
          min=Math.min(d,min);count++;if(d<=80)similar.push([ids[i],ids[j],back,f,d])
          if(j<5&&i>=5)cross=Math.min(cross,d)
        }
      }
      for(const back of [0,1])for(const name of names){
        const group=document.createElement('div');el.append(group)
        for(let f=0;f<3;f++){
          const im=document.createElement('img');im.src=Art['lead'+name+f+back].toDataURL()
          im.width=36;group.append(im);await im.decode()
        }
      }
      el.id='reference'
      return {min,cross,count,similar}
    }""")
    page.locator('#reference').screenshot(path=out/'portraits.png')
    print(result,errors)
    assert result['min']>80 and result['count']==468 and not errors
    browser.close()
