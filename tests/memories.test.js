import {it,expect} from 'vitest'
import {cast} from '../src/content/characters.js'
import {storylets} from '../src/content/storylets.js'
import {Valley} from '../src/sim/valley.js'
import {westBridge,fog} from '../src/story/query.js'
import {cell} from '../src/sim/grid.js'
import {runStory} from '../tools/bots/story.mjs'
it('declares every world read and reserves miracle, supported and arranged scenes for each lead',()=>{
  const allowed=['built','fulfilledBy','weather','together','facility','bond','place','store']
  for(const item of storylets){
    expect(item.requires.length).toBeGreaterThan(0)
    expect(item.requires.every(k=>allowed.includes(k))).toBe(true)
    for(const value of [true,false]){
      const q=new Proxy({},{get(_,k){expect(item.requires).toContain(k);return ()=>value}})
      expect(item.when(q)).toBe(value)
    }
  }
  for(const c of cast){
    const facts=storylets.filter(o=>!o.short&&o.who===c.name).flatMap(o=>o.conditions)
    for(const route of ['god','paved'])expect(facts.some(f=>f.includes(route))).toBe(true)
    expect(facts.some(f=>f[0]==='together'&&f.includes(c.name))).toBe(true)
  }
})
it('D15 · undo restores fog, scene pause and the first action gate across saves',()=>{
  const s=new Valley(571,null,'story'),index=cell(-280,8),initial=s.t
  s.advance(60)
  expect(s.t).toBe(initial)
  expect(fog(s,index)).toBe(true)
  expect(s.block[index]).toBe(1)
  expect(westBridge.every(i=>s.block[i])).toBe(true)
  s.commands.execute({type:'read'})
  const original=s.snapshot()
  const cmd={type:'bridge',cell:westBridge[2]}
  expect(s.commands.execute(cmd).ok).toBe(true)
  expect(westBridge.every(i=>!s.block[i])).toBe(true)
  s.commands.undo()
  expect(s.snapshot()).toEqual(original)
  s.advance(80)
  expect(s.fragments).toHaveLength(0)
  expect(fog(s,index)).toBe(true)
  expect(s.commands.execute(cmd).ok).toBe(true)
  s.advance(10)
  expect(s.fragments.length).toBeGreaterThan(0)
  expect(fog(s,index)).toBe(false)
  expect(new Valley(0,s.snapshot()).snapshot()).toEqual(s.snapshot())
})
it('leaves fog at the bank until the first real intervention',()=>{
  const s=runStory(571,'完全不管')
  expect(s.fragments).toHaveLength(0)
  expect(s.firstAction).toBeNull()
  expect(fog(s,cell(-280,8))).toBe(true)
},15000)
