"""Derive the original crane's rig shell, retaining geometry and materials.
Static cable/load block are replaced by frame-driven slings in the episode.
No external asset downloads."""
import json, struct, hashlib
from pathlib import Path
src=Path("public/models/canyon_crane.glb")
dst=Path("public/models/hybrid_arch_crane.glb")
raw=src.read_bytes()
magic,ver,size=struct.unpack_from("<4sII",raw,0)
assert magic==b"glTF" and ver==2 and size==len(raw)
n,kind=struct.unpack_from("<II",raw,12)
assert kind==0x4E4F534A
data=json.loads(raw[20:20+n])
remove={i for i,node in enumerate(data["nodes"]) if node.get("name") in ("CraneCable","CraneLoadBlock")}
assert len(remove)==2
for sc in data["scenes"]:
    sc["nodes"]=[i for i in sc.get("nodes",[]) if i not in remove]
for node in data["nodes"]:
    if "children" in node: node["children"]=[i for i in node["children"] if i not in remove]
payload=json.dumps(data,separators=(",",":")).encode("utf-8")
payload+=b" "*((-len(payload))%4)
tail=raw[20+n:]
body=struct.pack("<II",len(payload),kind)+payload+tail
dst.write_bytes(struct.pack("<4sII",magic,ver,12+len(body))+body)
print("Original sha256",hashlib.sha256(raw).hexdigest())
print("Derived sha256",hashlib.sha256(dst.read_bytes()).hexdigest())
print("Removed static crane cable and block nodes:",sorted(remove))
