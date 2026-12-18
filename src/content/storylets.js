import { B } from './balance.js'
// All lines are editable drafts. An id identifies a memory across its variants.
export const script={
  snow:{who:'风',chapter:'长冬将至',draft:true,text:'长冬回来了。雪封住田埂，屋里还亮着灯。粮箱已经打开，谁家的柴不够，就请在火边多坐一会儿。'},
  wake:{who:'风',chapter:'无声的铃',draft:true,text:'风铃没有铃舌，却响了一声。你在河边醒来。邮差举起一封旧信，朝着风喊：「最后一个醒着的人，还在吗？」你竟然回过头去。'}
}
export const storylets=[]
const god=id=>['fulfilledBy',id,'god']
const paved=id=>['fulfilledBy',id,'paved']
const together=(a,b)=>['together',a,b,'河边']
const bridge=['built','bridge']
function memory(id,who,conditions,variants,short=false){
  const requires=[...new Set(conditions.map(c=>c[0]))]
  const when=q=>conditions.every(([key,...args])=>q[key](...args))
  storylets.push({id,who,once:true,conditions,requires,when,short,variants:variants.map(([scene,text,test,extra])=>{
    const expression=['hand','seed','lamps','read','mitten','chorus','bell','thaw'].includes(scene)?'happy':
      ['given','drop','track','silent','nail','knot','rest'].includes(scene)?'low':'calm'
    script[scene]={who,text,draft:true,expression}
    return {if:test??(()=>true),scene,...extra}
  })})
}
const shelter=q=>q.axes.guard>q.axes.release
const lit=q=>q.sky==='雨'||shelter(q)
const close=(name,friend)=>q=>q.bond(name,friend)>=B.relationship
const closer=(friend,n=B.storyBond)=>({bond:{[friend]:n}})
memory('木1','阿木',[['built','bridge','god']],[
  ['rings','桥边的木头沾了水，年轮一圈圈亮起来。那年冬天，有人沿着最外面的一圈，画了一道墙。',lit],
  ['wood','桥桩上有一道刻痕，正好合我的手。可我明明是头一回来。']
])
memory('木2','阿木',[bridge],[
  ['given','一眨眼，桥就合上了。那年大雪，你也是这样，替所有人挡住了风。',q=>q.lastBuilder('bridge')==='god'],
  ['hand','最后一块板，我自己钉好了。原来当年拆掉那堵墙的手，也曾这样发抖。',q=>q.lastBuilder('bridge')==='阿木',closer('小禾',B.bridgeBond)],
  ['shared','我没敢落锤，身旁有人接了过去。那天推开风墙的，原来有那么多双手。',null,closer('小禾',B.helperBond)]
])
memory('木3','阿木',[bridge,together('阿木','小禾')],[
  ['letters','小禾指着桥背，我才看见那些名字。每走一家，就有一个人把自己的名字刻在这里。',close('阿木','小禾'),closer('南风')],
  ['nail','起出来的旧钉子还是直的。那时候拆墙的人很小心，像在拆一间还要住的屋。']
])
memory('木4','阿木',[['built','bridge',null,'paved']],[
  ['eave','屋檐接住一层雪。今年，我知道该把梁架多高了。得让你也能进来躲一躲。',shelter],
  ['hinge','当年我递过去的最后一件东西，是一副门轴。你说，得让这道门两边都能开。']
])
memory('禾1','小禾',[['place','小禾','河边','dusk']],[
  ['dusk','我总在这时候来河边。水面上有一长串灯，像有人提着家，往远处走。',q=>q.sky==='晴'],
  ['drop','一滴雨落下来，把河里的灯打碎了。等水面平了，那盏灯还在往前走。']
])
memory('禾2','小禾',[paved('禾·雨'),['store','flour',1]],[
  ['dough','揉面的时候我想起来了，那年雪下到腰间，你把风围在田外，麦子才冒出了头。',shelter],
  ['seed','麦穗轻轻碰到手心。那年有人往我的口袋里塞了一把种子，说，等风停了再种。']
])
memory('禾3','小禾',[god('禾·雨')],[
  ['drip','雨点轻轻落在每一株麦子上。那阵子，我以为只要一抬手，就总会有人替我撑伞。',q=>q.fulfilled('禾·雨')==='god'],
  ['pail','我们提着桶，沿田埂一直走。风墙还在的那年，河水够灌的地只有这么窄。',null,closer('白露')]
])
memory('禾4','小禾',[together('小禾','南风')],[
  ['lamps','桥那头亮了一盏灯。这么多年，我终于能在岸上，和等我的人招手了。',q=>q.seen('木2')],
  ['river','我想起那人说过，等不到我，就把灯放进河里。今晚，我把它轻轻放下了。']
])
memory('南1','南风',[['fulfilledBy','南·粮']],[
  ['stamp','信封上的戳，被水浸出了一圈山的形状。原来它从这里寄出去。',lit],
  ['address','我把信翻了个面。背后写着，寄给山谷里最后一个醒着的人。']
])
memory('南2','南风',[bridge,together('南风','小禾')],[
  ['post','桥通了。我背着空邮袋走了一趟，好像有一群孩子跟在身后，问我外面是什么样。',q=>q.lastBuilder('bridge'),closer('阿木')],
  ['track','路在河边断了。信上有一行细字，雪要是太深，就等一等。']
])
memory('南3','南风',[god('南·火')],[
  ['ember','你替我们点了一堆火。信纸透过火光，现出一句小字，别忘了给自己也留个位置。',q=>q.fulfilled('南·火')==='god'],
  ['read','大家轮流把信念完。落款处挤满了名字，每个人都想对你说声谢谢。',null,closer('月白')]
])
memory('南4','南风',[paved('南·火')],[
  ['mail','长冬里，我终于把信放到了你的窗下。明天我还会来，给你念远方的事。',shelter],
  ['reply','回信该往哪里寄呢？风吹开了我的掌心。原来你早就写好了回信。']
])
memory('露1','白露',[['store','wool',1],['facility','home']],[
  ['wool','编错的一针，摸上去还是个小疙瘩。有人教我，在这里打结，风就钻不进来了。',q=>q.inventory.wool>0],
  ['knot','线头只剩一点。我想起那年家家都把旧衣拆了，织一床大被子。']
])
memory('露2','白露',[god('露·屋')],[
  ['warm','你给了我一间新屋。我还记得风墙升起来的那个早晨，屋里忽然这么静。',q=>q.fulfilled('露·屋')==='god'],
  ['seam','我们用碎布塞住墙缝。孩子问，连风都进不来，春天要从哪里进来呢？',null,closer('小禾')]
])
memory('露3','白露',[together('月白','白露')],[
  ['mitten','月白认出了这朵花。原来这双手套是给你的，拆墙的石头那么凉。',close('白露','月白'),closer('月白')],
  ['pair','我把左手套翻过来，看见一朵小白花。那年雪里，只有这朵花开了。']
])
memory('露4','白露',[paved('露·屋')],[
  ['sleeve','今年还会冷。我把袖口留宽一点，好让另一只手也能伸进来。',shelter],
  ['thaw','握了一冬的那点雪，终于在手心里化了。我记得那天，你也是这样松开手的。']
])
memory('月1','月白',[paved('月·磨')],[
  ['blade','风车转了一圈，带来半句歌。我还记得，下一句要等河对岸的人接。',q=>q.inventory.flour>0],
  ['silent','我梦见风停了，每家门前的铃都指着同一个方向。']
])
memory('月2','月白',[god('月·磨')],[
  ['timbre','那年所有风都在墙里，耳朵贴上去，能听见很远的雷声。',shelter],
  ['thread','铃声从石缝里钻出来。那是第一缕被你放走的风，我记得它的声音。']
])
memory('月3','月白',[['facility','camp'],together('白露','月白')],[
  ['lullaby','我们围成一个小圈。歌声唱到第三遍，我才发现那是一首哄你睡觉的歌。',q=>q.count('篝火')>=2,closer('白露')],
  ['hum','火边有人轻轻哼唱。当年你睡去的时候，整座山谷都在唱这支歌。']
])
memory('月4','月白',[['fulfilledBy','月·夜'],['bond','白露','月白',B.relationship]],[
  ['chorus','一声，又一声。你托付给风的往事，原来一直在我们身上。',q=>q.fragments.length>=16],
  ['rest','曲子里还缺几声。我把这段空白留给明天，风还会吹来的。']
])
memory('短线·木舌','小禾',[bridge,['place','小禾','河边','dusk'],['bond','小禾','阿木',1]],[
  ['bell','阿木把一枚木钉穿进铃里。我们试了试，河对岸也有回音。',null,closer('阿木',B.shortBond)]
],true)
