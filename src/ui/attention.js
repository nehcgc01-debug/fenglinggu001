import {exchange} from '../story/hearth.js'
import { day } from '../sim/grid.js'
import { moments } from '../content/moments.js'
import { B } from '../content/balance.js'

// Keep a single row if the day's suggestion is already a visible wish.
export function attention(s){
  if(s.mode!=='story'||s.result)return []
  const card=s.days.at(-1)
  const items=card?.day===day(s.t)?card.items.filter(o=>!o.done&&!o.skipped):[]
  const rows=s.people.filter(p=>p.story).flatMap(p=>p.wishes.map(w=>({
    id:p.id,who:p.name,icon:w.icon,text:w.text,wish:w.id,t:w.t,
    daily:items.some(o=>o.who===p.name&&o.wish===w.id)
  })))
  for(const item of items){
    if(item.wish&&rows.some(r=>r.who===item.who&&r.wish===item.wish))continue
    const p=s.people.find(p=>p.name===item.who)
    if(p)rows.push({id:p.id,who:item.who,icon:'sprout',text:item.text,daily:true})
  }
  return rows
}
export function drawNeeds(el,rows,icon){
  el.hidden=!rows.length
  const signature=rows.map(o=>o.id+o.text+o.daily).join('|')
  if(el.signature===signature)return
  el.signature=signature
  el.innerHTML='<button class="needHead">需要你 <small>'+rows.length+'</small></button>'+
    rows.map(o=>'<button data-find="'+o.who+'" title="'+o.text+'">'+icon(o.icon)+'<b>'+o.who+'</b><span>'+o.text+'</span></button>').join('')
}
export function routine(speed,selected,id){
  return speed<5&&(speed<=2||selected&&selected.id===id)
}
export function activeMoment(s){
  const fireside=s.hearth?.visits.at(-1)
  if(fireside&&s.t-fireside.t<B.exchange)return fireside
  const last=s.moments.at(-1)
  return last&&s.t-last.t<B.exchange?exchange(s,moments[last.id]):null
}
export function bubble(s,p,rows,speed,selected){
  if(p===selected||activeMoment(s)?.pair.includes(p.name))return
  const urgent=rows.find(r=>r.id===p.id)
  const w=urgent??p.wishes[0]
  if(!urgent&&(!routine(speed,selected,p.id)||!w&&p.thought<=0))return
  return {x:Math.round(p.x),y:Math.round(p.y-(p.story?66:urgent?49:43)),
    urgent:!!urgent,icon:w?.icon??p.idea,text:w?.text,actor:p}
}
export function drawParticles(c,particles,speed,selected,drawImg,clamp){
  for(const p of particles){
    if(!routine(speed,selected,p.id)&&!p.notice)continue
    c.globalAlpha=clamp(1.65-p.age,0,1);drawImg(p.img,p.x,p.y-p.age*9,12,12)
    if(p.label){
      c.font='bold 9px monospace';c.lineWidth=2;c.strokeStyle='#3c2720'
      c.strokeText(p.label,p.x+8,p.y-p.age*9-3);c.fillStyle='#ffed85';c.fillText(p.label,p.x+8,p.y-p.age*9-3)
    }
  }
  c.globalAlpha=1
}
