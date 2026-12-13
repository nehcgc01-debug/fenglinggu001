import { B } from '../content/balance.js'
import { fulfill } from './wishes.js'
import { bond } from './villagers.js'
import { floor, labels, pictures } from '../sim/grid.js'
export function finish(sim,p){
    const o=sim.byId.get(p.target),s=sim.store;
    const earn=(key,count)=>{
      s[key]+=count;
      if(key==='food')fulfill(sim,'food',p.name);
      sim.emit(p,pictures[key],'+'+count);
      if(sim.t-(sim.log[0]?.t??0)>9)sim.event(pictures[key],p.name+'带回了 '+count+' 份'+labels[key]);
    };
    if(['chop','mine'].includes(p.job)&&o&&o.growth>=.85){
      earn(p.job==='mine'?'stone':'wood',B.harvest[p.job]);
      if(--o.stock===0){o.growth=0;o.stock=o.k==='rock'?9:6;sim.index();}
    }
    if((p.job==='pick'||p.job==='reap')&&o&&o.growth>=.85){
      earn('food',B.harvest[p.job]);o.growth=.02;sim.growing.add(o);
    }
    if(p.job==='tend'&&o){o.growth=Math.min(1,o.growth+B.tend);sim.emit(o,'water','');}
    if(p.job==='sleep')p.energy=100;
    if(p.job==='chat'){bond(sim,p,sim.people.find(q=>q.id===p.target),4);p.energy=Math.min(100,p.energy+12);sim.emit(p,'heart','');}
    if(p.job==='eat'&&s.food>0){p.food=100;s.food--;sim.emit(p,'heart','');}
    if(p.site&&sim.valid(p.site.k,p.site.x,p.site.y,p)){
      if(p.job==='build'&&s.wood>=B.houseWood&&s.stone>=B.houseStone){
        s.wood-=B.houseWood;s.stone-=B.houseStone;sim.add('home',p.site.x,p.site.y,floor(sim.random()*3)).builder=p.name;
        fulfill(sim,'home',p.name);
        sim.cooldown=B.houseWait;sim.event('home0',p.name+'建好了一间小木屋');sim.emit(p.site,'home0','+1');sim.replan();
      }else if(p.job==='plant'){
        sim.add('tree',p.site.x,p.site.y).growth=.08;sim.replan();
      }
    }
    sim.cancel(p);p.wait=.7+sim.random()*1.8;
  }
