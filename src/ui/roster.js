import {pairId,strained,teamed} from '../story/hearth.js'
import { cast } from '../content/characters.js'
import { portrait } from '../art/portraits.js'

export function roster(s){
  return cast.map(({name})=>{
    const p=s.people.find(q=>q.name===name)
    const found=s.fragments.filter(o=>o.who===name).length
    const bonds=cast.filter(c=>c.name!==name).map(c=>{
      const id=pairId(name,c.name)
      const mark=strained(s,id)?' · 心结':teamed(s,id)?' · 搭档':''
      const hearts=Math.round((p.bonds[c.name]??0)/20)
      return '<small>'+c.name+' <em>'+'♥'.repeat(hearts)+'</em>'+'♡'.repeat(5-hearts)+mark+'</small>'
    }).join('')
    return '<button class="leadRow" data-action="see-'+p.id+'"><img src="'+portrait(name,p.mood<40?'low':p.mood>75?'happy':'calm')+'" alt="'+name+'"><span><b>'+
      name+'　·　记忆 '+found+'/4</b><p>'+(p.wishes.map(w=>w.text).join(' · ')||'暂时没有心愿')+'</p><span class="ties">'+bonds+'</span></span></button>'
  }).join('')
}
