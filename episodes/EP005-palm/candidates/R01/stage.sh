set -euo pipefail
DIR=episodes/EP005-palm/candidates/R01
(cd ep005-input && sha256sum -c voice.sha256 && sha256sum -c assets.sha256)
mkdir -p engine/remotion/output/ep005-r01 engine/remotion/public/ep005-assets engine/remotion/public/madeverse-brand
cp "$DIR"/*.ts* engine/remotion/output/ep005-r01/
cp brand/candidates/header-v2/BrandHeader.tsx engine/remotion/output/ep005-r01/
cp brand/candidates/header-v1/mark.webp engine/remotion/public/madeverse-brand/
echo "3a55a1a234d677328e84845bbcc44eef4212e8df364a617cb3a8b5dc14a40226  engine/remotion/public/madeverse-brand/mark.webp" | sha256sum -c -
cp episodes/EP001-crane/assets/environment.hdr engine/remotion/public/ep005-assets/
cp ep005-input/dredger.glb engine/remotion/public/ep005-assets/
cd engine/remotion
npm ci --ignore-scripts --no-audit --no-fund
npx --no-install tsc --noEmit --strict --skipLibCheck --esModuleInterop --module ESNext --moduleResolution Bundler --jsx react-jsx --target ES2022 output/ep005-r01/index.tsx output/ep005-r01/qa.ts
npx --no-install tsx output/ep005-r01/qa.ts "$GITHUB_WORKSPACE/ep005-input/props.json" | tee "$GITHUB_WORKSPACE/ep005-input/analytic-report.json"
npx --no-install remotion bundle output/ep005-r01/index.tsx --out-dir=dist
