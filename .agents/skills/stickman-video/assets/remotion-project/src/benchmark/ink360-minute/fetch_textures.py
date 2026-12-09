"""Retrieve exact CC0 maps without assuming the API's tree layout."""
from pathlib import Path
import json,hashlib,urllib.request,urllib.parse,sys,re
out=Path(sys.argv[1]);out.mkdir(parents=True,exist_ok=True)
headers={"User-Agent":"SilidiStudio-IndependentInk360/0.2"}
def fetch(url):
    req=urllib.request.Request(url,headers=headers)
    with urllib.request.urlopen(req,timeout=90) as r:return r.read()
def leaves(obj,path=()):
    if isinstance(obj,dict):
        if "url" in obj and "md5" in obj:
            yield path,obj
        else:
            for k,v in obj.items():yield from leaves(v,path+(str(k),))
    elif isinstance(obj,list):
        for k,v in enumerate(obj):yield from leaves(v,path+(str(k),))
def choose(data,aid,kind):
    candidates=[]
    aliases={"diff":("diff","diffuse","albedo","basecolor","base_color"),"nor_gl":("nor_gl","normal_gl","normalgl"),"rough":("rough","roughness")}[kind]
    for path,entry in leaves(data):
        u=urllib.parse.urlparse(entry["url"])
        name=urllib.parse.unquote(u.path.rsplit("/",1)[-1]).lower()
        ext=Path(name).suffix.lstrip(".")
        if ext not in ("jpg","jpeg","png"):continue
        if not name.startswith(aid.lower()+"_"):continue
        suffix=name[len(aid)+1:].rsplit(".",1)[0]
        parts=[k.lower().replace(" ","_").replace("(","").replace(")","") for k in path]
        res=bool(re.search(r"(?:^|_)2k(?:_|$)",suffix) or any(k in ("2k","2048") for k in parts))
        exact=any(re.search(r"(?:^|_)"+re.escape(a)+r"(?:_|$)",suffix) for a in aliases)
        # Reject packed roughness or DX maps even if nested under a matching key.
        if not res or not exact:continue
        if kind=="nor_gl" and "nor_dx" in suffix:continue
        if kind=="rough" and "arm" in suffix:continue
        candidates.append((0 if ext=="jpg" else 1,len(path),name,entry))
    if not candidates:
        raise ValueError(f"No verified {aid}/{kind}/2k image; root={list(data) if isinstance(data,dict) else type(data)}; sample={[(p,e.get('url')) for p,e in list(leaves(data))[:12]]}")
    return sorted(candidates,key=lambda a:a[:3])[0][3]
# Cover both direct and wrapped API layouts before doing network operations.
for wrapped in (False,True):
    fake={"Diffuse":{"2k":{"jpg":{"url":"https://example.invalid/demo_diff_2k.jpg","md5":"x"}}}}
    if wrapped:fake={"message":"OK","data":fake}
    assert choose(fake,"demo","diff")["md5"]=="x"
report=[]
for aid in ("brick_pavement","brick_wall_001"):
    data=json.loads(fetch("https://api.polyhaven.com/files/"+aid))
    (out/(aid+"-api.json")).write_text(json.dumps(data,indent=2))
    print("API_SCHEMA",aid,list(data),flush=True)
    for kind in ("diff","nor_gl","rough"):
        entry=choose(data,aid,kind)
        raw=fetch(entry["url"])
        actual=hashlib.md5(raw).hexdigest()
        if actual.lower()!=str(entry["md5"]).lower():raise ValueError((aid,kind,"checksum mismatch",actual))
        if entry.get("size") is not None and len(raw)!=int(entry["size"]):raise ValueError((aid,kind,"size mismatch"))
        ext=Path(urllib.parse.urlparse(entry["url"]).path).suffix.lower().lstrip(".")
        name=aid+"_"+kind+"."+ext
        (out/name).write_bytes(raw)
        report.append({"asset":aid,"type":kind,"file":name,"url":entry["url"],"md5":actual,"sha256":hashlib.sha256(raw).hexdigest(),"license":"CC0","source":"https://polyhaven.com/a/"+aid})
        print("ASSET_OK",name,len(raw),flush=True)
(out/"manifest.json").write_text(json.dumps(report,indent=2))

