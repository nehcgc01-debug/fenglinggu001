import {changeTown} from './town.js'
import {decide,invitePair,settleFavour} from '../story/hearth.js'
import { dispatch,rebuild } from '../story/inn.js'
import { deliver } from '../story/river.js'
import { cardItems } from '../story/intentions.js'
import { advanceGuide } from '../story/guide.js'
import { divineAnswers } from '../content/wishes.js'
import { fog,westBridge } from '../story/query.js'
import { crop,winter } from './seasons.js'
import { B } from '../content/balance.js'
import { W,H,X,Y,cell,isAnimal,labels,pictures,widthInTiles } from './grid.js'
import { plan } from './sites.js'
import { mark,respond,tasks } from './support.js'
import { fulfill } from './wishes.js'

export const forbidden=['grass','road','sand','water','tree','pine','wheat','bush','rock','person','sheep','chicken','rabbit','erase','sun','goal']
const nextDawn=s=>(Math.floor(s.t/B.day)+1)*B.day+B.sunrise
const terrain=['grass','sand','road','water','bridge']
const place=['tree','pine','bush','wheat','rock','person','sheep','chicken','rabbit','home','mill','camp','fence']
const targets=['all','food','wood','stone','build']

// A journal contains only touched properties, array mutations and invalidated routes.
// Never rewind elapsed time or reuse an ID after the simulation has advanced.
class Delta {
  constructor(s){
    this.s=s;this.t=s.t;this.ops=[];this.cells=new Set()
    this.seed=s.random.state();this.next=s.next
  }
  set(obj,key,value){
    const old=obj[key],has=Object.hasOwn(obj,key)
    this.ops.push(()=>{if(has)obj[key]=old;else delete obj[key]})
    obj[key]=value
  }
  add(obj,key,n){
    obj[key]+=n
    this.ops.push(()=>{obj[key]-=n})
  }
  inserted(list,item){
    this.ops.push(()=>{const i=list.indexOf(item);if(i>=0)list.splice(i,1)})
  }
  push(list,item){list.push(item);this.inserted(list,item)}
  unshift(list,item,max){
    list.unshift(item)
    if(list.length>max){
      const tail=list.pop()
      this.ops.push(()=>{if(list.length<max)list.push(tail)})
    }
    this.inserted(list,item)
  }
  remove(list,item){
    const i=list.indexOf(item)
    list.splice(i,1)
    this.ops.push(()=>list.splice(i,0,item))
  }
  actor(a){
    const before={...a,path:a.path.slice()}
    this.ops.push(()=>{
      if(this.t!==this.s.t)return
      for(const k of Object.keys(a))if(!(k in before))delete a[k]
      Object.assign(a,before)
    })
  }
  undo(){
    for(let i=this.ops.length-1;i>=0;i--)this.ops[i]()
    if(this.t===this.s.t){this.s.next=this.next;this.s.random.restore(this.seed)}
  }
}
export function price(s,k){
  return s.mode==='sandbox'&&s.settings.free?0:B.cost[k]??0
}
export class Commands{
  constructor(s){this.sim=s;this.history=[]}
  undo(){
    const group=this.history.pop()
    if(!group)return false
    const cells=new Set()
    for(const tx of group.deltas.reverse()){
      tx.undo()
      for(const i of tx.cells)cells.add(i)
    }
    const s=this.sim
    if(group.t===s.t){s.index();s.changed()}else s.replan()
    if(cells.size)s.redraw(cells)
    return true
  }
  execute(cmd,stroke){
    const s=this.sim,k=cmd.type,tx=new Delta(s)
    if(k==='town')return changeTown(s,cmd,tx)
    if(k==='favour')return settleFavour(s,cmd,tx)
    if(k==='vote')return decide(s,cmd,tx)
    if(k==='introduce')return invitePair(s,cmd,tx)
    if(k==='expedition')return dispatch(s,cmd,tx)
    if(k==='rebuild')return rebuild(s,cmd,tx)
    if(k==='lantern')return deliver(s,cmd,tx)
    if(s.mode==='story'&&forbidden.includes(k))return {ok:false,error:'这件事留给沙盒里的风吧'}
    const last=this.history.at(-1)
    const group=stroke&&last?.stroke===stroke?last:{stroke,deltas:[],t:s.t}
    // Reading a scene is reversible but doesn't consume a terrain undo slot.
    if(k==='read'&&s.scenes.length){
      const scene=s.scenes.shift()
      return {ok:true,inverse:()=>s.scenes.unshift(scene)}
    }
    const cost=price(s,k)
    const power=k in B.cost
    const charged=power&&(!group.deltas.length||place.includes(k))
    const fail=error=>({ok:false,error})
    if(s.mode==='story'&&s.earned<(B.unlock[k]??0))return fail('再收集一些信仰，就能使用这份力量')
    if(charged&&cost>s.faith)return fail('信仰还不够，先听听大家的心愿吧')
    if(['observe','bell','skipStep'].includes(k)){
      const changed=advanceGuide(s,cmd,tx)
      return {ok:changed||k==='observe',inverse:()=>tx.undo()}
    }
    if(k==='setting'&&s.mode==='story'&&cmd.key==='guide'){
      tx.set(s.settings,'guide',!!cmd.value)
      if(s.t<B.day&&s.guideStep<4){
        tx.set(s,'guideStep',0)
        tx.set(s.days[0],'items',cardItems(s))
      }
      return {ok:true,inverse:()=>tx.undo()}
    }
    if(k==='whisper'&&s.mode==='story'){
      const pair=[cmd.id,cmd.friend].map(id=>s.people.find(p=>p.id===id))
      if(!pair[0]||!pair[1]||pair[0]===pair[1]||!['河边','篝火','磨坊'].includes(cmd.place))return fail('请选两位不同的村民和一处相约的地方')
      for(const [i,p] of pair.entries()){
        tx.set(p,'whisper',{friend:pair[1-i].name,place:cmd.place,until:nextDawn(s)})
        mark(s,tx,{who:p.name,task:'visit',friend:pair[1-i].name,place:cmd.place})
      }
      s.event('bell','风捎去了相约的口信',s.t,tx)
    }else if(k==='blueprint'){
      if(!plan(s,cmd,tx))return fail('这里放不下蓝图')
      tx.cells.add(cmd.cell)
    }else if(k==='allocate'){
      const site=s.sites.find(o=>o.id===cmd.id)
      if(!site)return fail('找不到工地')
      tx.set(site,'assigned',true)
      mark(s,tx,{site:site.id})
    }else if(k==='priority'||k==='goal'||k==='dream'&&s.mode==='story'){
      if(!targets.includes(cmd.value)&&!(s.mode==='story'&&k!=='goal'&&Object.values(tasks).includes(cmd.value)))return fail('没有这项任务')
      const p=s.people.find(q=>q.id===cmd.id)
      if(k!=='goal'&&!p)return fail('村民已离开')
      if(k==='goal')tx.set(s,'goal',cmd.value)
      else {
        tx.set(p,'priority',cmd.value)
        if(s.mode==='story')tx.set(p,'dream',{value:cmd.value,until:nextDawn(s)})
        mark(s,tx,{who:p.name,task:cmd.value})
      }
      s.event('people',(k==='goal'?'全村':p.name)+'的安排 · '+labels[cmd.value],s.t,tx)
    }else if(k==='setting'&&s.mode==='story'&&['names','fastNight'].includes(cmd.key)){
      tx.set(s.settings,cmd.key,!!cmd.value)
    }else if(k==='setting'&&s.mode==='sandbox'&&['free','survival'].includes(cmd.key)){
      tx.set(s.settings,cmd.key,!!cmd.value)
    }else if(k==='rain'||k==='sun'){
      tx.set(s,'rain',k==='rain'?B.rain:0)
      if(k==='rain'){tx.set(s,'dry',false);tx.set(s,'lastWater',s.t)}
      s.event(pictures[k],s.rain?'开始下雨了':'天空放晴了',s.t,tx)
    }else if(place.includes(k)||terrain.includes(k)||k==='erase'||k==='grow'){
      const cells=new Set(cmd.cells??[cmd.cell])
      const span=s.mode==='story'&&westBridge.some(i=>cells.has(i))
      if(span&&(k==='bridge'||k==='erase'))for(const i of westBridge)cells.add(i)
      for(const i of cells){
        if(!Number.isInteger(i)||i<0||i>=W*H)continue
        if(k==='bridge'&&s.mode==='story'&&!['water','broken'].includes(s.ground[i]))continue
        if(fog(s,i)||s.mode==='story'&&westBridge.includes(i)&&!['bridge','erase'].includes(k))continue
        const x=X(i),y=Y(i)
        if(place.includes(k)){
          if(!s.valid(k,x,y))continue
          if(k==='person'&&s.people.length>=B.maxPeople||isAnimal(k)&&s.animals.length>=B.maxAnimals)continue
          const o=s.add(k,x,y,Math.floor(s.random()*(k==='tree'?5:k==='home'?3:1)))
          const list=k==='person'?s.people:isAnimal(k)?s.animals:s.objects
          tx.inserted(list,o)
          o.builder='god'
          if(k==='person')s.event('people',o.name+'加入了村庄',s.t,tx)
          tx.cells.add(i)
        }else if(k==='grow'){
          for(const o of s.growing)if(!(winter(s)&&crop(o.k))&&Math.hypot(o.x-x,o.y-y)<32+(cmd.radius??0)*14&&o.growth<1)tx.set(o,'growth',1)
          tx.cells.add(i);s.emit({x,y},'sprout','')
        }else{
          const erase=k==='erase'
          for(const list of erase?[s.objects,s.animals]:[s.objects]){
            for(let n=list.length-1;n>=0;n--){
              const o=list[n],j=cell(o.x,o.y)
              const touches=erase&&cmd.hit?o.id===cmd.hit:j===i||widthInTiles(o.k)&&Math.abs(o.x-x)<23&&Math.abs(o.y-y+9)<20
              if(touches&&(erase||k==='water'||k==='bridge'||o.k==='wheat')){
                tx.remove(list,o);tx.cells.add(j)
              }
            }
          }
          if(erase&&!(i in s.edits)&&s.ground[i]!=='bridge')continue
          const value=erase?s.original(i):k
          const removeBridge=erase&&value==='bridge'&&!(i in s.edits)
          tx.set(s.ground,i,removeBridge?s.elevation(x,y)<0?'water':'grass':value)
          tx.set(s.edits,i,s.ground[i])
          if(erase&&!removeBridge)delete s.edits[i]
          tx.cells.add(i)
        }
      }
      if(!tx.cells.size)return fail('这里放不下，试试旁边吧')
      if(span&&k==='bridge'){
        tx.set(s,'bridgeBy','god')
        for(const site of s.sites.filter(o=>o.west))tx.remove(s.sites,site)
      }
      if(span&&k==='erase')tx.set(s,'bridgeBy',null)
      s.replan(tx);s.redraw(tx.cells)
    }else return fail('没有这项操作')
    if(!s.firstAction&&k!=='setting')tx.set(s,'firstAction',s.t)
    if(charged){
      tx.add(s,'faith',-cost);respond(s,'god',tx)
      tx.push(s.interventions,{t:s.t,type:k,cell:tx.cells.values().next().value,cost})
    }
    if(charged&&divineAnswers[k])fulfill(s,divineAnswers[k],'god',tx)
    if(charged||k==='sheep'||k==='bridge')fulfill(s,k,'god',tx)
    advanceGuide(s,cmd,tx)
    group.deltas.push(tx)
    if(group!==last)this.history.push(group)
    if(this.history.length>B.undoLimit)this.history.shift()
    return {ok:true,inverse:()=>this.history.at(-1)===group&&this.undo()}
  }
}
