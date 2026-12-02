param(
    [ValidateSet("preview", "final")]
    [string]$Mode = "final",
    [string]$Scenes = "",
    [string]$Aspect = ""
)
$ErrorActionPreference = "Stop"
$SkillDir = Split-Path -Parent $PSScriptRoot
$RemotionDir = Join-Path $SkillDir "assets\remotion-project"
$cliArgs = @("--$Mode")
if ($Scenes) { $cliArgs += @("--scenes", $Scenes) }
if ($Aspect) { $cliArgs += @("--aspect", $Aspect) }

Push-Location $RemotionDir
try {
    & npx tsx src/pipeline/render-cli.ts @cliArgs
    exit $LASTEXITCODE
} finally {
    Pop-Location
}
