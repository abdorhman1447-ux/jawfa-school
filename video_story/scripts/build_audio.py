import json,subprocess
B='/home/user/jawfa-school/video_story/build/'
segs=json.load(open(B+'segments.json'))
PRE,POST,GAP=0.06,0.14,0.15
parts=[];t=0;timeline=[]
for i,s in enumerate(segs):
    a=max(0,s['start']-PRE);b=s['end']+POST;dur=b-a
    f=B+f'seg{i:02d}.wav'
    subprocess.run(['ffmpeg','-v','error','-y','-ss',f'{a:.3f}','-t',f'{dur:.3f}','-i','/home/user/jawfa-school/video_story/audio/full.mp3',
      '-af',f'afade=t=in:d=0.03,afade=t=out:st={dur-0.06:.3f}:d=0.06,apad=pad_dur={GAP}','-ar','48000','-ac','2',f],check=True)
    for w in s['words']:
        timeline.append(dict(text=w['text'],start=t+(w['start']-a),end=t+(w['end']-a),seg=i))
    s['new_start']=t;s['new_end']=t+dur
    t+=dur+GAP;parts.append(f)
open(B+'list.txt','w').write(''.join(f"file '{p}'\n" for p in parts))
subprocess.run(['ffmpeg','-v','error','-y','-f','concat','-safe','0','-i',B+'list.txt','-af','loudnorm=I=-15:TP=-1.5:LRA=11','-ar','48000',B+'voice.wav'],check=True)
json.dump(timeline,open(B+'timeline.json','w'),ensure_ascii=False)
json.dump(segs,open(B+'segments.json','w'),ensure_ascii=False)
print('duration',round(t,2))
for i,s in enumerate(segs): print(i,round(s['new_start'],1),round(s['new_end'],1),s['text'][:50])
