export function glow(c,x,y,r,a){
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,'rgba(255,187,53,'+a+')');g.addColorStop(1,'rgba(255,144,15,0)');
  c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
}
