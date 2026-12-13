import { round, jobs } from '../sim/grid.js'
export const task=p=>p.job?(p.path.length?'前往':'')+jobs[p.job][0]:'思考下一步';
export const portraits=p=>'person'+p.v+'00';
export const meter=(name,n,col)=>'<div class="bar"><span>'+name+'</span><i><u style="width:'+n+'%;background:'+col+'"></u></i><b>'+round(n)+'</b></div>';
