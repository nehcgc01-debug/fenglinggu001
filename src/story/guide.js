import { guide } from '../content/guide.js'
import { day } from '../sim/grid.js'
import { B } from '../content/balance.js'
import { westBridge } from './query.js'
import { clamp } from '../sim/grid.js'

export function lesson(s){
  if(s.mode!=='story'||s.settings.guide===false||day(s.t)!==1)return
  return guide[s.guideStep]
}
export const guideItem=(s,slot)=>({...guide[slot],day:1,slot,at:s.t,done:null,guide:true})
export function advanceGuide(s,cmd,tx){
  const hint=lesson(s)
  if(!hint)return false
  const d=s.days[0],p=s.people.find(o=>o.id===cmd.id)
  const success={
    observe:cmd.type==='observe'&&!!p?.story,
    rain:cmd.type==='rain',
    build:cmd.type==='dream'&&cmd.value==='build'&&p?.name==='阿木'||
      cmd.type==='blueprint'&&cmd.kind==='bridge'&&westBridge.includes(cmd.cell),
    bell:cmd.type==='bell'
  }
  if(!success[hint.kind]&&cmd.type!=='skipStep')return false
  const current=d.items[s.guideStep]
  if(current){
    if(cmd.type==='skipStep')tx.set(current,'skipped',true)
    else{
      tx.set(current,'done',s.t)
      const actor=s.people.find(p=>p.name===current.who)
      tx.set(actor,'mood',clamp(actor.mood+B.intentJoy,0,100))
      s.event('heart',current.who+'轻轻点了点头。',s.t,tx)
    }
  }
  tx.set(s,'guideStep',s.guideStep+1)
  if(s.guideStep<3)tx.push(d.items,guideItem(s,s.guideStep))
  if(s.guideStep===4)tx.set(s,'guidedAt',s.t)
  return true
}
