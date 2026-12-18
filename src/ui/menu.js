import {day} from '../sim/grid.js'
import {playTitle} from '../art/title.js'

const copy={draft:true,story:'围炉议事，替村民牵线，陪他们过冬',sandbox:'画下山河，看一座小村生长',
  recording:'试玩记录',title:'风铃谷',tagline:'风从山那边来'}
function journey(mode,slots,latest,icon){
  const saved=slots[mode],story=mode==='story'
  const label=story?'故事模式':'沙盒模式'
  const info=saved?'继续游戏 · '+(saved.result?'已走过长冬':'第 '+day(saved.t)+' 天')+
    (story?' · 记忆 '+(saved.fragments?.length??0)+'/20':' · '+saved.people.length+' 位居民'):copy[mode]
  return '<button class="journey" data-slot="'+mode+'" data-mode-start="'+(saved&&mode===latest?'continue':mode)+'">'+
    icon(story?'book':'grass')+'<span>'+label+'<small>'+info+'</small></span><i aria-hidden="true">›</i></button>'
}
export function showMenu(panel,icon,slots,progress,recorder,choose){
  panel.classList.add('start')
  panel.innerHTML='<canvas aria-hidden="true"></canvas><div class="titleSide">'+
    '<div class="titleLogo"><h1>'+copy.title+'</h1><p>'+copy.tagline+'</p></div>'+
    '<div class="choices">'+journey('story',slots,progress.latest,icon)+journey('sandbox',slots,progress.latest,icon)+
    '<button class="recordStart" role="switch" aria-checked="false"></button>'+
    (progress.temporary?'<div class="volatile">进度仅保留到本页关闭</div>':'')+'</div></div>'
  const toggle=panel.querySelector('.recordStart')
  function renderToggle(){
    toggle.setAttribute('aria-checked',String(recorder.enabled))
    toggle.innerHTML='<i></i>'+copy.recording+' · '+(recorder.enabled?'开':'关')+'<small>仅存本机</small>'
  }
  renderToggle()
  const stop=playTitle(panel.querySelector('canvas'))
  panel.showModal()
  panel.oncancel=e=>e.preventDefault()
  panel.onclick=e=>{
    if(e.target.closest('.recordStart')){
      recorder.enable(!recorder.enabled)
      renderToggle()
      return
    }
    const mode=e.target.closest('[data-slot]')?.dataset.slot
    if(!mode)return
    stop()
    panel.onclick=null;panel.oncancel=null
    panel.classList.remove('start');panel.close()
    panel.replaceChildren()
    choose(mode)
  }
}
