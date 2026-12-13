import {it,expect} from 'vitest'
import {Valley} from '../src/sim/valley.js'
import {winter,dawn,livestock,season} from '../src/sim/seasons.js'
import {B} from '../src/content/balance.js'

it('freezes fields, spends one heating bill per occupied home and slows recovery',()=>{
  const s=new Valley()
  s.t=B.day*B.seasonDays*3
  expect(winter(s)).toBe(true)
  const wheat=s.list('wheat')[0]
  wheat.growth=.2;s.index()
  s.store.wood=50;s.store.wool=1
  dawn(s)
  expect(s.store.wood).toBe(51-3*B.heat)
  s.store.wood=0
  const p=s.people[0],before=p.mood
  dawn(s)
  expect(p.mood).toBeLessThan(before)
  p.energy=1;p.job='sleep';s.finish(p)
  expect(p.energy).toBeLessThan(100)
  s.advance(4)
  expect(wheat.growth).toBe(.2)
})
it('carries wheat to the original mill before crediting twice its food value',()=>{
  const s=new Valley(),p=s.people[0],o=s.list('wheat')[0],m=s.list('mill')[0]
  expect(s.route(p,m)).toBeTruthy()
  const n=s.store.food
  p.job='reap';p.target=o.id;s.finish(p)
  expect(s.store.food).toBe(n)
  expect(s.choose(p).job).toBe('grind')
  expect(p.path.length).toBeGreaterThan(0)
  s.advance(29)
  expect(s.store.flour).toBeGreaterThanOrEqual(8)
  expect(s.store.food).toBeGreaterThanOrEqual(n+8)
})
it('counts eggs, wool, community warmth and a relationship at the fire',()=>{
  const s=new Valley(),S=s.store
  s.t=B.day
  const food=S.food
  livestock(s)
  expect(S.eggs).toBeGreaterThan(0)
  expect(S.food).toBe(food+S.eggs)
  expect(S.wool).toBeGreaterThan(0)
  const [p,q]=s.people,fire=s.list('camp')[0]
  q.x=fire.x;q.y=fire.y
  p.job='gather';p.target=fire.id;s.finish(p)
  expect(p.bonds[q.name]).toBeGreaterThan(0)
  expect(p.mood).toBeGreaterThan(70)
})
it('a fenced crop prevents rabbit entry, a gap allows a bite',()=>{
  const s=new Valley()
  s.objects=[];s.animals=[]
  const wheat=s.add('wheat',8,8),rabbit=s.add('rabbit',40,8)
  for(const [x,y] of [[8,-8],[-8,8],[8,24],[24,8]])s.add('fence',x,y)
  s.index();livestock(s)
  expect(rabbit.path).toHaveLength(0)
  s.objects.pop();s.index();livestock(s)
  expect(rabbit.path.length).toBeGreaterThan(0)
  rabbit.x=24;livestock(s)
  expect(wheat.growth).toBeLessThan(1)
})
