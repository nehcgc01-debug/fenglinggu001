import { B } from '../content/balance.js'
import { cell,X,Y,day,dist } from '../sim/grid.js'
import { season } from '../sim/seasons.js'

export const westBridge=Array.from({length:8},(_,n)=>cell(-264+16*n,8))
export const bank={x:-136,y:8,k:'bank'}
export function fog(s,i){
  return s.mode==='story'&&X(i)<s.river(Y(i))-64-s.fragments.length*B.fogStep&&!westBridge.includes(i)
}
export function zones(s,p){
  if(!p)return []
  const result=[]
  const delta=p.x-s.river(p.y)
  if(Math.abs(delta)<103)result.push('河边')
  if(delta<-45)result.push('西岸')
  for(const [k,name] of [['camp','篝火'],['mill','磨坊'],['wheat','麦田'],['home','屋檐']])
    if(s.list(k).some(o=>dist(o,p)<52))result.push(name)
  return result
}
export function query(s){
  const person=name=>s.people.find(p=>p.name===name)
  const regions={}
  const region=name=>regions[name]??=zones(s,person(name))
  return {
    built:(k,by,route)=>k==='bridge'?!!s.bridgeBy&&(!by||s.bridgeBy===by)&&(!route||s.builds.some(o=>o.west&&o.route===route)):
      s.list(k).some(o=>!by||o.builder===by),
    fulfilledBy:(id,route,by)=>s.fulfilled.some(w=>w.id===id&&(!route||w.route===route)&&(!by||w.by===by)),
    weather:value=>value===(s.rain?'雨':'晴'),
    together:(a,b,area)=>[a,b].every(name=>region(name).includes(area))&&
      s.assists.some(o=>o.task==='visit'&&o.place===area&&[a,b].includes(o.who)&&[a,b].includes(o.friend)&&s.t-o.t<=B.assistWindow),
    facility:k=>s.list(k).length>0,
    place:(who,area,when)=>region(who).includes(area)&&
      (!when||when==='dusk'&&s.t%B.day/20>=B.ai.visitStart&&s.t%B.day/20<B.ai.visitEnd+1),
    store:(key,min)=>s.store[key]>=min,
    time:s.t,day:day(s.t),hour:s.t%480/20,season:season(s),sky:s.rain?'雨':'晴',
    person,position:name=>{const p=person(name);return p&&{x:p.x,y:p.y}},
    region:name=>zones(s,person(name)),count:zone=>s.people.filter(p=>zones(s,p).includes(zone)).length,
    bond:(a,b,min)=>min==null?person(a)?.bonds[b]??0:(person(a)?.bonds[b]??0)>=min,
    lastBuilder:k=>k==='bridge'?s.bridgeBy:s.list(k).at(-1)?.builder,
    fulfilled:(id,name)=>s.fulfilled.findLast(w=>w.id===id&&(!name||w.who===name))?.by,
    axes:s.axes,fragments:s.fragments,seen:id=>id in s.fired,inventory:s.store
  }
}
