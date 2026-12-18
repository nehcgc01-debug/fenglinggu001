import {saveKey} from '../sim/save.js'

export function browserProgress(){
  try{return new Progress(localStorage)}catch{return new Progress(null)}
}
const slot=(mode,manual)=>mode+(manual?'-manual':'')
const key=manual=>saveKey+(manual?'-manual':'')
function read(raw){
  if(!raw)return
  try{
    const data=JSON.parse(raw)
    const mode=data.version===1?'sandbox':data.mode
    if([1,2].includes(data.version)&&['sandbox','story'].includes(mode)&&Number.isFinite(data.t)&&
      [data.people,data.objects,data.animals,data.ground].every(Array.isArray))return {mode,data}
  }catch{}
}

// Keep the current slot at the old key for v1/v2 clients. On a mode change preserve
// the other world before replacing that key. A failed write never erases either one.
export class Progress {
  constructor(storage){
    this.storage=storage
    this.pending=new Map()
    this.latest=null
    this.temporary=!storage
  }
  load(manual=false){
    const records={}
    try{
      const old=read(this.storage.getItem(key(manual)))
      for(const mode of ['story','sandbox']){
        const entry=old?.mode===mode?old:read(this.storage.getItem(key(manual)+'-'+mode))
        if(entry?.mode===mode)records[mode]=entry.data
      }
      if(!manual)this.latest??=old?.mode
    }catch{this.temporary=true}
    for(const mode of ['story','sandbox']){
      const data=this.pending.get(slot(mode,manual))
      if(data)records[mode]=data
    }
    return records
  }
  write(data,manual=false){
    const k=key(manual),id=slot(data.mode,manual)
    if(!manual)this.latest=data.mode
    try{
      const raw=this.storage.getItem(k)
      if(raw){
        const old=read(raw)
        if(old&&old.mode!==data.mode)this.storage.setItem(k+'-'+old.mode,raw)
      }
      this.storage.setItem(k,JSON.stringify(data))
      this.pending.delete(id)
      this.temporary=this.pending.size>0
      return true
    }catch{
      this.pending.set(id,data)
      this.temporary=true
      return false
    }
  }
}
