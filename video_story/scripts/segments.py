import json,sys
d=json.load(open('/home/user/jawfa-school/video_story/audio/stt.json'))
W=[x for x in d['words'] if x['type']=='word']
SEG=[(3.0,5.95),(9.3,17.5),(25.2,38.2),(49.0,51.5),(52.6,58.6),(59.8,63.7),(68.3,77.1),
(77.6,84.0),(97.9,100.6),(114.5,129.0),(133.8,138.1),(139.0,146.4),(155.0,163.4),
(176.5,180.6),(181.3,186.8),(190.5,196.0),(206.1,215.8),(216.8,222.35),(233.5,237.35),(238.2,240.6),
(248.5,253.8),(254.3,255.1),(258.1,267.1),(267.9,277.75),(278.2,281.4),(283.9,286.0),(288.8,292.8),(296.6,300.4),(320.3,330.0)]
out=[];tot=0
for a,b in SEG:
    ws=[w for w in W if w['start']>=a-0.05 and w['end']<=b+0.05]
    s,e=ws[0]['start'],ws[-1]['end']
    out.append(dict(start=s,end=e,text=' '.join(w['text'] for w in ws),words=ws))
    tot+=e-s+0.25
    print(f"{s:7.2f}-{e:7.2f} {' '.join(w['text'] for w in ws)}")
print('total',round(tot,1))
json.dump(out,open('/home/user/jawfa-school/video_story/build/segments.json','w'),ensure_ascii=False)
