# SFX + non-verbal reactions for «هز الفنجال» (same voices and pitch treatment as earlier silent episodes).
import json, subprocess, sys
B='/home/user/jawfa-school/bob_dino/public/ep_finjan/'
BOB='i0C58EFvZkI35QNzYnVv'; DINO='owhXz0MzSe5DSEzgWad4'
FX={BOB:'rubberband=pitch=1.33:tempo=1.12', DINO:'rubberband=pitch=0.82:tempo=1.0'}
SFX=[
 ('pour','Hot Arabic coffee poured from a brass dallah pot into a tiny porcelain cup, short liquid stream',1.0),
 ('pour_short','Very short quick splash of coffee poured into a small cup',0.5),
 ('clink','Small porcelain coffee cup clink on saucer, single bright tap',0.5),
 ('sip','Cartoon character taking a quick loud slurp sip of hot coffee',0.7),
 ('scratch','Record scratch stop, DJ vinyl scratch, comedic freeze',0.9),
 ('rewind','Fast tape rewind whirr, VHS rewinding, high pitched',0.8),
 ('heart','Fast pounding cartoon heartbeat, thump thump thump',2.5),
 ('rattle','Porcelain cup rattling and trembling rapidly on a tray, jittery vibration',2.0),
 ('vibrate','Cartoon body vibrating extremely fast, buzzing boing jitter',1.6),
 ('whip','Fast whip pan swoosh, cartoon',0.5),
 ('run','Cartoon fast running footsteps scramble, legs spinning',1.2),
 ('skid','Cartoon screeching skid stop on floor',0.8),
 ('poof','Cartoon magic poof teleport appear, puff of smoke',0.7),
 ('bulb','Light bulb idea ding, cartoon realization chime',0.8),
 ('shake','Small porcelain cup shaken side to side three times quickly, tak tak tak clicks',0.9),
 ('triumph','Short triumphant cartoon victory sting with sparkle',1.2),
 ('drip','Single water drip plink into empty metal pot',0.6),
 ('stack','Small porcelain cup placed on top of a stack of cups, light clack',0.5),
 ('steam','Cartoon steam whistle hiss from ears, kettle',1.0),
 ('thud','Cartoon body falling flat backwards onto a cushion, soft thud with a boing',1.0),
]
VOX=[
 ('bob_mmm',BOB,'[content] مممممم!'),
 ('bob_eh',BOB,'[confused] إيه؟'),
 ('bob_eh2',BOB,'[surprised] إيييه؟!'),
 ('bob_bbb',BOB,'[jittery, fast] ب-ب-ب-ب-ب-ب-ب!'),
 ('bob_hehe',BOB,'[sly chuckle] هِهْ هِهْ!'),
 ('bob_scream',BOB,'[panicked] واااااااا!'),
 ('bob_phew',BOB,'[relieved exhale] فيووووه…'),
 ('bob_aha',BOB,'[excited realization] آهاااا!'),
 ('bob_groan',BOB,'[exhausted groan] أوووووف…'),
 ('dino_hum',DINO,'[happily humming] دُم دُم دِي دُم!'),
 ('dino_hm',DINO,'[curious] هُممم؟'),
 ('dino_oh',DINO,'[realizing] أوووه!'),
 ('dino_ahh',DINO,'[satisfied] آاااه!'),
 ('dino_giggle',DINO,'[laughs mischievously] هِهِهِهِه!'),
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
