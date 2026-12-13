import { floor, labels, pictures } from '../sim/grid.js'
export function finish(sim,p){
    const o=sim.byId.get(p.target),s=sim.store;
    const earn=(key,count)=>{
      s[key]+=count;
      sim.emit(p,pictures[key],'+'+count);
      if(sim.t-sim.log[0].t>9)sim.event(pictures[key],p.name+'带回了 '+count+' 份'+labels[key]);
    };
    if(['chop','mine'].includes(p.job)&&o&&o.growth>=.85){
      earn(p.job==='mine'?'stone':'wood',p.job==='mine'?2:3);
      if(--o.stock===0){o.growth=0;o.stock=o.k==='rock'?9:6;sim.index();}
    }
    if((p.job==='pick'||p.job==='reap')&&o&&o.growth>=.85){
      earn('food',o.k==='wheat'?4:2);o.growth=.02;
    }
    if(p.job==='tend'&&o){o.growth=Math.min(1,o.growth+.37);sim.emit(o,'water','');}
    if(p.job==='sleep')p.energy=100;
    if(p.job==='chat'){p.energy=Math.min(100,p.energy+12);sim.emit(p,'heart','');}
    if(p.job==='eat'&&s.food>0){p.food=100;s.food--;sim.emit(p,'heart','');}
    if(p.site&&sim.valid(p.site.k,p.site.x,p.site.y,p)){
      if(p.job==='build'&&s.wood>=18&&s.stone>=8){
        s.wood-=18;s.stone-=8;sim.add('home',p.site.x,p.site.y,floor(sim.random()*3));
        sim.cooldown=72;sim.event('home0',p.name+'建好了一间小木屋');sim.emit(p.site,'home0','+1');sim.replan();
      }else if(p.job==='plant'){
        sim.add('tree',p.site.x,p.site.y).growth=.08;sim.replan();
      }
    }
    sim.cancel(p);p.wait=.7+sim.random()*1.8;
  }
