set -euo pipefail
(cd native-input && sha256sum -c frozen.sha256)
if ! command -v ffmpeg >/dev/null; then sudo apt-get update -qq && sudo apt-get install -y --no-install-recommends ffmpeg; fi
mkdir -p engine/remotion/output/ep002-r07 engine/remotion/public/ep002-assets
cp episodes/EP002-tunnel/candidates/R07/*.ts* engine/remotion/output/ep002-r07/
cp episodes/EP001-crane/assets/{concrete-diff.jpg,concrete-normal.jpg,concrete-rough.jpg,environment.hdr} engine/remotion/public/ep002-assets/
cp native-input/*.glb engine/remotion/public/ep002-assets/
python3 episodes/EP002-tunnel/render-support/stage_preroll.py engine/remotion/output/ep002-r07/index.tsx
cd engine/remotion
npm ci --ignore-scripts --no-audit --no-fund
npx --no-install tsc --noEmit --strict --skipLibCheck --module preserve --moduleResolution bundler --jsx react-jsx --target ES2018 --lib ES2022,DOM output/ep002-r07/index.tsx output/ep002-r07/qa.ts output/ep002-r07/camera-qa.test.ts
npx --no-install tsx output/ep002-r07/camera-qa.test.ts
npx --no-install tsx output/ep002-r07/qa.ts "$GITHUB_WORKSPACE/native-input/props.json" | tee "$GITHUB_WORKSPACE/native-input/annotation-audit.json"
npx --no-install remotion bundle output/ep002-r07/index.tsx --out-dir=dist
