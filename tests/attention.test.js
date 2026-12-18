import {expect,it} from 'vitest'
import {attention,bubble,drawParticles} from '../src/ui/attention.js'
import {Valley} from '../src/sim/valley.js'
import {clamp} from '../src/sim/grid.js'
import {runStory} from '../tools/bots/story.mjs'
import {wishes,personal,returnWishes} from '../src/content/wishes.js'

it('does not draw resources at 5×, keeps a main request and its description',()=>{
  const s=new Valley(571,null,'story')
  const p=s.people[0],rows=attention(s)
  const calls=[],c={strokeText(){calls.push('stroke')},fillText(){calls.push('text')}}
  const draw=(rate)=>drawParticles(c,[{id:p.id,img:'wood',label:'+2',age:0,x:0,y:0}],rate,p,()=>calls.push('image'),clamp)
  draw(5)
  expect(calls).toHaveLength(0)
  draw(2)
  expect(calls).toEqual(['image','stroke','text'])
  expect(bubble(s,p,rows,5,null).text).toBe(p.wishes[0].text)
  expect(bubble(s,s.people[2],rows,5,null)).toBeUndefined()
  for(const o of [...Object.values(wishes),...personal,...returnWishes]){
    expect(o.icon&&o.text.length>0).toBe(true)
  }
})
it('lists each outstanding principal wish exactly once, even if also a daily intent',()=>{
  let samples=0
  runStory(571,'协助型',1,s=>{
    if(s.result||s.t%30)return
    const need=attention(s)
    const expected=s.people.filter(p=>p.story).flatMap(p=>p.wishes.map(w=>p.id+w.id))
    expect(need.filter(o=>o.wish).map(o=>o.id+o.wish)).toEqual(expected)
    samples++
  })
  expect(samples).toBeGreaterThan(250)
  expect(attention(new Valley())).toEqual([])
},20000)
