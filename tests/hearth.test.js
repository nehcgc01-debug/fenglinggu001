import {it,expect} from 'vitest'
import {Valley} from '../src/sim/valley.js'
import {B} from '../src/content/balance.js'
import {dist} from '../src/sim/grid.js'
import {pairs,arcs,favours,afterwords} from '../src/content/hearth.js'
import {closeness,exchange,question,nextVote,invitationError,dailyGift,pairId,trust,teamed} from '../src/story/hearth.js'
import {runStory} from '../tools/bots/story.mjs'

function start(){
  const s=new Valley(571,null,'story')
  s.commands.execute({type:'read'})
  return s
}
const vote=(s,choice,index=s.hearth.votes.length)=>s.commands.execute({type:'vote',index,choice})
const invite=(s,id)=>s.commands.execute({type:'introduce',id})
const favour=(s,id,choice)=>s.commands.execute({type:'favour',id,choice})
function tick(s,to){
  while(s.t<to&&!s.result){
    while(s.scenes.length)s.commands.execute({type:'read'})
    s.advance(to-s.t)
  }
}
function attend(s,id){
  expect(invite(s,id).ok).toBe(true)
  const people=pairs[id].pair.map(n=>s.people.find(p=>p.name===n))
  while(s.hearth.pending){
    const before=people.map(p=>({x:p.x,y:p.y}))
    tick(s,s.t+B.step)
    people.forEach((p,i)=>expect(dist(p,before[i])).toBeLessThanOrEqual(B.speed*B.road*B.step+.001))
  }
  expect(s.hearth.visits.at(-1).id).toBe(id)
  expect(people.every(p=>!p.path.length&&p.job==='fireside')).toBe(true)
  expect(dist(...people)).toBeLessThanOrEqual(B.talkRange)
}
it('keeps old saves playable, rejects early, invalid and duplicate decisions, and undoes at the same tick',()=>{
  const old=start().snapshot()
  delete old.hearth
  const s=new Valley(571,old),before=s.snapshot()
  expect(s.hearth.votes).toEqual([])
  for(const k of [-1,1.2,2,10,'1',null,NaN]){
    expect(vote(s,k).ok).toBe(false)
    expect(favour(s,0,k).ok).toBe(false)
  }
  for(const k of [-1,1.2,10,'1',null,NaN])expect(invite(s,k).ok).toBe(false)
  expect(vote(s,0,1).ok).toBe(false)
  expect(s.snapshot()).toEqual(before)
  const order=vote(s,0)
  expect(s.store.wood).toBe(28)
  expect(s.hearth.knots).toEqual([0])
  expect(closeness(s,3)).toBe(20)
  expect(vote(s,0,0).ok||vote(s,1).ok).toBe(false)
  expect(order.inverse()).toBe(true)
  expect(s.snapshot()).toEqual(before)
  const sandbox=new Valley()
  expect(vote(sandbox,0).ok||invite(sandbox,0).ok||favour(sandbox,0,1).ok).toBe(false)
})
it('requires a real visit for each of the ten pairs, then lets them either keep a gift or reach out to a third person',()=>{
  expect(new Set(pairs.map(o=>[...o.pair].sort().join())).size).toBe(10)
  for(const {id,pair} of pairs){
    const s=start(),f=favours[id]
    expect(pair).not.toContain(f.third)
    expect(favour(s,id,0).ok).toBe(false)
    attend(s,id)
    expect(invite(s,(id+1)%10).ok).toBe(false)
    expect(closeness(s,id)).toBe(16)
    const before=s.snapshot(),keep=favour(s,id,0)
    expect(keep.ok).toBe(true)
    expect(closeness(s,id)).toBe(28)
    for(const [key,n] of Object.entries(f.output))expect(s.hearth.total[key]).toBe(n)
    expect(favour(s,id,1).ok).toBe(false)
    expect(keep.inverse()).toBe(true)
    expect(s.snapshot()).toEqual(before)
    expect(favour(s,id,1).ok).toBe(true)
    const restored=new Valley(571,s.snapshot())
    for(const name of pair)expect(closeness(restored,pairId(name,f.third))).toBe(8)
    expect(favour(restored,id,0).ok).toBe(false)
    expect(restored.hearth).toEqual(s.hearth)
  }
},15000)
it('persists the journey to the fire, fixes an actual falling out and credits daily help only after successful work',()=>{
  const s=start(),pair=pairs[0].pair
  for(const p of s.people.filter(p=>pair.includes(p.name)))p.bonds[pair.find(n=>p.name!==n)]=32
  expect(vote(s,1).ok).toBe(true)
  expect(closeness(s,0)).toBe(20)
  expect(exchange(s,pairs[0]).lines).toContain('我搁在门外了。')
  expect(invite(s,0).ok).toBe(true)
  tick(s,s.t+4)
  const v=new Valley(571,s.snapshot())
  expect(invite(v,0).ok).toBe(false)
  tick(v,s.t+20)
  expect(v.hearth.visits[0].patched).toBe(true)
  expect(closeness(v,0)).toBe(44)
  expect(v.hearth.knots).toEqual([])
  expect(nextVote(v).ready).toBe(true)
  expect(question(v,1).title).toBe('垫脚的小板凳')
  expect(vote(v,1).ok).toBe(true)
  expect(teamed(v,0)).toBe(true)
  expect(v.hearth.shifts[0]).toBeUndefined()
  tick(v,B.day-1)
  expect(v.hearth.shifts[0].count).toBe(1)
  expect(v.hearth.total.reserve).toBe(8)
  expect(exchange(v,pairs[0]).lines).toEqual(arcs[0].plans[1].asides)
  tick(v,B.day*2-1)
  expect(v.hearth.total.reserve).toBe(16)
  expect(v.hearth.shifts[0].count).toBe(2)
})
it('branches into nine distinct follow-ups, all 27 sets of workshops, and gates the shared table',()=>{
  const s=start(),titles=new Set(),yields=new Set()
  // Synthetic late day and high bonds isolate the choices from pathfinding.
  s.days.push({day:18})
  for(const p of pairs)for(const name of p.pair)
    s.people.find(o=>o.name===name).bonds[p.pair.find(x=>x!==name)]=50
  const data=s.snapshot()
  for(let k=0;k<27;k++){
    const v=new Valley(571,data)
    let teams=0
    for(let id=0;id<3;id++){
      const j=Math.floor(k/(3**id))%3
      expect(vote(v,j).ok).toBe(true)
      const q=question(v,id*2+1)
      titles.add(q.title)
      expect(q.intro).toContain(arcs[id].plans[j].name)
      if(j===2){teams++;expect(vote(v,1).ok).toBe(true)}
      else{
        expect(vote(v,1).ok).toBe(false)
        expect(vote(v,0).ok).toBe(true)
      }
    }
    yields.add(JSON.stringify(dailyGift(v)))
    expect(vote(v,2).ok).toBe(teams===3)
    if(teams<3)expect(vote(v,k%2).ok).toBe(true)
    expect(vote(v,0).ok).toBe(false)
  }
  expect(titles.size).toBe(9)
  expect(yields.size).toBe(27)
})
it('uses the actual story calendar, resolved disagreements, letters and deliveries in a single 18-day village',()=>{
  const s=runStory(571,'跟随意图',1,v=>{
    if(v.t===B.start){
      expect(v.commands.execute({type:'lantern',index:0,dirs:[0]}).ok).toBe(true)
      expect(v.commands.execute({type:'expedition',index:0,host:1,bags:[0]}).ok).toBe(true)
    }
    const n=nextVote(v)
    if(!n?.ready)return
    if(n.index===6){expect(vote(v,2).ok).toBe(true);return}
    if(n.index%2===0){expect(vote(v,0).ok).toBe(true);return}
    if(!trust(v,n.id)){
      if(!invitationError(v))expect(invite(v,n.id).ok).toBe(true)
      return
    }
    expect(favour(v,n.id,1).ok).toBe(true)
    expect(vote(v,1).ok).toBe(true)
  })
  expect(s.hearth.votes).toHaveLength(7)
  expect(s.hearth.visits.filter(o=>o.patched)).toHaveLength(3)
  expect(s.hearth.favours).toHaveLength(3)
  expect(s.hearth.knots).toEqual([])
  expect(s.result.hearth.text).toContain('三对')
  expect(s.result.letter&&s.result.inn).toBeTruthy()
  for(const line of afterwords.flatMap(o=>o.close))expect(s.result.epilogues.some(o=>o.text.includes(line))).toBe(true)
  expect(invite(s,0).ok||favour(s,1,0).ok||vote(s,1).ok).toBe(false)
},25000)
it('keeps a quarrel through incidental warmth and clears it by meeting again, with no double reward',()=>{
  const s=start()
  expect(vote(s,0).ok).toBe(true)
  const a=s.people.find(p=>p.name==='阿木'),b=s.people.find(p=>p.name==='小禾')
  a.job='gather';a.target=s.list('camp')[0].id
  b.x=24;b.y=8
  s.finish(a)
  expect(closeness(s,0)).toBe(0)
  expect(s.hearth.knots).toEqual([0])
  attend(s,0)
  expect(closeness(s,0)).toBe(24)
  expect(s.hearth.visits).toHaveLength(1)
  expect(invite(s,0).ok).toBe(false)
})
it('opens the table with exactly two partnerships and a third pair who made peace',()=>{
  const s=start()
  s.days.push({day:18})
  for(let i=0;i<2;i++){
    for(const name of pairs[i].pair)
      s.people.find(p=>p.name===name).bonds[pairs[i].pair.find(n=>n!==name)]=40
    expect(vote(s,2).ok&&vote(s,1).ok).toBe(true)
  }
  expect(vote(s,1).ok&&vote(s,0).ok).toBe(true)
  expect(vote(s,2).ok).toBe(false)
  attend(s,2)
  expect(vote(s,2).ok).toBe(true)
  expect(s.hearth.votes.at(-1).ties).toHaveLength(10)
})
