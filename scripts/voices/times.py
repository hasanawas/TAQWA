"""From the path of align.c to the time of every letter, packed for the app: times.py <voice>

Needs letters.json from letters.py. src/lib/recite.ts explains the packed file."""
import os,json,sys,re,numpy as np,gzip,collections
V=tag=sys.argv[1]
info=json.load(open(f'{tag}.info')); path=np.memmap(f'{tag}.path','i4','r'); PH=json.load(open('phones.json'))+['_']; LET=json.load(open('letters.json'))
CLASS={'ء':'ءأإؤئآٱاـ','ت':'تة','ه':'هة','ں+':'ن','۾+':'نم','ا+':'اىآٱٰ','ۥ+':'و','ۦ+':'يىئ','ي':'يىئ','ۜ':'سص','س':'سص'}
SILENT=set('اويىٱلنٰـ'); LONG=('ا+','ۥ+','ۦ+')
def match(p,l):
    b=p[0]
    if p in CLASS: return l in CLASS[p]
    return l==b or (b in CLASS and l in CLASS[b])
SPELL={'الم','الر','المر','المص','كهيعص','طه','طسم','طس','يس','ص','حم','عسق','ق','ن'}
def spell(ph,L):
    at=0;out=[]; heads=[]
    for i,l in enumerate(L):
        need='ء' if l in 'ا' else l
        k=at
        while k<len(ph) and ph[k][0]!=need: k+=1
        if k>=len(ph): return None
        heads.append(k); at=k+(5 if l=='ا' else 2)
    if heads[0]!=0: return None
    return [sum(1 for h in heads if h<=i)-1 for i in range(len(ph))]
memo={}
def assign(ph,L):
    key=(tuple(ph),tuple(L))
    if key in memo: return memo[key]
    n,m=len(ph),len(L); INF=1e9; D=np.full((n,m),INF); B=np.zeros((n,m),int)
    skip=lambda a,b: sum(.2 if L[k] in SILENT else 1.2 for k in range(a,b))
    def cost(i,j,same):
        p=ph[i]
        if p in 'َُِ' or p in 'ڇ۪ٲ': return 0 if same else 2
        if p in LONG: return (.25 if same else 2.5) if not match(p,L[j]) else (.1 if same else 0)
        if same: return .8 if i and p[0] in 'نمويرلں۾' else 2
        return 0 if match(p,L[j]) else 1.5 if p[0] in 'نں۾مويرل' else 3
    for j in range(m): D[0,j]=cost(0,j,False)+skip(0,j)
    for i in range(1,n):
        for j in range(m):
            best=D[i-1,j]+cost(i,j,True); w=j
            for k in range(j):
                c=D[i-1,k]+cost(i,j,False)+skip(k+1,j)
                if c<best: best=c;w=k
            D[i,j]=best;B[i,j]=w
    end=[D[n-1,j]+skip(j+1,m) for j in range(m)]; j=int(np.argmin(end)); c=end[j]; f=[j]
    for i in range(n-1,0,-1): j=B[i,j]; f.append(int(j))
    memo[key]=(f[::-1],float(c)); return memo[key]
from common import DATA,ayahs
from prep import forms_of,words
fmt={}; t0=0; costs=collections.Counter(); worst={}; big=0; occ=0
for s,a,T,n,meta in info:
    p=np.asarray(path[t0:t0+T]); t0+=T; W=words(s,a); L=LET[f'{s}:{a}'] if a else LET['1:1']
    join=None
    if len(L)!=len(W): assert (s,a)==(15,7) and len(W)==len(L)+1; join=next(i for i in range(len(L)) if ''.join(re.findall('[ء-غف-يٱ]',W[i]))!=''.join(L[i]))
    owner=np.full(p.max()+1,-1); 
    seq=[]  # (word, variant, phone index) for each frame
    rng=[(b,b+3*l,i,v) for b,l,i,v in meta]; look={}
    for b,e,i,v in rng:
        if v>=0:
            for q in range(b,e): look[q]=(i,v,(q-b)//3)
    runs=[]; prev=-1
    for t,q in enumerate(p.tolist()):
        o=look.get(q)
        if o is None: prev=-1; continue
        i,v,k=o
        if prev<0 or runs[-1][0]!=i or runs[-1][1]!=v or q<prev: runs.append([i,v,t,{}])
        runs[-1][3].setdefault(k,[t,t+1])[1]=t+1; prev=q
    out=[]
    for i,v,t,ks in runs:
        fs=forms_of(W[i])[v]; ks=[ks[k] for k in range(len(fs))] if len(ks)==len(fs) else None
        if ks is None: raise SystemExit(f'{s}:{a}:{i} incomplete')
        li=i; lets=L[i] if join is None else None
        if join is not None:
            li=i if i<=join else i-1; lets=L[li]; half=[len(re.findall('[ء-غف-يٱ]',W[join])),0]; half[1]=len(L[join])-half[0]
            if i==join: lets=lets[:half[0]]
            elif i==join+1: lets=lets[half[0]:]
        bare=''.join(lets); f=None
        if bare in SPELL and fs[0]!='ٱ' and (s,a) and ('ٓ' in W[i] or bare in('طه','ص','ق','ن','حم','يس','طس','الر')): f=spell(list(fs),lets)
        c=0
        if f is None: f,c=assign(list(fs),lets)
        costs[round(c)]+=1
        if c>=2: worst[(W[i],' '.join(fs))]=round(c,1)
        d=[0]*len(lets); end=ks[0][0]
        for k,j in enumerate(f): d[j]=ks[k][1]
        for j in range(len(d)): d[j]=max(d[j],end); end=d[j]
        if join is not None and i==join: d=d+[d[-1]]*half[1]
        if join is not None and i==join+1: 
            if out and out[-1][0]==li: out[-1][2][half[0]:]=d; continue
            d=[t]*half[0]+d
        out.append([li,t,d]); occ+=1
    fmt[(s,a)]=(T,out)
print(V,'letters fitted at cost',sorted(costs.items()),'occurrences',occ); print(sorted(worst.items(),key=lambda x:-x[1])[:25],len(worst))
import bisect
# one line for each page, as src/lib/recite.ts of the app reads it
size={(int(k[:3]),int(k[3:])):n/16000 for k,n in json.load(open(f'pcm/{V}.json'))}
def sign(n):
    assert 0<=n<13*80,n
    return (chr(114+n//80) if n>=80 else '')+chr(35+n%80)
out=[]; big=0
for p in range(604):
    line=''; t0=0; now=0
    for s,a in ayahs(p+1):
        def step(sec):
            global now
            n=max(now,round(sec*50)); d=n-now; now=n; return sign(d)
        if a==1 and s not in(1,9): t0+=size[(s,0)]
        last=0
        for w,t,d in fmt[(s,a)][1]:
            if w!=last: assert w<last,(s,a,w,last); line+='!'+sign(last-w)
            line+=step(t0+t/100)+''.join(step(t0+x/100) for x in d)+' '; last=w+1
        t0+=size[(s,a)]; line+=step(t0)+'"'
    out.append(line)
z=gzip.compress('\n'.join(out).encode(),9,mtime=0); open(f'{DATA}voices/{V}.page','wb').write(z); print('packed',len(z))
