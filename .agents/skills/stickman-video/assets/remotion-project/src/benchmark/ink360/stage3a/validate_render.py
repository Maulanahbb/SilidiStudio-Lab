#!/usr/bin/env python3
"""Fail if native WebGL pose/frames/camera differ from the screened candidate."""
import json, math, pathlib, re, sys
p=pathlib.Path(sys.argv[1]);pre=json.loads((p/'walk-QA.json').read_text())
refs={r['f']:r for r in map(json.loads,(p/'walk-rows.ndjson').read_text().splitlines())}
expected=2*pre['frames'];rows={};errors=[];camera={};tag='INK360_WALK3A '
def foreground_good(a):
 if not isinstance(a,dict) or a.get('checked')!=5 or a.get('covered')!=5 or a.get('lowerRows')!=48:return False
 y=a.get('nearMinY');s=a.get('skyFraction')
 return type(y) in (float,int) and math.isfinite(y) and y>.02 and type(s) in (float,int) and math.isfinite(s) and 0<=s<=.01
good={'checked':5,'covered':5,'lowerRows':48,'nearMinY':.4773,'skyFraction':0}
# Explicit negative controls for the R5 failure, missing evidence and raster leak.
negative={'missing':not foreground_good(None),'belowGround':not foreground_good(dict(good,nearMinY=-.6471)),'rayMiss':not foreground_good(dict(good,covered=4)),'skyStrip':not foreground_good(dict(good,skyFraction=1.0))}
if not foreground_good(good) or not all(negative.values()):errors.append('Foreground gate self-test failed')
if pre['status']!='technical-pass':errors.append('Preflight failed')
for l in (p/'render.log').read_text(errors='replace').splitlines():
 if tag not in l:continue
 try:
  raw=re.sub(r'\x1b\[[0-9;]*m','',l.split(tag,1)[1]);r=json.JSONDecoder().raw_decode(raw[raw.index('{'):])[0];g=r['globalFrame'];view=g//pre['frames'];f=g%pre['frames'];a=r['row'];b=refs[f]
  if not isinstance(g,int) or not 0<=g<expected or a['f']!=f or r['view']!=view:raise ValueError('frame/view identity')
  if r.get('visibility')!={'checked':4,'occluded':0,'outside':0}:raise ValueError('missing or failing camera visibility audit')
  if not foreground_good(r.get('foreground')):raise ValueError('missing or failing foreground coverage/raster audit')
  if a['collision']['hits'] or a['collision']['maxPenetrationM']>.0005:raise ValueError('collision')
  if a['collision']['parts']!=b['collision']['parts'] or a['collision']['checkedPairs']!=b['collision']['checkedPairs']:raise ValueError('collision coverage')
  for key in ('hipWorld','headWorld'):
   if math.dist(a[key],b[key])>1e-6:raise ValueError('pose '+key)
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
report={'status':'fail' if errors else 'pass','expectedFrames':expected,'observedFrames':len(rows),'missingFrames':missing,'errors':errors[:50],'foregroundNegativeControls':negative,'maxForegroundSkyFraction':max((r['foreground']['skyFraction'] for r in rows.values()),default=None),'minForegroundNearY':min((r['foreground']['nearMinY'] for r in rows.values()),default=None),'scope':'Two static unobstructed camera views of same preflight-screened pose; four projected landmarks checked for world occlusion, five foreground coverage rays and bottom 48 native raster rows checked each frame; ground and self collision plus sagittal stance roll, no prop contact, dynamic balance, or artistic approval.'}
(p/'render-QA.json').write_text(json.dumps(report,indent=2)+'\n');print(json.dumps(report,indent=2));sys.exit(bool(errors))
