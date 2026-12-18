import { lesson } from '../../src/story/guide.js'
import { X,Y,cell } from '../../src/sim/grid.js'
import { season } from '../../src/sim/seasons.js'
import { impression } from '../../src/content/lines.js'
import { B } from '../../src/content/balance.js'
import { config } from './config.mjs'

// Only the runner touches the simulation. Return copies, never entity references.
export function visible(s){
  const v={
    hint:lesson(s)&&{...lesson(s)},
    intentions:(s.days.at(-1)?.items??[]).filter(o=>!o.done&&!o.skipped&&o.day===Math.floor(s.t/B.day)+1)
      .map(({who,kind,friend,text,day})=>({who,kind,friend,text,day})),
    t:s.t,season:season(s),rain:!!s.rain,faith:s.faith,bell:impression(s.axes),
    dry:s.dry===true,
    people:s.people.map(({id,name,x,y,job,wishes,priority})=>({id,name,x,y,job,priority,
      wishes:wishes.map(({kind,text,icon})=>({kind,text,icon}))})),
    store:{...s.store},
    crops:s.list('wheat').map(({x,y,growth})=>({cell:cell(x,y),growth})),
    bridge:s.ground.indexOf('broken'),
    sites:(s.sites??[]).map(({kind,cell})=>({kind,cell})),
    canUse:k=>s.faith>=B.cost[k]&&s.earned>=B.unlock[k],
    vacant:k=>{
      for(let r=1;r<config.searchRadius;r++)for(let x=-r;x<=r;x++)for(const y of [-r,r]){
        const i=cell(x*16,y*16)
        if(s.ground[i]==='grass'&&s.valid(k,X(i),Y(i)))return i
      }
    }
  }
  return new Proxy(v,{get(o,k){
    if(!Object.hasOwn(o,k))throw Error('非公开字段 '+String(k))
    return o[k]
  }})
}
