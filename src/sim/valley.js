import {createTown,settleTown} from './town.js'
import { publish,morningWeather,closeDay } from '../story/intentions.js'
import { startStory,tickStory,sandboxStory } from '../story/engine.js'
import { fog } from '../story/query.js'
import { arrival,crop,dawn,feel,livestock,winter } from './seasons.js'
import { B } from '../content/balance.js'
import { initPerson } from './villagers.js'
import { ask } from './wishes.js'
import { restore,snapshot } from './save.js'
import { Commands } from './commands.js'
import { W, H, MX, MY, floor, round, clamp, cell, X, Y, names, isAnimal, isTree, radius, widthInTiles } from '../sim/grid.js'
import { rng } from '../sim/rng.js'
import { finish } from './economy.js'
import { choose,scoreOptions } from './ai.js'
import { route } from './path.js'
export class Valley {
  constructor(seed=571,data=null,mode='sandbox') {
    this.emit=()=>{}; this.changed=()=>{};
    this.seed=seed;this.next=1;this.t=B.start;this.rain=0;this.people=[];this.objects=[];this.animals=[];this.log=[];
    this.store={food:35,wood:24,stone:12};this.goal='all';this.cooldown=0;this.arrival=0;
    this.ground=Array(W*H).fill('grass');this.edits={};
    this.hearth={votes:[],favours:[],knots:[],visits:[],pending:null,shifts:{},total:{food:0,wood:0,wool:0,reserve:0,stone:0,faith:0}}
    this.inn={trips:[],plans:[]}
    this.letters=[];this.guideStep=0;this.guidedAt=null;this.beats=[];this.outing=null;this.moments=[];this.days=[];this.weather=null;this.firstAction=null;this.assists=[];this.sites=[];this.builds=[];this.dry=false;this.lastWater=this.t
    this.fragments=[];this.fired={};this.scenes=[];this.bridgeBy=null;this.result=null
    this.mode=mode;this.settings={free:false,survival:false};
    this.interventions=[];this.fulfilled=[];this.axes={guard:0,release:0};
    this.faith=B.faith;this.earned=0;this.remainder=0;this.decisions=0;
    this.choices=new Map();this.onChoose=()=>{};this.commands=new Commands(this);
    this.redraw=()=>{};
    this.random=rng(seed+floor(this.t));
    this.roads=[
      [[-760,-90],[-538,-60],[-414,32],[-320,54],[-263,8],[-152,8],[-81,19],[-37,7],[6,7],[65,20],[94,16],[106,-17],[143,-23],[197,-31],[254,-10],[270,81],[361,199],[482,259],[730,180]],
      [[-86,18],[-79,-12],[-98,-37]],[[-38,10],[-15,-34],[-20,-73],[-5,-124],[56,-196],[49,-270],[126,-407]],
      [[-37,10],[-38,56],[-70,97],[-119,127],[-99,193],[-20,298],[85,321],[140,520]],
      [[65,20],[45,56],[62,100],[101,123],[190,128],[269,81]],
      [[-16,-37],[35,-15],[73,-48]],
      [[-294,33],[-330,-38],[-307,-112],[-326,-196],[-470,-273]]
    ];
    this.segments=[];
    for(const path of this.roads)for(let n=1;n<path.length;n++){
      const [x,y]=path[n-1],[u,v]=path[n];
      this.segments.push([x,y,u-x,v-y,1/((u-x)**2+(v-y)**2)]);
    }
    if(!data)this.populate();
    restore(this,data);
    this.town??=createTown(this)
    if(!data&&this.mode==='story')startStory(this)
    this.departures??=0
    for(const k of ['eggs','wool','reserve','flour'])this.store[k]??=0
    this.index();
    if(this.mode==='story'&&!this.weather){morningWeather(this);publish(this)}
  }
  river(y){return -208+46*Math.sin(y/52)+20*Math.sin(y/103)+8*Math.sin(y/25);}
  elevation(x,y){
    const river=Math.abs(x-this.river(y))-34-6*Math.cos(y/29);
    return Math.min(river,
      Math.hypot((x-347)*.89,(y-169)*1.17)-90,
      Math.hypot((x-416)*.83,y+299)-124,
      Math.hypot(x+496,(y-303)*.75)-90,
      Math.hypot((x-60)*.7,y+515)-99,
      Math.hypot((x-318)*.75,y-527)-71);
  }
  road(x,y){
    let d=1e6;
    for(const [u,v,dx,dy,n] of this.segments){
      if(x<Math.min(u,u+dx)-32||x>Math.max(u,u+dx)+32||y<Math.min(v,v+dy)-32||y>Math.max(v,v+dy)+32)continue;
      const t=clamp(((x-u)*dx+(y-v)*dy)*n,0,1);
      d=Math.min(d,(x-u-t*dx)**2+(y-v-t*dy)**2);
    }
    return Math.min(Math.sqrt(d)-8,Math.hypot(x*.9,y-6)-27);
  }
  add(k,x,y,variant=0){
    const o={k,x,y,id:this.next++,v:variant,growth:1};
    if(isTree(k)||k==='rock')o.stock=k==='rock'?9:6;
    if(k==='person'){
      let i=this.people.length;
      while(this.people.some(p=>p.name===names[i%names.length]+(i>=names.length?floor(i/names.length)+1:'')))i++;
      Object.assign(o,{name:names[i%names.length]+(i>=names.length?floor(i/names.length)+1:''),v:i%8,energy:70+this.random()*29,food:55+this.random()*40,job:null,priority:'all',path:[],wait:.5+this.random()*2,move:0,face:1,thought:0});
      initPerson(this,o);this.people.push(o);
    }else if(isAnimal(k)){
      Object.assign(o,{wait:this.random()*5,move:0,face:1,path:[]});
      this.animals.push(o);
    }else this.objects.push(o);
    return o;
  }
  original(i){
    const x=X(i),y=Y(i),e=this.elevation(x,y);
    if(y===8&&x>=-264&&x<=-152)return this.mode==='story'?'broken':'bridge';
    return e<0?'water':e<7?'sand':this.road(x,y)<0?'road':'grass';
  }
  populate(){
    const r=this.random;
    for(let i=0;i<W*H;i++)this.ground[i]=this.original(i);

    const put=(...args)=>this.add(...args);
    put('home',-95,-33,0);put('home',-20,-69,1);put('home',64,97,0);
    put('mill',150,-26);put('camp',0,11);
    for(let i=0;i<6;i++)for(let j=0;j<4;j++){
      const o=put('wheat',120+i*16,8+j*16);
      o.growth=i>=4?.48+r()*.33:.87+r()*.13;
    }
    for(let i=0;i<8;i++){
      if(i!==3)put('fence',104+i*16,72);
      put('fence',104+i*16,-8);
    }
    for(let j=0;j<4;j++)for(let x of [104,216])if(j!==1||x!==104)put('fence',x,8+j*16,1);
    for(const [x,y,n] of [[-120,-158,5],[95,-117,4],[-95,108,4],[221,-63,3],[-365,110,4],[-382,-81,5]]){
      for(let a=0;a<n;a++)put('fence',x+a*16,y);
    }
    // The open village square is surrounded by pockets of woodland and wildflowers.
    const placed=[
      ['tree',-143,-39,4],['tree',-125,-87,0],['pine',-78,-92,1],['tree',-53,-80,1],
      ['tree',26,-65,2],['tree',62,-58,0],['bush',81,-37,0],['rock',97,-75,0],
      ['tree',-118,63,0],['bush',-141,72,0],['rock',-94,73,2],['tree',-61,125,1],
      ['tree',14,81,3],['bush',30,98,0],['tree',104,112,0],['bush',134,109,0],
      ['pine',-296,3,0],['rock',-315,-26,1],['bush',-285,74,0],['tree',-274,80,1],
      ['rock',-59,-23,0],['bush',-121,-18,0],['tree',230,24,3],['rock',240,44,0],
      ['tree',212,-77,0],['pine',188,-101,1],['bush',190,-58,0],['rock',-58,58,1],
      ['bush',-17,57,0],['bush',35,-36,0],['tree',-120,147,2]
    ];
    for(const a of placed)if(this.elevation(a[1],a[2])>5)put(...a);
    for(let j=0;j<9600;j++){
      const x=round((r()*2-1)*(MX-10)),y=round((r()*2-1)*(MY-12));
      if(x>-160&&x<235&&y>-120&&y<137||this.elevation(x,y)<12||this.road(x,y)<10)continue;
      const noise=Math.sin(x/49+y/58)+Math.cos(y/21-x/86)+Math.sin(y/72+x/23);
      if(noise<-.45&&r()<.94)continue;
      const z=r(),k=z<.42?'tree':z<.67?'pine':z<.84?'bush':'rock',a=radius(k);
      if(this.objects.some(p=>(p.x-x)**2+(p.y-y)**2<(a+radius(p.k)+(noise>1?-3:noise>0?2:8))**2))continue;
      put(k,x,y,floor(r()*(k==='tree'?6:k==='bush'?5:3)));
    }
    for(const [x,y] of [[144,96],[-50,9],[42,-13],[-129,20],[-13,-32],[77,30],[-85,95],[-18,42]])put('person',x,y);
    this.people[1].thought=5;this.people[1].idea='wood';this.people[2].thought=6;this.people[2].idea='heart';
    for(const [x,y,k] of [[-80,42,0],[-59,34,0],[17,-41,0],[206,98,1],[175,107,1],[-305,66,2],[263,-72,2],[-109,-7,0],[-75,-13,0],[-347,31,1],[-323,51,1]]){
      put(['chicken','sheep','rabbit'][k],x,y);
    }
    for(let i=0;i<40;i++){
      const x=(r()-.5)*MX*2,y=(r()-.5)*MY*2;
      if(Math.abs(x)>340&&this.elevation(x,y)>20)put(r()<.5?'rabbit':'sheep',x,y);
    }
    this.event('sun','新的一天开始了',160);
    this.event('people','8 位村民在风铃谷安家',162);
    this.event('wheat3','东边的麦田成熟了');
  }
  event(icon,msg,time=this.t,tx){
    if(tx)return tx.unshift(this.log,{t:time,icon,msg},60);
    this.log.unshift({t:time,icon,msg});this.log.length=Math.min(this.log.length,60);
  }
  index(){
    this.block=new Uint8Array(W*H);
    this.bins=Array.from({length:12*10},()=>[])
    this.neighborhoods=new Map()
    this.growing=new Set();this.byId=new Map();this.byType={};
    for(let y=0;y<H;y++){
      const limit=this.mode==='story'?this.river(Y(y*W))-64-this.fragments.length*B.fogStep:-Infinity
      for(let i=y*W;i<(y+1)*W;i++)if(this.ground[i]==='water'||this.ground[i]==='broken'||X(i)<limit&&fog(this,i))this.block[i]=1
    }
    for(const o of this.objects){
      this.bins[floor((o.x+MX)/128)+floor((o.y+MY)/128)*12].push(o)
      if(o.growth<1)this.growing.add(o);
      this.byId.set(o.id,o);(this.byType[o.k]??=[]).push(o);
      if(['home','mill','camp','fence','tree','pine','rock'].includes(o.k)&&o.growth>.4){
        const n=widthInTiles(o.k),i=cell(o.x,o.y-(n||o.k==='fence'?0:3));
        for(let j=-n;j<=0;j++)for(let l=-n;l<=n;l++)this.block[i+j*W+l]=1;
      }
    }
  }
  nearby(p){
    const x=floor((p.x+MX)/128),y=floor((p.y+MY)/128),key=x+y*12
    if(!this.neighborhoods.has(key)){
      const nearby=[]
      for(let j=Math.max(0,y-3);j<=Math.min(9,y+3);j++)
        for(let i=Math.max(0,x-4);i<=Math.min(11,x+4);i++)nearby.push(...this.bins[j*12+i])
      this.neighborhoods.set(key,nearby)
    }
    return this.neighborhoods.get(key)
  }
  list(k){return this.byType[k]||[];}
  capacity(){return B.housing*this.list('home').length;}
  // Breadth-first routing reaches the closest accessible approach to the chosen object.
  route(a,b,near=true){ return route(this,a,b,near); }
  cancel(p){
    p.job=null;p.path=[];p.wait=0;p.move=0;p.target=null;p.site=null;p.thought=0;
  }
  replan(tx){
    this.index();
    for(const a of [...this.people,...this.animals]){
      if(this.block[cell(a.x,a.y)]&&!(this.mode==='story'&&a.k==='person')){
        let min=Infinity,best=-1;
        for(let i=0;i<W*H;i++)if(!this.block[i]){
          let d=(X(i)-a.x)**2+(Y(i)-a.y)**2;
          if(d<min){min=d;best=i;}
        }
        if(best>=0){tx?.actor(a);a.x=X(best);a.y=Y(best);this.cancel(a);}
      }
      if(a.path.some(i=>this.block[i])||a.target&&!this.byId.has(a.target)&&a.job!=='chat'||a.site&&this.block[cell(a.site.x,a.site.y)]){tx?.actor(a);this.cancel(a);}
    }
    this.changed();
  }
  valid(k,x,y,worker=null,ignore=null){
    if(this.sites.some(o=>o!==ignore&&Math.abs(o.x-x)<radius(k)+radius(o.kind)&&Math.abs(o.y-y)<radius(k)+radius(o.kind)))return false
    const size=widthInTiles(k),i=cell(x,y);
    if(Math.abs(x)>=MX-16*size||Math.abs(y)>=MY-16*size)return false;
    for(let j=-size;j<=0;j++)for(let t=-size;t<=size;t++){
      if(fog(this,i+t+j*W)||this.ground[i+t+j*W]==='broken'||this.ground[i+t+j*W]==='water'||this.ground[i+t+j*W]==='bridge'&&size)return false;
    }
    if(k==='person'||isAnimal(k))return !this.block[i];
    if(this.ground[i]==='bridge'||this.people.some(p=>p!==worker&&Math.abs(p.x-x)<radius(k)&&Math.abs(p.y-y)<radius(k)))return false;
    const d=radius(k);
    for(let j=Math.max(0,floor((y+MY-56)/128));j<=Math.min(9,floor((y+MY+56)/128));j++)
      for(let i=Math.max(0,floor((x+MX-56)/128));i<=Math.min(11,floor((x+MX+56)/128));i++)
        for(const o of this.bins[j*12+i])if(Math.abs(o.x-x)<radius(o.k)+d&&Math.abs(o.y-y)<(radius(o.k)+d)*.85)return false
    return true
  }
  newSite(k,p,r=this.random){
    const candidates=k==='home'?[[-72,88],[88,-40],[216,136],[-104,-152],[-328,8],[24,152]]:[];
    for(let n=0;n<70;n++)candidates.push([p.x+(r()-.5)*420,p.y+(r()-.5)*340]);
    for(const [x,y] of candidates){
      const i=cell(x,y),a=X(i),b=Y(i);
      if(this.ground[i]==='grass'&&this.road(a,b)>6&&this.valid(k,a,b))return {k,x:a,y:b};
    }
    return null;
  }
  wander(a,reach){
    for(let k=0;k<7;k++){
      const x=a.x+(this.random()-.5)*2*reach,y=a.y+(this.random()-.5)*reach*1.5;
      const i=cell(x,y);
      if(!this.block[i]){
        const path=route(this,a,{x,y},false,Math.floor(reach/6));
        if(path&&path.length<=reach/6){a.path=path;break;}
      }
    }
    a.wait=3+this.random()*6;
  }
  scoreOptions(p){ return scoreOptions(this,p); }
  choose(p){ return choose(this,p); }
  finish(p){ return finish(this,p); }
  advance(dt){
    if(this.result||this.scenes.length)return
    this.remainder+=dt;
    while(this.remainder+1e-10>=B.step){
      this.remainder=Math.max(0,this.remainder-B.step);
      this.step(B.step);
      if(this.scenes.length||this.result){this.remainder=0;break}
    }
  }
  step(dt){
    this.t+=dt;this.cooldown-=dt;this.rain=Math.max(0,this.rain-dt);this.arrival+=dt;
    // The last instant belongs to the ending, before the next day's heating bill.
    if(this.mode==='story'&&this.t>=B.day*(B.seasonDays*3+B.longWinter)){
      closeDay(this);tickStory(this)
      return
    }
    if(this.t%B.day<dt){
      if(this.mode==='story'){closeDay(this);morningWeather(this)}
      settleTown(this)
      dawn(this)
      if(this.mode==='sandbox')sandboxStory(this)
    }
    if(this.t%B.animalEvery<dt)livestock(this)
    if(this.t%B.feelEvery<dt)feel(this)
    if(this.mode==='story'){
      if(this.rain)this.lastWater=this.t
      this.dry=!winter(this)&&this.t-this.lastWater>=B.drought
    }
    if(this.t%B.wishInterval<dt)ask(this);
    for(const o of this.growing){
      if(o.growth>=1){this.growing.delete(o);continue;}
      if(winter(this)&&crop(o.k))continue
      const before=o.growth;
      o.growth=Math.min(1,o.growth+dt*(this.rain>0?B.rainBonus:1)/(B.growth[o.k]??B.growth.other));
      if(before<=.4&&o.growth>.4&&(isTree(o.k)||o.k==='rock'))this.replan();
    }
    for(const a of [...this.people,...this.animals]){
      const human=a.k==='person';
      if(human){
        a.food=Math.max(0,a.food-dt*B.hunger*(this.settings.survival?B.pressure:this.mode==='story'&&winter(this)?B.severity:1));a.energy=Math.max(0,a.energy-dt*(B.fatigue[+!!a.path.length]));
        a.thought=Math.max(0,a.thought-dt);
      }
      if(a.path.length){
        const i=a.path[0],dx=X(i)-a.x,dy=Y(i)-a.y,d=Math.hypot(dx,dy);
        const step=dt*(human?(a.energy<10||a.food<15?9:a.story&&a.name==='月白'?B.elderSpeed:B.speed):a.k==='rabbit'?22:9)*(this.ground[i]==='road'?B.road:1);
        a.move+=step;if(dx)a.face=dx<0?-1:1;a.back=dy<-1;
        if(d<=step){a.x=X(i);a.y=Y(i);a.path.shift();}
        else{a.x+=dx*step/d;a.y+=dy*step/d;}
      }else{
        a.wait-=dt;a.move=0;a.back=false;
        if(a.wait<=0){
          if(!human)this.wander(a,38);
          else if(!a.job)this.choose(a);
          else this.finish(a);
        }
      }
    }
    arrival(this)
    if(this.mode==='story'&&this.t%B.storyEvery<dt)tickStory(this)
  }
  snapshot(){return snapshot(this)}
}
