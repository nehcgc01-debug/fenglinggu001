import {it,expect} from 'vitest'
import {Valley} from '../src/sim/valley.js'
import {B} from '../src/content/balance.js'
import {shops,encounters,fares,landmarks} from '../src/content/town.js'
import {encounter,production,createTown,settleTown,canTrade,income,shifts} from '../src/sim/town.js'
import {fair,play,hint,allowed} from '../src/sim/fair.js'

function start(seed=571,mode='sandbox'){
  const s=new Valley(seed,null,mode)
  read(s)
  return s
}
function read(s){while(s.scenes.length)s.commands.execute({type:'read'})}
function advance(s,t){
  while(s.t<t){read(s);s.advance(t-s.t)}
  read(s)
}
const act=(s,op,i,id,revision=s.town.revision)=>s.commands.execute({type:'town',revision,op,i,id})
const clone=s=>new Valley(0,JSON.parse(JSON.stringify(s.snapshot())))

it('deals replayable, varied land, blueprints, orders and non-repeating seasonal events independent of the AI stream',()=>{
  const land=new Set(),recipes=new Set(),bills=new Set(),deals=new Set()
  for(let seed=1;seed<=100;seed++){
    const s={seed,mode:'story',t:B.start}
    const t=s.town=createTown(s)
    expect(t).toEqual(createTown(s))
    land.add(t.land.join(''));recipes.add([...t.proposals].sort().join(''));bills.add(t.offers.join(''))
    const names=new Set()
    for(let d=0;d<18;d++){
      s.t=d*B.day
      settleTown(s)
      names.add(encounter(t)[0])
      deals.add(encounter(t)[0])
    }
    expect(names.size).toBe(18)
  }
  expect(land.size).toBeGreaterThan(40)
  expect(recipes.size).toBe(6)
  expect(bills.size).toBe(9)
  expect(deals.size).toBe(24)
  const s=start(),ai=s.random.state()
  act(s,'build',0,2);act(s,'event',0);act(s,'play',hint(s.town.fair))
  expect(s.random.state()).toBe(ai)
})
it('loads a pre-town save on its actual day without retroactive earnings, rejects invalid actions and rolls back at the same tick',()=>{
  const data=start(99).snapshot()
  delete data.town
  data.t=B.day*9
  const s=new Valley(0,data)
  expect(s.town).toEqual(createTown(s))
  expect(s.town.fair.kind).toBe(2)
  expect(s.store).toEqual(data.store)
  const before=s.snapshot()
  for(const i of [-1,1.1,'0',NaN,9,null,undefined,'__proto__']){
    for(const op of ['expand','build','order','buy','event','play','work','upgrade','project','move'])expect(act(s,op,i,1).ok).toBe(false)
    expect(act(s,'build',0,i).ok).toBe(false)
  }
  expect(act(s,'build',5,0).ok).toBe(false)
  const ok=act(s,'build',0,2)
  expect(ok.ok).toBe(true)
  expect(act(s,'build',1,2).ok).toBe(false)
  expect(act(s,'work',0,null,0).ok).toBe(false)
  expect(ok.inverse()).toBe(true)
  expect(s.snapshot()).toEqual(before)
  s.store.wood=0
  expect(act(s,'build',0,0).ok).toBe(false)
  expect(s.town).toEqual(before.town)
})
it('pays the quoted cost, limits work by shop even after a move, and banks the new layout at midnight',()=>{
  const s=start()
  Object.assign(s.store,{wood:100,stone:100})
  s.town.coin=100
  s.town.land=[0,2,1,0,2,1]
  for(const [i,id] of [[0,0],[1,2],[2,1],[3,4]])expect(act(s,'build',i,id).ok).toBe(true)
  expect(production(s.town,0)).toMatchObject({daily:2,batch:{wood:9},matches:true,linked:true})
  expect(production(s.town,2).batch.food).toBe(10)
  const wood=s.store.wood
  expect(act(s,'work',0).ok).toBe(true)
  expect(s.store.wood).toBe(wood+9)
  expect(act(s,'move',0,3).ok).toBe(true)
  expect(act(s,'work',3).ok).toBe(false)
  expect(production(s.town,3).linked).toBe(false)
  expect(act(s,'upgrade',3).ok).toBe(true)
  expect(act(s,'upgrade',3).ok).toBe(false)
  expect(act(s,'work',0).ok).toBe(true)
  expect(s.store.reserve).toBe(9)
  expect(act(s,'work',2).ok).toBe(false)
  expect(act(s,'expand',5).ok).toBe(true)
  expect(act(s,'build',4,3).ok).toBe(false)
  expect(act(s,'build',5,3).ok).toBe(true)
  expect(act(s,'expand',4).ok).toBe(true)
  expect(act(s,'build',4,5).ok).toBe(true)
  const delivery=income(s.town)
  const x=clone(s)
  x.t=B.day
  settleTown(x);settleTown(x)
  for(const [k,n] of Object.entries(delivery))expect(k==='coin'?x.town.coin:x.store[k]).toBe((k==='coin'?s.town.coin:s.store[k])+n)
  expect(x.town.worked).toHaveLength(0)
  x.store.stone=2
  expect(act(x,'work',5).ok).toBe(false)
  expect(x.town.worked).toHaveLength(0)
  x.store.stone=3
  expect(act(x,'work',5).ok).toBe(true)
  expect(x.store.stone).toBe(0)
})
it('limits trade and makes one permanent offered landmark change actual rules',()=>{
  for(let j=0;j<landmarks.length;j++){
    const s=start(j+1)
    Object.assign(s.store,{wood:90,stone:90,wool:40,reserve:80})
    Object.assign(s.town,{proposals:[j,(j+1)%4],coin:60})
    expect(act(s,'order',0).ok).toBe(true)
    expect(act(s,'order',1).ok).toBe(false)
    expect(act(s,'buy',0).ok).toBe(true)
    for(let i=0;i<3;i++)act(s,'build',i,i)
    expect(act(s,'project',j).ok).toBe(false)
    act(s,'upgrade',1)
    const batch=production(s.town,0).batch.wood
    expect(act(s,'project',(j+2)%4).ok).toBe(false)
    const coin=s.town.coin
    expect(act(s,'project',j).ok).toBe(true)
    expect(s.town.coin).toBe(coin+landmarks[j].cost.coin)
    expect(act(s,'project',(j+1)%4).ok).toBe(false)
    expect(shifts(s.town)).toBe(j===0?3:2)
    expect(canTrade(s.town,1)).toBe(j===1)
    expect(act(s,'order',1).ok).toBe(j===1)
    expect(act(s,'order',0).ok).toBe(false)
    expect(income(s.town).wool).toBe(j===2?2:undefined)
    expect(production(s.town,0).batch.wood).toBe(batch+Number(j===3))
    for(let i=0;i<3;i++)expect(act(s,'work',i).ok).toBe(i<2||j===0)
  }
})
it('keeps all 24 events optional, gates special paths and delivers investments precisely once, even over save/load',()=>{
  const s=start()
  for(const [period,list] of encounters.entries())for(const [event,row] of list.entries()){
    s.t=(period*4)*B.day
    s.town=createTown(s)
    s.town.event=event
    const reset=()=>{Object.assign(s.store,{food:32,wood:30,wool:18,stone:12});s.town.coin=12}
    reset()
    const fast=act(s,'event',0)
    expect(fast.ok).toBe(true)
    expect(act(s,'event',1).ok).toBe(false)
    fast.inverse()
    expect(act(s,'event',2).ok).toBe(false)
    const built=act(s,'build',0,row[5])
    expect(built.ok).toBe(true)
    expect(act(s,'event',2).inverse()).toBe(true)
    built.inverse()
    expect(act(s,'event',1).ok).toBe(true)
    const loaded=clone(s)
    expect(loaded.town.pending).toEqual(row[4])
    loaded.t+=B.day;settleTown(loaded);settleTown(loaded)
    expect(loaded.town.pending).toBe(null)
    for(const [k,n] of Object.entries(row[4][1]))expect(k==='coin'?loaded.town.coin:loaded.store[k]).toBe((k==='coin'?s.town.coin:s.store[k])+n)
  }
  expect(shops).toHaveLength(6)
})
it('can finish 1,024 generated festivals after imperfect play, including backtracking, misses, and overshooting the scale',()=>{
  const seen=[0,1,2,3].map(()=>new Set())
  for(let seed=1;seed<=256;seed++)for(let k=0;k<4;k++){
    const f=fair(seed,k)
    seen[k].add(JSON.stringify(f))
    for(let j=0;j<6&&!f.done;j++){
      const moves=Array.from({length:16},(_,i)=>i).filter(i=>allowed(f,i))
      play(f,moves[(seed+j)%moves.length])
    }
    for(let j=0;j<40&&!f.done;j++){
      if(!play(f,hint(f)))throw Error('stuck '+JSON.stringify(f))
    }
    expect(f.done).toBe(true)
  }
  for(const a of seen)expect(a.size).toBeGreaterThan(90)
})
it('plays to day 18 with real dawn deliveries, resumable fairs, a final-day return, one reward per season and a sealed ending',()=>{
  let s=start(1428,'story')
  const run=()=>{
    for(let k=0;k<4;k++){
      if(k)advance(s,B.day*k*4)
      expect(s.town.period).toBe(k)
      if(!k)expect(act(s,'build',0,0).ok).toBe(true)
      expect(act(s,'play',hint(s.town.fair)).ok).toBe(true)
      expect(act(s,'reset').ok).toBe(true)
      expect(act(s,'hint').ok).toBe(true)
      expect(act(s,'play',s.town.fair.hint).ok).toBe(true)
      const prev=s.town
      s=clone(s)
      expect(s.town).toEqual(prev)
      const coin=s.town.coin
      while(!s.town.fair.done)expect(act(s,'play',hint(s.town.fair)).ok).toBe(true)
      expect(s.town.coin).toBe(coin+fares[k].prize.coin)
      expect(act(s,'play',0).ok).toBe(false)
      expect(act(s,'reset').ok).toBe(false)
      expect(act(s,'event',0).ok).toBe(true)
    }
  }
  run()
  advance(s,B.day*17)
  expect(s.town.stamps).toEqual([1,1,1,1])
  Object.assign(s.store,{wood:20,stone:20,food:20})
  expect(act(s,'event',1).ok).toBe(true)
  expect(s.town.pending).toBe(null)
  advance(s,B.day*18)
  expect(s.result.town.text).toContain('四枚节印')
  expect(s.town.day).toBe(18)
  expect(act(s,'order',0).ok).toBe(false)
  const x=start(1428)
  x.t=16*B.day
  settleTown(x)
  expect(x.town.fair.kind).toBe(0)
  expect(x.town.period).toBe(4)
  expect(x.town.fair).not.toEqual(fair(x.seed,0))
},15000)
it('charges the entire village once for a seasonal meal, including guests, and restores people on rollback',()=>{
  const s=start()
  s.store.food=0
  expect(act(s,'feast').ok).toBe(false)
  expect(s.town.feasted).toBe(false)
  s.store.food=4
  const p=s.people[0]
  Object.assign(p,{food:5,energy:98,mood:60})
  const before=s.snapshot()
  const meal=act(s,'feast')
  expect(meal.ok).toBe(true)
  expect(s.store.food).toBe(0)
  expect(s.town.coin).toBe(1)
  expect(p).toMatchObject({food:30,energy:100,mood:68})
  expect(p.memory[0].text).toContain('春笋饭')
  expect(act(s,'feast').ok).toBe(false)
  expect(meal.inverse()).toBe(true)
  expect(s.snapshot()).toEqual(before)
})
