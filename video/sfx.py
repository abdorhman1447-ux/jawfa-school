# مؤثرات صوتية فقط (بلا موسيقى) متزامنة مع film.html -> sfx.wav
import numpy as np, wave, json
TM=np.array(json.load(open('timing.json')))
SR=48000; N=int(SR*69.5); L=np.zeros((N,2)); rng=np.random.default_rng(7)
def put(t,x,g,pan=0):
    i=int(np.interp(t,TM[:,0],TM[:,1])*SR); x=x[:N-i]*g; L[i:i+len(x),0]+=x*(1-pan)**.5; L[i:i+len(x),1]+=x*(1+pan)**.5
def noise(d,lo,hi):
    n=int(d*SR); X=np.fft.rfft(rng.standard_normal(n)); f=np.fft.rfftfreq(n,1/SR)
    X*=np.exp(-((np.log(f+1)-np.log((lo*hi)**.5))/(np.log(hi/lo)/2))**2); y=np.fft.irfft(X,n); return y/abs(y).max()
def whoosh(d=.7):
    n=int(d*SR); p=np.linspace(0,1,n); a=noise(d,250,900); b=noise(d,900,3500); return (a*(1-p)+b*p)*np.sin(np.pi*p**.8)**2
def pop(f=420):
    t=np.arange(int(.16*SR))/SR; return np.sin(2*np.pi*(f*t+f*.012*(1-np.exp(-t*60))))*np.exp(-t*34)*np.minimum(1,t*600)
def bell(f):
    t=np.arange(int(1.1*SR))/SR; return sum(a*np.sin(2*np.pi*f*m*t)*np.exp(-t*k) for m,a,k in[(1,1,4.5),(2,.35,7),(3.01,.12,11)])*np.minimum(1,t*400)
def thud():
    t=np.arange(int(.35*SR))/SR; return np.sin(2*np.pi*(70*t+4*(1-np.exp(-t*30))))*np.exp(-t*13)*np.minimum(1,t*500)
for t in (5,14,23,32,40,50): put(t-.05,whoosh(),.20)
for t in (1.7,15,24.2): put(t,whoosh(.5),.09)
for t in (17.35,26.2): put(t,whoosh(.45),.10)
for k in range(6): put(2.55+k*.17,pop(360+k*45),.16,(-1)**k*.3)
for t in (8.9,10.2,11.5): put(t,pop(440),.2)
put(8.05,bell(784),.09)
for i in range(7): put(14.3+i*.42,pop(330+i*40),.12)
put(17.85,bell(988),.10); put(18.0,bell(1319),.08)
put(20.5,pop(400),.18,.3); put(20.7,pop(470),.18,-.3); put(21.8,bell(784),.10); put(21.93,bell(1175),.10)
for k in range(5): put(26.6+k*.75,pop(380+k*50),.2,(-1)**k*.25)
s=noise(2.3,1800,6000); p=np.linspace(0,1,len(s)); put(33.9,s*(.35+.65*abs(np.sin(p*38)))*np.minimum(1,np.minimum(p,1-p)*12),.05)
for k in range(6): put(36.2+k*.4,pop(380+k*35),.13)
for t in (42.1,43.7,45.2):
    put(t,pop(430),.2)
    for j in range(9): put(t+.4+j*.075,noise(.02,1500,5000)*np.linspace(1,0,int(.02*SR)),.035)
put(47.22,thud(),.5)
for k in range(5): put(50.2+k*.32,pop(350+k*45),.16); put(53.85+k*.06,pop(600-k*40),.08)
for i,f in enumerate((523,659,784)): put(54.85+i*.09,bell(f),.10)
print("peak",abs(L).max()); L=np.clip(L,-.9,.9)
w=wave.open("sfx.wav","wb"); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((L*32767).astype("<i2").tobytes())
