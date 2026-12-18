import { moments } from '../content/moments.js'
import { B } from '../content/balance.js'
import { dist } from '../sim/grid.js'

// Separate approaches keep both speakers in view. AI still decides whether to go.
const spots={'河边':[[-136,8],[-88,8]],'篝火':[[-24,8],[24,8]],'磨坊':[[88,24],[136,24]]}
export function invite(s,p,offer){
  const m=moments[s.outing?.id]
  if(!m||s.outing.spoken)return
  const i=m.pair.indexOf(p.name)
  if(i<0)return
  const [x,y]=spots[m.place][i]
  offer('outing',{k:'bench',x,y},0,0,'想去'+m.place+'和'+m.pair[1-i]+'说说话。','',B.outingWait,'',B.outingBonus)
}
export function meet(s){
  const n=Math.floor((s.t-B.outingStart)/B.outingEvery)
  if(n<0)return
  const m=moments[n%moments.length]
  if(n!==s.outing?.n){
    const before=s.moments.filter(o=>o.id===m.id)
    const ready=before.length<2&&(!before.length||s.t-before.at(-1).t>=B.outingCooldown)
    s.outing={n,id:m.id,spoken:!ready}
  }
  if(s.outing.spoken)return
  const actors=m.pair.map(name=>s.people.find(p=>p.name===name))
  if(!actors.every(p=>p.job==='outing'&&!p.path.length&&p.wait>=B.exchange))return
  if(dist(...actors)>B.talkRange)return
  s.outing.spoken=true
  s.moments.push({id:m.id,t:s.t})
  s.event('book',m.pair.join('和')+'在'+m.place+'说起了往事')
}
