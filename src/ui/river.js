import {B} from '../content/balance.js'
import {currents} from '../content/currents.js'
import {letters,letterText} from '../content/river.js'
import {day} from '../sim/grid.js'
import {columns,rows,initial,vanes,trace,solutions,available,gift,recipients} from '../story/river.js'
import {portrait} from '../art/portraits.js'
import {route,water} from '../art/river.js'

const drafts=new WeakMap()
const number=i=>String(i+1).padStart(2,'0')
const face=(who,expression='calm')=>'<img alt="'+who+'" src="'+portrait(who,expression)+'">'
const at=i=>({left:i%columns*100/columns+'%',top:Math.floor(i/columns)*100/rows+'%'})
const position=i=>'left:'+at(i).left+';top:'+at(i).top
const received=r=>letters[r.index].ports[r.port]
const button=(id,html,cls='')=>'<button data-river="'+id+'" class="'+cls+'">'+html+'</button>'
const canSend=s=>s.letters.length<available(s)
const season=i=>['春','夏','秋','长冬'][Math.min(3,Math.floor(i/B.seasonDays))]

export function riverBadge(el,s){
  el.hidden=s.mode!=='story'
  if(el.hidden)return
  const ready=canSend(s),text=ready?'新信':s.letters.length+'/'+letters.length
  el.classList.toggle('ready',ready)
  if(el.lastChild.textContent!==text)el.lastChild.textContent=text
}

export function openRiver({panel,s,act,save,icon,chime,entry}){
  const root=document.createElement('div')
  root.className='riverPage'
  panel.replaceChildren(root)
  const find=q=>root.querySelector(q)
  let turn,send,undo,hint,reset,busy=false
  function page(title,html,link=''){
    root.innerHTML='<header>'+icon('lantern')+'<b>'+title+'</b>'+link+
      '<button data-action="close" aria-label="关闭河灯" class="exit">×</button></header>'+html
    panel.scrollTop=0
    if(panel.open)find('.exit').focus({preventScroll:true})
  }
  const archiveLink=()=>button('archive','信匣　'+s.letters.length+'/'+letters.length)
  function reward(who){
    const {icon:id,label,amount}=gift(who)
    return icon(id)+label+' +'+amount
  }
  function note(letter,index){
    return '<div class="stationery"><div>'+face(letter.from)+'<div><small>'+season(index)+' · '+number(index)+'　'+letter.from+' 写</small><strong>'+letter.title+'</strong></div></div><p>'+letterText(index,s.letters)+'</p></div>'
  }
  function waitText(){
    if(s.letters.length===letters.length)return s.result?'十八封信都送到了。最后一封，是大家写给你的。':'十八封信都送到了。长冬过后，再听听风里的回音。'
    if(s.result)return '长冬已经过去，留下的信可以随时重读。'
    if(s.days.at(-1)?.day===1&&s.letters.length===1)return '修通西河木桥，可提前拆第二封信。也可以等到明早。'
    const n=s.letters.length+1
    return '第 '+n+' 天清晨会有新信。'+(s.days.at(-1)?.day===n-1&&(n-1)%B.seasonDays?'完成今日首个心愿可提前拆信。':'')
  }
  function archive(){
    const sent=s.letters
    const list=sent.slice().reverse().map(r=>button('read-'+r.index,
      '<small>'+number(r.index)+'</small>'+face(received(r).who,'happy')+'<span>'+letters[r.index].title+
      '<small>'+letters[r.index].from+' → '+received(r).who+'　·　'+received(r).token+'</small></span>'+(r.lit?'✦　':'')+'›','savedLetter')).join('')
    page('河灯信匣','<div class="mailbox"><div class="postStats"><b>'+sent.length+'/'+letters.length+' 封回信</b>'+
      '<span>收信人 '+recipients(s).size+'/5</span><span>✦ 萤火 '+sent.filter(r=>r.lit).length+'</span></div>'+
      (canSend(s)?button('new','拆开新信 · '+letters[sent.length].title+'　›','postGold'):'<p>'+waitText()+'</p>')+
      (s.result?.letter?'<p>'+s.result.letter.text+'</p>':'')+list+
      '<button data-action="close">回到山谷</button></div>')
  }
  function read(index,fresh=false,stored=true){
    const r=s.letters[index],letter=letters[index],reply=received(r)
    const next=canSend(s)?button('new','下一封 · '+letters[s.letters.length].title+'　›','postGold'):'<button data-action="close" class="postGold">回到山谷</button>'
    page(fresh?'河灯靠岸':'重读旧信','<div class="mailbox">'+
      (fresh?'<div class="postmark">第 '+day(r.t)+' 天　·　《'+letter.title+'》　'+letter.from+' → '+reply.who+'</div>':note(letter,index))+
      '<div class="stationery reply"><div>'+face(reply.who,'happy')+'<strong>'+reply.who+' 的回信</strong></div><p>'+reply.text+
      '</p><div class="souvenir">◆　'+reply.token+'</div></div>'+
      '<div class="returns"><span>'+reward(reply.who)+'</span><span>'+icon('heart')+letter.from+'和'+reply.who+'更亲近了</span>'+
      (r.lit?'<span>✦ 萤火 · 信仰 +'+B.river.light+'</span>':'')+'</div>'+
      (!stored?'<p>进度暂存在此页，关闭页面后可能丢失。</p>':'')+
      (fresh&&!canSend(s)?'<p>'+waitText()+'</p>':'')+
      (fresh?next:button('archive','回到信匣','postGold'))+'</div>',archiveLink())
    if(fresh)chime(r.lit?988:784,.055,1.4)
  }
  function puzzle(){
    const index=s.letters.length,letter=letters[index],board=currents[index],cells=vanes(board)
    if(drafts.get(s)?.index!==index)drafts.set(s,{index,dirs:initial(board),history:[]})
    const draft=drafts.get(s)
    const first=board.indexOf('s')
    const vanesHTML=cells.map((i,j)=>'<button class="vane" data-turn="'+j+'" style="'+position(i)+'"><i></i></button>').join('')
    const ports=letter.ports.map(({who},i)=>'<div class="landing" style="'+position(board.indexOf('ab'[i]))+'">'+face(who)+'</div>').join('')
    const choices=letter.ports.map(({who},i)=>button('help-'+i,face(who)+'<span><b>'+who+'</b><small>'+reward(who)+'</small></span>','receiver')).join('')
    page('河灯来信','<div class="riverGrid">'+note(letter,index)+
      '<div class="waterway"><div class="stream"><canvas></canvas><canvas class="route"></canvas>'+ports+
      '<div class="spark" title="萤火" style="'+position(board.indexOf('*'))+'">✦</div>'+
      '<div class="boat" style="'+position(first)+'">'+icon('lantern')+'</div>'+vanesHTML+'</div>'+
      '<div class="steer">'+button('undo','↶ 撤回')+button('reset','重置')+button('hint','✦ 萤火提示')+'</div></div>'+
      '<div class="riverControls"><small>两个渡口 · 点收信人可提示一步</small><div class="docks">'+choices+'</div>'+
      '<div class="pilot" aria-live="polite"></div>'+button('send','放灯','postGold')+'</div></div>',archiveLink())
    const arrowButtons=[...root.querySelectorAll('.vane')]
    const docks=[...root.querySelectorAll('.receiver')],landings=[...root.querySelectorAll('.landing')]
    const launch=find('[data-river=send]'),pilot=find('.pilot')
    water(find('canvas'),board,index)
    function refresh(){
      const result=trace(board,draft.dirs),{path,port,lit,error}=result
      route(find('.route'),result)
      arrowButtons.forEach((el,i)=>{
        const d=draft.dirs[i]
        el.setAttribute('aria-label','风向标 '+(i+1)+' 朝'+'上右下左'[d]+'，顺时针转向')
        el.firstChild.style.transform='rotate('+d*90+'deg)'
        el.classList.toggle('reached',path.includes(cells[i]))
      })
      docks.forEach((el,i)=>{
        el.classList.toggle('reached',port===i)
        landings[i].classList.toggle('reached',port===i)
      })
      find('[data-river=undo]').disabled=!draft.history.length
      launch.disabled=port==null
      launch.textContent=port==null?'放灯':'放灯送给'+letter.ports[port].who+'　›'
      const guide=port!=null?'抵达'+letter.ports[port].who+'的渡口。'+(lit?' ✦':''):
        error==='loop'?'河灯在打转，点箭头换个方向。':'点箭头转向，让光路连到头像。'
      pilot.innerHTML='<b>'+guide+'</b><small>'+(lit?'✦ 捎上萤火，信仰 +'+B.river.light:'经过 ✦ 萤火可多得 '+B.river.light+' 信仰。')+'</small>'
    }
    function change(dirs){
      draft.history.push(draft.dirs)
      if(draft.history.length>60)draft.history.shift()
      draft.dirs=dirs
      refresh()
    }
    turn=(j,direction=(draft.dirs[j]+1)%4)=>{
      const next=draft.dirs.slice()
      next[j]=direction
      change(next)
      chime([440,494,587,659][direction],.026,.23)
    }
    undo=()=>{if(draft.history.length){draft.dirs=draft.history.pop();refresh()}}
    reset=()=>change(initial(board))
    hint=target=>{
      const solution=solutions(board,draft.dirs).find(x=>target==='light'?x.lit:x.port===target)
      const move=solution?.moves[0]
      if(!move){
        pilot.firstChild.textContent=target==='light'?'这条光路已经经过萤火了。':'已经连到这个渡口了。'
        return
      }
      turn(move.index,move.direction)
      arrowButtons[move.index].animate?.([{filter:'brightness(2)'},{filter:'brightness(1)'}],600)
    }
    send=()=>{
      const {path,port}=trace(board,draft.dirs)
      if(port==null||!act({type:'lantern',index,dirs:draft.dirs}))return
      const stored=save()
      drafts.delete(s)
      busy=true
      chime(523,.05,.8)
      launch.textContent='河灯顺流而下…'
      for(const b of root.querySelectorAll('button:not(.exit)'))b.disabled=true
      const arrive=()=>{
        if(!panel.open||!panel.contains(root))return
        busy=false
        read(index,true,stored)
      }
      const boat=find('.boat')
      if(!boat.animate||matchMedia('(prefers-reduced-motion: reduce)').matches){arrive();return}
      boat.animate(path.map(at),{duration:Math.min(2500,path.length*155),fill:'forwards'}).onfinish=arrive
    }
    refresh()
  }
  root.onclick=e=>{
    const b=e.target.closest('button')
    if(!b||busy||b.disabled)return
    const key=b.dataset.river
    if(b.dataset.turn!=null)turn(+b.dataset.turn)
    else if(key==='archive')archive()
    else if(key==='new')puzzle()
    else if(key==='undo')undo()
    else if(key==='reset')reset()
    else if(key==='send')send()
    else if(key==='hint')hint('light')
    else if(key?.startsWith('help-'))hint(+key.slice(5))
    else if(key?.startsWith('read-'))read(+key.slice(5))
  }
  if(entry!=null&&s.letters[entry])read(entry)
  else if(canSend(s))puzzle()
  else archive()
  if(!panel.open)panel.showModal()
}
