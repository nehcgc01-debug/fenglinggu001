import { openHearth,openExchange } from './ui/hearth.js'
import { hearthAt } from './art/hearth.js'
import { strained,teamed } from './story/hearth.js'
import { pairs } from './content/hearth.js'
import { innBadge,openInn } from './ui/inn.js'
import { isInn } from './art/inn.js'
import { watchValley,waitRate } from './ui/next.js'
import { openRiver,riverBadge } from './ui/river.js'
import { localRecorder } from './ui/playtest.js'
import { lesson } from './story/guide.js'
import { attention,drawNeeds,routine,bubble } from './ui/attention.js'
import { playback,nightOf } from './sim/clock.js'
import { roster } from './ui/roster.js'
import { drawDay } from './ui/day.js'
import { feedback,tasks } from './sim/support.js'
import {openTown,townBadge} from './ui/town.js'
import {streetAt} from './art/town.js'
import { cast } from './content/characters.js'
import { lean,impression } from './content/lines.js'
import { journal as journalPages } from './ui/journal.js'
import { portrait } from './art/portraits.js'
import { fog,westBridge } from './story/query.js'
import { clearSpeech,configure,controls,diary,fillForm,moveSpeech,say } from './ui/narration.js'
import { dialogue } from './ui/dialogue.js'
import { showMenu } from './ui/menu.js'
import { B } from './content/balance.js'
import { season } from './sim/seasons.js'
import { browserProgress } from './ui/progress.js'
import { inspector } from './ui/inspector.js'
import { price } from './sim/commands.js'
import { W, H, MX, MY, floor, round, clamp, cell, X, Y, dist, labels, pictures, clockText, day, isAnimal, widthInTiles } from './sim/grid.js'
import { Art } from './art/sprites.js'
import { Valley } from './sim/valley.js'
import { Ground } from './render/ground.js'
import { drawWorld, spriteOf } from './render/world.js'
import { tools as sandboxTools, storyTools,shortcut,offerForm } from './ui/tools.js'
import { resources, entry } from './ui/hud.js'
import { task, portraits, meter } from './ui/panels.js'
'use strict';
const $=q=>document.querySelector(q);
const imageURLs={};
function src(id){return imageURLs[id]??=Art[id].toDataURL();}
function icon(id){return '<img alt="" src="'+src(id)+'">';}
const shapes={
  pause:'M4 3h6v18H4zM14 3h6v18h-6z',
  play:'M5 2v20l16-10z',
  gear:'M9 1h6v3l3 1 2-2 3 5-3 2v4l3 2-3 5-2-2-3 1v3H9v-3l-3-1-2 2-3-5 3-2v-4L1 8l3-5 2 2 3-1zM10 8v1H9v1H8v4h1v1h1v1h4v-1h1v-1h1v-4h-1V9h-1V8z',
  sound:'M1 9h5l7-6v18l-7-6H1zM15 8h2v2h1v4h-1v2h-2zM18 5h2v2h2v2h1v6h-1v2h-2v2h-2v-3h2V8h-2z',
  mute:'M1 9h5l7-6v18l-7-6H1zM15 9l2-2 3 3 2-2 2 2-2 2 2 2-2 2-2-2-3 3-2-2 3-3z',
  home:'M10 1h4v3h3v2h2v2h1v2h3v4h-3v3h-2v2h-2v1h-2v3h-4v-3H7v-2H5v-2H4v-2H1v-4h3V7h2V5h2V4h2zM9 7v1H8v1H7v6h1v1h1v1h6v-1h1v-1h1V9h-1V8h-1V7zM10 10h4v4h-4z',
  close:'M2 5l3-3 7 7 7-7 3 3-7 7 7 7-3 3-7-7-7 7-3-3 7-7z'
};
const svg=k=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="'+shapes[k]+'"/></svg>';
const canvas=$('#world'),c=canvas.getContext('2d',{alpha:false}),map=$('#map'),mc=map.getContext('2d');

const recorder=localRecorder(),progress=browserProgress()
const westX=(X(westBridge[0])+X(westBridge.at(-1)))/2,westY=Y(westBridge[0])
const previous=new Map()
let sim,ground,particles=[],visible=[];
let meetingView=null,watching=null,manualNight=null,pressTimer,readingBubble=false
let speed=1,lastSpeed=1,tool=0,mode='inspect',brush=1,selected=null,follow=false;
let vw,vh,z=1,cx=0,cy=0,scale,mouse=null,showThoughts=true,showFeed=true;
let sound=false,audioCtx,nextNote=0,note=0;
let tools=sandboxTools,recipient,friend,place,taskChoice
let atMenu=true,blueprint=false,explained=false
function freshSeed(){return 1+crypto.getRandomValues(new Uint32Array(1))[0]%999999}
function loadGame(data,seed=571,mode='sandbox'){
  watching=null
  meetingView=null
  manualNight=null
  $('#daily').signature=null
  clearSpeech();previous.clear();sim=new Valley(seed,data,mode);ground=new Ground(sim);particles=[];
  if(sim.mode==='story'&&!data){
    try{if(localStorage.getItem('windvale-guide')==='off')sim.commands.execute({type:'setting',key:'guide',value:false})}catch{}
  }
  tools=sim.mode==='story'?storyTools:sandboxTools
  document.body.classList.toggle('story',sim.mode==='story')
  recipient=sim.people.find(p=>p.name==='阿木')?.id??sim.people[0]?.id
  friend=sim.people[0]?.id;place='河边';taskChoice='build'
  $('#roster').hidden=sim.mode!=='story'
  makeTools()
  sim.emit=(a,img,label,notice=false)=>particles.push({id:a.id,notice,x:a.x,y:a.y-26,img,label,age:0});
  sim.redraw=cells=>ground.refresh(cells);
  sim.onChoose=p=>{
    if(showThoughts&&!watching&&routine(playback(sim,speed,manualNight),selected,p.id)&&p.job==='chat'&&Math.abs(p.x-cx)<vw*.42&&Math.abs(p.y-cy)<vh*.37)say(sim,p)
  }
  sim.changed=()=>ground.map();
  cx=cy=0;z=1;selected=null;follow=false;
  resize();$('#detail').hidden=true;
}
function resize(){
  scale=(innerWidth<650?1.29:clamp(Math.min(innerWidth/702,innerHeight/395),1.28,2.8))*z;
  vw=canvas.width=Math.min(MX*2,round(innerWidth/scale));
  vh=canvas.height=Math.min(MY*2,round(innerHeight/scale));
  c.imageSmoothingEnabled=false;limitCamera();
}
function limitCamera(){
  cx=clamp(cx,-MX+vw/2,MX-vw/2);cy=clamp(cy,-MY+vh/2,MY-vh/2);
}
function stopFollowing(){
  if(follow){
    const btn=detail.querySelector('[data-action="follow"]');
    if(btn){btn.classList.remove('active');btn.textContent='跟随视角';}
  }
  follow=false;
}
function zoom(f,x=innerWidth/2,y=innerHeight/2){
  stopFollowing();
  const w=vw,h=vh;
  z=clamp(z*f,Math.max(.58,innerWidth*1.01/(2*MX*scale/z),innerHeight*1.01/(2*MY*scale/z)),2.4);
  resize();cx+=(w-vw)*(x/innerWidth-.5);cy+=(h-vh)*(y/innerHeight-.5);limitCamera();
}
function meetingRate(){
  if(watching?.town)return 96
  return watching?.fire&&sim.t-watching.start<20?4:waitRate
}
function render(){
  if(follow&&selected){
    cx=selected.x;cy=selected.y-10;
    if(innerWidth<=600)cy-=vh*.155;
    limitCamera();
  }
  const rate=watching?meetingRate():playback(sim,speed,manualNight)
  if(rate>=5&&!$('#speech').hidden)clearSpeech()
  updateWest()
  moveSpeech(sim,cx,cy,vw,vh)
  visible=drawWorld({meetingView,previous,c,mc,sim,ground,cx,cy,vw,vh,selected,speed:rate,showThoughts,particles,mouse,dragging,tool,mode,brush,paintable,panelOpen:$('#panel').open});
}
const keys=new Set(),pointers=new Map();
let dragging=false,stroke=null,multi=0,toastTimer=0;
function toast(s){
  $('#toast').textContent=s;$('#toast').hidden=false;
  clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').hidden=true,2150);
}
function setSpeed(n,manual=false){
  if(manual)manualNight=nightOf(sim.t)
  if(n!==speed)recorder.speed(n,manual?'manual':'system')
  speed=n;if(n)lastSpeed=n;
  $('#pause').innerHTML=svg(n?'pause':'play');
  document.querySelectorAll('[data-speed]').forEach(b=>b.classList.toggle('chosen',+b.dataset.speed===n));
}
function paintable(){return !(sim.mode==='story'&&mode==='bridge')&&!blueprint&& ['grass','water','sand','road','bridge','erase','grow'].includes(mode);}
function setTool(n){
  if(!tools[n])return
  tool=n;brush=1;blueprint=sim.mode==='story'&&n===4;
  if(sim.mode==='story'&&selected?.k==='person')recipient=selected.id
  const building=lesson(sim)?.kind==='build'
  if((sim.mode==='story'?[3,4].includes(n):n===6)&&!explained&&!building){toast(feedback.plan.text);explained=true}
  mode=tools[n][2][0];
  if(building&&mode==='dream'){
    recipient=sim.people.find(p=>p.name==='阿木').id
    taskChoice='build'
  }
  if(building&&blueprint&&!sim.bridgeBy&&!sim.sites.some(o=>o.west)){
    mode='bridge'
    focusWest()
  }
  if(sim.mode==='story'&&mode==='rain'){
    inspect(null)
    act({type:'rain'})
    return setTool(0)
  }
  document.body.classList.toggle('paint',!!n);
  canvas.classList.toggle('edit',!!n);
  $('#hint').hidden=true;
  if(n)inspect(null);
  document.querySelectorAll('#tools button').forEach((b,i)=>{b.classList.toggle('active',n===i);b.setAttribute('aria-pressed',n===i);});
  options();
  if(building&&blueprint)$('#options [data-mode=bridge]')?.scrollIntoView({block:'nearest',inline:'nearest'})
}
function options(){
  const el=$('#options'),items=tools[tool][2];
  el.dataset.unlocked=sim.earned
  if(['dream','whisper'].includes(mode)){
    if(mode==='whisper'&&recipient===friend)friend=sim.people.find(p=>p.id!==recipient)?.id
    el.hidden=false
    el.innerHTML=offerForm(sim,mode,recipient,friend,place,taskChoice,labels)
    return
  }
  el.hidden=items.length<2&&!paintable();
  let html=items.length>1?items.map(k=>'<button data-mode="'+k+'" class="'+(mode===k?'active':'')+'">'+icon(pictures[k])+labels[k]+(blueprint?'':sim.mode==='story'&&sim.earned<B.unlock[k]?' · 待解锁':price(sim,k)?' · '+price(sim,k):'')+'</button>').join(''):'';
  if(sim.mode==='sandbox'&&tool===6)html='<button data-plan="no" class="'+(!blueprint?'active':'')+'">直接放置 · 神迹耗信仰</button><button data-plan="yes" class="'+(blueprint?'active':'')+'">放置蓝图 · 铺路免费</button>'+html
  if(paintable()){
    if(html)html+='<i class="sep"></i>';
    for(const size of [1,3,5])html+='<button class="brush '+(brush===size?'active':'')+'" data-size="'+size+'" title="'+size+' × '+size+'" aria-label="'+size+' 格画笔"><i style="width:'+(size*2+4)+'px;height:'+(size*2+4)+'px"></i></button>';
  }
  el.innerHTML=html;
}
let priorLog='';
function updateHUD(){
  recorder.scan(sim)
  document.body.classList.toggle('canUndo',sim.commands.history.length>0)
  drawDay($('#daily'),sim,icon,!!watching)
  riverBadge($('#river'),sim)
  innBadge($('#inn'),sim)
  townBadge($('#town'),sim)
  drawNeeds($('#needs'),attention(sim),icon)
  if(selected?.k==='person'&&!sim.people.includes(selected)){inspect(null);return}
  if(tool&&sim.mode==='story'&&Number($('#options').dataset.unlocked)!==sim.earned)options()
  $('#weather').title=sim.dry?'麦田干旱，盼着一场雨':''
  $('#time').textContent=sim.result?'长冬过后':season(sim)+' · 第 '+day(sim.t)+' 天  '+clockText(sim.t);
  document.body.dataset.lesson=lesson(sim)?.kind??''
  const journal=$('#journal')
  journal.hidden=sim.mode!=='story'
  const title=sim.result?.title??('风的记忆　'+sim.fragments.length+' / 20')
  if(!journal.hidden&&journal.textContent!==title)journal.innerHTML=icon('bell')+title
  if(!journal.hidden)journal.firstChild.style.transform='rotate('+lean(sim.axes)*30+'deg)'
  const weather=sim.rain>0?'cloud':sim.t%480>390||sim.t%480<116?'moon':'sun';
  if($('#weather').getAttribute('src')!==src(weather))$('#weather').src=src(weather);
  const amounts=[sim.people.length,sim.store.food,sim.store.wood,sim.store.stone,sim.faith];
  document.querySelectorAll('#resources b').forEach((b,i)=>b.textContent=amounts[i]);
  if(sim.log[0]!==priorLog){
    priorLog=sim.log[0];$('#recent').innerHTML=sim.log.slice(0,3).map(e=>entry(icon,e)).join('');
  }
  if(selected)updateDetail();
  $('#feed').hidden=!showFeed||!!selected&&innerHeight<730;
}
function makeTools(){
  $('#tools').setAttribute('aria-label',sim.mode==='story'?'风的力量':'沙盒工具')
  $('#tools').innerHTML=tools.map(([name,id,,tip],i)=>'<button title="'+(tip??name)+'" aria-label="'+name+'" data-tool="'+i+'"><kbd>'+(i+1)+'</kbd>'+icon(id)+'<span>'+name+'</span></button>').join('')
}
function init(){
  document.querySelectorAll('[data-img]').forEach(el=>el.src=src(el.dataset.img));
  $('#home').innerHTML=svg('home');$('#audio').innerHTML=svg(sound?'sound':'mute');$('#settings').innerHTML=svg('gear');
  $('#resources').innerHTML=resources.map(([id,name])=>'<span title="'+name+'">'+icon(id)+'<b></b></span>').join('');
  loadGame(null)
  setTool(0);setSpeed(1);updateHUD();render()
  openMenu()
}
function openMenu(){
  recorder.stop()
  atMenu=true
  const slots=progress.load()
  showMenu(panel,icon,slots,progress,recorder,mode=>{
    atMenu=false
    const data=slots[mode]
    loadGame(data,data?.seed??freshSeed(),mode)
    setTool(0);setSpeed(1);updateHUD();render()
    recorder.begin(sim,speed)
    if(data?.version===1)save()
    if(sim.scenes.length)playScene()
  })
}
const panel=$('#panel'),detail=$('#detail');
const heading=(id,title)=>'<h2>'+icon(id)+title+'<button class="close" data-action="close" aria-label="关闭">'+svg('close')+'</button></h2>';
const btn=(text,action,active=false)=>'<button class="btn '+(active?'active':'')+'" data-action="'+action+'">'+text+'</button>';
const row=(...items)=>'<div class="row">'+items.join('')+'</div>';
const priorities=v=>row(...['all','food','wood','stone','build',...(sim.mode==='story'&&selected?['visit','pack','repair','gather','tend','grind']:[])].map(k=>btn(labels[k],'goal-'+k,k===v)));
function inspect(p){
  selected=p;follow=false;detail.hidden=!p;
  if(!p){updateHUD();return;}
  $('#hint').hidden=true;
  recorder.panel(p.k==='person'?'villager':'object')
  if(p.story)sim.commands.execute({type:'observe',id:p.id})
  const person=p.k==='person',animal=isAnimal(p.k);
  detail.innerHTML=heading(person?portraits(p):pictures[p.k],person?p.name:labels[p.k])+
    (p.story?'<div id="respond"></div>':'')+'<div id="stats"></div>'+(person?'<h3>'+(sim.mode==='story'?'托梦 · 明早散去':'优先任务')+'</h3><div id="goals">'+priorities(p.priority)+'</div>':'')+
    (person?'<p id="diary"></p>':'')+
    (animal||person?'<div class="rule"></div>'+row(btn('跟随视角','follow')):'')+(person?'<section id="thinking"></section>':'');
  if(p.story){
    const img=detail.querySelector('h2 img')
    img.className='face'
    img.src=portrait(p.name,p.mood<40?'low':p.mood>75?'happy':'calm')
  }
  detail.scrollTop=0
  if(person)diary(sim,p,$('#diary'))
  updateHUD();
}
// Suggest an existing tool for the villager's current wish. The player
// can still change the recipient or location before sending anything.
function suggestion(p){
  if(lesson(sim)||sim.result)return
  const d=sim.days.at(-1)
  const item=d?.day===day(sim.t)&&d.items.find(o=>o.who===p.name&&!o.done&&!o.skipped&&!o.guide)
  const wish=item||p.wishes[0]
  if(!wish)return
  const {kind,text,friend:other}=wish
  if(other)return {text,title:'风语 · 约'+other+'去河边',other}
  if(kind==='bridge'&&!sim.bridgeBy)return {text,title:'看看西河木桥',bridge:true}
  if(['camp','mill','home'].includes(kind)&&!sim.sites.some(o=>o.kind===kind))return {text,title:'选'+labels[kind]+'蓝图',plan:kind}
  const value=tasks[kind]??(kind==='wood'?'wood':null)
  if(value)return {text,title:'托梦 · '+labels[value],value}
}
function respondTo(p){
  const offer=suggestion(p)
  if(!offer)return
  if(offer.bridge){inspect(null);setTool(0);showPanel('journal')}
  else if(offer.plan){setTool(4);mode=offer.plan;options()}
  else if(offer.other){
    friend=sim.people.find(q=>q.name===offer.other).id;place='河边';setTool(6)
  }else{taskChoice=offer.value;setTool(5)}
}
function updateDetail(){
  const p=selected;
  if(p.k==='person'){
    if(p.story){
      const response=$('#respond'),offer=suggestion(p)
      const key=offer&&offer.title+offer.text
      if(response.key!==key){
        response.key=key
        response.innerHTML=offer?row(btn(offer.title+'　›','respond',true)):''
      }
    }
    $('#stats').innerHTML=meter('饱腹',p.food,'#ffb651')+meter('体力',p.energy,'#95d465')+meter('心情',p.mood,'#ff9195')+
    '<p>'+p.traits.join(' · ')+(p.cold?' · 有些冷':'')+(p.wheat?' · 背着麦子':'')+'</p>'+p.wishes.map(w=>'<p>祈愿 · '+w.text+'</p>').join('')+
    '<div class="inset"><strong>'+task(p)+'</strong><p>'+(p.job?p.reason:'看看周围有什么需要帮忙的。')+'</p></div>';
    const info=$('#thinking')
    const lastDecision=sim.choices.get(p.id)
    if(lastDecision&&info.lastDecision===lastDecision&&info.lastMemory===p.memory[0]&&p.job)return
    info.lastDecision=lastDecision
    info.lastMemory=p.memory[0]
    const ties=Object.entries(p.bonds).sort((a,b)=>b[1]-a[1]).slice(0,4)
    const bio=p.story?cast.find(c=>c.name===p.name)?.bio:''
    const friends=p.story?pairs.filter(o=>o.pair.includes(p.name)&&(strained(sim,o.id)||teamed(sim,o.id))).map(o=>
      btn((strained(sim,o.id)?'心结':'搭档')+' · '+o.pair.find(n=>n!==p.name)+'　›','social-'+o.id)):[]
    info.innerHTML=(friends.length?row(...friends):'')+(bio?'<p>'+bio+'</p>':'')+inspector(sim,p)+'<h3>相处</h3><p>'+ties.map(([name,n])=>name+' '+n).join(' · ')+'</p>'+'<h3>最近的记忆</h3>'+p.memory.slice(0,5).map(m=>'<p>'+m.text+'</p>').join('')
  }else{
    const desc={
      wheat:'成熟后村民可以收割，每次收获 4 份食物。',bush:'果实成熟后可采集 2 份食物。',
      rock:'村民从这里采集石料，耗尽后会逐渐恢复。',tree:'村民可以采集木材。树木耗尽后会重新生长。',pine:'常青的松树，为村庄提供木材。',
      home:'可以容纳 3 位居民，还能让疲惫的村民恢复体力。',mill:'村民把附近的麦子背到这里，磨成双份面粉。',camp:'夜幕降临时，篝火旁的谈笑让人亲近。',fence:'圈出田地或牧场，村民和动物会绕开它。',
      chicken:'每天产两枚蛋，给大家加餐。',rabbit:'会啃食麦苗。围好篱笆，可以挡住它。',sheep:'每天产毛，冬日能少烧一些柴。'
    };
    let extra='';
    if(p.stock!==undefined)extra='<p>可采集 '+(p.growth>=.85?p.stock:0)+' 次</p>';
    if(['wheat','bush','tree','pine','rock'].includes(p.k))extra+=meter(p.growth>=.85?'成熟':'生长',p.growth*100,'#a7da52');
    if(p.k==='home')extra='<p>村庄总床位 '+sim.people.length+' / '+sim.capacity()+'</p>';
    $('#stats').innerHTML='<p>'+desc[p.k]+'</p>'+extra;
  }
}
function showPanel(screen,tab){
  if(!panel.open||panel.dataset.screen!==screen)recorder.panel(screen)
  panel.dataset.screen=screen
  if(screen==='town'){
    keys.clear()
    openTown({panel,s:sim,act,icon,save,chime,wait(){
      const start=day(sim.t)
      panel.close();inspect(null);setTool(0)
      watching=()=>{
        if(sim.scenes.length||sim.result)return '风带来了一段往事'
        if(day(sim.t)!==start){
          save()
          showPanel('town')
          return '南街开市了'
        }
      }
      watching.town=true
      toast('快进到明天 · 轻触可停')
    }})
    return
  }
  if(screen==='hearth'&&sim.mode==='story'){
    keys.clear()
    openHearth({panel,s:sim,tab,act,save,chime,icon,watch(){
      const request=sim.hearth.pending
      panel.close()
      inspect(null);setTool(0)
      cx=0;cy=-vh*.1;limitCamera()
      clearSpeech()
      watching=()=>{
        if(sim.result)return '长冬已过'
        if(sim.hearth.pending===request)return sim.scenes.length?'有人带来了往事':null
        save()
        const latest=sim.hearth.visits.at(-1)
        if(latest?.t!==sim.t)return '没能碰面，今天还能重约'
        meetingView=latest
        return '在火边相见了'
      }
      watching.fire=true
      watching.start=sim.t
      updateHUD()
    }})
    return
  }
  if(screen==='inn'&&sim.mode==='story'){
    keys.clear()
    openInn({panel,s:sim,act,save,icon,chime})
    return
  }
  if(screen==='river'){
    keys.clear()
    openRiver({panel,s:sim,act,save,icon,chime,entry:tab})
    return
  }
  let html='';
  if(screen==='roster')html=heading('people','山谷里的五个人')+row(btn('围炉 · 牵线和心结','social',true))+roster(sim)
  if(screen==='settings'){
    html=heading('grass','游戏设置')+
      row(btn(sound?'声音 · 开':'声音 · 关','sound',sound),btn('想法气泡','thoughts',showThoughts),btn('世界动态','feed',showFeed))+
      (sim.mode==='story'?row(btn('头顶名字','names',sim.settings.names!==false),btn('夜里快进','fastNight',sim.settings.fastNight!==false),btn('初次引导','guide',sim.settings.guide!==false),btn('角色名册','roster'),btn('风的记忆','journal'),btn('河灯来信','river'),btn('风驿驮队','inn'),btn('炉边之约','hearth')):'')+
      (sim.mode==='sandbox'?'<h3>沙盒</h3>'+row(btn('神力免费','free',sim.settings.free),btn('生存压力','survival',sim.settings.survival)):'')+
      row(btn('南街 · 经营与节庆','town'))+'<h3>试玩记录</h3>'+row(btn('试玩记录 · '+(recorder.enabled?'开':'关'),'record',recorder.enabled),btn('导出 JSON','exportLog'),btn('清空并关闭','clearLog'))+
      '<p class="privacy">'+(recorder.data.sessions.length?'已记录 '+recorder.data.sessions.length+' 段。':'')+(recorder.temporary?'浏览器禁止存储，请在关闭前导出。':'只存于本机，不会上传。')+'记录操作时间、面板、速度、空档、意图和记忆。</p>'+
      '<h3>文字与声音</h3>'+row(btn('日记与闲聊接口','narrative'),btn('回到主菜单','menu'))+
      '<h3>世界存档</h3><p>'+(progress.temporary?'进度暂存于本页，刷新或关闭会丢失本次更改。':'故事与沙盒分开自动保存，每种模式还可保留一份手动存档。')+'</p>'+
      row(btn('手动存档','save'),btn('读取存档','restore'),btn('新世界','new'))+
      '<div class="rule"></div>'+row(btn('玩法说明','help'),btn('继续游戏','close',true));
  }
  if(screen==='narrative'){
    html=heading('book','叙事设置')+controls+row(btn('返回','settings'),btn('保存设置','configure',true))
  }
  if(screen==='journal'){
    html=heading('bell',sim.result?.title??'风的记忆')+journalPages(sim,tab??0,icon,btn,row)
  }
  if(screen==='help'){
    html=heading('book','玩法说明')+
      '<h3>南街经营 · B</h3><p>点“经营”选地开坊。铜钱来自订单、陶窑和节庆。工坊每天零点自动送货，开工可额外生产，需支付标出的原料。工班当天用完，次日重置。把相配的工坊上下或左右挨着摆，可以多收货。</p>'+
      '<p>点“街闻”处理当日来客。节庆整季都能玩，过关自动领一次奖励。快进会让全村一起过日子，遇到剧情或轻触会停。到设置的“新世界”里输入山谷编号，可以复玩同一套经营条件。</p>'+
      '<h3>观察村民</h3><p>用观察工具点村民，查看他当前的打算、饱腹度和体力。点左上角的风铃谷，可以为全村设定优先任务。</p>'+
      '<h3>改变世界</h3><p>选择底部工具，点击或拖动绘制。河水会阻断道路，用地形里的木桥连接两岸。清除可移走物件、动物和建筑，保留村民。</p>'+
      '<h3>听见心愿</h3><p>头顶的气泡藏着心愿。无论谁来回应，你都会得到信仰。工具旁的数字是需要的信仰点数。点风铃能翻看已找回的记忆。</p>'+
      '<h3>冬日准备</h3><p>村民会将木料和石块做成粮箱，入冬后每日开仓。冬天麦苗和浆果停止生长，羊毛能帮木屋省柴。生存压力会增加饥饿和冬日霜损。</p>'+
      '<h3>村庄成长</h3><p>村民会根据自身需求、资源储量和路程选择工作，急需吃饭或休息时会先照顾自己。每间房需要 18 木材和 8 石料，可容纳 3 人。空床和充足食物会吸引新居民。</p>'+
      '<h3>视角与快捷键</h3><p>拖动空地平移，滚轮或双指缩放。右键拖动或 WASD 随时移动视野。1–9 切换工具，空格暂停，H 回到村庄，Esc 退出当前工具。Z 或 Ctrl + Z 撤销最近一次改造。</p>'+
      row(btn('返回','settings'),btn('开始观察','close',true));
  }
  if(screen==='help'&&sim.mode==='story'){
    html=heading('bell','风的力量')+storyTools.map(([name,id,,tip])=>'<p><b>'+name+'</b>　'+tip+'</p>').join('')+
      '<h3>炉边之约</h3><p>点今日风向旁的围炉或按 F。议事会决定村里的新行当和人情。每天可为一对村民牵线，等他们真的在火旁见面就能交心、解开心结，也可能提前听见下文。搭档每天第一次采收、磨粉、装箱、浇水或补屋时，额外带回一份出产。每对村民还有一件火边小事，能决定把东西留给村里，还是送给另一位邻居。村志能重听对白、查看收获。</p>'+
      '<h3>风驿驮队</h3><p>点风驿或按 J，选一位带队人，点货物装车。口粮、取暖、修补旁的数字是已有量与需要量。只要一站备齐就能出发。单送一站，基础回礼多五成，零头舍去。同时满足两站能获得两份基础回礼和额外信仰。收过河灯的带队人专长会增强。第 1、3、5 趟回程后可以改建，方案在本局保留。</p>'+
      '<h3>河灯来信</h3><p>点河灯或按 L。旋转风向标把信送到一个渡口，沿途可拾取萤火。每天清晨解锁一封，漏掉的信可以在长冬结束前补送。信匣里能重读回信。</p>'+
      '<h3>等一等</h3><p>引导结束后，可从今日风向快进到下一个事件。再次点击可提前停止，恢复先前的速度。</p>'+
      '<p>按数字键切换。点今日风向可收起卡片。托梦和风语在次日清晨散去，吃饭和休息仍可能更重要。</p>'+row(btn('返回','settings'))
  }
  if(screen==='history'){
    html=heading('book','世界动态')+'<div class="list">'+sim.log.map(e=>entry(icon,e,true)).join('')+'</div>';
  }
  if(screen==='village'){
    html=heading('people','风铃谷')+'<p>第 '+day(sim.t)+' 天　'+clockText(sim.t)+'　·　居民 '+sim.people.length+'　·　床位 '+sim.capacity()+'</p>'+
      row(btn('经营南街 · '+sim.town.coin+' 钱','town'))+'<div class="inset">'+row(...resources.slice(1).map(([id,n],i)=>'<span>'+icon(id)+' '+n+' '+[sim.store.food,sim.store.wood,sim.store.stone,sim.faith][i]+'</span>'))+'</div>'+
      '<div class="inset">'+row(...[['flour','面粉',sim.store.flour],['egg','蛋',sim.store.eggs],['wool','羊毛',sim.store.wool],['apple','冬储',sim.store.reserve]].map(([id,n,v])=>'<span>'+icon(id)+' '+n+' '+v+'</span>'))+'<p>面粉和蛋为累计产量，已计入食物。冬储会在冬日开仓。</p></div>'+
      (sim.mode==='story'?'<h3>风的记忆 · '+sim.fragments.length+'</h3><p>累计信仰 '+sim.earned+'。达到 4 可催生、点篝火和立篱笆，8 可盖屋，12 可建磨坊。木桥与雨从醒来时就可使用。</p>':'')+
      sim.sites.map(o=>row(btn('把材料留给'+labels[o.kind]+' · '+(o.wood+o.stone)+'/'+(o.need.wood+o.need.stone),'allocate-'+o.id,o.assigned))).join('')+
      (sim.mode==='sandbox'?'<h3>全村优先任务</h3>'+priorities(sim.goal)+'<p>单独安排过任务的居民会保留个人目标。</p>':'')+
      '<h3>居民名册</h3><div class="list">'+sim.people.map(p=>'<button data-action="see-'+p.id+'">'+icon(portraits(p))+p.name+'<span>'+task(p)+'　›</span></button>').join('')+'</div>';
  }
  if(screen==='new'||screen==='restore'){
    if(screen==='restore'&&!readManual()){panel.close();toast('还没有手动存档');return;}
    html=heading('grass',screen==='new'?'生成新世界':'读取存档')+'<p>这会替换当前模式的自动进度。另一种模式和手动存档仍会保留。</p>'+
      (screen==='new'?'<label>山谷编号 · 当前 '+sim.seed+'<input id="seed" inputmode="numeric" maxlength="6" pattern="[1-9][0-9]{0,5}" placeholder="留空随机，或填 1 至 999999"></label><p>同一编号可复现地块、街闻、订单和节庆题目。</p>':'')+'<div class="rule"></div>'+row(btn('取消','settings'),btn('确认','confirm-'+screen,true));
  }
  panel.innerHTML=html;
  if(screen==='journal'){
    panel.querySelector('h2 img').style.transform='rotate('+lean(sim.axes)*30+'deg)'
    const assigned=panel.querySelector('[data-action=reserveWest].active')
    if(assigned)assigned.disabled=true
  }
  if(screen==='narrative')fillForm()
  if(!panel.open){keys.clear();panel.showModal();}
  panel.scrollTop=0;
}
function save(manual=false){
  return !atMenu&&progress.write(sim.snapshot(),manual)
}
function readManual(){
  return progress.load(true)[sim.mode]
}
function act(cmd,group){
  const result=sim.commands.execute(cmd,group)
  if(result.ok&&cmd.type==='setting'&&cmd.key==='guide'){
    try{localStorage.setItem('windvale-guide',cmd.value?'on':'off')}catch{}
  }
  if(!result.ok)toast(result.error)
  updateHUD()
  return result.ok
}
function rewind(){
  if(!sim.commands.undo()){toast('没有可撤销的改造');return;}
  if(selected)inspect(sim.people.includes(selected)||sim.objects.includes(selected)||sim.animals.includes(selected)?selected:null)
  updateHUD();toast('已撤销上一次改造');
}
function handleAction(e){
  const b=e.target.closest('[data-action]');if(!b)return;
  const action=b.dataset.action;
  if(action==='close'){if(panel.open)panel.close();else inspect(null);}
  else if(action==='town')showPanel('town')
  else if(action==='favour')showPanel('hearth','favour')
  else if(action==='social')showPanel('hearth','pair')
  else if(action.startsWith('social-'))showPanel('hearth',+action.slice(7))
  else if(action.startsWith('letter-'))showPanel('river',Number(action.slice(7)))
  else if(action==='respond'&&selected?.story)respondTo(selected)
  else if(action==='menu'){
    save();panel.close();inspect(null);setTool(0);openMenu()
  }
  else if(action.startsWith('page-')){
    showPanel('journal',Number(action.slice(5)))
  }else if(action==='west'||action==='planWest'){
    panel.close();inspect(null);setTool(action==='west'?0:4)
    if(action==='planWest'){
      mode='bridge';options()
      $('#options [data-mode=bridge]')?.scrollIntoView({block:'nearest',inline:'nearest'})
    }
    focusWest()
  }else if(action==='reserveWest'){
    const site=sim.sites.find(o=>o.west)
    if(site&&!site.assigned)act({type:'allocate',id:site.id})
    showPanel('journal')
  }else if(action==='record'){
    recorder.enable(!recorder.enabled,sim,speed)
    showPanel('settings')
  }else if(action==='exportLog')recorder.download()
  else if(action==='clearLog'){recorder.clear();showPanel('settings')}
  else if(action==='configure'){const msg=configure();panel.close();toast(msg)}
  else if(['names','fastNight','guide'].includes(action)){
    act({type:'setting',key:action,value:sim.settings[action]===false});showPanel('settings')
  }
  else if(action==='free'||action==='survival'){
    act({type:'setting',key:action,value:!sim.settings[action]});options();showPanel('settings')
  }
  else if(action==='follow'){follow=!follow;b.classList.toggle('active',follow);b.textContent=follow?'停止跟随':'跟随视角';}
  else if(action==='sound'){toggleSound();showPanel('settings');}
  else if(action==='thoughts'){clearSpeech();showThoughts=!showThoughts;showPanel('settings');}
  else if(action==='feed'){showFeed=!showFeed;updateHUD();showPanel('settings');}
  else if(action==='save'){
    const ok=save(true);panel.close();toast(ok?'手动存档已保存':'仅保存在当前页面，请勿刷新或关闭');
  }else if(action.startsWith('confirm-')){
    const data=action==='confirm-restore'?readManual():null;
    const input=$('#seed')
    if(input&&!input.reportValidity())return
    const seed=data?.seed??(Number(input?.value)||freshSeed())
    panel.close();recorder.stop();loadGame(data,seed,sim.mode);setTool(0);setSpeed(1);recorder.begin(sim,speed);updateHUD();save();
    toast(data?'已读取手动存档':'新的风铃谷已生成');
  }else if(action.startsWith('see-')){
    const p=sim.people.find(a=>a.id===+action.slice(4));
    panel.close();setTool(0);cx=p.x;cy=p.y;limitCamera();inspect(p);
  }else if(action.startsWith('allocate-')){
    act({type:'allocate',id:+action.slice(9)});showPanel('village')
  }else if(action.startsWith('goal-')){
    const k=action.slice(5);
    if(panel.open){
      act({type:'goal',value:k});showPanel('village');
    }else if(selected){
      act({type:sim.mode==='story'?'dream':'priority',id:selected.id,value:k});inspect(selected)
    }
  }else showPanel(action);
}
function toggleSound(){
  if(!audioCtx){
    const Audio=window.AudioContext||window.webkitAudioContext;
    if(!Audio){toast('浏览器不支持音频');return;}
    audioCtx=new Audio();
  }
  sound=!sound;
  if(sound){audioCtx.resume();nextNote=0;}
  else audioCtx.suspend();
  $('#audio').innerHTML=svg(sound?'sound':'mute');
}
function chime(hz,amp,length){
  if(!sound)return;
  const o=audioCtx.createOscillator(),g=audioCtx.createGain(),t=audioCtx.currentTime;
  o.frequency.value=hz
  const tilt=lean(sim.axes)
  o.type=tilt<0?'triangle':'sine'
  if(sim.mode==='story')o.detune.value=tilt*100
  g.gain.value=.001;
  g.gain.exponentialRampToValueAtTime(amp,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+length);
  o.connect(g);g.connect(audioCtx.destination);o.start();o.stop(t+length);
}
function music(){
  if(sound&&audioCtx.currentTime>=nextNote){
    const tune=[659,587,493,440,392,440,493,587,659,784,880,784,659,587,493,392];
    const tone=impression(sim.axes)
    const octave=2**lean(sim.axes)
    chime(tune[note]*octave,tone==='release'?.023:.046,1.5);if(note%4===0)chime([196,220,165,147][note/4],.06,3);
    for(let voice=0;voice<sim.fragments.length;voice++){
      if(note%8===voice%8)chime(tune[(note+voice+3)%tune.length]*(voice<16?2:1)*octave,.015,2.4)
    }
    nextNote=audioCtx.currentTime+([.62,.62,.6,1.7][note%4]);note=(note+1)%tune.length;
  }
}
init();
panel.addEventListener('click',e=>{
  if(panel.classList.contains('start')||panel.classList.contains('scene'))return
  if(e.target===panel){
    const r=panel.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)panel.close();
  }
  handleAction(e);
});
detail.addEventListener('click',handleAction);
function locate(name){
  const p=sim.people.find(a=>a.name===name)
  if(!p)return
  setTool(0);cx=p.x;cy=p.y;limitCamera();inspect(p)
}
$('#needs').onclick=e=>{
  const b=e.target.closest('button')
  if(b?.dataset.find)locate(b.dataset.find)
  else if(b)$('#needs').classList.toggle('fold')
}
$('#daily').onclick=e=>{
  const button=e.target.closest('button')
  if(!button)return
  if(button.dataset.step==='wait'){
    watching=watching?null:watchValley(sim)
    updateHUD()
  }
  else if(button.dataset.step==='hearth')showPanel('hearth')
  else if(button.dataset.step==='river')showPanel('river')
  else if(button.dataset.step==='west'){inspect(null);setTool(0);focusWest();showPanel('journal')}
  else if(button.dataset.step==='skipAll')act({type:'setting',key:'guide',value:false})
  else if(button.dataset.step){
    const step=button.dataset.step
    if(act({type:step})&&step==='bell'&&innerWidth<=600)inspect(null)
  }
  else if(button.dataset.find)locate(button.dataset.find)
  else $('#daily').classList.toggle('fold')
}
$('#town').onclick=()=>showPanel('town')
$('#inn').onclick=()=>showPanel('inn')
$('#river').onclick=()=>showPanel('river')
$('#roster').onclick=()=>showPanel('roster')
$('#journal').onclick=()=>{
  if(lesson(sim)?.kind==='bell')act({type:'bell'})
  showPanel('journal')
}
$('#settings').onclick=()=>showPanel('settings');
$('#history').onclick=()=>showPanel('history');
$('#resources').onclick=$('#village').onclick=()=>showPanel('village');
$('#audio').onclick=toggleSound;
$('#pause').onclick=()=>setSpeed(speed?0:lastSpeed,true);
document.querySelectorAll('[data-speed]').forEach(b=>b.onclick=()=>setSpeed(+b.dataset.speed,true));
$('#home').onclick=()=>{cx=cy=0;stopFollowing();z=1;resize();};
$('#plus').onclick=()=>zoom(1.2);
$('#undo').onclick=rewind;
$('#minus').onclick=()=>zoom(1/1.2);
$('#tools').onclick=e=>{
  const b=e.target.closest('button')
  if(b){const i=+b.dataset.tool;setTool(i);chime(370+i*38,.05,.15)}
}
$('#options').onchange=e=>{
  const {value,dataset}=e.target
  if(dataset.choose==='村民'){
    recipient=+value
    if(mode==='whisper'&&recipient===friend)options()
  }
  if(dataset.choose==='同伴')friend=+value
  if(dataset.choose==='地点')place=value
  if(dataset.choose==='心意')taskChoice=value
}
$('#options').onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.send){
    if(act({type:mode,id:recipient,friend,place,value:taskChoice})){
      const p=sim.people.find(q=>q.id===recipient)
      setTool(0);locate(p.name)
    }
    return
  }
  if(b.dataset.plan)blueprint=b.dataset.plan==='yes'
  else if(b.dataset.mode){
    mode=b.dataset.mode;brush=1;
    if(sim.mode==='story'&&mode==='bridge'&&!sim.bridgeBy&&
      (Math.abs(cx-westX)+68>vw/2||Math.abs(cy-westY)>vh/4))focusWest()
    if(mode==='rain'||mode==='sun'){
      if(act({type:mode}))toast(sim.rain?'开始降雨 · 作物加速生长':'已切换为晴天')
    }
  }else if(b.dataset.size)brush=+b.dataset.size;
  options();
};
function focusWest(){
  stopFollowing()
  cx=westX;cy=westY;z=1;resize()
}
function updateWest(){
  const pin=$('#westPin')
  const visible=sim.mode==='story'&&mode==='bridge'&&!sim.bridgeBy&&(!blueprint||!sim.sites.some(o=>o.west))
  pin.hidden=!visible
  if(!visible)return
  const x=(.5+(westX-cx)/vw)*innerWidth,y=(.5+(westY-cy)/vh)*innerHeight
  pin.style.left=x+'px';pin.style.top=y+'px'
  pin.style.width=Math.max(106,Math.min(260,westBridge.length*16*innerWidth/vw))+'px'
  const text=blueprint?'在这里放木桥蓝图':'显化木桥 · '+price(sim,'bridge')+' 信仰'
  if(pin.getAttribute('aria-label')!==text)pin.setAttribute('aria-label',text)
}
$('#westPin').onclick=()=>{
  if(panel.open||sim.scenes.length||mode!=='bridge'||sim.bridgeBy)return
  if(act(blueprint?{type:'blueprint',kind:'bridge',cell:westBridge[3]}:{type:'bridge',cell:westBridge[3]})){
    setTool(0);chime(520,.06,.17)
  }
}
function worldPoint(e){
  return {x:cx+(e.clientX/innerWidth-.5)*vw,y:cy+(e.clientY/innerHeight-.5)*vh};
}
function hit(pt){
  const candidates=visible.filter(o=>{
    if(fog(sim,cell(o.x,o.y)))return false
    const img=Art[spriteOf(o)],w=img.width/2+(o.k==='person'?3:0);
    return Math.abs(pt.x-o.x)<=w&&pt.y>=o.y-img.height&&pt.y<o.y+4;
  }).reverse();
  return candidates.find(o=>o.k==='person')||candidates[0];
}
function wishAt(e){
  if(!showThoughts||tool||dragging)return
  const point=worldPoint(e),rows=attention(sim)
  for(const p of sim.people){
    const m=bubble(sim,p,rows,playback(sim,speed,manualNight),selected)
    if(m?.text&&Math.abs(m.x-point.x)<=15&&Math.abs(m.y+9-point.y)<=14)return m
  }
}
function hover(e){
  const hint=$('#hint');
  mouse=e.pointerType==='touch'?null:worldPoint(e);
  const msg=wishAt(e),obj=msg?.actor||(mouse&&tool===0&&!dragging&&hit(mouse));
  if(!obj&&mouse&&!dragging&&!tool&&(streetAt(sim,mouse)||sim.mode==='story'&&(isInn(mouse)||hearthAt(sim,mouse)))){
    canvas.style.cursor='pointer';hint.hidden=true;return
  }
  canvas.style.cursor=dragging?'grabbing':obj?'pointer':'';
  if(!obj){hint.hidden=true;return;}
  hint.textContent=msg?obj.name+' · '+msg.text:obj.k==='person'?obj.name+' · '+task(obj):labels[obj.k];
  hint.hidden=false;
  hint.style.left=clamp(e.clientX,hint.offsetWidth/2+4,innerWidth-hint.offsetWidth/2-4)+'px';
  hint.style.top=Math.max(e.clientY-23,60)+'px';
}
function paint(pt){
  if(!stroke||stroke.pan)return;
  if(mode==='dream'||mode==='whisper'){
    const p=hit(pt)
    if(!stroke.last&&p?.k==='person'){
      recipient=p.id;options();stroke.last=p.id
    }
    return
  }
  const target=cell(pt.x,pt.y);
  if(blueprint){
    if(stroke.last==null&&act({type:'blueprint',kind:mode,cell:target})&&mode==='bridge'&&sim.mode==='story'&&westBridge.includes(target))setTool(0)
    stroke.last=target;return
  }
  if(stroke.last===target)return;
  const cells=[];
  const prev=stroke.last??target,steps=paintable()?Math.max(Math.abs(X(prev)-X(target)),Math.abs(Y(prev)-Y(target)))/16:0;
  stroke.last=target;
  for(let s=0;s<=steps;s++){
    const f=steps?s/steps:1;
    const t=cell(X(prev)+(X(target)-X(prev))*f,Y(prev)+(Y(target)-Y(prev))*f);
    const rad=paintable()?(brush-1)/2:0;
    for(let dx=-rad;dx<=rad;dx++)for(let dy=-rad;dy<=rad;dy++){
      const i=t+dx+dy*W,x=X(i),y=Y(i);
      if(i<0||i>=W*H||Math.abs(i%W-t%W)>rad||stroke.touched.has(i))continue;
      stroke.touched.add(i);
      cells.push(i)
    }
  }
  const o=mode==='erase'&&brush===1&&cells.length===1?hit(pt):null
  if(cells.length&&act({type:mode,cells,radius:(brush-1)/2,hit:o?.k==='person'?null:o?.id},stroke)&&!stroke.made){
    stroke.made=true;chime(520,.06,.17)
  }
}
function release(e){
  clearTimeout(pressTimer)
  if(panel.open||sim.scenes.length)return
  if(!pointers.has(e.pointerId))return;
  pointers.delete(e.pointerId);
  if(stroke&&e.type==='pointerup'&&!multi&&!stroke.pan){
    if(!tool&&!dragging){
      if(readingBubble)setTimeout(()=>$('#hint').hidden=true,1600)
      else{
        const pt=worldPoint(e),picked=wishAt(e)?.actor??hit(pt)
        if(!picked&&streetAt(sim,pt))showPanel('town')
        else if(!picked&&sim.mode==='story'&&isInn(pt))showPanel('inn')
        else if(!picked&&sim.mode==='story'&&hearthAt(sim,pt))showPanel('hearth','log')
        else inspect(picked??null)
      }
    }
    else if(tool&&stroke.last==null)paint(worldPoint(e));
  }
  if(!pointers.size){dragging=false;stroke=null;multi=0;canvas.style.cursor='';}
  if(e.pointerType==='touch')mouse=null;
}
canvas.oncontextmenu=e=>e.preventDefault();
canvas.onpointerdown=e=>{
  if(panel.open||sim.scenes.length)return
  readingBubble=false;clearTimeout(pressTimer)
  if(e.pointerType==='touch'&&wishAt(e))pressTimer=setTimeout(()=>{
    if(!dragging&&!multi){readingBubble=true;hover(e)}
  },430)
  canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  $('#hint').hidden=true;
  if(pointers.size===2){multi=dist(...pointers.values())||1;stroke=null;mouse=null;return;}
  stroke={x:e.clientX,y:e.clientY,pan:e.button===2||e.button===1||e.shiftKey,touched:new Set(),last:null};
  dragging=false;
  if(tool&&e.pointerType!=='touch')paint(worldPoint(e));
};
canvas.onpointermove=e=>{
  if(panel.open||sim.scenes.length)return
  if(!pointers.has(e.pointerId)){hover(e);return;}
  const prev=pointers.get(e.pointerId);
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(multi){
    if(pointers.size!==2)return;
    const [a,b]=pointers.values(),d=dist(a,b)||1;
    zoom(d/multi,(a.x+b.x)/2,(a.y+b.y)/2);multi=d;
    cx-=(e.clientX-prev.x)*vw/innerWidth*.5;cy-=(e.clientY-prev.y)*vh/innerHeight*.5;limitCamera();return;
  }
  if(!stroke)return;
  if(!dragging&&Math.hypot(e.clientX-stroke.x,e.clientY-stroke.y)>4)dragging=true;
  if(!dragging)return;
  clearTimeout(pressTimer)
  if(!tool||stroke.pan){
    stopFollowing();cx-=(e.clientX-prev.x)*vw/innerWidth;cy-=(e.clientY-prev.y)*vh/innerHeight;limitCamera();
    canvas.style.cursor='grabbing';
  }else{
    if(stroke.last===null)paint(worldPoint({clientX:stroke.x,clientY:stroke.y}));
    paint(worldPoint(e));mouse=e.pointerType==='touch'?null:worldPoint(e);
  }
};
canvas.onpointerup=canvas.onpointercancel=release;
canvas.onpointerleave=()=>{mouse=null;$('#hint').hidden=true;};
canvas.addEventListener('wheel',e=>{
  e.preventDefault();zoom(Math.exp(-e.deltaY*.0013),e.clientX,e.clientY);hover(e);
},{passive:false});
function navigate(e){
  const r=map.getBoundingClientRect();stopFollowing();
  cx=((e.clientX-r.x)/r.width-.5)*2*MX;cy=((e.clientY-r.y)/r.height-.5)*2*MY;limitCamera();
}
map.onpointerdown=e=>{map.setPointerCapture(e.pointerId);navigate(e);};
map.onpointermove=e=>{if(map.hasPointerCapture(e.pointerId))navigate(e);};
window.addEventListener('keydown',e=>{
  if(panel.open||e.target.matches?.('select,input,textarea')||e.repeat&&/^[1-9]$/.test(e.key))return;
  const code=e.key.toLowerCase();
  if((e.ctrlKey||e.metaKey)&&code!=='z')return;
  if(code===' '){e.preventDefault();if(!e.repeat)setSpeed(speed?0:lastSpeed,true);}
  else if(code==='escape'){if(selected)inspect(null);else setTool(0);}
  else if(shortcut(sim.mode==='story',code)>=0)setTool(shortcut(sim.mode==='story',code));
  else if(code==='b'&&!e.repeat)showPanel('town');
  else if(code==='f'&&sim.mode==='story'&&!e.repeat)showPanel('hearth');
  else if(code==='j'&&sim.mode==='story'&&!e.repeat)showPanel('inn');
  else if(code==='l'&&sim.mode==='story'&&!e.repeat)showPanel('river');
  else if(code==='h')$('#home').click();
  else if(code==='z'&&!e.shiftKey&&!e.repeat){e.preventDefault();rewind();}
  else if(code==='+'||code==='=')zoom(1.2);
  else if(code==='-')zoom(1/1.2);
  else if(code==='?')showPanel('help');
  else keys.add(code);
});
window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
window.addEventListener('blur',()=>{keys.clear();watching=null});
window.addEventListener('resize',resize);
// Count activity only. Never retain keys, screen coordinates or settings form data.
function activity(e){
  if(watching&&e.type!=='pointermove'&&!e.target.closest?.('[data-step="wait"]')){
    watching=null
    // Let the current click finish before drawing a new day card.
  }
  if(!recorder.session||atMenu)return
  if(e.type==='pointermove'&&!e.buttons)return
  if(e.target.closest?.('[data-action="record"],[data-action="exportLog"],[data-action="clearLog"]'))return
  if(recorder.session.first===null&&panel.open&&panel.dataset.screen==='settings'&&!panel.classList.contains('scene'))return
  recorder.action()
}
for(const kind of ['pointerdown','pointermove','wheel','keydown'])window.addEventListener(kind,activity,{capture:true,passive:true})
window.addEventListener('pagehide',()=>{recorder.flush();save()});
document.addEventListener('visibilitychange',()=>{if(document.hidden){recorder.flush();save()}});
let last=performance.now(),hudTime=0,saveTime=0;
function playScene(){
  clearTimeout(pressTimer);keys.clear();pointers.clear();stroke=null;multi=0;dragging=false;mouse=null
  recorder.scan(sim)
  if(sim.scenes.length)recorder.panel('dialogue')
  if(sim.scenes[0]?.memory)chime(880*Math.pow(2,lean(sim.axes)),.025,2.2)
  if(sim.scenes.length)dialogue(panel,sim.scenes[0],()=>{
    sim.commands.execute({type:'read'})
    playScene()
  })
  else if(sim.result){setSpeed(0);save();showPanel('journal')}
}
function frame(now){
  const dt=clamp((now-last)/1000,0,.1);last=now;
  if(!panel.open){
    document.body.classList.toggle('attending',!!watching?.fire)
    if(meetingView&&!sim.scenes.length&&!sim.result){
      render()
      recorder.panel('exchange')
      openExchange(panel,sim,meetingView)
      meetingView=null
      chime(784,.04,.9)
    }
  }
  if(!panel.open){
    const rate=watching?meetingRate():playback(sim,speed,manualNight)
    recorder.speed(rate,'auto')
    $('#night').hidden=!!watching||rate===speed
    let step=dt*rate*(sim.mode==='story'?B.storyRate:1);
    while(step>0){
      const d=Math.min(step,.1)
      if(sim.remainder+d+1e-10>=B.step){
        previous.clear()
        for(const a of [...sim.people,...sim.animals])previous.set(a.id,{x:a.x,y:a.y,move:a.move})
      }
      const before=sim.t
      sim.advance(d);step-=d
      if(watching&&sim.t!==before){
        const news=watching()
        if(news){
          watching=null
          updateHUD()
          if(!meetingView&&!panel.open&&!sim.scenes.length)toast(news)
          break
        }
      }
      if(sim.scenes.length||sim.result)break
    }
    const dx=(keys.has('d')||keys.has('arrowright'))-(keys.has('a')||keys.has('arrowleft'));
    const dy=(keys.has('s')||keys.has('arrowdown'))-(keys.has('w')||keys.has('arrowup'));
    if(dx||dy){stopFollowing();cx+=dt*dx*220;cy+=dt*dy*220;limitCamera();}
    for(const p of particles)p.age+=dt;
    particles=particles.filter(p=>p.age<1.65);
    render();
    if(sim.scenes.length||sim.result&&speed)playScene()
    if(now-hudTime>240){hudTime=now;updateHUD();}
    if(now-saveTime>15000){saveTime=now;save();}
  }
  music();requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
