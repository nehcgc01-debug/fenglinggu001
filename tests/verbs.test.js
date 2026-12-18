import {it,expect} from 'vitest'
import {Valley} from '../src/sim/valley.js'
import {B} from '../src/content/balance.js'
import {inspector} from '../src/ui/inspector.js'
import {shortcut,storyTools,tools} from '../src/ui/tools.js'
import {forbidden} from '../src/sim/commands.js'

it('locks sandbox brushes and shortcuts in story mode',()=>{
  const s=new Valley(571,null,'story')
  expect(storyTools.map(o=>o[0])).toEqual(['观察','降雨','催生','显化','蓝图','托梦','风语'])
  expect(tools).toHaveLength(9)
  for(const type of forbidden){
    expect(s.commands.execute({type,cell:3421}).ok).toBe(false)
    expect(storyTools.some(o=>o[2].includes(type))).toBe(false)
  }
  for(const k of ['8','9']){
    expect(shortcut(true,k)).toBe(-1)
    expect(shortcut(false,k)).toBe(+k-1)
  }
})
it('shows dream and whisper bonuses, restores the whole command, clears at dawn',()=>{
  for(const type of ['dream','whisper']){
    const s=new Valley(571,null,'story'),p=s.people[1]
    s.commands.execute({type:'read'})
    const before=s.snapshot(),cmd={type,id:p.id,value:'build',friend:s.people[0].id,place:'河边'}
    expect(s.commands.execute(cmd).ok).toBe(true)
    const name=type==='dream'?'托梦':'风语'
    const option=s.scoreOptions(p).find(o=>o.reason.includes(name))
    expect(option.parts.story).toBeGreaterThan(0)
    expect(inspector(s,p)).toContain(option.reason)
    expect(s.commands.undo()).toBe(true)
    expect(s.snapshot()).toEqual(before)
    s.commands.execute(cmd)
    s.t=B.day+B.sunrise-B.step
    s.advance(B.step)
    expect(p[type]).toBeUndefined()
    expect(s.scoreOptions(p).some(o=>o.reason.includes(name))).toBe(false)
  }
})
