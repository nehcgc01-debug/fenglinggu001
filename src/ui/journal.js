import { letters } from '../content/river.js'
import {bridgeStatus,journalCopy} from './bridge.js'
import { day,clockText } from '../sim/grid.js'
import { B } from '../content/balance.js'
import { script } from '../content/storylets.js'
import { cast } from '../content/characters.js'
import { village } from '../content/endings.js'
import { book,summary } from './panels.js'
import { portrait } from '../art/portraits.js'

const face=(name,mood)=>'<img class="face" alt="" src="'+portrait(name,mood)+'">'
function valleyPage(s,icon,btn,row){
  if(s.result)return summary(s.result)+book([village[s.result.title],...s.result.epilogues,...(s.result.town?[s.result.town]:[]),...(s.result.hearth?[s.result.hearth]:[]),...(s.result.inn?[s.result.inn]:[]),...(s.result.letter?[s.result.letter]:[])])+
    row(btn('河灯信匣','river'),btn('风驿记录','inn'),btn('炉边村志','hearth'))+row(btn('回到主菜单','menu'),btn('看看山谷','close',true))
  const {state,message,site}=bridgeStatus(s)
  const [wood,stone]=B.materials.bridge
  const wants=s.people.flatMap(p=>p.wishes.map(w=>'<button class="wishRow" data-action="see-'+p.id+'">'+
    icon(w.icon)+'<b>'+p.name+'</b><span>'+w.text+'</span>›</button>'))
  return '<section class="bridgePage"><h3>'+icon('bridge')+'西河木桥</h3><p>'+message+'</p>'+
    (state==='built'?'':'<p class="supply">'+icon('wood')+(site?site.wood+' / ':'')+wood+' 木材　'+icon('rock0')+(site?site.stone+' / ':'')+stone+' 石料</p>')+
    row(btn('去桥边','west'),...(site?[btn(site.assigned?'已指定材料':'指定材料','reserveWest',site.assigned)]:
      state==='broken'?[btn('选木桥蓝图','planWest',true)]:[]))+'</section>'+
    '<h3>还在等待的愿望</h3>'+(wants.join('')||'<p>'+journalCopy.quiet+'</p>')+
    '<h3>越冬</h3><p>'+journalCopy.winter+'</p>'+row(btn('河灯来信　'+s.letters.length+' / '+letters.length,'river'),btn('风驿　'+s.inn.trips.length+' / 9','inn'))+row(btn('围炉议事　'+s.hearth.votes.length+' / 7','hearth'))
}
function collection(s){
  return cast.map(({name})=>{
    const found=s.fragments.filter(f=>f.who===name)
    return '<details class="chapter" '+(s.fragments.at(-1)?.who===name?'open':'')+'><summary>'+face(name,found.length?'happy':'calm')+
      '<b>'+name+'</b><span class="pieces" aria-label="找回 '+found.length+' 段">'+[0,1,2,3].map(i=>i<found.length?'◆':'◇').join(' ')+'</span>'+
      '<small>'+found.length+' / 4</small></summary>'+
      (found.map(f=>'<div class="memory"><b>第 '+day(f.t)+' 天　'+clockText(f.t)+'</b><p>'+script[f.scene].text+'</p></div>').join('')||
      '<p>'+journalCopy.awaiting+'</p>')+'</details>'
  }).join('')
}
function recaps(s,icon){
  const days=s.days.filter(d=>d.recap).reverse()
  return days.map(d=>'<div class="recap"><h3>'+icon(d.weather.actual==='晴'?'sun':'cloud')+'第 '+d.day+' 天</h3>'+
    '<p>'+d.recap.text+'</p>'+s.letters.filter(r=>day(r.t)===d.day).map(r=>{
      const letter=letters[r.index]
      return '<button class="wishRow" data-action="letter-'+r.index+'">'+icon('lantern')+
        '<b>'+letter.ports[r.port].who+'</b><span>'+letter.title+'</span>›</button>'
    }).join('')+'</div>').join('')||'<p>'+journalCopy.dusk+'</p>'
}
export function journal(s,tab,icon,btn,row){
  return '<nav class="pages" aria-label="风的记忆">'+journalCopy.tabs.map((name,i)=>
    '<button data-action="page-'+i+'" aria-pressed="'+(tab===i)+'">'+name+(i===1?' '+s.fragments.length+'/20':'')+'</button>').join('')+
    '</nav>'+(tab===1?collection(s):tab===2?recaps(s,icon):valleyPage(s,icon,btn,row))
}
