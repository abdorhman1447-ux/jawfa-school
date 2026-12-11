import json, subprocess, sys, os
BOB='i0C58EFvZkI35QNzYnVv'; DINO='owhXz0MzSe5DSEzgWad4'
OUT='/home/user/jawfa-school/bob_dino/public/ep_mukayyif/voice/'
LINES=[
 ('b01',BOB ,'يا حَرّ! الجو خمسين درجة!'),
 ('b02',BOB ,'خلنا نحطه على ثلاثة وعشرين… أحسن.'),
 ('d03',DINO,'ثلاثة وعشرين؟ ذا فرن مو مكيف!'),
 ('d04',DINO,'سِتطَعْشَر! جو الديناصورات!'),
 ('b05',BOB ,'د… دينو! أسناني تطقطق!'),
 ('b06',BOB ,'عطني الريموت!'),
 ('d07',DINO,'لا! الريموت لي!'),
 ('d08',DINO,'طيب… نتفاهم؟'),
 ('b09',BOB ,'متى يجي الفني؟'),
 ('d10',DINO,'يقول… بعد العيد.'),
 ('b11',BOB ,'بعد العيد؟!'),
 ('d12',DINO,'تابعونا… الحلقة الجاية: مين يدفع للفني؟'),
]
only=sys.argv[1:]
for k,v,t in LINES:
    if only and k not in only: continue
    body=json.dumps({'text':t,'model_id':'eleven_multilingual_v2','voice_settings':{'stability':0.45,'similarity_boost':0.85,'style':0.35}},ensure_ascii=False)
    r=subprocess.run(['curl','-sS','-X','POST',f'https://api.elevenlabs.io/v1/text-to-speech/{v}?output_format=mp3_44100_128',
      '-H','xi-api-key: dummy','-H','Content-Type: application/json','--data-binary',body,'-o',OUT+k+'.mp3','-w','%{http_code}'],capture_output=True,text=True)
    print(k,r.stdout,os.path.getsize(OUT+k+'.mp3'))
