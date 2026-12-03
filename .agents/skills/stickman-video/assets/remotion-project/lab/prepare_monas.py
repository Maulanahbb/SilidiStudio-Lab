"""Original 3D flame mesh and a continuous non-looping instrumental/ambience bed.
Flame is an interpretive geometric model, not a scan or historically exact replica.
"""
import math, json, struct, hashlib, wave
from pathlib import Path
import numpy as np
P=Path("public/models");P.mkdir(parents=True,exist_ok=True)
# Crown silhouette: asymmetric taper, spiraling ribs and tapering flame tip.
nr,ns=65,80
profile=[(0,.44),(.08,.56),(.22,.59),(.37,.47),(.50,.36),(.64,.31),(.77,.19),(.89,.115),(1,.009)]
def interp(t):
    for (a,x),(b,y) in zip(profile,profile[1:]):
        if t<=b:
            u=(t-a)/(b-a);u=u*u*(3-2*u);return x+(y-x)*u
    return profile[-1][1]
verts=[]
for i in range(nr):
    t=i/(nr-1);rad=interp(t)
    for j in range(ns):
        a=2*math.pi*j/ns;theta=a-3.4*t-0.5*math.sin(t*6)
        rib=1+.20*math.cos(7*theta)+.065*math.cos(14*theta+.9)
        offx=.12*math.sin(2.6*t)*t-.09*math.sin(6*t)*t
        offz=.055*math.sin(t*4.4)*t
        verts.append([rad*rib*math.cos(a)+offx,2.8*t,rad*rib*math.sin(a)+offz])
v=np.array(verts,np.float32);norm=[]
for i in range(nr):
    for j in range(ns):
        up=v[min(nr-1,i+1)*ns+j]-v[max(0,i-1)*ns+j]
        around=v[i*ns+(j+1)%ns]-v[i*ns+(j-1)%ns]
        a=np.cross(up,around);a/=max(1e-8,np.linalg.norm(a));norm.append(a)
normal=np.array(norm,np.float32)
ind=[]
for i in range(nr-1):
    for j in range(ns):
        a=i*ns+j;b=(i+1)*ns+j;c=(i+1)*ns+(j+1)%ns;d=i*ns+(j+1)%ns
        ind.extend([a,b,c,a,c,d])
ind=np.array(ind,dtype="<u2")
chunks=[v.astype("<f4").tobytes(),normal.astype("<f4").tobytes(),ind.tobytes()]
blob=b"";views=[]
for i,c in enumerate(chunks):
    views.append({"buffer":0,"byteOffset":len(blob),"byteLength":len(c),"target":34963 if i==2 else 34962})
    blob+=c+b" "*((-len(c))%4)
doc={"asset":{"version":"2.0","generator":"MADEVERSE procedural original crown mesh"},"scene":0,"scenes":[{"nodes":[0]}],"nodes":[{"name":"GoldFlame","mesh":0}],"meshes":[{"primitives":[{"attributes":{"POSITION":0,"NORMAL":1},"indices":2,"material":0}]}],"materials":[{"name":"Warm ribbed gilt","pbrMetallicRoughness":{"baseColorFactor":[1,.64,.13,1],"metallicFactor":.48,"roughnessFactor":.34},"emissiveFactor":[.09,.027,.002]}],"buffers":[{"byteLength":len(blob)}],"bufferViews":views,"accessors":[{"bufferView":0,"componentType":5126,"count":len(v),"type":"VEC3","min":v.min(axis=0).tolist(),"max":v.max(axis=0).tolist()},{"bufferView":1,"componentType":5126,"count":len(v),"type":"VEC3"},{"bufferView":2,"componentType":5123,"count":len(ind),"type":"SCALAR","min":[int(ind.min())],"max":[int(ind.max())]}]}
j=json.dumps(doc,separators=(",",":")).encode();j+=b" "*((-len(j))%4)
body=struct.pack("<II",len(j),0x4E4F534A)+j+struct.pack("<II",len(blob),0x004E4942)+blob
f=P/"monas_flame_original.glb";f.write_bytes(struct.pack("<4sII",b"glTF",2,len(body)+12)+body)
print("original flame",f,hashlib.sha256(f.read_bytes()).hexdigest(),flush=True)
# Score and ambience, explicitly generated from sine/noise, no sampled music or external recording.
manifest=json.loads(Path("output/audio/tts-manifest.json").read_text())
seconds=math.ceil(sum(x["durationSec"] for x in manifest["scenes"].values())+len(manifest["scenes"])*.22+2)
sr=44100;n=int(sr*seconds);t=np.arange(n,dtype=np.float32)/sr
rng=np.random.default_rng(1961);mix=np.zeros(n,dtype=np.float32)
# Soft shifting air, a very quiet pulse and evolving original suspended harmony.
raw=rng.normal(0,1,n).astype(np.float32)
# Cheap long-period non-periodic gust amplitude; high frequencies kept subdued.
wind=np.convolve(raw,np.ones(71,dtype=np.float32)/71,mode="same")
wind*=.8*(.52+.25*np.sin(t*.63)+.14*np.sin(t*1.37))
mix+=wind
chords=[(48,55,62,67),(45,52,60,64),(41,48,57,64),(43,50,59,62)]
span=5.6
for k in range(math.ceil(seconds/span)+1):
    start=k*span-1.0;end=start+span+2.0
    lo=max(0,int(start*sr));hi=min(n,int(end*sr))
    if hi<=lo:continue
    s=t[lo:hi]-start
    env=np.minimum(1,np.maximum(0,s/1.4))*np.minimum(1,np.maximum(0,(end-start-s)/1.65))
    for j,midi in enumerate(chords[k%4]):
        hz=440*2**((midi-69)/12)
        phase=2*math.pi*hz*s
        mix[lo:hi]+=(np.sin(phase)+.25*np.sin(phase*2.0007)+.10*np.sin(phase*3))*env*(.052 if j else .08)
for k in range(int(seconds/.75)):
    at=int(k*.75*sr);l=min(int(.25*sr),n-at)
    if l<=0:continue
    z=np.arange(l)/sr
    mix[at:at+l]+=.055*np.sin(2*math.pi*57*z)*np.exp(-z*15)
fade=np.minimum(1,t/.8)*np.minimum(1,np.maximum(0,(seconds-t)/1.7))
mix*=fade
mix*=min(.82/(np.max(np.abs(mix))+1e-8),1.8)
dest=Path("public/sfx/monas_cinematic_bed.wav");dest.parent.mkdir(parents=True,exist_ok=True)
with wave.open(str(dest),"wb") as w:
    w.setnchannels(1);w.setsampwidth(2);w.setframerate(sr);w.writeframes((np.clip(mix,-1,1)*32767).astype("<i2").tobytes())
print("bed duration",seconds,"sha256",hashlib.sha256(dest.read_bytes()).hexdigest(),flush=True)
