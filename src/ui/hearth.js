import {arcs,pairs,favours} from '../content/hearth.js'
import {day} from '../sim/grid.js'
import {portrait} from '../art/portraits.js'
import {drawFireside,stall} from '../art/hearth.js'
import {nextVote,question,solved,favourOptions,status,strained,closeness,teamed,lastVisit,invitationError,describe,dailyGift,projects} from '../story/hearth.js'

const face=(who,mood='calm')=>'<img alt="" src="'+portrait(who,mood)+'">'
const btn=(k,text,cls='',off=false)=>'<button data-fire="'+k+'" class="'+cls+'" '+(off?'disabled':'')+'>'+text+'</button>'
const couple=id=>pairs[id].pair.join('和')
const people=id=>'<span class="hfCouple">'+pairs[id].pair.map(n=>face(n)).join('')+'</span>'
const speech=(who,text,mood='calm')=>'<div class="hfLine">'+face(who,mood)+'<p><b>'+who+'</b>　'+text+'</p></div>'
const chat=(speakers,lines)=>lines.map((line,i)=>speech(speakers[i],line)).join('')
const tieList=ties=>'<div class="hfTies">'+ties.map(t=>'<span class="'+(t.to<t.from?'sore':'')+'">'+couple(t.id)+'　'+t.from+' → '+t.to+'</span>').join('')+'</div>'
const benefit=(index,o)=>o.partner?'每天首次劳作多收一份产物，交情 +2':(index%2?'这次领到 ':'现在和每天清晨 ')+describe(o.output)
const pairNames=id=>pairs[id].pair.join(' · ')
const close='<button data-action="close" aria-label="关闭围炉">×</button>'
const place=(i,j)=>'<img class="hfStall" alt="" src="'+stall(i,j).toDataURL()+'">'
function talk(v){
  return '<div class="hfReceipt"><strong>第 '+day(v.t)+' 天 · '+(v.patched?'解开心结':'火边私语')+'</strong>'+chat(v.pair,v.lines)+tieList([v.tie])+'</div>'
}
export function openHearth({s,panel,tab,act,save,chime,icon,watch}){
  const root=document.createElement('div'),h=s.hearth
  root.className='hearth'
  panel.replaceChildren(root)
  if(!panel.open)panel.showModal()
  let n=nextVote(s)
  let selected=h.pending?.id??h.knots[0]??(n?.id<3?n.id:h.visits.at(-1)?.id??0)
  let proposal=null,temporary=false
  const find=q=>root.querySelector(q)
  function show(screen,body,duo=[]){
    root.innerHTML='<header>'+icon('camp')+'<strong>围炉</strong><nav>'+
      [['vote','议事 '+h.votes.length+'/7'],['pair','牵线'],['log','村志']].map(([key,label])=>btn(key,label,screen===key?'here':'')).join('')+
      '</nav>'+close+'</header><canvas aria-label="月光下的篝火"></canvas>'+
      (temporary?'<p>浏览器未保存进度，请保持本页打开。</p>':'')+body
    panel.scrollTop=0
    find('[data-action=close]').focus({preventScroll:true})
    drawFireside(find('canvas'),s,duo)
  }
  function story(q,index){
    return '<section class="hfStory"><article><small>第 '+(index+1)+' 场　◆　'+(index===6?'长冬':index%2?'后续':'分歧')+'</small><h3>'+q.title+'</h3><p>'+q.intro+'</p></article>'+
      chat(q.speakers,q.lines)+'</section>'
  }
  function preview(q){
    const id=n.id,i=n.index
    return q.options.map((o,j)=>{
      const pict=i<6&&!(i%2)?place(id,j):icon(o.icon||(j?'heart':q.icon))
      const pitch=o.proposer&&i%2===0?'<small>'+o.proposer+'</small>':''
      const info=o.locked?'<span>'+o.locked+'　›</span>':
        '<span>'+benefit(i,o)+'</span><small>'+(o.hurt?o.ties[0].label+' · '+couple(id)+'有心结':o.ties.length>1?'五人彼此更亲近':o.ties[0].label)+'</small>'
      return btn('pick-'+j,pict+'<div>'+pitch+'<b>'+o.name+'</b>'+info+'</div><i>'+(o.locked?'◇':proposal===j?'✓':'›')+'</i>',
        'hfOption '+(o.locked?'locked':proposal===j?'picked':''))
    }).join('')
  }
  function vote(){
    const now=nextVote(s)
    n=now
    if(!now||!now.ready){
      const next=now?'第 '+now.day+' 天清晨再来':s.result?'长冬已经过去':'炉边的事都议完了'
      const id=now?.id,early=now?.index%2&&!s.result&&!invitationError(s)
      const last=h.visits.at(-1)
      show('vote','<div class="hfWait"><h3>'+next+'</h3>'+
        (early?'<p>让'+couple(id)+'到火边聊一聊，今天就能听见下文。</p>':'')+
        (h.pending?btn('watch','去看他们赴约','hfMain'):!s.result?btn(early?'pair-'+id:'pair','去给村民牵线　›','hfMain'):'')+
        (last?talk(last):'')+btn('log','查看村志　›','hfQuiet')+'</div>')
      return
    }
    const q=question(s,now.index),o=q.options[proposal]
    const last=h.visits.at(-1)
    const reminder=last?.id===now.id&&last.t>=(h.votes.at(-1)?.t??0)
    show('vote','<div class="hfColumns">'+story(q,now.index)+'<section class="hfChoices">'+
      '<div class="hfHint">让风捎去哪个主意？</div>'+preview(q)+
      (o?'<div class="hfConsequences">'+tieList(o.ties)+(o.hurt?'<p>'+couple(now.id)+'会有心结，可通过牵线和好。</p>':'')+
      btn('confirm','定下「'+o.name+'」','hfMain')+'</div>':
      (reminder?btn('pair-'+now.id,'♥ '+couple(now.id)+(last.patched?'和好了':'聊过了')+' · 重听　›','hfQuiet'):
        h.pending?btn('watch','去看他们赴约　›','hfQuiet'):'<p class="hfFoot">先选提议看影响，确认才生效。</p>'))+'</section></div>')
  }
  function result(v){
    const q=question(s,v.index),o=q.options[v.choice],id=Math.floor(v.index/2),next=nextVote(s)
    const primary=o.hurt?btn('pair-'+id,'帮'+couple(id)+'解开心结　›','hfMain'):next?.ready?btn('vote','听听下文　›','hfMain'):btn('log','看看村里有了什么变化　›','hfMain')
    show('vote','<div class="hfWait"><article><small>第 '+day(v.t)+' 天 · 议定</small><h3>'+o.name+'</h3><p>'+o.reply+'</p></article>'+
      (o.hurt?speech(o.hurt.name,o.hurt.text,'low'):'')+tieList(v.ties)+'<p>'+benefit(v.index,o)+'</p>'+primary+
      '<button data-action="close" class="hfQuiet">回到村庄</button></div>')
  }
  const available=id=>!s.result&&lastVisit(s,id)&&!solved(s,id)&&!strained(s,id)
  function memento(v){
    const f=favours[v.id],o=favourOptions(s,v.id)[v.choice]
    return '<article><small>'+couple(v.id)+' · '+f.name+'</small><h3>'+o.name+'</h3><p>'+o.text+'</p>'+
      (v.choice?'':'<small>已收到 '+describe(o.output)+'</small>')+'</article>'+tieList(v.ties)
  }
  let considered
  function favour(index){
    considered=index
    const f=favours[selected],items=favourOptions(s,selected),done=solved(s,selected)
    const buttons=items.map((o,i)=>btn('idea-'+i,icon(i?'heart':'sprout')+
      '<div><b>'+o.name+'</b><span>'+(i?'把心意分给'+f.third:describe(o.output))+'</span><small>'+
      o.ties.map(t=>t.label).join(' · ')+'</small></div><i>'+(i===index?'✓':'›')+'</i>','hfOption '+(i===index?'picked':''))).join('')
    show('pair','<div class="hfWait">'+(done?memento(done):'<article><small>'+couple(selected)+' · 火边小事</small><h3>'+f.name+'</h3><p>'+f.intro+'</p></article>'+
      buttons+(index==null?'<p>这件事只能定一次。想一想，再告诉他们。</p>':btn('agree','就这么办　›','hfMain')))+
      (nextVote(s)?.ready?btn('vote','继续议事　›','hfQuiet'):'')+btn('pair','回到牵线','hfQuiet')+'</div>',pairs[selected].pair)
  }
  function pair(){
    const id=selected,latest=lastVisit(s,id),err=invitationError(s),pending=h.pending
    const caption=strained(s,id)?'上回没说开。见面能解开心结，交情 +24。':teamed(s,id)?'这对搭档每天第一回干活，都会替对方搭把手。':'每天可约一对村民，见面后交情 +16，最高 100。'
    const list=pairs.map(({id})=>{
      const value=closeness(s,id)
      return btn('pair-'+id,people(id)+'<div><b>'+pairNames(id)+'</b><span><em>'+(available(id)?'有小事':status(s,id))+'</em>　♥ '+value+'</span><i><u style="width:'+value+'%"></u></i></div>',
        'hfFriend '+(id===selected?'picked ':'')+(strained(s,id)?'sore':''))
    }).join('')
    show('pair','<div class="hfSocial"><section><h3>'+couple(id)+'　·　'+status(s,id)+'</h3><p>'+caption+'</p>'+
      (available(id)?btn('errand','火边小事 · '+favours[id].name+'　›','hfMain'):'')+
      (pending?btn('watch','去看'+couple(pending.id)+'赴约　›','hfMain'):!s.result?btn('ask',err||'约他们在篝火旁见面　›','hfMain',!!err):'')+
      (latest?talk(latest):'')+(nextVote(s)?.ready?btn('vote','回到议事　›','hfQuiet'):'')+'</section>'+
      '<div class="hfPeople">'+list+'</div></div>',pairs[id].pair)
  }
  function log(){
    const total=Object.fromEntries(Object.entries(h.total).filter(([,n])=>n))
    const village=projects(s).map((p,i)=>{
      const help=h.shifts[i]
      return '<div class="hfWork">'+(i<3?place(i,h.votes[i*2].choice):icon(p.icon))+'<div><b>'+p.name+'</b>　'+describe(p.output)+
        (teamed(s,i)?'<p>'+couple(i)+'搭档 · 互助 '+(help?.count??0)+' 次'+(help?'，最近一次在第 '+help.day+' 天':'')+'</p>':'')+'</div></div>'
    }).join('')
    const records=[...h.votes,...h.visits,...h.favours].reverse().sort((a,b)=>b.t-a.t).map(v=>{
      if(h.favours.includes(v))return '<details><summary>第 '+day(v.t)+' 天　火边小事 · '+favours[v.id].name+'</summary><p>'+favours[v.id].intro+'</p>'+memento(v)+'</details>'
      if(v.pair)return '<details><summary>第 '+day(v.t)+' 天　'+couple(v.id)+(v.patched?'和好':'相约')+'</summary>'+talk(v)+'</details>'
      const q=question(s,v.index),o=q.options[v.choice]
      return '<details><summary>第 '+day(v.t)+' 天　'+q.title+' · '+o.name+'</summary><p>'+v.intro+'</p>'+chat(q.speakers,q.lines)+
        '<p>'+o.reply+'</p>'+(o.hurt?speech(o.hurt.name,o.hurt.text,'low'):'')+tieList(v.ties)+'</details>'
    }).join('')
    show('log','<div class="hfLog"><article><h3>村里的新气象</h3><p>'+(village?'每天清晨　'+describe(dailyGift(s)):'每场议事都会留下痕迹。')+'</p>'+
      (Object.keys(total).length?'<p>累计收到　'+describe(total)+'</p>':'')+'</article>'+village+(h.knots.length?btn('pair-'+h.knots[0],'还有 '+h.knots.length+' 对村民有心结　›','hfQuiet'):'')+
      '<h3>炉边旧事　·　'+(h.votes.length+h.visits.length+h.favours.length)+' 件</h3>'+records+
      (!s.result&&nextVote(s)?.ready?btn('vote','听听大家的提议　›','hfMain'):'')+'</div>')
  }
  root.onclick=e=>{
    const b=e.target.closest('[data-fire]')
    if(!b||b.disabled)return
    const [k,j]=b.dataset.fire.split('-')
    if(k==='errand')favour()
    if(k==='idea'){
      favour(+j)
      find('[data-fire=agree]').scrollIntoView({block:'nearest'})
    }
    if(k==='agree'&&act({type:'favour',id:selected,choice:considered})){
      temporary=!save()
      chime(587,.04,.8)
      favour()
    }
    if(k==='pair'){if(j!=null)selected=+j;pair()}
    if(k==='log')log()
    if(k==='vote'){proposal=null;vote()}
    if(k==='pick'){
      const o=question(s,n.index).options[+j]
      if(o.locked){
        if(n.id===3&&arcs.filter((_,i)=>teamed(s,i)).length<2){
          find('.hfFoot')?.replaceChildren('前面的分工已定。下一局试试让两对村民结伴做工。')
          return
        }
        selected=n.id===3?h.knots[0]:n.id
        pair();return
      }
      proposal=+j;vote();chime(396,.025,.4)
      find('[data-fire=confirm]').scrollIntoView({block:'nearest'})
    }
    if(k==='confirm'&&act({type:'vote',index:n.index,choice:proposal})){
      temporary=!save()
      proposal=null
      chime(660,.04,.9)
      result(h.votes.at(-1))
    }
    if(k==='ask'&&act({type:'introduce',id:selected})){
      temporary=!save()
      chime(494,.03,.5)
      watch()
    }
    if(k==='watch'&&h.pending)watch()
  }
  if(s.result||tab==='log')log()
  else if(tab==='favour'&&h.visits.length){
    selected=h.visits.at(-1).id
    favour()
  }
  else if(tab==='pair'||Number.isInteger(tab)||h.pending){
    if(Number.isInteger(tab))selected=tab
    pair()
  }else vote()
}

// Keep the actual village visible and still while the two lines are being read.
export function openExchange(panel,s,v){
  panel.dataset.screen='exchange'
  const n=nextVote(s)
  panel.innerHTML='<div class="hfVisit"><div class="hfTalk">'+
    v.pair.map((name,i)=>speech(name,v.lines[i],v.patched||i?'happy':'calm')).join('')+
    '</div><div class="hfBack"><strong>'+(v.patched?'心结解开了':'在篝火旁相见')+'　♥ '+v.tie.from+' → '+v.tie.to+'</strong>'+
    '<div><button data-action="close">回村</button>'+(solved(s,v.id)?'':'<button data-action="favour">火边小事</button>')+'<button data-action="hearth">'+
    (n?.ready&&n.id===v.id?'继续议事　›':'回到围炉　›')+'</button></div></div></div>'
  panel.showModal()
}
