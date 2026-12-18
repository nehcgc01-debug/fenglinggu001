import { leads } from './leads.js'
/* Windvale · Original pixel sprites, drawn on a one-pixel grid. */
export const Art = (() => {
  const art = {};
  let ctx, seed;
  const random = () => (seed = (Math.imul(seed,1664525)+1013904223)>>>0) / 4294967296;
  const num = (a,b) => a+Math.floor(random()*(b-a+1));
  const pick = a => a[num(0,a.length-1)];
  const ir = Math.round;
  function sprite(name,w,h,paint,s=37) {
    const c = document.createElement('canvas');
    c.width=w;c.height=h; art[name]=c;
    ctx=c.getContext('2d');ctx.imageSmoothingEnabled=false; seed=s;
    paint();
  }
  function box(x,y,w,h,col) {
    ctx.fillStyle=col;ctx.fillRect(ir(x),ir(y),ir(w),ir(h));
  }
  function dot(x,y,col,n=1){ box(x,y,n,n,col); }
  function line(x,y,u,v,col,n=1){
    const t=Math.max(Math.abs(ir(u)-ir(x)),Math.abs(ir(v)-ir(y)),1);
    for(let i=0;i<=t;i++)dot(x+(u-x)*i/t,y+(v-y)*i/t,col,n);
  }
  function oval(x,y,w,h,col){
    for(let i=-h;i<=h;i++){
      const d=ir(Math.sqrt(1-i*i/(h+.35)**2)*w);
      box(x-d,y+i,d*2+1,1,col);
    }
  }
  function shape(points,col){
    const ys=points.map(p=>p[1]);
    for(let y=Math.min(...ys);y<=Math.max(...ys);y++){
      let xs=[];
      points.forEach(([a,b],i)=>{
        const [u,v]=points[(i+1)%points.length];
        if((b<=y&&v>y)||(v<=y&&b>y)) xs.push(ir(a+(y-b)*(u-a)/(v-b)));
      });
      xs.sort((a,b)=>a-b);
      for(let i=0;i<xs.length;i+=2)box(xs[i],y,xs[i+1]-xs[i]+1,1,col);
    }
  }
  const edge='#412831',timber='#713c28',oak='#a9582c',cut='#e9a854',cream='#fff3bd';
  function rect(x,y,w,h,c,b=edge) {
    box(x,y,w,h,b);box(x+1,y+1,w-2,h-2,c);
  }
  const greens=[
    ['#263e36','#22543c','#2b703f','#46943a','#78b83d','#a8d946','#d0e95d'],
    ['#253d32','#285738','#467733','#72a434','#a7c63a','#cadd48','#f4eb67'],
    ['#193b39','#1b5546','#25734b','#399849','#68b944','#94d94a','#c4e967'],
    ['#173639','#194641','#225d46','#2c794b','#469d4c','#74bf51','#a2cf56']
  ];
  // Layered, scalloped crowns with little leaf clusters.
  function leaves(x,y,w,h,p,level=0){
    const lobes=[[0,0,w,h]];
    for(let a=0;a<6.22;a+=.38+random()*.42){
      const r=num(2,Math.max(3,ir(w*.45)));
      lobes.push([ir(Math.cos(a)*(w-r*.65)),ir(Math.sin(a)*(h-r*.6)),r,r]);
    }
    for(const [u,v,a,b] of lobes)oval(x+u,y+v,a+1,b+1,p[level?1:0]);
    for(const [u,v,a,b] of lobes)oval(x+u,y+v,a,b,p[1+level]);
    for(const [u,v,a,b] of lobes){
      if(v<h*.75)oval(x+u-1,y+v-1,Math.max(a-1,1),Math.max(b-1,1),p[2+level]);
    }
    for(let i=0;i<w*h*.31;i++){
      const a=random()*6.28,r=Math.sqrt(random());
      const u=ir(r*w*.93*Math.cos(a)),v=ir(r*h*.95*Math.sin(a));
      let c=3+level;
      if((v+u*.38)>h*.4)c-=1;
      if((v+u*.38)<-h*.3)c+=1;
      if(random()<.2)c-=1;
      const k=num(1,3);
      box(x+u-1,y+v,k+1,2,p[c]);box(x+u,y+v-1,k,1,p[c]);
      if(random()<.3)box(x+u,y+v-1,2,1,p[c+1]);
    }
  }
  for(let j=0;j<6;j++)sprite('tree'+j,52,56,()=>{
    const p=greens[j%3];
    for(let t=0;t<2;t++){
      const col=t?timber:edge;
      line(24,49,24,23,col,7-t*2);
      line(26,45,16,52,col,3-t);
      line(27,45,35,52,col,3-t);
      line(26,42,14,31,col,4-t);
      line(28,42,37,31,col,4-t);
    }
    box(25,36,2,14,oak);line(24,48,20,51,cut);box(24,50,7,3,timber);
    line(24,42,24,47,cut);box(27,40,2,9,'#582e25');dot(23,43,oak);
    leaves(26,27,16,11,p);
    leaves(37,27,9,9,p);
    leaves(15,27,10,9,p,1);
    leaves(27,29,8,9,p);
    leaves(36,18,9,8,p,1);
    leaves(15,18,9,8,p,1);
    leaves(25,14,11,10,p,1);
    for(let i=0;i<26;i++){
      const x=num(12,35),y=num(7,28);
      box(x,y,2,1,p[5]);dot(x+1,y-1,p[5]);dot(x-1,y+1,p[3]);
    }
    if(j===3||j===4)for(const [x,y] of [[9,24],[21,31],[33,22],[23,14],[41,28],[15,17]]){
      oval(x,y,2,2,'#813220');box(x-1,y-2,3,4,'#ee4e27');dot(x-1,y-1,'#ffd55c');dot(x+1,y-3,p[6]);
    }
  },229+j*382);
  for(let j=0;j<3;j++)sprite('pine'+j,40,62,()=>{
    const p=greens[3];
    rect(17,39,7,21,timber);box(18,52,2,6,oak);
    line(18,56,14,59,edge,2);line(22,56,25,59,edge,2);
    for(let s=0;s<4;s++){
      const y=46-s*9,w=17-3*s;
      const pts=[[20,Math.max(2,y-w-10)],[20+w-3,y-8],[20+w-6,y-9],[20+w,y],[20+w-5,y],[20+w-4,y+3],[24,y+2],[20,y+5],[15,y+2],[20-w+4,y+3],[20-w+5,y],[20-w,y],[20-w+6,y-9],[20-w+3,y-8]];
      shape(pts,p[0]);shape(pts.map(([u,v],i)=>[u+Math.sign(20-u),v+(i?-2:1)]),p[2]);
      for(let k=-w+2;k<=w-2;k++){
        const h=ir(y-Math.abs(k)*.97*-1-w-5),l=num(2,5);
        const tone=k<0?4:k<4?3:2;
        box(20+k,h,1,l+4,p[tone]);box(20+k,h,1,l,p[k<1?5:4]);
        if(random()<.5)dot(20+k,h+l+2,p[tone+1]);
      }
      line(20-w+2,y-2,17,y-w-2,p[4]);line(20-w+5,y-5,17,y-w-3,p[5]);
    }
    line(20,3,17,11,p[5]);line(20,5,22,11,p[3]);dot(20,3,p[6]);
  },2152+j);
  for(let i=0;i<5;i++)sprite('bush'+i,26,21,()=>{
    const p=greens[i%3];leaves(8,12,5,5,p);leaves(17,13,5,4,p);leaves(13,9,6,5,p,1);
    if(i===0||i===3)for(let j=0;j<11;j++){
      const x=num(5,20),y=num(7,15);
      dot(x,y,'#882b28',3);dot(x,y,'#ef4033',2);dot(x,y,'#ff9a53');
    }
  },432+i);
  function stone(x,y,w,h,metal=false){
    const c=metal?['#373343','#525269','#76748a','#aaa9af','#dcd9ca']:['#3e3b43','#605565','#87797b','#b1a39b','#e3d6b9'];
    const pts=[[x-w,y-1],[x-w+1,y-h+4],[x-ir(w*.34),y-h],[x+ir(w*.6),y-h+1],[x+w,y-ir(h*.48)],[x+w,y-2],[x+ir(w*.5),y+1],[x-ir(w*.5),y+1]];
    shape(pts,c[0]);shape(pts.map(([a,b],i)=>[a+Math.sign(x-a),b+(i<5?1:-1)]),c[1]);
    shape([[x-w+1,y-2],[x-w+2,y-h+4],[x-ir(w*.34),y-h+1],[x+ir(w*.6),y-h+2],[x+2,y-2]],c[2]);
    shape([[x-w+2,y-h+5],[x-ir(w*.34),y-h+1],[x+ir(w*.6),y-h+2],[x+1,y-ir(h*.51)]],c[3]);
    line(x-w+2,y-h+4,x-ir(w*.34),y-h+1,c[4]);dot(x-1,y-h+1,c[4],2);
    dot(x+1,y-4,c[1]);dot(x-3,y-3,c[3]);
  }
  for(let j=0;j<3;j++)sprite('rock'+j,34,26,()=>{
    stone(16,20,11,16+j,j!==2);stone(24,23,8,10,j!==2);stone(7,22,6,8,j!==2);
    if(j===1)for(let i=0;i<5;i++){const x=num(9,20),y=num(8,15);dot(x,y,'#c07832',3);dot(x,y,'#ffd562',2);dot(x,y,cream);}
  });
  function windowPane(x,y,w,h){
    rect(x-1,y-1,w+2,h+2,timber);rect(x,y,w,h,'#3d3944');
    box(x+1,y+1,w-2,h-3,'#f8ac43');box(x+1,y+1,w-2,2,'#ffdf72');
    box(x+ir(w/2),y,1,h,timber);box(x,y+ir(h/2),w,1,timber);
    rect(x-2,y+h,w+4,3,oak);
  }
  function brickwork(x,y,w,h){
    rect(x,y,w,h,'#695657');
    for(let j=0;j<h-2;j+=4)for(let i=(j%8?2:0);i<w-4;i+=6){
      const c=pick(['#aa8a79','#9a7867','#c1a182']);
      box(x+1+i,y+j+1,Math.min(w-2-i,5),Math.min(3,h-2-j),c);
      box(x+1+i,y+j+1,3,1,'#ecd09f');
    }
  }
  function pot(x,y){
    rect(x-3,y-4,7,5,oak);box(x-2,y-3,3,2,'#e88139');
    for(let i=0;i<9;i++)dot(x+num(-4,2),y+num(-8,-5),pick(['#305331','#70973b','#93bb3d']),2);
    dot(x-3,y-8,'#ed3d28',2);dot(x+1,y-9,'#fff6a4',2);
  }
  const roofs=[
    ['#66272a','#8c3527','#b84229','#d65229','#eb692e','#ff9842','#ffc066'],
    ['#65232a','#862231','#ad3029','#cf3926','#e84d2c','#f07b35','#ffab4e'],
    ['#663121','#8e3a22','#ae4f24','#ca6825','#ec8c2c','#ffb636','#ffda5d']
  ];
  function tiles(x,y,w,n,p){
    for(let j=0;j<n;j++){
      const b=y+j*4;
      const l=x-2*j;
      box(l,b,w+4*j,5,p[0]);
      for(let i=0;i<w+4*j-2;){
        const a=num(4,7),len=Math.min(a,w+4*j-2-i),c=num(2,4);
        box(l+1+i,b,len,3,p[c]);box(l+1+i,b,len,1,p[5]);
        box(l+1+i,b,1,3,p[1]);box(l+2+i,b+3,len-1,1,p[1]);i+=a;
      }
      dot(l+2,b,p[6]);box(l+w+4*j-3,b,3,4,p[1]);
    }
  }
  for(let j=0;j<3;j++)sprite('home'+j,68,66,()=>{
    const roof=roofs[j];
    rect(7,27,54,35,timber);
    box(9,32,50,23,'#efb871');box(9,32,50,9,'#c07b48');
    brickwork(6,55,56,8);box(7,55,54,2,timber);
    for(const x of [8,35,57]){rect(x,34,4,23,oak);box(x+1,39,1,15,cut);}
    windowPane(43,42,10,10);
    rect(46,5,10,20,'#a87b65');brickwork(47,6,8,17);rect(45,3,12,5,'#ac6e4d');box(46,4,10,1,'#ecc196');
    rect(2,31,64,6,timber);box(2,32,63,2,oak);box(6,36,56,2,edge);
    tiles(14,10,40,6,roof);
    rect(11,8,44,5,roof[4]);box(12,9,42,1,roof[6]);
    for(let x=15;x<54;x+=6)box(x,9,1,3,roof[1]);
    // Protruding gable
    const g=22;
    shape([[g,10],[42,37],[37,37],[37,61],[7,61],[7,37],[2,37]],edge);
    box(9,35,26,24,'#ffe0a1');
    shape([[g,14],[38,37],[6,37]],'#ffc57c');
    for(let i=0;i<16;i++)box(num(10,32),num(39,57),2,1,'#eeb574');
    for(const x of [8,33]){rect(x,33,4,28,oak);box(x+1,37,1,21,cut);}
    rect(9,34,26,4,oak);line(11,43,17,37,timber,2);line(27,37,33,43,timber,2);
    rect(g-2,16,5,20,oak);
    for(const s of [-1,1]){
      line(g-1,12,g+s*19-1,34,edge,5);line(g-1,12,g+s*19-1,34,timber,3);
      line(g-2,9,g+s*19-2,31,edge,5);line(g-1,10,g+s*19-1,32,roof[4],3);
      line(g,10,g+s*19,32,roof[6]);
      for(let k=1;k<6;k++)line(g+s*ir(k*3.2),10+k*4,g+s*ir(k*3.2)-s,12+k*4,roof[1]);
    }
    windowPane(18,24,8,8);
    rect(15,41,15,20,timber);rect(16,42,13,18,'#482533');
    box(18,44,9,16,'#964126');
    for(let i=0;i<3;i++)box(18+i*3,44,1,15,'#cb7134');
    box(18,49,9,1,timber);dot(24,52,'#ffc65b',2);
    rect(13,59,19,5,'#af8774');box(14,60,17,1,'#f6d295');
    pot(37,62);pot(9,62);
    if(j!==1)for(let n=0;n<16;n++){
      const x=num(41,57),y=num(53,56);dot(x,y,pick(['#456434','#78a131','#90bc36']),2);
      if(n%2)dot(x,y-1,pick(['#ffe051','#fb5333']),2);
    }
  },752+j);
  sprite('mill',70,92,()=>{
    shape([[21,25],[49,25],[59,86],[11,86]],edge);
    shape([[23,25],[47,25],[56,84],[14,84]],'#ffdc97');
    for(let y=32;y<84;y++){
      const x=47+ir((y-25)*.16);
      box(x-8,y,9,1,'#dfa067');box(x-3,y,4,1,'#af6947');
    }
    for(let i=0;i<70;i++)box(num(22,46),num(35,82),num(2,4),2,pick(['#f9c680','#ffe6a4','#e7b16c']));
    brickwork(12,78,46,9);
    for(const [x,y,w] of [[16,38,38],[11,58,48],[14,75,42]])rect(x,y,w,4,oak);
    windowPane(31,44,8,9);
    for(const s of [-1,1])line(34+s*22,61,34+s*15,71,timber,2);
    rect(27,65,16,22,timber);rect(29,67,12,18,oak);
    for(let x=31;x<41;x+=3)box(x,68,1,16,cut);
    line(30,82,38,70,timber,2);rect(25,85,20,4,'#c79364');
    for(let x=9;x<=61;x+=6){rect(x,50,3,10,timber);dot(x+1,51,cut);}
    rect(7,49,56,3,cut);rect(6,58,58,4,oak);box(7,59,56,1,cut);
    rect(13,29,44,7,oak);
    tiles(27,7,16,7,roofs[1]);rect(26,6,18,4,cut);rect(33,1,4,6,oak);
    pot(17,88);
  });
  // Windmill sails are rotated in the renderer.
  sprite('vane',14,42,()=>{
    rect(2,0,11,32,timber);box(3,1,9,30,'#fff5c2');
    for(let y=2;y<32;y+=6){box(3,y+3,10,2,'#c28d56');box(4,y+3,8,1,'#e3bd80');}
    rect(1,0,4,42,oak);box(2,1,1,40,cut);
  });
  sprite('fence',20,17,()=>{
    rect(0,6,20,4,oak);rect(0,12,20,4,oak);box(1,7,18,1,'#f1b95c');box(1,13,18,1,cut);
    rect(7,2,6,15,oak);box(8,3,2,12,cut);box(8,2,4,2,'#ffda88');dot(10,7,timber);dot(10,13,timber);
  });
  sprite('camp',36,31,()=>{
    oval(18,22,16,7,'#7f573b');oval(18,21,14,6,edge);
    for(let i=0;i<10;i++){
      const t=i*.628;stone(ir(18+Math.cos(t)*14),ir(23+Math.sin(t)*6),3,4,false);
    }
    for(const [x,y,u,v] of [[10,15,23,22],[22,15,10,22]]){
      line(x,y,u,v,edge,5);line(x+1,y,u+1,v,timber,3);dot(u+1,v+1,cut,3);
    }
  });
  for(let j=0;j<4;j++)sprite('fire'+j,18,24,()=>{
    shape([[9,0],[13,10],[16,6+j],[17,17],[13,22],[6,22],[1,17],[3,8-j],[6,12],[9-j,6]],'#df421e');
    shape([[9+j,4],[12,14],[15,11],[15,18],[12,22],[6,22],[3,16],[5,12],[7,15]],'#ff8f18');
    oval(9,17,4,5,'#ffda22');oval(9,19,2,3,'#ffff95');
    dot(5,2+j,'#ffca35',2);dot(14,6-j,'#ffcd35');
  });
  for(let j=0;j<4;j++)sprite('wheat'+j,16,23,()=>{
    for(let r=0;r<3;r++)for(let i=0;i<6;i++){
      const x=num(1,14),y=12+r*4+num(-1,1),h=num(3,5)+2*j;
      const p=j===3?['#954f17','#d58a18','#ffca2d','#ffec6d']:['#456031','#80932c','#bacf39','#e3ed78'];
      box(x,y-h,1,h,p[0]);line(x,y-2,x+num(-2,2),y-5,p[1]);
      box(x-1,y-h,3,h-3,p[1]);box(x-1,y-h,2,h-4,p[2]);box(x-1,y-h,1,2,p[3]);
      dot(x+1,y-h-1,p[3]);
    }
  },30);
  const clothes=[['#266489','#4cb9d7'],['#933336','#f4553d'],['#3f7645','#8cc441'],['#6a4592','#c888ee'],['#b05a2b','#f7a734'],['#326c74','#43c09c'],['#a23563','#ff8e9b'],['#4d4e83','#8393d6']];
  const hairs=[['#6b3625','#be632b'],['#97411f','#ed762e'],['#462d30','#804538'],['#393043','#5b495b'],['#ab6029','#ffbf4e'],['#daaf76','#fff2c1'],['#532f29','#9c4432'],['#482a2c','#794639']];
  for(let i=0;i<8;i++)for(let k=0;k<3;k++)for(let back=0;back<=1;back++)
    sprite('person'+i+k+back,20,25,()=>{
      const [c,a]=clothes[i],[h,v]=hairs[i],skin=i===2||i===7?'#e69754':'#ffca88';
      const y=k===0?1:0;
      for(const x of [5,11]){rect(x,19,4,(x===5?k===2:k===1)?4:6,'#784333');}
      rect(4,12+y,12,9,c);box(5,14+y,10,4,a);box(6,20+y,8,1,timber);
      if(!back){box(8,14+y,4,3,cream);dot(9,18+y,'#fff6b3',2);}
      for(const x of [2,14]){
        rect(x,15+y,4,6,c);box(x+1,16+y,2,2,a);box(x+1,18+y,2,2,skin);
      }
      if(i===1||i===3||i===6)for(const x of [1,15]){rect(x,9+y,4,8,h);dot(x+1,14+y,a,2);}
      rect(3,5+y,14,10,h);rect(5,9+y,10,7,h);
      rect(2,5+y,16,5,h);rect(4,3+y,12,7,h);box(6,2+y,7,2,edge);
      box(5,4+y,10,4,v);box(3,6+y,13,4,h);box(6,3+y,6,2,v);
      box(5,5+y,3,2,v);dot(12,5+y,v,2);dot(7,4+y,cut);
      if(!back){
        box(5,9+y,10,5,skin);box(6,13+y,8,2,skin);box(6,8+y,5,1,skin);box(11,8+y,2,2,h);
        for(const x of [7,12])box(x,10+y,1,3,edge);
        dot(5,12+y,'#f28c64');dot(14,12+y,'#f28c64');
      }else{box(4,7+y,12,6,h);box(6,11+y,8,4,h);box(5,9+y,3,2,v);}
      if(i===4){
        rect(3,y,14,6,'#4d7556');box(5,y+1,10,2,'#9db963');box(4,y+3,12,2,'#88432a')
        rect(1,5+y,18,3,'#647e37');box(3,6+y,13,1,'#b5c45f');dot(14,2+y,'#fff4ab',2)
      }else if(i===0){
        rect(4,y,12,6,cut);box(6,y+1,8,2,'#ffdb61');box(5,y+3,10,2,'#c54924');
        rect(0,5+y,20,3,cut);box(2,6+y,14,1,'#ffdc71');
      }else if(i===1||i===6){dot(14,4+y,'#ec4447',4);dot(15,5+y,'#ffd851',2);}
      else if(i===2||i===7){box(3,6+y,14,2,a);dot(2,7+y,c,3);}
    });
  for(let k=0;k<2;k++){
    sprite('chicken'+k,15,15,()=>{
      box(4,11,1,3,'#c35d1b');box(8,11,1,3-k,'#c35d1b');
      oval(8,9,5,3,edge);oval(8,9,4,2,'#fff2cf');
      rect(2,3,7,8,'#fffbde');box(3,2,5,2,'#e5351c');dot(4,1,'#ff3921',2);
      box(0,7,3,2,'#f48a16');dot(4,5,edge);dot(3,9,'#ed4230',2);
      dot(12,5,edge,3);dot(12,6,'#ffefcc',2);box(7,9,4,2,'#e6c391');box(6,8,4,2,'#fffceb');
    });
    sprite('sheep'+k,25,21,()=>{
      for(const x of [5,10,16,19])box(x,14,3,(x%2?k:1-k)?7:5,edge);
      oval(14,10,10,8,edge);oval(14,10,9,7,'#ddbc97');
      for(const [x,y] of [[10,6],[14,4],[19,6],[21,10],[17,12],[11,12]]){
        oval(x,y,4,4,edge);oval(x,y,3,3,'#fff4db');
      }
      oval(15,9,7,5,'#fff8e8');oval(7,11,6,6,edge);oval(7,11,5,5,'#73524b');
      box(0,7,4,3,edge);box(11,7,4,3,edge);dot(4,10,'#fff9de',2);dot(9,10,'#fff9de',2);
      box(6,14,3,1,edge);oval(7,6,5,3,edge);oval(7,6,4,2,'#fffadf');
    });
    sprite('rabbit'+k,15,17,()=>{
      for(const x of [3,7]){rect(x,0,4,9,'#fff3db');box(x+1,2,1,4,'#fa9681');}
      oval(9,11,5,5,edge);oval(9,11,4,4,'#f1dfcb');
      oval(5,10,5,4,edge);oval(5,10,4,3,'#fffdeb');dot(3,9,edge);dot(1,11,'#fa9681');
      dot(12,9,'#fff3db',3);box(3,15,4,2,edge);
    });
  }
  sprite('grass',26,27,()=>{
    shape([[1,6],[13,1],[24,6],[24,20],[13,26],[1,20]],edge);
    for(let x=2;x<24;x++){
      const t=ir(Math.abs(x-13)*.46);
      box(x,11-t,1,13,x<13?'#b96730':'#803c25');
      for(let i=0;i<2;i++)dot(x,num(15,22)-t,x<13?'#e99c4e':'#a35028');
      box(x,11-t,1,num(4,6),'#5b3c21');box(x,10-t,1,num(3,5),x<13?'#64a72d':'#397232');
      box(x,2+t,1,10-2*t,x<13?'#bcea4d':'#8cd93a');
      dot(x,10-t,'#ccf261');
    }
    for(let i=0;i<10;i++)box(num(6,18),num(5,8),2,1,'#67b732');
  });
  for(const kind of ['sand','road'])sprite(kind,26,27,()=>{
    const p=kind==='sand'?['#f7d384','#ffe6a2','#d19347','#b5733d']:['#93c846','#b9df55','#9d6034','#743f24'];
    shape([[1,6],[13,1],[24,6],[24,20],[13,26],[1,20]],edge);
    for(let x=2;x<24;x++){
      const t=ir(Math.abs(x-13)*.46);
      box(x,11-t,1,13,x<13?p[2]:p[3]);dot(x,13-t,p[1]);dot(x,16-t,p[3]);
      box(x,2+t,1,10-2*t,x<13?p[1]:p[0]);
      if(kind==='road'&&x>5&&x<20)box(x,7-ir((x-13)*.43)-2,1,4,'#f6c876');
    }
    for(let i=0;i<7;i++)dot(num(6,18),num(5,9),'#dd9d51');
  });
  sprite('bridge',26,26,()=>{
    for(let j=0;j<6;j++){
      const y=10-Math.floor(Math.sin(j/5*Math.PI)*3);
      rect(1+4*j,y,4,10,oak);box(2+4*j,y+1,2,4,cut);
      if(j%2===0||j===5){rect(1+j*4,y-5,4,8,timber);box(2+j*4,y-4,2,2,'#ffd576');}
    }
    line(2,8,11,5,cut,2);line(11,5,22,8,cut,2);
  });
  sprite('water',26,26,()=>{
    shape([[1,10],[24,10],[24,20],[13,25],[1,20]],'#183950');
    for(let y=18;y>=6;y-=6){
      const p=[[2,y+1],[6,y-3],[9,y-3],[14,y],[17,y],[20,y-3],[23,y-3],[23,y+2],[13,y+6],[2,y+2]];
      shape(p,'#1166b6');shape(p.map(([x,v],i)=>[x,v+(i<7?0:-2)]),'#22b1ef');
      for(let i=0;i<6;i++)line(...p[i],...p[i+1],'#aeffff',2);
    }
  });
  sprite('apple',24,25,()=>{
    line(11,9,14,1,edge,3);oval(17,5,5,3,'#31552c');line(14,6,19,3,'#b2e334',2);
    for(const x of [8,15])oval(x,15,7,8,edge);
    oval(8,15,6,7,'#e32b25');oval(15,15,6,7,'#b51d24');oval(12,14,7,6,'#ed3825');
    oval(8,13,5,5,'#ff5432');box(6,10,4,2,'#ffba72');dot(5,12,cream,2);
  });
  sprite('wood',28,26,()=>{
    for(const [x,y] of [[6,19],[16,20],[11,12]]){
      line(x-4,y-4,x+2,y-9,edge,10);line(x-3,y-3,x+3,y-8,oak,8);
      line(x-2,y-4,x+4,y-8,cut,3);line(x+4,y,x+9,y-4,timber,2);
      oval(x,y,5,5,edge);oval(x,y,4,4,cut);oval(x,y,2,2,oak);dot(x,y,cream);
    }
  });
  sprite('people',30,26,()=>{
    for(const [x,y,a] of [[14,-1,1],[1,2,0]]){ctx.drawImage(art['person'+a+'00'],1,2,18,19,x,y+1,16,20);}
  });
  sprite('cursor',28,28,()=>{
    const pts=[[4,1],[23,15],[15,16],[21,24],[16,27],[10,18],[4,24]];
    shape(pts,edge);shape([[6,5],[18,14],[12,15],[18,23],[16,24],[10,15],[6,19]],'#fff6d1');
    shape([[6,5],[16,13],[10,13],[6,17]],'#ffffff');
  });
  sprite('erase',28,28,()=>{
    shape([[2,15],[15,2],[19,2],[27,10],[27,13],[15,25],[10,25],[2,18]],edge);
    shape([[4,16],[16,4],[18,4],[25,11],[25,12],[14,23],[11,23]],'#f07170');
    line(6,16,16,6,'#ffa899',3);line(15,20,23,12,'#c84563',2);
    shape([[4,16],[9,11],[18,20],[14,23],[11,23]],'#fff6d3');line(12,22,15,19,'#b9acaa',2);
    box(19,23,7,2,edge);
  });
  sprite('cloud',30,29,()=>{
    for(let n=0;n<2;n++)for(const [x,y,r] of [[8,12,7],[14,8,8],[22,12,7]]){
      oval(x,y,r-n,r-n,n?'#a0bcd5':'#2a3349');if(n)oval(x,y-2,r-2,r-3,'#f1fdff');
    }
    shape([[14,10],[23,10],[17,17],[23,17],[8,29],[12,21],[7,21]],edge);
    shape([[15,11],[20,11],[14,18],[19,18],[11,25],[14,20],[10,20]],'#ffce2d');
    line(15,12,12,18,'#fff58c');
  });
  sprite('sun',27,27,()=>{
    for(let i=0;i<8;i++)line(12+10*Math.cos(i*.7854),12+10*Math.sin(i*.7854),12+12*Math.cos(i*.7854),12+12*Math.sin(i*.7854),'#ffb62d',3);
    oval(13,13,8,8,'#f38c16');oval(13,12,7,7,'#ffd535');oval(12,11,5,5,'#ffea5f');dot(10,9,cream,3);
  });
  sprite('moon',23,23,()=>{
    oval(11,11,10,10,'#ffbb46');oval(11,10,9,9,'#ffec8a');ctx.globalCompositeOperation='destination-out';oval(15,7,9,9,'#000');
  });
  sprite('heart',20,19,()=>{
    const pts=[[1,4],[4,1],[8,1],[10,4],[12,1],[16,1],[19,4],[19,9],[10,18],[1,9]];
    shape(pts,'#6c2730');shape(pts.map(([x,y])=>[x+Math.sign(10-x)*2,y+(y<=4?2:-2)]),'#ee4445');
    box(5,4,3,2,'#fff6cc');
  });
  sprite('book',25,24,()=>{
    line(5,5,20,2,'#6f3925',16);rect(3,3,19,19,'#c5652f');rect(4,4,17,14,'#e79440',timber);
    box(5,18,16,2,'#ffe3a4');box(6,4,2,13,timber);box(10,8,9,2,'#ffe796');box(10,12,6,1,cream);
    box(15,17,3,6,'#e33328');
  });
  sprite('sprout',21,21,()=>{
    line(10,18,10,8,'#518835',2);oval(6,9,5,4,'#95ca37');oval(15,6,5,4,'#72ba36');line(12,8,17,4,'#cced50',2);line(4,8,8,10,'#ddf560',2);
  });
  sprite('egg',16,18,()=>{oval(8,10,6,7,edge);oval(8,10,5,6,'#ffd794');oval(7,8,4,5,'#fff8d4');dot(6,5,'white',2)})
  sprite('wool',20,19,()=>{
    for(const [x,y] of [[6,12],[13,12],[10,6]]){oval(x,y,6,6,edge);oval(x,y,5,5,'#edd8ba');oval(x-1,y-1,4,4,'#fff6de')}
    line(9,7,11,7,'#b78a68');line(11,7,11,9,'#b78a68')
  })
  sprite('flour',19,22,()=>{
    oval(9,14,8,7,edge);oval(9,14,7,6,'#ead19d');rect(4,2,11,7,cream)
    box(3,7,13,2,oak);line(8,17,12,11,oak,2);dot(8,12,cut,2)
  })
  sprite('wagon',36,30,()=>{
    line(0,21,13,21,edge,2)
    rect(5,12,30,11,oak);rect(6,4,27,15,'#f1c28b')
    rect(9,2,20,3,cut);box(10,4,19,2,'#ffe5ae')
    box(7,7,25,11,'#c25c36')
    for(let i=0;i<5;i++){
      const x=5+6*i
      rect(x,6,6,7,i%2?cream:'#e15534')
      box(x+1,7,4,2,i%2?'#fff9e3':'#ff9959')
      box(x+1,12,4,2,i%2?cut:'#aa362a')
    }
    rect(10,14,5,5,cream);rect(24,14,5,5,cream)
    rect(18,15,4,6,timber);box(6,20,27,1,cut)
    for(const x of [11,28]){
      oval(x,24,5,5,edge);oval(x,24,3,3,cut)
      box(x-2,23,5,3,oak);dot(x,24,cream)
    }
  })
  sprite('mule',34,30,()=>{
    const grey='#777584',light='#b9b5ad'
    for(const x of [8,13,20,25]){box(x,18,3,10,edge);box(x,19,2,7,grey)}
    line(29,12,32,22,edge,2);box(31,21,3,4,edge)
    oval(19,15,11,6,edge);oval(19,15,10,5,grey)
    rect(13,9,12,9,'#ba3927');box(14,15,10,1,'#ffc959');rect(15,6,9,6,cut)
    rect(8,8,5,11,grey);rect(4,1,3,8,light);line(11,6,14,1,edge,3);line(12,6,14,2,light)
    rect(3,6,9,9,grey);rect(0,12,9,6,light);box(3,8,2,5,light)
    box(6,9,2,2,edge);dot(2,14,edge);box(8,12,2,5,'#cb4b32');dot(9,17,cream,2)
  })
  sprite('cake',24,24,()=>{
    for(const [x,y] of [[10,14],[14,9]]){
      oval(x,y,9,7,edge);oval(x,y,8,6,oak);oval(x,y-1,8,5,cut);oval(x,y-2,7,4,'#ffdb85')
      for(let j=-4;j<6;j+=4)line(x+j,y,x+j+2,y-4,oak)
    }
  })
  sprite('coal',24,24,()=>{
    for(const [x,y] of [[11,6],[5,10],[18,9],[12,11]]){
      oval(x,y,5,4,edge);oval(x,y-1,4,3,'#58505c');box(x-2,y-3,4,1,'#9593ac')
    }
    rect(3,11,18,11,oak);rect(1,10,22,4,cut)
    for(let i=4;i<21;i+=4)box(i,14,2,6,cut)
    box(3,17,18,2,timber)
  })
  sprite('nails',24,24,()=>{
    for(const [x,y] of [[4,9],[11,5],[18,8]]){
      line(x+2,y,x-2,y+13,edge,3);line(x+2,y,x-2,y+12,'#9a9caf',2)
      rect(x-3,y-3,9,5,'#bcc4ce');box(x-2,y-2,6,1,cream)
    }
  })
  sprite('soup',24,24,()=>{
    rect(7,18,10,5,edge);oval(12,14,10,7,edge);oval(12,14,9,6,'#239496')
    oval(12,12,11,5,edge);oval(12,12,10,4,cream);oval(12,12,8,3,'#d8672a')
    dot(8,11,'#8cac30',2);dot(13,12,'#ffd453',2);line(16,11,22,5,timber,2)
    for(const x of [8,13]){line(x,6,x+2,4,cream);line(x+2,4,x,1,cream)}
  })
  sprite('kit',24,24,()=>{
    rect(7,2,10,7,timber);box(9,4,6,4,cream)
    rect(2,6,20,16,oak);rect(1,6,22,8,cut)
    box(3,7,18,2,'#ffda8b')
    for(const x of [6,16]){box(x,7,2,14,timber);rect(x-1,12,4,5,cream)}
  })
  sprite('felt',24,24,()=>{
    rect(2,5,20,16,'#40908e');rect(1,4,21,12,'#69bbb2')
    box(3,5,18,2,'#aff3cf');box(3,12,18,2,cream)
    rect(9,4,5,17,'#d34b34');box(10,6,2,8,'#ffad60');box(3,17,5,2,'#23556a')
  })
  sprite('lantern',24,26,()=>{
    const ink='#4c2631',red='#b34131',gold='#ffc359'
    oval(12,20,11,3,ink);oval(12,19,10,2,'#e27348')
    box(4,5,16,15,ink);box(6,3,12,18,ink)
    box(5,6,14,12,red);box(7,5,10,14,'#ff863e')
    box(8,7,8,10,gold);box(10,8,4,8,'#fff5aa')
    box(9,11,6,3,'#fffecc');box(6,6,1,11,gold);box(17,6,1,11,gold)
    box(7,2,10,3,ink);box(8,3,8,1,gold);box(10,0,4,3,ink)
    box(7,18,10,1,red);box(8,20,8,1,gold)
    line(1,17,5,20,gold);line(22,17,18,20,gold)
    box(7,24,10,1,gold)
  })
  sprite('bell',24,42,()=>{
    line(11,0,11,10,edge,2);rect(9,6,6,5,cut)
    shape([[3,21],[5,16],[6,11],[9,8],[15,8],[18,11],[19,16],[21,21]],edge)
    shape([[5,19],[7,12],[10,10],[14,10],[17,12],[19,19]],'#d87830')
    box(8,12,8,6,'#ffcd5c');box(8,12,2,4,cream);rect(2,19,20,5,cut);box(4,20,15,1,'#ffef98')
    line(11,23,11,32,timber,2);dot(10,24,edge,4);dot(11,24,cut,2)
    rect(9,29,6,12,'#319895');box(10,30,2,9,'#83e3c2');box(9,30,6,2,'#e46441')
  })
  sprite('broken',16,24,()=>{
    for(let n=0;n<2;n++){
      const y=num(4,16)
      rect(n*8,y,7,22-y,timber);box(n*8+1,y+1,5,2,cut)
      dot(n*8+3,19,edge)
    }
    box(0,21,16,3,edge);box(0,21,16,1,oak)
  })
  sprite('fog',32,32,()=>{
    box(0,0,32,32,'#abbfbb')
    for(let n=0;n<40;n++)box(num(0,30),num(0,31),num(2,15),num(1,3),pick(['#c2d1c7','#b7c9c5','#a1babc']))
  })
  leads({sprite,rect,box,dot,line,oval})
  return art;
})();
