import { it,expect } from 'vitest'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { Valley } from '../src/sim/valley.js'
import { cell } from '../src/sim/grid.js'
import { rng } from '../src/sim/rng.js'
import { request } from '../src/sim/wishes.js'
import { B } from '../src/content/balance.js'

function hash(s){return createHash('sha256').update(JSON.stringify(s.snapshot())).digest('hex')}
it('replays 30 days with the same hash including a save/restore and inspector reads',()=>{
  function play(resume){
    let s=new Valley(571)
    for(let d=0;d<30;d++){
      if(resume)s.people.forEach(p=>s.scoreOptions(p))
      if(d%7===0)expect(s.commands.execute({type:'rain'}).ok).toBe(true)
      if(d%4===0)s.commands.execute({type:'road',cell:100+d})
      s.advance(480)
      if(resume&&d===10)s=new Valley(0,JSON.parse(JSON.stringify(s.snapshot())))
    }
    return hash(s)
  }
  expect(play(true)).toEqual(play(false))
},30000)
it('migrates an actual version 1 snapshot and keeps the seed, jobs and terrain',()=>{
  const script=readFileSync('风铃谷.html','utf8').split('<script>')[2].split('</script>')[0]
  const Original=new Function(script+'; return Valley')()
  const v=new Original(573)
  v.advance(3)
  const s=new Valley(0,v.snapshot())
  expect(s.snapshot().version).toBe(2)
  expect(s.seed).toBe(573)
  expect(s.ground).toEqual(v.ground)
  expect(s.people[0].job).toEqual(v.people[0].job)
  expect(s.people[0].traits.length).toBeGreaterThanOrEqual(2)
  expect(s.people[0].wishes).toEqual([])
  s.advance(30)
})
it('inverts ten seeded random commands, including edited terrain and actor invalidation',()=>{
  const s=new Valley(),start=hash(s),r=rng(914)
  let max=0
  for(let i=0;i<10;i++){
    const type=['road','sand','water','bridge','rain','grow'][Math.floor(r()*6)]
    const result=s.commands.execute({type,cell:i===0?cell(144,96):Math.floor(r()*6912)})
    expect(result.ok).toBe(true)
  }
  for(let i=0;i<10;i++){
    const t=performance.now()
    expect(s.commands.undo()).toBe(true)
    max=Math.max(max,performance.now()-t)
  }
  console.log('max undo ms',max)
  expect(max).toBeLessThan(50)
  expect(hash(s)).toBe(start)
})
it('reverses a wish, a spawn, a priority, a field edit and an entire stroke',()=>{
  const s=new Valley(),p=s.people[0],i=cell(120,8),g={}
  request(s,p,'rain')
  const start=hash(s)
  for(const cmd of [{type:'rain'},{type:'priority',id:p.id,value:'wood'},{type:'person',cell:cell(p.x,p.y)},{type:'road',cell:i}])
    expect(s.commands.execute(cmd).ok).toBe(true)
  expect(s.list('wheat').length).toBe(23)
  expect(s.fulfilled[0].by).toBe('god')
  for(const j of [i,i+1])s.commands.execute({type:'water',cell:j},g)
  expect(s.commands.undo()).toBe(true)
  expect(s.ground[i]).toBe('road')
  s.commands.execute({type:'erase',cell:i})
  expect(s.ground[i]).toEqual(s.original(i))
  while(s.commands.undo()){}
  expect(hash(s)).toBe(start)
  for(let n=0;n<55;n++)s.commands.execute({type:'goal',value:'food'})
  expect(s.commands.history.length).toBe(50)
})
it('uses the sum of seven visible factors and chooses the best feasible option',()=>{
  const s=new Valley(),p=s.people[0]
  const o=s.choose(p)
  const {options}=s.choices.get(p.id)
  expect(o).toBe(options.find(x=>!x.blocked))
  for(const item of options){
    expect(Object.keys(item.parts)).toEqual(['need','resource','distance','preference','trait','story','random'])
    expect(Object.values(item.parts).reduce((a,b)=>a+b,0)).toBe(item.score)
  }
})
it('charges faith, journals free powers too and limits memories',()=>{
  const s=new Valley(),p=s.people[1]
  s.commands.execute({type:'setting',key:'free',value:true})
  for(let i=0;i<35;i++){
    request(s,p,'rain')
    s.commands.execute({type:'rain'})
  }
  expect(s.interventions.length).toBe(35)
  expect(s.faith).toBe(B.faith+35*B.reward)
  expect(p.memory).toHaveLength(30)
})
it('places and reverses every plant, creature, building and mineral on valid ground',()=>{
  const s=new Valley()
  for(const k of ['tree','pine','bush','wheat','person','sheep','rabbit','chicken','home','mill','camp','fence','rock']){
    const before=hash(s)
    const list=k==='person'?s.people:['sheep','rabbit','chicken'].includes(k)?s.animals:s.objects
    const result=s.commands.execute({type:k,cell:s.ground.findIndex((_,i)=>s.valid(k,i%96*16-760,Math.floor(i/96)*16-568))})
    expect(result.ok).toBe(true)
    expect(list.at(-1).k).toBe(k)
    expect(result.inverse()).toBe(true)
    expect(hash(s)).toBe(before)
  }
})
