import { parseArgs } from 'node:util'
import { pathToFileURL } from 'node:url'
import { Valley } from '../src/sim/valley.js'
import { B } from '../src/content/balance.js'
import { season,mood } from '../src/sim/seasons.js'
import { jobs } from '../src/sim/grid.js'

export function run(seed=571,days=30,survival=false,print=false){
  const t=performance.now(),s=new Valley(seed)
  if(survival)s.commands.execute({type:'setting',key:'survival',value:true})
  const rows=[],actions={}
  let count={}
  s.onChoose=(p,o)=>{count[o.job]=(count[o.job]||0)+1;actions[o.job]=(actions[o.job]||0)+1}
  if(print)console.log('日 季 人口 食物 木材 石料 冬储 羊毛 面粉 蛋 心情 离开 | 决策比例')
  for(let d=1;d<=days;d++){
    count={}
    s.advance(d*B.day-B.step-s.t)
    const {food,wood,stone,reserve,wool,flour,eggs}=s.store
    const row={d,season:season(s),n:s.people.length,food,wood,stone,reserve,wool,flour,eggs,mood:+mood(s).toFixed(1),left:s.departures}
    rows.push(row)
    const total=Object.values(count).reduce((a,b)=>a+b,0)
    if(print)console.log(...Object.values(row),'|',Object.entries(count).map(([k,n])=>jobs[k][0]+(100*n/total).toFixed(1)+'%').join(' '))
  }
  const span=key=>{const values=rows.slice(6).map(v=>v[key]);return Math.max(...values)-Math.min(...values)}
  const summary={seed,survival,idle:((actions.chat??0)+(actions.walk??0))/s.decisions,wood:span('wood'),stone:span('stone'),food:span('food'),population:span('n'),left:s.departures,remaining:s.people.length,ms:Math.round(performance.now()-t)}
  if(print)console.log(summary)
  return {rows,summary}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const {values}=parseArgs({options:{days:{type:'string',default:'30'},seed:{type:'string',default:'571'},survival:{type:'boolean'}}})
  run(+values.seed,+values.days,!!values.survival,true)
}
