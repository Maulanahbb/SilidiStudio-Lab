param(
    [Parameter(Mandatory = $true)]
    [string]$PythonScript,
    [string]$BlenderPath = "D:\Blender 5.3\blender.exe",
    [string[]]$ExtraArgs = @()
)

$ErrorActionPreference = "Stop"

if (-not (Test-Path $BlenderPath)) {
    $cmd = Get-Command blender -ErrorAction SilentlyContinue
    if ($cmd) {
        $BlenderPath = $cmd.Source
    } else {
        throw "Blender executable tidak ditemukan di '$BlenderPath' ataupun PATH."
    }
}

$ResolvedScript = (Resolve-Path $PythonScript).Path
$args = @("--background", "--python", $ResolvedScript)
if ($ExtraArgs.Count -gt 0) {
    $args += @("--") + $ExtraArgs
}

Write-Host "[blender-export] Running $BlenderPath $($args -join ' ')"
& $BlenderPath @args
exit $LASTEXITCODE
