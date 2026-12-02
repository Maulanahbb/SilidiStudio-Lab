param(
    [string]$Scenes = "",
    [string]$Out = ""
)
$ErrorActionPreference = "Stop"
$SkillDir = Split-Path -Parent $PSScriptRoot
$RemotionDir = Join-Path $SkillDir "assets\remotion-project"
$cliArgs = @("--thumb-only")
if ($Scenes) { $cliArgs += @("--scenes", $Scenes) }
if ($Out) { $cliArgs += @("--thumb-out", $Out) }

Push-Location $RemotionDir
try {
    & npx tsx src/pipeline/render-cli.ts @cliArgs
    exit $LASTEXITCODE
} finally {
    Pop-Location
}
