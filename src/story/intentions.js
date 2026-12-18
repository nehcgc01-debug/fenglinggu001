import { lesson,guideItem } from './guide.js'
import { intentions as words } from '../content/intentions.js'
import { B } from '../content/balance.js'
import { personal } from '../content/wishes.js'
import { storylets } from '../content/storylets.js'
import { rng } from '../sim/rng.js'
import { day,clamp,X,Y } from '../sim/grid.js'
import { lean } from '../content/lines.js'
import { winter } from '../sim/seasons.js'
import { bank,query } from './query.js'

export const forecast=(seed,d)=>rng(Math.imul(seed,0x9e3779b1)^Math.imul(d,0x85ebca6b))()<B.rainChance?'阵雨':'晴'
export function morningWeather(s){
  const today=day(s.t)
  s.weather={day:today,actual:s.weather?.tomorrow??forecast(s.seed,today),tomorrow:forecast(s.seed,today+1)}
  if(s.weather.actual==='阵雨')s.rain=B.rain
}

export function feasible(s,p,kind,friend){
  if(!p)return false
  const reaches=k=>s.list(k).some(o=>s.route(p,o))
  const supply=s.store
  switch(kind){
    case 'visit':return !!s.route(p,bank)&&(!friend||!!s.route(s.people.find(q=>q.name===friend),bank))
    case 'bridge':return !s.bridgeBy&&!!s.route(p,bank)&&(s.faith>=B.cost.bridge||
      supply.wood>=B.materials.bridge[0]&&supply.stone>=B.materials.bridge[1])
    case 'pack':return !winter(s)&&reaches('home')&&supply.food>=B.pack&&supply.wood>=B.crateWood&&
      supply.stone>=B.crateStone&&supply.reserve<s.people.length*B.reserveCap
    case 'rain':case 'tend':return !winter(s)&&reaches('wheat')&&(s.faith>=B.cost.rain||s.list('wheat').some(o=>o.growth<1))
    case 'grind':return reaches('mill')&&(p.wheat||!winter(s)&&reaches('wheat'))
    case 'gather':return reaches('camp')
    case 'repair':return reaches('home')&&supply.wood>=B.repairWood&&supply.stone>=B.repairStone
    case 'wood':return s.objects.some(o=>(o.k==='pine'||o.k==='tree')&&o.growth>=B.ready&&Math.abs(o.x-p.x)<B.ai.rangeX&&Math.abs(o.y-p.y)<B.ai.rangeY&&s.route(p,o))
    case 'food':return reaches('bush')||reaches('wheat')
    case 'home':case 'mill':case 'camp':return s.ground.some((g,i)=>g==='grass'&&s.valid(kind,X(i),Y(i))&&s.route(p,{x:X(i),y:Y(i),k:kind}))
    default:return false
  }
}
export function candidates(s){
  const q=query(s),list=[]
  function add(p,kind,text,extra={}){
    if(!p||list.some(o=>o.who===p.name)||!feasible(s,p,kind,extra.friend))return
    list.push({who:p.name,kind,text,draft:true,...extra})
  }
  for(const w of personal){
    const p=q.person(w.who)
    if(p.wishes.some(x=>x.id===w.id))add(p,w.kind,w.text,{wish:w.id})
  }
  for(const f of storylets){
    if(f.short||s.fired[f.id]||f.conditions.length<2)continue
    const missing=f.conditions.filter(([key,...args])=>!q[key](...args))
    if(missing.length!==1)continue
    const [key,a,b]=missing[0]
    if(key==='together'){
      const friend=f.who===a?b:a
      add(q.person(f.who),'visit',words.meeting.text.replace('{friend}',friend),{friend})
    }else if(key==='built'&&a==='bridge'&&!s.bridgeBy)add(q.person('阿木'),'bridge',personal.find(o=>o.id==='木·桥').text)
    else if(key==='store'&&a==='flour')add(q.person('月白'),'grind',personal.find(o=>o.kind==='grind').text)
  }
  if(s.dry)add(q.person('小禾'),'rain',words.rain.text)
  if(day(s.t)>B.seasonDays*2&&!winter(s))add(q.person('南风'),'pack',words.pack.text)
  if(winter(s)){
    const who=s.people[day(s.t)%5]
    const work=day(s.t)%2?'wood':'gather'
    add(who,work,words[work].text)
  }
  for(const p of s.people)for(const w of p.wishes){
    if(w.id===w.kind)add(p,w.kind,w.text,{wish:w.id})
  }
  if(!list.length){
    const p=s.people[day(s.t)%5]
    add(p,'gather',words.gather.text)
    add(p,'wood',words.wood.text)
  }
  return list.slice(0,3)
}
export function cardItems(s){
  if(lesson(s))return [guideItem(s,s.guideStep)]
  return candidates(s).map((o,i)=>({...o,day:day(s.t),at:s.t,slot:i,done:null}))
}
export function publish(s){
  const d=day(s.t)
  const items=cardItems(s)
  s.days.push({day:d,items,weather:{...s.weather}})
}
export function noteTask(s,p,kind){
  for(const o of s.days.at(-1)?.items??[]){
    if(o.who===p.name&&(o.kind===kind||o.kind==='rain'&&kind==='tend'))o.worked=true
  }
}
export function checkDay(s){
  const d=s.days.at(-1)
  if(!d||d.day!==day(s.t))return
  for(const o of d.items){
    if(o.done||o.guide)continue
    const p=s.people.find(p=>p.name===o.who)
    const met=o.friend&&query(s).together(o.who,o.friend,'河边')
    const answered=o.wish&&s.fulfilled.some(w=>w.t>=o.at&&w.id===o.wish&&w.who===o.who)
    const helped=s.interventions.some(i=>i.t>=o.at&&(o.kind==='rain'&&i.type==='rain'||o.kind==='gather'&&i.type==='camp'||o.kind==='grind'&&i.type==='mill'))
    if(o.friend?!met:o.wish?!answered:!(o.worked||helped||o.kind==='bridge'&&s.bridgeBy))continue
    o.done=s.t
    p.mood=clamp(p.mood+B.intentJoy,0,100)
    s.event('heart',o.who+' · '+words.done.text)
  }
  if(!d.recap&&s.t%B.day>=B.reviewAt){
    const done=d.items.filter(o=>o.done).map(o=>o.who+'的「'+o.text+'」')
    const pieces=s.fragments.filter(f=>day(f.t)===d.day).map(f=>f.who)
    const dir=lean(s.axes)
    const text=(done.length?'如愿了 · '+done.join('、'):words.empty.text)+
      (pieces.length?'　想起往事 · '+pieces.join('、'):'　没有新的记忆')+'　'+words[dir<0?'stable':dir>0?'light':'even'].text
    d.recap={draft:true,text}
    s.event('book','今日回顾 · '+text)
  }
}
export function closeDay(s){
  for(const o of s.days.at(-1)?.items??[])if(!o.done&&!o.skipped){
    const p=s.people.find(q=>q.name===o.who)
    p.mood=clamp(p.mood-B.intentMiss,0,100)
  }
}
