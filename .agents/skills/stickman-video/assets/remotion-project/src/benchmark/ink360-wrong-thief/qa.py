from pathlib import Path
import json,subprocess,hashlib,statistics
import numpy as np,imageio_ffmpeg
out=Path('thief-render');rows=json.loads((out/'pose-frames.json').read_text());timeline=json.loads(Path('src/benchmark/ink360-wrong-thief/timeline.json').read_text())
assert len(rows)==timeline['frames']
contacts=[{'frame':p['frame'],'role':a['role'],**h} for p in rows for a in p['actors'] for h in a['contacts'] if h['distance']>.015]
feet=[{'frame':p['frame'],'role':a['role'],**h} for p in rows for a in p['actors'] for h in a['feet'] if h['distance']>.01]
penetrations=[{'frame':p['frame'],'role':a['role'],**h} for p in rows for a in p['actors'] for h in a['penetrations']]
framing=[{'frame':p['frame'],'shot':p['key']} for p in rows if any(abs(x)>.98 or abs(y)>.98 or z< -1 or z>1 for x,y,z in p['focal'])]
evidence=[{'frame':p['frame'],'shot':p['key'],'visible':p['evidence']} for p in rows if p['evidence'] is not None and p['evidence']<.6]
palms=[{'frame':p['frame'],'shot':p['key'],**h} for p in rows for h in p['palmVis'] if not h['visible']]
last={};bend=[];cuts={rows[i]['frame'] for i in range(1,len(rows)) if rows[i]['key']!=rows[i-1]['key']}
for p in rows:
 for a in p['actors']:
  for x in a['limbs']:
   key=(a['role'],x['hand']);now=np.array(x['bendOffset'])
   if key in last and p['frame']!=timeline['shots'][1]['startFrame']:
    d=float(np.linalg.norm(now-last[key]))
    if d>.10:bend.append({'frame':p['frame'],'role':key[0],'hand':key[1],'delta_m':d})
   last[key]=now
report={'frames':len(rows),'duration':len(rows)/30,'shots':list(dict.fromkeys(p['key'] for p in rows)),'cut_frames':sorted(cuts),'hand_reach_flags':contacts,'foot_reach_flags':feet,'penetration_proxy_flags':penetrations,'framing_flags':framing,'evidence_flags':evidence,'critical_palm_visibility_flags':palms,'bend_over_10cm_flags':bend,'artistic_approval':False,'scope':'V7 temporal IK with exact table/counter/rack and phone bounds, conservative limb/hand/shoe samples; no full mesh collision certificate. New episode remains a candidate.'}
(out/'Geometry-QA.json').write_text(json.dumps(report,indent=2))
print('GEOMETRY_QA',json.dumps({k:len(v) if isinstance(v,list) else v for k,v in report.items()}))
if not (out/'Wrong_Thief_Preview.mp4').exists():raise SystemExit(0)
vid=out/'Wrong_Thief_Preview.mp4';ff=imageio_ffmpeg.get_ffmpeg_exe();fp=str(next(Path('node_modules/@remotion').rglob('ffprobe')).resolve())
pr=json.loads(subprocess.check_output([fp,'-v','error','-count_frames','-show_streams','-show_format','-of','json',str(vid)],text=True));v=next(x for x in pr['streams'] if x['codec_type']=='video');a=next(x for x in pr['streams'] if x['codec_type']=='audio')
assert (v['width'],v['height'],v['r_frame_rate'],int(v['nb_read_frames']))==(432,768,'30/1',len(rows))
assert a['codec_name']=='aac'
subprocess.run([ff,'-v','error','-xerror','-i',str(vid),'-f','null','-'],check=True)
raw=subprocess.check_output([ff,'-v','error','-i',str(vid),'-vf','scale=96:170,format=gray','-fps_mode','passthrough','-f','rawvideo','-']);images=np.frombuffer(raw,np.uint8).reshape(-1,170,96).astype(np.float32);assert len(images)==len(rows)
delta=np.abs(np.diff(images,axis=0)).mean(axis=(1,2))/255
flash=[]
for i in range(1,len(images)-1):
 if i in cuts or i+1 in cuts:continue
 d0=np.abs(images[i]-images[i-1]).mean()/255;d1=np.abs(images[i+1]-images[i]).mean()/255;d2=np.abs(images[i+1]-images[i-1]).mean()/255
 if min(d0,d1)>.012 and d2<.6*min(d0,d1):flash.append(i)
report.update({'sha256':hashlib.sha256(vid.read_bytes()).hexdigest(),'width':432,'height':768,'fps':30,'full_decode':True,'exact_duplicates':int(np.sum(delta==0)),'low_change_fraction':float(np.mean(delta<.003)),'min_luma_std':float(images.std(axis=(1,2)).min()),'strong_noncut_ABA_flags':flash,'technical_decode_pass':True})
(out/'QA.json').write_text(json.dumps(report,indent=2))
subprocess.run([ff,'-v','error','-y','-i',str(vid),'-vf','fps=0.5,scale=144:256,tile=8x3','-frames:v','1',str(out/'contact-sheet.jpg')],check=True)
print('RENDER_QA',json.dumps({k:len(v) if isinstance(v,list) else v for k,v in report.items()}))
