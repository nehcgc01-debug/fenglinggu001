export const tools=[
  ['观察','cursor',['inspect']],['地形','grass',['grass','sand','road','bridge']],['水域','water',['water']],['植被','tree0',['tree','pine','bush','wheat']],['矿石','rock0',['rock']],['生物','person100',['person','sheep','chicken','rabbit']],['建筑','home0',['home','mill','camp','fence','bridge']],['自然','cloud',['rain','sun','grow']],['清除','erase',['erase']]
];
const buildings=['home','camp','fence','mill','bridge']
export const storyTools=[
  ['观察','cursor',['inspect'],'◎ 看看村民的心愿和打算'],
  ['降雨','cloud',['rain'],'✦ 神迹 · 落一场雨'],
  ['催生','sprout',['grow'],'✦ 神迹 · 让附近的作物成熟'],
  ['显化','home0',buildings,'✦ 神迹 · 直接放置建筑，消耗信仰'],
  ['蓝图','wood',buildings,'◇ 铺路 · 免费标出工地，等村民来建'],
  ['托梦','moon',['dream'],'◇ 铺路 · 让一件事更值得惦念'],
  ['风语','bell',['whisper'],'◇ 铺路 · 邀两个人傍晚相见']
].map(t=>Object.assign(t,{draft:true}))

export function shortcut(story,key){
  const index=Number(key)-1
  return /^[1-9]$/.test(key)&&index<(story?storyTools:tools).length?index:-1
}
export function offerForm(s,kind,p,friend,place,task,labels){
  const select=(field,id)=>'<select aria-label="'+field+'" data-choose="'+field+'">'+s.people.map(q=>
    '<option value="'+q.id+'" '+(q.id===id?'selected':'')+'>'+q.name+'</option>').join('')+'</select>'
  const options=(field,values,active)=>'<select aria-label="'+field+'" data-choose="'+field+'">'+values.map(v=>
    '<option value="'+v+'" '+(active===v?'selected':'')+'>'+(labels[v]??v)+'</option>').join('')+'</select>'
  return select('村民',p)+(kind==='dream'?options('心意',['build','tend','grind','pack','repair','gather','visit','wood','food','stone','all'],task):
    ' 和 '+select('同伴',friend)+options('地点',['河边','篝火','磨坊'],place))+
    '<button class="active" data-send="'+kind+'">'+(kind==='dream'?'托梦':'捎口信')+'</button>'
}
