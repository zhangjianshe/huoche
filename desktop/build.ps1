param([string]$OutputDirectory)
$ErrorActionPreference='Stop'
$repoRoot=Split-Path -Parent $PSScriptRoot
if(-not $OutputDirectory){$OutputDirectory=Join-Path $repoRoot 'dist'}
New-Item -ItemType Directory -Path $OutputDirectory -Force | Out-Null
$compiler=Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
if(-not(Test-Path -LiteralPath $compiler)){throw 'Windows .NET Framework C# compiler is missing.'}
$exe=Join-Path $OutputDirectory 'HuocheDesktop.exe'
& $compiler /nologo /codepage:65001 /target:winexe /optimize+ /platform:anycpu /reference:System.Windows.Forms.dll "/win32icon:$repoRoot\public\favicon.ico" "/resource:$repoRoot\public\index.html,game.index" "/resource:$repoRoot\public\version.json,game.version" "/resource:$repoRoot\public\favicon.ico,game.icon" "/out:$exe" "$PSScriptRoot\HuocheDesktop.cs"
if($LASTEXITCODE -ne 0){throw 'Desktop compilation failed.'}
Write-Output "Built $exe"
