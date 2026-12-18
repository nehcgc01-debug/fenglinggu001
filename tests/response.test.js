import {it,expect} from 'vitest'
import {B} from '../src/content/balance.js'
import {Valley} from '../src/sim/valley.js'
import {westBridge} from '../src/story/query.js'
import {request,fulfill} from '../src/sim/wishes.js'
import {runStory} from '../tools/bots/story.mjs'
import {X,Y} from '../src/sim/grid.js'

const story=()=>{const s=new Valley(571,null,'story');s.commands.execute({type:'read'});return s}
const bridge={type:'blueprint',kind:'bridge',cell:westBridge[4]}
it('counts one intervention per power and only matching support in the inclusive time window',()=>{
  for(const [value,dt,r] of [['repair',B.assistWindow,1],['repair',B.assistWindow+B.step,0],['wood',1,0],[null,0,0]]){
    const s=story(),p=s.people[0]
    request(s,p,'repair','露·屋',{icon:'wood',text:'补屋'})
    if(value)s.commands.execute({type:'priority',id:p.id,value})
    s.t+=dt;fulfill(s,'repair',p.name)
    expect(s.axes).toEqual({guard:0,release:r})
    expect(s.fulfilled.at(-1).route).toBe(r?'paved':'alone')
    s.commands.execute({type:'bridge',cell:bridge.cell})
    expect(s.axes).toEqual({guard:1,release:r})
  }
})
it('offers five reversible free plans, waits for material and hauls before building',()=>{
  const s=story()
  for(const kind of Object.keys(B.materials)){
    const before=s.snapshot(),cell=kind==='bridge'?bridge.cell:s.ground.findIndex((_,i)=>s.valid(kind,X(i),Y(i)))
    expect(s.commands.execute({type:'blueprint',kind,cell}).ok).toBe(true)
    expect(s.faith).toBe(before.faith)
    expect(s.interventions).toHaveLength(0)
    s.commands.undo();expect(s.snapshot()).toEqual(before)
  }
  s.store.wood=s.store.stone=0
  s.commands.execute(bridge)
  expect(s.scoreOptions(s.people[2]).find(o=>o.job==='fetch').blocked).toBe('资源不足')
  s.advance(1)
  expect(s.sites[0].wood).toBe(0)
  expect(s.bridgeBy).toBeNull()
  s.store.wood=s.store.stone=40
  const jobs=new Set()
  s.onChoose=(p,o)=>jobs.add(o.job)
  for(let n=0;n<400&&!s.bridgeBy;n++){
    while(s.scenes.length)s.commands.execute({type:'read'})
    s.advance(1)
  }
  expect(['fetch','deliver','construct'].every(k=>jobs.has(k))).toBe(true)
  expect(s.bridgeBy).toBeTruthy()
  expect(s.bridgeBy).not.toBe('阿木')
})
it('leaves the western bridge broken for all eighteen unattended days',()=>{
  let broken=true
  const s=runStory(571,'完全不管',1,s=>{broken&&=!s.bridgeBy&&westBridge.every(i=>s.ground[i]==='broken')})
  expect(s.t).toBe(B.day*18)
  expect(broken).toBe(true)
  expect(s.axes).toEqual({guard:0,release:0})
},15000)
