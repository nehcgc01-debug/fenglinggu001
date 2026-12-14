import { everyday } from '../content/lines.js'
import { personal } from '../content/wishes.js'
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
  const q=query(s)
  for(const item of storylets)trigger(s,item,q)
}
export function schedule(s,p,offer){
  const hour=s.t%B.day/20
  if(p.name==='小禾'&&hour>=B.ai.visitStart&&hour<B.ai.visitEnd&&p.story.lastVisit!==day(s.t)){
    offer('visit',bank,B.ai.visit,0,'她总在这个时候去河边……','',B.ai.visitTime,'',B.duskBonus)
  }
  if(!s.bridgeBy&&(day(s.t)>=B.bridgeDay||p.priority==='build')){
    const shortage=s.store.wood<B.bridgeWood||s.store.stone<B.bridgeStone
    const waiting=s.people.some(q=>q!==p&&q.job==='span')
    const own=p.name==='阿木'
    const reason=own?'阿木想亲手补上那块木板。':'西河的桥还缺一块木板。'
    offer('span',bank,0,own?B.ai.span:B.ai.help,reason,'build',B.ai.bridgeTime,shortage?'资源不足':waiting?'已被别人预约':'',
      own?B.craftBonus:day(s.t)>=B.helpDay?B.helpBonus:0)
  }
}
export function storyWork(s,p){
  if(p.job==='visit'){
    p.story.visits++;p.story.lastVisit=day(s.t)
    fulfill(s,'visit',p.name,null,p)
  }
  if(p.job==='span'&&!s.bridgeBy&&s.store.wood>=B.bridgeWood&&s.store.stone>=B.bridgeStone){
    s.store.wood-=B.bridgeWood;s.store.stone-=B.bridgeStone
    for(const i of westBridge){s.ground[i]='bridge';delete s.edits[i]}
    s.bridgeBy=p.name;s.index();s.changed();s.redraw(westBridge)
    s.event('bridge',p.name+'修好了西河的桥')
    fulfill(s,'bridge',p.name)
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
