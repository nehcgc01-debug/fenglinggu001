import { cast } from '../content/characters.js'
import { village,personalEndings } from '../content/endings.js'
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
export function resolve(held,bonds,axes,bridgeBy,pieces,winterUses){
  const lead=axes.release-axes.guard
  if(!held||winterUses>=B.heavyWinter)return '守望'
  if(Math.abs(lead)<=B.echoMargin&&bonds>=B.echoBonds&&bridgeBy==='阿木'&&pieces>=B.echoPieces)return '回响'
  if(lead>=B.farLead)return '远风'
  return '守望'
}

export function finishStory(s){
  const assessment=assess(s)
  const winterUses=s.interventions.filter(i=>i.t>=3*B.seasonDays*B.day).length
  const title=resolve(assessment.held,assessment.bonds,s.axes,s.bridgeBy,s.fragments.length,winterUses)
  const epilogues=cast.map(c=>{
    const p=s.people.find(x=>x.name===c.name)
    const ties=cast.reduce((n,q)=>n+(p.bonds[q.name]??0),0)/(cast.length-1)
    const by=s.fulfilled.find(w=>w.id===c.key)?.by
    return personalEndings[c.name][by&&by!=='god'&&ties>=B.personalBond?0:1]
  })
  s.result={...assessment,title,epilogues,winterUses,found:s.fragments.length,powers:s.interventions.length,
    villagers:s.fulfilled.filter(w=>w.by!=='god').length}
  s.scenes.push(village[title],...epilogues)
}
