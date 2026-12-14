import { lines } from '../content/lines.js'

export class TemplateProvider {
  describe(event){
    const pool=lines[event.tone]??lines.even
    const line=pool[Math.abs(event.index??0)%pool.length].text
    if(event.type==='chat')return line
    const place=event.places[0]
    return (place?'今天路过'+place+'。':'今天的事，想记下来。')+line
  }
}
