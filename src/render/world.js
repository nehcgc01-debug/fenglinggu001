import {drawStreet} from '../art/town.js'
import {drawStalls} from '../art/hearth.js'
import {drawInn} from '../art/inn.js'
import {unlocked,nextBuild} from '../story/inn.js'
import { activeMoment,attention,bubble,drawParticles } from '../ui/attention.js'
import { fog } from '../story/query.js'
import { winter,seasonIndex } from '../sim/seasons.js'
import { B } from '../content/balance.js'
import { MX, MY, floor, round, clamp, cell, X, Y, pictures, isAnimal, isTree, radius, widthInTiles } from '../sim/grid.js'
import { Art } from '../art/sprites.js'
import { hash2 } from './ground.js'
import { minimap } from './minimap.js'
import { glow,landmarks,wind } from './fx.js'
export function spriteOf(o){
  if(o.k==='person'){
    const frame=o.move?1+floor(o.move/3.5)%2:0;
    return (o.story?'lead'+o.name:'person'+o.v)+frame+(o.back?1:0);
  }
  if(o.k==='wheat')return 'wheat'+Math.min(3,floor(o.growth*3.55));
  if(o.k==='bush'&&o.growth<.85)return 'bush1';
  if(isAnimal(o.k))return o.k+(o.move?floor(o.move/3)%2:0);
  if(['mill','camp','fence'].includes(o.k))return o.k;
  return o.k+o.v;
}
// Each shadow has a small, finite set of pixel silhouettes. Rasterise each once.
const shadows=new Map()
function shadow(c,o){
  const {k,x,y}=o
  if(k==='wheat')return
  const w=isTree(k)?round((k==='tree'?22:16)*(.4+.6*o.growth)):0
  const key=w?'tree'+w:k
  let img=shadows.get(key)
  if(!img){
    img=document.createElement('canvas')
    img.width=88;img.height=40
    const g=img.getContext('2d'),r=radius(k)
    g.translate(40,25)
    function oval(cx,cy,rx,ry,color){
      g.fillStyle=color
      for(let j=-ry;j<=ry;j++){
        const dx=round(Math.sqrt(1-j*j/(ry+.4)**2)*rx)
        g.fillRect(cx-dx,cy+j,dx*2+1,1)
      }
    }
    if(w){
      oval(9,-2,w,round(w/2),'#244e384a')
      oval(3,-1,10,4,'#23472c4d')
    }else if(widthInTiles(k)){
      oval(6,-3,r+6,9,'#31512e59')
      g.fillStyle='#40573144';g.fillRect(-r+5,-24,2*r+9,21)
    }else oval(2,-1,r+(k==='person'?3:2),round(r*.48),'#263d295e')
    shadows.set(key,img)
  }
  c.drawImage(img,round(x)-40,round(y)-25)
}
export function drawWorld({meetingView,previous,c,mc,sim,ground,cx,cy,vw,vh,selected,speed=1,showThoughts,particles,mouse,dragging,tool,mode,brush,paintable,panelOpen}){
function drawImg(id,x,y,w,h,flip=false){
  const img=Art[id];if(!img)return;
  w=round(w||img.width);h=round(h||img.height);
  if(flip){c.save();c.translate(round(x),0);c.scale(-1,1);x=0;}
  c.drawImage(img,round(x-w/2),round(y-h),w,h);
  if(flip)c.restore();
}
function box(x,y,w,h,color){
  c.fillStyle=color;c.fillRect(round(x),round(y),round(w),round(h));
}
function blob(x,y,w,h,color){
  for(let j=-h;j<=h;j++){
    const size=round(Math.sqrt(1-j*j/(h+.4)**2)*w);
    box(x-size,y+j,size*2+1,1,color);
  }
}
function drawObject(o,t){
  const {x,y,k}=o,img=spriteOf(o);
  let w=Art[img].width,h=Art[img].height,d=2;
  if(isTree(k)||k==='rock'){
    const s=.34+.66*Math.min(1,o.growth*1.3);
    w*=s;h*=s;
  }
  if(k==='person'){
    d=0;
    if(!o.move&&['chop','mine','tend','reap','build'].includes(o.job))d+=Math.sin(t*7+o.id)>0?1:0;
    if(o.job==='sleep'&&!o.move){box(x+2,y-27,4,1,'white');box(x+3,y-26,2,1,'white');box(x+2,y-25,4,1,'white');}
  }
  if(k==='rabbit'&&o.move)d-=Math.abs(Math.sin(o.move/4))*5;
  if(k==='fence'&&o.v){c.drawImage(Art.fence,6,0,8,17,round(x)-4,round(y)-15,8,17);return;}
  drawImg(img,x,y+d,w,h,o.face===-1);
  if(o.wheat)drawImg('wheat3',x-6,y-9,9,13);
  if(k==='mill'){
    c.save();c.translate(x,y-58);
    c.rotate(t*.45+.54);
    for(let a=0;a<4;a++){c.drawImage(Art.vane,-3,-42);c.rotate(Math.PI/2);}
    c.restore();blob(x,y-58,6,6,'#442829');blob(x,y-59,4,4,'#a8582c');blob(x-1,y-60,2,2,'#ffcd69');
  }
  if(k==='camp'){
    drawImg('fire'+(floor(t*7)%4),x,y-6);
    for(let j=0;j<6;j++){
      const a=(j*4+t*11)%23;
      box(x+Math.sin(j*7+a*.3)*6,y-24-a,1,1,j%2?'#ffdd55':'#ff992b');
    }
  }
  if(k==='home'){
    for(let a=0;a<4;a++){
      const f=(t*.23+a*.25+o.id*.2)%1;
      blob(x+17+f*13+Math.sin(f*7)*3,y-59-f*34,round(2+f*4),round(2+f*3),'rgba(255,246,222,'+(.57-f*.56)+')');
    }
  }
}
function thought(m,t){
  const x=m.x,y=m.y+round(Math.sin(t*1.8+m.actor.id))
  if(m.urgent){
    const pulse=round(1+Math.sin(t*1.4+m.actor.id))
    box(x-13-pulse,y-pulse,27+pulse*2,19+pulse*2,'#ffdb6f66')
    box(x-12,y,25,18,'#472920');box(x-14,y+3,29,12,'#472920')
    box(x-11,y+1,23,16,'#ffdb71');box(x-13,y+4,27,10,'#ffdb71')
    box(x-10,y+2,21,13,'#fffad9');box(x-2,y+18,5,2,'#472920');box(x-1,y+17,3,2,'#ffdb71')
    drawImg(m.icon,x,y+15,15,13)
    return
  }
  box(x-8,y,17,15,'#452e29');box(x-10,y+2,21,11,'#452e29');box(x-1,y+15,5,2,'#452e29');box(x,y+17,2,2,'#452e29');
  box(x-7,y+1,15,13,'#fffbdc');box(x-9,y+3,19,9,'#fffbdc');box(x,y+14,3,2,'#fffbdc');
  drawImg(m.icon,x,y+13,12,11);
}
function ring(x,y,w,h,col){
  for(let i of [-1,1])for(let j of [-1,1]){
    box(x+i*w+(i===1?-5:0),y+j*h,6,2,col);box(x+i*w,y+j*h+(j===1?-5:0),2,7,col);
  }
}
  const l=round(cx-vw/2),u=round(cy-vh/2),t=sim.t-B.start+sim.remainder;
  c.setTransform(1,0,0,1,-l,-u);
  c.drawImage(ground.base,-MX,-MY);c.drawImage(ground.detail,-MX,-MY);
  for(const [x,y,q] of ground.water){
    if(x<l||x>l+vw||y<u||y>u+vh||sim.edits[cell(x,y)]&&sim.ground[cell(x,y)]!=='water')continue;
    const b=Math.sin(t*1.9+q*5),v=x+Math.sin(t+q)*3;
    if(b>.23)box(v,y,2+5*b,1,b>.95?'#dbffff':'#6aebde');
    if(b>.985)box(v+3,y-1,1,3,'#fffddd');
  }
  for(const i of ground.touchedWater){
    const x=X(i),y=Y(i);
    if(x<l||x>l+vw||y<u||y>u+vh)continue;
    const b=Math.sin(t*1.8+i*7);
    if(b>0)box(x+Math.sin(t+i)*2,y,2+3*b,1,b>.98?'#c6fffb':'#59deda');
  }
  ground.bridges(c);
  drawStreet(c,sim)
  if(sim.mode==='story')drawInn(c,sim,nextBuild(sim)||unlocked(sim)>sim.inn.trips.length)
  if(sim.hearth.votes.length)drawStalls(c,sim)
  // Interpolate walking sprites only. Hit tests return the original entity.
  const actors=[...sim.animals,...sim.people].map(a=>{
    const prev=previous.get(a.id),f=sim.remainder/B.step
    if(!prev||!a.move||Math.abs(a.x-prev.x)+Math.abs(a.y-prev.y)>8)return a
    return {...a,x:prev.x+(a.x-prev.x)*f,y:prev.y+(a.y-prev.y)*f,move:prev.move+(a.move-prev.move)*f,entity:a}
  })
  const onScreen=o=>o.x>l-48&&o.x<l+vw+48&&o.y>u-16&&o.y<u+vh+111
  const visible=sim.objects.filter(onScreen)
  for(const a of actors)if(onScreen(a))visible.push(a)
  visible.sort((a,b)=>a.y-b.y||a.id-b.id);
  for(const o of visible)shadow(c,o);
  if(selected?.path?.length){
    for(const i of selected.path)blob(X(i),Y(i),2,2,'#fff1a5');
  }
  for(const o of visible){
    const tall=isTree(o.k)||widthInTiles(o.k);
    if(tall){
      const height=Art[spriteOf(o)].height-7,half=isTree(o.k)?18:24
      for(const p of sim.people)if(p.y<o.y&&o.y-p.y<height&&Math.abs(o.x-p.x)<half){c.globalAlpha=.53;break}
    }
    drawObject(o,t);c.globalAlpha=1;
  }
  landmarks(c,sim,Art,l,u,vw,vh,t)
  for(const site of sim.sites){
    const x=site.west?-208:site.x,y=site.y,w=site.west?126:widthInTiles(site.kind)?46:18
    c.save();c.globalAlpha=.6;drawImg(pictures[site.kind],x,y)
    c.strokeStyle='#e1ffff';c.setLineDash([3,2]);c.lineWidth=1
    c.strokeRect(x-w/2,y-16,w,22);c.restore()
    box(x-35,y-31,70,13,'#193a42df');c.fillStyle='#dcffff';c.font='9px sans-serif'
    c.fillText('木'+site.wood+'/'+site.need.wood+' 石'+site.stone+'/'+site.need.stone,x-32,y-21)
  }
  if(sim.dry||sim.days.at(-1)?.items.some(o=>o.guide&&o.kind==='rain'&&!o.done&&!o.skipped&&sim.t<B.day)){
    box(121,0,76,14,'#673e27be');c.fillStyle='#fff6c0';c.font='10px sans-serif';c.fillText('麦田盼雨',138,11)
  }
  if(winter(sim)){
    box(l,u,vw,vh,'#e2f6ff52')
    for(let n=0;n<100;n++){
      const x=l+(hash2(n,4)*vw+t*4)%vw+Math.sin(t+n)*3
      const y=u+(hash2(n,2)*vh+t*(9+n%8))%vh
      box(x,y,1+n%2,1+n%2,'#fffefacd')
    }
  }else if(seasonIndex(sim)===2)box(l,u,vw,vh,'#ff982525')
  const hour=(sim.t/20)%24,dark=clamp(Math.max((hour-17)/3.5,(7.2-hour)/2.5),0,1);
  if(dark>0){
    if(hour>=17)box(l,u,vw,vh,'rgba(255,128,25,'+Math.sin(dark*Math.PI)*.26+')');
    box(l,u,vw,vh,'rgba(23,23,75,'+dark*.58+')');
    for(const o of visible)if(o.k==='home'||o.k==='mill')glow(c,o.x+12,o.y-15,56,dark*.6);
  }
  for(const o of visible)if(o.k==='camp')glow(c,o.x,o.y-14,30+Math.sin(t*6)*3,.18+dark*.65);
  if(sim.rain>0){
    box(l,u,vw,vh,'#29467930');
    for(let i=0;i<vw*vh/640;i++){
      const x=(hash2(i,7)*vw+t*40)%vw+l,y=(hash2(i,5)*vh+t*165)%vh+u;
      box(x,y,1,4,'#cff9ff9e');box(x+1,y+4,1,3,'#cff9ff7a');
    }
  }
  wind(c,sim,l,u,vw,vh,t)
  if(sim.mode==='story'){
    for(let i=0;i<sim.letters.length;i++){
      const y=round((i%2?1:-1)*(28+floor(i/2)*25)+2*Math.sin(t*2+i))
      const x=round(sim.river(y)+(sim.letters[i].port?12:-12))
      if(sim.letters[i].lit)box(x-8,y-10,16,12,'#ffdc6633')
      drawImg('lantern',x,y,14,15)
    }
    const scene=meetingView?null:activeMoment(sim)
    for(const p of sim.people){
      if(!p.story||meetingView&&!meetingView.pair.includes(p.name))continue
      const x=round(p.x),y=round(p.y)
      c.save();c.textAlign='center';c.font='bold 10px sans-serif'
      if(sim.settings.names!==false){
        box(x-13,y-45,27,12,'#2e2123d9')
        c.fillStyle=p===selected?'#ffdc69':'#fff1cc';c.fillText(p.name,x,y-35)
      }
      c.restore()
    }
    if(scene)for(const p of sim.people){
      const x=round(p.x),y=round(p.y)
      c.save();c.textAlign='center';c.font='bold 10px sans-serif'
      const i=scene.pair.indexOf(p.name)
      if(i>=0){
        const text=scene.lines[i],w=Math.ceil(c.measureText(text).width)+12
        const bx=clamp(x+(i?1:-1)*(w/2-6),l+w/2+2,l+vw-w/2-2),by=y-70-i*19
        box(bx-w/2,by,w,18,'#4d2c2b');box(bx-w/2+1,by+1,w-2,16,'#fff6dc')
        c.fillStyle='#502f22';c.fillText(text,bx,by+12)
      }
      c.restore()
    }
  }
  if(showThoughts&&!meetingView&&!activeMoment(sim)?.invited){
    const rows=attention(sim)
    for(const p of sim.people){
      const m=bubble(sim,p,rows,speed,selected)
      if(m)thought(m,t)
    }
  }
  if(selected){
    const img=Art[spriteOf(selected)];
    ring(selected.x,selected.y-img.height/2,round(img.width/2)+1,round(img.height/2)+1,'#ffef83');
  }
  if(!meetingView)drawParticles(c,particles,speed,selected,drawImg,clamp)
  if(mouse&&!dragging&&!panelOpen){
    if(tool!==0&&!['sun','rain','dream','whisper'].includes(mode)){
      const i=cell(mouse.x,mouse.y),x=X(i),y=Y(i);
      const size=paintable()?8*brush:widthInTiles(mode)?24:8;
      const ok=!fog(sim,i)&&(sim.ground[i]!=='broken'||mode==='bridge')&&(mode==='bridge'&&sim.mode==='story'?['broken','water'].includes(sim.ground[i]):paintable()||sim.valid(mode,x,y));
      box(x-size,y-size,2*size,2*size,ok?'#fff9ac55':'#ff5d505f');
      ring(x,y,size,size,ok?'#fff9b9':'#ff6555');
      if(!paintable()){c.globalAlpha=.64;drawImg(pictures[mode],x,y);c.globalAlpha=1;}
    }
  }
  minimap(mc,ground,sim,l,u,vw,vh);
  return visible.map(o=>o.entity??o);
}
