import {readFileSync} from 'node:fs'
import {basename} from 'node:path'
import {pathToFileURL} from 'node:url'

export function describe(session){
  const gaps=session.gaps??[]
  const longest=gaps.reduce((a,g)=>!a||g.to-g.from>a.to-a.from?g:a,null)
  const count=session.intents.length,done=session.intents.filter(i=>i.status==='done').length
  return {first:session.first,x5:session.speeds.find(o=>o.value===5)?.at,longest,count,done}
}
const time=n=>n==null?'无':n.toFixed(1)+' 秒'
const completion=(done,count)=>count?done+'/'+count+'（'+(100*done/count).toFixed(1)+'%）':'暂无意图'
export function summary(files){
  if(!files.length)throw Error('请提供一个或多个导出的 JSON 文件。')
  const lines=[]
  let total=0,finished=0,n=0
  for(const path of files){
    const data=JSON.parse(readFileSync(path,'utf8'))
    if(data.version!==1||!Array.isArray(data.sessions))throw Error('无法识别记录 '+basename(path))
    for(const [i,s] of data.sessions.entries()){
      const {first,x5,longest:g,count,done}=describe(s)
      lines.push(basename(path)+' · 第 '+(i+1)+' 局 · '+(s.mode==='story'?'故事':'沙盒'),
        '  首次操作等待 '+time(first)+'　首次 5 倍速 '+time(x5),
        '  最长空档 '+(g?time(g.to-g.from)+'（'+time(g.from)+' 至 '+time(g.to)+'）':'无超过 60 秒的空档'),
        '  意图完成 '+completion(done,count))
      total+=count;finished+=done;n++
    }
  }
  lines.push('共 '+n+' 局　意图完成 '+completion(finished,total))
  return lines.join('\n')
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  try{console.log(summary(process.argv.slice(2)))}catch(error){console.error(error.message);process.exitCode=1}
}
