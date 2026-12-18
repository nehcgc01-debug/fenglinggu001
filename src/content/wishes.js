import { B } from './balance.js'
// need is evaluated only at a wish interval. A reachable, available target suppresses the wish.
export const wishes = {
  home:{draft:true,icon:'home0',text:'想有一间能安睡的小屋',need:(s,p)=>s.capacity()<=s.people.length||p.energy<B.wishes.tired,missing:(s,p)=>s.capacity()<=s.people.length||!s.list('home').some(o=>s.route(p,o))},
  rain:{draft:true,icon:'cloud',text:'盼一场雨，麦苗都渴了',need:s=>s.list('wheat').filter(o=>o.growth<B.wishes.dry).length>=B.dryFields,missing:s=>!s.rain},
  bridge:{draft:true,icon:'bridge',text:'想过河看看西岸',need:(s,p)=>p.traits.includes('好奇')||p.mood<B.wishes.lonely,missing:(s,p)=>!s.route(p,{x:-280,y:8})},
  camp:{draft:true,icon:'fire1',text:'想围着火，听大家说话',need:(s,p)=>s.t%B.day>B.wishes.dusk||p.mood<B.wishes.quiet,missing:(s,p)=>!s.list('camp').some(o=>s.route(p,o))},
  sheep:{draft:true,icon:'sheep0',text:'好想有一只绵羊作伴',need:(s,p)=>p.mood<B.wishes.lonely||p.traits.includes('亲和'),missing:s=>!s.animals.some(a=>a.k==='sheep')},
  food:{draft:true,icon:'apple',text:'想吃到一口新粮',need:(s,p)=>p.food<B.wishes.hungry,missing:s=>s.store.food<1},
  mill:{draft:true,icon:'mill',text:'想去磨坊听风',need:(s,p)=>p.traits.includes('细心')||p.mood<B.wishes.sad,missing:(s,p)=>!s.list('mill').some(o=>s.route(p,o))}
}

export const personal=[
  ['小禾',1,'禾·河','visit','water','想在傍晚听一听河水'],
  ['阿木',1,'木·桥','bridge','bridge','想修好西河的桥'],
  ['南风',2,'南·粮','pack','apple','想给赶路的人留一箱干粮'],
  ['白露',3,'露·屋','repair','home0','想让屋檐不再漏风'],
  ['月白',4,'月·磨','grind','mill','想听磨坊磨新麦的声音'],
  ['小禾',6,'禾·雨','tend','cloud','想让一畦麦苗喝饱水'],
  ['南风',7,'南·火','gather','fire1','想在火边念一封信'],
  ['阿木',8,'木·檐','repair','wood','想为归人留一处好屋檐'],
  ['白露',9,'露·粮','pack','apple','想为长冬藏一箱新粮'],
  ['阿木',5,'木·河','visit','water','想在傍晚和小禾看看桥背的字'],
  ['白露',11,'露·河','visit','water','想陪月白去河边试试手套'],
  ['月白',11,'月·河','visit','water','想和白露去看看河里的星星'],
  ['月白',10,'月·夜','gather','fire1','想在篝火边听一曲旧歌']
].map(([who,day,id,kind,icon,text])=>({who,day,id,kind,icon,text,draft:true}))
export const divineAnswers={rain:'tend',camp:'gather',home:'repair',mill:'grind'}

// Neighbours who took ownership of a trade can now host seasonal work days.
export const returnWishes=[
  ['rain','cloud','西岸开春种的麦子，该喝点水了。'],
  ['home','home0','我想给来帮忙的邻居留间小屋。'],
  ['rain','cloud','最后一茬秋麦，还等着一场雨。'],
  ['camp','fire1','我想在雪夜点一堆新火，等大家回来。']
].map(([kind,icon,text])=>({kind,icon,text,draft:true}))
