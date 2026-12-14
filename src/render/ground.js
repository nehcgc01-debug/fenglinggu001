import { fog } from '../story/query.js'
import { W, H, T, MX, MY, floor, clamp, cell, X, Y, isTree, widthInTiles } from '../sim/grid.js'
import { rng } from '../sim/rng.js'
/* Cache the organic terrain separately so a stroke only repaints nearby pixels. */
function surface(w,h){
  const canvas=document.createElement('canvas');
  canvas.width=w;canvas.height=h;
  return canvas;
}
function color(hex){
  const v=parseInt(hex,16);return (255<<24)|((v&255)<<16)|(v&65280)|(v>>16);
}
const palette='8bcc50 9bd654 96d150 8dca4c 81c249 7abc46 74b543 6eb248 67ac49 9cd153 b3e165 ebd081 e4bc70 f0cd7e f5d689 d9ac61 c59952 bba34c f5da86 fce69c e8c378 b2733f 885135 557f54 8de5bf 53d6be 3acbbb 2bbcc0 26b3c1 21abbf 1f9fc0 2499b6 298eb1 2386a8 287da0 967036 8c582f bb783d 75452b'.split(' ').map(color);
export function hash2(x,y){
  let v=Math.imul(x,1597334677)^Math.imul(y,3812015801);
  v=Math.imul(v^v>>>15,2246822519);
  return ((v^v>>>13)>>>0)/4294967296;
}
function noise(x,y){
  const i=floor(x),j=floor(y),a=x-i,b=y-j;
  return (1-b)*(hash2(i,j)*(1-a)+a*hash2(i+1,j))+b*(hash2(i,j+1)*(1-a)+a*hash2(i+1,j+1));
}
export class Ground {
  constructor(sim){
    this.sim=sim;this.base=surface(MX*2,MY*2);this.c=this.base.getContext('2d',{alpha:false});
    this.detail=surface(MX*2,MY*2);
    this.water=[];this.touchedWater=new Set(Object.keys(sim.edits).map(Number).filter(i=>sim.edits[i]==='water'));
    const w=MX/2+1,h=MY/2+1;
    this.e=new Float32Array(w*h);this.p=new Float32Array(w*h);this.w=w;
    for(let x=0;x<w;x++)for(let y=0;y<h;y++){
      this.e[x+y*w]=sim.elevation(4*x-MX,4*y-MY);
      this.p[x+y*w]=sim.road(4*x-MX,4*y-MY);
    }
    this.fields=new Set(sim.list('wheat').map(o=>cell(o.x,o.y)));
    this.repaint(0,0,MX*2,MY*2);
    this.decorate();
    this.minimap=surface(W*2,H*2);
    this.map();
  }
  interp(grid,x,y){
    let i=(x>>2)+(y>>2)*this.w;
    const a=(x&3)/4,b=(y&3)/4;
    return (1-b)*(grid[i]*(1-a)+a*grid[i+1])+b*(grid[i+this.w]*(1-a)+a*grid[i+this.w+1]);
  }
  pixel(x,y){
    const n=noise(x/26,y/26)-.5,m=noise(x/7,y/7)-.5,r=hash2(x,y),f=noise(x/3,y/3)-.5;
    const i=(x>>4)+(y>>4)*W,k=this.sim.edits[i];
    let e=this.interp(this.e,x,y)+n*14+m*6+f*2;
    let d=this.interp(this.p,x,y)+n*7+m*6+f*2+(r-.5)*1.7;
    if(this.sim.ground[i]==='broken'){e=-16+f*4;d=50}
    if(k){
      if(k==='water'||k==='broken'){
        const u=x&15,v=y&15,s=this.sim.ground;
        const shore=Math.min(s[i-1]==='water'||s[i-1]==='bridge'?19:u,s[i+1]==='water'||s[i+1]==='bridge'?19:15-u,
          s[i-W]==='water'||s[i-W]==='bridge'?19:v,s[i+W]==='water'||s[i+W]==='bridge'?19:15-v);
        e=-1.7-shore*1.65+f*1.3;
      }
      else if(k==='sand')e=6;
      else if(k!=='bridge')e=50;
      d=k==='road'?-8:50;
    }
    if(e<0){
      if(e>-1.4)return r<.6?19:21;
      if(e>-3.4)return r<.6?21:22;
      if(e>-4.6)return 23;
      if(e>-6)return r>.4?24:25;
      const deep=-e+noise(x/13,y/5)*4;
      return deep<11?25:deep<16?26:deep<21?27:deep<27?28:deep<34?29:deep<40?30:deep<49?31:32;
    }
    if(this.fields.has(i)){
      return (y%8===0)?38:(y%8<3?36:(r<.8?37:35));
    }
    if(e<7+f*4)return e<1.5?19:r<.08?20:r>.92?19:18;
    if(e<9+f*4&&r<.7)return 17;
    if(d<0){
      if(d> -1.1)return r<.8?16:17;
      if(d> -2.4)return r<.7?15:12;
      if(r<.03)return 11;
      if(r<.055)return 15;
      return n+m*.6+f*.3>.1?11:n+m*.4<-.2?12:13;
    }
    if(d<2&&r<.23)return 15;
    const z=3+n*5.6+m*2.7+f*1.8+noise(x/79,y/79)*3.3-1.4;
    return clamp(floor(z+(r<.028?1.5:r>.97?-1.3:0)),1,8);
  }
  repaint(x,y,w,h){
    const img=this.c.createImageData(w,h),buf=new Uint32Array(img.data.buffer);
    for(let j=0;j<h;j++)for(let k=0;k<w;k++)buf[j*w+k]=palette[this.pixel(x+k,y+j)];
    this.c.putImageData(img,x,y);
  }
  decorate(){
    const c=this.detail.getContext('2d'),r=rng(this.sim.seed*3);
    const pick=a=>a[floor(r()*a.length)];
    const box=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
    const green=['#68ae3e','#6fb341','#79b840','#589e3d','#aeda4a'];
    for(let n=0;n<66000;n++){
      const x=floor(2*MX*r()),y=floor(2*MY*r()),t=this.pixel(x,y),z=r();
      if(t>=24){
        if(z<.22)this.water.push([x-MX,y-MY,r()*9]);
        if(z<.33)box(x,y,2+floor(r()*6),1,pick(['#48d7d880','#7df6d777','#027c9c55']));
      }else if(t<9){
        if(z<.62){
          box(x,y,2,1,pick(green));if(r()<.53)box(x+2,y-1,1,1,pick(green));
        }else if(z<.92){
          const q=pick(green);
          box(x,y,4,1,q);box(x-1,y-2,1,2,q);box(x+2,y-3,1,3,q);box(x+4,y-1,1,1,q);
          box(x+1,y-2,1,2,'#b6db53');
        }else if(z<.96){
          const p=pick(['#fffdee','#ffb92b','#ffef60','#fff4b9','#ff8064','#dba6ff']);
          for(let i=0;i<3;i++){
            const u=x+floor(r()*15),v=y+floor(r()*9);
            box(u,v,1,3,'#418b39');box(u+1,v+2,2,1,'#599331');box(u-1,v,3,1,p);box(u,v-1,1,3,p);box(u,v,1,1,'#ffa91c');
          }
        }else if(z<.972){
          box(x,y,5,1,'#65a23c');box(x+1,y-1,3,1,'#a49c6b');box(x+1,y-2,2,1,'#ffdf95');
        }
      }else if(t<21&&z<.34){
        box(x,y,3,1,'#c9994d');box(x,y-1,2,1,'#f9df92');
      }
      if(t===25&&r()<.14){
        for(let j=0;j<4;j++){
          const a=x+floor(r()*9),b=y-floor(r()*4),h=3+floor(r()*7);
          box(a,b-h,1,h,'#397d43');box(a-1,b-h+2,1,h-3,'#77bc40');
          if(j%2)box(a,b-h-2,2,4,'#99582a');
        }
      }
      if(t>26&&t<30&&z<.012){
        box(x-3,y,8,3,'#198681');box(x-2,y-1,6,3,'#6fba4b');box(x-1,y-2,4,1,'#a3cd4e');box(x+2,y,2,1,'#198681');
        if(r()<.33){box(x,y-3,3,2,'#ffacbb');box(x+1,y-4,1,2,'#ffedf0');}
      }
    }
    this.pristine=surface(MX*2,MY*2)
    this.pristine.getContext('2d').drawImage(this.detail,0,0)
    for(const i of Object.keys(this.sim.edits))this.redetail(+i);
  }
  redetail(i){
    const x=X(i)+MX-8,y=Y(i)+MY-8,c=this.detail.getContext('2d');
    c.clearRect(x,y,16,16);
    if(this.sim.edits[i]==='water'||this.fields.has(i))return
    if(!this.sim.edits[i]){c.drawImage(this.pristine,x,y,T,T,x,y,T,T);return}
    c.fillStyle=this.sim.ground[i]==='grass'?'#58883c66':'#fff4b54a';
    for(let n=0;n<6;n++)c.fillRect(x+floor(hash2(i,n)*14),y+floor(hash2(n,i)*16),2,1);
  }
  refresh(cells){
    const dirty=new Set(cells)
    for(const i of cells){
      if(this.sim.list('wheat').some(o=>cell(o.x,o.y)===i))this.fields.add(i)
      else this.fields.delete(i)
      if(this.sim.edits[i]==='water')this.touchedWater.add(i)
      else this.touchedWater.delete(i)
      for(const j of [i-1,i+1,i-W,i+W])if(this.sim.edits[j]==='water')dirty.add(j)
    }
    for(const i of dirty)this.change(i)
  }
  change(i){
    this.repaint(X(i)+MX-8,Y(i)+MY-8,T,T);this.redetail(i);
  }
  map(){
    const c=this.minimap.getContext('2d'),s=this.sim,stride=W*2
    this.miniPixels??=c.createImageData(stride,H*2)
    this.bridgeCells=[]
    const pixels=new Uint32Array(this.miniPixels.data.buffer)
    const colors={broken:color('467d91'),water:color('22afcf'),sand:color('f1d67a'),grass:color('99cc54'),road:color('efc878'),bridge:color('c58a49')}
    for(let i=0;i<W*H;i++){
      if(s.ground[i]==='bridge')this.bridgeCells.push(i)
      const p=i%W*2+floor(i/W)*stride*2
      pixels[p]=pixels[p+1]=pixels[p+stride]=pixels[p+stride+1]=fog(s,i)?color('bdcbbe'):colors[s.ground[i]]
    }
    const building=color('a83d23'),wood=color('3a903f'),stone=color('858573'),crop=color('f5b941'),other=color('659d3d')
    for(const o of s.objects){
      if(fog(s,cell(o.x,o.y)))continue
      const h=widthInTiles(o.k),x=floor((o.x+MX)/8),y=floor((o.y+MY)/8)
      const tint=h?building:isTree(o.k)?wood:o.k==='rock'?stone:o.k==='wheat'?crop:other
      for(let j=-1;j<(h?4:2);j++)for(let a=-1;a<(h?5:2);a++){
        if(x+a<0||x+a>=stride)continue
        pixels[x+a+(y+j)*stride]=h&&j>=1&&j<=3&&a>=0&&a<4?color('ffe595'):tint
      }
    }
    c.putImageData(this.miniPixels,0,0)
  }
  bridges(c){
    const s=this.sim;
    const box=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h);};
    for(const i of this.bridgeCells){
      const x=X(i)-8,y=Y(i)-8;
      const vertical=(s.ground[i+W]==='bridge'||s.ground[i-W]==='bridge')&&s.ground[i+1]!=='bridge'&&s.ground[i-1]!=='bridge';
      c.save();c.translate(x+8,y+8);if(vertical)c.rotate(Math.PI/2);
      box(-8,-12,16,28,'#55382a');box(-8,12,16,4,'#23666580');
      for(let j=0;j<2;j++){
        const u=-8+j*8;
        box(u,-11,7,22,'#a4562d');box(u+1,-11,6,21,(i+j)%3?'#d68945':'#eb9d55');
        box(u+1,-10,1,20,'#f9b867');box(u+4,-6+j*5,1,7,'#b66737');
        for(const v of [-8,7])box(u+3,v,1,1,'#76351d');
      }
      for(const v of [-12,11]){
        box(-8,v-4,16,4,'#532f22');box(-8,v-3,16,2,'#c97339');box(-8,v-3,16,1,'#f4b959');
        if(i%2||vertical){box(-7,v-7,7,11,'#4e2f24');box(-6,v-6,5,9,'#965127');box(-6,v-6,5,3,'#ffca76');}
      }
      c.restore();
    }
  }
}
