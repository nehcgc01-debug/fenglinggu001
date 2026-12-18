import {Art} from './sprites.js'
import {rng} from '../sim/rng.js'
import {shops,fares} from '../content/town.js'
import {cell,MX,MY,radius} from '../sim/grid.js'

const ink='#47232b',brick='#9c4730',plank='#ce773f',gold='#ffcf68',shine='#fff2af'
const cached=[]
function tools(c){
  const box=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)}
  const frame=(x,y,w,h,color)=>{box(x,y,w,h,ink);box(x+1,y+1,w-2,h-2,color)}
  const img=(name,x,y,w,h=w)=>c.drawImage(Art[name],x,y,w,h)
  return {box,frame,img}
}

export function workshop(id,level=1){
  const key=id+6*level
  if(cached[key])return cached[key]
  const a=document.createElement('canvas')
  a.width=60;a.height=50
  const c=a.getContext('2d')
  c.imageSmoothingEnabled=false
  const {box,frame,img}=tools(c)
  const [roof,tile,light]=[
    ['#81332b','#cf4a2a','#ff9544'],['#195960','#218369','#8ada5b'],['#453454','#605478','#948aae'],
    ['#8d3030','#c55d31','#ffbc53'],['#30546b','#308585','#73d3c0'],['#883755','#ba4b64','#ffa270']
  ][id]
  if(level>1){
    frame(35,6,14,25,plank);frame(39,10,6,9,shine)
    frame(33,5,18,5,roof);box(35,6,14,1,gold)
    box(41,0,1,6,ink);box(42,0,9,4,'#e4402e');box(43,0,3,4,gold)
  }
  if(id===3||id===0){
    frame(12,6,8,20,brick);frame(11,5,10,4,plank)
    for(let j=0;j<4;j++)box(13+j%2*2,10+j*3,3,1,'#f89959')
  }
  frame(9,25,40,21,brick)
  box(11,27,36,16,'#f0954c')
  for(let i=12;i<48;i+=8)box(i,27,2,17,brick)
  for(const i of [28,38]){
    frame(i,30,8,10,brick);box(i+1,31,6,7,gold);box(i+1,31,6,3,shine)
    box(i+4,31,1,7,brick);box(i+1,34,6,1,brick)
  }
  for(let j=0;j<14;j++){
    const x=16-Math.floor(j*.75),w=59-2*x
    box(x-2,12+j,w+4,2,ink)
    box(x,12+j,w,1,j%4===3?roof:j%4?tile:light)
    for(let i=x+4;i<x+w-1;i+=8)box(i,12+j,1,1,roof)
  }
  for(let i=5;i<54;i+=5){frame(i,25,5,4,tile);box(i+1,25,3,1,light)}
  frame(10,23,17,22,gold)
  for(let i=0;i<12;i++){
    box(18-i,14+i,1+i*2,1,ink)
    if(i)box(19-i,14+i,i*2-1,1,light)
    if(i>2)box(21-i,14+i,i*2-5,1,roof)
  }
  frame(13,31,11,14,brick);box(15,32,2,11,plank);box(20,38,2,2,gold)
  frame(10,44,17,4,plank)
  if(id===0){
    for(const [x,y] of [[31,40],[39,40],[35,33]]){
      frame(x,y,17,8,brick);frame(x,y,8,8,gold);box(x+3,y+3,2,2,plank);box(x+8,y+1,8,2,plank)
    }
    img('pine0',-2,16,15,29)
  }else if(id===1){
    img('tree2',29,13,32,34)
    for(const [x,y] of [[36,22],[44,28],[48,19],[41,18]]){frame(x,y,4,4,'#fb3425');box(x+1,y,1,1,shine)}
    img('bush0',0,36,16,11)
  }else if(id===2){
    frame(43,12,5,30,plank);frame(31,10,25,4,plank);box(53,14,1,13,ink);img('rock0',46,25,14,11)
    img('rock2',27,31,24,18);img('rock0',43,37,16,12)
  }else if(id===3){
    frame(33,30,19,17,plank);frame(36,27,13,5,brick);frame(36,34,13,12,ink)
    img('fire1',37,32,11,14);img('wood',2,37,12)
  }else if(id===4){
    for(const x of [31,42]){frame(x,34,12,14,plank);frame(x-1,33,14,4,brick);box(x,41,12,2,ink)}
    img('wheat3',47,23,13,20);img('bush0',0,37,15,10)
  }else{
    img('fence',42,32,17,14);img('sheep0',29,30,23,19);img('sheep1',0,37,13,11)
  }
  frame(13,21,11,10,shine);img(shops[id].icon,14,21,9,9)
  return cached[key]=a
}

// Render the completed landmark both on the plan and at the village entrance.
function landmark(c,k,x,y){
  const {box,frame,img}=tools(c)
  c.save();c.translate(x,y)
  box(-16,-2,32,4,'#36263266')
  if(k===0){
    frame(-8,-29,17,30,plank);frame(-5,-25,11,23,brick)
    frame(-10,-22,21,4,gold);img('bell',-5,-18,11,17)
    for(let j=0;j<11;j++)box(-j-1,-35+j,2*j+3,2,j%3?'#a43435':ink)
    box(0,-38,2,5,ink);box(2,-38,7,4,gold)
  }else if(k===1){
    frame(-15,-6,31,7,plank);frame(-2,-32,4,27,ink)
    for(let j=0;j<20;j++)box(1,-31+j,2+Math.floor(j*.61),1,j%8<4?shine:'#e05430')
    img('wagon',-17,-20,18,16)
  }else if(k===2){
    frame(-15,-16,31,17,'#308287')
    for(let j=0;j<10;j++)box(-4-j,-25+j,9+2*j,2,j%3?'#abebdc':'#34746e')
    for(let i=-12;i<16;i+=7){frame(i,-15,6,14,'#73cebd');box(i+1,-14,4,4,'#fff1ae')}
    img('sprout',-7,-14,15);img('fire1',9,-12,10,13)
  }
  if(k===3){
    frame(-14,-18,29,19,gold)
    for(let j=0;j<10;j++)box(-8-j,-27+j,17+2*j,2,j%3?'#b03f3a':ink)
    frame(-10,-15,21,15,brick);img('book',-8,-15,17,16)
  }
  c.restore()
}

// A painted plan under six native buttons. Positions stay fixed when a plot changes hands.
export function street(canvas,s){
  const t=s.town,k=t.period%4,r=rng(s.seed+684)
  canvas.width=300;canvas.height=180
  const c=canvas.getContext('2d'),{box,frame,img}=tools(c)
  c.imageSmoothingEnabled=false
  const [turf,green,dot,road,scuff]=[
    ['#92bf4c','#6ba246','#d5e75b','#edb66a','#d79a56'],
    ['#67ad48','#468f44','#accd4a','#dda858','#c3894b'],
    ['#c49247','#ad733e','#ffcc47','#e7b366','#c59154'],
    ['#dae9e8','#94b6c2','#ffffff','#d6b88f','#ba9983']
  ][k]
  box(0,0,300,180,turf)
  for(let i=0;i<2300;i++)box(Math.floor(r()*300),Math.floor(r()*180),i%4+1,1,i%2?green:dot)
  for(const x of [60,150,240]){
    box(x-6,25,12,130,scuff);box(x-4,25,8,130,road)
  }
  box(0,83,300,17,scuff);box(0,85,300,13,road)
  for(let i=0;i<120;i++)box(Math.floor(r()*300),85+Math.floor(r()*13),i%3+1,1,i%3===1?scuff:'#ffe0a8')
  for(let i=-14;i<303;i+=18)img(k===3?'pine1':'tree'+[4,0,3][k],i,-20+Math.floor(r()*10),36,38)
  for(let i=-4;i<160;i+=25){
    img(i%2?'pine2':'tree2',-18,i,35,42);img('tree'+[4,2,3,0][k],279,i,34,38)
  }
  for(let i=0;i<300;i++){
    const y=162+Math.round(3*Math.sin(i/19))
    box(i,y,1,20,'#835c49');box(i,y+2,1,19,'#2e989b');box(i,y+5,1,17,'#46c4c2')
    if(i%7===2)box(i-5,y+5,6,1,'#d3ffe1')
    if(i%9===4)box(i-4,y+7+Math.floor(r()*8),5,1,'#81ecda')
  }
  img('bridge',136,156,28,29)
  t.land.forEach((land,i)=>{
    const x=60+i%3*90,y=i<3?53:133,o=t.lots[i]
    const edge=['#557333','#367561','#875439'][land]
    box(x-37,y-26,74,44,edge);box(x-39,y-23,78,39,edge)
    box(x-36,y-24,72,40,turf);box(x-35,y-23,70,38,['#a3cb58','#8ed293','#ddba78'][land])
    for(let a=0;a<75;a++)box(x+Math.floor(r()*66)-34,y+Math.floor(r()*35)-21,2,1,a%2?dot:edge+'88')
    img(['pine0','bush1','rock2'][land],x-39,y-26,20,land===0?31:16)
    if(land===1)for(let b=0;b<3;b++)box(x-34+b*3,y-7+b*2,12,2,b%2?'#89ffff':'#3d9ba0')
    for(const dx of [-38,21])img('fence',x+dx,y+3,18,14)
    if(o){
      box(x-24,y,49,6,'#44352b55')
      c.drawImage(workshop(o.id,o.level),x-30,y-44)
    }else if(!t.opened.includes(i))img('tree2',x-20,y-33,40,43)
    else{
      frame(x-2,y-18,5,21,plank);frame(x-11,y-18,23,15,gold);box(x-1,y-15,3,9,brick);box(x-4,y-12,9,3,brick)
    }
  })
  for(let x=8;x<304;x+=20){
    const y=6+Math.floor(Math.sin(x/32)*3)
    box(x-9,y,21,1,ink)
    for(let i=0;i<5;i++)box(x+i,y+1+i,9-2*i,1,['#f94638','#ffdb58','#53e7df'][Math.floor(x/20)%3])
  }
  if(t.project!==null)landmark(c,t.project,105,96)
  img('wagon',19,73,29,23)
  img('mule',43,77,23,19)
  img('person100',185,76,14,19);img('person200',201,78,14,18)
  img(fares[k].icon,269,73,19,20)
  if(k===3)for(let i=0;i<140;i++)box(Math.floor(r()*300),Math.floor(r()*180),1,2,'#fff')
}

// The shopfront represents the district on the main map, without blocking village routes.
function frontage(s){
  if(!s.town.log.length)return
  const x=-18,y=107
  if(!['grass','road','sand'].includes(s.ground[cell(x,y)])||s.sites.some(o=>Math.abs(o.x-x)<36&&Math.abs(o.y-y)<32))return
  const overlaps=o=>Math.abs(o.x-x)<18+radius(o.k)&&Math.abs(o.y-y)<17+radius(o.k)
  for(const a of [x-46,x+46])for(const b of [y-46,y+46]){
    if(s.bins[Math.floor((a+MX)/128)+12*Math.floor((b+MY)/128)].some(overlaps))return
  }
  return {x,y}
}
export function streetAt(s,pt){
  const a=frontage(s)
  return !!a&&Math.abs(pt.x-a.x)<21&&pt.y>a.y-34&&pt.y<a.y+2
}
export function drawStreet(c,s){
  const a=frontage(s)
  if(!a)return
  const t=s.town,o=t.lots.find(Boolean)
  c.save();c.translate(a.x,a.y)
  const {box,img}=tools(c)
  box(-21,-4,42,5,'#45222b77')
  if(t.project!==null)landmark(c,t.project,0,0)
  else if(o)c.drawImage(workshop(o.id,o.level),-21,-34,42,35)
  else img('wagon',-17,-27,34,28)
  t.stamps.forEach((n,i)=>{
    if(n)img(fares[i].icon,-20+i*10,-39,10)
  })
  c.restore()
}
