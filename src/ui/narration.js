import { provider } from '../narrative/provider.js'
import { safeEndpoint } from '../narrative/llm.js'
import { impression } from '../content/lines.js'
import { zones } from '../story/query.js'
import { day } from '../sim/grid.js'

const settingsKey='windvale-narrative'
function read(){
  try{return JSON.parse(localStorage.getItem(settingsKey))||{}}catch{return {}}
}
let narrator=provider(read()),serial=0
export const controls=`<h3>日记与闲聊</h3>
<p>默认离线写作。填入自己的接口后，日记和闲聊会发送当事人、地点、活动与语气。密钥只保存在本机浏览器。清空地址可恢复离线。</p>
<label>接口地址<input type="url" id="endpoint" autocomplete="off" placeholder="HTTPS 或本机接口"></label>
<label>接口密钥<input type="password" id="api-key" autocomplete="off" placeholder="选填"></label>`
export function fillForm(){
  const {endpoint,key}=read()
  document.querySelector('#endpoint').value=endpoint||''
  document.querySelector('#api-key').value=key||''
}
export function configure(){
  const endpoint=document.querySelector('#endpoint').value.trim()
  if(endpoint&&!safeEndpoint(endpoint))return '请使用 HTTPS 或本机地址'
  const config=endpoint?{endpoint,key:document.querySelector('#api-key').value.trim()}:{}
  try{localStorage.setItem(settingsKey,JSON.stringify(config))}
  catch{return '浏览器无法保存设置'}
  narrator=provider(config)
  return endpoint?'已使用你的接口':'已恢复离线写作'
}
export function clearSpeech(){
  serial++
  document.querySelector('#speech').hidden=true
}
function context(type,s,p){
  const other=p.job==='chat'&&s.people.find(q=>q.id===p.target)
  return {type,day:day(s.t),people:other?[p.name,other.name]:[p.name],places:zones(s,p),
    activity:p.job??'rest',tone:impression(s.axes),index:p.id+day(s.t)}
}
export async function diary(s,p,el){
  el.textContent=await narrator.describe(context('diary',s,p))
}
export async function say(s,p){
  const el=document.querySelector('#speech')
  if(!el.hidden)return
  const token=++serial
  const text=await narrator.describe(context('chat',s,p))
  if(token!==serial||!s.people.includes(p))return
  el.textContent=text;el.hidden=false
  el.dataset.id=p.id
  setTimeout(()=>{if(token===serial)clearSpeech()},4300)
}
export function moveSpeech(s,cx,cy,vw,vh){
  const el=document.querySelector('#speech')
  if(el.hidden)return
  const p=s.people.find(p=>p.id==el.dataset.id)
  if(!p||Math.abs(p.x-cx)>vw/2||Math.abs(p.y-cy)>vh/2)return clearSpeech()
  el.style.left='clamp(110px,'+(50+100*(p.x-cx)/vw)+'%,100% - 110px)'
  el.style.top=(50+100*(p.y-35-cy)/vh)+'%'
}
