import { B } from '../content/balance.js'
import { available } from '../story/river.js'

export const waitRate=24

// The simulation still runs every tick. Evaluate after a tick, including at dawn,
// so the player has a chance to act on the first change before time advances again.
export function watchValley(s){
  const today=s.days.at(-1)
  const visits=s.hearth.visits.length
  const begin=s.t,daylight=available(s),recap=today.recap
  const {beats,builds,fulfilled,moments}=s
  const wish=beats.length,sites=builds.length,done=fulfilled.length,meet=moments.length
  const pending=today.items.filter(o=>!o.done&&!o.skipped)
  return ()=>{
    if(s.scenes.length||s.result)return '风带来了一段往事'
    if(s.hearth.visits.length>visits)return '篝火旁的两个人聊上了'
    if(s.days.at(-1)!==today)return '天亮了，看看今日风向'
    if(available(s)>daylight)return '河面上又亮起了一盏灯，有新信了'
    if(beats.length>wish)return beats.at(-1).type+' · '+beats.at(-1).name
    if(fulfilled.length>done)return fulfilled.at(-1).who+'的心愿有了回应'
    if(moments.length>meet)return '有人相约见面了'
    if(builds.length>sites)return '村里有一处新建筑完工了'
    if(pending.some(o=>o.done))return '今日风向有了进展'
    if(today.recap&&!recap)return '入夜了，可以在风铃里翻看今日回顾'
    if(s.t-begin>=B.day)return '已经过了一天'
  }
}
