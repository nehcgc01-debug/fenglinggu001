import { B } from '../content/balance.js'
import { clamp } from '../sim/grid.js'

export function network(s){
  const cast=s.people.filter(p=>p.story)
  const pairs=cast.flatMap((p,i)=>cast.slice(i+1).map(q=>p.bonds[q.name]??0))
  return pairs.reduce((a,b)=>a+b,0)/Math.max(1,pairs.length)
}
export function assess(s){
  const n=Math.max(1,s.people.length),bonds=network(s)
  const factors={
    food:(s.store.food+s.store.reserve)/(n*B.winterFood),
    wood:s.store.wood/(n*B.winterWood),homes:s.capacity()/n,bonds:bonds/B.winterBonds
  }
  const score=Object.entries(factors).reduce((v,[k,f])=>v+B.weights[k]*clamp(f,0,1),0)
  return {score,bonds,held:score>=B.hold,factors}
}
export function finishStory(s){s.result=assess(s)}
