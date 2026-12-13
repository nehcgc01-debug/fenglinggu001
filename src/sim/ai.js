import { dist, jobs, isTree } from '../sim/grid.js'
export function choose(sim,p){
    const r=sim.random,S=sim.store,N=sim.people.length,options=[];
    const priority=p.priority==='all'?sim.goal:p.priority;
    const night=sim.t%480>398||sim.t%480<105;
    const reserved=new Set(sim.people.map(a=>a.target));
    const suggest=(job,b,score,reason,kind='',time=5)=>{
      if(!b)return;
      if(kind&&kind===priority){score+=115;reason=p.priority==='all'?'响应村庄的共同目标':'按你的安排优先工作';}
      options.push({job,b,score:score-dist(p,b)*.22+r()*16,reason,time});
    };
    if(p.food<57&&S.food>0)suggest('eat',p,p.food<32?360:112,'饿了，从背包里拿点食物','',3);
    if(p.energy<35||night&&p.energy<83){
      const score=p.energy<20?350:night?245:106;
      for(const o of sim.list('home'))suggest('sleep',o,score,night?'天黑了，回家睡一觉':'累了，回小屋休息','',10);
      suggest('sleep',p,score-47,'找个空地歇歇脚','',14);
    }
    const foodNeed=S.food<2*N?116:S.food<6*N?60:13;
    const critical=p.food<32&&S.food===0?300:0;
    for(const o of sim.objects){
      if(reserved.has(o.id)||Math.abs(o.x-p.x)>385||Math.abs(o.y-p.y)>330)continue;
      const ready=o.growth>=.85;
      if((o.k==='wheat'||o.k==='bush')&&(S.food<8*N||priority==='food')){
        if(ready)suggest(o.k==='wheat'?'reap':'pick',o,foodNeed+critical+(p.v%4===0?23:0),S.food<2*N?'村里的食物不够了':'趁作物成熟，补充粮仓','food',5);
        else if(o.k==='wheat'&&o.growth<.6)suggest('tend',o,foodNeed*.64+18,'给麦苗浇水，让它快些长大','food',6);
      }
      if(isTree(o.k)&&ready&&(S.wood<80||priority==='wood'))suggest('chop',o,(S.wood<30?67:S.wood<60?38:5)+(p.v%4===1?21:0),'储备木材，用来盖新房','wood',8);
      if(o.k==='rock'&&ready&&(S.stone<48||priority==='stone'))suggest('mine',o,(S.stone<16?61:S.stone<35?36:4)+(p.v%4===2?24:0),'村庄需要石料修建地基','stone',8);
    }
    if((sim.capacity()<=N+1||priority==='build')&&S.wood>=18&&S.stone>=8&&sim.cooldown<=0&&!sim.people.some(q=>q.job==='build')){
      suggest('build',sim.newSite('home',p),93,'用 18 木材和 8 石料扩建村庄','build',15);
    }else if(priority==='build'){
      for(const o of options)if((S.wood<18&&o.job==='chop')||(S.stone<8&&o.job==='mine')){o.score+=99;o.reason='为新房准备材料';}
    }
    if(r()<.12&&sim.list('tree').length<390&&sim.list('tree').length+sim.list('pine').length<660)suggest('plant',sim.newSite('tree',p),50,'补种树木，留给以后的村民','wood',5);
    const other=sim.people.filter(q=>q!==p&&dist(q,p)<90).sort((a,b)=>dist(p,a)-dist(p,b))[0];
    if(other&&r()<.46)suggest('chat',other,47,'去和'+other.name+'聊聊近况','',5);
    options.push({job:'walk',score:20+r()*21,reason:'附近不忙，四处转转'});
    options.sort((a,b)=>b.score-a.score);
    for(const o of options){
      if(o.job==='walk'){sim.wander(p,62);}
      else{
        const path=o.b===p?[]:sim.route(p,o.b);
        if(!path||path.length>50)continue;
        p.path=path;p.wait=o.time;
        if(o.b!==p){
          if(o.b.id)p.target=o.b.id;else p.site=o.b;
        }
      }
      p.job=o.job;p.reason=o.reason;
      if(!p.thought&&p.job!=='walk'&&r()<.7&&sim.people.filter(q=>q.thought>0).length<2){
        p.thought=4;p.idea=jobs[p.job][1];
      }
      break;
    }
  }
