# Gibberish (no-words) voices for the silent version: v3 expressive TTS on nonsense syllables,
# then pitch-shifted per character (Bob higher/faster, Dino lower).
import json, subprocess, sys, os
BOB='i0C58EFvZkI35QNzYnVv'; DINO='owhXz0MzSe5DSEzgWad4'
RAW='/home/user/jawfa-school/bob_dino/public/ep_mukayyif/gib_raw/'
OUT='/home/user/jawfa-school/bob_dino/public/ep_mukayyif/gib/'
FX={BOB:'rubberband=pitch=1.33:tempo=1.12', DINO:'rubberband=pitch=0.82:tempo=1.0'}
LINES=[
 ('b01',BOB ,'[exhausted] أوووف… هاااه… بِلْبِلْبِل… أُفّ!'),
 ('b02',BOB ,'[relieved] آآآه… مِمْمْمْ… نِيني!'),
 ('d03',DINO,'[mischievous] هِهِهِه… بوغا بوغا؟ نو نو نو!'),
 ('d04',DINO,'[excited] يااااهووو! دوبا دوبا دووو!'),
 ('b05',BOB ,'[shivering] بْ… بْ… بْرْرْرْرْ… دي… دي… دينو!'),
 ('b06',BOB ,'[shouting] غرررر! مِيمِي! مِيمِي مِيمِي!'),
 ('d07',DINO,'[shouting] نووو! مينو مينو!'),
 ('d08',DINO,'[nervous] أهِه… هِه… هِه… موكا؟'),
 ('b09',BOB ,'[sighs] هممممم… فيني؟ فيني فيني؟'),
 ('d10',DINO,'[awkward] أمممم… بلا… بلا… بلااا…'),
 ('b11',BOB ,'[shocked] هاااااه؟!'),
 ('d12',DINO,'[cheerful] باي باي! هِهِهِه!'),
]
only=sys.argv[1:]
os.makedirs(RAW,exist_ok=True); os.makedirs(OUT,exist_ok=True)
for k,v,t in LINES:
    if only and k not in only: continue
    body=json.dumps({'text':t,'model_id':'eleven_v3','voice_settings':{'stability':0.0}},ensure_ascii=False)
    r=subprocess.run(['curl','-sS','-X','POST',f'https://api.elevenlabs.io/v1/text-to-speech/{v}?output_format=mp3_44100_128',
      '-H','xi-api-key: dummy','-H','Content-Type: application/json','--data-binary',body,'-o',RAW+k+'.mp3','-w','%{http_code}'],capture_output=True,text=True)
    subprocess.run(['ffmpeg','-y','-v','error','-i',RAW+k+'.mp3','-af',FX[v]+',silenceremove=start_periods=1:start_threshold=-45dB,loudnorm=I=-16:TP=-1.5','-ar','44100','-b:a','128k',OUT+k+'.mp3'])
    d=subprocess.run(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',OUT+k+'.mp3'],capture_output=True,text=True).stdout.strip()
    print(k,r.stdout,d)
