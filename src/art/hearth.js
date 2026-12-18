import {Art} from './sprites.js'
import {seasonIndex} from '../sim/seasons.js'

const ink='#372139',cedar='#91452d',oak='#d68747',light='#ffd788'
const spots=[[-41,31],[47,36],[13,-22]]
export const stallIcons=[['wood','wheat3','wagon'],['wool','rock0','felt'],['lantern','cake','soup']]

// Tiny work stalls line the public square. The same silhouettes appear on the village ledger.
const cache=new Map()
export function stall(i,j){
  const key=i*3+j
  if(cache.has(key))return cache.get(key)
  const el=document.createElement('canvas')
  el.width=38;el.height=34
  const c=el.getContext('2d')
  c.imageSmoothingEnabled=false
  const b=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)}
  const r=(x,y,w,h,col)=>{b(x,y,w,h,ink);b(x+1,y+1,w-2,h-2,col)}
  const col=['#be563a','#26868a','#7a517c'][i]
  b(0,30,38,4,'#27213a4d')
  for(const x of [5,28])r(x,8,5,24,cedar)
  r(4,21,30,9,oak);b(5,25,28,1,cedar)
  r(2,19,34,5,light)
  if(!i){
    if(j!==1)for(const x of [6,26]){
      r(x,26,7,7,cedar);b(x+2,28,3,3,light)
    }
    if(j!==0)for(let x=6;x<31;x+=6)c.drawImage(Art.wheat3,x,9,9,11)
  }else{
    for(let y=0;y<8;y++){
      b(8-y,3+y,22+2*y,2,ink)
      b(9-y,4+y,20+2*y,1,y%3?col:light)
    }
    for(let x=2;x<35;x+=5)r(x,10,6,5,x%2?col:light)
  }
  c.drawImage(Art[stallIcons[i][j]],11,7,16,15)
  if(i===2&&j!==1)c.drawImage(Art.lantern,0,10,10,12)
  cache.set(key,el)
  return el
}
export function hearthAt(s,pt){
  return spots.some(([x,y],i)=>s.hearth.votes[2*i]&&Math.abs(pt.x-x)<18&&pt.y>=y-29&&pt.y<=y+2)
}
export function drawStalls(c,s){
  for(const [i,[x,y]] of spots.entries()){
    const vote=s.hearth.votes[i*2]
    if(!vote)break
    c.drawImage(stall(i,vote.choice),x-19,y-32)
    if(s.hearth.votes[i*2+1]?.choice===1)c.drawImage(Art.heart,x+7,y-32,10,10)
  }
  const last=s.hearth.votes[6]
  if(last){
    for(const x of [-15,15])c.drawImage(Art.lantern,x-5,-4,10,11)
    if(last.choice===2){c.fillStyle=ink;c.fillRect(-24,32,48,8);c.fillStyle=oak;c.fillRect(-23,33,46,4)}
    if(last.choice)for(let j=-1;j<=1;j++)c.drawImage(Art.soup,j*15-6,25,12,11)
  }
}

// A moonlit clearing with embers, fireflies and the village windows across the water.
export function drawFireside(el,s,pair){
  const w=400,h=78,c=el.getContext('2d')
  el.width=w;el.height=h;c.imageSmoothingEnabled=false
  const box=(x,y,u,v,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),u,v)}
  const oval=(x,y,u,v,color)=>{
    for(let j=-v;j<=v;j++){
      const a=Math.round(u*Math.sqrt(1-(j/(v+.2))**2))
      box(x-a,y+j,2*a+1,1,color)
    }
  }
  let seed=42
  const rnd=m=>Math.floor(((seed=seed*16807%2147483647)/2147483647)*m)
  const winter=seasonIndex(s)===3
  const sky=c.createLinearGradient(0,0,0,48)
  sky.addColorStop(0,'#191837');sky.addColorStop(.46,'#524887');sky.addColorStop(1,'#f29875')
  box(0,0,w,h,sky)
  for(let i=0;i<97;i++){
    const x=rnd(w),y=rnd(34)
    box(x,y,1,1,i%3?'#fffed5':'#d4b4fa9e')
    if(i%11===0){box(x-1,y,3,1,light);box(x,y-1,1,3,light)}
  }
  for(const r of [20,14,10])oval(275,17,r,r,r===10?'#fff4c1':'#fecc8450')
  for(let k=0;k<3;k++)for(let x=0;x<w;x++){
    const y=25+6*k+4*Math.sin(x/13+k*2)+6*Math.sin(x/35+k*18)+rnd(3)
    box(x,y,1,45,['#514274','#403b68','#253157'][k])
    if(k===2&&x%3===0){
      const size=rnd(10)
      for(let j=0;j<size;j++)box(x-(j>>2),y-size+j,1+(j>>2)*2,1,'#253157')
    }
  }
  for(let x=0;x<w;x+=7){
    const y=34+rnd(6)
    box(x,y,6,6,'#251e41')
    box(x+1,y-2,4,2,'#251e41')
    box(x+1,y+1,2,2,rnd(3)?'#ffad62':'#e9775455')
  }
  box(0,42,w,15,'#385180')
  for(let i=0;i<175;i++){
    const x=rnd(w)
    box(x,42+rnd(13),rnd(9)+1,1,Math.abs(x-272)<19?'#ffda9a99':i%4?'#918ac580':'#fab89966')
  }
  for(let x=0;x<w;x++)box(x,50+Math.sin(x/26)*3+rnd(3),1,38,winter?'#8ea1c4':'#292846')
  for(let i=0;i<350;i++)box(rnd(w),56+rnd(23),1+rnd(4),1,i%3?'#7c72966b':'#1c143c63')
  const tree=document.createElement('canvas')
  tree.width=40;tree.height=62
  const g=tree.getContext('2d')
  g.drawImage(Art.pine1,0,0);g.globalCompositeOperation='source-atop'
  g.fillStyle='#151735ae';g.fillRect(0,0,40,62)
  for(const [x,y,d] of [[72,50,32],[330,51,39],[3,65,103],[34,53,64],[391,64,98],[362,54,72],[310,54,29],[115,49,29]]){
    c.drawImage(tree,x-d*.32,y-d,d*.65,d)
  }
  for(const [x,y,d] of [[50,55,54],[305,56,47],[18,61,63],[337,61,63]]){
    c.drawImage(Art.home1,x,y-d,d,d)
    box(x+d*.2,y-d*.32,6,6,light);box(x+d*.2+3,y-d*.32,1,6,cedar)
  }
  for(const x of [10,106,294,385]){
    box(x,24,2,44,ink);box(x-7,24,16,2,cedar)
    oval(x,33,15,14,'#ffbe5b33');c.drawImage(Art.lantern,x-7,24,15,17)
  }
  for(const r of [89,70,48,25])oval(200,65,r,Math.floor(r/4),'#ff9e5026')
  const names=pair.length===2?pair:['小禾','阿木','月白','白露','南风']
  names.forEach((name,i)=>{
    const [x,y]=pair.length===2?[[165,65],[235,65]][i]:[[136,66],[167,61],[200,47],[233,61],[264,66]][i]
    oval(x,y,14,3,'#2d1428aa')
    c.drawImage(Art['lead'+name+'00'],x-13,y-30)
  })
  c.drawImage(Art.camp,180,40,40,34)
  const bg=document.createElement('canvas')
  bg.width=w;bg.height=h;bg.getContext('2d').drawImage(el,0,0)
  const animate=!matchMedia('(prefers-reduced-motion: reduce)').matches
  let prev=-100
  function frame(t){
    if(t-prev>=120){
      c.drawImage(bg,0,0);prev=t
      const n=Math.floor(t/140)
      oval(200,55,22+n%3,19,'#ffc44834')
      c.drawImage(Art['fire'+n%4],188,35,24,31)
      for(let i=0;i<12;i++){
        const j=(i*13+n)%37
        box(200+Math.sin((i+j)/4)*8,49-j,1,2,j%2?light:'#ff905f')
      }
      for(let i=0;i<28;i++)box((i*79+4*Math.sin(i+n*.05))%400,48+(i*17+n)%27,1,1,winter?'white':'#ffda6499')
    }
    if(animate&&el.closest('dialog[open]'))requestAnimationFrame(frame)
  }
  frame(0)
}
