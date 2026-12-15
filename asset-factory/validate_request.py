import json, re, subprocess, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
def read(p): return json.loads((ROOT/p).read_text())
def require(c,m):
    if not c: raise ValueError(m)
def validate():
    r=read("asset-factory/request.json")
    require(r["schema_version"]==1 and r["approval"]=="candidate_only","schema/approval")
    require(re.fullmatch(r"[a-z0-9][a-z0-9-]{0,63}",r["asset_id"]) and re.fullmatch(r"v[0-9]{3}",r["version"]),"unsafe id/version")
    require(re.fullmatch(r"AF-[A-Za-z0-9-]{1,80}",r["request_id"]),"request id")
    require(type(r["persist_candidate"]) is bool,"persist flag")
    require(r["template"]=="radial_gate" and r["asset_id"]=="radial-gate","unsupported template/id")
    require(re.fullmatch(r"[a-f0-9]{40}",r["knowledge_commit"]),"knowledge SHA")
    subprocess.run(["git","merge-base","--is-ancestor",r["knowledge_commit"],"HEAD"],cwd=ROOT,check=True,stdin=subprocess.DEVNULL)
    assets=read("research/radar/assets.json")["assets"]; ideas=read("research/radar/ideas.json")["ideas"]; refs=read("research/sync/references.json")["references"]
    ai={x["id"]:x for x in assets}; ii={x["id"]:x for x in ideas}; ri={x["id"] for x in refs}
    require(len(ai)==len(assets) and len(ii)==len(ideas) and len(ri)==len(refs),"duplicate catalog ids")
    for k,x in ai.items():
        for i in x["used_by"]: require(i in ii and k in ii[i]["asset_ids"],"broken reverse link")
    for k,x in ii.items():
        for a in x["asset_ids"]: require(a in ai and k in ai[a]["used_by"],"broken forward link")
    require(r["idea_ids"] and len(set(r["idea_ids"]))==len(r["idea_ids"]) and set(r["idea_ids"])<=set(ai[r["asset_id"]]["used_by"]),"idea linkage")
    require(set(r["reference_ids"])<=ri,"unknown reference")
    require(r["sources"] and all(s["url"].startswith("https://") and s["date"] and s["checked"] and s["scope"] for s in r["sources"]),"source provenance")
    p=r["parameters"]
    require(set(p)=={"width","radius","pivot_height","open_degrees"},"unexpected parameters")
    require(all(type(v) in (int,float) for v in p.values()),"numeric parameters")
    require(4<=p["width"]<=7 and 3.5<=p["radius"]<=4.5 and 0.8*p["radius"]<=p["pivot_height"]<=0.95*p["radius"] and 20<=p["open_degrees"]<=40,"out of bounds")
    return r
if __name__=="__main__":
    r=validate()
    print(json.dumps({"validated_request":r["request_id"],"asset":r["asset_id"],"version":r["version"]}))
