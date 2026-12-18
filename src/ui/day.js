const title={text:'今日风向',draft:true}
export function drawDay(el,s,icon){
  const d=s.days.at(-1)
  if(!d||s.result){el.hidden=true;return}
  el.hidden=false
  const forecast=d.weather.tomorrow
  const signature=[d.day,d.items.map(o=>Number(!!o.done)),forecast].join('|')
  if(el.signature===signature)return
  el.signature=signature
  if(el.day!==d){el.day=d;el.classList.remove('fold')}
  el.innerHTML='<button class="dailyHead" aria-label="展开或收起今日风向">'+icon('sprout')+
    '<b>'+title.text+'</b><small>明日 '+forecast+'</small>'+icon(forecast==='晴'?'sun':'cloud')+'<i></i></button>'+
    d.items.map(o=>'<button data-find="'+o.who+'" class="request '+(o.done?'fulfilled':'')+'"><i>'+
      (o.done?'✓':o.slot?'◇':'◆')+'</i><span><b>'+o.who+'</b>　'+o.text+'</span></button>').join('')
}
