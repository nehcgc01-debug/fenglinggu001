import { Valley } from '../../src/sim/valley.js'
import { B } from '../../src/content/balance.js'
import { visible } from './view.mjs'
import { player } from './strategies.mjs'

export function runStory(seed,strategy,scale=1,observe){
  const s=new Valley(seed,null,'story')
  const slice=['god','wood','friend'].includes(strategy)
  const bot=typeof strategy==='function'?strategy:player(strategy,seed,scale)
  const act=cmd=>s.commands.execute(cmd).ok
  const play=()=>{while(s.scenes.length)act({type:'read'})}
  while(!s.result){
    play()
    if(slice){
      if(s.t===B.start){
        const v=visible(s)
        if(strategy==='god')act({type:'bridge',cell:v.bridge})
        else {
          act({type:'blueprint',kind:'bridge',cell:v.bridge})
          act({type:'priority',id:v.people.find(p=>p.name===(strategy==='wood'?'阿木':'栗子')).id,value:'build'})
        }
      }
    }else bot(visible(s),act)
    observe?.(s)
    s.advance(B.storyEvery-s.t%B.storyEvery)
  }
  play()
  observe?.(s)
  return s
}
