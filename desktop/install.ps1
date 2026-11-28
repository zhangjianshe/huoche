param([switch]$Launch)
$ErrorActionPreference='Stop'
$repoRoot=Split-Path -Parent $PSScriptRoot
& (Join-Path $PSScriptRoot 'build.ps1')
$version=(Get-Content -LiteralPath (Join-Path $repoRoot 'public\version.json') -Raw | ConvertFrom-Json).version
$dataRoot=Join-Path $env:LOCALAPPDATA 'HuocheDesktop'
$target=Join-Path $dataRoot "app-$version"
New-Item -ItemType Directory -Path $target -Force | Out-Null
$files=@('HuocheDesktop.exe','Microsoft.Web.WebView2.Core.dll','Microsoft.Web.WebView2.WinForms.dll','WebView2Loader.dll','WebView2-LICENSE.txt','HuocheDesktop.exe.config')
foreach($file in $files){Copy-Item -LiteralPath (Join-Path $repoRoot "dist\$file") -Destination (Join-Path $target $file) -Force}
Copy-Item -LiteralPath (Join-Path $repoRoot 'public\favicon.ico') -Destination (Join-Path $dataRoot 'game.ico') -Force
$audioSource=Join-Path $repoRoot 'public\audio'
$audioTarget=Join-Path $dataRoot 'audio'
if(Test-Path -LiteralPath $audioSource){New-Item -ItemType Directory -Path $audioTarget -Force | Out-Null;Get-ChildItem -LiteralPath $audioSource -Filter '*.wav' | ForEach-Object { $destination=Join-Path $audioTarget $_.Name;if(-not(Test-Path -LiteralPath $destination) -or (Get-Item -LiteralPath $destination).Length -ne $_.Length){Copy-Item -LiteralPath $_.FullName -Destination $destination -Force} }}
$linkPath=Join-Path ([Environment]::GetFolderPath('Desktop')) '坎巴拉火车计划.lnk'
$backup=Join-Path $dataRoot '原网页启动图标.lnk'
if((Test-Path -LiteralPath $linkPath)-and -not(Test-Path -LiteralPath $backup)){Copy-Item -LiteralPath $linkPath -Destination $backup}
$link=(New-Object -ComObject WScript.Shell).CreateShortcut($linkPath)
$link.TargetPath=Join-Path $target 'HuocheDesktop.exe'
$link.Arguments=''
$link.WorkingDirectory=$target
$link.IconLocation=(Join-Path $dataRoot 'game.ico')+',0'
$link.Description='坎巴拉火车计划 · 内嵌引擎独立窗口版'
$link.Save()
Write-Output "Installed native game: $($link.TargetPath)"
Write-Output "Desktop shortcut: $linkPath"
if($Launch){Start-Process -FilePath $link.TargetPath -WindowStyle Normal}
