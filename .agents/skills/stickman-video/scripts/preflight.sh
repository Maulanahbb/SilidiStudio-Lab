#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SKILL_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
REMOTION_DIR="$SKILL_DIR/assets/remotion-project"

load_nearest_env() {
  local cur="$1"
  while [[ -n "$cur" && "$cur" != "/" ]]; do
    if [[ -f "$cur/.env" ]]; then
      while IFS= read -r raw_line || [[ -n "$raw_line" ]]; do
        local line="${raw_line#"${raw_line%%[![:space:]]*}"}"
        line="${line%"${line##*[![:space:]]}"}"
        [[ -z "$line" || "$line" == \#* || "$line" != *=* ]] && continue
        local k="${line%%=*}"
        local v="${line#*=}"
        k="${k%"${k##*[![:space:]]}"}"
        v="${v#"${v%%[![:space:]]*}"}"
        v="${v%\"}"
        v="${v#\"}"
        v="${v%\'}"
        v="${v#\'}"
        if [[ -n "$k" && -z "${!k:-}" ]]; then
          export "$k=$v"
        fi
      done < "$cur/.env"
    fi
    [[ -d "$cur/.git" ]] && break
    cur="$(dirname "$cur")"
  done
}

load_nearest_env "$REMOTION_DIR"

CHECK_NETWORK=0
if [[ "${1:-}" == "--check-network" ]]; then
  CHECK_NETWORK=1
fi

FAILURES=0

pass() { printf "\033[32m[OK]\033[0m   %s\n" "$1"; }
warn() { printf "\033[33m[WARN]\033[0m %s\n" "$1"; }
fail() { printf "\033[31m[FAIL]\033[0m %s\n" "$1"; FAILURES=$((FAILURES + 1)); }

echo "=== stickman-video Preflight Check (POSIX) ==="

# 1. Node.js >= 18
if command -v node >/dev/null 2>&1; then
  NODE_VER="$(node -v)"
  NODE_MAJOR="${NODE_VER#v}"
  NODE_MAJOR="${NODE_MAJOR%%.*}"
  if [[ "$NODE_MAJOR" -ge 18 ]]; then
    pass "Node.js $NODE_VER (>= 18)"
  else
    fail "Node.js $NODE_VER terlalu lama. Minimal Node.js 18."
  fi
else
  fail "Node.js tidak ditemukan. Install Node.js >= 18."
fi

# 2. npm
if command -v npm >/dev/null 2>&1; then
  pass "npm $(npm -v)"
else
  fail "npm tidak ditemukan."
fi

# 3. ffmpeg & ffprobe
if command -v ffmpeg >/dev/null 2>&1; then
  pass "ffmpeg tersedia ($(ffmpeg -version | head -n 1))"
else
  fail "ffmpeg tidak ditemukan di PATH."
fi

if command -v ffprobe >/dev/null 2>&1; then
  pass "ffprobe tersedia"
else
  fail "ffprobe tidak ditemukan di PATH."
fi

# 4. Python + google-genai + edge-tts
PY_FOUND=0
for py_cmd in ${PYTHON_BIN:-} python3 python; do
  [[ -z "$py_cmd" ]] && continue
  if command -v "$py_cmd" >/dev/null 2>&1; then
    if "$py_cmd" -c "import wave, edge_tts, google.genai" >/dev/null 2>&1; then
      PY_EXE="$("$py_cmd" -c "import sys; print(sys.executable)")"
      pass "Python TTS siap (google-genai + edge-tts + wave): $PY_EXE"
      PY_FOUND=1
      break
    elif "$py_cmd" -c "import wave, edge_tts" >/dev/null 2>&1; then
      PY_EXE="$("$py_cmd" -c "import sys; print(sys.executable)")"
      warn "Python memiliki edge-tts tetapi belum ada google-genai ($PY_EXE). Install: pip install -r $REMOTION_DIR/requirements.txt"
      PY_FOUND=1
      break
    fi
  fi
done
if [[ "$PY_FOUND" -eq 0 ]]; then
  fail "Python dengan google-genai / edge-tts tidak ditemukan. Jalankan: pip install -r $REMOTION_DIR/requirements.txt"
fi

# 5. Browser check
if command -v google-chrome >/dev/null 2>&1 || command -v chromium >/dev/null 2>&1 || command -v chromium-browser >/dev/null 2>&1; then
  pass "Browser Chromium/Chrome ditemukan"
else
  warn "Chrome/Chromium tidak ditemukan di PATH; Remotion akan mencoba headless shell bawaan."
fi

# 6. Disk space (>= 2 GB)
if command -v df >/dev/null 2>&1; then
  AVAIL_KB=$(df -Pk "$SKILL_DIR" | awk 'NR==2 {print $4}')
  if [[ -n "$AVAIL_KB" && "$AVAIL_KB" -ge 2097152 ]]; then
    pass "Disk space mencukupi ($((AVAIL_KB / 1024 / 1024)) GB tersedia)"
  else
    fail "Disk space kurang dari 2 GB."
  fi
fi

# 7. Remotion project dependencies
if [[ -f "$REMOTION_DIR/package.json" ]]; then
  if [[ -d "$REMOTION_DIR/node_modules" ]]; then
    pass "Dependencies Remotion project terpasang"
  else
    warn "node_modules belum terpasang di assets/remotion-project."
  fi
else
  fail "assets/remotion-project/package.json tidak ditemukan."
fi

# 8. Gemini TTS key & Edge-TTS fallback
if [[ -n "${GEMINI_API_KEY:-}" ]]; then
  pass "GEMINI_API_KEY terkonfigurasi (TTS utama: ${GEMINI_TTS_MODEL:-gemini-2.5-flash-preview-tts}, cadangan: edge-tts)"
else
  warn "GEMINI_API_KEY belum di-set. Pipeline akan memakai fallback Edge-TTS (id-ID-ArdiNeural) atau --mock offline."
fi

# 9. Network check
if [[ "$CHECK_NETWORK" -eq 1 ]] && command -v curl >/dev/null 2>&1; then
  for url in "https://generativelanguage.googleapis.com" "https://speech.platform.bing.com"; do
    if curl -sI --max-time 5 "$url" >/dev/null 2>&1; then
      pass "Jaringan OK: $url"
    else
      warn "Tidak dapat menjangkau $url"
    fi
  done
fi

echo ""
if [[ "$FAILURES" -gt 0 ]]; then
  echo "Preflight GAGAL ($FAILURES error kritis)."
  exit 1
else
  echo "Preflight LULUS. Lingkungan siap menjalankan stickman-video."
  exit 0
fi
