import { Valley } from '../../src/sim/valley.js'
import { westBridge } from '../../src/story/query.js'
import { B } from '../../src/content/balance.js'

export function runStory(seed,strategy){
  const s=new Valley(seed,null,'story')
  const act=cmd=>{
    const r=s.commands.execute(cmd)
    if(!r.ok)throw Error(JSON.stringify({cmd,error:r.error}))
  }
  let last=-1
  const play=()=>{while(s.scenes.length)act({type:'read'})}
  while(!s.result){
    play()
    const bucket=Math.floor(s.t/B.storyEvery)
    if(last!==bucket){
      last=bucket
      if(typeof strategy==='function')strategy(s,act)
      else if(bucket===Math.floor(B.start/B.storyEvery)){
        if(strategy==='god')act({type:'bridge',cell:westBridge[4]})
        if(strategy==='wood')act({type:'priority',id:s.people.find(p=>p.name==='阿木').id,value:'build'})
        if(strategy==='friend')act({type:'priority',id:s.people.find(p=>p.name==='栗子').id,value:'build'})
      }
    }
    s.advance((bucket+1)*B.storyEvery-s.t)
  }
  play()
  return s
}
