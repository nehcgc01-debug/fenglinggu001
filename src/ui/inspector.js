import { jobs } from '../sim/grid.js'
const factors={need:'需求',resource:'物资',distance:'路程',preference:'安排',trait:'特质',story:'故事',random:'灵感'}
export function inspector(s,p){
  const last=!p.dream&&!p.whisper&&p.job&&s.choices.get(p.id)
  const options=last?.options||s.scoreOptions(p),winner=last?.winner||options.find(o=>!o.blocked)
  const why=o=>o.blocked||(o===winner?'选中':o.score===winner?.score?'同分，按顺序选择':'差 '+(winner.score-o.score)+' 分')
  const bars=o=>Object.entries(o.parts).map(([key,value])=>
    '<span class="factor '+key+'">'+factors[key]+' '+value+'<i style="width:'+Math.min(100,Math.abs(value))+'%"></i></span>').join('')
  const ranked=[...options].sort((a,b)=>Number(!!a.blocked)-Number(!!b.blocked)||b.score-a.score)
  const hints=ranked.filter(o=>o.reason.includes('托梦')||o.reason.includes('风语'))
  return hints.map(o=>'<p class="inset">'+o.reason+' · 故事 +'+o.parts.story+'</p>').join('')+'<h3>'+(last?'上次决定':'此刻的打算')+' · 前五项</h3>'+ranked.slice(0,5).map(o=>
    '<div class="bid"><b>'+jobs[o.job][0]+' '+o.score+'</b>　'+why(o)+'<div class="factors">'+bars(o)+'</div><small>'+o.reason+'</small></div>').join('')+
    '<h3>为什么没去做？</h3>'+ranked.filter(o=>o!==winner).map(o=>'<p>'+jobs[o.job][0]+' · '+why(o)+'</p>').join('')
}
