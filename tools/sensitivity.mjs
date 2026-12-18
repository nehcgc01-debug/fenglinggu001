import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {config} from './bots/config.mjs'
import {batch,rates,echo,row} from './batch.mjs'
const groups=['协助型','全铺路'].flatMap(label=>config.scales.map(scale=>({label,scale})))
const all=await batch(groups,30)
const lines=['# 节奏敏感度','','每档 30 局，种子 571 至 600。','','|策略|间隔倍数|守望|远风|回响|','|---|---|---|---|---|']
for(const {label,scale} of groups){
  const g=all.filter(o=>o.label===label&&o.scale===scale)
  lines.push(row([label,scale,...rates(g)]))
}
console.log(lines.join('\n'))
for(const scale of config.scales)assert.ok(echo(all.filter(o=>o.label==='协助型'&&o.scale===scale))>=.3)
writeFileSync('docs/sensitivity-report.md',lines.join('\n')+'\n')
