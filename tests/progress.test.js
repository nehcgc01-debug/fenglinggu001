import {it,expect} from 'vitest'
import {Valley} from '../src/sim/valley.js'
import {saveKey} from '../src/sim/save.js'
import {Progress} from '../src/ui/progress.js'
import {Playtest} from '../src/ui/playtest.js'
import {bridgeStatus} from '../src/ui/bridge.js'
import {westBridge} from '../src/story/query.js'

function local(){
  const map=new Map()
  return {getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v)}
}

it('keeps both modes and manual slots across switches and reloads, including old records',()=>{
  const storage=local()
  const original=new Valley(571).snapshot()
  original.version=1
  delete original.mode
  storage.setItem(saveKey,JSON.stringify(original))
  const p=new Progress(storage)
  expect(p.load().sandbox).toEqual(original)
  const story=new Valley(572,null,'story').snapshot()
  expect(p.write(story)).toBe(true)
  expect(p.write(story,true)).toBe(true)
  const sandbox=new Valley(573).snapshot()
  const again=new Progress(storage)
  expect(again.load()).toEqual({sandbox:original,story})
  expect(again.latest).toBe('story')
  expect(again.write(sandbox)).toBe(true)
  expect(again.write(sandbox,true)).toBe(true)
  expect(again.write({...story,seed:574})).toBe(true)
  const reload=new Progress(storage)
  expect(reload.load()).toEqual({sandbox,story:{...story,seed:574}})
  expect(reload.load(true)).toEqual({sandbox,story})
})
it('retains the previous disk save and the current in-memory progress when the browser refuses writes',()=>{
  const storage=local()
  const p=new Progress(storage)
  const sandbox=new Valley(571).snapshot(),story=new Valley(572,null,'story').snapshot()
  p.write(sandbox)
  storage.setItem=()=>{throw Error('quota')}
  expect(p.write(story)).toBe(false)
  expect(p.temporary).toBe(true)
  expect(p.load()).toEqual({sandbox,story})
  expect(new Progress(storage).load()).toEqual({sandbox})
  const blocked=new Progress(null)
  expect(blocked.write(story)).toBe(false)
  expect(blocked.load().story).toEqual(story)
})
it('can opt in before playing without inventing a menu session or logging the start button',()=>{
  const storage=local()
  const recorder=new Playtest(storage)
  recorder.enable(true)
  expect(recorder.data.sessions).toHaveLength(0)
  const reopened=new Playtest(storage)
  expect(reopened.enabled).toBe(true)
  reopened.begin(new Valley(571,null,'story'),1)
  expect(reopened.session.first).toBeNull()
  expect(reopened.data.sessions).toHaveLength(1)
  reopened.enable(false)
  reopened.begin(new Valley(),1)
  expect(reopened.data.sessions).toHaveLength(1)
})
it('reports the live west crossing from existing visible state, including undo and a material shortage',()=>{
  const s=new Valley(571,null,'story')
  const before=s.snapshot()
  expect(bridgeStatus(s).state).toBe('broken')
  expect(s.snapshot()).toEqual(before)
  s.commands.execute({type:'blueprint',kind:'bridge',cell:westBridge[0]})
  expect(bridgeStatus(s).state).toBe('planned')
  s.store.wood=0
  expect(bridgeStatus(s).message).toContain('缺少木材')
  s.commands.undo()
  expect(bridgeStatus(s).state).toBe('broken')
  s.commands.execute({type:'bridge',cell:westBridge[1]})
  expect(bridgeStatus(s).state).toBe('built')
})
