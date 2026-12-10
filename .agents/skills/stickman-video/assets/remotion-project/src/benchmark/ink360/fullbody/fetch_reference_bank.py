#!/usr/bin/env python3
"""Download only selected pinned reference motions. Verify Git blob hashes."""
import concurrent.futures,hashlib,json,pathlib,re,sys,time,urllib.request
catalog=json.loads(pathlib.Path(sys.argv[1]).read_text())
out=pathlib.Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
raw=out/"raw";raw.mkdir(exist_ok=True)
base="https://raw.githubusercontent.com/una-dinosauria/cmu-mocap/"+catalog["source"]["commit"]+"/"
entries={e["id"]:e for e in catalog["entries"]}
ids=sys.argv[3:] or catalog["firstBatch"]
def fetch(i):
    e=entries[i];url=base+e["path"];p=raw/(i+".bvh")
    for attempt in range(3):
        try:
            with urllib.request.urlopen(urllib.request.Request(url,headers={"User-Agent":"SilidiStudio-MotionReference/1.0"}),timeout=40) as r: b=r.read()
            assert len(b)==e["bytes"], "byte count"
            assert hashlib.sha1(b"blob "+str(len(b)).encode()+b"\0"+b).hexdigest()==e["gitBlobSha1"],"Git blob hash"
            s=b.decode("ascii");h,m=s.split("MOTION",1)
            n=int(re.search(r"Frames:\s*(\d+)",m).group(1));dt=float(re.search(r"Frame Time:\s*([0-9.eE+-]+)",m).group(1))
            lines=[l for l in m.splitlines()[3:] if l.strip()]
            # Parse the source motion rows; exclude the synthetic calibration frame downstream.
            if len(lines)!=n:
                lines=[l for l in m.splitlines() if l.strip() and re.match(r"^\s*[+-]?(?:\d|\.)",l)]
            channels=sum(int(x) for x in re.findall(r"CHANNELS\s+(\d+)",h))
            assert len(lines)==n and n>2 and channels>30 and 0<dt<.1, "BVH frame/channel metadata"
            assert all(len(l.split())==channels for l in lines),"BVH channel coverage"
            p.write_bytes(b)
            return {**e,"url":url,"sha256":hashlib.sha256(b).hexdigest(),"frames":n,"frameTime":dt,"motionDurationSeconds":(n-2)*dt,"verified":True}
        except Exception as ex:
            if attempt==2:return {**e,"url":url,"verified":False,"error":str(ex)}
            time.sleep(1+attempt)
with concurrent.futures.ThreadPoolExecutor(max_workers=6) as pool: rows=list(pool.map(fetch,ids))
report={"source":catalog["source"],"requested":len(ids),"verified":sum(x["verified"] for x in rows),"assets":rows}
(out/"reference-manifest.json").write_text(json.dumps(report,indent=2))
print("REFERENCE_BANK",json.dumps({k:report[k] for k in ("requested","verified")}),flush=True)
for r in rows:
    if not r["verified"]:print("REFERENCE_ERROR",r["id"],r["error"])
if report["verified"]!=report["requested"]:raise SystemExit(1)
