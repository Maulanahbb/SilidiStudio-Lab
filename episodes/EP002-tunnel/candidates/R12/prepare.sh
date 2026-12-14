set -euo pipefail
python3 tools/verify_workspace.py
gh run download 48272547902 --name madeverse-ep002-input-and-smoke --dir frozen-input
(cd frozen-input && sha256sum -c input.sha256)
echo "7f6cfc5512ce916ad00083f37d5133868b9ce1c1aadb2ce8b64890ccfaf72703  frozen-input/props.json" | sha256sum -c -
echo "d2eda945ec326b40de1ea826b5052e5dd784fa1f81392e5f46a6971839eb592c  frozen-input/voice-mix.m4a" | sha256sum -c -
gh run download 48288493533 --name madeverse-ep002-r05-dredging --dir frozen-r05
(cd frozen-r05 && sha256sum -c assets.sha256)
echo "ee551cc4ef3d564b0109d1f52132e8fc74f971003156f02634eaedb00da5fa7b  frozen-r05/grab-jaw.glb" | sha256sum -c -
echo "5c653bcfa161e7c6f1ca8c97156c8aed72a8037148cd8dbb9aa8df132d9fc2ce  frozen-r05/grab-head.glb" | sha256sum -c -
echo "49a24f227dfc0b279b82caf5a519feb74953e92885fb9f5607324d82af5d39ac  frozen-r05/dredger-vessel.glb" | sha256sum -c -
mkdir -p native-input
cp frozen-input/{props.json,timeline.json,voice-mix.m4a,audio-packets.sha256} native-input/
cp frozen-r05/{grab-jaw.glb,grab-head.glb,dredger-vessel.glb,asset-audit.json} native-input/
python3 - <<'PY'
import json,math
from pathlib import Path
p=Path('native-input');ns=json.loads((p/'props.json').read_text())['sceneFrames'];rows=[];start=0
for scene,n in enumerate(ns):
    k=math.ceil(n/160)
    for j in range(k):
        a=start+round(n*j/k);b=start+round(n*(j+1)/k)
        rows.append(dict(id=f'{len(rows)+1:02}',start=a,count=b-a,scene=scene+1))
    start+=n
assert start==3327 and sum(r['count'] for r in rows)==3327
(p/'matrix.json').write_text(json.dumps({'include':rows},separators=(',',':')))
PY
(cd native-input && sha256sum props.json timeline.json voice-mix.m4a audio-packets.sha256 *.glb asset-audit.json matrix.json > frozen.sha256)
