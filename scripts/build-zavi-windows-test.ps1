# Local Windows-only staging build. Does not upload, release, sign or install.
$ErrorActionPreference = 'Stop'
if ([Environment]::OSVersion.Platform -ne [PlatformID]::Win32NT) {
    throw 'Run this script on a Windows test machine.'
}
Push-Location (Join-Path $PSScriptRoot '..')
try {
    python -m unittest discover -s desktop_engine -v
    if ($LASTEXITCODE -ne 0) { throw 'Python tests failed.' }
    Push-Location control_plane
    try {
        npm.cmd ci --ignore-scripts --no-audit --no-fund
        if ($LASTEXITCODE -ne 0) { throw 'Control plane dependency install failed.' }
        npm.cmd test
        if ($LASTEXITCODE -ne 0) { throw 'Control plane tests failed.' }
    } finally { Pop-Location }
    npm.cmd run typecheck
    if ($LASTEXITCODE -ne 0) { throw 'Type check failed. Install root dependencies first.' }
    npm.cmd run dist:win
    if ($LASTEXITCODE -ne 0) { throw 'Windows packaging failed.' }
    $installer = Get-Item 'release/ZAVI-AI-Setup.exe'
    if ($installer.Length -le 0) { throw 'Installer missing or empty.' }
    $digest = (Get-FileHash -Algorithm SHA256 -Path $installer.FullName).Hash.ToLowerInvariant()
    "$digest  $($installer.Name)" | Set-Content -Encoding ascii release/SHA256SUMS.txt
    $signature = Get-AuthenticodeSignature -FilePath $installer.FullName
    Write-Host "Staging checksum: $digest"
    Write-Host "Authenticode: $($signature.Status). Do not publish until approved and signing verified."
} finally { Pop-Location }
