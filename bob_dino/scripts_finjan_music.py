# Music for «هز الفنجال»: three ElevenLabs compositions whose section lengths are the episode's beats (see Finjan.tsx MUSIC).
import json, subprocess, sys
D='/home/user/jawfa-school/bob_dino/public/ep_finjan/music/'
G=['Saudi Khaleeji comedy cartoon score','oud, qanun, frame drum (daf), tabl, handclaps, pizzicato strings','playful, bouncy, instrumental only','clean bright mix']
NEG=['vocals','singing','lyrics','EDM','heavy bass','dubstep']
TRACKS={
 'cold':[('frantic',['frantic extremely fast oud tremolo, racing tabl, chaotic cartoon panic, very fast tempo, loud'],3000)],
 'main':[
  ('majlis welcome',['warm friendly oud melody, soft daf, hospitality, relaxed medium tempo 100 bpm'],4500),
  ('refills begin',['same oud theme, handclaps join, playful staccato, a bit faster'],3000),
  ('refills montage accelerating',['same theme speeding up continuously, faster and faster, tabl rolls, rising pitch, cartoon frenzy'],4900),
  ('chase',['frantic cartoon chase, very fast tabl and handclaps, zany pizzicato runs'],3000)],
 'end':[
  ('triumph',['triumphant bright brass-like qanun and oud fanfare resolving, joyful relief'],3000),
  ('sly reversal',['playful sneaky pizzicato and oud, mischievous, steadily speeding up'],4500)],
}
for name,secs in TRACKS.items():
    if sys.argv[1:] and name not in sys.argv[1:]: continue
    plan={'positive_global_styles':G,'negative_global_styles':NEG,
          'sections':[{'section_name':n,'positive_local_styles':p,'negative_local_styles':[],'duration_ms':d,'lines':[]} for n,p,d in secs]}
    body=json.dumps({'composition_plan':plan,'model_id':'music_v1'})
    r=subprocess.run(['curl','-sS','-X','POST','https://api.elevenlabs.io/v1/music?output_format=mp3_44100_128','-H','xi-api-key: dummy',
      '-H','Content-Type: application/json','--data-binary',body,'-o',D+name+'.mp3','-w','%{http_code}'],capture_output=True,text=True)
    d=subprocess.run(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',D+name+'.mp3'],capture_output=True,text=True).stdout.strip()
    print(name,r.stdout,d,flush=True)
