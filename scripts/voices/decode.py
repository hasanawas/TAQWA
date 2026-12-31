"""All ayahs of a voice as plain sound, for prep.py: decode.py <voice> <folder with SSSAAA.mp3>"""
import json,os,subprocess,sys
from concurrent.futures import ThreadPoolExecutor
from common import INSTEAD,ORDER,name
voice,folder=sys.argv[1:3]; os.makedirs('pcm',exist_ok=True)
every=sorted(ORDER+[(s,0) for s in range(2,115) if s!=9])
raw=lambda x:subprocess.run(['ffmpeg','-v','error','-i',folder+'/'+name(*INSTEAD.get((voice,*x),x)),'-ac','1','-ar','16000','-f','s16le','-'],capture_output=True,check=True).stdout
index=[]
with ThreadPoolExecutor(4) as pool,open(f'pcm/{voice}.s16','wb') as out:
    for x,sound in zip(every,pool.map(raw,every)): index.append([name(*x)[:6],len(sound)//2]); out.write(sound)
json.dump(index,open(f'pcm/{voice}.json','w'))
