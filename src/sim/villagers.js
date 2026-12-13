import { traits } from '../content/characters.js'
import { B } from '../content/balance.js'
import { clamp } from './grid.js'

export function initPerson(s,p){
  const pool=Object.keys(traits)
  p.traits??=Array.from({length:2+Math.floor(s.random()*2)},()=>pool.splice(Math.floor(s.random()*pool.length),1)[0])
  p.bonds??={}
  p.mood??=70
  p.memory??=[]
  p.wishes??=[]
  p.wishAfter??=0
}
export function bond(s,a,b,value){
  if(!a||!b||a===b)return
  for(const [p,q] of [[a,b],[b,a]])p.bonds[q.name]=clamp((p.bonds[q.name]??0)+value,0,100)
}
export function remember(s,p,text,tx){
  const event={t:s.t,text}
  if(tx)tx.unshift(p.memory,event,B.memoryLimit)
  else {
    p.memory.unshift(event)
    if(p.memory.length>B.memoryLimit)p.memory.pop()
  }
}
