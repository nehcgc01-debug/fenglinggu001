import { portrait } from '../art/portraits.js'

export function dialogue(panel,scene,advance){
  panel.classList.add('scene')
  panel.innerHTML='<img alt=""><div><b></b><p><span></span><span aria-hidden="true" style="visibility:hidden"></span></p><small></small></div>'
  panel.querySelector('img').src=portrait(scene.who,scene.expression)
  panel.querySelector('b').textContent=scene.who+(scene.memory?'　·　风的记忆':scene.chapter?'　·　'+scene.chapter:'')
  const [shown,rest]=panel.querySelectorAll('p span'),hint=panel.querySelector('small')
  const text=scene.text
  const typing=!matchMedia('(prefers-reduced-motion: reduce)').matches
  let n=typing?0:text.length,timer
  function reveal(count){
    n=count
    // The unread part keeps its space, even when the phone is rotated.
    shown.textContent=text.slice(0,n)
    rest.textContent=text.slice(n)
    hint.textContent='轻触或按回车 · '+(n<text.length?'展开全文':'继续 ▸')
    if(n>=text.length)clearInterval(timer)
  }
  reveal(n)
  if(typing)timer=setInterval(()=>reveal(n+1),48)
  panel.showModal()
  panel.oncancel=e=>e.preventDefault()
  function read(e){
    e.stopPropagation()
    e.preventDefault()
    if(n<text.length){reveal(text.length);return}
    panel.classList.remove('scene')
    panel.oncancel=null;panel.onclick=null;panel.onkeydown=null;panel.close()
    advance()
  }
  panel.onclick=read
  panel.onkeydown=e=>{
    if(!e.repeat&&(e.key==='Enter'||e.key===' '))read(e)
  }
}
