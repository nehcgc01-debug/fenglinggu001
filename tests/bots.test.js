import {it,expect} from 'vitest'
import {Valley} from '../src/sim/valley.js'
import {B} from '../src/content/balance.js'
import {config} from '../tools/bots/config.mjs'
import {visible} from '../tools/bots/view.mjs'
import {player,strategies} from '../tools/bots/strategies.mjs'

it('isolates bot configuration from simulation balance',()=>{
  function scan(o){for(const [key,value] of Object.entries(o)){
    expect(Object.hasOwn(config,key)||/bot|heavyInterval|balancedInterval|favorInterval/i.test(key)).toBe(false)
    if(typeof value==='object')scan(value)
  }}
  scan(B)
})
it('gives all strategies only public information and independent randomness',()=>{
  const s=new Valley(571,null,'story'),v=visible(s),seed=s.random.state()
  for(const k of ['axes','fired','fragments','fulfilled','interventions','random','storylets','result','seed'])
    expect(()=>v[k]).toThrow()
  expect(v.people[0].story).toBeUndefined()
  expect(v.people[0].wishes[0].id).toBeUndefined()
  for(const label of strategies){
    const sample=()=>{const logs=[];player(label,571)(v,c=>logs.push(c));return logs}
    expect(sample()).toEqual(sample())
    if(label==='完全不管')expect(sample()).toEqual([])
    if(label==='全铺路')expect(sample().every(c=>['priority','blueprint','allocate','dream','whisper'].includes(c.type))).toBe(true)
  }
  expect(s.random.state()).toBe(seed)
})
