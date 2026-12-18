import {it,expect} from 'vitest'
import {Valley} from '../src/sim/valley.js'
import {secondsAtOne} from '../src/sim/clock.js'
import {lesson} from '../src/story/guide.js'
import {candidates} from '../src/story/intentions.js'
import {visible} from '../tools/bots/view.mjs'
import {player} from '../tools/bots/strategies.mjs'
import {B} from '../src/content/balance.js'

it('walks all four steps in order for a novice on the visible card in ten minutes',()=>{
  const s=new Valley(571,null,'story'),bot=player('新手',571),steps=[]
  while(secondsAtOne(s.t)<600&&!s.guidedAt){
    while(s.scenes.length)s.commands.execute({type:'read'})
    bot(visible(s),cmd=>{steps.push(cmd.type);expect(s.commands.execute(cmd).ok).toBe(true)})
    s.advance(B.storyEvery)
  }
  expect(steps).toEqual(['observe','rain','dream','bell'])
  expect(s.guideStep).toBe(4)
  expect(s.days[0].items.every(o=>o.done)).toBe(true)
  expect(secondsAtOne(s.guidedAt)).toBeLessThanOrEqual(600)
  console.log('new player seconds',secondsAtOne(s.guidedAt))
})
it('can skip one step or restore the normal day-one generator immediately',()=>{
  const s=new Valley(571,null,'story')
  expect(lesson(s).kind).toBe('observe')
  s.commands.execute({type:'skipStep'})
  expect(lesson(s).kind).toBe('rain')
  s.commands.execute({type:'setting',key:'guide',value:false})
  expect(lesson(s)).toBeUndefined()
  expect(s.days[0].items.map(o=>o.text)).toEqual(candidates(s).map(o=>o.text))
  expect(s.days[0].items[0].guide).toBeUndefined()
  expect(s.firstAction).toBeNull()
})
