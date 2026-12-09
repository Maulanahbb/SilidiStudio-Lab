from pathlib import Path
import subprocess,json,hashlib,statistics
import numpy as np,imageio_ffmpeg
out=Path('speed-out');v=out/'Ink360_Contact_Speed_Preview.mp4'
fp=str(next(Path('node_modules/@remotion').rglob('ffprobe')).resolve())
probe=json.loads(subprocess.check_output([fp,'-v','error','-count_frames','-show_streams','-show_format','-of','json',str(v)],text=True))
video=next(s for s in probe['streams'] if s['codec_type']=='video');audio=next(s for s in probe['streams'] if s['codec_type']=='audio')
assert (video['width'],video['height'],video['r_frame_rate'],int(video['nb_read_frames']))==(432,768,'30/1',157)
assert audio['codec_name']=='aac'
ff=imageio_ffmpeg.get_ffmpeg_exe()
subprocess.run([ff,'-v','error','-xerror','-i',str(v),'-f','null','-'],check=True)
raw=subprocess.check_output([ff,'-v','error','-i',str(v),'-vf','scale=96:170,format=gray','-fps_mode','passthrough','-f','rawvideo','-'])
a=np.frombuffer(raw,np.uint8).reshape(-1,170,96).astype(np.float32);assert len(a)==157
delta=np.abs(np.diff(a,axis=0)).mean(axis=(1,2))/255
poses={};dec=json.JSONDecoder()
for line in (out/'render.log').read_text(errors='replace').splitlines():
 if 'INK_MINUTE_POSE' in line:
  s=line.split('INK_MINUTE_POSE',1)[1]
  try:p,_=dec.raw_decode(s[s.index('{'):]);poses[p['frame']]=p
  except Exception:pass
assert set(range(157))<=set(poses)
rows=[poses[i] for i in range(157)]
hands=[(p['frame'],actor['role'],h) for p in rows for actor in p['actors'] for h in actor['contacts']]
feet=[(p['frame'],actor['role'],h) for p in rows for actor in p['actors'] for h in actor['feet']]
penetrations=[{'frame':p['frame'],'role':actor['role'],**h} for p in rows for actor in p['actors'] for h in actor['penetrations']]
head=[p['frame'] for p in rows if p['collision']['headDistance']<.62]
hands_intersect=[{'frame':p['frame'],**h} for p in rows for h in p['collision']['handHand']]
prop=[p['frame'] for p in rows if max(p['collision']['parcelParcelOverlapM3'],p['collision']['cartOverlapM3'])>1e-7]
framing=[p['frame'] for p in rows if any(abs(x)>1 or abs(y)>1 or z< -1 or z>1 for x,y,z in p['collision']['required'])]
reach=[{'frame':f,'role':r,'kind':h['kind'],'distance':h['distance']} for f,r,h in hands if h['distance']>.015]
physical=[(f,r,h) for f,r,h in hands if h['kind'] in ['catch-17','catch-42','push-42','push-17','second-push-42']]
report={'file':v.name,'sha256':hashlib.sha256(v.read_bytes()).hexdigest(),'width':432,'height':768,'frames':157,'fps':30,'duration':157/30,'full_decode':True,'shots':list(dict.fromkeys(p['key'] for p in rows)),'low_change_fraction_0_003':float(np.mean(delta<.003)),'min_luma_std':float(a.std(axis=(1,2)).min()),'contact_max_m':max(h['distance'] for _,_,h in hands),'surface_contact_max_m':max(h['distance'] for _,_,h in physical),'reach_flags':reach,'foot_max_m':max(h['distance'] for _,_,h in feet),'foot_flags':[{'frame':f,'role':r,'distance':h['distance']} for f,r,h in feet if h['distance']>.01],'proxy_penetration_flags':penetrations,'proxy_max_depth_m':max((h['depth'] for h in penetrations),default=0),'prop_overlap_frames':prop,'head_proximity_frames':head,'hand_proximity_flags':hands_intersect,'framing_flags':framing,'technical_decode_pass':True,'artistic_approval':False,'scope':'Exact axis-aligned cardboard body/cart bounds, sampled rendered Catmull-Rom limb centerlines and conservative palm/thumb sphere proxies; no complete mesh-self-collision or physical solver certification.'}
report['proxy_gate_pass']=not(prop or head or hands_intersect or framing or reach or report['foot_flags'] or penetrations)
(out/'QA.json').write_text(json.dumps(report,indent=2));(out/'pose-frames.json').write_text(json.dumps(rows))
subprocess.run([ff,'-v','error','-y','-i',str(v),'-vf','fps=3,scale=144:256,tile=8x2','-frames:v','1',str(out/'contact-sheet.jpg')],check=True)
print(json.dumps({k:(len(val) if k.endswith('flags') or k.endswith('_frames') else val) for k,val in report.items()},indent=2),flush=True)
