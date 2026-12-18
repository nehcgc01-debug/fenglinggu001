import {parseArgs} from 'node:util'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {strategies as core} from './bots/strategies.mjs'
import {storylets} from '../src/content/storylets.js'
import {B} from '../src/content/balance.js'
import {batch,row,outcomes,rates,echo,mean,ratio,pct} from './batch.mjs'

const {values}=parseArgs({options:{runs:{type:'string',default:'50'}}})
const runs=Number(values.runs)
assert.ok(Number.isSafeInteger(runs)&&runs>0)
const strategies=[...core,'跟随意图','协助无风语']
const ids=storylets.filter(x=>!x.short).map(x=>x.id)
const all=await batch(strategies.map(label=>({label})),runs)
if(process.env.WINDVALE_SAMPLE)writeFileSync(process.env.WINDVALE_SAMPLE,JSON.stringify(all))
const groups=strategies.map(k=>all.filter(r=>r.label===k))
const [heavy,idle,pave,assist,,random]=groups
const lines=['# 风铃谷结局分布','','每组 '+runs+' 局，种子 571 至 '+(570+runs)+'。不计阅读与暂停。','',
  '|策略|守望|远风|回响|撑过长冬|分钟|记忆|神力|村民回应|平均 E|平均 r|',row(Array(11).fill('---'))]
for(const g of groups)lines.push(row([g[0].label,...rates(g),pct(ratio(g,r=>r.held)),
  ...['playMinutes','found','powers','villagers','E','r'].map(k=>mean(g,k))]))
const freq=(g,id)=>ratio(g,r=>r.ids.includes(id))
const a=ids.filter(i=>freq(heavy,i)>=.5),b=ids.filter(i=>freq(pave,i)>=.5)
const jaccard=a.filter(i=>b.includes(i)).length/Math.max(1,new Set([...a,...b]).size)
lines.push('','记忆集合 Jaccard '+jaccard.toFixed(3),'',row(['记忆',...strategies]),row(Array(groups.length+1).fill('---')))
for(const id of ids)lines.push(row([id,...groups.map(g=>pct(freq(g,id)))]))
const eligible=o=>o.held&&o.E>=B.echoEngagement&&o.r>=B.echoLow&&o.r<=B.echoHigh
const parts=[random.filter(eligible),random.filter(o=>!eligible(o))]
lines.push('','|随机玩家|局数|回响|回响率|','|---|---|---|---|')
parts.forEach((g,i)=>lines.push(row([i?'其他':'撑过长冬且参与度和倾向达标',g.length,g.filter(o=>o.title==='回响').length,pct(echo(g))])))
const followers=groups[6]
const total=followers.reduce((v,g)=>v+g.intents,0),done=followers.reduce((v,g)=>v+g.done,0)
const extra=Number(mean(followers,'found'))-Number(mean(idle,'found'))
lines.push('','跟随意图完成 '+done+'/'+total+' ('+pct(done/total)+')，比完全不管多 '+extra.toFixed(2)+' 片。')
const pairs=storylets.filter(o=>!o.short&&o.requires.includes('together'))
const gains=pairs.map(({id})=>freq(assist,id)-freq(groups[7],id))
lines.push('','风语提升（百分点） '+pairs.map(({id},i)=>id+' '+Math.round(gains[i]*100)).join('、'))
const snippets=Array.from({length:12},(_,i)=>i)
lines.push('','|小片段|'+strategies.join('|')+'|',row(Array(groups.length+1).fill('---')))
for(const i of snippets)lines.push(row([i+1,...groups.map(g=>pct(ratio(g,r=>r.moments.includes(i))))]))
const md=lines.join('\n')+'\n'
console.log(md)
if(runs>=50){
  for(const k of outcomes)assert.ok(groups.some(g=>ratio(g,r=>r.title===k)>=.3),k)
  for(const g of [heavy,idle,pave])assert.ok(echo(g)<=.1)
  for(const id of ids)assert.ok(all.some(r=>r.ids.includes(id)),id)
  assert.ok(all.every(r=>r.minutes>=120&&r.minutes<=180))
  assert.ok(all.every(r=>r.playMinutes>=60&&r.playMinutes<=90))
  assert.ok(echo(assist)>=.4)
  assert.ok(idle.every(r=>r.title!=='回响'&&!r.bridge)&&Number(mean(idle,'found'))<=12)
  assert.ok(pave.every(r=>!r.powers)&&jaccard<=.6)
  assert.ok(all.every(r=>!r.first||r.first>=r.action))
  assert.ok(echo(parts[0])>=.5&&echo(parts[1])<=.05)
  assert.ok(done/total>=.8&&extra>=6)
  assert.ok(gains.every(g=>g>=.3))
  for(const i of snippets)assert.ok(all.some(r=>r.moments.includes(i)),'moment '+i)
  writeFileSync('docs/endings-report.md',md)
}
