import {it,expect} from 'vitest'
import {moments} from '../src/content/moments.js'
import {B} from '../src/content/balance.js'
import {Valley} from '../src/sim/valley.js'

it('walks every step to each exchange, with a pause and two short lines, at most twice',()=>{
  const s=new Valley(571,null,'story')
  let max=0,n=0
  const actors=s.people.filter(p=>p.story)
  while(!s.result){
    while(s.scenes.length)s.commands.execute({type:'read'})
    const before=actors.map(({x,y})=>[x,y])
    s.advance(B.step)
    actors.forEach((p,i)=>{
      const v=p.name==='月白'?B.elderSpeed:B.speed
      max=Math.max(max,Math.hypot(p.x-before[i][0],p.y-before[i][1])/(v*B.road*B.step))
    })
    if(s.moments.length>n){
      for(const name of moments[s.moments[n++].id].pair){
        const p=actors.find(p=>p.name===name)
        expect(p.path).toHaveLength(0)
        expect(p.wait).toBeGreaterThanOrEqual(B.exchange)
      }
    }
  }
  expect(max).toBeLessThanOrEqual(1+1e-9)
  expect(s.axes).toEqual({guard:0,release:0})
  for(const m of moments){
    const occurrences=s.moments.filter(o=>o.id===m.id)
    expect(occurrences.length).toBeLessThanOrEqual(2)
    if(occurrences.length===2)expect(occurrences[1].t-occurrences[0].t).toBeGreaterThanOrEqual(B.outingCooldown)
    expect(m.draft&&m.lines.every(x=>[...x].length<=20)).toBe(true)
  }
  console.log('moment count, max speed ratio',n,max)
},25000)
