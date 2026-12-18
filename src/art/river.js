import {Art} from './sprites.js'
import {columns,rows} from '../story/river.js'

// One native pixel covers two screen pixels on a typical desktop board.
const size=32,w=columns*size,h=rows*size
const cx=i=>i%columns*size+size/2,cy=i=>Math.floor(i/columns)*size+size/2
export function water(canvas,board,index){
  canvas.width=w;canvas.height=h
  const c=canvas.getContext('2d')
  c.imageSmoothingEnabled=false
  function box(x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
  function pool(x,y,r,col){
    for(let d=-r;d<=r;d++){
      const a=Math.round(Math.sqrt(r*r-d*d))
      box(x-a,y+d,2*a+1,1,col)
    }
  }
  // Each season changes the reflection, leaving the current equally legible.
  const [top,bottom,leaf]=[
    ['#265d73','#15354e','#98c580'],['#146970','#143651','#b0df69'],
    ['#545679','#18314e','#e4a550'],['#3e6786','#202b51','#dcf5ff']
  ][Math.min(3,Math.floor(index/4))]
  const grad=c.createLinearGradient(0,0,0,h)
  grad.addColorStop(0,top);grad.addColorStop(1,bottom)
  box(0,0,w,h,grad)
  let seed=index+197
  const rand=n=>Math.floor(((seed=(seed*16807)%2147483647)/2147483647)*n)
  for(let i=0;i<260;i++){
    const x=rand(w),y=rand(h),len=2+rand(10)
    box(x,y,len,1,i%3?'#9ae2de20':'#07182c33')
    if(i%4===0)box(x+len-2,y-1,4,1,'#a1ece533')
  }
  for(let i=0;i<board.length;i++){
    const x=cx(i),y=cy(i)
    box(x-16,y-16,32,1,'#99dce61c')
    box(x-16,y-16,1,32,'#99dce61c')
    if(board[i]==='#'){
      box(x-13,y+8,25,2,'#81d3d9')
      box(x-8,y+11,12,1,'#76a9b9')
      c.drawImage(Art['rock'+rand(3)],x-15,y-12,30,23)
      for(let j=0;j<5;j++){
        const x0=x-10+rand(7),y0=y+4-rand(7)
        box(x0,y0,1,y+8-y0,'#396f51')
        box(x0-1,y0,2,3,leaf)
      }
    }
    if(board[i]==='s'){
      pool(x,y,15,'#ffda7626')
      box(x-12,y+11,22,1,'#fdd08b')
      box(x-6,y+13,10,1,'#f9be6a')
    }
    if('ab'.includes(board[i])){
      for(let n=0;n<4;n++){
        box(x-14,y-9+n*6,28,6,'#311f26')
        box(x-13,y-9+n*6,26,4,'#b97a4e')
        box(x-12,y-9+n*6,24,1,'#e7b377')
      }
    }
    if(board[i]==='*'){
      pool(x,y,12,'#e9fe8d18');pool(x,y,8,'#ffdf5933')
      for(let j=0;j<8;j++)box(x+rand(21)-10,y+rand(19)-9,1,1,'#fcf88e')
    }
    if(board[i]==='.'&&rand(4)===0){
      for(let j=0;j<3;j++){
        const a=x+rand(14)-7,b=y+rand(16)-8
        box(a-3,b,7,3,'#144743');box(a-2,b-1,5,3,'#4f9073');box(a,b-1,2,1,leaf)
      }
    }
  }
}

export function route(canvas,{path,port,stop}){
  canvas.width=w;canvas.height=h
  const c=canvas.getContext('2d'),ink=port==null?'#ffcd79':'#83ffe0'
  const last=path.at(-1),end=stop===-1?last:stop
  for(let i=1;i<path.length;i++){
    const x=cx(path[i-1]),y=cy(path[i-1])
    const dx=(cx(path[i])-x)/size,dy=(cy(path[i])-y)/size
    for(let n=0;n<size;n++){
      const a=x+n*dx,b=y+n*dy
      c.fillStyle=ink+'16';c.fillRect(a-2,b-2,5,5)
      if(n%8===0){
        c.fillStyle=ink;c.fillRect(a-1,b-1,3,3)
        c.fillStyle='#fff4d5';c.fillRect(a,b,1,1)
      }
    }
  }
  if(port==null){
    const x=cx(last),y=cy(last)
    const a=stop===-1?x+(x-cx(path.at(-2)))*.375:x+(cx(end)-x)*.5
    const b=stop===-1?y+(y-cy(path.at(-2)))*.375:y+(cy(end)-y)*.5
    for(let n=-3;n<=3;n++){
      c.fillStyle='#ff997e'
      c.fillRect(a+n-1,b+n-1,2,2);c.fillRect(a+n-1,b-n-1,2,2)
    }
  }
}
