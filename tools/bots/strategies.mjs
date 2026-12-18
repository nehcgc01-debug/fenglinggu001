import { config as C } from './config.mjs'

export const strategies=['重度神迹','完全不管','全铺路','协助型','偏爱小禾','随机玩家']
function stream(seed){
  let n=Math.imul(seed^C.randomSeed,0x9e3779b1)>>>0
  return ()=>{n^=n<<13;n^=n>>>17;n^=n<<5;return (n>>>0)/4294967296}
}
const powers={repair:'home',gather:'camp',grind:'mill',tend:'rain',food:'grow'}
function miracle(v,act,kind){
  const type=powers[kind]??kind
  if(!v.canUse(type))return false
  if(type==='rain')return !v.rain&&act({type})
  const cell=type==='bridge'?v.bridge:type==='grow'?v.crops.find(o=>o.growth<C.cropCutoff)?.cell:v.vacant(type)
  return cell>=0&&act({type,cell})
}
function pave(v,act,p,kind,alone=false,friend=null,quiet=false){
  if(['bridge','camp','home','mill'].includes(kind)&&!v.sites.some(o=>o.kind===kind)){
    const cell=kind==='bridge'?v.bridge:v.vacant(kind)
    if(cell>=0)act({type:'blueprint',kind,cell})
  }
  const value=({bridge:'build',food:'food',rain:'tend',home:'build'})[kind]??kind
  if(value==='visit'&&!alone){
    const name=friend??({'小禾':'南风','阿木':'小禾','月白':'白露','白露':'月白'})[p.name]
    const q=v.people.find(q=>q.name===name)
    if(q&&!quiet)act({type:'whisper',id:p.id,friend:q.id,place:'河边'})
    return
  }
  act({type:'dream',id:p.id,value})
}
function guidedAction(v,act){
  if(!v.hint)return false
  const {kind,who}=v.hint
  const id=v.people.find(o=>o.name===who)?.id
  if(kind==='build')act({type:'dream',id,value:'build'})
  else act({type:kind,id})
  return true
}
export function novice(){
  let next=0
  return (v,act)=>{
    if(v.t>=next&&guidedAction(v,act))next=v.t+C.noviceInterval
  }
}
function follow(seed){
  const draw=stream(seed^C.intentionSeed),seen=new Set()
  let next=0
  return (v,act)=>{
    if(v.t<next)return
    next=v.t+C.intentionInterval
    if(guidedAction(v,act))return
    for(const o of v.intentions){
      const key=o.day+o.who+o.text
      if(seen.has(key))continue
      const p=v.people.find(q=>q.name===o.who)
      if(!o.friend&&draw()<.5&&miracle(v,act,o.kind)){seen.add(key);continue}
      pave(v,act,p,o.kind,!o.friend,o.friend)
      seen.add(key)
    }
  }
}
export function player(label,seed,scale=1){
  if(label==='新手')return novice()
  if(label==='跟随意图')return follow(seed)
  const quiet=label==='协助无风语'
  if(quiet)label='协助型'
  const draw=stream(seed),chance=draw(),attention=C.attentionMin+(1-C.attentionMin)*draw()
  const focus=new Map(),handled=new Set()
  const interval=({重度神迹:C.heavyInterval,偏爱小禾:C.favorInterval,全铺路:C.paveInterval,
    协助型:C.balancedInterval,随机玩家:C.randomInterval})[label]*scale
  let next=0,powerAt=0
  return (v,act)=>{
    if(label==='完全不管'||v.t<next)return
    const frequent=label==='重度神迹'||label==='偏爱小禾'
    if(!frequent)next=(next||v.t)+interval
    for(const p of v.people){
      if(!focus.has(p.id))focus.set(p.id,draw()<attention)
      if(label==='偏爱小禾'&&p.name!=='小禾'||label==='随机玩家'&&!focus.get(p.id))continue
      for(const w of p.wishes){
        const key=p.id+' '+w.text
        if(handled.has(key))continue
        if(w.kind==='bridge'&&v.sites.some(o=>o.kind==='bridge'))continue
        const direct=label==='重度神迹'||label==='偏爱小禾'||label==='随机玩家'&&draw()<chance
        if(direct&&miracle(v,act,w.kind))continue
        if(label==='重度神迹')continue
        if(label==='偏爱小禾'&&v.t<powerAt)continue
        if(label==='偏爱小禾')powerAt=v.t+interval
        pave(v,act,p,w.kind,label==='偏爱小禾',null,quiet)
        handled.add(key)
      }
    }
    const hungry=v.season==='长冬'&&v.store.food<C.lowFood*v.people.length
    if(label==='协助型'&&v.dry&&!v.rain)miracle(v,act,'rain')
    if(label==='协助型'&&hungry)miracle(v,act,'grow')
    if(label==='重度神迹'&&v.t>=powerAt){
      powerAt=v.t+interval
      if(!miracle(v,act,'grow'))miracle(v,act,'rain')
    }
  }
}
