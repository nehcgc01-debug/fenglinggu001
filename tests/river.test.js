import {it,expect} from 'vitest'
import {Valley} from '../src/sim/valley.js'
import {B} from '../src/content/balance.js'
import {letters,letterText,riverDraft} from '../src/content/river.js'
import {currents} from '../src/content/currents.js'
import {columns,rows,vanes,initial,trace,solutions,available,recipients,gift,lastLetter} from '../src/story/river.js'
import {watchValley} from '../src/ui/next.js'
import {runStory} from '../tools/bots/story.mjs'

function fresh(){
  const s=new Valley(571,null,'story')
  s.commands.execute({type:'read'})
  return s
}
const send=(s,index,dirs)=>s.commands.execute({type:'lantern',index,dirs})
const first=solutions(currents[0]).find(x=>x.lit)

it('requires steering, offers two different docks and has a firefly route on every river',()=>{
  expect(currents.length).toBe(B.seasonDays*3+B.longWinter)
  expect(letters.length).toBe(currents.length)
  currents.forEach((board,index)=>{
    expect(board).toHaveLength(columns*rows)
    for(const c of 'sab*')expect([...board].filter(v=>v===c)).toHaveLength(1)
    const dirs=initial(board),all=solutions(board)
    expect(trace(board,dirs).error).toMatch(/loop|bank/)
    expect(new Set(all.map(o=>o.port))).toEqual(new Set([0,1]))
    expect(all.some(o=>o.lit)).toBe(true)
    for(const o of all){
      const {path,port,lit}=trace(board,o.dirs)
      expect(port).toBe(o.port)
      expect(lit).toBe(o.lit)
      expect(board[path.at(-1)]).toBe('ab'[port])
      expect(path.includes(board.indexOf('*'))).toBe(lit)
    }
    // Applying one hint at a time converges from arbitrary settings.
    for(const target of [o=>o.lit,o=>o.port===0,o=>o.port===1]){
      const trial=dirs.map((d,i)=>(d+i+1)%4)
      for(let i=0;i<vanes(board).length;i++){
        const move=solutions(board,trial).find(target).moves[0]
        if(!move)break
        trial[move.index]=move.direction
      }
      expect(target(trace(board,trial))).toBe(true)
    }
    const letter=letters[index]
    expect(new Set([letter.from,...letter.ports.map(x=>x.who)]).size).toBe(3)
    for(const reply of letter.ports){
      expect(reply.draft&&reply.token&&reply.text.length<120).toBe(true)
      expect(gift(reply.who).amount).toBeGreaterThan(0)
    }
    const versions=[0,1].map(port=>letterText(index,letters.map(()=>({port}))))
    if(index)expect(versions[0]).not.toBe(versions[1])
    for(const str of versions)expect(str.length).toBeLessThanOrEqual(120)
  })
})

it('rejects invalid, unsolved, premature and duplicate attempts without side effects',()=>{
  const s=fresh(),before=s.snapshot()
  expect(available(s)).toBe(1)
  for(const dirs of [null,[],[0,0],[4],[-1],['0'],[1],[3],[0.5],Array(1)]){
    expect(send(s,0,dirs).ok).toBe(false)
  }
  expect(send(s,1,solutions(currents[1])[0].dirs).ok).toBe(false)
  expect(s.snapshot()).toEqual(before)
  expect(send(s,0,first.dirs).ok).toBe(true)
  const after=s.snapshot()
  expect(send(s,0,first.dirs).ok).toBe(false)
  expect(send(s,1,solutions(currents[1])[0].dirs).ok).toBe(false)
  expect(s.snapshot()).toEqual(after)
  expect(send(new Valley(),0,first.dirs).ok).toBe(false)
})

it('persists the dock and rewards, honours old saves and reverses only a fresh transaction',()=>{
  const s=fresh(),before=s.snapshot()
  const result=send(s,0,first.dirs)
  expect(s.store.wood-before.store.wood).toBe(B.river.gift.wood)
  expect(s.faith-before.faith).toBe(B.river.light)
  expect(s.earned-before.earned).toBe(B.river.light)
  for(const [a,b] of [['阿木','南风'],['南风','阿木']]){
    const p=s.people.find(o=>o.name===a)
    expect(p.bonds[b]).toBe(B.river.bond)
    expect(p.memory[0].text).toContain(letters[0].ports[0].token)
  }
  const loaded=new Valley(571,s.snapshot())
  expect(loaded.letters).toEqual(s.letters)
  expect(letterText(1,loaded.letters)).toContain('敲门声')
  expect(result.inverse()).toBe(true)
  expect(s.snapshot()).toEqual(before)
  delete before.letters
  expect(new Valley(571,before).letters).toEqual([])
  const other=send(s,0,[2])
  expect(s.store.food-before.store.food).toBe(B.river.gift.food)
  expect(s.faith).toBe(before.faith)
  expect(letterText(1,s.letters)).toContain('空碟子')
  s.advance(B.step)
  expect(other.inverse()).toBe(false)
})

it('unlocks an advance letter for the bridge or lead request without spoiling a season',()=>{
  const s=fresh()
  s.bridgeBy='阿木'
  expect(available(s)).toBe(2)
  for(const day of [2,4,8,12,14,18]){
    s.days.push({day,items:[{done:s.t}]})
    expect(available(s)).toBe([4,8,12,18].includes(day)?day:day+1)
  }
})

it('runs the entire story with all letters, five recipients and a personal final scene',()=>{
  const s=runStory(571,'跟随意图',1,v=>{
    const n=v.letters.length
    if(n<available(v)){
      const seen=recipients(v)
      const choices=solutions(currents[n])
      const target=choices.find(x=>!seen.has(letters[n].ports[x.port].who))??choices.find(x=>x.lit)
      expect(send(v,n,target.dirs).ok).toBe(true)
    }
  })
  expect(s.letters).toHaveLength(18)
  expect(recipients(s)).toHaveLength(5)
  const last=s.letters.at(-1)
  expect(s.result.letter.text).toContain(letters[17].ports[last.port].token)
  expect(s.result.letter.text).toContain(riverDraft.full)
  expect(s.result.letter.text).toContain(riverDraft[s.result.title])
  expect(available(s)).toBe(0)
  s.letters.pop()
  expect(lastLetter(s,'回响').text).toContain(riverDraft.home)
  expect(send(s,17,last.dirs).ok).toBe(false)
},20000)

it('stops the optional fast forward for a wish, a scene, a new day or an intent',()=>{
  for(const event of [s=>s.beats.push({type:'心愿',name:'阿木'}),s=>s.scenes.push({}),s=>s.days.push({day:2}),s=>s.days[0].items[0].done=s.t]){
    const s=fresh(),check=watchValley(s)
    expect(check()).toBeUndefined()
    event(s)
    expect(check()).toBeTruthy()
  }
})
