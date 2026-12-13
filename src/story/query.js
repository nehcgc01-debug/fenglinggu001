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
  return {
    time:s.t,day:day(s.t),hour:s.t%480/20,season:season(s),weather:s.rain?'雨':'晴',
    person,position:name=>{const p=person(name);return p&&{x:p.x,y:p.y}},
    region:name=>zones(s,person(name)),count:zone=>s.people.filter(p=>zones(s,p).includes(zone)).length,
    bond:(a,b)=>person(a)?.bonds[b]??0,
    lastBuilder:k=>k==='bridge'?s.bridgeBy:s.list(k).at(-1)?.builder,
    fulfilled:(id,name)=>s.fulfilled.findLast(w=>w.id===id&&(!name||w.who===name))?.by,
    axes:s.axes,fragments:s.fragments,seen:id=>id in s.fired,store:s.store
  }
}
