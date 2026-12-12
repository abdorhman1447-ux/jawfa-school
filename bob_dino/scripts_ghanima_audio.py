# Audio for «الغنيمة»: new SFX + short non-verbal reactions (no lip-sync), same voices/fx as the silent AC episode.
import json, subprocess, sys, os
B='/home/user/jawfa-school/bob_dino/public/ep_ghanima/'
BOB='i0C58EFvZkI35QNzYnVv'; DINO='owhXz0MzSe5DSEzgWad4'
FX={BOB:'rubberband=pitch=1.33:tempo=1.12', DINO:'rubberband=pitch=0.82:tempo=1.0'}
SFX=[
 ('creak','Old wooden treasure chest lid creaking open slowly',1.6),
 ('tada','Short bright cartoon ta-da fanfare with sparkle',1.5),
 ('think','Three ascending playful xylophone notes, curious thinking cue',1.5),
 ('tick','Soft clock ticking, quiet, steady',3),
 ('bonk','Comedic cartoon bonk impact followed by a sad descending trombone wah wah',2.2),
 ('pour','Lots of small seeds pouring and rattling out onto a wooden floor, magical sparkle',2.5),
 ('sparkle','Magical twinkle shimmer',1.5),
 ('crunch','Cartoon character happily munching and crunching juicy fruit seeds',3),
 ('gulp','Cartoon quick catch snap and gulp',0.8),
 ('crack','Hard fruit shell cracking open, dry crunchy crack',0.8),
 ('puff','Cartoon dusty puff of air, empty and hollow, comedic',1.0),
 ('whistle','Cartoon character whistling innocently, short nervous tune',2.0),
 ('glint','Tiny magical ting glint, very short',0.5),
 ('flutter','Small moth wings fluttering away, comedic',1.2),
 ('slide','Cartoon sliding down and sitting on the floor with a soft thump',1.2),
]
VOX=[
 ('bob_wow',BOB,'[gasps] وااااااو!'),
 ('bob_smug',BOB,'[chuckles] هِهْ… هِهْ هِهْ!'),
 ('dino_ok',DINO,'[cheerful] مممم-همممم!'),
 ('bob_huh',BOB,'[shocked] هاااااه؟!'),
 ('bob_plead',BOB,'[pleading] نِي… نِيني؟ نِيني؟'),
 ('dino_no',DINO,'[playful] نو نو نو!'),
 ('bob_sigh',BOB,'[sighs] هاااااه…'),
 ('bob_aww',BOB,'[touched] أوووووه…'),
 ('bob_strain',BOB,'[straining] نْغغغغغ… هِمْف!'),
 ('bob_caught',BOB,'[nervous] هِه… هِه هِه…'),
 ('dino_hmm',DINO,'[suspicious] هممممم؟'),
 ('dino_giggle',DINO,'[laughs] هِهِهِهِه!'),
]
only=sys.argv[1:]
def run(a): return subprocess.run(a,capture_output=True,text=True)
for k,t,d in SFX:
    if only and k not in only: continue
    body=json.dumps({'text':t,'duration_seconds':d,'prompt_influence':0.5})
    r=run(['curl','-sS','-X','POST','https://api.elevenlabs.io/v1/sound-generation?output_format=mp3_44100_128','-H','xi-api-key: dummy',
      '-H','Content-Type: application/json','--data-binary',body,'-o',B+'sfx/'+k+'.mp3','-w','%{http_code}'])
    print(k,r.stdout,flush=True)
for k,v,t in VOX:
    if only and k not in only: continue
    body=json.dumps({'text':t,'model_id':'eleven_v3','voice_settings':{'stability':0.0}},ensure_ascii=False)
    r=run(['curl','-sS','-X','POST',f'https://api.elevenlabs.io/v1/text-to-speech/{v}?output_format=mp3_44100_128','-H','xi-api-key: dummy',
      '-H','Content-Type: application/json','--data-binary',body,'-o',B+'vox_raw/'+k+'.mp3','-w','%{http_code}'])
    run(['ffmpeg','-y','-v','error','-i',B+'vox_raw/'+k+'.mp3','-af',FX[v]+',silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse,loudnorm=I=-16:TP=-1.5','-ar','44100','-b:a','128k',B+'vox/'+k+'.mp3'])
    d=run(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',B+'vox/'+k+'.mp3']).stdout.strip()
    print(k,r.stdout,d,flush=True)
