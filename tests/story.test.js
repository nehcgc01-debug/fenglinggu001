import {it,expect} from 'vitest'
import {runStory} from '../tools/bots/story.mjs'
import {Valley} from '../src/sim/valley.js'
import {westBridge,query,fog} from '../src/story/query.js'
import {inspector} from '../src/ui/inspector.js'
import {B} from '../src/content/balance.js'
import {cell} from '../src/sim/grid.js'

it('plays a complete story with distinct village, god and neighbour bridge memories',()=>{
  for(const [strategy,by,variant] of [['god','god','given'],['wood','阿木','hand'],['friend','栗子','shared']]){
    const s=runStory(571,strategy)
    expect(s.t).toBe(B.day*(B.seasonDays*3+B.longWinter))
    expect(typeof s.result.held).toBe('boolean')
    expect(query(s).lastBuilder('bridge')).toBe(by)
    expect(query(s).fulfilled('木·桥')).toBe(by)
    expect(s.fired['木2'].scene).toBe(variant)
    expect(s.fired['禾1'].scene).toBe('dusk')
    expect(s.fired['短线·木舌']).toBeDefined()
    expect(s.fragments.length).toBeGreaterThanOrEqual(4)
    console.log(strategy,by,variant,s.t,s.fragments.length,s.result.held)
  }
},30000)
it('shows story scoring in the real inspector, with hunger still able to win',()=>{
  const s=new Valley(571,null,'story'),p=query(s).person('小禾')
  s.t=340;p.food=0
  const before={x:p.x,y:p.y}
  expect(s.choose(p).job).toBe('eat')
  const html=inspector(s,p)
  expect(html).toContain('故事 200')
  expect(html).toContain('她总在这个时候去河边')
  expect(query(s).position(p.name)).toEqual(before)
})
it.skip('D15 · blocks the fog and broken bridge, pauses in scenes, retreats on memory, saves and undoes',()=>{
  const s=new Valley(571,null,'story'),index=cell(-280,8)
  const initial=s.t
  s.advance(60)
  expect(s.t).toBe(initial)
  expect(fog(s,index)).toBe(true)
  expect(s.block[index]).toBe(1)
  expect(westBridge.every(i=>s.block[i])).toBe(true)
  s.commands.execute({type:'read'})
  const original=s.snapshot()
  expect(s.commands.execute({type:'bridge',cell:westBridge[2]}).ok).toBe(true)
  expect(westBridge.every(i=>!s.block[i])).toBe(true)
  s.commands.undo()
  expect(s.snapshot()).toEqual(original)
  s.advance(80)
  expect(s.fragments.length).toBeGreaterThan(0)
  expect(fog(s,index)).toBe(false)
  const loaded=new Valley(0,s.snapshot())
  expect(loaded.snapshot()).toEqual(s.snapshot())
})
