import {feasts,landmarks,shops,sites,goods,fares,upgrade,orders,supplies,expansions,moveCost} from '../content/town.js'
import {street,workshop} from '../art/town.js'
import {feastCost,shifts,canTrade,canPlan,count,production,knows,encounter,finale,describe,enough,funds,income} from '../sim/town.js'
import {allowed,total} from '../sim/fair.js'
import {B} from '../content/balance.js'

const button=(key,line,cls='',off=false,attrs='')=>'<button data-town="'+key+'" class="'+cls+'" '+(off?'disabled':'')+' '+attrs+'>'+line+'</button>'
const tag=(text,on=false)=>'<span class="twTag '+(on?'boost':'')+'">'+text+'</span>'
const shopImage=(id,level)=>'<img class="twShop" alt="" src="'+workshop(id,level).toDataURL()+'">'
const records=new WeakMap()
const tabs=['营造','市集','街闻','节庆','账本']
const keys=['build','market','news','fair','ledger']
const materials=['coin','wood','stone','food','wool','reserve']
const names=['铜钱','木材','石料','食物','羊毛','冬粮']
const seasonName='春夏秋冬'
const grades=['','一阶','二阶']
const prompts=['踏花','捞宝','分粮','守岁']
const stampIcons=['sprout','water','wheat3','lantern']
const currency='<i class="twCoin" aria-hidden="true"></i>'
export function townBadge(el,s){
  const t=s.town
  el.classList.toggle('fresh',!s.result&&(t.deal===null||!t.fair.done))
  const label=s.result?'回顾':t.deal===null?'街闻':!t.fair.done?prompts[t.fair.kind]:'开工 '+(shifts(t)-t.worked.length)
  if(el.lastChild.textContent!==label)el.lastChild.textContent=label
}
function info(t,id,i){
  const sh=shops[id],p=production(t,i,id)
  return '<div class="twTags">'+tag(sites[sh.site]+' +2',p.matches)+tag(seasonName[sh.season]+'季 +2',p.seasonal)+tag('邻'+shops[sh.partner].name+' +2',p.linked)+'</div>'+
    '<div class="twPay"><span>每日 '+goods[sh.key]+'+'+p.daily+'</span><strong>开工 '+describe(p.batch)+'</strong></div>'
}
function puzzle(f,icon,ended){
  function tile(i){
    const selected=f.picks.includes(i)
    let text='',cls='',label=''
    if(f.kind===0){
      const on=f.path.includes(i)
      text=selected?(i===f.picks.at(-1)?icon('person000'):f.picks.indexOf(i)+1):on?'<i class="twBloom"></i>':icon('bush1')
      label=selected?'已走过':on?'花丛':'灌木'
      cls=selected?'twTrail':on?'petals':'wild'
    }else if(f.kind===1){
      const found=f.found.includes(i),open=found||selected
      const [pic,name]=[['apple','苹果'],['egg','鸟蛋'],['cake','点心'],['wool','羊毛'],['lantern','水灯'],['nails','铁钉']][f.cards[i]]
      text=open?icon(pic):'<i class="twLeaf"></i>'
      label=open?name:'浮叶'
      cls=found?'caught':open?'turned':'pond'
    }else if(f.kind===2){
      text=icon('wheat3')+f.weights[i]+'斤'
      label=f.weights[i]+'斤'
      cls=selected?'picked':'basket'
    }else{
      text=icon('lantern');cls=f.lights[i]?'lit':'dim';label=f.lights[i]?'亮灯':'暗灯'
    }
    return button('play-'+i,text,cls+(f.hint===i?' twHint':''),ended||!allowed(f,i),'aria-label="第'+(i+1)+'格 '+label+'"')
  }
  const size=[16,12,9,9][f.kind]
  return '<div class="twPuzzle twSeason'+f.kind+'">'+Array.from({length:size},(_,i)=>tile(i)).join('')+'</div>'
}
function status(f){
  if(f.done)return '共 '+f.turns+' 步 · 本季已盖印'
  if(f.kind===0)return f.picks.length+' / 12 丛　'+(f.picks.length===1?'从小人旁的花开始':f.hint===f.picks.at(-1)?'点小人，退一步':'沿相邻花丛继续')
  if(f.kind===1)return f.found.length/2+' / 6 对　'+(f.picks.length===2?'没配上，再翻一片':'两两配对')
  if(f.kind===2)return f.picks.length+' / 3 筐　'+total(f)+' / '+f.target+' 斤'+(f.picks.length===3?' · 换一筐':'')
  return f.lights.filter(Boolean).length+' / 9 盏　'+f.turns+' 次拨灯'
}

export function openTown({s,panel,act,icon,save,chime,wait}){
  const root=document.createElement('div')
  root.className='tw'
  const state=records.get(s)??{tab:0,i:0}
  records.set(s,state)
  let projects=false,choice=null
  let t,tab=s.result?4:state.tab,i=state.i,plan=null,moving=false,receipt='',temporary=false
  const ended=!!s.result
  panel.replaceChildren(root)
  if(!panel.open)panel.showModal()
  const cost=delta=>Object.entries(delta).map(([k,n])=>'<span class="'+(funds(s,k)<-n?'short':'')+'">'+goods[k]+Math.abs(n)+'</span>').join(' ')
  const payButton=(key,label,delta,off=false)=>button(key,label+'　'+cost(delta),'primary',ended||off||!enough(s,delta))
  function board(){
    return '<div class="twBoard"><canvas aria-hidden="true"></canvas>'+t.lots.map((o,j)=>{
      const available=t.opened.includes(j)
      const label=o?shops[o.id].name+(o.level>1?' ★':''):sites[t.land[j]]+(available?'':' · 拓')
      return button('lot-'+j,'<span>'+label+'</span>','twLot '+(j===i&&tab===0?'current ':'')+(!available?'locked ':'')+(moving&&available&&i!==j?'target':''),
        moving&&!available,'style="left:'+(7.5+j%3*30)+'%;top:'+(j<3?9:53.4)+'%" aria-label="地块'+(j+1)+' '+label+'"')
    }).join('')+'</div>'
  }
  function plans(){
    if(t.project!==null){
      const p=landmarks[t.project]
      return '<article><small>南街地标 · 已落成</small><h3>'+p.name+'</h3><p>'+p.effect+'</p></article>'+button('cancel','返回工坊')
    }
    if(choice!==null){
      const p=landmarks[choice]
      return '<article><h3>'+p.name+'</h3><p>'+p.effect+'</p></article><p>每局只能选一座。'+(canPlan(t)?'建成后一直生效。':'还需三家工坊，至少一家扩至二阶。')+'</p><div class="twRow">'+button('back','再想想')+payButton('project','动工',p.cost,!canPlan(t))+'</div>'
    }
    return '<article><h3>共建地标 · 本局二选一</h3><p>开三家工坊，至少一家扩至二阶。</p></article><div class="twOptions">'+t.proposals.map(j=>{
      const p=landmarks[j]
      return button('design-'+j,'<span>'+p.name+'<small>'+p.effect+'</small><small>'+cost(p.cost)+'</small></span><b>›</b>')
    }).join('')+'</div>'+button('cancel','返回工坊')
  }
  function building(){
    if(projects)return plans()
    const o=t.lots[i],id=o?.id??plan,place=sites[t.land[i]]
    const heading='<h3>'+place+' · '+(i+1)+' 号地</h3>'
    if(moving)return '<article><h3>给'+shops[o.id].name+'搬家</h3><p>点街图另一块已开土地，空地可迁入，有铺就交换。花 1 钱，保留等级和今日开工记录。</p>'+button('cancel','取消搬迁')+'</article>'
    if(!t.opened.includes(i)){
      const price=expansions[t.opened.length-4]
      return '<article>'+heading+'<p>这片地还没有开通。辟地后，可以在这里新开工坊，也可以从别处迁来。</p>'+payButton('expand','开拓',price)+'</article>'
    }
    if(id===null){
      return '<article>'+heading+'<p>先挑一家工坊，看看能赚多少。每种限建一家。</p></article><div class="twCatalog">'+shops.map((sh,j)=>{
        const built=knows(t,j)
        return button('plan-'+j,shopImage(j)+'<span>'+sh.name+(sh.site===t.land[i]?'<em>适宜</em>':'')+'<small>'+(built?'已有一家':cost(sh.cost))+'</small></span>','',built||ended)
      }).join('')+'</div>'
    }
    const sh=shops[id],p=production(t,i,id),worked=t.worked.includes(id)
    const card='<article><div class="twShopHead">'+shopImage(id,o?.level)+'<div><small>'+place+' · '+(i+1)+' 号地　'+(o?grades[o.level]:'建造预览')+'</small><h3>'+sh.name+'</h3></div></div>'+
      info(t,id,i)+'</article>'
    if(!o)return card+'<p>绿色条件已生效。工坊与对应邻居上下或左右相连，每日还多收 1 份。</p><div class="twRow">'+button('cancel','重选')+payButton('build','建造',sh.cost)+'</div>'
    return card+'<div class="twRow">'+button('work',worked?'今天已开工':t.worked.length===shifts(t)?'今日工班已满':!enough(s,p.batch)?'原料不够':'开工一批','primary',ended||worked||t.worked.length===shifts(t)||!enough(s,p.batch))+
      button('move','搬迁 · 钱1','',ended||!enough(s,moveCost))+'</div>'+
      (o.level===1?'<p>扩建后每天多收 1 份，开工时再多收 2 份。</p>'+payButton('upgrade','扩建',upgrade):'<p>已扩至二阶。可以试试调整相邻工坊的位置。</p>')
  }
  function market(){
    return '<article><h3>今日收货 · '+(t.project===1?'双单可接':'两单选一')+'</h3><p>货从村仓出，和村民用的是同一批。明天换新单。</p></article><div class="twOptions">'+t.offers.map((n,j)=>{
      const [name,delta]=orders[n]
      return button('order-'+j,'<span>'+name+'<small>'+describe(delta)+'</small></span><b>'+(t.filled.includes(j)?'已交货':!canTrade(t,j)?'已收摊':enough(s,delta)?'交货 ›':'缺货')+'</b>','',ended||!canTrade(t,j)||!enough(s,delta))
    }).join('')+'</div><h3>铜钱补货</h3><div class="twCatalog">'+supplies.map((delta,j)=>button('buy-'+j,icon(['apple','wood','rock0','wool'][j])+describe(delta),'',ended||!enough(s,delta))).join('')+'</div>'+
      '<h3>'+icon('soup')+'长街宴 · '+feasts[t.fair.kind][0]+'</h3>'+
      (t.feasted?'<p>今天开过席了。点村民可以重温这顿饭。</p>':'<p>一天一席，全村 '+s.people.length+' 人饱腹 +25，体力 +15，心情 +8。</p>'+payButton('feast','请全村吃饭',feastCost(s),!s.people.length))
  }
  function news(){
    const [title,line,a,b,later,need,c]=encounter(t),closed=t.deal!==null
    const options=[a,b,c].map(([choice,delta],j)=>{
      const locked=j===2&&t.project!==3&&!knows(t,need)
      const after=j===1?'<small>'+(finale(s)?'当天回礼':'明日回礼')+' · '+describe(later[1])+'</small>':''
      return button('event-'+j,'<span>'+choice+'<small>'+describe(delta)+(j===2?t.project===3?' · 学堂帮忙':' · 需'+shops[need].name:'')+'</small>'+after+'</span><b>'+(t.deal===j?'已选':locked?'未建':!enough(s,delta)?'不足':'›')+'</b>','',ended||closed||locked||!enough(s,delta))
    })
    return '<article><small>第 '+t.day+' 天 · 南街来客</small><h3>'+title+'</h3><p>'+line+'</p></article><div class="twOptions">'+(closed?options[t.deal]:options.join(''))+'</div><p>'+(closed?'今天的事已经办妥。明天再来听听街上的动静。':'今日任选一项，也可以让它过去。')+'</p>'
  }
  function ledger(){
    return '<article><h3>南街账本 · '+count(t)+' 家工坊</h3><p>交货 '+t.sales+' 单　处理 '+t.events+' 件街闻　开席 '+t.meals+' 回</p></article><div class="twLines">'+
      (t.log.map(l=>'<p><b>第'+l.day+'天</b>'+l.msg+'</p>').join('')||'<p>每笔交易、开工和回礼都会记在这里，保留最近 30 条。</p>')+'</div>'
  }
  function celebration(){
    const f=t.fair,festival=fares[f.kind]
    return '<article><small>'+seasonName[f.kind]+'日节庆 · '+(f.done?'已入村仓':'过关送')+' '+describe(festival.prize)+'</small><h3>'+icon(festival.icon)+festival.name+'</h3><p>'+(f.done?festival.end:festival.rule)+'</p></article>'+
      '<div class="twStatus">'+status(f)+'</div>'+
      (f.done||ended?'':'<div class="twRow">'+button('hint','提示一步','',f.hint!==null)+button('reset','重新来过')+'</div>')+
      '<div class="twStamps">'+fares.map(({name},k)=>'<span class="'+(t.stamps[k]?'got':'')+'">'+icon(stampIcons[k])+name+(t.stamps[k]?' ×'+t.stamps[k]:'')+'</span>').join('')+'</div>'+
      '<p>本季都能参加，不耗工班。'+(s.mode==='sandbox'?'下一年有新题和新奖励。':'每季可盖一枚节印。')+'</p>'
  }
  function render(reset=false){
    const scroll=panel.scrollTop
    t=s.town
    state.i=i;state.tab=tab
    const k=t.period%4,days=k===3&&s.mode==='story'?B.longWinter:B.seasonDays
    const left=days+t.period*B.seasonDays-t.day+1
    const badges=[false,t.offers.some((_,j)=>canTrade(t,j)),t.deal===null,!t.fair.done,false]
    const daily=describe(income(t))
    const flow=tab===3?puzzle(t.fair,icon,ended):board()+
      '<div class="twSummary"><b>'+(daily?'每日送货':'第一家工坊')+'</b><span>'+(daily||'点地块选址，建好就能开工')+'</span></div>'+
      (t.pending?'<p class="twNotice">明日回礼　'+describe(t.pending[1])+'</p>':'')+
      (tab===0?'<div class="twGoal"><span>零点送货 · 每家每日可开工一次</span>'+button('plans',t.project===null?'共建地标 ›':landmarks[t.project].name+' ›',canPlan(t)&&t.project===null?'primary':'')+'</div><p class="twGuide">'+(daily?'冬粮和羊毛用于过冬。':'缺钱可去市集交货，或参加节庆。')+'</p>':'')
    root.dataset.tab=keys[tab]
    const page=[building,market,news,celebration,ledger][tab]()
    root.innerHTML='<header>'+icon('home0')+'<strong>南街</strong><nav>'+tabs.map((name,j)=>button(keys[j]+'Tab',name,(j===tab?'here ':'')+(badges[j]&&!ended?'unread':''))).join('')+'</nav><button data-action="close" aria-label="关闭南街">×</button></header>'+
      '<div class="twStore">'+materials.map((key,j)=>'<span title="'+names[j]+'">'+(j?icon(['','wood','rock0','apple','wool','cake'][j]):currency)+'<small>'+names[j]+'</small>'+funds(s,key)+'</span>').join('')+'</div>'+
      '<div class="twDate"><span>'+seasonName[k]+' · 第 '+t.day+' 天　'+(ended?'长冬过后':left===1?'本季最后一天':'本季余 '+left+' 天')+'</span><b>工班 '+(shifts(t)-t.worked.length)+' / '+shifts(t)+'</b></div>'+
      (receipt||temporary?'<div role="status" class="twNotice">'+receipt+(temporary?'　进度仅保留到本页关闭。':'')+'</div>':'')+
      '<div class="twSplit '+(tab===3?'playing':'')+'"><section>'+flow+'</section><section class="twRight">'+page+'</section></div>'+
      '<footer><span title="在设置里的新世界中输入同一编号，可复玩这局。">山谷编号 '+s.seed+'</span>'+
      (ended?'南街已封账':finale(s)?'最后一天，明日不再送货':button('wait','快进到明天　▸▸'))+'</footer>'
    if(tab!==3)street(root.querySelector('canvas'),s)
    panel.scrollTop=reset?0:scroll
  }
  root.onclick=e=>{
    const btn=e.target.closest('[data-town]')
    if(!btn||btn.disabled)return
    const [op,num]=btn.dataset.town.split('-'),n=Number(num),next=keys.indexOf(op.replace(/Tab$/,''))
    if(op==='wait'){wait();return}
    receipt=''
    if(op.endsWith('Tab')){
      tab=next;plan=null;moving=false;projects=false;choice=null
      render(true);return
    }
    if(op==='lot'&&!moving){i=n;tab=0;plan=null;projects=false;choice=null}
    else if(op==='plans'){projects=true;choice=null;moving=false;plan=null}
    else if(op==='design')choice=n
    else if(op==='back')choice=null
    else if(op==='plan')plan=n
    else if(op==='cancel'){plan=null;moving=false;projects=false;choice=null}
    else if(op==='move')moving=true
    else{
      const pos=op==='project'?choice:Number.isInteger(n)&&op!=='lot'?n:i
      const cmd={type:'town',revision:t.revision,op:op==='lot'?'move':op,i:pos,id:op==='lot'?n:plan}
      if(!act(cmd))return
      if(!['reset','play','hint'].includes(op)||s.town.fair.done&&op==='play')receipt=s.town.log[0].msg
      if(op==='lot')i=n
      plan=null;moving=false
      temporary=!save()
      chime(op==='play'&&!s.town.fair.done?430+n*24:784,.035,.32)
    }
    render(op==='lot'||op==='move')
    if(['plan','plans','design','back','build','upgrade','project'].includes(op))root.querySelector('.twRight').scrollIntoView({block:'nearest'})
  }
  render(true)
}
