import { day } from '../sim/grid.js'

const storageKey='windvale-local-playtest-v1'
const empty=()=>({version:1,sessions:[]})
// Only relative seconds and public game events leave this module, via a local download.
export class Playtest {
  constructor(storage,now=()=>performance.now()/1000){
    this.storage=storage;this.now=now;this.data=empty();this.enabled=false
    try{
      const file=JSON.parse(storage.getItem(storageKey))
      if(file?.version===1&&Array.isArray(file.sessions)){
        this.enabled=!!file.enabled
        this.data.sessions=file.sessions
      }
    }catch{}
  }
  at(){return Math.max(0,Math.round((this.now()-this.start)*100)/100)}
  persist(){
    try{
      this.storage.setItem(storageKey,JSON.stringify({...this.data,enabled:this.enabled}))
      this.temporary=false
    }catch{this.temporary=true}
  }
  enable(value,s,speed){
    if(value===this.enabled)return
    this.enabled=value
    if(value&&s)this.begin(s,speed)
    else this.stop()
    this.persist()
  }
  begin(s,speed){
    if(!this.enabled)return
    this.stop()
    this.start=this.now();this.last=0;this.recent=0
    this.session={mode:s.mode,duration:0,first:null,speeds:[{at:0,value:speed,source:'start'}],
      gaps:[],intents:[],memories:[],panels:[]}
    this.data.sessions.push(this.session)
    this.known=new Map()
    this.prior=new WeakSet()
    this.pieces=new Set(s.fragments.map(o=>o.id))
    this.scan(s,true)
    this.persist()
  }
  gap(at){
    if(at-this.last<=60)return
    const gaps=this.session.gaps
    if(gaps.at(-1)?.from===this.last)gaps.at(-1).to=at
    else gaps.push({from:this.last,to:at})
  }
  action(){
    if(!this.session)return
    const at=this.at()
    this.gap(at)
    this.session.first??=at
    this.last=at
    if(at-this.recent>=2)this.flush()
  }
  speed(value,source='manual'){
    if(!this.session)return
    const end=this.session.speeds.at(-1)
    if(end.value===value&&!(source==='manual'&&end.source==='auto'))return
    this.session.speeds.push({at:this.at(),value,source})
    this.flush()
  }
  panel(name){
    if(!this.session)return
    this.session.panels.push({name,at:this.at()})
    this.flush()
  }
  scan(s,initial=false){
    if(!this.session)return
    const at=this.at(),d=s.days.at(-1)
    let changed=false
    for(const o of d?.items??[]){
      if(d.day!==day(s.t)||this.prior.has(o))continue
      if(!this.known.has(o)){
        if(initial&&(o.done||o.skipped)){this.prior.add(o);continue}
        const item={day:o.day,who:o.who,text:o.text,at,done:null,status:'open',existing:initial}
        this.known.set(o,item);this.session.intents.push(item)
        changed=true
      }
    }
    for(const [o,item] of this.known){
      const status=o.done?'done':o.skipped?'skipped':o.day<day(s.t)?'missed':!d?.items.includes(o)?'skipped':'open'
      if(status!==item.status){
        item.status=status
        item.done=o.done?at:null
        changed=true
      }
      if(o.day<day(s.t))this.known.delete(o)
    }
    for(const f of s.fragments)if(!this.pieces.has(f.id)){
      this.pieces.add(f.id)
      this.session.memories.push({at,id:f.id})
      changed=true
    }
    if(changed||at-this.recent>=10)this.flush()
  }
  flush(){
    if(!this.session)return
    this.recent=this.session.duration=this.at();this.gap(this.recent);this.persist()
  }
  stop(){
    if(!this.session)return
    this.flush()
    this.session=null;this.known.clear()
  }
  clear(){
    this.enabled=false;this.session=null;this.data=empty();this.known?.clear()
    try{this.storage.removeItem(storageKey)}catch{this.temporary=true}
  }
  download(){
    this.flush()
    const url=URL.createObjectURL(new Blob([JSON.stringify(this.data,null,2)],{type:'application/json'}))
    const a=document.createElement('a')
    a.href=url;a.download='windvale-playtest.json'
    document.body.append(a);a.click();a.remove()
    setTimeout(()=>URL.revokeObjectURL(url),1000)
  }
}

export function localRecorder(){
  try{return new Playtest(localStorage)}catch{return new Playtest(null)}
}
