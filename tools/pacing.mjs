import { writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { runStory } from './bots/story.mjs'
import { secondsAtOne } from '../src/sim/clock.js'
import { B } from '../src/content/balance.js'
import { moments } from '../src/content/moments.js'

const median=values=>{
  const a=values.slice().sort((a,b)=>a-b)
  return (a[Math.floor((a.length-1)/2)]+a[Math.floor(a.length/2)])/2
}
const all=[],timelines=[],rows=[]
const largest=gaps=>gaps.reduce((a,b)=>a.seconds>b.seconds?a:b)
const label=e=>e.at.toFixed(1)+' 秒 '+e.type+' '+e.name
const duration=secondsAtOne(B.day*(3*B.seasonDays+B.longWinter))
for(let seed=571;seed<=590;seed++){
  const s=runStory(seed,'跟随意图')
  const events=[
    ...s.beats.filter(o=>o.name!=='开仓取粮 0'),
    ...s.days.map(d=>({t:d.items[0].at,type:'风向',name:'第 '+d.day+' 天'})),
    ...s.fragments.map(o=>({t:o.t,type:'记忆',name:o.id})),
    ...s.moments.map(o=>({t:o.t,type:'片段',name:moments[o.id].pair.join('和')})),
    {t:B.day*B.seasonDays*3,type:'长冬',name:'初雪'}
  ].sort((a,b)=>a.t-b.t).map(({t,type,name})=>({at:secondsAtOne(t),type,name}))
  const gaps=events.slice(1).map((b,i)=>({seed,a:events[i],b,seconds:b.at-events[i].at}))
  const max=largest(gaps),mid=median(gaps.map(o=>o.seconds))
  timelines.push({seed,events})
  rows.push('|'+[seed,events.length,mid.toFixed(2),max.seconds,label(max.a)+' 至 '+label(max.b)].join('|')+'|')
  all.push(...gaps)
}
const max=largest(all),mid=median(all.map(o=>o.seconds))
const summary=['# 风铃谷节奏记录','',
  '用跟随意图策略从 571 至 590 各跑一局。按 1 倍速换算，阅读、暂停与可选夜间提速不计。按实际时刻排列相邻事件，保留同时发生的不同事件，不跨局拼接。开仓没有领到粮食时不计入事件。','',
  '每局 '+duration+' 秒，合 '+(duration/60).toFixed(2)+' 分钟。间隔中位数 '+mid.toFixed(2)+' 秒，最长 '+max.seconds+' 秒。最长空档在种子 '+max.seed+'，从 '+label(max.a)+' 至 '+label(max.b)+'。','',
  '运行 `node tools/pacing.mjs` 重建此表和[逐局事件时间轴](pacing-events.json)。','',
  '|种子|事件数|中位数（秒）|最长（秒）|最长空档位置|','|---|---|---|---|---|',...rows,''].join('\n')
console.log(summary)
assert.ok(duration>=3600&&duration<=5400&&max.seconds<=360&&mid<=120)
for(const {seed} of timelines)assert.ok(median(all.filter(o=>o.seed===seed).map(o=>o.seconds))<=120)
writeFileSync('docs/pacing-report.md',summary)
writeFileSync('docs/pacing-events.json',JSON.stringify(timelines,null,1)+'\n')
