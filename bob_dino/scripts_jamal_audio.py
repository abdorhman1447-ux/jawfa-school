# Audio for «الحلال» (camels of three sizes): SFX, non-verbal reactions, and music whose sections are the episode's beats.
import json, subprocess, sys
B='/home/user/jawfa-school/bob_dino/public/ep_jamal/'
BOB='i0C58EFvZkI35QNzYnVv'; DINO='owhXz0MzSe5DSEzgWad4'
FX={BOB:'rubberband=pitch=1.33:tempo=1.12', DINO:'rubberband=pitch=0.82:tempo=1.0'}
SFX=[
 ('bleat','Cute baby camel calf small grunt bleat, adorable short',0.8),
 ('groan_big','Huge camel deep low grumbling groan, gurgling, comedic',1.5),
 ('groan_med','Camel grumbling groan, gurgling, medium',1.2),
 ('chew','Camel chewing cud slowly, wet munching',2.0),
 ('pour_water','Bucket of water poured splashing into a metal trough',1.0),
 ('slurp','Enormous comedic slurp sucking up all the water in one gulp, cartoon',1.0),
 ('suck','Cartoon cloth sucked up quickly into a mouth, fwoop',0.6),
 ('spit','Camel spitting, big wet comedic ptooey',0.7),
 ('splat','Wet slimy goo splat on a face, cartoon',0.6),
 ('thump_big','Huge heavy body thump down on sand, ground shake, deep impact',1.0),
 ('thump_med','Heavy thump of a large animal kneeling on sand',0.7),
 ('thump_small','Tiny soft cute thump on sand',0.5),
 ('dust','Puff of sand dust whoosh',0.7),
 ('climb','Cartoon character scrambling and climbing, squeaky shuffling',1.4),
 ('shake','Rapid comedic shaking rattle of a leg, cartoon',0.8),
 ('fling','Cartoon slingshot launch whoosh with rising whistle',0.9),
 ('sand_crash','Cartoon head plunging deep into sand, muffled crunchy thud',0.8),
 ('bell','Camel neck bell jingling softly',1.2),
 ('wind','Soft desert wind ambience, calm',10),
 ('dun','Dramatic deep cinematic bass hit, dun',1.2),
 ('sparkle','Magical twinkle shimmer',1.0),
 ('drip','Water drips dripping from cloth, comedic',1.0),
 ('fall','Cartoon character falling on bottom onto sand, soft thud',0.7),
 ('jump','Cartoon jump boing spring',0.6),
]
VOX=[
 ('bob_aww',BOB,'[adoring] أوووووه!'),
 ('bob_gulp',BOB,'[nervous gulp] غُلْب!'),
 ('bob_huh',BOB,'[confused] هاه؟'),
 ('bob_hup',BOB,'[effort] هُوب!'),
 ('bob_ow',BOB,'[pain] آخ!'),
 ('bob_strain',BOB,'[straining hard] نْغغغغغ!'),
 ('bob_eww',BOB,'[disgusted] إيييييع!'),
 ('bob_sigh',BOB,'[defeated sigh] هاااااه…'),
 ('bob_wow',BOB,'[amazed] واااااو!'),
 ('bob_khh',BOB,'[squeaky, unsure] خِخ… خِخ؟'),
 ('bob_yay',BOB,'[happy] يَيْ!'),
 ('bob_sneeze',BOB,'[about to sneeze] آ… آ… [loud sneeze] خخخخخ!'),
 ('bob_oops',BOB,'[guilty] أُوه أوه…'),
 ('bob_laugh',BOB,'[laughing] هههههه!'),
 ('dino_khh',DINO,'[deep, confident] خخخخخخخ!'),
 ('dino_proud',DINO,'[proud] هُمْف!'),
 ('dino_hmm',DINO,'[amused] هِهْ…'),
 ('dino_whoa',DINO,'[startled] وووووا!'),
 ('dino_grr',DINO,'[angry, muffled] غررر!'),
]
MUSIC={
 'reveal':[('cute then ominous',['cute music box twinkle turning into ominous rising low tabl drums, suspense, short'],3000)],
 'main':[
  ('desert care',['playful Khaleeji oud melody, darbuka, handclaps, bouncy, bright, desert caravan comedy'],6000),
  ('riding attempts',['same oud theme, mischievous pizzicato, comedic building tension'],6000)],
 'mid':[('sneaky try',['playful sneaky pizzicato and oud, light, comedic, tiptoeing'],4500)],
 'end':[
  ('majestic ride',['grand majestic Arabian desert fanfare, strings and oud, heroic, sweeping'],3000),
  ('comic tag',['bouncy playful oud and handclaps, cheeky comedic ending'],3000)],
}
G=['Saudi Khaleeji comedy cartoon score','oud, qanun, darbuka, tabl, handclaps, pizzicato strings','instrumental only','clean bright mix']
NEG=['vocals','singing','lyrics','EDM','heavy bass','dubstep']
only=sys.argv[1:]
def run(a): return subprocess.run(a,capture_output=True,text=True)
def dur(f): return run(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',f]).stdout.strip()
for k,t,d in SFX:
    if only and k not in only: continue
    body=json.dumps({'text':t,'duration_seconds':d,'prompt_influence':0.5})
    r=run(['curl','-sS','-X','POST','https://api.elevenlabs.io/v1/sound-generation?output_format=mp3_44100_128','-H','xi-api-key: dummy','-H','Content-Type: application/json','--data-binary',body,'-o',B+'sfx/'+k+'.mp3','-w','%{http_code}'])
    print(k,r.stdout,flush=True)
for k,v,t in VOX:
    if only and k not in only: continue
    body=json.dumps({'text':t,'model_id':'eleven_v3','voice_settings':{'stability':0.0}},ensure_ascii=False)
    r=run(['curl','-sS','-X','POST',f'https://api.elevenlabs.io/v1/text-to-speech/{v}?output_format=mp3_44100_128','-H','xi-api-key: dummy','-H','Content-Type: application/json','--data-binary',body,'-o',B+'vox_raw/'+k+'.mp3','-w','%{http_code}'])
    run(['ffmpeg','-y','-v','error','-i',B+'vox_raw/'+k+'.mp3','-af',FX[v]+',silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse,loudnorm=I=-16:TP=-1.5','-ar','44100','-b:a','128k',B+'vox/'+k+'.mp3'])
    print(k,r.stdout,dur(B+'vox/'+k+'.mp3'),flush=True)
for name,secs in MUSIC.items():
    if only and name not in only: continue
    plan={'positive_global_styles':G,'negative_global_styles':NEG,'sections':[{'section_name':n,'positive_local_styles':p,'negative_local_styles':[],'duration_ms':d,'lines':[]} for n,p,d in secs]}
    r=run(['curl','-sS','-X','POST','https://api.elevenlabs.io/v1/music?output_format=mp3_44100_128','-H','xi-api-key: dummy','-H','Content-Type: application/json','--data-binary',json.dumps({'composition_plan':plan,'model_id':'music_v1'}),'-o',B+'music/'+name+'.mp3','-w','%{http_code}'])
    print(name,r.stdout,dur(B+'music/'+name+'.mp3'),flush=True)
