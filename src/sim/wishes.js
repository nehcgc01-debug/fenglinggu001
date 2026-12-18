import { assisted,respond } from './support.js'
import { wishes } from '../content/wishes.js'
import { B } from '../content/balance.js'
import { remember } from './villagers.js'
import { clamp } from './grid.js'

export function request(s,p,kind,id=kind,content=wishes[kind]){
  if(p.wishes.some(w=>w.id===id))return
  if(p.story)s.beats.push({t:s.t,type:'心愿',name:p.name+content.text})
  p.wishes.push({id,kind,t:s.t,icon:content.icon,text:content.text})
  s.event(content.icon,p.name+'许愿了 · '+content.text)
}
export function ask(s){
  const open={}
  for(const p of s.people)for(const w of p.wishes)open[w.kind]=(open[w.kind]??0)+1
  for(const p of s.people){
    if(p.wishes.length||p.wishAfter>s.t)continue
    for(const [kind,rule] of Object.entries(wishes)){
      if((open[kind]??0)>=B.simultaneous)continue
      if(rule.need(s,p)&&rule.missing(s,p)){
        request(s,p,kind)
        open[kind]=(open[kind]??0)+1
        break
      }
    }
  }
}
export function fulfill(s,kind,by,tx,only,settled){
  const put=(obj,k,v)=>tx?tx.set(obj,k,v):(obj[k]=v)
  const add=(obj,k,v)=>tx?tx.add(obj,k,v):(obj[k]+=v)
  for(const p of s.people){
    if(only&&only!==p)continue
    for(const w of [...p.wishes]){
      if(w.kind!==kind||w.id==='木·桥'&&!s.bridgeBy||kind==='bridge'&&w.id===kind&&wishes.bridge.missing(s,p))continue
      if(w.id!==kind&&by!=='god'&&by!==p.name&&!settled&&kind!=='bridge')continue
      const route=settled??(by==='god'?'god':assisted(s,p.name,kind)?'paved':'alone')
      const result={who:p.name,id:w.id,by,t:s.t,route}
      if(tx){tx.remove(p.wishes,w);tx.push(s.fulfilled,result)}
      else {p.wishes.splice(p.wishes.indexOf(w),1);s.fulfilled.push(result)}
      put(p,'wishAfter',s.t+B.wishWait)
      put(p,'mood',clamp(p.mood+10,0,100))
      add(s,'faith',B.reward)
      add(s,'earned',B.reward)
      if(!settled&&route==='paved')respond(s,route,tx)
      if(route==='god'&&w.id.includes('回礼'))add(s.axes,'guard',B.answerGuard)
      const msg=(by==='god'?'守护神':by)+'回应了'+p.name+'的心愿 · '+w.text
      remember(s,p,msg,tx)
      s.event('heart',msg,s.t,tx)
      s.emit(p,'heart','+'+B.reward,!!p.story)
    }
  }
}
