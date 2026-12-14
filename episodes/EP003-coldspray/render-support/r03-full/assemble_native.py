"""Verify complete native chunks; preserve frozen AAC; screen all temporal frames."""
import hashlib,json,subprocess
from pathlib import Path
import numpy as np
root=Path.cwd();inp=root/'ep003-input';out=root/'native-candidate';out.mkdir(exist_ok=True)
rows=json.loads((inp/'full-matrix.json').read_text())['include']
def run(cmd):subprocess.run(cmd,check=True,stdin=subprocess.DEVNULL)
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
expected=0;files=[];reports=[]
for row in rows:
    p=root/('part-'+row['id'])/(row['id']+'.mp4');j=json.loads(p.with_suffix('.json').read_text())
    assert row['start']==expected and j['logical_start']==row['start'] and j['frames']==row['count'] and j['first_frame_gate'] and sha(p)==j['sha256']
    expected+=row['count'];files.append(p);reports.append(j)
assert expected==3828
concat=out/'concat.txt';concat.write_text(''.join("file '"+str(p)+"'\n" for p in files))
video=out/'MADEVERSE_EP03_R03_Native_Candidate_1080p60.mp4'
run(['ffmpeg','-nostdin','-v','error','-y','-f','concat','-safe','0','-i',str(concat),'-i',str(inp/'voice-mix.m4a'),'-map','0:v:0','-map','1:a:0','-c','copy','-movflags','+faststart',str(video)])
meta=json.loads(subprocess.check_output(['ffprobe','-v','error','-count_frames','-show_streams','-show_format','-of','json',str(video)],stdin=subprocess.DEVNULL));v=next(s for s in meta['streams'] if s['codec_type']=='video')
assert (int(v['nb_read_frames']),v['width'],v['height'],v['r_frame_rate'])==(3828,1080,1920,'60/1')
run(['ffmpeg','-nostdin','-v','error','-xerror','-i',str(video),'-map','0:v:0','-map','0:a:0','-f','null','-'])
audio=subprocess.check_output(['ffmpeg','-nostdin','-v','error','-i',str(video),'-map','0:a:0','-c','copy','-f','hash','-hash','sha256','-'],stdin=subprocess.DEVNULL)
assert audio.strip()==(inp/'audio-packets.sha256').read_bytes().strip()==b'SHA256=d2c04f72408065e515765d47059dfff1385ed87c03a1c818761d831151b8bb6d'
(out/'audio-packets.sha256').write_bytes(audio);(out/'ffprobe.json').write_text(json.dumps(meta,indent=2));(out/'chunk-reports.json').write_text(json.dumps(reports,indent=2));(out/'video.sha256').write_text(sha(video)+'  '+video.name+'\n')
n=json.loads((inp/'props.json').read_text())['shotFrames'];cuts={c['frame'] for c in json.JSONDecoder().raw_decode((inp/'analytic-report.json').read_text())[0]['cameraAudit']['editorialCuts']};boundaries={r['start'] for r in rows if r['start']>0}
prev=None;changes=[];blank=[];boundary_rows=[]
p=subprocess.Popen(['ffmpeg','-nostdin','-v','error','-i',str(video),'-map','0:v:0','-vf','scale=180:320,format=gray','-f','rawvideo','-'],stdout=subprocess.PIPE,stdin=subprocess.DEVNULL)
for i in range(3828):
    data=p.stdout.read(180*320)
    assert len(data)==180*320
    a=np.frombuffer(data,np.uint8).reshape(320,180)[50:245,8:172].astype(np.int16)
    edge=float((np.abs(np.diff(a,axis=1))>8).mean());sd=float(a.std())
    if sd<7 or edge<.002:blank.append(dict(frame=i,std=sd,edge=edge))
    if prev is not None:
        d=float(np.abs(a-prev).mean());r=dict(frame=i,mad=d,intentional_cut=i in cuts,chunk_boundary=i in boundaries)
        if d>12:changes.append(r)
        if i in boundaries:boundary_rows.append(r)
    prev=a
assert not p.stdout.read(1) and p.wait()==0
qa=dict(status='technical_checks_passed_editorial_review_required',frames=3828,sha256=sha(video),audio_packet_match=True,blank_candidates=blank,large_transition_candidates=changes,chunk_boundary_metrics=boundary_rows,known_cuts=sorted(cuts),note='Downsampled luma/edge screening only; review actual frames and audio.')
(out/'temporal-review.json').write_text(json.dumps(qa,indent=2))
run(['ffmpeg','-nostdin','-v','error','-y','-i',str(video),'-vf','fps=1/3,scale=216:384,tile=5x5','-frames:v','1',str(out/'contact-sheet.jpg')])
for x in sorted([r for r in changes if not r['intentional_cut']],key=lambda r:-r['mad'])[:6]:
    for f in [x['frame']-1,x['frame']]:
        run(['ffmpeg','-nostdin','-v','error','-y','-i',str(video),'-vf',f'select=eq(n\\,{f})','-frames:v','1',str(out/f'candidate-frame-{f}.png')])
print(json.dumps(qa,indent=2))
