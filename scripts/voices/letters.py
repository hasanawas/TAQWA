"""The letters of each word as the printed pages divide them, into letters.json: letters.py <folder with pages/ of quran-svg-elements>"""
import re,json,glob,sys
out={}
for f in sorted(glob.glob(sys.argv[1]+'/pages/*.svg')):
    s=open(f,encoding='utf8').read()
    for p in s.split('class="word"')[1:]:
        k=re.search(r'data-word-key="(\d+):(\d+):(\d+)"',p); L=re.findall(r'class="letter" data-text="([^"]*)" data-index="(\d+)"',p)
        l=out.setdefault(f'{k[1]}:{k[2]}',[]); assert len(l)==int(k[3])-1,(f,k[0]); assert [int(i) for _,i in L]==list(range(len(L))),(f,k[0],L)
        l.append([x for x,_ in L])
json.dump(out,open('letters.json','w'),ensure_ascii=False); import collections
print(sum(map(len,out.values())),sum(len(w) for v in out.values() for w in v),collections.Counter(x for v in out.values() for w in v for x in w).most_common(60))
