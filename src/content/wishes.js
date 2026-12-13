// need is evaluated only at a wish interval. A reachable, available target suppresses the wish.
export const wishes = {
  home:{icon:'home0',text:'想有一间能安睡的小屋',need:(s,p)=>s.capacity()<=s.people.length||p.energy<25,missing:(s,p)=>s.capacity()<=s.people.length||!s.list('home').some(o=>s.route(p,o))},
  rain:{icon:'cloud',text:'盼一场雨，麦苗都渴了',need:s=>s.list('wheat').filter(o=>o.growth<.45).length>=5,missing:s=>!s.rain},
  bridge:{icon:'bridge',text:'想过河看看西岸',need:(s,p)=>p.traits.includes('好奇')||p.mood<55,missing:(s,p)=>!s.route(p,{x:-280,y:8})},
  camp:{icon:'fire1',text:'想围着火，听大家说话',need:(s,p)=>s.t%480>345||p.mood<45,missing:(s,p)=>!s.list('camp').some(o=>s.route(p,o))},
  sheep:{icon:'sheep0',text:'好想有一只绵羊作伴',need:(s,p)=>p.mood<55||p.traits.includes('亲和'),missing:s=>!s.animals.some(a=>a.k==='sheep')},
  food:{icon:'apple',text:'想吃到一口新粮',need:(s,p)=>p.food<30,missing:s=>s.store.food<1},
  mill:{icon:'mill',text:'想去磨坊听风',need:(s,p)=>p.traits.includes('细心')||p.mood<40,missing:(s,p)=>!s.list('mill').some(o=>s.route(p,o))}
}
