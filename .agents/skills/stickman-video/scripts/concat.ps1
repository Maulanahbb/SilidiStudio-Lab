param(
    [string[]]$Inputs = @(),
    [string]$OutFile = "",
    [double]$BumperSec = 2.0,
    [string[]]$ChapterTitles = @(
        "Bagian 1: Apa Itu AI Model?",
        "Bagian 2: Jenis-Jenis AI Model",
        "Bagian 3: Agent AI - AI yang Bisa Bertindak",
        "Bagian 4: MCP - Colokan Universal untuk AI",
        "Bagian 5: The AI Coding Stack - Menyatukan Semuanya"
    )
)

$ErrorActionPreference = "Stop"
$SkillDir = Split-Path -Parent $PSScriptRoot
$RemotionDir = Join-Path $SkillDir "assets\remotion-project"
$FinalDir = Join-Path $RemotionDir "output\final"

if ($Inputs.Count -eq 0) {
    $slugs = @(
        "apa-itu-ai-model",
        "jenis-jenis-ai-model",
        "agent-ai",
        "mcp-colokan-universal",
        "the-ai-coding-stack"
    )
    $resolvedInputs = @()
    foreach ($slug in $slugs) {
        $match = Get-ChildItem -Path $FinalDir -Filter "*$slug*_16x9_*.mp4" -ErrorAction SilentlyContinue |
            Where-Object { $_.Name -notmatch "_preview" } |
            Sort-Object LastWriteTime -Descending |
            Select-Object -First 1
        if (-not $match) {
            throw "File MP4 16:9 untuk slug '$slug' tidak ditemukan di $FinalDir. Render ke-5 episode Long-form dulu atau kirim -Inputs."
        }
        $resolvedInputs += $match.FullName
    }
    $Inputs = $resolvedInputs
}

if (-not $OutFile) {
    $stamp = Get-Date -Format "yyyy-MM-ddTHH-mm-ss"
    $OutFile = Join-Path $FinalDir "seri-ai-ngoding-lengkap_16x9_$stamp.mp4"
}

function Get-MediaDurationSec([string]$Path) {
    $durStr = & ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 $Path
    return [double]::Parse($durStr.Trim(), [System.Globalization.CultureInfo]::InvariantCulture)
}

function Format-ChapterTime([double]$Seconds) {
    $ts = [TimeSpan]::FromSeconds([Math]::Floor($Seconds))
    if ($ts.TotalHours -ge 1) {
        return "{0:D2}:{1:D2}:{2:D2}" -f [int][Math]::Floor($ts.TotalHours), $ts.Minutes, $ts.Seconds
    }
    return "{0:D2}:{1:D2}" -f $ts.Minutes, $ts.Seconds
}

# Probe resolution/fps of first clip to ensure bumper compatibility
$probeJson = & ffprobe -v error -select_streams v:0 -show_entries stream=width,height,avg_frame_rate -of json $Inputs[0] | ConvertFrom-Json
$width = [int]$probeJson.streams[0].width
$height = [int]$probeJson.streams[0].height
$fpsRaw = $probeJson.streams[0].avg_frame_rate
$fpsParts = $fpsRaw -split "/"
$fps = if ($fpsParts.Count -eq 2 -and [double]$fpsParts[1] -gt 0) {
    [Math]::Round([double]$fpsParts[0] / [double]$fpsParts[1])
} else { 30 }

$tmpDir = Join-Path $env:TEMP ("stickman_concat_" + [Guid]::NewGuid().ToString("N").Substring(0, 8))
New-Item -ItemType Directory -Path $tmpDir -Force | Out-Null

try {
    $bumperPath = Join-Path $tmpDir "bumper.mp4"
    & ffmpeg -y -hide_banner -loglevel error `
        -f lavfi -i "color=c=#060b19:s=${width}x${height}:r=${fps}:d=${BumperSec}" `
        -f lavfi -i "anullsrc=r=44100:cl=stereo:d=${BumperSec}" `
        -c:v libx264 -pix_fmt yuv420p -c:a aac -ar 44100 -ac 2 -shortest $bumperPath
    if ($LASTEXITCODE -ne 0) { throw "Gagal membuat bumper chapter." }

    $concatList = Join-Path $tmpDir "concat.txt"
    $lines = New-Object System.Collections.Generic.List[string]
    $chapters = New-Object System.Collections.Generic.List[string]
    $cursorSec = 0.0

    for ($i = 0; $i -lt $Inputs.Count; $i++) {
        $clip = (Resolve-Path $Inputs[$i]).Path
        $normClip = Join-Path $tmpDir ("clip_{0:D2}.mp4" -f $i)
        & ffmpeg -y -hide_banner -loglevel error -i $clip `
            -vf "scale=${width}:${height}:force_original_aspect_ratio=decrease,pad=${width}:${height}:(ow-iw)/2:(oh-ih)/2,fps=${fps},format=yuv420p" `
            -c:v libx264 -preset medium -crf 18 -c:a aac -ar 44100 -ac 2 -b:a 192k $normClip
        if ($LASTEXITCODE -ne 0) { throw "Gagal menstandarkan clip: $clip" }

        $title = if ($i -lt $ChapterTitles.Count) { $ChapterTitles[$i] } else { "Bagian $($i + 1)" }
        $chapters.Add("$(Format-ChapterTime $cursorSec) $title")

        $dur = Get-MediaDurationSec $normClip
        $cursorSec += $dur
        $lines.Add("file '$($normClip.Replace("\", "/"))'")

        if ($i -lt $Inputs.Count - 1) {
            $lines.Add("file '$($bumperPath.Replace("\", "/"))'")
            $cursorSec += $BumperSec
        }
    }

    [System.IO.File]::WriteAllLines($concatList, $lines)
    & ffmpeg -y -hide_banner -loglevel error -f concat -safe 0 -i $concatList -c copy $OutFile
    if ($LASTEXITCODE -ne 0) { throw "Gagal menggabungkan video dengan ffmpeg concat." }

    Push-Location $RemotionDir
    try {
        & npx tsx src/pipeline/loudnorm.ts --file $OutFile
    } finally {
        Pop-Location
    }

    Write-Host "`n=== Concat Selesai ==="
    Write-Host "Output : $OutFile"
    Write-Host "Durasi : $([Math]::Round($cursorSec, 2))s ($(Format-ChapterTime $cursorSec))"
    Write-Host "`n=== YouTube Chapters ==="
    foreach ($ch in $chapters) {
        Write-Host $ch
    }
} finally {
    Remove-Item -Path $tmpDir -Recurse -Force -ErrorAction SilentlyContinue
}
