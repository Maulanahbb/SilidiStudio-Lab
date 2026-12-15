set -euo pipefail
DIR=episodes/EP004-catwalk/candidates/R03
(cd ep004-input && sha256sum -c voice.sha256 && sha256sum -c assets.sha256 && sha256sum -c sfx.sha256)
mkdir -p engine/remotion/output/ep004-r03 engine/remotion/public/ep004-assets engine/remotion/public/madeverse-brand
cp "$DIR"/*.ts* engine/remotion/output/ep004-r03/
cp brand/candidates/header-v2/BrandHeader.tsx engine/remotion/output/ep004-r03/
cp brand/candidates/header-v2/mark.webp engine/remotion/public/madeverse-brand/
echo "3a55a1a234d677328e84845bbcc44eef4212e8df364a617cb3a8b5dc14a40226  engine/remotion/public/madeverse-brand/mark.webp" | sha256sum -c -
cp episodes/EP001-crane/assets/environment.hdr engine/remotion/public/ep004-assets/
cp ep004-input/tower.glb engine/remotion/public/ep004-assets/
cd engine/remotion
npm ci --ignore-scripts --no-audit --no-fund
npx --no-install tsc --noEmit --strict --skipLibCheck --esModuleInterop --module ESNext --moduleResolution Bundler --jsx react-jsx --target ES2022 output/ep004-r03/index.tsx output/ep004-r03/qa.ts
npx --no-install tsx output/ep004-r03/qa.ts "$GITHUB_WORKSPACE/ep004-input/props.json" | tee "$GITHUB_WORKSPACE/ep004-input/analytic-report.json"
npx --no-install remotion bundle output/ep004-r03/index.tsx --out-dir=dist
