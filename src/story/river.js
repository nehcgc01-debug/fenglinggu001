import {currents} from '../content/currents.js'
import {letters,gifts,riverDraft} from '../content/river.js'
import {B} from '../content/balance.js'
import {day,clamp} from '../sim/grid.js'
import {remember} from '../sim/villagers.js'

export const columns=7,rows=6,arrows='^>v<'
const dx=[0,1,0,-1],dy=[-1,0,1,0]
function step(i,d){
  const x=i%columns+dx[d],y=Math.floor(i/columns)+dy[d]
  return x<0||x>=columns||y<0||y>=rows?-1:y*columns+x
}
export const vanes=board=>[...board].flatMap((c,i)=>arrows.includes(c)?[i]:[])
export const initial=board=>vanes(board).map(i=>arrows.indexOf(board[i]))

// Trace from the source, never trusting a claimed recipient, bonus or supplied path.
export function trace(board,dirs){
  const switches=vanes(board),path=[board.indexOf('s')],visited=new Set()
  let d=1,lit=false
  if(!Array.isArray(dirs)||switches.length!==dirs.length||
    switches.some((_,j)=>!Number.isInteger(dirs[j])||dirs[j]<0||dirs[j]>3))return {path,error:'invalid'}
  while(true){
    const i=step(path.at(-1),d)
    if(i<0||board[i]==='#')return {path,error:'bank',stop:i}
    if(board[i]==='s'||visited.has(i*4+d))return {path,error:'loop',stop:i}
    visited.add(i*4+d)
    path.push(i)
    if(board[i]==='*')lit=true
    if(board[i]==='a'||board[i]==='b')return {path,port:board[i]==='a'?0:1,lit}
    const index=switches.indexOf(i)
    if(index>=0)d=dirs[index]
  }
}

// Search only reachable vanes. Returning to a vane would repeat its outgoing current.
export function solutions(board,dirs=initial(board)){
  const switches=vanes(board),out=[]
  function visit(i,d,moves,chosen,lit){
    for(;;){
      i=step(i,d)
      if(i<0||'#s'.includes(board[i])||chosen.has(i))return
      if(board[i]==='*')lit=true
      if('ab'.includes(board[i])){
        const answer=dirs.slice()
        for(const [j,target] of chosen)answer[switches.indexOf(j)]=target
        out.push({port:board[i]==='a'?0:1,lit,moves,dirs:answer})
        return
      }
      const index=switches.indexOf(i)
      if(index<0)continue
      for(let n=0;n<4;n++){
        const direction=(dirs[index]+n)%4
        if(direction===(d+2)%4)continue
        visit(i,direction,n?[...moves,{index,direction,n}]:moves,new Map(chosen).set(i,direction),lit)
      }
      return
    }
  }
  visit(board.indexOf('s'),1,[],new Map(),false)
  return out.sort((a,b)=>a.moves.length-b.moves.length||Number(b.lit)-Number(a.lit))
}

export function available(s){
  if(s.mode!=='story'||s.result)return 0
  const d=s.days.at(-1)
  // Working together on the first crossing, or answering today's lead wish,
  // can release the next letter a day early. Never open a new season ahead of time.
  const today=d?.day??1
  const bonus=today===1?s.bridgeBy:d?.items[0]?.done
  return Math.min(letters.length,today+Number(!!bonus&&!(today<=B.seasonDays*3&&today%B.seasonDays===0)))
}

export function gift(name){
  const [kind,label,icon]=gifts[name]
  return {kind,icon,label,amount:B.river.gift[kind]}
}

export function deliver(s,cmd,tx){
  const index=s.letters.length
  if(cmd.index!==index||index>=available(s))return {ok:false,error:'这封信现在不能送了。'}
  const {path,port,lit}=trace(currents[index],cmd.dirs)
  if(port==null)return {ok:false,error:'灯还没到渡口。'}
  const letter=letters[index],reply=letter.ports[port]
  const from=s.people.find(p=>p.name===letter.from),to=s.people.find(p=>p.name===reply.who)
  if(!from||!to)return {ok:false,error:'还没有找到收信人。'}
  const receipt={index,t:s.t,port,lit,dirs:cmd.dirs.slice()}
  const {kind,label,icon,amount}=gift(to.name)
  if(kind!=='faith')tx.add(s.store,kind,amount)
  const faith=(kind==='faith'?amount:0)+(lit?B.river.light:0)
  if(faith){
    tx.add(s,'faith',faith)
    tx.add(s,'earned',faith)
  }
  for(const [p,q] of [[to,from],[from,to]]){
    tx.set(p.bonds,q.name,clamp((p.bonds[q.name]??0)+B.river.bond,0,100))
    remember(s,p,'我和'+q.name+'一起收好了「'+reply.token+'」。',tx)
  }
  tx.push(s.letters,receipt)
  if(s.firstAction==null)tx.set(s,'firstAction',s.t)
  s.event(icon,to.name+'收到了河灯 · '+label+' +'+amount+(lit?'，萤火带来信仰 +'+B.river.light:''),s.t,tx)
  s.emit(to,icon,'+'+amount,true)
  // A delivered letter is a story event, separate from the construction undo stack.
  return {ok:true,receipt,path,inverse:()=>{
    if(s.letters.at(-1)!==receipt||s.t!==tx.t)return false
    tx.undo();return true
  }}
}

export const recipients=s=>new Set(s.letters.map(r=>letters[r.index].ports[r.port].who))
export function lastLetter(s,title){
  if(!s.letters.length)return
  const r=s.letters.at(-1),last=letters[r.index].ports[r.port]
  const intro=s.letters.length===letters.length?riverDraft.full:recipients(s).size===5?riverDraft.home:riverDraft.few
  return {draft:true,chapter:'写给风的信',who:last.who,expression:'happy',text:'还记得'+last.token+'吗？'+intro+riverDraft[title]}
}
