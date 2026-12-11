import json, subprocess, sys, os
BOB='M7K7PORtDHQ4jggWnT0E'; DINO='owhXz0MzSe5DSEzgWad4'
OUT='/home/user/jawfa-school/bob_dino/public/ep_mukayyif/voice/'
LINES=[
 ('b01',BOB ,'[exhausted] ياااه… حر! الجو خمسين درجة!'),
 ('b02',BOB ,'خلنا نحطه على ثلاثة وعشرين… [relieved] أحسن.'),
 ('d03',DINO,'[mischievous] ثلاثة وعشرين؟ هذا فرن مو مكيف!'),
 ('d04',DINO,'[excited] ستطعش! جو الديناصورات!'),
 ('b05',BOB ,'[shivering] د… دينو! أسناني تطقطق!'),
 ('b06',BOB ,'[shouting] عطني الريموت!'),
 ('d07',DINO,'[shouting] لا! الريموت لي!'),
 ('d08',DINO,'[nervous] طيب… نتفاهم؟'),
 ('b09',BOB ,'[sighs] متى يجي الفني؟'),
 ('d10',DINO,'[awkward] يقول… بعد العيد.'),
 ('b11',BOB ,'[shocked] بعد العيد؟!'),
 ('d12',DINO,'[cheerful] تابعونا… الحلقة الجاية: مين يدفع للفني؟'),
]
only=sys.argv[1:]
for k,v,t in LINES:
    if only and k not in only: continue
    body=json.dumps({'text':t,'model_id':'eleven_v3','voice_settings':{'stability':0.4}},ensure_ascii=False)
    r=subprocess.run(['curl','-sS','-X','POST',f'https://api.elevenlabs.io/v1/text-to-speech/{v}?output_format=mp3_44100_128',
      '-H','xi-api-key: dummy','-H','Content-Type: application/json','--data-binary',body,'-o',OUT+k+'.mp3','-w','%{http_code}'],capture_output=True,text=True)
    print(k,r.stdout,os.path.getsize(OUT+k+'.mp3'))
