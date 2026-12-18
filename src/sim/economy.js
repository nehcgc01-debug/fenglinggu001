import {lendHand,strained,pairId} from '../story/hearth.js'
import { noteTask } from '../story/intentions.js'
import { workSite } from './sites.js'
import { storyWork } from '../story/engine.js'
import { winter } from './seasons.js'
import { B } from '../content/balance.js'
import { fulfill } from './wishes.js'
import { bond } from './villagers.js'
import { dist,floor, labels, pictures } from '../sim/grid.js'
export function finish(sim,p){
    if(p.worksite)workSite(sim,p)
    if(sim.mode==='story')storyWork(sim,p)
    const o=sim.byId.get(p.target),s=sim.store;
    const friendly=(q,n)=>{
      if(p.story&&q?.story&&strained(sim,pairId(p.name,q.name)))return
      bond(sim,p,q,n)
    }
    const earn=(key,count)=>{
      s[key]+=count;
      lendHand(sim,p)
      if(sim.mode==='story')noteTask(sim,p,key)
      if(key==='food')fulfill(sim,'food',p.name);
      sim.emit(p,pictures[key],'+'+count);
      if(sim.t-(sim.log[0]?.t??0)>9)sim.event(pictures[key],p.name+'带回了 '+count+' 份'+labels[key]);
    };
    if(['chop','mine'].includes(p.job)&&o&&o.growth>=B.ready){
      earn(p.job==='mine'?'stone':'wood',B.harvest[p.job]);
      if(--o.stock===0){o.growth=0;o.stock=o.k==='rock'?9:6;sim.index();}
    }
    if((p.job==='pick'||p.job==='reap')&&o&&o.growth>=B.ready){
      const mill=p.job==='reap'&&sim.list('mill').some(m=>dist(o,m)<=B.millRadius&&sim.route(p,m))
      if(mill)lendHand(sim,p)
      if(mill)p.wheat=B.harvest.reap
      else earn('food',B.harvest[p.job])
      o.growth=.02;sim.growing.add(o);
    }
    if(p.job==='grind'&&o&&p.wheat){
      const n=p.wheat*2
      noteTask(sim,p,'grind');fulfill(sim,'grind',p.name)
      s.flour+=n;earn('food',n);sim.emit(o,'flour','+'+n);p.wheat=0
    }
    if(p.job==='pack'&&s.food>=B.pack&&s.reserve<sim.people.length*B.reserveCap&&s.wood>=B.crateWood&&s.stone>=B.crateStone){
      lendHand(sim,p);noteTask(sim,p,'pack');fulfill(sim,'pack',p.name)
      s.food-=B.pack;s.reserve+=B.pack;s.wood-=B.crateWood;s.stone-=B.crateStone
      sim.emit(p,'apple','入仓')
    }
    if(p.job==='repair'&&o&&s.wood>=B.repairWood&&s.stone>=B.repairStone){
      lendHand(sim,p);noteTask(sim,p,'repair');fulfill(sim,'repair',p.name)
      s.wood-=B.repairWood;s.stone-=B.repairStone;o.fixed=sim.t;sim.emit(p,'home0','')
    }
    if(p.job==='gather'&&o){
      noteTask(sim,p,'gather');fulfill(sim,'gather',p.name)
      p.mood=Math.min(100,p.mood+B.gatherMood);p.fireAfter=sim.t+B.gatherEvery
      for(const q of sim.people)if(dist(q,o)<48)friendly(q,B.fireBond)
      sim.emit(p,'heart','')
    }
    if(p.job==='tend'&&!winter(sim)&&o){lendHand(sim,p);noteTask(sim,p,'tend');if(sim.mode==='story')fulfill(sim,'rain',p.name,null,p);fulfill(sim,'tend',p.name);o.growth=Math.min(1,o.growth+B.tend);sim.emit(o,'water','');}
    if(p.job==='sleep')p.energy=p.cold?Math.min(100,p.energy+B.coldRecovery):100;
    if(p.job==='chat'){friendly(sim.people.find(q=>q.id===p.target),4);p.energy=Math.min(100,p.energy+12);sim.emit(p,'heart','');}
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
