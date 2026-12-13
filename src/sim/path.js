import { W,H,floor,cell,widthInTiles } from './grid.js'

// Reuse the BFS scratch space. Routes never retain references to these arrays.
const prev=new Int16Array(W*H),queue=new Int16Array(W*H),dirs=[-1,1,W,-W]
export function route(sim,a,b,near=true,limit=Infinity){
  const from=cell(a.x,a.y),to=cell(b.x,b.y-(near&&!widthInTiles(b.k)?3:0))
  const radius=near?(widthInTiles(b.k)?2:1):0
  prev.fill(-1)
  let end=1,boundary=1,depth=0
  queue[0]=from;prev[from]=from
  for(let n=0;n<end;n++){
    if(n===boundary){boundary=end;if(++depth>limit)break}
    const i=queue[n]
    // Large buildings occupy x ± 1, y - 1 through y. Approach any exposed wall.
    const dx=Math.abs(i%W-to%W),dy=floor(i/W)-floor(to/W)
    if(radius===2?(dx<=1&&dy>=-2&&dy<=1||dx===2&&dy>=-1&&dy<=0):dx*dx+dy*dy<=radius){
      const path=[]
      for(let j=i;j!==from;j=prev[j])path.push(j)
      return path.reverse()
    }
    for(let d=0;d<4;d++){
      const j=i+dirs[d]
      if(j<0||j>=W*H||Math.abs(j%W-i%W)>1||sim.block[j]||prev[j]!==-1)continue
      prev[j]=i;queue[end++]=j
    }
  }
  return null
}
