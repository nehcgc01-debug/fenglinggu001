import { B } from '../content/balance.js'
import { clamp,dist } from './grid.js'
import { remember } from './villagers.js'
import { route } from './path.js'

const seasons=['春','夏','秋','冬']
export const seasonIndex=s=>s.mode==='story'?Math.min(3,Math.floor(s.t/B.day/B.seasonDays)):Math.floor(s.t/B.day/B.seasonDays)%4
export const season=s=>s.mode==='story'&&winter(s)?'长冬':seasons[seasonIndex(s)]
export const winter=s=>seasonIndex(s)===3
export const crop=k=>k==='wheat'||k==='bush'
export const mood=s=>s.people.reduce((v,p)=>v+p.mood,0)/Math.max(1,s.people.length)
export function target(s,key){
  return Math.ceil(B.targets[key][seasonIndex(s)]*s.people.length)
}
export function capacityLimit(s){
  return B.population[seasonIndex(s)]+Math.floor(mood(s)/B.appeal)
}

export function dawn(s){
  const cold=winter(s),S=s.store
  if(s.mode==='sandbox'){
    if(seasonIndex(s)===1&&!s.settings.survival&&!s.people.some(p=>p.guest)){
      for(let j=0;j<B.visitors&&s.people.length<B.maxPeople;j++){
        const p=s.add('person',-48+j*16,8)
        p.guest=true
        s.event('people',p.name+'来村里探亲了')
      }
    }else if(seasonIndex(s)!==1){
      for(const p of s.people.filter(p=>p.guest)){
        s.people.splice(s.people.indexOf(p),1)
        s.choices.delete(p.id)
        s.event('people',p.name+'带着夏天的故事回家了')
      }
    }
  }
  if(s.t%(B.day*B.seasonDays)<B.step&&!(s.mode==='story'&&s.t>=4*B.day*B.seasonDays))s.event(cold?'moon':'sprout',season(s)+'天到了')
  if(cold){
    if(s.settings.survival){
      S.food=Math.floor(S.food*(1-B.spoilage))
      for(const o of s.list('bush')){
        o.growth=Math.max(0,o.growth-B.frost)
        s.growing.add(o)
      }
      s.event('moon','夜霜落下，露天的食物少了一些')
    }
    const ration=Math.min(S.reserve,Math.ceil(B.ration*s.people.length))
    S.reserve-=ration;S.food+=ration
    if(s.mode==='story')s.beats.push({t:s.t,type:'长冬',name:'开仓取粮 '+ration})
    s.event('apple','开仓取粮 · '+ration+' 份')
  }
  for(let i=0;i<s.people.length;i+=B.housing){
    const house=s.list('home')[i/B.housing]
    let warm=!cold
    if(cold&&house){
      const wool=Math.min(B.insulation,S.wool)
      S.wool-=wool
      const price=B.heat-wool+(s.mode==='story'?B.heatExtra:0)
      warm=S.wood>=price
      S.wood=Math.max(0,S.wood-price)
    }
    for(const p of s.people.slice(i,i+B.housing)){
      p.cold=!warm
      if(!warm){
        p.mood=Math.max(0,p.mood-B.chill)
        remember(s,p,'昨晚没能暖起来。想多捡一些柴。')
      }
    }
  }
}
export function livestock(s){
  for(const a of s.animals){
    if(a.k==='chicken'&&s.t%B.laying<B.step){
      s.store.eggs++;s.store.food++;s.emit(a,'egg','+1')
    }
    if(a.k==='sheep'&&s.t%B.shearing<B.step){
      s.store.wool++;s.emit(a,'wool','+1')
    }
    if(a.k==='rabbit'&&!winter(s)){
      const o=s.list('wheat').find(o=>o.growth>0&&dist(o,a)<B.scent&&route(s,a,o,false,B.rabbitReach))
      if(o){
        if(dist(o,a)<B.biteReach){
          o.growth=Math.max(0,o.growth-B.bite);s.growing.add(o)
        }else a.path=route(s,a,o,false,B.rabbitReach)
      }
    }
  }
}

export function feel(s){
  for(const p of [...s.people]){
    const ties=Object.values(p.bonds).reduce((a,b)=>a+b,0)
    const unmet=p.wishes.filter(w=>w.t<s.t-B.wishWait).length
    const answered=p.wishAfter>s.t
    const m=B.moodWeights,comfort=p.cold?-B.chill:m.warm
    const value=p.food*m.satiation+p.energy*m.energy+Math.min(ties/m.bonds,m.bondCap)+comfort+(answered?m.answered:0)-unmet*m.unmet
    p.mood=clamp(p.mood*m.old+value*m.new,0,100)
    p.distress=p.food<5||p.mood<B.lowMood?(p.distress??0)+B.feelEvery:0
    if(s.mode==='sandbox'&&s.settings.survival&&p.distress>=B.patience&&s.people.length>B.minPeople){
      s.people.splice(s.people.indexOf(p),1)
      s.choices.delete(p.id);s.departures++
      s.event('people',p.name+'向大家告别，去了更暖和的地方')
    }
  }
}
export function arrival(s){
  if(s.arrival<B.arrivalEvery||s.capacity()<=s.people.length||s.store.food<=s.people.length*2)return
  if(s.people.length>=capacityLimit(s)||s.arrival<B.arrivalEvery*B.travel[seasonIndex(s)]*70/Math.max(1,mood(s)))return
  const home=s.list('home')[0],p=s.add('person',home.x,home.y+10)
  s.arrival=0;s.store.food-=3;s.event('people',p.name+'搬进了风铃谷');s.emit(p,'heart','');s.replan()
}
