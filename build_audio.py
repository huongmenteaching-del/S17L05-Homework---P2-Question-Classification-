import glob,re,subprocess,shutil,json,os,concurrent.futures,statistics
from pathlib import Path
ROOT=Path(__file__).parent
src=Path('/mnt/data')
files=sorted(src.glob('E26-T??-??.mp3'))
assert len(files)==125, f'Expected 125 canonical mp3: {len(files)}'

def task(p):
    match=re.search(r'E26-T(\d\d)-(\d\d)',p.name)
    test=int(match.group(1));num=int(match.group(2))
    dest=f'T{test:02d}-Q{num:02d}.mp3'
    full=ROOT/'public/audio/full'/dest
    partial=ROOT/'public/audio/questions'/dest
    shutil.copyfile(p,full)
    r=subprocess.run(['ffmpeg','-nostdin','-hide_banner','-i',str(p),'-af','silencedetect=noise=-33dB:d=0.35','-f','null','-'],stdout=subprocess.DEVNULL,stderr=subprocess.PIPE,text=True)
    starts=[float(x) for x in re.findall(r'silence_start:\s*([0-9.]+)',r.stderr)]
    ends=[float(x) for x in re.findall(r'silence_end:\s*([0-9.]+)',r.stderr)]
    # Most TOEIC Part 2 tracks: intro number, pause, prompt, pause, 'A', pause, response A ...
    # Identify strong pauses after 0.7 sec to split number and question.
    pairs=[]
    for st in starts:
        en=next((e for e in ends if e>st),None)
        if en is not None:pairs.append((st,en))
    separator=[(s,e) for s,e in pairs if 0.75<s<3 and (e-s)>0.55]
    if not separator:
        return {'test':test,'number':num,'status':'needs_review','reason':'number separator not detected','file':dest}
    prompt_start=separator[0][1]
    tail=[(s,e) for s,e in pairs if s>prompt_start+0.55 and (e-s)>0.55]
    if not tail:
        return {'test':test,'number':num,'status':'needs_review','reason':'end of question not detected','file':dest}
    prompt_end=tail[0][0]
    if prompt_end-prompt_start<0.55 or prompt_end-prompt_start>8.5:
        return {'test':test,'number':num,'status':'needs_review','reason':'question length unusual','file':dest,'start':prompt_start,'end':prompt_end}
    start=max(0,prompt_start-0.11)
    end=prompt_end+0.18
    cmd=['ffmpeg','-nostdin','-v','error','-y','-ss',str(start),'-i',str(p),'-t',str(end-start),'-ac','1','-b:a','80k',str(partial)]
    out=subprocess.run(cmd,capture_output=True)
    if out.returncode: return {'test':test,'number':num,'status':'needs_review','reason':out.stderr.decode()[:100],'file':dest}
    return {'test':test,'number':num,'status':'auto_cut','start':round(start,3),'end':round(end,3),'file':dest}
with concurrent.futures.ThreadPoolExecutor(max_workers=6) as pool:
 results=sorted(pool.map(task,files),key=lambda r:(r['test'],r['number']))
(ROOT/'public/cut_review.json').write_text(json.dumps(results,indent=2))
from collections import Counter
print(Counter(r['status'] for r in results));print('Needs review:',[f"T{r['test']}-Q{r['number']}" for r in results if r['status']!='auto_cut'])
print('Size (MB)',round(sum(p.stat().st_size for p in (ROOT/'public/audio').rglob('*.mp3'))/1e6,1))
