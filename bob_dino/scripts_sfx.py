import json, subprocess, os, sys
OUT='/home/user/jawfa-school/bob_dino/public/ep_mukayyif/sfx/'
SFX=[
 ('heat','Hot desert summer afternoon ambience, buzzing cicadas, distant heat haze hum',5),
 ('beep','Single short electronic air conditioner remote control beep',0.6),
 ('beeps','Rapid series of electronic air conditioner remote beeps, button mashing',1.5),
 ('ac_on','Split air conditioner turning on, fan spins up and blows a gust of cold air',2.5),
 ('wind','Strong icy blizzard wind gust howling, cartoon style',3),
 ('teeth','Cartoon teeth chattering from cold, fast clicking',2),
 ('scuffle','Cartoon fight scuffle dust cloud, comedic punches and grunts',2.5),
 ('break','Cartoon machine breaking, loud pop explosion then sputtering and sad fan winding down',3),
 ('crickets','Awkward silence crickets chirping',2.5),
 ('whoosh','Quick cartoon whoosh transition',0.7),
 ('boing','Cartoon boing spring sound effect',0.8),
 ('faint','Cartoon character fainting and falling flat with a thud',1.2),
 ('jingle','Short playful cartoon intro jingle with oud and darbuka, cheerful Arabic comedy sting',4),
 ('pop','Cartoon bubble pop, short bright',0.5),
 ('flip','Fast flipping calendar pages, paper flutter rapid',3),
 ('sting','Dramatic comedic dun dun dunnn orchestral sting',2),
 ('ding','Magical sparkle chime ding, bright',1.2),
 ('chase','Frantic fast cartoon chase music, slapstick xylophone and brass',8),
 ('tiptoe','Sneaky awkward pizzicato tiptoe music, comedic nervous',6),
 ('bed','Light playful comedic background music loop, pizzicato strings and soft Arabic percussion, cartoon sitcom',20),
]
only=sys.argv[1:]
for k,t,d in SFX:
    if only and k not in only: continue
    body=json.dumps({'text':t,'duration_seconds':d,'prompt_influence':0.5})
    r=subprocess.run(['curl','-sS','-X','POST','https://api.elevenlabs.io/v1/sound-generation?output_format=mp3_44100_128','-H','xi-api-key: dummy',
      '-H','Content-Type: application/json','--data-binary',body,'-o',OUT+k+'.mp3','-w','%{http_code}'],capture_output=True,text=True)
    print(k,r.stdout,os.path.getsize(OUT+k+'.mp3'),flush=True)
