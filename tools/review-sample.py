"""Recheck the M8 evidence against two downloaded public files. Offline, no user fields."""
from ast import literal_eval
from collections import defaultdict
from csv import DictReader
from pathlib import Path
from sys import argv

if len(argv)!=3:
    raise SystemExit('python tools/review-sample.py user_reviews.json teste.csv')

games={'413150':'星露谷物语','294100':'环世界','242920':'放逐之城','232810':'Godus'}
selected={'413150':{4270,10407,2373},'294100':{2199,3960,10951},
          '242920':{5524,6672,14783},'232810':{15018,18030}}
examples=[]
texts=defaultdict(set)
with Path(argv[1]).open(encoding='utf-8') as reviews:
    for i,line in enumerate(reviews,1):
        for r in literal_eval(line)['reviews']:
            k,t=r['item_id'],r['review']
            if k not in games:continue
            texts[games[k]].add(t)
            if i in selected[k]:examples.append((games[k],str(i),t))
with Path(argv[2]).open(encoding='utf-8',newline='') as reviews:
    for r in DictReader(reviews,delimiter='|'):
        if r['nome_jogo']!='frostpunk' or r['site']!='steam':continue
        t=r['texto_comentario']
        texts['冰汽时代'].add(t)
        if r['id_texto'] in {'178310877','172171397','115665830'}:
            examples.append(('冰汽时代',r['id_texto'],t))
for game,lines in texts.items():print(game,len(lines))
print('去重后合计',sum(map(len,texts.values())),'选读',len(examples))
for game,k,t in examples:print(game,k,t,sep='\n',end='\n\n')
