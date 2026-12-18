import {townEnding} from '../sim/town.js'
import {farewell,teamed,strained} from './hearth.js'
import {pairs,afterwords} from '../content/hearth.js'
import { innFarewell } from './inn.js'
import { lastLetter } from './river.js'
import { personal } from '../content/wishes.js'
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
export function resolve(held,bonds,axes,bridgeBy,keys,winterUses){
  const E=axes.guard+axes.release,r=axes.release/Math.max(1,E)
  if(!held||winterUses>=B.heavyWinter)return '守望'
  if(E<B.echoEngagement||r>B.echoHigh)return '远风'
  if(r>=B.echoLow&&keys>=B.echoKeyWishes&&bonds>=B.echoBonds&&bridgeBy==='阿木')return '回响'
  return '守望'
}

export function keyWishes(s){
  return cast.filter(c=>s.fulfilled.some(w=>w.who===c.name&&personal.some(d=>d.who===c.name&&d.id===w.id)&&w.route==='paved'&&
    (c.name!=='阿木'||w.by===c.name))).length
}

export function finishStory(s){
  const assessment=assess(s)
  const winterUses=s.interventions.filter(i=>i.t>=3*B.seasonDays*B.day).length
  const keys=keyWishes(s)
  const bridge=s.builds.find(o=>o.west&&o.route==='paved')?.by
  const title=resolve(assessment.held,assessment.bonds,s.axes,bridge,keys,winterUses)
  const epilogues=cast.map(c=>{
    const p=s.people.find(x=>x.name===c.name)
    const ties=cast.reduce((n,q)=>n+(p.bonds[q.name]??0),0)/(cast.length-1)
    const by=s.fulfilled.find(w=>w.id===c.key)?.by
    const entry=personalEndings[c.name][by&&by!=='god'&&ties>=B.personalBond?0:1]
    const changes=pairs.slice(0,afterwords.length).flatMap(({id,pair})=>{
      const i=pair.indexOf(c.name)
      if(i<0)return []
      if(strained(s,id))return [afterwords[id].apart[i]]
      if(teamed(s,id))return [afterwords[id].close[i]]
      return []
    })
    return changes.length?{...entry,text:entry.text+changes.join('')}:entry
  })
  s.result={...assessment,keys,title,epilogues,winterUses,found:s.fragments.length,powers:s.interventions.length,
    villagers:s.fulfilled.filter(w=>w.by!=='god').length}
  s.scenes.push(village[title],...epilogues)
  const town=townEnding(s)
  if(town){s.result.town=town;s.scenes.push(town)}
  const hearth=farewell(s)
  if(hearth){s.result.hearth=hearth;s.scenes.push(hearth)}
  const inn=innFarewell(s)
  if(inn){
    s.result.inn=inn
    s.scenes.push(inn)
  }
  const letter=lastLetter(s,title)
  if(letter){
    s.result.letter=letter
    s.scenes.push(letter)
  }
}
