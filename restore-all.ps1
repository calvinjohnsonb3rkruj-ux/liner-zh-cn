[CmdletBinding()]
param(
    [string]$LinerDir = '',
    [switch]$NoRestart
)

$ErrorActionPreference = 'Stop'
$RepoRoot = $PSScriptRoot
$BackupAsar = Join-Path $RepoRoot 'backup\app.asar.orig'

function Resolve-LinerDirectory([string]$explicitDir) {
    if (-not [string]::IsNullOrWhiteSpace($explicitDir)) {
        if (Test-Path -LiteralPath (Join-Path $explicitDir 'resources\app.asar')) { return $explicitDir }
        throw "指定目录未找到 resources\app.asar：$explicitDir"
    }
    foreach ($c in @('C:\Program Files\liner', (Join-Path $env:LOCALAPPDATA 'Programs\liner'), 'C:\Program Files (x86)\liner')) {
        if ($c -and (Test-Path -LiteralPath (Join-Path $c 'resources\app.asar'))) { return $c }
    }
    throw '未自动找到 Liner 安装目录，请用参数指定：restore-all.bat -LinerDir "D:\你的路径\liner"'
}

$LinerDir = Resolve-LinerDirectory $LinerDir
$ResourcesDir = Join-Path $LinerDir 'resources'
$TargetAsar = Join-Path $ResourcesDir 'app.asar'
$CapsuleDir = Join-Path $ResourcesDir 'capsule'
$LinerExe = Join-Path $LinerDir 'liner.exe'

Write-Host '==> 1/3 关闭运行中的 Liner 与内置胶囊...' -ForegroundColor Cyan
$normCapsule = [IO.Path]::GetFullPath($CapsuleDir).TrimEnd('\') + '\'
Get-Process -Name 'AFMediaBar' -ErrorAction SilentlyContinue | ForEach-Object {
    try {
        if ($_.MainModule.FileName.StartsWith($normCapsule, [StringComparison]::OrdinalIgnoreCase)) {
            Stop-Process -Id $_.Id -Force -ErrorAction SilentlyContinue
        }
    } catch {}
}
Get-Process -Name 'liner' -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue
Start-Sleep -Milliseconds 800

Write-Host '==> 2/3 还原原始 app.asar 并清理内置胶囊...' -ForegroundColor Cyan
if (-not (Test-Path -LiteralPath $BackupAsar -PathType Leaf)) {
    throw "未找到备份文件：$BackupAsar（如果你之前用的是旧版分目录 install.bat，请使用对应子目录的 restore.bat）"
}
Copy-Item -LiteralPath $BackupAsar -Destination $TargetAsar -Force
Write-Host "[OK] 已还原：$TargetAsar" -ForegroundColor Green

if (Test-Path -LiteralPath $CapsuleDir) {
    Remove-Item -LiteralPath $CapsuleDir -Recurse -Force
    Write-Host "[OK] 已移除内置胶囊目录：$CapsuleDir" -ForegroundColor Green
}

$bridgeFile = Join-Path $env:APPDATA '@liner\client\liner-bridge.json'
if (Test-Path -LiteralPath $bridgeFile) {
    Remove-Item -LiteralPath $bridgeFile -Force -ErrorAction SilentlyContinue
}

Write-Host '==> 3/3 还原完成' -ForegroundColor Cyan
if (-not $NoRestart -and (Test-Path -LiteralPath $LinerExe -PathType Leaf)) {
    Write-Host '正在以普通用户权限重新启动原版 Liner...'
    Start-Process -FilePath 'explorer.exe' -ArgumentList "`"$LinerExe`""
}
