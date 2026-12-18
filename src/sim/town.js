import {remember} from './villagers.js'
import {B} from '../content/balance.js'
import {day} from './grid.js'
import {feasts,landmarks,shops,sites,goods,encounters,orders,fares,expansions,upgrade,moveCost,supplies} from '../content/town.js'
import {deck,neighbors,fair,play,hint} from './fair.js'

const last=B.seasonDays*3+B.longWinter
const date=s=>s.mode==='story'?Math.min(last,day(s.t)):day(s.t)
export const finale=s=>s.mode==='story'&&date(s)===last
export const describe=delta=>Object.entries(delta).map(([k,n])=>goods[k]+(n>0?'+':'')+n).join(' ')
export const funds=(s,k)=>k==='coin'?s.town.coin:s.store[k]
export const enough=(s,delta)=>Object.entries(delta).every(([k,n])=>funds(s,k)+n>=0)
export const count=t=>t.lots.filter(Boolean).length
export const feastCost=s=>({coin:-s.people.length,food:-Math.ceil(s.people.length/2)})
export const shifts=t=>t.project===0?3:2
export const canTrade=(t,j)=>!t.filled.includes(j)&&(!t.filled.length||t.project===1)
export const canPlan=t=>count(t)>=3&&t.lots.some(o=>o?.level===2)
const numbers=n=>Array.from({length:n},(_,i)=>i)
const at=(a,i)=>Number.isInteger(i)&&i>=0&&i<a.length
function begin(s,t){
  const d=date(s),p=Math.floor((d-1)/B.seasonDays),period=s.mode==='story'?Math.min(3,p):p
  if(t.period!==period){
    t.period=period
    t.fair=fair(s.seed,period)
  }
  t.day=d
  t.worked=[]
  t.filled=[]
  t.feasted=false
  t.deal=null
  t.event=deck(s.seed,period*4+1,numbers(encounters[period%4].length))[d-1-period*B.seasonDays]
  // A staple order is always available next to a higher-value contract.
  t.offers=[deck(s.seed,d*4+2,[0,1,2])[0],deck(s.seed,d*4+3,[3,4,5])[0]]
}
export function createTown(s){
  const t={project:null,proposals:deck(s.seed,-2,[0,1,2,3]).slice(0,2),coin:9,revision:0,land:deck(s.seed,0,[0,0,1,1,2,2]),lots:Array(6).fill(null),
    opened:[0,1,2,3],log:[],stamps:[0,0,0,0],sales:0,events:0,meals:0,pending:null}
  begin(s,t)
  return t
}
export const encounter=t=>encounters[t.period%4][t.event]
export const knows=(t,id)=>t.lots.some(o=>o?.id===id)
export function production(t,i,id=t.lots[i].id){
  const sh=shops[id],stage=t.lots[i]?.level??1
  const matches=sh.site===t.land[i],seasonal=sh.season===t.period%4
  const linked=t.lots.some((o,j)=>o?.id===sh.partner&&neighbors(i,j,3))
  const daily=stage+Number(linked)
  const batch={...sh.batch,[sh.key]:sh.batch[sh.key]+2*(stage-1)+2*matches+2*linked+2*seasonal+Number(t.project===3)}
  return {daily,batch,linked,matches,seasonal}
}
export function income(t){
  const delta=t.project===2?{wood:3,wool:2,reserve:2}:{}
  t.lots.forEach((o,i)=>{
    if(o){
      const k=shops[o.id].key
      delta[k]=(delta[k]??0)+production(t,i).daily
    }
  })
  return delta
}
function note(s,t,msg,tx){
  t.log.unshift({day:t.day,msg})
  t.log.length=Math.min(30,t.log.length)
  s.event('wagon','南街 · '+msg,s.t,tx)
}
function pay(s,t,delta,tx){
  for(const [k,n] of Object.entries(delta)){
    if(k==='coin')t.coin+=n
    else if(tx)tx.add(s.store,k,n)
    else s.store[k]+=n
  }
}
// Arrivals and passive deliveries count toward this night's heating and food.
export function settleTown(s){
  const t=s.town
  if(t.day===date(s))return
  begin(s,t)
  t.revision++
  if(t.pending){
    const [line,delta]=t.pending
    pay(s,t,delta)
    note(s,t,line+' · '+describe(delta))
    t.pending=null
  }
  if(count(t)){
    const delta=income(t)
    pay(s,t,delta)
    note(s,t,'工坊送货 · '+describe(delta))
  }
}
export function changeTown(s,cmd,tx){
  const old=s.town,{op,i,id}=cmd
  const fail=error=>({ok:false,error})
  if(s.result||s.scenes.length||old.day!==date(s)||cmd.revision!==old.revision)return fail('街上有了新动静，请再看一眼')
  const t=structuredClone(old),f=t.fair
  const lot=t.lots[i],valid=at(t.lots,i)&&t.opened.includes(i)
  let delta={},text=''
  if(op==='build'&&valid&&!lot&&at(shops,id)&&!knows(t,id)){
    delta=shops[id].cost
    t.lots[i]={id,level:1}
    text=sites[t.land[i]]+'开了'+shops[id].name
  }else if(op==='expand'&&at(t.lots,i)&&!valid){
    delta=expansions[t.opened.length-4]
    t.opened.push(i)
    text='辟出新地 · '+sites[t.land[i]]
  }else if(op==='move'&&valid&&lot&&at(t.lots,id)&&id!==i&&t.opened.includes(id)){
    delta=moveCost
    t.lots[i]=t.lots[id]
    t.lots[id]=lot
    text=shops[lot.id].name+'迁至'+sites[t.land[id]]
  }else if(op==='upgrade'&&valid&&lot?.level===1){
    delta=upgrade
    lot.level++
    text=shops[lot.id].name+'扩建成了'
  }else if(op==='work'&&valid&&lot&&t.worked.length<shifts(t)&&!t.worked.includes(lot.id)){
    delta=production(t,i).batch
    t.worked.push(lot.id)
    text=shops[lot.id].name+'出货'
  }else if(op==='project'&&t.project===null&&t.proposals.includes(i)&&canPlan(t)){
    t.project=i
    delta=landmarks[i].cost
    text=landmarks[i].name+'落成'
  }else if(op==='order'&&at(t.offers,i)&&canTrade(t,i)){
    t.filled.push(i)
    t.sales++
    ;[text,delta]=orders[t.offers[i]]
    text+='收货'
  }else if(op==='feast'&&!t.feasted&&s.people.length){
    delta=feastCost(s)
    t.feasted=true
    t.meals++
    text=s.people.length+' 人同吃'+feasts[f.kind][0]
  }else if(op==='buy'&&at(supplies,i)){
    delta=supplies[i]
    text='市集补货'
  }else if(op==='event'&&at([0,1,2],i)&&t.deal===null){
    const [title,,free,invest,returning,need,extra]=encounter(t)
    if(i===2&&t.project!==3&&!knows(t,need))return fail('还缺'+shops[need].name)
    t.deal=i
    t.events++
    const choice=[free,invest,extra][i]
    text=title+' · '+choice[0]
    delta=choice[1]
    if(i===1){
      if(finale(s)){
        delta={...delta}
        if(!enough(s,delta))return fail('村仓里的存货还不够')
        for(const [key,n] of Object.entries(returning[1]))delta[key]=(delta[key]??0)+n
        text+=' · '+returning[0]
      }else t.pending=returning
    }
  }else if(!f.done&&op==='play'&&play(f,i)){
    if(f.done){
      t.stamps[f.kind]++
      delta=fares[f.kind].prize
      text=fares[f.kind].name+' · 盖上节印'
    }
  }else if(!f.done&&op==='hint'&&f.hint===null)f.hint=hint(f)
  else if(!f.done&&op==='reset')t.fair=fair(s.seed,t.period)
  else return fail('这次没法这样安排')
  if(!enough(s,delta))return fail('村仓里的存货还不够')
  pay(s,t,delta,tx)
  if(op==='feast'){
    for(const person of s.people){
      for(const [key,n] of [['food',25],['energy',15],['mood',8]])tx.set(person,key,Math.min(100,person[key]+n))
      remember(s,person,feasts[f.kind][1],tx)
    }
  }
  t.revision++
  tx.set(s,'town',t)
  if(text){
    const receipt=text+' · '+describe(delta)
    note(s,t,receipt,tx)
    if(!s.firstAction)tx.set(s,'firstAction',s.t)
  }
  return {ok:true,inverse:()=>{
    if(s.t!==tx.t||s.town!==t)return false
    tx.undo();return true
  }}
}
export function townEnding(s){
  const t=s.town
  if(!t.log.length)return
  const n=count(t),stamps=t.stamps.filter(Boolean).length
  const line=t.project!==null?landmarks[t.project].end:stamps===4?'四枚节印排在一块儿，凑成一朵花。压出这朵花的人，走过了整整一年。':
    n===6?'南街再没空地了。孩子们只好挤到屋檐下，给第七家铺子画图。':
    t.sales>=4?'开春的第一辆货车还没来，街口已经有人给老客沏上茶。':
    knows(t,4)?'菜窖最后一坛咸笋开了封。第一口酸得人直皱眉，第二口，春天就来了。':
    '南街的招牌让雪压歪了。扶正的时候，背面掉下来一张写满心愿的纸。'
  return {draft:true,who:'风',chapter:'南街春回',text:line+(t.project!==null&&stamps===4?'四枚节印凑成了一朵花。':'')+' 账本上记着 '+n+' 家工坊、'+t.sales+' 笔订单、'+t.meals+' 桌街宴和 '+stamps+' 枚节印。'}
}
