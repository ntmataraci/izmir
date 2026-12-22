# Özgün enstrümantal döngü. Sadece yeniden üretim için NumPy, SciPy ve lameenc gerekir.
import numpy as np
from scipy.signal import butter,sosfilt
from pathlib import Path
import lameenc

rng=np.random.default_rng(1422)
sr=44100
beat=.5
length=64*sr
mix=np.zeros((length,2))
def filt(audio,cut,mode='lowpass',order=2):
    return sosfilt(butter(order,cut,btype=mode,output='sos',fs=sr),audio)
def add(t,w,pan=0):
    start=int(t*sr)%length
    stereo=w[:,None]*np.sqrt([1-pan,1+pan])
    n=min(len(w),length-start)
    mix[start:start+n]+=stereo[:n]
    mix[:len(w)-n]+=stereo[n:]
def timeline(d):
    return np.arange(int(d*sr))/sr
def note(m):return 440*2**((m-69)/12)
def string(n,d,bend=0,pick=.178):
    t=timeline(d)
    rise=np.clip((t-.055)*7,0,1)
    hz=note(n)*2**((.09*np.exp(-32*t)+bend*rise+.073*rise*np.sin(t*31))/12)
    phase=np.cumsum(hz)*(np.pi*2/sr)
    y=0.
    for i in range(1,14):
        y+=np.sin(i*phase*(1+.000013*i*i)+.17)*np.sin(np.pi*i*pick)*np.sin(np.pi*.121*i)/i*np.exp(-(1+i*.22)*t)
    noise=rng.normal(size=len(t))
    return (y+filt(noise,5700)*.117*np.exp(-122*t))*np.minimum(1,t*1060)*np.clip((d-t)*88,0,1)
def amp(w):
    w=filt(w,105,'highpass')
    w=np.tanh(w*6.6+0.05)
    w=filt(w,3820,'lowpass',4)+filt(w,[1390,2400],'bandpass')*.31
    return filt(w,91,'highpass')
def chord(at,n,d,muted=False):
    for side in [-1,1]:
        y=sum(string(n+i+side*.034+rng.uniform(-.025,.025),d,pick=.16+side*.025)*a for i,a in [(0,1),(7,.74),(12,.49)])
        w=amp(y)
        if muted:w=filt(w,1720)*np.exp(-timeline(d)*8)
        add(at+.006*side+rng.normal(0,.002),w*.157,side*.82)
def bass(at,n,d):
    t=timeline(d)
    p=t*note(n-12)*np.pi*2
    w=np.tanh((np.sin(p)+.35*np.sin(2*p)+.17*np.sin(p*3)+.16*np.sin(p*5))*1.5)
    add(at,w*np.exp(-t*1.9)*np.minimum(t*900,1)*np.clip((d-t)*75,0,1)*.31)
def drums(at,kind,g=1,pan=0):
    t=timeline(1.55 if kind=='crash' else .64)
    noise=rng.normal(size=len(t))
    if kind=='kick':
        w=np.sin(2*np.pi*(51*t+2.6*(1-np.exp(-50*t))))*np.exp(-t*11)+.22*filt(noise,5200)*np.exp(-t*130)
    elif kind=='snare':
        w=.37*np.sin(2*np.pi*194*t)*np.exp(-t*19)+.43*filt(noise,[900,10300],'bandpass')*np.exp(-t*13)
        w+=.15*filt(noise,[500,6500],'bandpass')*np.exp(-t*6)
    elif kind=='tom':
        w=.53*np.sin(2*np.pi*((131-56*pan)*t+.5*(1-np.exp(-40*t))))*np.exp(-t*9)+.21*noise*np.exp(-t*40)
    else:
        w=filt(noise,5900,'highpass')*np.exp(-t*{'hat':49,'open':13,'crash':3.6}[kind])*.176
    add(at,w*g*np.minimum(1,t*1800),pan)
for bar in range(32):
    at=bar*2
    chorus=bar%16>=8
    root=([36,43,38,40,36,43,45,47] if chorus else [40,40,43,45,40,40,38,35])[bar%8]
    phrase=[(0,1.32,0),(1.5,.4,0),(2,.78,0),(3,.43,0),(3.5,.45,0)] if chorus else [(0,.68,0),(.75,.22,0),(1,.25,0),(1.5,.42,7),(2.25,.23,0),(2.5,.66,3),(3.5,.42,5)]
    for off,d,interval in phrase:
        chord(at+off*beat,root+interval,d*beat,d<.3)
    for i in range(8):
        bass(at+.25*i,root+(7 if i==7 else 0),.24)
        drums(at+.25*i+rng.normal(0,.004),'open' if i==7 or (chorus and i%2==0) else 'hat',.72 if i%2==0 else .43,-.34)
    for k in [0,1.5,2.5,2.75] if not chorus else [0,.5,2,2.75]:
        drums(at+k*beat,'kick',.81 if k%1==0 else .61)
    for k in [1,3]:
        drums(at+k*beat+.009,'snare',.94,.055)
    if bar%4==0:drums(at,'crash',1.04,.46)
    if bar%4==3:
        for i in range(3):drums(at+1.625+i*.125,'tom',.78,i*.4-.3)
    melody=[(0,64,.33,0),(.375,67,.6,2),(1,64,.35,0),(1.5,62,.46,0)] if bar%2==0 else [(0,59,.8,0),(1,62,.22,0),(1.25,59,.23,0),(1.5,57,.36,0)]
    if chorus or 4<=bar%16<6:
        for off,n,d,b in melody:
            y=amp(string(n+(12 if bar>=28 else 0),d,bend=b))
            for j,a in enumerate([.143,.043,.016]):add(at+off+j*.375,y*a,[-.07,.42,-.48][j])
mix+=np.roll(mix,1250,0)[:,::-1]*.12+np.roll(mix,2180,0)*.065
mix=np.tanh(mix*1.42)*.88
enc=lameenc.Encoder()
enc.set_bit_rate(160);enc.set_in_sample_rate(sr);enc.set_channels(2);enc.set_quality(2)
encoded=enc.encode((mix*32767).astype('<i2').tobytes())+enc.flush()
(Path('models')/'assets'/'izgu-rock.mp3').write_bytes(encoded)
print(len(encoded),np.sqrt(np.mean(mix**2)),np.max(abs(mix)))
