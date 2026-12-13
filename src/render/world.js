import { B } from '../content/balance.js'
import { MX, MY, floor, round, clamp, cell, X, Y, pictures, isAnimal, isTree, radius, widthInTiles } from '../sim/grid.js'
import { Art } from '../art/sprites.js'
import { hash2 } from './ground.js'
import { minimap } from './minimap.js'
import { glow,landmarks } from './fx.js'
export function spriteOf(o){
  if(o.k==='person'){
    const frame=o.move?1+floor(o.move/3.5)%2:0;
    return 'person'+o.v+frame+(o.back?1:0);
  }
  if(o.k==='wheat')return 'wheat'+Math.min(3,floor(o.growth*3.55));
  if(o.k==='bush'&&o.growth<.85)return 'bush1';
  if(isAnimal(o.k))return o.k+(o.move?floor(o.move/3)%2:0);
  if(['mill','camp','fence'].includes(o.k))return o.k;
  return o.k+o.v;
}
export function drawWorld({previous,c,mc,sim,ground,cx,cy,vw,vh,selected,showThoughts,particles,mouse,dragging,tool,mode,brush,paintable,panelOpen}){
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
function shadow(o){
  const {k,x,y}=o;
  if(k==='wheat')return;
  const r=radius(k);
  if(isTree(k)){
    const w=round((k==='tree'?22:16)*(.4+.6*o.growth));
    blob(x+9,y-2,w,round(w/2),'#244e384a');
    blob(x+3,y-1,10,4,'#23472c4d');
  }else if(widthInTiles(k)){
    blob(x+6,y-3,r+6,9,'#31512e59');box(x-r+5,y-24,2*r+9,21,'#40573144');
  }else blob(x+2,y-1,r+(k==='person'?3:2),round(r*.48),'#263d295e');
}
function thought(p,t){
  const x=round(p.x),y=round(p.y-43+Math.sin(t*3+p.id));
  box(x-8,y,17,15,'#452e29');box(x-10,y+2,21,11,'#452e29');box(x-1,y+15,5,2,'#452e29');box(x,y+17,2,2,'#452e29');
  box(x-7,y+1,15,13,'#fffbdc');box(x-9,y+3,19,9,'#fffbdc');box(x,y+14,3,2,'#fffbdc');
  drawImg(p.wishes[0]?.icon??p.idea,x,y+13,12,11);
}
function ring(x,y,w,h,col){
  for(let i of [-1,1])for(let j of [-1,1]){
    box(x+i*w+(i===1?-5:0),y+j*h,6,2,col);box(x+i*w,y+j*h+(j===1?-5:0),2,7,col);
  }
}
  const l=round(cx-vw/2),u=round(cy-vh/2),t=sim.t-164;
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
  // Interpolate walking sprites only. Hit tests return the original entity.
  const actors=[...sim.animals,...sim.people].map(a=>{
    const prev=previous.get(a.id),f=sim.remainder/B.step
    if(!prev||!a.move||Math.abs(a.x-prev.x)+Math.abs(a.y-prev.y)>8)return a
    return {...a,x:prev.x+(a.x-prev.x)*f,y:prev.y+(a.y-prev.y)*f,move:prev.move+(a.move-prev.move)*f,entity:a}
  })
  const visible=[...sim.objects,...actors].filter(o=>o.x>l-48&&o.x<l+vw+48&&o.y>u-16&&o.y<u+vh+111);
  visible.sort((a,b)=>a.y-b.y||a.id-b.id);
  for(const o of visible)shadow(o);
  if(selected?.path?.length){
    for(const i of selected.path)blob(X(i),Y(i),2,2,'#fff1a5');
  }
  for(const o of visible){
    const tall=isTree(o.k)||widthInTiles(o.k);
    if(tall&&sim.people.some(p=>p.y<o.y&&o.y-p.y<Art[spriteOf(o)].height-7&&Math.abs(o.x-p.x)<(isTree(o.k)?18:24)))c.globalAlpha=.53;
    drawObject(o,t);c.globalAlpha=1;
  }
  landmarks(c,sim,Art,l,u,vw,vh,t)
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
  if(showThoughts)for(const p of sim.people)if((p.wishes.length||p.thought>0)&&p!==selected)thought(p,t);
  if(selected){
    const img=Art[spriteOf(selected)];
    ring(selected.x,selected.y-img.height/2,round(img.width/2)+1,round(img.height/2)+1,'#ffef83');
  }
  for(const p of particles){
    c.globalAlpha=clamp(1.65-p.age,0,1);drawImg(p.img,p.x,p.y-p.age*9,12,12);
    if(p.label){c.font='bold 9px monospace';c.lineWidth=2;c.strokeStyle='#3c2720';c.strokeText(p.label,p.x+8,p.y-p.age*9-3);c.fillStyle='#ffed85';c.fillText(p.label,p.x+8,p.y-p.age*9-3);}
  }
  c.globalAlpha=1;
  if(mouse&&!dragging&&!panelOpen){
    if(tool!==0&&mode!=='sun'&&mode!=='rain'){
      const i=cell(mouse.x,mouse.y),x=X(i),y=Y(i);
      const size=paintable()?8*brush:widthInTiles(mode)?24:8;
      const ok=paintable()||sim.valid(mode,x,y);
      box(x-size,y-size,2*size,2*size,ok?'#fff9ac55':'#ff5d505f');
      ring(x,y,size,size,ok?'#fff9b9':'#ff6555');
      if(!paintable()){c.globalAlpha=.64;drawImg(pictures[mode],x,y);c.globalAlpha=1;}
    }
  }
  minimap(mc,ground,sim,l,u,vw,vh);
  return visible.map(o=>o.entity??o);
}
