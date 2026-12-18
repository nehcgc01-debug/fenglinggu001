import {rng} from './rng.js'

// Use separate streams. Browsing the town or solving a puzzle never advances villager AI.
export function deck(seed,salt,items){
  let x=seed^Math.imul(salt+1,0x9e3779b1)
  x=Math.imul(x^(x>>>16),0x7feb352d)
  x=Math.imul(x^(x>>>15),0x846ca68b)
  const random=rng(x^(x>>>16)),a=[...items]
  for(let i=a.length-1;i>0;i--){
    const j=Math.floor(random()*(i+1))
    ;[a[i],a[j]]=[a[j],a[i]]
  }
  return a
}
export const neighbors=(i,j,width)=>Math.abs(i%width-j%width)+Math.abs(Math.floor(i/width)-Math.floor(j/width))===1
const range=n=>Array.from({length:n},(_,i)=>i)
const flip=(a,i)=>a.map((v,j)=>i===j||neighbors(i,j,3)?1-v:v)
export function fair(seed,period){
  const kind=period%4,mix=(n,a)=>deck(seed,100+period*4+n,a)
  const f={kind,turns:0,done:false,picks:[],hint:null}
  if(kind===0){
    // Take a prefix of a self-avoiding walk. The unused squares are stepping stones.
    const order=mix(0,range(16)),path=[]
    function visit(i){
      path.push(i)
      if(path.length===12||order.some(j=>!path.includes(j)&&neighbors(i,j,4)&&visit(j)))return true
      path.pop()
      return false
    }
    visit(order[0])
    return {...f,path,picks:[path[0]]}
  }
  if(kind===1)return {...f,cards:mix(0,[0,0,1,1,2,2,3,3,4,4,5,5]),found:[]}
  if(kind===2){
    const weights=mix(0,range(14)).slice(0,9).map(i=>i+2)
    const answer=mix(1,range(9)).slice(0,3)
    return {...f,weights,answer,target:answer.reduce((v,i)=>v+weights[i],0)}
  }
  const answer=mix(0,range(9)).slice(0,mix(1,[3,4,5])[0])
  return {...f,answer,lights:answer.reduce(flip,Array(9).fill(1))}
}
export function allowed(f,i){
  if(f.done||!Number.isInteger(i)||i<0||i>=[16,12,9,9][f.kind])return false
  const p=f.picks
  if(f.kind===0)return i===p.at(-1)?p.length>1:f.path.includes(i)&&!p.includes(i)&&neighbors(i,p.at(-1),4)
  if(f.kind===1)return !f.found.includes(i)&&(p.length===2||!p.includes(i))
  if(f.kind===2)return p.length<3||p.includes(i)
  return true
}
export function total(f){return f.picks.reduce((v,i)=>v+f.weights[i],0)}
export function play(f,i){
  if(!allowed(f,i))return false
  const p=f.picks
  f.turns++
  f.hint=null
  if(f.kind===0){
    if(i===p.at(-1))p.pop()
    else p.push(i)
    f.done=p.length===f.path.length
  }else if(f.kind===1){
    if(p.length===2)p.length=0
    p.push(i)
    if(p.length===2&&f.cards[p[0]]===f.cards[p[1]]){
      f.found.push(...p)
      p.length=0
    }
    f.done=f.found.length===12
  }else{
    if(p.includes(i))p.splice(p.indexOf(i),1)
    else p.push(i)
    if(f.kind===2)f.done=p.length===3&&total(f)===f.target
    else{
      f.lights=flip(f.lights,i)
      f.done=f.lights.every(Boolean)
    }
  }
  return true
}
// Suggest a reversible move even if the player left the generated solution.
export function hint(f){
  const p=f.picks
  if(f.kind===0)return p.some((v,i)=>v!==f.path[i])?p.at(-1):f.path[p.length]
  if(f.kind===1)return f.cards.findIndex((v,i)=>!f.found.includes(i)&&(p.length!==1||p[0]!==i&&v===f.cards[p[0]]))
  return p.find(i=>!f.answer.includes(i))??f.answer.find(i=>!p.includes(i))
}
