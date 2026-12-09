from pathlib import Path
import subprocess,json,hashlib,statistics
import numpy as np,imageio_ffmpeg
out=Path('body-out');v=out/'Ink360_V6_Body_Director_Preview.mp4'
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
# Track the actual authored bend displacement independently of whole-body movement.
last={};switches=[];motion=[];bend_delta=[]
for p in rows:
 for actor in p['actors']:
  for limb in actor['limbs']:
   k=(actor['role'],limb['hand']);cur=np.array(limb['points']);off=np.array(limb['bendOffset'])
   if k in last:
    old,prev,oldoff=last[k];d=float(np.linalg.norm(cur-prev,axis=1).max());db=float(np.linalg.norm(off-oldoff));motion.append(d);bend_delta.append(db)
    if old!=limb['pole']:switches.append({'frame':p['frame'],'role':k[0],'hand':k[1],'previous':old,'current':limb['pole'],'max_centerline_delta_m':d,'bend_delta_m':db})
   last[k]=(limb['pole'],cur,off)
cuts={6,24,43,64,89,113}
flags=[]
for f in range(1,len(a)-1):
 if f in cuts or f+1 in cuts:continue
 d0=np.abs(a[f]-a[f-1]).mean()/255;d1=np.abs(a[f+1]-a[f]).mean()/255;d02=np.abs(a[f+1]-a[f-1]).mean()/255
 if min(d0,d1)>.012 and d02<.6*min(d0,d1):flags.append({'frame':f,'delta_before':float(d0),'delta_after':float(d1),'delta_outer':float(d02)})
report.update({'temporal_proxy':{'pole_states':32,'pole_index_changes':len(switches),'pole_index_change_max_centerline_m':max((s['max_centerline_delta_m'] for s in switches),default=0),'max_bend_offset_delta_m':max(bend_delta,default=0),'max_centerline_delta_m':max(motion,default=0),'bend_over_10cm_count':sum(x>.10 for x in bend_delta),'exact_adjacent_duplicates':int(np.sum(delta==0)),'strong_ABA_pixel_flags':flags,'scope':'Pose bend continuity and noncut A-B-A pixel candidates; a pass is not a certificate of zero visual flicker.'},'pole_changes':switches,'comparison_V3':{'same_frames':157,'proxy_penetration_flags':71,'reach_flags':11,'foot_flags':9,'pole_switches':16,'max_switch_centerline_delta_m':.227}})
palms=[{'frame':p['frame'],'shot':p['key'],**h} for p in rows for h in p['collision']['handVisibility'] if h['required']]
hidden=[h for h in palms if h['visibility']<.6]
report.update({'hand_readability':{'required_palm_samples':len(palms),'visibility_below_60pct':len(hidden),'mean_visible_fraction':float(np.mean([h['visibility'] for h in palms])),'flags':hidden,'scope':'Five screen-projected palm points with ray tests against cart, parcel meshes and actor geometry. Deliberate noncritical occlusion is not a failure.'},'comparison_V4':{'frames':157,'proxy_penetration_flags':1,'reach_flags':0,'foot_flags':0,'max_centerline_delta_m':.2806223842420488,'max_bend_offset_delta_m':.12574651932919795}})
leg_last={};leg_delta=[];shoe_flags=[];planted_slips=[]
for p in rows:
 for actor in p['actors']:
  for tr in actor['legTracks']:
   k=(actor['role'],tr['foot']);off=np.array(tr['bendOffset']);pts=np.array(tr['points']);ft=actor['feet'][tr['foot']]
   if k in leg_last:
    prev,prev_pts,prev_ft=leg_last[k];leg_delta.append(float(np.linalg.norm(off-prev)))
    if ft['planted'] and prev_ft['planted']:
     move=float(np.linalg.norm(np.array(ft['actual'])-np.array(prev_ft['actual'])))
     if move>.012:planted_slips.append({'frame':p['frame'],'role':actor['role'],'foot':tr['foot'],'distance':move})
   leg_last[k]=(off,pts,ft)
  for x in actor['penetrations']:
   if x['part'].startswith('shoe-'):shoe_flags.append({'frame':p['frame'],'role':actor['role'],**x})
tile_flags=[]
for f in range(1,len(a)-1):
 if f in cuts or f+1 in cuts:continue
 for y in range(0,150,30):
  for x in range(0,96,24):
   b0,b1,b2=[im[y:y+30,x:x+24] for im in a[f-1:f+2]]
   d0=np.abs(b1-b0).mean()/255;d1=np.abs(b2-b1).mean()/255;d2=np.abs(b2-b0).mean()/255
   if min(d0,d1)>.035 and d2<.45*min(d0,d1):tile_flags.append({'frame':f,'tile':[x,y],'before':float(d0),'after':float(d1),'outer':float(d2)})
report['full_body']={'leg_max_bend_offset_delta_m':max(leg_delta,default=0),'leg_bend_over_10cm_count':sum(d>.10 for d in leg_delta),'shoe_proxy_penetration_flags':shoe_flags,'planted_foot_slip_flags':planted_slips,'local_ABA_tile_flags':tile_flags,'scope':'Leg and shoe proxies plus foot-anchor consistency and local pixel anomaly screen; not full mesh collision or certified flicker-free.'}
report['comparison_V5']={'frames':157,'proxy_penetration_flags':2,'reach_flags':0,'foot_flags':0,'hand_visibility_flags':0,'mean_visible_fraction':.9291338582677166,'strong_ABA_flags':0,'arm_bend_over_10cm_count':0}
report['hand_staging_gate_pass']=not hidden
report['proxy_gate_pass']=not(prop or head or hands_intersect or framing or reach or report['foot_flags'] or penetrations or planted_slips)
(out/'QA.json').write_text(json.dumps(report,indent=2));(out/'pose-frames.json').write_text(json.dumps(rows))
subprocess.run([ff,'-v','error','-y','-i',str(v),'-vf','fps=3,scale=144:256,tile=8x2','-frames:v','1',str(out/'contact-sheet.jpg')],check=True)
print(json.dumps({k:(len(val) if k.endswith('flags') or k.endswith('_frames') else val) for k,val in report.items()},indent=2),flush=True)
