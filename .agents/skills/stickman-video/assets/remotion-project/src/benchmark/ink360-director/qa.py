from pathlib import Path
import subprocess,json,hashlib,sys,statistics
import numpy as np,imageio_ffmpeg
out=Path('director-out');v=out/'Ink360_Director_Preview.mp4'
fp=str(next(Path('node_modules/@remotion').rglob('ffprobe')).resolve())
probe=json.loads(subprocess.check_output([fp,'-v','error','-count_frames','-show_streams','-show_format','-of','json',str(v)],text=True))
video=next(s for s in probe['streams'] if s['codec_type']=='video');audio=next(s for s in probe['streams'] if s['codec_type']=='audio')
assert (video['width'],video['height'],video['r_frame_rate'],int(video['nb_read_frames']))==(432,768,'30/1',409)
assert audio['codec_name']=='aac'
ff=imageio_ffmpeg.get_ffmpeg_exe()
subprocess.run([ff,'-v','error','-xerror','-i',str(v),'-f','null','-'],check=True)
raw=subprocess.check_output([ff,'-v','error','-i',str(v),'-vf','scale=96:170,format=gray','-fps_mode','passthrough','-f','rawvideo','-'])
a=np.frombuffer(raw,np.uint8).reshape(-1,170,96).astype(np.float32)
assert len(a)==409
delta=np.abs(np.diff(a,axis=0)).mean(axis=(1,2))/255
poses={};dec=json.JSONDecoder()
for line in (out/'render.log').read_text(errors='replace').splitlines():
 if 'INK_MINUTE_POSE' in line:
  s=line.split('INK_MINUTE_POSE',1)[1]
  try:p,_=dec.raw_decode(s[s.index('{'):]);poses[p['frame']]=p
  except Exception:pass
assert set(range(409))<=set(poses),'Incomplete pose logs'
rows=[poses[i] for i in range(409)]
hands=[h['distance'] for p in rows for actor in p['actors'] for h in actor['contacts']]
feet=[h['distance'] for p in rows for actor in p['actors'] for h in actor['feet']]
dual=[p for p in rows if p['staging']['dual']]
proof=[p for p in rows if p['staging']['evidence'] is not None]
bad=[{'frame':p['frame'],'shot':p['key'],'metric':'face','value':f} for p in rows for f in p['staging']['faces'] if f['visible']<.75 or f['facing']<.05]
bad += [{'frame':p['frame'],'shot':p['key'],'metric':'headBoxOverlap','value':p['staging']['headBoxOverlap']} for p in dual if p['staging']['headBoxOverlap']>.12]
report={'file':v.name,'sha256':hashlib.sha256(v.read_bytes()).hexdigest(),'width':432,'height':768,'frames':409,'fps':30,'duration':409/30,'full_decode':True,'shots':list(dict.fromkeys(p['key'] for p in rows)),'contact_max_m':max(hands),'contact_over_1_5cm':sum(x>.015 for x in hands),'foot_max_m':max(feet),'foot_over_1cm':sum(x>.01 for x in feet),'low_change_fraction_0_003':float(np.mean(delta<.003)),'min_luma_std':float(a.std(axis=(1,2)).min()),'dual_head_overlap_max':max((p['staging']['headBoxOverlap'] for p in dual),default=0),'evidence_visibility_by_shot':{k:statistics.mean(p['staging']['evidence'] for p in proof if p['key']==k) for k in set(p['key'] for p in proof)},'staging_flags':bad,'technical_decode_pass':True,'artistic_approval':False,'note':'Conservative ray/bbox metrics; not physical collision certification or complete visual review. Foot target reach is not foot sliding.'}
(out/'QA.json').write_text(json.dumps(report,indent=2));(out/'pose-frames.json').write_text(json.dumps(rows))
subprocess.run([ff,'-v','error','-y','-i',str(v),'-vf','fps=1,scale=180:320,tile=7x2','-frames:v','1',str(out/'contact-sheet.jpg')],check=True)
print(json.dumps({k:v for k,v in report.items() if k!='staging_flags'},indent=2),flush=True)
