import assert from 'node:assert/strict'
import { run } from './headless.mjs'

let rescued=false,moving=0
for(const survival of [false,true])for(let seed=571;seed<=575;seed++){
  const {summary:x,rows}=run(seed,30,survival)
  console.log(JSON.stringify({...x,flour:rows.at(-1).flour}))
  assert.ok(x.ms<=10000)
  if(!survival){
    const population=rows.slice(9).map(row=>row.n)
    const spread=Math.max(...population)-Math.min(...population)
    if(spread>=3)moving++
    console.log(seed,'第 10 至 30 日人口极差',spread)
    assert.ok(x.idle<=.55)
    for(const key of ['wood','stone','food'])assert.ok(x[key]>=10)
    assert.ok(new Set(rows.slice(7).map(row=>row.n)).size>1)
    assert.ok(rows.every(row=>row.n>0))
  }else if(x.left>0&&x.remaining>=4)rescued=true
}
assert.ok(rescued)
assert.ok(moving>=4)
