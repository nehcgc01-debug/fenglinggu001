import {goods,journeys,hands,stages,stocks,cargoNames} from '../content/inn.js'
import {recipients} from './river.js'
import {remember} from '../sim/villagers.js'
import {B} from '../content/balance.js'
import {clamp} from '../sim/grid.js'

export const planFor=id=>stages.flatMap(o=>o.plans).find(p=>p.id===id)
export const slots=s=>s.inn.plans.includes('cart')?4:3
export function unlocked(s){
  if(s.mode!=='story'||s.result)return 0
  const n=s.days.at(-1)?.day??1
  return journeys.filter(j=>j.day<=n||j.index===1&&s.bridgeBy).length
}
export function nextBuild(s){
  if(s.mode!=='story'||s.result)return
  const stage=stages[s.inn.plans.length]
  if(stage&&stage.count<=s.inn.trips.length)return stage
}
export function skill(s,i){
  return 1+Number(s.inn.plans.includes('tower'))+Number(recipients(s).has(hands[i].name))
}
export function cargo(s,i){
  const item=goods[i]
  return (i===1||i===2)&&s.inn.plans.includes('bench')?{...item,cost:{}}:item
}
export const costText=cost=>Object.entries(cost).map(([k,n])=>stocks[k][0]+' '+n).join(' · ')||'工坊提供'
export const valueText=values=>values.map((n,i)=>n?cargoNames[i]+' '+n:'').filter(Boolean).join(' · ')
const laterGift=plans=>plans.includes('kiln')?'wood':plans.includes('cellar')?'reserve':null
const add=(o,k,n)=>o[k]=(o[k]??0)+n
const valid=(n,len)=>Number.isInteger(n)&&n>=0&&n<len

// The two stops request disjoint kinds of provisions. A bag is paid for once,
// and each unit can go to at most one stop. No client-provided price or result.
export function quote(s,index,host,bags){
  if(index!==s.inn.trips.length||index>=unlocked(s)||!valid(host,hands.length)||
    !Array.isArray(bags)||bags.length>slots(s)||new Set(bags).size!==bags.length||
    !Array.from(bags).every(i=>valid(i,goods.length)))return
  const plans=s.inn.plans,stove=+plans.includes('stove')
  const supply=[stove,stove,+plans.includes('bench')],cost={},reward={}
  supply[hands[host].skill]+=skill(s,host)
  for(const i of bags){
    const g=cargo(s,i)
    g.value.forEach((v,j)=>supply[j]+=v)
    for(const [k,v] of Object.entries(g.cost))add(cost,k,v)
  }
  const short=Object.entries(cost).find(([k,n])=>s.store[k]<n)
  const stops=journeys[index].stops
  const deficits=stops.map(o=>o.need.map((n,j)=>Math.max(0,n-supply[j])))
  const served=deficits.map(a=>a.every(n=>!n))
  let error=''
  if(short)error=stocks[short[0]][0]+'还差 '+(short[1]-s.store[short[0]])
  else if(!served.some(Boolean))error='至少备齐一站的物资'
  const multiplier=served.every(Boolean)?1:B.inn.singleFactor
  for(const [j,ok] of served.entries())if(ok)add(reward,stops[j].kind,Math.floor(stops[j].amount*multiplier))
  if(served.every(Boolean))add(reward,'faith',B.inn.dualReward)
  const extra=laterGift(plans)
  if(extra&&served.includes(true))add(reward,extra,B.inn.extra)
  return {cost,reward,served,supply,deficits,error}
}

export function dispatch(s,cmd,tx){
  const {index,host,bags}=cmd,q=quote(s,index,host,bags)
  if(!q||q.error)return {ok:false,error:q?.error||'这趟驮队现在不能出发。'}
  const leader=hands[host],p=s.people.find(o=>o.name===leader.name)
  if(!p)return {ok:false,error:'今天的带队人不在村里。'}
  const trip={index,host,t:s.t,bags:[...bags],served:q.served,supply:q.supply,cost:q.cost,reward:q.reward}
  for(const [k,n] of Object.entries(q.cost))tx.add(s.store,k,-n)
  for(const [k,n] of Object.entries(q.reward)){
    if(k==='faith'){tx.add(s,'faith',n);tx.add(s,'earned',n)}
    else tx.add(s.store,k,n)
  }
  const j=journeys[index]
  const newHost=!s.inn.trips.some(t=>t.host===host)
  tx.push(s.inn.trips,trip)
  tx.set(p,'mood',clamp(p.mood+B.inn.joy,0,100))
  if(s.firstAction==null)tx.set(s,'firstAction',s.t)
  remember(s,p,newHost?leader.memory:'那趟去「'+j.title+'」的路，带回了一件'+j.piece+'。',tx)
  s.event('wagon',leader.name+'带队归来，捎回了'+j.piece+'。',s.t,tx)
  s.emit(p,'wagon','归来',true)
  return {ok:true,trip,inverse:()=>{
    if(s.t!==tx.t||s.inn.trips.at(-1)!==trip||s.inn.plans.some((_,i)=>stages[i].count>index))return false
    tx.undo();return true
  }}
}
export function rebuild(s,cmd,tx){
  const stage=nextBuild(s),plan=stage?.plans.find(o=>o.id===cmd.plan)
  if(!plan)return {ok:false,error:'再跑几趟驮队，就能接着修了。'}
  const before=s.inn.trips.length
  tx.push(s.inn.plans,plan.id)
  const bonus=laterGift(s.inn.plans)
  if(bonus)tx.add(s.store,bonus,B.inn.stock)
  s.event('wagon','风驿的'+plan.name+'建成了。',s.t,tx)
  return {ok:true,inverse:()=>{
    if(s.t!==tx.t||before!==s.inn.trips.length||s.inn.plans.at(-1)!==plan.id)return false
    tx.undo();return true
  }}
}

export function innFarewell(s){
  const {trips,plans}=s.inn
  if(!trips.length)return
  const last=trips.at(-1),all=trips.length===journeys.length
  const found=new Set(trips.map(t=>t.host)).size===hands.length
  const place=plans.length?planFor(plans.at(-1)).name:'旧驿门'
  const text=all?(last.served.every(Boolean)?
    '青砚和小满月把两只空碗并排放好。这回都盛满了。黄狗绕着桌脚跑了两圈，才发现谁也不走了。':
    '灰驴认得最后那条路。第二天，兄妹俩一起牵着它，去给没赶上驮队的那一站送饭。'):
    '有人把那件'+journeys[last.index].piece+'擦得锃亮，挂在'+place+'旁边。风一吹，远处的驴铃就应了一声。'
  return {draft:true,chapter:'风驿的后来',who:hands[last.host].name,expression:'happy',
    text:text+(found?'驿簿上，五个人的名字写成一圈，正中给风留了个座。':'')}
}
