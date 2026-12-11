set -euo pipefail
(cd native-input && sha256sum -c frozen.sha256)
if ! command -v ffmpeg >/dev/null; then sudo apt-get update -qq && sudo apt-get install -y --no-install-recommends ffmpeg; fi
mkdir -p engine/remotion/output/ep002-r11 engine/remotion/public/ep002-assets
cp episodes/EP002-tunnel/candidates/R11/*.ts* engine/remotion/output/ep002-r11/
cp episodes/EP001-crane/assets/{concrete-diff.jpg,concrete-normal.jpg,concrete-rough.jpg,environment.hdr} engine/remotion/public/ep002-assets/
cp native-input/*.glb engine/remotion/public/ep002-assets/
python3 episodes/EP002-tunnel/render-support/stage_preroll.py engine/remotion/output/ep002-r11/index.tsx
cd engine/remotion
npm ci --ignore-scripts --no-audit --no-fund
npx --no-install tsc --noEmit --strict --skipLibCheck --module preserve --moduleResolution bundler --jsx react-jsx --target ES2018 --lib ES2022,DOM output/ep002-r11/index.tsx output/ep002-r11/qa.ts output/ep002-r11/camera-qa.test.ts output/ep002-r11/temporal-stability.test.ts output/ep002-r11/joint-clearance.test.ts output/ep002-r11/editorial-beats.test.ts
npx --no-install tsx output/ep002-r11/camera-qa.test.ts
npx --no-install tsx output/ep002-r11/temporal-stability.test.ts
npx --no-install tsx output/ep002-r11/joint-clearance.test.ts
npx --no-install tsx output/ep002-r11/editorial-beats.test.ts
npx --no-install tsx output/ep002-r11/qa.ts "$GITHUB_WORKSPACE/native-input/props.json" | tee "$GITHUB_WORKSPACE/native-input/annotation-audit.log"
python3 - <<'PY'
import json,os
from pathlib import Path
p=Path(os.environ["GITHUB_WORKSPACE"])/"native-input"
s=(p/"annotation-audit.log").read_text(); d=json.JSONDecoder(); out=[]
while s.strip():
    s=s.lstrip(); obj,end=d.raw_decode(s); out.append(obj); s=s[end:]
assert out and out[0]["totalFrames"]==3327
(p/"annotation-audit.json").write_text(json.dumps({"reports":out},indent=2))
PY
npx --no-install remotion bundle output/ep002-r11/index.tsx --out-dir=dist
