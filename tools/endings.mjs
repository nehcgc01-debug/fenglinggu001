import { Worker,isMainThread,parentPort,workerData } from 'node:worker_threads'
import { availableParallelism } from 'node:os'
import { parseArgs } from 'node:util'
import { writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { runStory } from './bots/story.mjs'
import { strategies } from './bots/strategies.mjs'
import { storylets } from '../src/content/storylets.js'
import { B } from '../src/content/balance.js'

const labels=Object.keys(strategies),ids=storylets.filter(x=>!x.short).map(x=>x.id)
const outcomes=['守望','远风','回响']
const ratio=(rows,test)=>rows.filter(test).length/rows.length
const percent=x=>+(x*100).toFixed(2)+'%'
const mean=(rows,key)=>rows.reduce((n,r)=>n+r[key],0)/rows.length
function report(runs,all){
  const rows=labels.map(label=>all.filter(r=>r.label===label))
  const lines=['# 风铃谷结局分布','',`每种策略 ${runs} 局，使用相同的一组种子 571 至 ${570+runs}。时长按 1 倍速换算，不含阅读暂停。`,'',
    '|策略|守望|远风|回响|撑过长冬|平均分钟|平均碎片|平均神力|平均自主回应|',
    '|---|---|---|---|---|---|---|---|---|']
  for(const [i,g] of rows.entries()){
    const rates=outcomes.map(k=>percent(ratio(g,r=>r.title===k)))
    lines.push('|'+[labels[i],...rates,percent(ratio(g,r=>r.held)),...['minutes','found','powers','villagers'].map(key=>mean(g,key).toFixed(2))].join('|')+'|')
  }
  lines.push('','|记忆|'+labels.join('|')+'|','|---|---|---|---|---|')
  for(const id of ids)lines.push('|'+id+'|'+rows.map(g=>percent(ratio(g,r=>r.ids.includes(id)))).join('|')+'|')
  const md=lines.join('\n')+'\n'
  console.log(md)
  writeFileSync(new URL('../docs/endings-report.md',import.meta.url),md)
  if(runs>=50){
    for(const k of outcomes)assert.ok(rows.some(g=>ratio(g,r=>r.title===k)>=.3),k)
    for(const g of rows.slice(0,2))assert.ok(ratio(g,r=>r.title==='回响')<=.1)
    for(const id of ids)assert.ok(all.some(r=>r.ids.includes(id)),id)
    assert.ok(all.every(r=>r.minutes>=120&&r.minutes<=180))
  }
}
if(isMainThread){
  const {values}=parseArgs({options:{runs:{type:'string',default:'50'}}})
  const runs=Number(values.runs)
  assert.ok(Number.isSafeInteger(runs)&&runs>0)
  const tasks=Array.from({length:runs},(_,n)=>labels.map(label=>({label,seed:571+n}))).flat()
  const n=Math.min(Math.max(2,availableParallelism()),4,tasks.length)
  const batches=Array.from({length:n},(_,i)=>tasks.filter((_,j)=>j%n===i))
  console.time('模拟总耗时')
  const result=await Promise.all(batches.map(workerData=>new Promise((resolve,reject)=>{
    const w=new Worker(new URL(import.meta.url),{workerData})
    w.once('message',resolve)
    w.once('error',reject)
    w.once('exit',code=>{if(code!==0)reject(Error('worker '+code))})
  })))
  report(runs,result.flat())
  console.timeEnd('模拟总耗时')
}else{
  const rows=[]
  for(const {label,seed} of workerData){
    const s=runStory(seed,strategies[label])
    const {title,found,held,powers,villagers}=s.result
    rows.push({label,title,found,held,powers,villagers,minutes:(s.t-B.start)/60,ids:s.fragments.map(f=>f.id)})
    if(workerData.length<=10)console.log(seed,label,title,s.bridgeBy,s.axes,'关系',s.result.bonds,'过冬',s.result.score.toFixed(2))
  }
  parentPort.postMessage(rows)
}
