#!/usr/bin/env python3
"""Fail if native WebGL pose/frames/camera differ from the screened candidate."""
import json, math, pathlib, re, sys
p=pathlib.Path(sys.argv[1]);motion=sys.argv[2] if len(sys.argv)>2 else 'walk'
if motion not in ('walk','squat','bend','gesture','head','blink','expression','gaze','turn','jump'):raise ValueError('unknown motion')
pre=json.loads((p/(motion+'-QA.json')).read_text())
refs={r['f']:r for r in map(json.loads,(p/(motion+'-rows.ndjson')).read_text().splitlines())}
expected=2*pre['frames'];rows={};errors=[];camera={};tag={'walk':'INK360_WALK3A ','squat':'INK360_SQUAT3B ','bend':'INK360_BEND3B ','gesture':'INK360_GESTURE3C ','head':'INK360_HEAD3D ','blink':'INK360_BLINK3D ','expression':'INK360_EXPRESSION3D ','gaze':'INK360_GAZE3D ','turn':'INK360_TURN3E ','jump':'INK360_JUMP3E '}[motion]
landmarks=4 if motion=='walk' else 11 if motion in ('head','blink','expression','gaze') else 10 if motion in ('gesture','turn','jump') else 8
def foreground_good(a):
 if not isinstance(a,dict) or a.get('checked')!=5 or a.get('covered')!=5 or a.get('lowerRows')!=48:return False
 y=a.get('nearMinY');s=a.get('skyFraction')
 return type(y) in (float,int) and math.isfinite(y) and y>.02 and type(s) in (float,int) and math.isfinite(s) and 0<=s<=.01
good={'checked':5,'covered':5,'lowerRows':48,'nearMinY':.4773,'skyFraction':0}
# Explicit negative controls for the R5 failure, missing evidence and raster leak.
negative={'missing':not foreground_good(None),'belowGround':not foreground_good(dict(good,nearMinY=-.6471)),'rayMiss':not foreground_good(dict(good,covered=4)),'skyStrip':not foreground_good(dict(good,skyFraction=1.0))}
if not foreground_good(good) or not all(negative.values()):errors.append('Foreground gate self-test failed')
# R10 fixed-review pavement readability. Decoded R9 reference lit means:
# side 63.68, 3/4 59.50, shadow-to-lit ratios .2794/.2889 (8-bit luma).
# Conservative lit tolerance accounts for raw-versus-H264 differences.
def light_good(a,view):
 if not isinstance(a,dict) or view not in (0,1):return False
 shadow,lit,ratio=(a.get(k) for k in ('shadow','lit','ratio'))
 if any(type(v) not in (int,float) or not math.isfinite(v) for v in (shadow,lit,ratio)):return False
 low,high=(56,71) if view==0 else (52,67)
 if not (low<=lit<=high and 0<=shadow<=255 and .55<=ratio<=.95 and abs(ratio-shadow/lit)<1e-8):return False
 for key in ('shadowSamples','litSamples'):
  n=a.get(key)
  if type(n) is not int or n<6500:return False
 return True
light_positive={'shadow':44,'lit':64,'ratio':44/64,'shadowSamples':10368,'litSamples':10368}
light_negative={'missing':not light_good(None,0),'R9Harsh':not light_good(dict(light_positive,shadow=17.79,lit=63.68,ratio=17.79/63.68),0),'flat':not light_good(dict(light_positive,shadow=64,ratio=1),0),'overexposed':not light_good(dict(light_positive,lit=150,shadow=100,ratio=100/150),0),'badRatio':not light_good(dict(light_positive,ratio=.8),0),'missingPixels':not light_good(dict(light_positive,shadowSamples=0),0)}
if not light_good(light_positive,0) or not all(light_negative.values()):errors.append('Lighting gate self-test failed')
if pre['status']!='technical-pass':errors.append('Preflight failed')
for l in (p/'render.log').read_text(errors='replace').splitlines():
 if tag not in l:continue
 try:
  raw=re.sub(r'\x1b\[[0-9;]*m','',l.split(tag,1)[1]);r=json.JSONDecoder().raw_decode(raw[raw.index('{'):])[0];g=r['globalFrame'];view=g//pre['frames'];f=g%pre['frames'];a=r['row'];b=refs[f]
  if not isinstance(g,int) or not 0<=g<expected or a['f']!=f or r['view']!=view:raise ValueError('frame/view identity')
  if r.get('visibility')!={'checked':landmarks,'occluded':0,'outside':0}:raise ValueError('missing or failing camera visibility audit')
  if not foreground_good(r.get('foreground')):raise ValueError('missing or failing foreground coverage/raster audit')
  if not light_good(r.get('lighting'),view):raise ValueError('missing or failing pavement lighting audit')
  if a['collision']['hits'] or a['collision']['maxPenetrationM']>.0005:raise ValueError('collision')
  if a['collision']['parts']!=b['collision']['parts'] or a['collision']['checkedPairs']!=b['collision']['checkedPairs']:raise ValueError('collision coverage')
  for key in ('hipWorld','headWorld'):
   if math.dist(a[key],b[key])>1e-6:raise ValueError('pose '+key)
  if motion in ('head','blink','expression','gaze'):
   for key,n in [('headQuaternion',4),('headForward',3)]:
    x,y=a[key],b[key]
    if len(x)!=n or len(y)!=n or not all(math.isfinite(t) for t in x+y) or math.dist(x,y)>1e-6:raise ValueError('head pose '+key)
  if motion=='jump':
   x,y=a['rootWorld'],b['rootWorld']
   if len(x)!=3 or len(y)!=3 or not all(math.isfinite(t) for t in x+y) or math.dist(x,y)>1e-7 or a.get('flight')!=b.get('flight'):raise ValueError('jump root or contact state')
  if motion=='turn':
   for key,n in [('rootWorld',3),('footYaw',2)]:
    x,y=a[key],b[key]
    if len(x)!=n or len(y)!=n or not all(math.isfinite(t) for t in x+y) or math.dist(x,y)>1e-7:raise ValueError('turn orientation '+key)
   if type(a.get('rootYaw')) not in (float,int) or not math.isfinite(a['rootYaw']) or abs(a['rootYaw']-b['rootYaw'])>1e-7:raise ValueError('root yaw')
  if motion=='blink':
   if not isinstance(a.get('blink'),(int,float)) or not math.isfinite(a['blink']) or abs(a['blink']-b['blink'])>1e-8:raise ValueError('blink scalar')
   ink=r.get('eyeInk')
   if not isinstance(ink,list) or len(ink)!=2 or any(type(n) is not int or not 0<n<=9016 for n in ink):raise ValueError('missing actual eye texture evidence')
  if motion=='expression':
   if not isinstance(a.get('shock'),(int,float)) or not math.isfinite(a['shock']) or abs(a['shock']-b['shock'])>1e-8:raise ValueError('shock scalar')
   ink=r.get('expressionInk')
   if not isinstance(ink,list) or len(ink)!=3 or any(type(n) is not int or not 0<=n<=4294967295 for n in ink):raise ValueError('missing actual expression texture evidence')
  if motion=='gaze':
   if type(a.get('glance')) not in (float,int) or not math.isfinite(a['glance']) or abs(a['glance']-b['glance'])>1e-8 or a.get('shock')!=b.get('shock'):raise ValueError('gaze scalar')
   ink=r.get('gazeInk')
   if not isinstance(ink,list) or len(ink)!=2 or any(not isinstance(q,list) or len(q)!=2 or type(q[0]) not in (float,int) or not math.isfinite(q[0]) or abs(q[0])>30 or type(q[1]) is not int or not 0<q[1]<=3180 for q in ink):raise ValueError('missing pupil centroid')
  for i in range(2):
   if a['feet'][i]['mode']!=b['feet'][i]['mode'] or abs(a['feet'][i]['pitch']-b['feet'][i]['pitch'])>1e-8 or a['feet'][i]['planted']!=b['feet'][i]['planted'] or math.dist(a['footWorld'][i],b['footWorld'][i])>1e-6:raise ValueError('foot anchor')
   for k in ('hip','knee','ankle','shoulder','elbow','wrist'):
    if math.dist(a['joints'][i][k],b['joints'][i][k])>1e-6:raise ValueError('joint pose '+k)
  if g in rows and rows[g]!=r:raise ValueError('nondeterministic frame')
  if view in camera and camera[view]!=r['camera']:raise ValueError('camera moves during static review')
  camera[view]=r['camera'];rows[g]=r
 except Exception as e:errors.append(str(e))
missing=sorted(set(range(expected))-rows.keys())
if missing:errors.append(f'missing {len(missing)} frames')
eye_report={}
if motion=='blink' and not missing:
 def eye_good(seq):
  if len(seq)!=144 or any(not isinstance(a,list) or len(a)!=2 or any(type(n) is not int or n<=0 for n in a) for a in seq):return False
  return all(seq[60][i]<=.85*seq[53][i] and seq[61][i]==seq[60][i] and seq[70][i]==seq[53][i] and all(seq[f][i]<=seq[53][i]+20 for f in range(54,68)) for i in range(2))
 seqs=[[rows[v*144+f]['eyeInk'] for f in range(144)] for v in range(2)]
 eye_controls={'frozen':not eye_good([seqs[0][0]]*144),'missing':not eye_good(seqs[0][:-1]),'oneEyeFrozen':not eye_good([[seqs[0][0][0],a[1]] for a in seqs[0]])}
 eye_report={'open':seqs[0][53],'closed':seqs[0][60],'reopened':seqs[0][70],'sameBothViews':seqs[0]==seqs[1],'negativeControls':eye_controls}
 if not all(eye_good(s) for s in seqs) or seqs[0]!=seqs[1] or not all(eye_controls.values()):errors.append('actual eye texture closure/recovery gate')
expression_report={}
if motion=='expression' and not missing:
 def expression_good(seq):
  if len(seq)!=144 or any(not isinstance(a,list) or len(a)!=3 or any(type(n) is not int or not 0<=n<=4294967295 for n in a) for a in seq):return False
  return all(seq[60][j]!=seq[41][j] and seq[100][j]==seq[41][j] for j in range(3)) and all(x==seq[60] for x in seq[60:79]) and all(x==seq[41] for x in seq[:43]+seq[96:])
 seqs=[[rows[v*144+f]['expressionInk'] for f in range(144)] for v in range(2)]
 s=seqs[0];controls={'frozen':not expression_good([s[0]]*144),'missing':not expression_good(s[:-1]),'mouthFrozen':not expression_good([a[:2]+[s[0][2]] for a in s]),'eyeFrozen':not expression_good([[s[0][0]]+a[1:] for a in s])}
 expression_report={'neutral':s[41],'surprise':s[60],'recovered':s[100],'sameBothViews':seqs[0]==seqs[1],'negativeControls':controls}
 if not all(expression_good(s) for s in seqs) or seqs[0]!=seqs[1] or not all(controls.values()):errors.append('actual expression texture transition/recovery gate')
gaze_report={}
if motion=='gaze' and not missing:
 def gaze_good(seq):
  if len(seq)!=144 or any(not isinstance(q,list) or len(q)!=2 for q in seq):return False
  for i in range(2):
   x0,n0=seq[0][i]
   if not 100<=n0<=2000:return False
   for f in range(144):
    x,n=seq[f][i];want=10*refs[f]['glance']
    if abs((x-x0)-want)>.8 or abs(n-n0)>.12*n0:return False
   if not (seq[38][i][0]<x0-11 and seq[80][i][0]>x0+11 and seq[113][i]==seq[0][i]):return False
  return True
 seqs=[[rows[v*144+f]['gazeInk'] for f in range(144)] for v in range(2)]
 s=seqs[0];controls={'frozen':not gaze_good([s[0]]*144),'missing':not gaze_good(s[:-1]),'oneEyeFrozen':not gaze_good([[s[0][0],a[1]] for a in s]),'reversed':not gaze_good([[[-x,n] for x,n in a] for a in s])}
 gaze_report={'neutral':s[0],'left':s[38],'right':s[80],'recovered':s[113],'sameBothViews':seqs[0]==seqs[1],'negativeControls':controls}
 if not all(gaze_good(s) for s in seqs) or seqs[0]!=seqs[1] or not all(controls.values()):errors.append('actual signed pupil motion/recovery gate')
report={'status':'fail' if errors else 'pass','expectedFrames':expected,'observedFrames':len(rows),'missingFrames':missing,'errors':errors[:50],**({'eyeTextureQA':eye_report} if motion=='blink' else {}),**({'expressionTextureQA':expression_report} if motion=='expression' else {}),**({'gazeTextureQA':gaze_report} if motion=='gaze' else {}),'foregroundNegativeControls':negative,'lightingNegativeControls':light_negative,'lightingByView':{str(v):{'frames':sum(r['view']==v for r in rows.values()),'minRatio':min((r['lighting']['ratio'] for r in rows.values() if r['view']==v),default=None),'maxRatio':max((r['lighting']['ratio'] for r in rows.values() if r['view']==v),default=None)} for v in (0,1)},'maxForegroundSkyFraction':max((r['foreground']['skyFraction'] for r in rows.values()),default=None),'minForegroundNearY':min((r['foreground']['nearMinY'] for r in rows.values()),default=None),'scope':f'Two static unobstructed camera views of same preflight-screened {motion} pose; {landmarks} projected landmarks checked for world occlusion, five foreground coverage rays and bottom 48 native raster rows and two static pavement luma patches checked each frame; ground and self collision, no prop contact, validated dynamic balance, or artistic approval.'}
(p/'render-QA.json').write_text(json.dumps(report,indent=2)+'\n');print(json.dumps(report,indent=2));sys.exit(bool(errors))
