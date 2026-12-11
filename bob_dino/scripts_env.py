# per-frame (30fps) lip envelopes from voice mp3s
import json, subprocess, sys, numpy as np, glob, os
D=sys.argv[1] if len(sys.argv)>1 else 'public/ep_mukayyif/voice'
OUT=sys.argv[2] if len(sys.argv)>2 else 'src/ep_mukayyif_env.json'
res={}
for f in sorted(glob.glob(D+'/*.mp3')):
    raw=subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar','48000','-f','s16le','-'],capture_output=True).stdout
    a=np.frombuffer(raw,np.int16).astype(np.float32)/32768
    n=int(np.ceil(len(a)/1600))
    rms=np.array([np.sqrt(np.mean(a[i*1600:(i+1)*1600]**2)+1e-12) for i in range(n)])
    env=np.clip(rms/np.percentile(rms,95),0,1)
    res[os.path.basename(f)[:-4]]={'frames':n,'env':[round(float(x),3) for x in env]}
json.dump(res,open(OUT,'w'))
print({k:v['frames'] for k,v in res.items()})
