import { TemplateProvider } from './template.js'
import { banned } from '../content/lines.js'

// A closed vocabulary avoids guessing where an unfamiliar Chinese proper name starts.
// Any unrecognised span, including an invented name, falls back to local narration.
const words=('散步 种树 村民 正在 一同 收割 粮食 希望 觉得 收获 歇一歇 今天 昨天 明天 清晨 晚上 夜里 傍晚 早上 这次 今晚 又 也 就 都 一起 和 我 我们 你 你们 他 她 大家 '+
  '在 去 到 路过 看见 见到 听见 听到 听 风 风声 铃声 风铃 雨 下雨 雨声 雪 麦子 麦苗 田野 阳光 月光 星星 火光 '+
  '轻轻 轻轻地 静静 悄悄 很 好 真 暖 暖和 温暖 安心 安静 美好 喜欢 开心 快乐 高兴 谢谢 守着 等 睡 说话 聊天 '+
  '吹 过 来 了 呀 啊 呢 吧 还 的 想 家 回家 不 冷 再 见 走 一阵 一声 远处 变得 更 轻 重 感谢 照顾 辛苦 幸好 有 陪着').split(' ')
export function validLine(text,event){
  if(typeof text!=='string'||!text.trim()||[...text].length>60||banned.some(w=>text.toLowerCase().includes(w)))return false
  const vocabulary=[...words,...event.people,...event.places].filter(Boolean)
  const reachable=new Set([0])
  let meaningful=false
  for(const i of reachable){
    if(i===text.length)continue
    if('，。！？、… '.includes(text[i]))reachable.add(i+1)
    for(const w of vocabulary)if(text.startsWith(w,i)){reachable.add(i+w.length);meaningful=true}
  }
  return meaningful&&reachable.has(text.length)
}
export function safeEndpoint(url){
  try{
    const u=new URL(url)
    return !u.username&&!u.password&&(u.protocol==='https:'||
      u.protocol==='http:'&&['localhost','127.0.0.1','[::1]'].includes(u.hostname))
  }catch{return false}
}
export class LLMProvider {
  constructor({endpoint,key},request=fetch){
    this.endpoint=endpoint;this.key=key;this.request=request;this.fallback=new TemplateProvider()
  }
  async describe(event){
    const local=this.fallback.describe(event)
    if(!safeEndpoint(this.endpoint)||!['chat','diary'].includes(event.type))return local
    try{
      const response=await this.request(this.endpoint,{
        method:'POST',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',
        headers:{'Content-Type':'application/json',...(this.key?{Authorization:'Bearer '+this.key}:{})},
        body:JSON.stringify(event),signal:AbortSignal.timeout(5000)
      })
      if(!response.ok)return local
      const data=await response.json()
      const text=data.text??data.choices?.[0]?.message?.content
      return validLine(text,event)?text.trim():local
    }catch{return local}
  }
}
