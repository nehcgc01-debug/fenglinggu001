export function glow(c,x,y,r,a){
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,'rgba(255,187,53,'+a+')');g.addColorStop(1,'rgba(255,144,15,0)');
  c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
}

import { X,Y,MX,MY,T,W,cell } from '../sim/grid.js'
import { fog,westBridge } from '../story/query.js'

export function landmarks(c,s,art,l,u,w,h,t){
  if(s.mode!=='story')return
  for(const i of westBridge)if(s.ground[i]==='broken')c.drawImage(art.broken,X(i)-8,Y(i)-14)
  for(let y=Math.max(-MY,Math.floor(u/T)*T);y<u+h;y+=T){
    for(let x=Math.max(-MX,Math.floor(l/T)*T);x<l+w;x+=T){
      const i=cell(x,y)
      if(!fog(s,i))continue
      c.drawImage(art.fog,(i%2)*16,(Math.floor(i/W)%2)*16,T,T,x,y,T,T)
      if(!fog(s,i+1)){
        c.globalAlpha=.45
        c.drawImage(art.fog,x+Math.round(3*Math.sin(y+t)),y-8,24,32)
        c.globalAlpha=1
      }
    }
  }
  for(const [n,piece] of s.fragments.entries()){
    const x=-104+23*(n%10),y=-109+Math.floor(n/10)*183+Math.round(Math.sin(n*.4)*10)
    c.fillStyle='#4d362c';c.fillRect(x,y,1,15)
    c.save();c.translate(x,y+12);c.rotate(.16*Math.sin(n+t*1.9))
    c.drawImage(art.bell,-7,0,14,25);c.restore()
  }
}
