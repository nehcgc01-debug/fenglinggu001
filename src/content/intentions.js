export const messages={
  gather:'今晚想围着火，听听邻居们的歌。',
  wood:'风凉了，想为明晚再添几根柴。',
  rain:'麦秆都卷起了边，想等一场雨。',
  food:'今天想给大家添一盘新粮。',
  pack:'冬天就快来了，我想再封一箱粮食。',
  done:'谢谢你，今天的风真好。',
  empty:'今天安静地过去了。',
  stable:'铃声更稳了一些',light:'铃声更轻了一些',even:'风铃安静地垂着',
  meeting:'傍晚想和{friend}在河边说说话。'
}
export const intentions=Object.fromEntries(Object.entries(messages).map(([k,text])=>[k,{text,draft:true}]))
