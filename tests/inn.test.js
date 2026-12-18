import {it,expect} from 'vitest'
import {Valley} from '../src/sim/valley.js'
import {B} from '../src/content/balance.js'
import {hands,journeys,stages,goods,journeyText} from '../src/content/inn.js'
import {nextBuild,quote,skill,slots,unlocked,innFarewell} from '../src/story/inn.js'
import {runStory} from '../tools/bots/story.mjs'

function start(){
  const s=new Valley(571,null,'story')
  s.commands.execute({type:'read'})
  return s
}
const send=(s,host,bags,index=s.inn.trips.length)=>s.commands.execute({type:'expedition',index,host,bags})
const build=(s,plan)=>s.commands.execute({type:'rebuild',plan})
const configs=Array.from({length:2**goods.length},(_,mask)=>goods.flatMap((_,j)=>mask&(1<<j)?[j]:[]))
function ways(s){
  const choices=[]
  for(const bags of configs)for(let host=0;host<hands.length;host++){
    const q=quote(s,s.inn.trips.length,host,bags)
    if(q&&!q.error)choices.push({host,bags,...q})
  }
  return choices
}

it('lets the player trade off single-stop yield for shared rewards and a different continuation',()=>{
  const s=start(),before=s.snapshot()
  expect(quote(s,0,0,[0]).reward).toEqual({wood:12})
  expect(quote(s,0,0,[2]).reward).toEqual({food:15})
  const command=send(s,0,[0,2])
  expect(command.ok).toBe(true)
  expect(command.trip.reward).toEqual({wood:8,food:10,faith:2})
  expect(s.store).toMatchObject({food:42,wood:32,stone:10})
  expect(s.earned).toBe(B.inn.dualReward)
  expect(s.people[0].memory[0].text).toBe(hands[0].memory)
  const built=build(s,'cart')
  expect(slots(s)).toBe(4)
  expect(command.inverse()).toBe(false)
  expect(built.inverse()).toBe(true)
  expect(command.inverse()).toBe(true)
  expect(s.snapshot()).toEqual(before)
  for(const j of journeys.slice(1)){
    const paths=[[true,false],[false,true],[true,true]].map(served=>journeyText(Array(j.index).fill({served}),j.index))
    expect(new Set(paths).size).toBe(3)
    expect(paths.every(t=>t.length<120)).toBe(true)
  }
})

it('rejects stale, duplicate, forged and unaffordable orders without touching stock or the world',()=>{
  const s=start(),before=s.snapshot()
  expect(unlocked(s)).toBe(1)
  for(const bags of [null,[0,0],[1,2,3,4],['0'],[10],[-1],[2.5],Array(2),[5,0],[],[1]]){
    expect(send(s,0,bags).ok).toBe(false)
  }
  expect(build(s,'stove').ok).toBe(false)
  expect(send(s,0,[0,2],1).ok).toBe(false)
  expect(send(s,8,[2]).ok).toBe(false)
  expect(s.snapshot()).toEqual(before)
  expect(send(s,0,[0]).ok).toBe(true)
  const after=s.snapshot()
  expect(send(s,0,[0],0).ok).toBe(false)
  expect(send(s,0,[0]).ok).toBe(false)
  expect(build(s,'tower').ok).toBe(false)
  expect(s.snapshot()).toEqual(after)
  expect(send(new Valley(),0,[0,2]).ok).toBe(false)
  expect(build(s,'stove').ok).toBe(true)
  expect(build(s,'cart').ok).toBe(false)
  s.bridgeBy='阿木'
  expect(unlocked(s)).toBe(2)
  expect(quote(s,1,0,[]).supply).toEqual([2,1,0])
})

it('loads a pre-inn v2 save, recognizes earlier letter recipients and saves without reissuing rewards',()=>{
  const s=start()
  expect(skill(s,1)).toBe(1)
  s.commands.execute({type:'lantern',index:0,dirs:[0]})
  const old=s.snapshot()
  delete old.inn
  const v=new Valley(571,old)
  expect(v.inn).toEqual({trips:[],plans:[]})
  expect(skill(v,1)).toBe(2)
  const cmd=send(v,1,[0])
  expect(cmd.trip.served).toEqual([true,true])
  build(v,'cart')
  const restored=new Valley(571,v.snapshot())
  expect(restored.inn).toEqual(v.inn)
  expect(restored.store).toEqual(v.store)
  expect(send(restored,1,[0],0).ok).toBe(false)
  expect(innFarewell(restored).text).toContain('旧车轮')
})

it('makes either stop and both stops attainable at all nine stages of all eight builds without wool or mail',()=>{
  const s=start()
  s.days.push({day:18})
  for(const a of stages[0].plans)for(const b of stages[1].plans)for(const c of stages[2].plans){
    s.inn={trips:[],plans:[]}
    for(const j of journeys){
      expect(j.stops[0].need.every((n,i)=>!n||!j.stops[1].need[i])).toBe(true)
      Object.assign(s.store,{food:35,stone:12,wood:24,wool:0})
      const routes=ways(s),best=routes.find(o=>o.served.every(Boolean))
      expect(new Set(routes.map(o=>o.served.join(','))).size).toBe(3)
      expect(send(s,best.host,best.bags).ok).toBe(true)
      if(nextBuild(s)){
        const id=[a,b,c][s.inn.plans.length].id
        const key=id==='kiln'?'wood':'reserve',base=s.store[key]
        expect(build(s,id).ok).toBe(true)
        if(s.inn.plans.length===3)expect(s.store[key]).toBe(base+B.inn.stock)
      }
    }
    expect(s.inn.plans).toEqual([a.id,b.id,c.id])
    const last=s.inn.trips.at(-1)
    expect(last.reward[c.id==='kiln'?'wood':'reserve']).toBeGreaterThanOrEqual(B.inn.extra)
    expect(send(s,0,[0]).ok).toBe(false)
  }
},15000)

it('plays 18 days on actual village supplies, with five leaders, three rebuilds and both epilogues',()=>{
  const s=runStory(571,'跟随意图',1,v=>{
    if(v.t===B.start)v.commands.execute({type:'lantern',index:0,dirs:[2]})
    if(v.inn.trips.length>=unlocked(v))return
    const used=new Set(v.inn.trips.map(t=>t.host))
    const results=ways(v).filter(o=>o.served.every(Boolean))
    const plan=results.find(x=>!used.has(x.host))??results[0]
    if(!plan)return
    expect(send(v,plan.host,plan.bags).ok).toBe(true)
    const stage=nextBuild(v)
    if(stage)expect(build(v,stage.plans[0].id).ok).toBe(true)
  })
  expect(s.inn.trips).toHaveLength(9)
  expect(s.inn.trips.every(t=>t.served.every(Boolean))).toBe(true)
  expect(s.inn.plans).toHaveLength(3)
  expect(s.result.inn.text).toContain('五个人的名字')
  expect(s.result.letter.text).toContain('空碟子')
  expect(unlocked(s)).toBe(0)
  expect(send(s,0,[0]).ok).toBe(false)
},20000)
