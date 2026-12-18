import { portrait } from '../art/portraits.js'

export function dialogue(panel,scene,advance){
  panel.classList.add('scene')
  panel.innerHTML='<img alt=""><div><b></b><p></p><small>轻触继续 ▸</small></div>'
  panel.querySelector('img').src=portrait(scene.who,scene.expression)
  panel.querySelector('b').textContent=scene.who+(scene.memory?'　·　风的记忆':'')
  const text=panel.querySelector('p')
  let n=0
  const timer=setInterval(()=>{
    text.textContent=scene.text.slice(0,++n)
    if(n>=scene.text.length)clearInterval(timer)
  },48)
  panel.showModal()
  panel.oncancel=e=>e.preventDefault()
  panel.onclick=e=>{
    e.stopPropagation()
    clearInterval(timer)
    if(n<scene.text.length){text.textContent=scene.text;n=scene.text.length;return}
    panel.classList.remove('scene')
    panel.oncancel=null;panel.onclick=null;panel.close()
    advance()
  }
}
