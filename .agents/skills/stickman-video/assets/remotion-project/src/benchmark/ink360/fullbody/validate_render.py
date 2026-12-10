#!/usr/bin/env python3
"""Reject missing, unapproved, collision or corrupted motion frames after WebGL."""
import json,sys,re,pathlib,math
folder=pathlib.Path(sys.argv[1]);report=json.loads((folder/"motion-library-QA.json").read_text());plan=json.loads((folder/"fullbody-plan.json").read_text());refs={}
for s in (folder/"motion-rows.ndjson").read_text().splitlines():
 r=json.loads(s);refs[(r["id"],r["f"])]=r
expected=len(plan["clips"])*plan["framesPerClip"];rows={};errors=[]
for l in (folder/"render.log").read_text(errors="replace").splitlines():
 if "INK360_FULLBODY" not in l:continue
 try:
  z=re.sub(r"\x1b\[[0-9;]*m","",l.split("INK360_FULLBODY",1)[1]);r=json.JSONDecoder().raw_decode(z[z.index("{"):])[0];f=r["globalFrame"];r0=r["row"]
  if not isinstance(f,int) or not 0<=f<expected:raise ValueError("unexpected frame")
  c=plan["clips"][f//plan["framesPerClip"]]
  if r0["id"]!=c["id"] or r0["f"]!=f%plan["framesPerClip"]:raise ValueError("director identity")
  p=refs[(r0["id"],r0["f"])]
  if r0["collision"]["hits"] or r0["collision"]["maxPenetrationM"]>.0005:raise ValueError("mesh collision")
  if r0["collision"]["checkedPairs"]!=p["collision"]["checkedPairs"] or r0["collision"]["parts"]!=p["collision"]["parts"]:raise ValueError("collision coverage changed")
  for a,b in zip(r0["joints"],p["joints"]):
   for k in ("shoulder","elbow","wrist","hip","knee","ankle"):
    if math.dist(a[k],b[k])>1e-6:raise ValueError("pose differs from preflight")
  if f in rows and rows[f]!=r0:raise ValueError("non-deterministic frame")
  rows[f]=r0
 except Exception as e:errors.append(str(e))
missing=sorted(set(range(expected))-rows.keys())
if missing:errors.append(f"missing {len(missing)} frames")
summary={"status":"fail" if errors else "pass","expectedFrames":expected,"observedFrames":len(rows),"missingFrames":missing,"errors":errors,"scope":"Actual native rendered pose equals preflight; no prop interaction or human artistic approval."}
(folder/"render-QA.json").write_text(json.dumps(summary,indent=2));print(json.dumps(summary,indent=2))
raise SystemExit(bool(errors))
