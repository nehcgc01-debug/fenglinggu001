import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads'
import {availableParallelism} from 'node:os'
import {runStory} from './bots/story.mjs'
import {secondsAtOne} from '../src/sim/clock.js'
import {B} from '../src/content/balance.js'
export const outcomes=['守望','远风','回响']
export const ratio=(g,f)=>g.filter(f).length/g.length
export const pct=n=>+(n*100).toFixed(2)+'%'
export const rates=g=>outcomes.map(k=>pct(ratio(g,r=>r.title===k)))
export const echo=g=>ratio(g,r=>r.title==='回响')
export const row=items=>'|'+items.join('|')+'|'
export const mean=(rows,key)=>(rows.reduce((n,r)=>n+r[key],0)/rows.length).toFixed(2)

export async function batch(groups,runs){
  const tasks=Array.from({length:runs},(_,n)=>groups.map(g=>({...g,seed:571+n}))).flat()
  const count=Math.min(4,availableParallelism(),tasks.length)
  const sets=Array.from({length:count},(_,i)=>tasks.filter((_,j)=>j%count===i))
  const result=await Promise.all(sets.map(workerData=>new Promise((resolve,reject)=>{
    const w=new Worker(new URL(import.meta.url),{workerData})
    w.once('message',resolve)
    w.once('error',reject)
    w.once('exit',code=>{if(code!==0)reject(Error('worker '+code))})
  })))
  return result.flat()
}
if(!isMainThread){
  const rows=[]
  for(const {label,seed,scale=1} of workerData){
    const s=runStory(seed,label,scale)
    const {title,found,held,powers,villagers}=s.result
    const E=s.axes.guard+s.axes.release,r=s.axes.release/Math.max(1,E)
    const intents=s.days.flatMap(d=>d.items)
    rows.push({moments:s.moments.map(o=>o.id),intents:intents.length,done:intents.filter(o=>o.done).length,label,seed,scale,title,found,held,powers,villagers,E,r,minutes:(s.t-B.start)/60,playMinutes:secondsAtOne(s.t)/60,
      ids:s.fragments.map(f=>f.id),first:s.fragments[0]?.t,action:s.firstAction,bridge:s.bridgeBy,keys:s.result.keys,bonds:s.result.bonds})
  }
  parentPort.postMessage(rows)
}
