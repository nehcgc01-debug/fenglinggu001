import {Art} from './sprites.js'

// The title is a separate pixel landscape. The game clock and its RNG stay still.
function landscape(canvas){
  const narrow=innerWidth<=innerHeight*.89
  const h=narrow?426:304,w=Math.round(h*innerWidth/innerHeight)
  canvas.width=w;canvas.height=h
  const g=canvas.getContext('2d')
  g.imageSmoothingEnabled=false
  const r=Math.round
  let seed=3321
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  const rect=(x,y,a,b,c)=>{g.fillStyle=c;g.fillRect(r(x),r(y),r(a),r(b))}
  function oval(x,y,rx,ry,c){
    for(let j=-ry;j<=ry;j++){
      const n=r(rx*Math.sqrt(1-j*j/((ry+.25)**2)))
      rect(x-n,y+j,2*n+1,1,c)
    }
  }
  function draw(id,x,y,scale=1){
    const im=Art[id],a=r(im.width*scale),b=r(im.height*scale)
    g.drawImage(im,r(x-a/2),r(y-b),a,b)
  }
  const sun=r(w*(narrow?.32:.63)),sy=narrow?111:73
  const horizon=narrow?193:177
  const center=w*(narrow?.43:.575)
  const sky=g.createLinearGradient(0,0,0,horizon)
  ;['#599fb2','#9ed1c9','#ffe6a1','#ffb771','#df8464'].forEach((c,i)=>sky.addColorStop(i/4,c))
  rect(0,0,w,h,sky)
  const glow=g.createRadialGradient(sun,sy,5,sun,sy,110)
  glow.addColorStop(0,'#fffac1cc');glow.addColorStop(1,'#ffda8100')
  rect(0,0,w,horizon,glow)
  const size=narrow?17:23
  oval(sun,sy,size+5,size+5,'#fff6aa42')
  oval(sun,sy,size,size,'#fffdd7')
  for(let i=0;i<w/16;i++){
    const x=random()*w,y=5+random()*112,a=7+random()*27
    const col=y<sy?'#fff5d48c':'#fff2b2ae'
    rect(x-a,y,2*a,1,col)
    for(let j=0;j<5;j++)oval(x+(random()-.5)*a*1.6,y-r(random()*3),r(3+random()*a*.5),r(random()*4)+1,col)
    rect(x-a*1.3,y+4,a*.9,1,'#ffefb98a')
  }
  // Crags, sunlit facets and a band of cedar silhouettes at the waterline.
  function pine(x,y,n,c){
    rect(x,y-n,1,n,c)
    for(let j=2;j<n;j++){
      const width=r((j+1)*.21*(1-j%4*.12))
      rect(x-width,y-n+j,2*width+1,1,c)
    }
  }
  const palette=[['#ce9479','#efb37e'],['#917b78','#c28f76'],['#517179','#7c9086'],['#2f5a62','#527573']]
  for(let j=0;j<4;j++){
    let drift=0
    const heights=[]
    for(let x=-1;x<=w;x++){
      const side=Math.abs(x-center)/w
      drift=drift*.86+(random()-.5)*(3-j*.33)
      const peak=Math.abs(Math.sin((x+j*61)/47))*22+Math.abs(Math.sin((x+j*82)/21))*9
      const top=horizon-55+j*19+peak*(1-j*.16)-Math.min(1,side*3.2)*(54-j*8)+drift
      heights.push(r(top))
      rect(x,top,1,horizon-top+1,palette[j][0])
    }
    for(let x=0;x<w;x++){
      const y=heights[x+1],edge=heights[x<sun?x+3:x-1]??y
      if(j<2&&edge>y){
        const depth=r(random()*(edge-y+1)*4)
        for(let k=0;k<depth;k++)rect(x+(x<sun?1:-1)*k*.6,y+k,2,1,palette[j][1])
      }
      if(j>=2&&random()<.63)pine(x,y+3,4+r(random()*12),random()<.35?palette[j][1]:palette[j][0])
    }
    if(j<3)rect(0,horizon-18+j*4,w,2,'#ffde9666')
  }
  const river=(y)=>center+(y-horizon)*.15+Math.sin((y-horizon)/21)*(narrow?8:18)
  const span=(y)=>8+(y-horizon)*.65
  const water=g.createLinearGradient(0,horizon,0,h)
  water.addColorStop(0,'#b6daa4');water.addColorStop(.26,'#68b7ad');water.addColorStop(1,'#256581')
  rect(0,horizon,w,h-horizon,water)
  const bridgeY=horizon+(narrow?43:66)
  for(let y=horizon;y<h;y++){
    const x=river(y),d=span(y),j=y-horizon
    for(const dir of [-1,1]){
      const bank=r(x+dir*d+(random()-.5)*3)
      rect(dir<0?0:bank,y,dir<0?bank:w-bank,1,j<14?'#6d8849':j<55?'#aec34f':j<93?'#7da63e':'#4e873e')
      rect(bank-3,y,7,1,'#766042')
      rect(bank-2*dir,y,4,1,'#c39c55')
      if(random()>.4)rect(bank-7,y,10,1,'#dbebbc')
    }
    for(let n=0;n<3;n++)rect(x+(random()-.5)*d*1.8,y,1+random()*7,1,random()>.66?'#f9eca2':'#abddd096')
  }
  for(let n=0;n<w*5;n++){
    const x=random()*w,y=horizon+random()*(h-horizon)
    if(Math.abs(x-river(y))<span(y)+5)continue
    rect(x,y,random()*4+1,random()*2,random()>.5?'#365e383d':'#e6e97966')
  }
  const mx=r(w*(narrow?.815:.835)),my=horizon+13
  const scale=narrow?.62:.85
  for(let i=0;i<w/7;i++){
    const x=random()*w
    if(Math.abs(x-center)<16)continue
    draw('pine'+i%3,x,horizon+random()*5,random()*.4+.26)
  }
  for(const [x,y,k] of [[.04,13,2],[.18,24,0],[.33,14,1],[.96,6,2],[.725,17,1]]){
    const px=w*x
    if(Math.abs(px-mx)<38*scale||Math.abs(px-center)<44*scale)continue
    draw('home'+k,px,horizon+y,.62*scale)
  }
  draw('mill',mx,my,scale)
  draw('home0',mx-47*scale,my+21,.8*scale)
  draw('tree2',mx+42*scale,my+15,.87*scale)
  for(let i=0;i<11;i++)draw('wheat3',mx+i*4*scale,my+18+i%3*3,.63*scale)
  draw('home2',w*(narrow?.13:.445),my+18,.8*scale)
  const x0=r(river(bridgeY)),wide=narrow?54:74
  for(let i=-1;i<2;i+=2){
    const x=x0+i*(wide+13)
    oval(x,bridgeY+3,22,7,'#c09a5b');oval(x,bridgeY+1,21,6,'#ebc474')
    draw('bush1',x,bridgeY-3,.75)
  }
  rect(x0-wide,bridgeY-2,wide*2,11,'#472c2b')
  for(let x=x0-wide;x<x0+wide;x+=7){
    rect(x,bridgeY-4,6,10,'#bc7442');rect(x,bridgeY-4,6,3,'#ffc574')
  }
  for(let x=x0-wide;x<=x0+wide;x+=Math.floor(wide/2)){
    rect(x-3,bridgeY-10,6,24,'#422c28');rect(x-2,bridgeY-9,3,20,'#90513a')
    rect(x-2,bridgeY-10,4,3,'#f2a858')
  }
  for(const [i,name] of ['南风','小禾','阿木','白露','月白'].entries())
    draw('lead'+name+'00',x0+(i-2)*(narrow?19:25),bridgeY+1-i%2*2,narrow?.79:1)
  for(let n=0;n<w/12;n++){
    const x=random()*w,y=bridgeY+random()*64-20
    if(Math.abs(x-x0)<wide+26)continue
    draw('tree'+n%5,x,y,.52+random()*.6)
  }
  for(let i=0;i<w/13;i++){
    const x=random()*w
    if(Math.abs(x-x0)<wide*.58)continue
    draw('bush'+i%4,x,h-random()*16,1+random())
  }
  const fade=g.createLinearGradient(0,bridgeY+4,0,h)
  fade.addColorStop(0,'#16353800');fade.addColorStop(1,narrow?'#183736':'#1430348c')
  rect(0,bridgeY+4,w,h,fade)
  // A bough above the brass wind chime.
  const bx=w-(narrow?25:65)
  const limb=narrow?57:132
  for(let x=0;x<limb;x++){
    const y=5+x*.18+3*Math.sin(x/16)
    rect(w-x,y,1,2+11*(1-x/limb),'#452e30')
    rect(w-x,y,1,1+5*(1-x/limb),'#925435')
  }
  for(let i=0;i<limb*1.8;i++){
    const x=random()*limb,y=random()*(x>limb*.55?10:19)
    if(Math.abs(w-bx-x)<9&&y>6)continue
    const a=r(4+random()*6)
    oval(w-x,y,a,r(a*.68),'#234d3e')
    oval(w-x-1,y-2,a-1,r(a*.6),'#3c713d')
    for(let k=0;k<9;k++){
      const u=w-x-a*.7+random()*a*1.3,v=y-6+random()*7
      rect(u,v,2+r(random()*3),2,random()<.6?'#548b3e':'#77a743')
      if(k%2===0)rect(u+1,v-1,2,1,'#a2bd4f')
    }
  }
  for(let i=0;i<22;i++){
    const x=w-7-r(random()*(limb-7)),y=13+r(random()*6)
    if(Math.abs(x-bx)<8)continue
    for(let k=0;k<2+i%5;k++){
      rect(x-k,y+2*k,2,3,'#284838')
      rect(x-k-1,y+2*k,2,1,'#799e3f')
    }
  }
  const bg=document.createElement('canvas');bg.width=w;bg.height=h;bg.getContext('2d').drawImage(canvas,0,0)
  const leaves=Array.from({length:28},()=>[random()*w,random()*h,.4+random()*.6])
  return t=>{
    g.drawImage(bg,0,0)
    g.save();g.translate(mx,my-r(scale*58));g.rotate(t*.36+.34)
    for(let i=0;i<4;i++){g.drawImage(Art.vane,-3*scale,-42*scale,14*scale,42*scale);g.rotate(Math.PI/2)}
    g.restore();oval(mx,my-r(scale*58),4,4,'#432733');oval(mx-1,my-r(scale*58)-1,2,2,'#fab344')
    g.save();g.translate(bx,14);g.rotate(Math.sin(t*1.62)*.14+.12)
    rect(-1,0,2,14,'#542c2b');draw('bell',0,narrow?60:78,narrow?1.2:1.55);g.restore()
    for(let i=0;i<6;i++){
      const x=r((sun-55+i*11+t*3)%w),y=sy-22+Math.abs(i-3)*3+r(1.5*Math.sin(i+t))
      const v=r(Math.cos(i+t*3)*1.5)
      rect(x-1,y,3,1,'#5d4b4a');rect(x-3,y+v,2,1,'#5d4b4a');rect(x+2,y+v,2,1,'#5d4b4a')
      rect(x-4,y+v*2,1,1,'#5d4b4a');rect(x+4,y+v*2,1,1,'#5d4b4a')
    }
    for(const [a,b,d] of leaves){
      const x=(a+21*d*t)%w,y=(b+7*d*t+3*Math.sin(a+t))%h
      rect(x,y,2+d,1,'#ffe89c');rect(x+1,y+Math.cos(a+t*3),2,1,'#fbb05c')
    }
  }
}

export function playTitle(canvas){
  let animation,paint,last=-100
  const still=matchMedia('(prefers-reduced-motion: reduce)').matches
  function resize(){
    paint=landscape(canvas)
    paint(performance.now()/1000)
  }
  function frame(now){
    if(now-last>=65){paint(now/1000);last=now}
    animation=requestAnimationFrame(frame)
  }
  resize()
  window.addEventListener('resize',resize)
  if(!still)animation=requestAnimationFrame(frame)
  return ()=>{window.removeEventListener('resize',resize);cancelAnimationFrame(animation)}
}
