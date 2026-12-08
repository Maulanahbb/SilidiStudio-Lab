"""Fetch two explicitly named CC0 material assets via Poly Haven's public API."""
from pathlib import Path
import json,hashlib,urllib.request,sys
out=Path(sys.argv[1]);out.mkdir(parents=True,exist_ok=True)
headers={"User-Agent":"SilidiStudio-IndependentInk360/0.1"}
def fetch(url):
    req=urllib.request.Request(url,headers=headers)
    with urllib.request.urlopen(req,timeout=90) as r:return r.read()
report=[]
for aid in ("brick_pavement","brick_wall_001"):
    data=json.loads(fetch("https://api.polyhaven.com/files/"+aid))
    for kind in ("diff","nor_gl","rough"):
        options=data[kind]["2k"]
        ext=next((k for k in ("jpg","png") if k in options),None)
        if ext is None:raise ValueError((aid,kind,list(options)))
        entry=options[ext];raw=fetch(entry["url"])
        assert hashlib.md5(raw).hexdigest()==entry["md5"], (aid,kind,"checksum mismatch")
        name=aid+"_"+kind+"."+ext
        (out/name).write_bytes(raw)
        report.append({"asset":aid,"type":kind,"file":name,"url":entry["url"],"md5":entry["md5"],"sha256":hashlib.sha256(raw).hexdigest(),"license":"CC0","source":"https://polyhaven.com/a/"+aid})
        print("ASSET_OK",name,len(raw),flush=True)
(out/"manifest.json").write_text(json.dumps(report,indent=2))
