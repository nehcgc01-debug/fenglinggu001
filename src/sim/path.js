import { W, H, floor, cell, widthInTiles } from '../sim/grid.js'
export function route(sim,a,b,near=true){
    const from=cell(a.x,a.y),to=cell(b.x,b.y-(near&&!widthInTiles(b.k)?3:0));
    const range=near?(widthInTiles(b.k)?1.7:1.1):0;
    const prev=new Int16Array(W*H).fill(-1),q=new Int16Array(W*H);
    let end=1;q[0]=from;prev[from]=from;
    for(let n=0;n<end;n++){
      const i=q[n];
      if((i%W-to%W)**2+(floor(i/W)-floor(to/W))**2<=range*range){
        const out=[];
        for(let j=i;j!==from;j=prev[j])out.push(j);
        return out.reverse();
      }
      for(const j of [i-1,i+1,i+W,i-W]){
        if(j<0||j>=W*H||Math.abs(j%W-i%W)>1||sim.block[j]||prev[j]!==-1)continue;
        prev[j]=i;q[end++]=j;
      }
    }
    return null;
  }
