import { Art } from './sprites.js'
import { palettes } from './leads.js'
const cache=new Map()
export function portrait(name,mood='calm'){
  if(!Object.hasOwn(palettes,name))return Art.bell.toDataURL()
  const key=name+mood
  if(cache.has(key))return cache.get(key)
  const [hair,light,dark,coat,trim,bg]=palettes[name]
  const c=document.createElement('canvas')
  c.width=c.height=48
  const g=c.getContext('2d')
  const ink='#392332',skin='#ffd29a',sun='#ffebae',shadow='#e89867',red='#dd643b'
  const b=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(x,y,w,h)}
  const r=(x,y,w,h,color)=>{b(x,y,w,h,ink);b(x+1,y+1,w-2,h-2,color)}
  const oval=(x,y,w,h,color)=>{
    for(let v=-h;v<=h;v++){
      const a=Math.round(w*Math.sqrt(1-v*v/(h+.2)**2))
      b(x-a,y+v,2*a+1,1,color)
    }
  }
  b(0,0,48,48,bg);oval(24,24,21,21,'#ffe5a760')
  for(const [x,y] of [[4,14],[42,30],[8,33],[39,6]]){b(x,y,3,1,sun);b(x+1,y-1,1,3,sun)}
  const long=name==='小禾'||name==='白露'
  if(long){r(6,15,35,29,hair);b(8,16,3,24,light);b(35,18,3,21,light)}
  oval(24,50,20,15,ink);oval(24,50,18,14,coat);b(15,38,18,10,dark)
  r(19,30,10,11,shadow);b(13,38,7,3,trim);b(28,38,7,3,trim);b(18,41,12,3,trim)
  oval(24,19,16,15,ink);oval(24,19,15,14,hair)
  oval(23,15,13,9,light);oval(24,19,14,8,hair)
  r(9,22,31,7,shadow);r(12,16,25,16,shadow)
  b(14,30,21,4,ink);b(17,33,15,3,ink)
  b(14,18,21,13,skin);b(15,30,19,3,skin);b(18,33,13,2,skin)
  b(12,14,12,6,hair);b(21,18,5,3,hair);b(28,15,9,4,hair)
  b(13,11,9,3,light);b(10,15,3,5,light);b(14,10,5,1,sun)
  for(const x of [17,29]){
    if(mood==='happy'){
      b(x-1,24,5,2,ink);b(x,23,3,1,ink);b(x,25,3,1,skin)
    }else{
      b(x,23,3,5,ink);b(x,23,1,2,'#fffbe6');b(x+1,27,2,1,'#915034')
      b(x-1,21,5,1,hair)
      if(mood==='low')b(x===17?x+3:x-1,20,2,1,hair)
    }
    b(x===17?14:31,28,4,2,'#f39774')
  }
  b(22,31,5,1,red)
  if(mood==='happy'){b(23,32,3,1,red);b(21,30,1,1,red);b(27,30,1,1,red)}
  if(mood==='low'){b(21,32,1,1,red);b(27,32,1,1,red);b(31,28,2,3,'#83c7ec')}
  if(name==='阿木'){
    r(7,10,34,7,'#b33a23');b(9,11,28,3,'#ee7842');b(18,11,10,1,sun)
    r(3,11,7,8,red);b(4,18,4,6,red);r(31,39,9,11,'#8a4125');b(33,42,5,2,sun)
  }
  if(name==='小禾'){
    for(const [x,y] of [[29,11],[37,11],[33,7],[33,15]])oval(x,y+3,3,3,'#fff7dc')
    oval(33,14,3,3,'#fa7c26');b(32,12,2,2,sun);b(38,18,4,2,'#76ad41')
    b(8,30,4,14,hair);b(36,30,4,14,hair);b(18,42,12,3,sun)
  }
  if(name==='南风'){
    r(7,7,35,9,dark);r(11,3,26,10,coat);b(13,4,18,2,trim);b(9,11,31,3,dark)
    r(4,13,38,5,coat);r(28,6,8,7,sun);b(30,9,4,2,red)
    for(let i=0;i<11;i++)b(10+i,37+i,5,1,'#b6602d')
  }
  if(name==='白露'){
    oval(16,6,7,5,ink);oval(16,6,6,4,light);b(9,9,14,2,trim)
    r(10,36,29,8,trim);b(12,38,22,2,sun);r(11,40,9,11,red);b(12,43,7,2,trim)
    r(30,40,7,5,'#ffb52b');b(29,44,9,1,ink)
  }
  if(name==='月白'){
    oval(24,5,8,4,ink);oval(24,5,7,3,light);b(17,8,15,2,dark)
    b(9,15,4,9,light);b(35,15,5,10,light);b(15,20,6,2,light);b(28,20,6,2,light)
    b(18,30,4,3,light);b(27,30,4,3,light);b(19,33,11,3,light);b(21,36,7,3,light)
    r(38,37,5,12,'#a65f32');r(35,35,10,6,'#e3a357')
  }
  const url=c.toDataURL();cache.set(key,url);return url
}
