param(
    [Parameter(ValueFromRemainingArguments = $true)]
    [string[]]$PassThruArgs
)
$ErrorActionPreference = "Stop"
$SkillDir = Split-Path -Parent $PSScriptRoot
$RemotionDir = Join-Path $SkillDir "assets\remotion-project"
Push-Location $RemotionDir
try {
    & npx tsx src/pipeline/qa.ts @PassThruArgs
    exit $LASTEXITCODE
} finally {
    Pop-Location
}
