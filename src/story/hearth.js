import {arcs,pairs,meetingDays,endings,favours} from '../content/hearth.js'
import {B} from '../content/balance.js'
import {cell,clamp,day,dist} from '../sim/grid.js'
import {remember} from '../sim/villagers.js'
import {route} from '../sim/path.js'

const rules=B.hearth
const person=(s,name)=>s.people.find(p=>p.name===name)
const current=s=>s.days.at(-1)?.day??1
const signed=n=>n>0?'+'+n:String(n)
export const pairId=(a,b)=>pairs.findIndex(o=>o.pair.includes(a)&&o.pair.includes(b)&&a!==b)
export const closeness=(s,id)=>person(s,pairs[id].pair[0]).bonds[pairs[id].pair[1]]??0
export const lastVisit=(s,id)=>s.hearth.visits.findLast(o=>o.id===id)
export const teamed=(s,id)=>id>=0&&id<arcs.length&&s.hearth.votes[id*2+1]?.choice===1
export const strained=(s,id)=>s.hearth.knots.includes(id)
export const trust=(s,id)=>!strained(s,id)&&(!!lastVisit(s,id)||closeness(s,id)>=rules.trust)
export function status(s,id){
  if(strained(s,id))return '有心结'
  if(teamed(s,id))return '搭档'
  if(closeness(s,id)>=70)return '知己'
  if(trust(s,id))return '交心'
  return closeness(s,id)>=15?'熟悉':'初识'
}
export function nextVote(s){
  if(s.mode!=='story'||s.result)return
  const index=s.hearth.votes.length
  if(index>=meetingDays.length)return
  const id=Math.floor(index/2),early=index%2&&lastVisit(s,id)&&!strained(s,id)
  return {id,index,day:meetingDays[index],ready:!!early||current(s)>=meetingDays[index]}
}
export const chosen=(s,id)=>arcs[id]?.plans[s.hearth.votes[id*2]?.choice]
export function projects(s){
  return s.hearth.votes.filter(v=>v.index%2===0).map(v=>v.index===6?endings[v.choice]:chosen(s,v.index/2))
}
export const material={wood:'木材',reserve:'冬储',stone:'石料',wool:'羊毛',food:'食物',faith:'信仰'}
export const describe=out=>Object.entries(out).map(([k,n])=>material[k]+' +'+n).join('　')
function sum(outputs){
  const out={}
  for(const a of outputs)for(const [k,n] of Object.entries(a))out[k]=(out[k]??0)+n
  return out
}
export function dailyGift(s){return sum(projects(s).map(o=>o.output))}
function give(s,output,tx){
  const add=(o,k,n)=>{if(tx)tx.add(o,k,n);else o[k]+=n}
  for(const [k,n] of Object.entries(output)){
    if(k==='faith'){add(s,'faith',n);add(s,'earned',n)}
    else add(s.store,k,n)
    add(s.hearth.total,k,n)
  }
}
export function harvestHearth(s){
  if(!s.hearth.votes.length)return
  const out=dailyGift(s)
  give(s,out)
  s.event('camp','围炉 · 清晨送来'+describe(out))
}

// Preview actual changes even at the ends of the 0–100 scale.
function change(s,id,by){
  const from=closeness(s,id),to=clamp(from+by,0,100)
  return {id,from,to,label:pairs[id].pair.join('和')+' '+signed(to-from)}
}
function applyTie(s,tie,reason,tx){
  for(const name of pairs[tie.id].pair){
    const p=person(s,name),other=pairs[tie.id].pair.find(q=>q!==name)
    if(tx)tx.set(p.bonds,other,tie.to)
    else p.bonds[other]=tie.to
    remember(s,p,reason+' · 我和'+other+'的交情 '+tie.from+' → '+tie.to,tx)
  }
}
const together='一起商量'
export function question(s,index){
  const id=Math.floor(index/2),arc=arcs[id]
  if(index===6){
    const teamedCount=arcs.filter((_,i)=>teamed(s,i)).length
    const need=teamedCount<2?'需在此前结成两对搭档，本局已有 '+teamedCount+' 对':s.hearth.knots.length?'还有心结，先去牵线':''
    return {title:'最后一盏灯',icon:'camp',intro:'雪压弯了门闩。那封寄给「最后一个醒着的人」的信，让大家传了一圈，还是没写上收信人。',
      speakers:['南风','小禾','月白'],lines:['我可以一户户去敲门。谁还醒着，就替下一家点盏灯。','我宁愿端着饭去。门里的人，未必好意思说饿。','那年你们轮流替我守夜，醒来时，我只记得桌上压了五双袖子。'],
      options:endings.map((e,i)=>({name:e.name,output:e.output,icon:e.icon,reply:e.reply,
        ties:e.pair?[change(s,pairId(...e.pair),rules.support)]:pairs.map(p=>change(s,p.id,8)),locked:i===2?need:''}))}
  }
  const [a,b,c]=arc.trio
  const lock=strained(s,id)?'先让两人见面，解开心结':trust(s,id)?'':'相约一次，或交情达到 '+rules.trust
  if(index%2===0)return {...arc,speakers:arc.trio,options:arc.plans.map((o,i)=>({
    name:o.name,icon:arc.icon,output:o.output,proposer:[a,b,together][i],reply:o.response,
    hurt:i<2?{name:arc.trio[1-i],text:arc.hurt[i]}:null,locked:i===2?lock:'',
    ties:i<2?[change(s,pairId(arc.trio[i],c),rules.support),change(s,id,-rules.split)]:[change(s,id,rules.together)]
  }))}
  const plan=chosen(s,id),v=s.hearth.votes[index-1]
  const lead=arc.trio[v.choice===2?0:v.choice]
  const relation=strained(s,id)?a+'和'+b+'还在躲着彼此。':lastVisit(s,id)?.patched?a+'和'+b+'已经把那天的话说开了。':a+'叫上了'+b+'，一起回来听听。'
  return {title:plan.title,icon:arc.icon,intro:'上回建了'+plan.name+'。'+relation,speakers:[lead,c],lines:plan.lines,
    options:[
      {name:plan.act,proposer:lead+'和'+c,output:sum(Array(rules.advance).fill(plan.output)),ties:[change(s,pairId(lead,c),rules.support)],reply:plan.personal},
      {name:'让'+a+'和'+b+'搭档',proposer:'结伴做工',partner:true,output:{},ties:[change(s,id,rules.together)],reply:plan.team,locked:lock}
    ]}
}
export function decide(s,cmd,tx){
  const n=nextVote(s)
  if(!n?.ready||cmd.index!==n.index||!Number.isInteger(cmd.choice))return {ok:false,error:'这场议事还没开始，或已经定下来了。'}
  const {index,id}=n,choice=cmd.choice,q=question(s,index),o=q.options[choice]
  if(!o||o.locked)return {ok:false,error:o?.locked||'没有这个提议。'}
  const record={index,t:s.t,choice,ties:o.ties,intro:q.intro}
  if(o.hurt)tx.push(s.hearth.knots,id)
  for(const tie of o.ties)applyTie(s,tie,o.name,tx)
  if(o.hurt)remember(s,person(s,o.hurt.name),o.hurt.text,tx)
  give(s,o.output,tx)
  tx.push(s.hearth.votes,record)
  if(s.firstAction==null)tx.set(s,'firstAction',s.t)
  s.event('camp','围炉定下了「'+o.name+'」',s.t,tx)
  return {ok:true,record,inverse:()=>{
    if(s.t!==tx.t||s.hearth.votes.at(-1)!==record)return false
    tx.undo();return true
  }}
}

// An invitation is a request for two AI jobs, never a teleport. Reserve two
// reachable, unblocked spots on opposite sides of the village fire.
function findSeats(s,id){
  const people=pairs[id].pair.map(name=>person(s,name))
  return [-1,1].map((sign,i)=>{
    for(const y of [24,8,40,-8])for(const width of [24,8]){
      const o={x:sign*width,y,k:'seat'}
      if(!s.block[cell(o.x,o.y)]&&route(s,people[i],o,false))return o
    }
  })
}
export function invitationError(s){
  if(s.mode!=='story'||s.result)return '长冬已过'
  if(s.t>=B.day*(B.seasonDays*3+B.longWinter)-B.storyEvery)return '来不及在长冬结束前相见了'
  if(s.hearth.pending)return '已有两人在赴约'
  if(s.hearth.visits.at(-1)?.invited===current(s))return '今天已牵线，明早可再约'
  return ''
}
export function invitePair(s,cmd,tx){
  const {id}=cmd,err=invitationError(s)
  if(err||!Number.isInteger(id)||!pairs[id])return {ok:false,error:err||'请选一对村民。'}
  const seats=findSeats(s,id)
  if(seats.some(o=>!o))return {ok:false,error:'篝火旁没有两处能到达的空地。'}
  const item={id,seats,invited:current(s),t:s.t}
  tx.set(s.hearth,'pending',item)
  if(s.firstAction==null)tx.set(s,'firstAction',s.t)
  s.event('heart',pairs[id].pair.join('和')+'约好在篝火旁见。',s.t,tx)
  return {ok:true,inverse:()=>{
    if(s.t!==tx.t||s.hearth.pending!==item)return false
    tx.undo();return true
  }}
}
export function offerMeeting(s,p,offer){
  const r=s.hearth.pending
  if(!r)return
  const duo=pairs[r.id].pair,i=duo.indexOf(p.name)
  if(i<0)return
  offer('fireside',r.seats[i],0,0,'围炉 · 去等'+duo[1-i]+'，有话要说。','',rules.wait,'',rules.priority)
}
function release(s,r){
  for(const name of pairs[r.id].pair){
    const p=person(s,name)
    if(p.job==='fireside')s.cancel(p)
  }
  s.hearth.pending=null
}
export function gatherPair(s){
  const h=s.hearth,r=h.pending
  if(!r)return
  const {id}=r,duo=pairs[id],people=duo.pair.map(name=>person(s,name))
  if(s.t-r.t>=rules.timeout||r.seats.some(o=>s.block[cell(o.x,o.y)])){
    release(s,r)
    s.event('heart','这回没能碰面，今天还能重新牵线。')
    return
  }
  if(!people.every((p,i)=>p.job==='fireside'&&!p.path.length&&dist(p,r.seats[i])<1))return
  const patched=strained(s,id)
  const lines=patched?arcs[id].patch[h.votes[2*id].choice]:teamed(s,id)?chosen(s,id).asides:lastVisit(s,id)?duo.again:duo.first
  const tie=change(s,id,patched?rules.repair:rules.visit)
  const item={id,t:s.t,invited:r.invited,patched,tie,pair:duo.pair,lines}
  h.visits.push(item)
  h.pending=null
  if(patched)h.knots.splice(h.knots.indexOf(id),1)
  applyTie(s,tie,patched?'把话说开了':'在篝火旁见了面')
  for(const [i,p] of people.entries()){
    p.wait=B.exchange+1;p.face=i?-1:1;p.back=false
    remember(s,p,duo.pair[1-i]+'说，'+lines[1-i])
    s.emit(p,'heart',patched?'和好':'交心',true)
  }
  s.event('heart',tie.label+(patched?' · 心结解开了':' · 在火边聊了很久'))
}
// After a vote, chance encounters also reflect their new working relationship.
export function exchange(s,m){
  const id=pairId(...m.pair)
  if(id<0||id>=arcs.length)return m
  const words=strained(s,id)?[['尺子还在你那儿吗？','我搁在门外了。'],['背带松了。','我自己系。'],['今天的信呢？','放门口吧。']][id]:
    teamed(s,id)?chosen(s,id).asides:null
  return words?{...m,lines:m.pair.map(name=>words[pairs[id].pair.indexOf(name)])}:m
}

export function lendHand(s,p){
  if(!p.story||s.hearth.votes.length<2)return
  const h=s.hearth
  for(const [id,arc] of arcs.entries()){
    if(!teamed(s,id)||h.shifts[id]?.day===current(s)||!pairs[id].pair.includes(p.name))continue
    const other=pairs[id].pair.find(name=>name!==p.name)
    const plan=chosen(s,id)
    const tie=change(s,id,rules.shift)
    applyTie(s,tie,plan.name+'一起赶工')
    give(s,plan.output)
    h.shifts[id]={day:current(s),t:s.t,count:(h.shifts[id]?.count??0)+1,worker:p.name,other}
    s.event(arc.icon,other+'帮'+p.name+'搭了把手 · '+describe(plan.output))
    s.emit(p,'heart','搭档',true)
  }
}
export function farewell(s){
  if(s.hearth.pending)release(s,s.hearth.pending)
  const h=s.hearth,last=h.votes.at(-1),v=h.visits.at(-1)
  if(!last&&!v)return
  const tally=arcs.filter((_,id)=>teamed(s,id)).length
  const lead=last?.index===6?endings[last.choice].text:last?'雪化的那天，'+projects(s).at(-1).name+'旁多了一对脚印。一双去得早，一双在原地等了很久。':
    v.pair.join('和')+'又在老地方坐了一会儿。火熄了，两人的话还没讲完。'
  const knot=h.knots[0]
  const tail=knot!=null?pairs[knot].pair.join('和')+'之间，还隔着一句没说出口的抱歉。':
    tally?'开春头一桩活，'+['','一对','两对','三对'][tally]+'搭档已经约好了。':''
  return {draft:true,chapter:'炉边之约',who:'风',text:lead+tail}
}

export const solved=(s,id)=>s.hearth.favours.find(v=>v.id===id)
export function favourOptions(s,id){
  const f=favours[id]
  return [
    {name:f.keep,output:f.output,ties:[change(s,id,rules.keep)],text:f.kept},
    {name:f.send,output:{},ties:pairs[id].pair.map(n=>change(s,pairId(n,f.third),rules.send)),text:f.sent}
  ]
}
export function settleFavour(s,{id,choice},tx){
  if(s.mode!=='story'||s.result||!Number.isInteger(id)||!pairs[id]||!lastVisit(s,id)||
    solved(s,id)||strained(s,id)||![0,1].includes(choice))return {ok:false,error:'这件事还不能决定，或已经办好了。'}
  const o=favourOptions(s,id)[choice]
  for(const tie of o.ties)applyTie(s,tie,o.name,tx)
  give(s,o.output,tx)
  const item={t:s.t,id,choice,ties:o.ties}
  tx.push(s.hearth.favours,item)
  s.event('heart',pairs[id].pair.join('和')+' · '+o.name,s.t,tx)
  return {ok:true,inverse:()=>{
    if(s.t!==tx.t||s.hearth.favours.at(-1)!==item)return false
    tx.undo();return true
  }}
}
