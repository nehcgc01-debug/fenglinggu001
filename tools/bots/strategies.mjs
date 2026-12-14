import { B } from '../../src/content/balance.js'
import { cell } from '../../src/sim/grid.js'
import { westBridge } from '../../src/story/query.js'

// No hidden axes, story flags or RNG access. Each strategy sees ordinary player information.
const assign=(s,act,name,value)=>act({type:'priority',id:s.people.find(p=>p.name===name).id,value})
function rain(s,act){
  if(!s.rain&&s.faith>=B.cost.rain)act({type:'rain'})
}
export const strategies={
  重度使用神力(s,act){
    if(s.t===B.start)act({type:'bridge',cell:westBridge[3]})
    if(s.t%B.heavyInterval===0){
      const crop=s.list('wheat').find(o=>o.growth<.7)
      if(crop&&s.earned>=B.unlock.grow&&s.faith>=B.cost.grow)act({type:'grow',cell:cell(crop.x,crop.y)})
      else rain(s,act)
    }
  },
  完全放手(){},
  均衡(s,act){
    if(s.t===B.start)assign(s,act,'阿木','build')
    if(s.t===B.day)assign(s,act,'阿木','all')
    if(s.t%B.balancedInterval===0)rain(s,act)
  },
  只偏爱小禾(s,act){
    const p=s.people.find(p=>p.name==='小禾')
    if(s.t===B.start)assign(s,act,p.name,'food')
    if(p.wishes.some(w=>w.kind==='tend'||w.kind==='rain'))rain(s,act)
    if(s.t%B.favorInterval===0&&s.earned>=B.unlock.grow&&s.faith>=B.cost.grow){
      const o=s.byId.get(p.target)
      if(o?.k==='wheat'&&o.growth<1)act({type:'grow',cell:cell(o.x,o.y)})
    }
  }
}
