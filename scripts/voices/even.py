"""Some ayahs of a voice were recorded in another room or with another microphone. This makes them sound alike for align.c: even.py <voice>, after prep.py"""
import json,sys,numpy as np
v=sys.argv[1]; info=json.load(open(v+'.info')); F=np.memmap(v+'.feat','f4','r+').reshape(-1,39); at=0; mean=[]
for s,a,T,n,m in info:
    f=F[at:at+T,:13]; at+=T; mean.append(f[f[:,0]>np.percentile(f[:,0],30)].mean(0))
mean=np.array(mean); usual=np.median(mean,0); at=0
for (s,a,T,n,m),x in zip(info,mean):
    F[at:at+T,:13]-=((x-usual)*T/(T+300)).astype('f4'); at+=T  # a short ayah says less about the room
F.flush()
