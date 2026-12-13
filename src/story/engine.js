import { cast } from '../content/characters.js'
import { storylets,script } from '../content/storylets.js'
import { B } from '../content/balance.js'
import { request,fulfill } from '../sim/wishes.js'
import { remember,bond } from '../sim/villagers.js'
import { day,cell } from '../sim/grid.js'
import { bank,westBridge,query,fog } from './query.js'
import { finishStory } from './endings.js'

export function startStory(s){
  const extras=s.people.slice(cast.length)
  const names=['栗子','米娅','桃子','阿川','小满','石青']
  extras.forEach((p,i)=>{p.name=names[i]})
  cast.forEach(({name,traits,v},i)=>{
    const p=s.people[i]
    Object.assign(p,{name,traits:[...traits],v,story:{visits:0}})
  })
  for(const i of westBridge)s.ground[i]='broken'
  s.animals=s.animals.filter(a=>!fog(s,cell(a.x,a.y)))
  s.scenes.push(script.wake)
  request(s,s.people[1],'bridge','木·桥',{icon:'bridge',text:'想修好西河的桥'})
  request(s,s.people[0],'visit','禾·河',{icon:'water',text:'想在傍晚听一听河水'})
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
  const q=query(s)
  for(const item of storylets)trigger(s,item,q)
}
export function schedule(s,p,offer){
  const hour=s.t%B.day/20
  if(p.name==='小禾'&&hour>=16&&hour<20&&p.story.lastVisit!==day(s.t)){
    offer('visit',bank,3,0,'她总在这个时候去河边……','',14,'',B.duskBonus)
  }
  if(!s.bridgeBy&&(day(s.t)>=B.bridgeDay||p.priority==='build')){
    const shortage=s.store.wood<B.bridgeWood||s.store.stone<B.bridgeStone
    const waiting=s.people.some(q=>q!==p&&q.job==='span')
    const own=p.name==='阿木'
    const reason=own?'阿木想亲手补上那块木板。':'西河的桥还缺一块木板。'
    offer('span',bank,0,own?36:12,reason,'build',24,shortage?'资源不足':waiting?'已被别人预约':'',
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
