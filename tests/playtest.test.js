import {it,expect} from 'vitest'
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {Playtest} from '../src/ui/playtest.js'
import {summary,describe} from '../tools/playtest-summary.mjs'

function setup(){
  let clock=80
  const map=new Map()
  const storage={getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)}
  const s={mode:'story',t:132,days:[{day:1,items:[{day:1,who:'阿木',text:'修桥'}]}],
    fragments:[{id:'禾1'}],settings:{key:'private-value'}}
  return {s,map,storage,log:new Playtest(storage,()=>clock),jump:seconds=>{clock+=seconds}}
}

it('stores only opt-in event records, resumes locally, and clears without touching saves',()=>{
  const {s,map,storage,log,jump}=setup()
  map.set('save','unrelated')
  log.begin(s,1);log.action();log.panel('roster');log.scan(s)
  expect(map.size).toBe(1)
  expect(log.data.sessions).toHaveLength(0)
  log.enable(true,s,1)
  jump(5);log.action();log.panel('roster')
  log.speed(3,'auto');jump(4);log.speed(5)
  jump(60);log.action()
  expect(log.session.gaps).toHaveLength(1) // 64 seconds since the first input
  jump(60);log.action()
  jump(61);log.flush();jump(12);log.action()
  expect(log.session.gaps).toEqual([{from:5,to:69},{from:129,to:202}])
  expect(log.session.panels).toEqual([{name:'roster',at:5}])
  expect(log.session.speeds.map(x=>x.value)).toEqual([1,3,5])
  expect(describe(log.session)).toMatchObject({first:5,x5:9,longest:{from:129,to:202}})
  expect(JSON.stringify(log.data)).not.toContain('private-value')
  const again=new Playtest(storage)
  expect(again.enabled).toBe(true)
  expect(again.data).toEqual(log.data)
  again.begin(s,1);again.enable(false)
  expect(again.data.sessions).toHaveLength(2)
  expect(new Playtest(storage).enabled).toBe(false)
  again.clear()
  expect([...map]).toEqual([['save','unrelated']])
})

it('records new pieces and intent outcomes exactly once, including a night before the next card',()=>{
  const {s,log,jump}=setup()
  const items=s.days[0].items
  items.push({day:1,done:true},{day:1,skipped:true})
  log.enable(true,s,1)
  jump(10);items[0].done=true;s.fragments.push({id:'木2'});log.scan(s)
  jump(2);items.push({day:1,who:'南风'},{day:1,who:'白露',skipped:true});log.scan(s)
  jump(13);s.t=480;log.scan(s);log.scan(s)
  s.days.push({day:2,items:[{day:2,who:'月白'}]});log.scan(s)
  expect(log.session.intents.map(i=>[i.status,i.at,i.done])).toEqual([
    ['done',0,10],['missed',12,null],['skipped',12,null],['open',25,null]
  ])
  expect(log.session.memories).toEqual([{id:'木2',at:10}])
})

it('exports in-memory sessions when persistence is blocked and aggregates files by total intentions',()=>{
  const {s}=setup(),log=new Playtest(null,()=>0)
  const folder=mkdtempSync(join(tmpdir(),'windvale-'))
  const files=['a.json','b.json'].map(f=>join(folder,f))
  try{
    log.enable(true,s,1)
    expect(log.temporary).toBe(true)
    writeFileSync(files[0],JSON.stringify(log.data))
    log.clear()
    s.days[0].items.push({day:1,who:'小禾'})
    log.enable(true,s,1)
    s.days[0].items[0].done=true;log.scan(s)
    writeFileSync(files[1],JSON.stringify(log.data))
    expect(summary(files)).toContain('共 2 局　意图完成 1/3（33.3%）')
    expect(summary(files.slice(0,1))).toContain('首次 5 倍速 无')
  }finally{rmSync(folder,{recursive:true,force:true})}
})
