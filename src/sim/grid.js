const W=96,H=72,T=16,MX=W*T/2,MY=H*T/2;
const floor=Math.floor,round=Math.round,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const cell=(x,y)=>clamp(floor((y+MY)/T),0,H-1)*W+clamp(floor((x+MX)/T),0,W-1);
const X=i=>i%W*T-MX+8,Y=i=>floor(i/W)*T-MY+8;
const dist=(a,b)=>Math.sqrt((a.x-b.x)**2+(a.y-b.y)**2);
const names='小禾 阿木 栗子 米娅 阿布 桃子 白露 阿川 小满 小石 麦芽 夏至 橘子 岚岚 松果 青山 朵朵 晨露 小葵 小九 南风 花卷 云朵 泡芙 栗秋 霜叶 皮皮 阿福 月白 小春 青苔 冬青'.split(' ');
const labels={tree:'阔叶树',pine:'松树',rock:'矿石',bush:'浆果丛',wheat:'麦田',home:'小木屋',mill:'风车磨坊',fence:'篱笆',camp:'篝火',chicken:'小鸡',rabbit:'野兔',sheep:'绵羊',grass:'草地',sand:'沙地',road:'小径',water:'水域',bridge:'木桥',person:'村民',clear:'清除',sun:'晴天',rain:'降雨',grow:'催生',erase:'清除',all:'自主',food:'食物',wood:'木材',stone:'石料',build:'建造',inspect:'观察',visit:'河边',repair:'补屋',pack:'装箱',gather:'围炉',tend:'浇水',grind:'磨粉'};
const pictures={tree:'tree0',pine:'pine0',rock:'rock0',bush:'bush0',wheat:'wheat3',home:'home0',mill:'mill',fence:'fence',camp:'fire1',chicken:'chicken0',rabbit:'rabbit0',sheep:'sheep0',grass:'grass',sand:'sand',road:'road',water:'water',bridge:'bridge',person:'person100',clear:'erase',sun:'sun',rain:'cloud',grow:'sprout',erase:'erase',food:'apple',wood:'wood',stone:'rock0',build:'home0',inspect:'cursor'};
const jobs={
  fetch:['领取材料','wood'],deliver:['搬运材料','wood'],construct:['按图施工','home0'],
  fireside:['围炉交心','heart'],outing:['相伴片刻','heart'],rendezvous:['应约相见','bell'],span:['修西河桥','bridge'],visit:['去河边','water'],
  grind:['送麦磨粉','flour'],gather:['围炉夜话','fire1'],pack:['封存冬粮','apple'],repair:['修缮房屋','home0'],
  reap:['收割麦子','apple'],pick:['采摘浆果','apple'],chop:['采集木材','wood'],mine:['采集石料','rock0'],
  sleep:['休息','moon'],eat:['吃东西','apple'],walk:['散步','sprout'],chat:['和伙伴聊天','heart'],build:['建造小屋','home0'],tend:['照料麦田','wheat3'],plant:['种下树苗','tree0']
};
function clockText(t) {
  const min=floor(t*3)%1440;
  return String(floor(min/60)).padStart(2,'0')+':'+String(min%60).padStart(2,'0');
}
function day(t){return floor(t/480)+1;}
const isAnimal=k=>['chicken','sheep','rabbit'].includes(k);
const isTree=k=>k==='tree'||k==='pine';
const radii={tree:13,pine:12,rock:10,bush:7,wheat:7,home:27,mill:25,fence:7,camp:15}
const radius=k=>radii[k]||5
const widthInTiles=k=>['mill','home'].includes(k)?1:0;
export { W, H, T, MX, MY, floor, round, clamp, cell, X, Y, dist, names, labels, pictures, jobs, clockText, day, isAnimal, isTree, radius, widthInTiles }
