import {nextVote} from '../story/hearth.js'
import { available } from '../story/river.js'
import { portrait } from '../art/portraits.js'
import { lesson } from '../story/guide.js'
import { lean } from '../content/lines.js'

const title={text:'今日风向',draft:true}
export function drawDay(el,s,icon,waiting=false){
  const d=s.days.at(-1)
  if(!d||s.result){el.hidden=true;return}
  el.hidden=false
  const forecast=d.weather.tomorrow,step=lesson(s)
  const mail=available(s)>s.letters.length
  const fire=s.hearth.pending?'赴约':nextVote(s)?.ready?'议事':'牵线'
  const signature=[fire,waiting,mail,d.day,d.items.map(o=>Number(!!o.done)),forecast,step?.kind,s.settings.guide,step?.kind==='bell'&&lean(s.axes),s.guidedAt,s.bridgeBy,s.sites.some(o=>o.west)].join('|')
  if(el.signature===signature&&el.day===d)return
  el.signature=signature
  if(el.day!==d||step){el.day=d;el.classList.remove('fold')}
  el.classList.toggle('lesson',!!step)
  const progress=step?'<span class="steps" aria-label="引导第 '+(s.guideStep+1)+' 步，共四步">'+
    [0,1,2,3].map(i=>'<i class="'+(s.guideStep>=i?'lit':'')+'"></i>').join('')+'</span>':''
  const header='<div class="dayTitle"><button class="dailyHead" aria-label="展开或收起今日风向">'+icon('sprout')+
    '<b>'+title.text+'</b><small>明日 '+forecast+'</small>'+icon(forecast==='晴'?'sun':'cloud')+'<i></i></button>'+
    '<button id="hearth" data-step="hearth" title="围炉议事和牵线（F）" class="'+(fire==='牵线'?'':'lit')+'">'+icon('fire1')+'围炉<span>'+fire+'</span></button></div>'
  if(step){
    const bell=step.kind==='bell'
    el.innerHTML=header+'<button class="request guideLine" '+(bell?'data-step="bell"':'data-find="'+step.who+'"')+'>'+
      (bell?icon('bell'):'<img class="face" src="'+portrait(step.who)+'" alt="">')+'<span><b>'+step.who+'</b>　'+step.text+'</span></button>'+
      '<div class="guideFoot">'+progress+'<button data-step="skipAll">跳过引导</button><button data-step="'+(bell?'bell':'skipStep')+'">'+
      (bell?'听见了':'跳过这步')+'</button></div>'
    if(bell)el.querySelector('.guideLine img').style.transform='rotate('+lean(s.axes)*30+'deg)'
    return
  }
  const west=!!s.guidedAt&&d.day===1&&!s.bridgeBy&&!s.sites.some(o=>o.west)
  el.innerHTML=header+d.items.filter(o=>!o.skipped).map(o=>'<button data-find="'+o.who+'" class="request '+(o.done?'fulfilled':'')+'"><i>'+
    (o.done?'✓':o.slot?'◇':'◆')+'</i><span><b>'+o.who+'</b>　'+o.text+'</span></button>').join('')+
    '<div class="dayActions">'+(mail?'<button data-step="river">'+icon('lantern')+'拆新信</button>':'')+
    '<button data-step="wait" aria-pressed="'+waiting+'">'+(waiting?'■ 停止快进':'快进到下一件事 ▸▸')+'</button></div>'+
    (west?'<button class="goWest" data-step="west">'+icon('bridge')+'去看看西河断桥　›</button>':'')
}
