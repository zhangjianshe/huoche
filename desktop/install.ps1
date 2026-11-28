param([switch]$Launch)
$ErrorActionPreference='Stop'
$repoRoot=Split-Path -Parent $PSScriptRoot
& (Join-Path $PSScriptRoot 'build.ps1')
$version=(Get-Content -LiteralPath (Join-Path $repoRoot 'public\version.json') -Raw | ConvertFrom-Json).version
$target=Join-Path $env:LOCALAPPDATA 'HuocheDesktop'
New-Item -ItemType Directory -Path $target -Force | Out-Null
$exe=Join-Path $target "HuocheDesktop-$version.exe"
Copy-Item -LiteralPath (Join-Path $repoRoot 'dist\HuocheDesktop.exe') -Destination $exe -Force
Copy-Item -LiteralPath (Join-Path $repoRoot 'public\favicon.ico') -Destination (Join-Path $target 'game.ico') -Force
$desktop=[Environment]::GetFolderPath('Desktop')
$linkPath=Join-Path $desktop '坎巴拉火车计划.lnk'
$backup=Join-Path $target '原网页启动图标.lnk'
if((Test-Path -LiteralPath $linkPath)-and -not(Test-Path -LiteralPath $backup)){Copy-Item -LiteralPath $linkPath -Destination $backup}
$shell=New-Object -ComObject WScript.Shell
$link=$shell.CreateShortcut($linkPath)
$link.TargetPath=$exe
$link.Arguments=''
$link.WorkingDirectory=$target
$link.IconLocation=(Join-Path $target 'game.ico')+',0'
$link.Description='坎巴拉火车计划 · 本地离线版'
$link.Save()
Write-Output "Installed $exe"
Write-Output "Desktop shortcut: $linkPath"
if($Launch){Start-Process -FilePath $exe -WindowStyle Normal}
