import {offerMeeting,gatherPair,harvestHearth} from './hearth.js'
import { invite,meet } from './moments.js'
import { publish,checkDay,noteTask } from './intentions.js'
import { everyday } from '../content/lines.js'
import { personal,returnWishes } from '../content/wishes.js'
import { cast } from '../content/characters.js'
import { storylets,script } from '../content/storylets.js'
import { B } from '../content/balance.js'
import { request,fulfill } from '../sim/wishes.js'
import { remember,bond } from '../sim/villagers.js'
import { day,cell } from '../sim/grid.js'
import { bank,westBridge,query,fog } from './query.js'
import { finishStory } from './endings.js'

export function startStory(s){
  const order=['小禾','阿木','栗子','南风','白露','月白','阿川','小满']
  s.people.forEach((p,i)=>{
    p.name=order[i]
    const role=cast.find(c=>c.name===p.name)
    if(role)Object.assign(p,{traits:[...role.traits],v:role.v,story:{visits:0}})
  })
  for(const i of westBridge)s.ground[i]='broken'
  s.animals=s.animals.filter(a=>!fog(s,cell(a.x,a.y)))
  s.scenes.push(script.wake)
  askPersonal(s)
}
function askPersonal(s){
  const gift=B.returnDays.indexOf(day(s.t))
  if(gift>=0&&s.builds.some(o=>o.west)){
    const w=returnWishes[gift]
    for(const c of cast){
      if(!s.fulfilled.some(o=>o.id===c.key&&o.route==='paved'&&o.by===c.name))continue
      const p=s.people.find(o=>o.name===c.name)
      request(s,p,w.kind,c.name+' · 回礼'+gift,w)
    }
  }
  for(const w of personal){
    if(day(s.t)!==w.day)continue
    const p=s.people.find(p=>p.name===w.who)
    if(!s.fulfilled.some(entry=>entry.id===w.id))request(s,p,w.kind,w.id,w)
  }
}
export function trigger(s,item,q){
  const last=s.fired[item.id]
  if(last&&(item.once||s.t-last.t<(item.cooldown??0))||!item.when(q))return
  const v=item.variants.find(v=>!v.if||v.if(q))
  if(!v)return
  const p=q.person(item.who),scene=script[v.scene]
  const piece={id:item.id,who:item.who,scene:v.scene,t:s.t}
  s.fired[item.id]=piece
  for(const [k,n] of Object.entries(v.axis??{}))s.axes[k]+=n
  for(const [name,n] of Object.entries(v.bond??{}))bond(s,p,q.person(name),n)
  for(const effect of v.effects??[]){
    if(effect.type==='wish')request(s,p,effect.kind,effect.id,effect)
    if(effect.type==='boost')p.story.boost={...effect,until:s.t+effect.duration}
  }
  if(!item.short){
    s.fragments.push(piece)
    s.index();s.changed()
    s.event('bell','找回了'+p.name+'的一段记忆')
    remember(s,p,scene.text)
  }
  s.scenes.push({...scene,memory:!item.short})
}
export function tickStory(s){
  if(s.t>=B.day*(B.seasonDays*3+B.longWinter)){finishStory(s);return}
  if(s.t===3*B.seasonDays*B.day)s.scenes.push(script.snow)
  if(s.t%B.day===0)askPersonal(s)
  if(s.t%B.day===B.sunrise){
    for(const p of s.people){
      if(p.dream?.until<=s.t){delete p.dream;p.priority='all'}
      if(p.whisper?.until<=s.t)delete p.whisper
    }
    publish(s)
    harvestHearth(s)
  }
  gatherPair(s)
  meet(s)
  checkDay(s)
  if(s.firstAction==null)return
  const q=query(s)
  for(const item of storylets)trigger(s,item,q)
}
export function schedule(s,p,offer){
  if(p.story){invite(s,p,offer);offerMeeting(s,p,offer)}
  const hour=s.t%B.day/20
  if(p.whisper&&p.metAt!==p.whisper.until){
    const {friend,place}=p.whisper
    const at=place==='河边'?bank:s.list(place==='篝火'?'camp':'mill')[0]
    const early=hour<B.ai.visitStart||hour>=B.ai.visitEnd
    offer('rendezvous',at,0,0,'风语 · 想和'+friend+'在'+place+'相见。','',B.meetTime,early?'等到傍晚':'',B.whisperBonus)
  }
  if(p.name==='小禾'&&p.priority!=='visit'&&hour>=B.ai.visitStart&&hour<B.ai.visitEnd&&p.story.lastVisit!==day(s.t)){
    offer('visit',bank,B.ai.visit,0,'她总在这个时候去河边……','',B.ai.visitTime,'',B.duskBonus)
  }
  if(['visit','pack','repair','gather','tend','grind'].includes(p.priority)){
    const task=p.priority
    const target={visit:bank,pack:s.list('home')[0],repair:s.list('home')[0],gather:s.list('camp')[0],
      tend:s.list('wheat').find(o=>o.growth<1),grind:s.list('mill')[0]}[task]
    const active=s.days.at(-1)?.items.some(o=>!o.done&&o.who===p.name&&(o.kind===task||task==='tend'&&o.kind==='rain'))||p.wishes.some(w=>w.kind===task||task==='tend'&&w.kind==='rain')
    if(task==='visit'&&hour>=B.ai.visitStart&&hour<B.ai.visitEnd&&p.story?.lastVisit!==day(s.t)){
      offer(task,target,0,0,'想在河边见一见朋友。','',B.meetTime,'',B.taskBonus)
    }else if(active&&task!=='visit'){
      const reap=task==='grind'&&!p.wheat
      const at=reap?s.list('wheat').find(o=>o.growth>=B.ready):target
      const shortage=task==='repair'&&(s.store.wood<B.repairWood||s.store.stone<B.repairStone)||
        task==='pack'&&(s.store.food<B.pack||s.store.wood<B.crateWood||s.store.stone<B.crateStone||s.store.reserve>=s.people.length*B.reserveCap)
      offer(reap?'reap':task,at,0,0,'还记得你替我安排的心愿。','',B.ai.workTime,shortage?'资源不足':'',B.taskBonus)
    }
  }
}
export function storyWork(s,p){
  if(p.job==='rendezvous'&&p.whisper){
    p.metAt=p.whisper.until
    if(p.whisper.place==='河边'){
      if(p.story)p.story.lastVisit=day(s.t)
      fulfill(s,'visit',p.name,null,p)
    }
  }
  if(p.job==='visit'&&p.story){
    p.story.visits++;p.story.lastVisit=day(s.t)
    fulfill(s,'visit',p.name,null,p)
  }
}

// One small anecdote per sandbox day, grounded in the village and an existing bond.
export function sandboxStory(s){
  if(s.people.length<2)return
  const p=s.people[(s.seed+day(s.t))%s.people.length]
  const friend=s.people.filter(q=>q!==p).sort((a,b)=>(p.bonds[b.name]??0)-(p.bonds[a.name]??0))[0]
  const pool=[]
  if(s.list('wheat').length)pool.push(everyday[0])
  if(s.list('camp').length)pool.push(everyday[1])
  if(s.list('home').length)pool.push(everyday[2])
  if(s.store.wool)pool.push(everyday[3])
  if(!pool.length)return
  const story=pool[(s.seed+p.id+day(s.t))%pool.length].text.replace('{who}',p.name).replace('{friend}',friend.name)
  for(const actor of [p,friend])remember(s,actor,story)
  s.event('book',story)
}
