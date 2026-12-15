"""Validate real output, not just generator exit. No editorial/temporal PASS claim."""
import json, struct, math, subprocess, hashlib, sys
from pathlib import Path
p=Path(sys.argv[1]); data=(p/"model.glb").read_bytes()
magic,version,length=struct.unpack_from("<4sII",data); assert (magic,version,length)==(b"glTF",2,len(data)) and 10000<len(data)<8000000
n,kind=struct.unpack_from("<I4s",data,12); assert kind==b"JSON"; glb=json.loads(data[20:20+n]); names={x.get("name"):i for i,x in enumerate(glb["nodes"])}
a=json.loads((p/"anchors.json").read_text())["anchors"]; rig=json.loads((p/"rig.json").read_text()); g=json.loads((p/"geometry-qa.json").read_text())
assert g["blender_glb_reimport_pass"] and g["anchor_parents_verified"] and g["fixed_pivot_pass"] and not g["invalid_meshes"] and g["lift_m"]>.7
assert rig["node"] in names and "Gate_curved_skin" in names
for anchor in a.values():
    assert names[anchor["node"]] in glb["nodes"][names[anchor["parent"]]]["children"]
assert names["Gate_curved_skin"] in glb["nodes"][names[rig["node"]]]["children"]
assert all(all(math.isfinite(v) for v in x.get("min",[])+x.get("max",[])) for x in glb["accessors"])
def run(c): return subprocess.run(c,check=True,stdin=subprocess.DEVNULL,stdout=subprocess.PIPE).stdout
v=p/"preview.mp4"; probe=json.loads(run(["ffprobe","-v","error","-select_streams","v:0","-count_frames","-show_streams","-of","json",str(v)]))["streams"][0]
assert (probe["width"],probe["height"],probe["r_frame_rate"],int(probe["nb_read_frames"]))==(360,640,"60/1",72)
run(["ffmpeg","-nostdin","-v","error","-xerror","-i",str(v),"-f","null","-"])
for name in ("preview-closed.png","preview-open.png"):
    b=(p/name).read_bytes(); assert b[:8]==b"\x89PNG\r\n\x1a\n" and struct.unpack_from(">II",b,16)==(540,960) and len(b)>10000
def sha(f): return hashlib.sha256(f.read_bytes()).hexdigest()
qa={"status":"technical_candidate_pass","asset_id":"radial-gate","glb_sha256":sha(p/"model.glb"),"preview_sha256":sha(v),"geometry":g,"preview":{"width":360,"height":640,"fps":60,"decoded_frames":72,"silent":True,"full_video_decode":True},"glb_node_count":len(glb["nodes"]),"glb_bytes":len(data),"editorial_review":"pending","threejs_adapter_review":"pending","temporal_review":"pending","limitations":"No structural, collision, water/actuator or engineering safety validation."}
(p/"qa.json").write_text(json.dumps(qa,indent=2)+"\n")
durable=["model.glb","source.blend","request.json","metadata.json","rig.json","anchors.json","materials.json","geometry-qa.json","qa.json"]
(p/"SHA256SUMS").write_text("".join(sha(p/x)+"  "+x+"\n" for x in durable))
print(json.dumps(qa,indent=2))
