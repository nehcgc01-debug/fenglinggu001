import {strained,pairId,teamed} from '../story/hearth.js'
import { offerSites } from './sites.js'
import { schedule } from '../story/engine.js'
import { target,winter } from './seasons.js'
import { B } from '../content/balance.js'
import { traits } from '../content/characters.js'
import { dist,isTree,jobs } from './grid.js'
import { rng } from './rng.js'
import { route } from './path.js'

const A=B.ai
const shortage='资源不足',taken='已被别人预约',far='路程太远或不通'
export function scoreOptions(s,p){
  // Use a local stream so opening the inspector never changes the next decision.
  const r=rng(s.seed+Math.imul(p.id,31)+Math.imul(s.decisions,1013))
  const options=[],N=s.people.length,S=s.store
  const goal=p.priority==='all'?s.goal:p.priority
  const night=s.t%B.day>A.nightStart||s.t%B.day<A.nightEnd
  const reserved=new Set(s.people.map(q=>q.target))
  function offer(job,b,need,resource,reason,kind='',time=A.workTime,blocked='',story=0,worksite){
    const boost=p.story?.boost
    if(boost?.job===job&&boost.until>s.t){story+=boost.amount;reason=boost.reason??reason}
    if(p.dream&&p.dream.value!=='all'&&(kind===goal||goal===job||goal==='grind'&&job==='reap')){
      story+=B.dreamBonus;reason='托梦 · '+reason
    }
    const preference=kind===goal?B.priority:0
    if(preference&&!story)reason=(p.priority==='all'?'全村一起努力 · ':'记得你的安排 · ')+reason
    const parts={need,resource,distance:b?-Math.round(dist(p,b)*B.distance):0,preference,
      trait:p.traits.reduce((v,k)=>v+(traits[k][job]??0),0),story,random:Math.floor(r()*B.jitter)}
    const score=need+resource+parts.distance+preference+parts.trait+story+parts.random
    options.push({job,b,worksite,parts,score,reason,time,blocked:blocked||(!b?far:'')})
  }
  if(s.sites.length)offerSites(s,p,offer)
  if(s.mode==='story')schedule(s,p,offer)
  const hungry=p.food<A.eatAt
  offer('eat',p,p.food<A.starve?A.eatUrgent:hungry?A.eat:0,0,'肚子饿了，吃点东西','',A.eatTime,!S.food?shortage:!hungry?'还不饿':'')
  const tired=p.energy<A.restAt||night&&p.energy<A.nightRest
  const sleep=p.energy<A.collapse?A.exhausted:night?A.sleepy:A.rest
  for(const o of s.list('home'))if(tired)offer('sleep',o,sleep,0,'回屋睡个好觉','',night?B.nightSleep:A.restTime)
  offer('sleep',p,tired?sleep-A.outside:0,0,'找个空地歇歇脚','',night?B.nightSleep:A.outsideTime,tired?'':'还很精神')

  // Each work type bids with the nearest available and the nearest reserved target.
  const best={},distance={}
  const cold=winter(s)
  const food=!p.wheat&&(S.food<target(s,'food')||goal==='food'),wood=S.wood<target(s,'wood')||goal==='wood',stone=S.stone<target(s,'stone')||goal==='stone'
  if(food||wood||stone)for(const o of s.nearby(p)){
    const dx=o.x-p.x,dy=o.y-p.y
    if(Math.abs(dx)>A.rangeX||Math.abs(dy)>A.rangeY)continue
    const k=o.k,ready=o.growth>=B.ready
    let job
    if(food&&k==='wheat'&&(ready||!cold&&o.growth<A.tendAt))job=ready?'reap':'tend'
    else if(food&&k==='bush'&&ready)job='pick'
    else if(wood&&isTree(k)&&ready)job='chop'
    else if(stone&&k==='rock'&&ready)job='mine'
    else continue
    const key=reserved.has(o.id)?job+'!':job,d=dx*dx+dy*dy
    if(!(key in best)||d<distance[key]||d===distance[key]&&o.id<best[key].id){best[key]=o;distance[key]=d}
  }
  const grain=A.grain[S.food<A.grainMin*N?0:S.food<A.grainSafe*N?1:2]
  for(const [job,kind,reason,value,time] of [
    ['pick','food','去摘成熟的浆果',grain,A.workTime],['reap','food','趁天晴，把麦子收回来',grain,A.workTime],
    ['tend','food','给麦苗浇水',Math.round(grain*A.tendFactor)+A.tendBase,A.tendTime],
    ['chop','wood','多备些木材',A.wood[+(S.wood>=A.woodMin)],A.heavyTime],['mine','stone','备石料，打地基',A.stone[+(S.stone>=A.stoneMin)],A.heavyTime]]){
    if(!best[job]&&!best[job+'!'])continue
    const need=kind==='food'&&p.food<A.starve&&!S.food?A.critical:0
    if(best[job])offer(job,best[job],need,value,reason,kind,time)
    if(best[job+'!'])offer(job,best[job+'!'],need,value,reason,kind,time,taken)
  }
  if(p.wheat){
    for(const mill of s.list('mill'))offer('grind',mill,A.millNeed,A.millValue,'把肩上的麦子磨成面粉','food',A.heavyTime)
  }
  if(night&&s.t>=(p.fireAfter??0)){
    for(const fire of s.list('camp'))offer('gather',fire,cold?A.gatherCold:A.gather,0,cold?'冬夜很长，去火边坐坐':'听听火边的故事','',A.gatherTime)
  }
  const canPack=!cold&&S.reserve<N*B.reserveCap&&S.food>N*3&&S.wood>=B.crateWood&&S.stone>=B.crateStone
  let workshop,nearestHome=Infinity
  for(const home of s.list('home')){
    if(reserved.has(home.id))continue
    if((home.fixed??0)+B.upkeep<=s.t&&S.wood>=B.repairWood&&S.stone>=B.repairStone)
      offer('repair',home,0,A.repair,'用木料和石块补一补墙脚','build',A.repairTime)
    if(canPack&&dist(p,home)<nearestHome){workshop=home;nearestHome=dist(p,home)}
  }
  if(workshop)offer('pack',workshop,0,A.pack,'做一只石底木箱，封好冬粮','food',A.packTime)
  const building=S.wood<B.houseWood||S.stone<B.houseStone?shortage:s.people.some(q=>q.job==='build')?taken:
    s.cooldown>0?'等木料干透':s.capacity()>N+1&&goal!=='build'?'还有空床':''
  offer('build',!building&&s.newSite('home',p,r),0,A.build,'给新邻居盖间小屋','build',A.buildTime,building)
  if(r()<A.plantChance&&s.list('tree').length<A.trees&&s.list('tree').length+s.list('pine').length<A.forest)
    offer('plant',s.newSite('tree',p,r),0,A.plant,'补种一棵树','wood')
  let friend,nearest=A.chatDistance
  const social=p.story&&s.hearth.votes.length
  for(const q of s.people)if(q!==p&&dist(p,q)<A.chatDistance){
    const pair=social&&q.story?pairId(p.name,q.name):-1
    if(pair!==-1&&strained(s,pair))continue
    const rank=dist(p,q)*(pair!==-1&&teamed(s,pair) ? .3 : 1)
    if(rank<nearest){friend=q;nearest=rank}
  }
  if(friend&&r()<A.chatChance)offer('chat',friend,A.chat,0,'和'+friend.name+'聊聊近况','',B.chatTime)
  offer('walk',p,A.walk,0,'附近不忙，四处转转')
  return options.sort((a,b)=>Number(!!a.blocked)-Number(!!b.blocked)||b.score-a.score)
}
export function choose(s,p){
  const options=scoreOptions(s,p)
  s.decisions++
  for(const o of options){
    if(o.blocked)continue
    const path=o.b===p?[]:route(s,p,o.b,o.job!=='outing'&&o.job!=='fireside',o.job==='fireside'?Infinity:B.maxPath)
    if(!path){o.blocked=far;continue}
    if(o.job==='walk'){s.wander(p,62);p.wait+=B.walkTime}
    else{
      p.path=path;p.wait=o.time
      if(o.b!==p){
        if(o.b.id)p.target=o.b.id
        else p.site=o.b
      }
    }
    p.worksite=o.worksite??null;p.job=o.job;p.reason=o.reason
    s.choices.set(p.id,{options,winner:o})
    s.onChoose(p,o)
    if(!p.thought&&p.job!=='walk'&&s.random()<.7&&s.people.filter(q=>q.thought>0).length<2){
      p.thought=4;p.idea=jobs[p.job][1]
    }
    return o
  }
}
