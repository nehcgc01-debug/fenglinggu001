import { it,expect } from 'vitest'
import { Valley } from '../src/sim/valley.js'
import { B } from '../src/content/balance.js'
import { cast } from '../src/content/characters.js'
import { storylets,script } from '../src/content/storylets.js'
import { lines,impression } from '../src/content/lines.js'
import { village,personalEndings } from '../src/content/endings.js'
import { personal } from '../src/content/wishes.js'
import { resolve,finishStory } from '../src/story/endings.js'
import { trigger } from '../src/story/engine.js'
import { query } from '../src/story/query.js'

it.skip('D16 · checks each of the three endings, every echo condition and winter precedence',()=>{
  const axes={release:10,guard:10}
  const title=(props={})=>resolve(...Object.values({held:true,network:100,axes,bridge:'阿木',count:20,uses:0,...props}))
  expect(title()).toBe('回响')
  expect(title({uses:B.heavyWinter})).toBe('守望')
  expect(title({held:false})).toBe('守望')
  expect(title({axes:{release:18,guard:1}})).toBe('远风')
  expect(title({bridge:'god'})).not.toBe('回响')
  expect(title({count:B.echoPieces-1})).not.toBe('回响')
  expect(title({network:B.echoBonds-1})).not.toBe('回响')
  expect(title({axes:{release:0,guard:12}})).not.toBe('回响')
})
it('charges exactly six days for the long winter, never charging a seventh at the ending',()=>{
  const s=new Valley(571,null,'story')
  s.commands.execute({type:'read'})
  s.t=(B.seasonDays*3+B.longWinter)*B.day-B.step
  s.store.wood=101
  const stock={...s.store}
  s.advance(B.step)
  expect(s.store).toEqual(stock)
  expect(s.scenes).toHaveLength(6)
  expect(s.scenes.map(x=>x.who)).toEqual([s.result.title,...cast.map(c=>c.name)])
  expect(s.result.epilogues).toHaveLength(5)
})
it('uses both relationship and responder to select each personal ending independently',()=>{
  for(const [ties,by,index] of [[0,'阿木',1],[100,'god',1],[100,'小禾',0]]){
    const s=new Valley(572,null,'story')
    for(const c of cast){
      const p=query(s).person(c.name)
      p.bonds=Object.fromEntries(cast.filter(x=>x!==c).map(x=>[x.name,ties]))
      s.fulfilled.push({who:c.name,id:c.key,by})
    }
    finishStory(s)
    for(const [i,c] of cast.entries())expect(s.result.epilogues[i]).toBe(personalEndings[c.name][index])
  }
})
it('contains five draft character arcs, 20 memories with alternate sides and 10 personal endings',()=>{
  expect(cast).toHaveLength(5)
  for(const c of cast){
    const fragments=storylets.filter(x=>x.who===c.name&&!x.short)
    expect(fragments).toHaveLength(4)
    for(const f of fragments){
      expect([2,3]).toContain(f.variants.length)
      for(const v of f.variants)expect(script[v.scene].who).toBe(c.name)
    }
    expect(personal.filter(w=>w.who===c.name).length).toBeGreaterThanOrEqual(2)
    expect(personalEndings[c.name]).toHaveLength(2)
  }
  expect(Object.values(lines).flat().length).toBeGreaterThanOrEqual(10)
  for(const scene of [...Object.values(script),...Object.values(village),...Object.values(personalEndings).flat(),...Object.values(lines).flat(),...personal]){
    expect(scene.draft).toBe(true)
    expect([...scene.text].length).toBeLessThanOrEqual(120)
  }
  expect(impression({guard:12,release:0})).not.toBe(impression({guard:0,release:12}))
})
it('throttles storylet effects and surfaces score modifiers without moving actors',()=>{
  const s=new Valley(571,null,'story'),p=s.people[0],q=query(s)
  const item={id:'test',who:p.name,cooldown:25,when:()=>true,short:true,variants:[{scene:'dusk',
    effects:[{type:'boost',job:'walk',duration:10,amount:88,reason:'去走走'}]}]}
  const before=q.position(p.name)
  trigger(s,item,q);trigger(s,item,q)
  expect(s.scenes).toHaveLength(2)
  expect(s.scoreOptions(p).find(o=>o.job==='walk').parts.story).toBe(88)
  expect(q.position(p.name)).toEqual(before)
  s.t+=11
  expect(s.scoreOptions(p).find(o=>o.job==='walk').parts.story).toBe(0)
})
it('gates story powers by cumulative faith and never enables survival there',()=>{
  const s=new Valley(571,null,'story')
  expect(s.commands.execute({type:'grow',cell:1111}).ok).toBe(false)
  expect(s.commands.execute({type:'setting',key:'survival',value:true}).ok).toBe(false)
  expect(s.commands.execute({type:'bridge',cell:3490}).ok).toBe(true)
  expect(s.commands.execute({type:'grow',cell:3500}).ok).toBe(true)
  expect(s.earned).toBeGreaterThanOrEqual(4)
  expect(s.snapshot().settings.survival).toBe(false)
})
