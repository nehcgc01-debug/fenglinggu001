import {journeys,journeyText,goods,hands,stages,cargoNames,stocks} from '../content/inn.js'
import {B} from '../content/balance.js'
import {day} from '../sim/grid.js'
import {cargo,quote,skill,slots,planFor,nextBuild,unlocked,costText,valueText} from '../story/inn.js'
import {viewInn} from '../art/inn.js'
import {portrait} from '../art/portraits.js'

const drafts=new WeakMap()
const face=i=>'<img src="'+portrait(hands[i].name)+'" alt="">'
const btn=(id,content,cls='',disabled=false)=>'<button class="'+cls+'" data-inn="'+id+'" '+(disabled?'disabled':'')+'>'+content+'</button>'
const ready=s=>s.inn.trips.length<unlocked(s)
const sumText=o=>Object.entries(o).map(([k,n])=>stocks[k][0]+' +'+n).join('　')
export function innBadge(el,s){
  el.hidden=s.mode!=='story'
  if(el.hidden)return
  const label=nextBuild(s)?'可建':ready(s)?'出发':s.inn.trips.length+'/9'
  el.classList.toggle('ready',!!nextBuild(s)||ready(s))
  if(el.lastChild.textContent!==label)el.lastChild.textContent=label
}

// A hint changes nothing. Prefer serving both stops, preserving the player's
// selection, then using fewer bags. If stock is short, try a single stop.
function suggest(s,index,draft){
  let best
  for(let i=0;i<hands.length;i++)for(let mask=0;mask<2**goods.length;mask++){
    const bags=goods.flatMap((_,j)=>mask&(1<<j)?[j]:[])
    if(bags.length>slots(s))continue
    const q=quote(s,index,i,bags)
    if(q.error)continue
    const remove=draft.bags.filter(n=>!bags.includes(n)),add=bags.filter(n=>!draft.bags.includes(n))
    const score=(q.served.every(Boolean)?100:0)-remove.length*6-add.length*3-(draft.host===i?0:4)-bags.length
    if(!best||score>best.score)best={score,remove,add,i}
  }
  if(!best)return '仓库物资暂时不够。可以先去送河灯，换些物资。'
  if(best.remove.length)return '试试先取下「'+goods[best.remove[0]].name+'」。'
  if(best.i!==draft.host)return '试试请'+hands[best.i].name+'带队。'
  if(best.add.length)return '试试装上「'+goods[best.add[0]].name+'」。'
  return '这车已经可以出发了。'
}

export function openInn({panel,s,act,save,chime,icon}){
  const root=document.createElement('div')
  root.className='innPage'
  panel.replaceChildren(root)
  const {trips,plans}=s.inn
  if(!drafts.has(s))drafts.set(s,{host:0,bags:[]})
  const draft=drafts.get(s),find=q=>root.querySelector(q)
  let busy=false,unsaved=false,proposed
  function page(section,body,host=draft.host){
    const tabs=[['trip','驮队'],['build','改建'+(nextBuild(s)?' ◆':'')],['book','驿历 '+trips.length+'/9']]
    root.innerHTML='<header>'+icon('wagon')+'<strong>风驿</strong><nav>'+tabs.map(([id,label])=>btn(id,label,id===section?'chosen':'')).join('')+
      '</nav><button data-action="close" aria-label="关闭风驿">×</button></header><canvas aria-label="风驿远景"></canvas>'+
      (unsaved?'<p>进度仅暂存在本页，关闭后可能丢失。</p>':'')+body
    viewInn(find('canvas'),s,host)
    panel.scrollTop=0
    if(panel.open)find('[data-action=close]').focus({preventScroll:true})
  }
  function stock(){
    return '<div class="pantry">'+['food','wood','stone','wool'].map(k=>'<span>'+icon(stocks[k][1])+stocks[k][0]+' '+s.store[k]+'</span>').join('')+'</div>'
  }
  function pack(){
    if(!ready(s)){if(nextBuild(s))build();else book();return}
    const index=trips.length,j=journeys[index]
    page('trip','<section class="postStory"><h3>第 '+(index+1)+' 趟 · '+j.title+'</h3><p>'+journeyText(trips,index)+'</p></section>'+
      '<div class="loadingBay"><section><div class="innLabel">沿途两站 <small>备齐一站就能出发</small></div>'+
      '<div class="requests"></div><div class="innLabel">谁来带队 <small>收过河灯的村民专长 +1</small></div>'+
      '<div class="porters">'+hands.map(({name,skill:key},i)=>btn('lead-'+i,face(i)+'<b>'+name+'</b><small>'+cargoNames[key]+'+'+skill(s,i)+'</small>')).join('')+
      '</div><p class="leadTip"></p></section><section><div class="innLabel">挑选货物 <small>再点一次卸下</small>'+btn('tip','提示一步')+'</div>'+
      '<div class="wares">'+goods.map((g,i)=>{
        const item=cargo(s,i),short=Object.entries(item.cost).some(([k,n])=>s.store[k]<n)
        return btn('bag-'+i,'<b>'+icon(g.icon)+g.name+'</b><span>'+valueText(g.value)+'</span><small>'+costText(item.cost)+'</small>',short?'poor':'')
      }).join('')+'</div>'+stock()+
      '<div class="payload"></div><div class="packTip" aria-live="polite"></div>'+btn('go','出发','innGold')+'</section></div>')
    update()
  }
  function update(message=''){
    const {host,bags}=draft,index=trips.length
    const q=quote(s,index,host,bags)
    const used=new Set(trips.map(t=>t.host))
    for(const [i,b] of [...root.querySelectorAll('.porters button')].entries()){
      b.setAttribute('aria-pressed',host===i)
      b.classList.toggle('tried',used.has(i))
    }
    for(const [i,b] of [...root.querySelectorAll('.wares button')].entries())b.setAttribute('aria-pressed',bags.includes(i))
    find('.leadTip').textContent=hands[host].name+' · '+hands[host].tip
    find('.requests').innerHTML=journeys[index].stops.map((o,i)=>
      '<div class="trail '+(q.served[i]?'met':'')+'"><b>'+(q.served[i]?'✓ ':'◇ ')+o.name+'</b><span>基础 '+icon(stocks[o.kind][1])+stocks[o.kind][0]+' +'+o.amount+'</span><div>'+
      o.need.map((n,k)=>n?'<span class="'+(q.deficits[i][k]?'':'enough')+'">'+cargoNames[k]+' '+q.supply[k]+'/'+n+'</span>':'').join('')+
      '</div></div>').join('')
    find('.payload').innerHTML='<b>货格 '+bags.length+'/'+slots(s)+'</b><span>'+(Object.keys(q.cost).length?'消耗 '+costText(q.cost):bags.length||!q.error?'无需消耗材料':'点上面的货物装车')+'</span>'
    const both=q.served.every(Boolean)
    find('.packTip').textContent=message||q.error||((both?'双站  ':'单站多五成  ')+sumText(q.reward))
    const send=find('[data-inn=go]')
    send.disabled=!!q.error
    send.textContent=q.error?'出发':both?'两站一起送　›':'送往'+journeys[index].stops[q.served.indexOf(true)].name+'　›'
  }
  function receipt(i,fresh){
    const t=trips[i],j=journeys[i],host=hands[t.host]
    const stops=j.stops.filter((o,n)=>t.served[n])
    const first=trips.findIndex(x=>x.host===t.host)===i
    page('book','<div class="returnPage"><div class="innLabel">第 '+day(t.t)+' 天 · '+j.title+'<small>带回了「'+j.piece+'」</small></div>'+
      (fresh?'':'<p>'+journeyText(trips,i)+'</p>')+stops.map(o=>'<article><b>'+o.name+'</b><p>'+o.news+'</p></article>').join('')+
      '<div class="innVoice">'+face(t.host)+'<p><b>'+host.name+'</b>　'+(first?host.memory:host.tip)+'</p></div>'+
      '<div class="haul">'+sumText(t.reward)+'</div>'+
      (fresh&&nextBuild(s)?btn('build','有材料了 · '+nextBuild(s).title+'　›','innGold'):
        fresh&&ready(s)?btn('trip','去准备下一趟　›','innGold'):btn('book','翻开驿历','innGold'))+
      '<button data-action="close">回到山谷</button></div>',t.host)
  }
  function depart(){
    const index=trips.length
    if(!act({type:'expedition',index,host:draft.host,bags:draft.bags}))return
    unsaved=!save()
    draft.bags=[]
    busy=true
    chime(523,.035,.7)
    const start=performance.now(),canvas=find('canvas')
    find('[data-inn=go]').textContent='驮队出发了…'
    for(const b of root.querySelectorAll('[data-inn]'))b.disabled=true
    function frame(now){
      if(!panel.open||!panel.contains(root))return
      const t=(now-start)/1050
      if(t<1){viewInn(canvas,s,draft.host,t);requestAnimationFrame(frame);return}
      busy=false;chime(784,.042,1)
      receipt(index,true)
    }
    if(matchMedia('(prefers-reduced-motion: reduce)').matches)frame(start+1100)
    else requestAnimationFrame(frame)
  }
  function build(choice){
    proposed=choice
    const stage=nextBuild(s),next=stages[plans.length]
    const history=plans.map(id=>{
      const p=planFor(id)
      return '<article><b>✓ '+p.name+'　·　'+p.effect+'</b><p>'+p.story+'</p></article>'
    }).join('')
    const options=stage?'<div class="innLabel">'+stage.title+'<small>本次改建二选一</small></div>'+
      '<div class="blueprints">'+stage.plans.map(p=>btn('pick-'+p.id,'<b>'+p.name+'</b><span>'+p.effect+'</span>',choice===p.id?'chosen':'')).join('')+
      '</div>'+btn('confirm',choice?'确认建造'+planFor(choice).name+' · 本局保留':'选一个方案','innGold',!choice):
      '<p>'+(!next?'风驿修好了。路过的人也有地方歇脚了。':s.result?'长冬已经过去，驿簿上留下了这一路的足迹。':'再完成 '+(next.count-trips.length)+' 趟，就能「'+next.title+'」。')+'</p>'
    page('build','<div class="returnPage"><div class="keeps">'+(trips.map(t=>'◇ '+journeys[t.index].piece).join('　')||'第一趟驮队会带回修驿站的材料。')+'</div>'+
      options+history+(ready(s)?btn('trip','准备驮队　›'):'<button data-action="close">回到山谷</button>')+'</div>')
  }
  function book(){
    const next=journeys[trips.length],used=new Set(trips.map(t=>t.host))
    const message=ready(s)?'今天可以出发，之前错过的旅程也能补上。':
      s.result?'长冬已经过去。':!next?'驮队都回来了。':('第 '+next.day+' 天清晨再出发。'+(next.index===1?'修通西河桥也能提前出发。':''))
    page('book','<div class="returnPage"><div class="innLabel">驿历 · 共走过 '+trips.reduce((n,t)=>n+t.served.filter(Boolean).length,0)+' 站<small>带过队的村民 '+used.size+'/5</small></div>'+
      '<p>'+message+'</p>'+(s.result?.inn?'<p>'+s.result.inn.text+'</p>':'')+
      (ready(s)?btn('trip','准备驮队　›','innGold'):'')+(nextBuild(s)?btn('build','改建风驿　›'):'')+
      '<div class="ledger">'+journeys.map((j,i)=>{
        const t=trips[i],open=i<unlocked(s)
        return btn(t?'read-'+i:'trip','<small>第 '+j.day+' 天</small><b>'+(t||open?j.title:'未启程')+'</b><span>'+
          (t?hands[t.host].name+'　'+(t.served.every(Boolean)?'两站':'一站')+' ›':s.result?'已过季':open?(i===trips.length?'可出发':'待补送'):'未开放')+'</span>','',!t&&(!open||i!==trips.length))
      }).join('')+'</div><button data-action="close">回到山谷</button></div>')
  }
  root.onclick=e=>{
    const b=e.target.closest('[data-inn]')
    if(!b||b.disabled||busy)return
    const [action,key]=b.dataset.inn.split('-')
    if(action==='trip')pack()
    if(action==='book')book()
    if(action==='read')receipt(+key,false)
    if(action==='build')build()
    if(action==='pick')build(key)
    if(action==='confirm'&&proposed&&act({type:'rebuild',plan:proposed})){
      unsaved=!save();chime(880,.04,1.1);build()
    }
    if(action==='lead'){
      draft.host=+key;viewInn(find('canvas'),s,draft.host);update();chime(494,.018,.2)
    }
    if(action==='bag'){
      const i=+key
      if(draft.bags.includes(i))draft.bags=draft.bags.filter(n=>n!==i)
      else if(draft.bags.length>=slots(s)){update('车已装满。再点一次已选货物可以卸下。');return}
      else draft.bags.push(i)
      update();chime(330+draft.bags.length*66,.022,.16)
    }
    if(action==='tip')update(suggest(s,trips.length,draft))
    if(action==='go')depart()
  }
  if(nextBuild(s))build()
  else pack()
  if(!panel.open)panel.showModal()
}
