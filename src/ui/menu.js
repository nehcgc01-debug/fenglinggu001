export function showMenu(panel,icon,continuable,choose){
  panel.classList.add('start')
  panel.innerHTML=`<div class="crest"><i></i>${icon('bell')}<i></i></div>
    <h1>风铃谷</h1><p class="subtitle">风从山那边来</p>
    <button data-mode-start="story" class="journey">${icon('book')}<span>故事模式<small>拾起往事，陪村民度过长冬</small></span>›</button>
    <button data-mode-start="sandbox" class="journey">${icon('grass')}<span>沙盒模式<small>画下山河，看一座小村生长</small></span>›</button>
    <button class="resume" data-mode-start="continue" ${continuable?'':'disabled'}>继续游戏</button>`
  panel.showModal()
  panel.oncancel=e=>e.preventDefault()
  panel.onclick=e=>{
    const mode=e.target.closest('[data-mode-start]')?.dataset.modeStart
    if(!mode)return
    panel.onclick=null;panel.oncancel=null
    panel.classList.remove('start');panel.close()
    choose(mode)
  }
}
