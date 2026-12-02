[CmdletBinding()]
param(
    [switch]$CheckNetwork
)

$ErrorActionPreference = "Stop"

$SkillDir = Split-Path -Parent $PSScriptRoot
$RemotionDir = Join-Path $SkillDir "assets\remotion-project"
$Failures = 0

function Import-NearestEnvFiles($startDir) {
    $current = Resolve-Path $startDir | Select-Object -ExpandProperty Path
    $visited = @{}
    while ($current -and -not $visited.ContainsKey($current)) {
        $visited[$current] = $true
        $envFile = Join-Path $current ".env"
        if (Test-Path $envFile) {
            foreach ($rawLine in (Get-Content -Path $envFile -Encoding UTF8)) {
                $line = $rawLine.Trim()
                if (-not $line -or $line.StartsWith("#")) { continue }
                $eqIdx = $line.IndexOf("=")
                if ($eqIdx -le 0) { continue }
                $k = $line.Substring(0, $eqIdx).Trim()
                $v = $line.Substring($eqIdx + 1).Trim().Trim('"').Trim("'")
                if ($k -and [string]::IsNullOrWhiteSpace([Environment]::GetEnvironmentVariable($k))) {
                    [Environment]::SetEnvironmentVariable($k, $v, "Process")
                }
            }
        }
        if (Test-Path (Join-Path $current ".git")) { break }
        $parent = Split-Path -Parent $current
        if (-not $parent -or $parent -eq $current) { break }
        $current = $parent
    }
}

Import-NearestEnvFiles $RemotionDir

function Pass($msg) { Write-Host "[OK]   $msg" -ForegroundColor Green }
function Warn($msg) { Write-Host "[WARN] $msg" -ForegroundColor Yellow }
function Fail($msg) {
    Write-Host "[FAIL] $msg" -ForegroundColor Red
    $script:Failures++
}

Write-Host "=== stickman-video Preflight Check (Windows) ===" -ForegroundColor Cyan

# 1. Node.js >= 18
$nodeCmd = Get-Command node -ErrorAction SilentlyContinue
if (-not $nodeCmd) {
    Fail "Node.js tidak ditemukan. Install Node.js >= 18 dari https://nodejs.org/"
} else {
    $nodeVerRaw = (& node -v).Trim()
    $major = [int]($nodeVerRaw.TrimStart('v').Split('.')[0])
    if ($major -ge 18) {
        Pass "Node.js $nodeVerRaw (>= 18)"
    } else {
        Fail "Node.js $nodeVerRaw terlalu lama. Minimal Node.js 18."
    }
}

# 2. npm / npx
if (Get-Command npm -ErrorAction SilentlyContinue) {
    Pass "npm $(& npm -v)"
} else {
    Fail "npm tidak ditemukan di PATH."
}

# 3. ffmpeg & ffprobe
if (Get-Command ffmpeg -ErrorAction SilentlyContinue) {
    $ffVer = (& ffmpeg -version | Select-Object -First 1)
    Pass "ffmpeg tersedia ($ffVer)"
} else {
    Fail "ffmpeg tidak ditemukan di PATH. Install via: winget install Gyan.FFmpeg"
}

if (Get-Command ffprobe -ErrorAction SilentlyContinue) {
    Pass "ffprobe tersedia"
} else {
    Fail "ffprobe tidak ditemukan di PATH (biasanya sepaket dengan ffmpeg)."
}

# 4. Python + google-genai + edge-tts
$pythonCandidates = @()
if (-not [string]::IsNullOrWhiteSpace($env:PYTHON_BIN)) {
    $pythonCandidates += ,@($env:PYTHON_BIN)
}
$pythonCandidates += ,@("python"), ,@("python3"), ,@("py", "-3")

$pyFullOk = $false
$pyEdgeOnly = $false
foreach ($cand in $pythonCandidates) {
    $cmd = $cand[0]
    $extra = if ($cand.Count -gt 1) { $cand[1..($cand.Count - 1)] } else { @() }
    if (-not (Get-Command $cmd -ErrorAction SilentlyContinue)) { continue }
    try {
        & $cmd @extra -c "import wave, edge_tts, google.genai" 2>$null
        if ($LASTEXITCODE -eq 0) {
            $pyExe = (& $cmd @extra -c "import sys; print(sys.executable)").Trim()
            Pass "Python TTS siap (google-genai + edge-tts + wave): $pyExe"
            $pyFullOk = $true
            break
        }
    } catch {}
    if (-not $pyEdgeOnly) {
        try {
            & $cmd @extra -c "import wave, edge_tts" 2>$null
            if ($LASTEXITCODE -eq 0) {
                $pyExe = (& $cmd @extra -c "import sys; print(sys.executable)").Trim()
                Warn "Python memiliki edge-tts tetapi belum ada google-genai ($pyExe). Install: pip install -r `"$RemotionDir\requirements.txt`""
                $pyEdgeOnly = $true
            }
        } catch {}
    }
}
if (-not $pyFullOk -and -not $pyEdgeOnly) {
    Fail "Python dengan google-genai / edge-tts tidak ditemukan. Jalankan: pip install -r `"$RemotionDir\requirements.txt`""
}

# 5. Browser (Chrome / Edge) for Remotion
$browserFound = $false
$browserPaths = @(
    "$env:ProgramFiles\Google\Chrome\Application\chrome.exe",
    "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe",
    "$env:LOCALAPPDATA\Google\Chrome\Application\chrome.exe",
    "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe",
    "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe"
)
foreach ($p in $browserPaths) {
    if ($p -and (Test-Path $p)) {
        Pass "Browser ditemukan: $p"
        $browserFound = $true
        break
    }
}
if (-not $browserFound) {
    Warn "Chrome/Edge standar tidak ditemukan; Remotion akan mencoba download headless shell saat render pertama."
}

# 6. Disk space >= 2 GB on workspace drive
$driveLetter = (Split-Path -Qualifier $SkillDir).TrimEnd(':')
$driveInfo = Get-PSDrive -Name $driveLetter -ErrorAction SilentlyContinue
if ($driveInfo -and $driveInfo.Free -ne $null) {
    $freeGb = [math]::Round($driveInfo.Free / 1GB, 2)
    if ($freeGb -ge 2.0) {
        Pass "Disk space drive ${driveLetter}: $freeGb GB tersedia (>= 2 GB)"
    } else {
        Fail "Disk space drive ${driveLetter}: hanya $freeGb GB (< 2 GB)."
    }
}

# 7. Remotion project dependencies
if (Test-Path (Join-Path $RemotionDir "package.json")) {
    if (Test-Path (Join-Path $RemotionDir "node_modules")) {
        Pass "Dependencies Remotion project terpasang (node_modules ada)"
    } else {
        Warn "node_modules belum terpasang di assets/remotion-project. Jalankan: npm --prefix `"$RemotionDir`" install"
    }
} else {
    Fail "assets/remotion-project/package.json tidak ditemukan."
}

# 8. Gemini TTS Key & Edge-TTS Fallback
$hasGemini = -not [string]::IsNullOrWhiteSpace($env:GEMINI_API_KEY)
if ($hasGemini) {
    $modelName = if ($env:GEMINI_TTS_MODEL) { $env:GEMINI_TTS_MODEL } else { "gemini-2.5-flash-preview-tts" }
    Pass "GEMINI_API_KEY terkonfigurasi (TTS utama: $modelName, cadangan: edge-tts)"
} else {
    Warn "GEMINI_API_KEY belum di-set. Pipeline akan memakai fallback Edge-TTS (id-ID-ArdiNeural) secara otomatis atau --mock offline."
}

# 9. Optional network reachability
if ($CheckNetwork) {
    foreach ($url in @("https://generativelanguage.googleapis.com", "https://speech.platform.bing.com")) {
        try {
            $resp = Invoke-WebRequest -Uri $url -Method Head -TimeoutSec 5 -UseBasicParsing -ErrorAction Stop
            Pass "Jaringan OK: $url"
        } catch {
            if ($_.Exception.Response) {
                Pass "Jaringan OK (endpoint merespons): $url"
            } else {
                Warn "Tidak dapat menjangkau $url : $($_.Exception.Message)"
            }
        }
    }
}

Write-Host ""
if ($Failures -gt 0) {
    Write-Host "Preflight GAGAL ($Failures error kritis)." -ForegroundColor Red
    exit 1
} else {
    Write-Host "Preflight LULUS. Lingkungan siap menjalankan stickman-video." -ForegroundColor Green
    exit 0
}
