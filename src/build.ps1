$ErrorActionPreference = 'Stop'
Push-Location -LiteralPath (Split-Path -Parent $PSScriptRoot)
try {
    $compiler = "$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
    & $compiler /nologo /target:exe /codepage:65001 /optimize+ /out:PageBridge.exe /resource:src\tools.json,tools.json /r:System.Web.Extensions.dll src\Bridge.cs
    if ($LASTEXITCODE) {throw 'Bridge build failed'}
    & $compiler /nologo /target:winexe /codepage:65001 /optimize+ /out:ConnectCodex.exe /r:System.Web.Extensions.dll /r:System.Windows.Forms.dll src\ConnectCodex.cs
    if ($LASTEXITCODE) {throw 'Setup build failed'}
    $test = Start-Process -FilePath (Join-Path $PWD 'ConnectCodex.exe') -ArgumentList '--test' -WindowStyle Hidden -Wait -PassThru
    if ($test.ExitCode -ne 0) {throw 'Configuration test failed'}
    Write-Output 'PASS configuration merge, backup, repeat and conflict checks'
} finally {
    Pop-Location
}
