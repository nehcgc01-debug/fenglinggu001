import {it,expect} from 'vitest'
import {runStory} from '../tools/bots/story.mjs'
import {intentions} from '../src/content/intentions.js'
import {personal,wishes} from '../src/content/wishes.js'
import {Valley} from '../src/sim/valley.js'
import {feasible} from '../src/story/intentions.js'
import {B} from '../src/content/balance.js'

it('publishes a feasible main intent all 18 mornings with an exact forecast and a dusk review',()=>{
  let checked=0
  const s=runStory(571,'跟随意图',1,s=>{
    if(s.t%B.day===0&&!s.result){
      expect(s.rain>0).toBe(s.weather.actual==='阵雨')
      checked++
    }
  })
  expect(checked).toBe(17)
  expect(s.days).toHaveLength(18)
  for(const [i,d] of s.days.entries()){
    expect(d.day).toBe(i+1)
    expect(d.items.length).toBeGreaterThanOrEqual(1)
    expect(d.items.length).toBeLessThanOrEqual(3)
    expect(d.items[0].slot).toBe(0)
    expect(d.recap.text).toContain('铃')
    if(i>0)expect(d.weather.actual).toBe(s.days[i-1].weather.tomorrow)
  }
},20000)
it('filters infeasible requests and excludes hidden values and internal names from drafts',()=>{
  for(const o of [...Object.values(intentions),...Object.values(wishes),...personal]){
    expect(o.draft).toBe(true)
    expect(o.text).not.toMatch(/guard|release|axes|storylet|requires|fulfilledBy|[木禾南露月]\d|倾向值|守护轴|放手轴/i)
  }
  const s=new Valley(571,null,'story'),p=s.people[0]
  s.store.wood=0;s.faith=0
  expect(feasible(s,p,'bridge')).toBe(false)
  expect(feasible(s,p,'repair')).toBe(false)
  s.t=B.day*15
  expect(feasible(s,p,'tend')).toBe(false)
  expect(feasible(s,p,'pack')).toBe(false)
})
