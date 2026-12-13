import { clockText, day } from '../sim/grid.js'
export const resources=[['people','居民'],['apple','食物'],['wood','木材'],['rock0','石料'],['heart','信仰']];
export function entry(icon,e,all=false){
  return '<div class="entry">'+icon(e.icon)+'<time>'+(all?'第'+day(e.t)+'天 ':'')+clockText(e.t)+'</time><span>'+e.msg+'</span></div>';
}
