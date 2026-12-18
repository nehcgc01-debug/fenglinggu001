import { round, jobs } from '../sim/grid.js'
export const task=p=>p.job?(p.path.length?'前往':'')+jobs[p.job][0]:'思考下一步';
export const portraits=p=>p.story?'lead'+p.name+'00':'person'+p.v+'00';
export const meter=(name,n,col)=>'<div class="bar"><span>'+name+'</span><i><u style="width:'+n+'%;background:'+col+'"></u></i><b>'+round(n)+'</b></div>';

export function summary(result){
  return '<div class="inset numbers">'+[
    [result.found,'找回的记忆'],[result.powers,'神力次数'],[result.villagers,'村民圆愿']
  ].map(([value,label])=>'<p><strong>'+value+'</strong>'+label+'</p>').join('')+'</div>'
}
export function book(entries){
  return entries.map(({who,text})=>'<div class="memory"><b>'+who+'</b><p>'+text+'</p></div>').join('')
}
