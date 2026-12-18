// Compare the two offered landmarks on the same plots. Use only normal player commands.
import assert from 'node:assert/strict'
import {Valley} from '../src/sim/valley.js'
import {B} from '../src/content/balance.js'
import {landmarks} from '../src/content/town.js'
import {hint} from '../src/sim/fair.js'
import {encounter,knows} from '../src/sim/town.js'

function run(seed,option){
  const s=new Valley(seed,null,'story')
  function read(){while(s.scenes.length)s.commands.execute({type:'read'})}
  const act=(op,i,id)=>s.commands.execute({type:'town',op,revision:s.town.revision,i,id}).ok
  const project=s.town.proposals[option],first=encounter(s.town)[0]
  let built,work=0
  for(let d=1;d<=18;d++){
    read()
    while(!s.town.fair.done)assert.ok(act('play',hint(s.town.fair)))
    if(!act('event',2))assert.ok(act('event',0))
    // Keep the saw and quarry together, then add a kiln and save up for the landmark.
    for(const [i,id] of [0,2,3,1,4,5].entries()){
      if(knows(s.town,id))continue
      if(i>=3&&built==null)break
      if(i>=4&&!s.town.opened.includes(i)&&!act('expand',i))break
      if(!act('build',i,id))break
    }
    for(const i of [2,0,1,3,4,5])if(act('work',i))work++
    act('order',0)
    act('order',1)
    if(s.town.lots[2]&&s.town.lots[0].level===1)act('upgrade',0)
    if(built==null&&act('project',project))built=d
    if(s.town.lots.every(Boolean))act('feast')
    while(s.t<d*B.day){
      read()
      s.advance(d*B.day-s.t)
    }
  }
  assert.ok(s.result.town&&built)
  assert.equal(s.town.events,18)
  assert.deepEqual(s.town.stamps,[1,1,1,1])
  return {seed,first,plan:landmarks[project].name,built,work,sales:s.town.sales,feasts:s.town.meals,coin:s.town.coin,
    wood:s.store.wood,food:s.store.food,reserve:s.store.reserve,people:s.people.length}
}
for(const seed of [571,596,21,223906]){
  for(const option of [0,1])console.log(JSON.stringify(run(seed,option)))
}
