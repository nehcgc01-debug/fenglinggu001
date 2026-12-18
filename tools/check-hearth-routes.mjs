// Run the normal clock and village AI. The observer only adds decisions,
// leaving all economic actions to the existing follow-intentions strategy.
import assert from 'node:assert/strict'
import {runStory} from './bots/story.mjs'
import {nextVote,invitationError,strained,trust,projects,closeness} from '../src/story/hearth.js'

for(const seed of [571,580,581,582,583]){
  for(const strategy of ['先牵线','左侧提议','先分歧再和好','右侧提议']){
    const s=runStory(seed,'跟随意图',1,state=>{
      const n=nextVote(state)
      if(!n?.ready)return
      const {id,index}=n
      const talk=strategy==='先牵线'&&!trust(state,id)||strategy==='先分歧再和好'&&strained(state,id)
      if(id<3&&talk){
        if(!invitationError(state))assert.ok(state.commands.execute({type:'introduce',id}).ok)
        return
      }
      let choice=0
      if(strategy==='先牵线')choice=index%2?1:2
      if(strategy==='先分歧再和好')choice=index===6?2:index%2
      if(strategy==='右侧提议')choice=index%2?0:1
      assert.ok(state.commands.execute({type:'vote',index,choice}).ok)
    })
    assert.equal(s.hearth.votes.length,7)
    assert.ok(s.result.hearth)
    console.log(JSON.stringify({seed,strategy,title:s.result.title,plans:projects(s).map(p=>p.name),
      inventoryAdded:s.hearth.total,knots:s.hearth.knots.length,bonds:[0,1,2].map(i=>closeness(s,i)),
      shifts:Object.values(s.hearth.shifts).map(r=>r.count)}))
  }
}
