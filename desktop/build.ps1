param([string]$OutputDirectory,[string]$GameDirectory)
$ErrorActionPreference='Stop'
$repoRoot=Split-Path -Parent $PSScriptRoot
if(-not $GameDirectory){$GameDirectory=Join-Path $repoRoot 'public'}
if(-not $OutputDirectory){$OutputDirectory=Join-Path $repoRoot 'dist'}
New-Item -ItemType Directory -Path $OutputDirectory -Force | Out-Null
$sdkVersion='1.0.4370.26'
$sdk=Join-Path $repoRoot 'archive\verification\webview2-sdk\package'
if(-not(Test-Path -LiteralPath (Join-Path $sdk 'lib\net462\Microsoft.Web.WebView2.Core.dll'))){
    $cache=Split-Path -Parent $sdk
    New-Item -ItemType Directory -Path $cache -Force | Out-Null
    $zip=Join-Path $cache 'package.zip'
    Invoke-WebRequest -Uri "https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/$sdkVersion/microsoft.web.webview2.$sdkVersion.nupkg" -OutFile $zip
    Expand-Archive -LiteralPath $zip -DestinationPath $sdk -Force
}
$compiler=Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
if(-not(Test-Path -LiteralPath $compiler)){throw 'Windows .NET Framework compiler is missing.'}
$exe=Join-Path $OutputDirectory 'HuocheDesktop.exe'
$gameVersion=(Get-Content -LiteralPath (Join-Path $GameDirectory 'version.json') -Raw | ConvertFrom-Json).version
$assemblyFile=Join-Path $OutputDirectory 'AssemblyInfo.g.cs'
$metadata="using System.Reflection; [assembly:AssemblyTitle(""HuocheDesktop"")] [assembly:AssemblyVersion(""$gameVersion.0"")] [assembly:AssemblyFileVersion(""$gameVersion.0"")] [assembly:AssemblyInformationalVersion(""$gameVersion"")]"
[IO.File]::WriteAllText($assemblyFile,$metadata,[Text.UTF8Encoding]::new($true))
$core=Join-Path $sdk 'lib\net462\Microsoft.Web.WebView2.Core.dll'
$forms=Join-Path $sdk 'lib\net462\Microsoft.Web.WebView2.WinForms.dll'
& $compiler /nologo /codepage:65001 /target:winexe /optimize+ /platform:x64 "/win32manifest:$PSScriptRoot\app.manifest" /reference:System.Windows.Forms.dll /reference:System.Drawing.dll "/reference:$core" "/reference:$forms" "/win32icon:$repoRoot\public\favicon.ico" "/resource:$GameDirectory\index.html,game.index" "/resource:$GameDirectory\version.json,game.version" "/resource:$repoRoot\public\favicon.ico,game.icon" "/out:$exe" "$PSScriptRoot\HuocheDesktop.cs" "$assemblyFile"
if($LASTEXITCODE -ne 0){throw 'Desktop compilation failed.'}
Copy-Item -LiteralPath $core,$forms,(Join-Path $sdk 'runtimes\win-x64\native\WebView2Loader.dll') -Destination $OutputDirectory -Force
Copy-Item -LiteralPath (Join-Path $sdk 'LICENSE.txt') -Destination (Join-Path $OutputDirectory 'WebView2-LICENSE.txt') -Force
Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'HuocheDesktop.exe.config') -Destination $OutputDirectory -Force
Copy-Item -LiteralPath (Join-Path $PSScriptRoot '使用说明.txt') -Destination $OutputDirectory -Force
Write-Output "Built native WebView2 game: $exe"
