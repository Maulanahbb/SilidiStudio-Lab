"""Verify original proof source, inputs and exact shot-local matrix."""
import json,hashlib,subprocess
from pathlib import Path
root=Path.cwd();p=root/'ep005-input'
lock=json.loads((root/'episodes/EP005-palm/render-support/r02-full/source-lock.json').read_text())
for f in lock['files']:
    assert subprocess.check_output(['git','rev-parse','HEAD:'+f['path']],text=True).strip()==f['sha'],f['path']
for n,h in lock['input_hashes'].items():
    assert hashlib.sha256((p/n).read_bytes()).hexdigest()==h,n
for n in ['voice.sha256','assets.sha256']:
    for line in (p/n).read_text().splitlines():
        h,name=line.split('  ',1)
        assert Path(name).name==name and hashlib.sha256((p/name).read_bytes()).hexdigest()==h,name
props=json.loads((p/'props.json').read_text());rows=json.loads((p/'full-matrix.json').read_text())['include']
assert len(rows)==28 and len(props['shotFrames'])==12 and sum(props['shotFrames'])==3486
pos=0;ends=[0]
for n in props['shotFrames']:ends.append(ends[-1]+n)
for r in rows:
    shot=int(r['shot'])
    assert r['start']==pos and 24<=r['count']<=160 and ends[shot]<=pos<pos+r['count']<=ends[shot+1],r
    pos+=r['count']
assert pos==3486 and len({r['id'] for r in rows})==28
assert (p/'audio-packets.sha256').read_text().strip()=='SHA256='+lock['audio_packet_sha256']
print('PASS',len(lock['files']),'proof source blobs; 28 chunks / 3486 frames; original measured narration and GLB')
