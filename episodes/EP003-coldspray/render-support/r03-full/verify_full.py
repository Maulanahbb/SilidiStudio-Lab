"""Pin the exact successful R03 proof source and measured input before full render."""
import json,hashlib,subprocess
from pathlib import Path
root=Path.cwd();p=root/'ep003-input'
lock=json.loads((root/'episodes/EP003-coldspray/render-support/r03-full/source-lock.json').read_text())
for f in lock['files']:
    got=subprocess.check_output(['git','rev-parse','HEAD:'+f['path']],text=True).strip()
    assert got==f['sha'],f['path']
hashes={'props.json':'86d25da7116558750297c800d11a49698a0df6525088236606a9771296b3afd2','timeline.json':'dda49a31905f2d6dc41aaed6cc6385b94d4c6523ea5bc0b396a5748ac37e8e75','full-matrix.json':'b739276a1656a6e4b7ca8192981e34759fdddb1082db91252fcafe164d07e194','voice-mix.m4a':'5c6e554b12dbbc7d089229292634596028164f6af9a8330b1b32082eda17d57f','flange.glb':'fda6125c4f3fba421003ff27f5ab397f4e7eba92b8bb374a30f371981ef8a811'}
for n,h in hashes.items():assert hashlib.sha256((p/n).read_bytes()).hexdigest()==h,n
props=json.loads((p/'props.json').read_text());rows=json.loads((p/'full-matrix.json').read_text())['include']
assert len(rows)==32 and len(props['shotFrames'])==16 and sum(props['shotFrames'])==3828
pos=0;ends=[0]
for n in props['shotFrames']:ends.append(ends[-1]+n)
for r in rows:
    shot=int(r['shot'][1:])-1
    assert r['start']==pos and 24<=r['count']<=160 and ends[shot]<=pos<pos+r['count']<=ends[shot+1],r
    pos+=r['count']
assert pos==3828 and len({r['id'] for r in rows})==32
assert (p/'audio-packets.sha256').read_text().strip()=='SHA256=d2c04f72408065e515765d47059dfff1385ed87c03a1c818761d831151b8bb6d'
print('PASS',len(lock['files']),'proof source blobs; 32 chunks / 3828 frames; original measured voice and GLB')
