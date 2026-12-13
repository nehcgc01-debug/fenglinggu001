import { MX, MY, round } from '../sim/grid.js'
export function minimap(mc,ground,sim,l,u,vw,vh){
  mc.imageSmoothingEnabled=false;mc.drawImage(ground.minimap,0,0);
  for(const p of sim.people){
    mc.fillStyle='#fff';mc.fillRect(round((p.x+MX)/8),round((p.y+MY)/8),2,2);
  }
  const x=round((l+MX)/8),y=round((u+MY)/8),w=round(vw/8),h=round(vh/8);
  mc.lineWidth=4;mc.strokeStyle='#43261999';mc.strokeRect(x,y,w,h);
  mc.lineWidth=2;mc.strokeStyle='#fff7cf';mc.strokeRect(x,y,w,h);
}
