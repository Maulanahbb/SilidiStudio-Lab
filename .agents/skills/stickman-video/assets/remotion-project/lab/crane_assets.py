"""Fetch explicit CC0 Poly Haven assets and record hashes. No silent material fallback."""
import urllib.request,json,hashlib,sys,time
from pathlib import Path
out=Path(sys.argv[1]);out.mkdir(parents=True,exist_ok=True)
def download(url):
    for i in range(3):
        try:
            req=urllib.request.Request(url,headers={"User-Agent":"MADEVERSE-educational-render-lab/1.0"})
            with urllib.request.urlopen(req,timeout=80) as r:return r.read()
        except Exception:
            if i==2:raise
            time.sleep(2**i)
def info(asset):return json.loads(download("https://api.polyhaven.com/files/"+asset))
records=[]
def get(asset,key,fmt,dst):
    item=info(asset)[key]["1k"]
    pick=next((item[k] for k in fmt if k in item),None)
    if pick is None:raise RuntimeError(str(item)[:800])
    url=pick["url"];assert url.startswith("https://")
    data=download(url);assert len(data)>10000
    if pick.get("md5"):assert hashlib.md5(data).hexdigest()==pick["md5"]
    if pick.get("size"):assert len(data)==pick["size"]
    (out/dst).write_bytes(data)
    records.append({"asset":asset,"type":key,"source":url,"license":"CC0","bytes":len(data),"sha256":hashlib.sha256(data).hexdigest(),"path":dst})
get("concrete","diff",["jpg"],"concrete-diff.jpg")
get("concrete","nor_gl",["jpg"],"concrete-normal.jpg")
get("concrete","rough",["jpg"],"concrete-rough.jpg")
get("industrial_sunset","hdri",["hdr"],"environment.hdr")
(out/"polyhaven-audit.json").write_text(json.dumps(records,indent=2))
print("PBR",json.dumps(records))
