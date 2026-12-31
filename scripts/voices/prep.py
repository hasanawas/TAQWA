"""Sound features and the net of possible sounds of each ayah, for align.c: prep.py <voice> [every nth ayah]

Runs in a folder with quran_hafs.dict and pcm/<voice>.s16 and .json, see decode.py."""
import json,re,sys,numpy as np,collections
from common import DATA
from concurrent.futures import ThreadPoolExecutor
V=sys.argv[1] if __name__=='__main__' else ''; nth=int(sys.argv[2]) if len(sys.argv)>2 and V else 1; tag=V+(f'-{nth}' if nth>1 else '')
SR=16000; HOP=160; WIN=400; NF=512
MARK=re.compile('[\u06d6-\u06dc\u06de\u06e9\u200f\u200e]'); SMALL=re.compile('[\u06ed\u06e2\u06e8\u06e7]')
key=lambda w:SMALL.sub('',MARK.sub('',w))
D=collections.defaultdict(list)
for l in open('quran_hafs.dict',encoding='utf8'):
    w,p=l.rstrip('\n').split('\t'); p=tuple(p.split())
    if p not in D[key(w)]: D[key(w)].append(p)
PH=sorted({x for v in D.values() for p in v for x in p}); ID={x:i for i,x in enumerate(PH)}; SIL=len(PH); P=3*(SIL+1)
SHORT='َُِ'; WORD=re.compile('[\u0621-\u064a\u0671]')
def forms(w):
    k=key(w); out=[]
    base=D[k]
    def add(p):
        if p and p not in out: out.append(p)
    for p in base:
        add(p)
        if p[-1] in SHORT and len(p)>2: add(p[:-1])
        if len(p)>3 and p[-1] in ('ۥ+','ۦ+') and p[-3]=='ه': add(p[:-2])
        if re.search('[\u064b-\u064d]|[\u0657\u065e\u0656]|[\u08f0-\u08f2]',w) and len(p)>3 and p[-2] in SHORT:
            add(p[:-2])
            if p[-2]=='َ': add(p[:-1]+('ا+',))
            if 'ة' in w[-4:]: add(p[:-3]+('ه',))
        if 'ة' in w[-4:] and p[-1] in SHORT and p[-2]=='ت': add(p[:-2]+('ه',))
    if w[0]=='ٱ':
        for p in list(out):
            if p[0]!='ء': add(('ء','َ' if w[1]=='ل' else 'ِ')+p); 
            if p[0]!='ء' and w[1]!='ل': add(('ء','ُ')+p)
    return out
ar=json.load(open(DATA+'quran/ar.txt',encoding='utf8'))
def words(s,a): return [w for w in ar[s-1][max(a,1)-1 if a else 0].split() if WORD.search(w)] if a else [w for w in ar[0][0].split() if WORD.search(w)]
mel=lambda f:2595*np.log10(1+f/700); inv=lambda m:700*(10**(m/2595)-1)
edges=inv(np.linspace(mel(60),mel(7600),28)); fr=np.arange(NF//2+1)*SR/NF
FB=np.stack([np.clip(np.minimum((fr-edges[i])/(edges[i+1]-edges[i]),(edges[i+2]-fr)/(edges[i+2]-edges[i+1])),0,None) for i in range(26)],1).astype('f4')
DCT=(np.cos(np.pi*np.outer(np.arange(26)+.5,np.arange(13))/26)*np.sqrt(2/26)).astype('f4'); HAM=np.hamming(WIN).astype('f4')
def feats(x):
    x=x.astype('f4'); x=np.append(x[:1]*.03,x[1:]-.97*x[:-1]); T=len(x)//HOP
    x=np.pad(x,(120,WIN)); f=np.lib.stride_tricks.sliding_window_view(x,WIN)[::HOP][:T]*HAM
    p=np.abs(np.fft.rfft(f,NF)).astype('f4')**2
    c=np.log(p@FB+1e3)@DCT
    def delta(c):
        q=np.pad(c,((2,2),(0,0)),'edge'); return (q[3:-1]-q[1:-3]+2*(q[4:]-q[:-4]))/10
    d=delta(c); return np.concatenate([c,d,delta(d)],1).astype('f4')
def graph(s,a,F):
    W=words(s,a); T=len(F); pdf=[];pred=[];first=[];last=[]
    def chain(ph,start):
        for i,x in enumerate(ph):
            for k in range(3):
                pred.append(list(start) if i==k==0 else [len(pdf)-1]); pdf.append(3*x+k); first.append(0); last.append(0)
        return len(pdf)-1
    BACK=1<<30; begins=[]
    e=chain([SIL],[]); first[0]=1; ends=[e]; mainline=[(0,3,SIL)]; meta=[]
    for i,w in enumerate(W):
        fs=forms(w)
        if not fs: raise SystemExit(f'no sounds for {w} {s}:{a}')
        new=[]; begins.append([])
        for v,p in enumerate(fs):
            b=len(pdf); begins[-1].append(b); new.append(chain([ID[x] for x in p],ends)); meta.append((b,len(p),i,v))
            if i==0: first[b]=1
            if i==len(W)-1: last[len(pdf)-1]=1
            if v==0: mainline+= [(b+3*n,3,ID[x]) for n,x in enumerate(p)]
        q=chain([SIL],new)
        for back in begins[-60:]: # after a breath a reciter may go back some words
            for b in back: pred[b].append(q|BACK)
        ends=new+[q]; 
        if i==len(W)-1: last[q]=1; mainline.append((q-2,3,SIL))
        meta.append((q-2,1,i,-1))
    # an even division to begin with: silence at both ends by loudness, long sounds longer
    c=F[:,0]; loud=np.nonzero(c>np.percentile(c,95)-0.35*(np.percentile(c,95)-np.percentile(c,1)))[0]; b,e=(int(loud[0]),int(loud[-1])+1) if len(loud) else (0,T)
    body=mainline[1:-1]; need=3*len(body)
    init=np.zeros(T,'i4'); b=max(3,min(b,T-3)); e=max(b,min(e,T-3))
    if e-b<need: b,e=3,T-3
    init[:b]=np.arange(b)*3//b; z=mainline[-1][0]; init[e:]=z+np.arange(T-e)*3//(T-e)
    names=[PH[x] for _,_,x in body]+['_']; long=('ا+','ۥ+','ۦ+')
    def wt(i):
        x,y=names[i],names[i+1]
        if x in long: return 16 if y=='ء' or y.endswith('+') else 7 if i>=len(body)-2 else 2
        return 9 if x in('ن+','م+','ں+','ي+','و+','۾+') else 2.5 if x.endswith('+') else 1
    w=np.array([wt(i) for i in range(len(body))],float).repeat(3); cum=np.concatenate([[0],np.cumsum(w)])/w.sum()*(e-b)
    st=np.array([o+k for o,_,_ in body for k in range(3)]); init[b:e]=st[np.clip(np.searchsorted(cum,np.arange(e-b)+.5)-1,0,len(st)-1)]
    ps=np.concatenate([[0],np.cumsum([len(x) for x in pred])]).astype('i4'); pl=np.array([y for x in pred for y in x],'i4')
    blob=b''.join([np.array([T,len(pdf),len(pl)],'i4').tobytes(),np.array(pdf,'i4').tobytes(),ps.tobytes(),pl.tobytes(),bytes(first),bytes(last),init.tobytes()])
    return blob,meta,len(W)
_forms={}
def forms_of(w):
    if w not in _forms: _forms[w]=forms(w)
    return _forms[w]
if __name__=='__main__':
    J=json.load(open(f'pcm/{V}.json')); X=np.memmap(f'pcm/{V}.s16','i2','r'); at=np.concatenate([[0],np.cumsum([n for _,n in J])])
    pick=[i for i in range(len(J)) if i%nth==0]
    def one(i):
        F=feats(np.asarray(X[at[i]:at[i+1]])); s,a=int(J[i][0][:3]),int(J[i][0][3:]); return F,graph(s,a,F),s,a
    m=np.zeros(39);q=np.zeros(39);n=0; info=[]
    with open(f'{tag}.feat','wb') as ff,open(f'{tag}.graph','wb') as fg,ThreadPoolExecutor(4) as ex:
        np.array([P,len(pick)],'i4').tofile(fg)
        for k in range(0,len(pick),64):
            for F,(blob,meta,nw),s,a in ex.map(one,pick[k:k+64]):
                m+=F.sum(0);q+=(F.astype('f8')**2).sum(0);n+=len(F); F.tofile(ff); fg.write(blob); info.append([s,a,len(F),nw,meta])
    m/=n; sd=np.sqrt(q/n-m*m); A=np.memmap(f'{tag}.feat','f4','r+').reshape(-1,39)
    for k in range(0,len(A),1000000): A[k:k+1000000]=(A[k:k+1000000]-m)/sd
    A.flush(); json.dump(info,open(f'{tag}.info','w')); json.dump(PH,open('phones.json','w')); print(V,len(info),'ayahs',n/360000,'hours')
