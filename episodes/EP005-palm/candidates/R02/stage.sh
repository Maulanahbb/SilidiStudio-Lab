set -euo pipefail
DIR=episodes/EP005-palm/candidates/R02
OLD=episodes/EP005-palm/candidates/R01
(cd ep005-input && sha256sum -c voice.sha256 && sha256sum -c assets.sha256)
mkdir -p engine/remotion/output/ep005-r02 engine/remotion/public/ep005-assets
cp "$OLD"/{model.ts,qa.ts} "$DIR"/{index.tsx,BrandHeader.tsx} engine/remotion/output/ep005-r02/
cp episodes/EP001-crane/assets/environment.hdr engine/remotion/public/ep005-assets/
cp ep005-input/dredger.glb engine/remotion/public/ep005-assets/
cd engine/remotion
npm ci --ignore-scripts --no-audit --no-fund
npx --no-install tsc --noEmit --strict --skipLibCheck --esModuleInterop --module ESNext --moduleResolution Bundler --jsx react-jsx --target ES2022 output/ep005-r02/index.tsx output/ep005-r02/qa.ts
npx --no-install tsx output/ep005-r02/qa.ts "$GITHUB_WORKSPACE/ep005-input/props.json" | tee "$GITHUB_WORKSPACE/ep005-input/analytic-report.json"
npx --no-install remotion bundle output/ep005-r02/index.tsx --out-dir=dist
