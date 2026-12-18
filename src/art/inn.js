import {Art} from './sprites.js'
import {seasonIndex} from '../sim/seasons.js'
import {hands} from '../content/inn.js'

// Small roadside scenery and the close-up in the travel ledger share a silhouette.
const ink='#452534',red='#b4442f',gold='#ffcf69',wood='#86402a',sun='#fff1ad'
function station(c,plans){
  const box=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
  const rect=(x,y,w,h,color)=>{box(x,y,w,h,ink);box(x+1,y+1,w-2,h-2,color)}
  const roof=(x,y,w,h,col)=>{
    for(let i=0;i<h;i++){
      const left=Math.floor((h-i)*.87)
      box(x+left-1,y+i,w-2*left+2,1,ink)
      box(x+left+1,y+i,w-2*left-2,1,i%3?col:'#eb8851')
    }
    box(x,y+h,w,2,ink)
    for(let i=x;i<x+w;i+=5)box(i,y+h-1,3,2,wood)
  }
  const pane=(x,y)=>{
    rect(x,y,8,10,gold);box(x+1,y+1,6,4,sun);box(x+4,y,1,10,wood);box(x,y+4,8,1,wood)
  }
  if(plans.includes('tower')){
    rect(44,12,12,43,wood);pane(46,16);roof(40,7,20,7,red)
    box(49,0,2,8,ink);box(51,1,10,4,red);box(54,1,1,4,gold)
  }
  if(plans.includes('stove')){
    rect(10,15,8,34,'#bb6442');rect(9,14,10,4,wood)
    for(let i=0;i<5;i++)box(12-i,11-i*2,i+3,2,'#ffefcc99')
  }
  rect(7,33,46,23,'#d68948');rect(8,37,44,17,'#ffc975')
  for(let i=10;i<=50;i+=10)box(i,36,2,19,wood)
  box(6,52,48,4,ink);box(8,52,45,2,wood)
  roof(1,19,58,16,red)
  rect(17,31,20,25,'#ebaa57')
  for(let i=0;i<13;i++){
    box(26-i,22+i,3+2*i,1,ink)
    if(i>1)box(28-i,22+i,2*i-1,1,'#df7043')
    if(i>3)box(30-i,22+i,2*i-5,1,'#ffc274')
  }
  rect(21,37,12,18,wood);box(23,38,8,15,ink);box(25,38,5,15,'#bc6037')
  rect(19,53,16,4,'#ce8660');box(18,56,18,1,ink)
  pane(39,39);pane(10,39);c.drawImage(Art.lantern,22,26,10,11)
  if(plans.includes('cart')){
    rect(-2,42,21,14,wood);roof(-5,36,26,6,'#218581');c.drawImage(Art.wagon,-6,40,22,18)
  }
  if(plans.includes('bench')){
    rect(43,46,19,4,'#cd8854');rect(44,49,4,8,wood);rect(57,49,4,8,wood)
    c.drawImage(Art.kit,47,39,10,10)
  }
  if(plans.includes('kiln')){
    rect(-9,44,13,13,red);rect(-7,47,9,10,ink);c.drawImage(Art.fire1,-7,46,9,11)
  }
  if(plans.includes('cellar')){
    rect(33,51,19,6,wood);c.drawImage(Art.wheat3,38,44,12,13)
  }
}
export const innPos={x:-84,y:24}
export const isInn=pt=>Math.abs(pt.x-innPos.x)<21&&pt.y>innPos.y-35&&pt.y<=innPos.y+2
export function drawInn(c,s,ready){
  c.save()
  c.translate(innPos.x,innPos.y)
  c.fillStyle='#21342b6b';c.fillRect(-19,-4,40,6)
  if(!s.inn.plans.length){
    c.drawImage(Art.wagon,-16,-26,31,26)
    c.drawImage(Art.mule,-29,-17,19,17)
  }else{
    c.save();c.translate(-20,-38);c.scale(2/3,2/3);station(c,s.inn.plans);c.restore()
  }
  if(ready){
    c.fillStyle='#442337';c.fillRect(-12,-35,25,12)
    c.fillStyle='#ffda81';c.font='bold 9px sans-serif';c.textAlign='center';c.fillText('风驿',0,-26)
  }
  c.restore()
}

export function viewInn(canvas,s,host,progress=0){
  const w=360,h=82
  if(canvas.width!==w){canvas.width=w;canvas.height=h}
  const c=canvas.getContext('2d')
  c.imageSmoothingEnabled=false
  const season=seasonIndex(s),snow=season===3
  const box=(x,y,a,b,col)=>{c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),a,b)}
  const disk=(x,y,r,col)=>{
    for(let i=-r;i<=r;i++){
      const b=Math.round(Math.sqrt(r*r-i*i));box(x-b,y+i,b*2+1,1,col)
    }
  }
  const sky=['#61bbce','#52b2d4','#bf828c','#606fa4'][season]
  const grass=['#8aa643','#78a94b','#ce7a40','#b3cde4'][season]
  let seed=71
  const rnd=n=>Math.floor(((seed=seed*16807%2147483647)/2147483647)*n)
  const grad=c.createLinearGradient(0,0,0,48)
  grad.addColorStop(0,sky);grad.addColorStop(.74,snow?'#fdc7a2':'#ffe6a0');grad.addColorStop(1,'#feaf7c')
  box(0,0,w,h,grad)
  disk(128,26,19,'#fff6b533');disk(128,26,14,'#fff7cc')
  for(let k=0;k<15;k++){
    const x=rnd(w),y=rnd(22)+2
    for(let i=0;i<5;i++)box(x+rnd(24),y+rnd(4),5+rnd(18),1,'#fff7cd92')
  }
  for(let r=0;r<3;r++)for(let x=0;x<w;x++){
    const y=18+r*11+10*Math.sin(x/38+r*3)+7*Math.sin(x/13+r)+rnd(3)
    box(x,y,1,60-y>0?Math.ceil(60-y):1,['#a48c89','#627e79','#305964'][r])
    if(r===2&&x%2===0){
      const m=rnd(9)
      for(let i=0;i<m;i++)box(x-Math.floor(i/4),y-m+i,1+2*Math.floor(i/4),1,'#31555a')
    }
  }
  box(0,48,w,18,'#428da1')
  for(let i=0;i<180;i++)box(rnd(w),48+rnd(16),2+rnd(12),1,i%3?'#95d7ca':'#f7db92')
  for(let x=0;x<w;x++){
    const y=55+Math.sin(x/25)*4+Math.cos(x/36)*4+rnd(3)
    box(x,y,1,30,grass)
    box(x,68+Math.sin(x/20),1,8,snow?'#e5dccc':'#e4b36b')
  }
  for(let i=0;i<450;i++){
    const x=rnd(w),y=58+rnd(24)
    box(x,y,1+rnd(3),1,y>67&&y<76?'#b57b624d':i%5?'#24554451':sun)
  }
  for(const [x,y,size] of [[0,71,76],[28,65,49],[51,62,30],[211,58,38],[318,62,56],[342,70,70],[354,68,86]]){
    c.drawImage(Art['pine'+rnd(3)],x-size*.35,y-size,size*.7,size)
  }
  c.save();c.translate(226,11);station(c,s.inn.plans);c.restore()
  c.drawImage(Art['lead'+hands[host].name+'00'],200,43,24,29)
  c.drawImage(Art.bush1,290,52,27,23)
  for(const x of [181,312]){
    box(x,42,2,30,ink);box(x-5,43,13,2,wood);c.drawImage(Art.lantern,x-6,43,14,16)
  }
  for(let i=0;i<=5;i++){box(30+i*15,57,2,12,wood);box(30+i*15,57,2,2,gold)}
  box(29,59,79,2,wood)
  const x=Math.round(125-192*progress),b=progress?Math.round(Math.sin(progress*42)):0
  box(x-26,72,62,2,'#77434473')
  c.drawImage(Art.wagon,x,44+b)
  c.drawImage(Art.mule,x-30,44-b)
  if(snow)for(let i=0;i<120;i++)box(rnd(w),rnd(h),1,1,'#fff')
}
