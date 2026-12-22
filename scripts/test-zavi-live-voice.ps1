# Interactive Windows/local voice smoke test. Secrets are process-scoped only.
param(
    [Parameter(Mandatory=$true)][string]$Model,
    [ValidateSet('gemini','sweety','amogh')][string]$Voice = 'gemini',
    [switch]$Microphone
)
$ErrorActionPreference = 'Stop'
if ($Model -notmatch '^gemini-[A-Za-z0-9._-]{1,100}$') { throw 'Provide an available Gemini Live model ID.' }
if ((Read-Host 'This will call cloud APIs and may consume credits. Type LIVE to proceed') -cne 'LIVE') { return }
function Read-Key([string]$Label) {
    $secure = Read-Host $Label -AsSecureString
    $ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
    try { [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr) }
    finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr); $secure.Dispose() }
}
$oldGemini = $env:GEMINI_API_KEY
$oldEleven = $env:ELEVENLABS_API_KEY
try {
    $env:GEMINI_API_KEY = Read-Key 'Gemini API key (hidden)'
    $cliArgs = @('--model', $Model, '--allow-cloud', '--voice', $Voice, '--play')
    if ($Voice -ne 'gemini') {
        $env:ELEVENLABS_API_KEY = Read-Key 'ElevenLabs API key (hidden)'
        $cliArgs += '--allow-elevenlabs'
    }
    if ($Microphone) { $cliArgs += @('--mic','--allow-mic','--seconds','5') }
    $entry = Join-Path $PSScriptRoot '../desktop_engine/live_voice.py'
    python $entry @cliArgs
    if ($LASTEXITCODE -ne 0) { throw 'Live voice smoke test did not complete.' }
} finally {
    $env:GEMINI_API_KEY = $oldGemini
    $env:ELEVENLABS_API_KEY = $oldEleven
}
