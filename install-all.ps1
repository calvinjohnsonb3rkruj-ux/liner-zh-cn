[CmdletBinding()]
param(
    [string]$LinerDir = '',
    [string]$CapsuleZip = '',
    [string]$ReleaseRepo = 'calvinjohnsonb3rkruj-ux/melos-liner',
    [string]$DownloadProxy = '',
    [switch]$SkipZh,
    [switch]$SkipLyrics,
    [switch]$SkipPlaylist,
    [switch]$SkipCapsule,
    [switch]$NoRestart
)

$ErrorActionPreference = 'Stop'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

$RepoRoot = $PSScriptRoot
$BackupDir = Join-Path $RepoRoot 'backup'
$BackupAsar = Join-Path $BackupDir 'app.asar.orig'
$CapsuleZipName = 'Melos-Liner-Capsule-win-x64.zip'

function Write-Step([string]$msg) {
    Write-Host ''
    Write-Host "==> $msg" -ForegroundColor Cyan
}

function Resolve-LinerDirectory([string]$explicitDir) {
    if (-not [string]::IsNullOrWhiteSpace($explicitDir)) {
        if (Test-Path -LiteralPath (Join-Path $explicitDir 'resources\app.asar')) { return $explicitDir }
        throw "指定目录未找到 resources\app.asar：$explicitDir"
    }
    $candidates = @(
        'C:\Program Files\liner',
        (Join-Path $env:LOCALAPPDATA 'Programs\liner'),
        'C:\Program Files (x86)\liner'
    )
    foreach ($c in $candidates) {
        if ($c -and (Test-Path -LiteralPath (Join-Path $c 'resources\app.asar'))) { return $c }
    }
    throw '未自动找到 Liner 安装目录，请用参数指定：install-all.bat -LinerDir "D:\你的路径\liner"'
}

function Ensure-NodeAvailable {
    $nodeCmd = Get-Command node -ErrorAction SilentlyContinue
    $npxCmd = Get-Command npx -ErrorAction SilentlyContinue
    if ($nodeCmd -and $npxCmd) {
        Write-Host ("检测到 Node.js：{0}" -f (& node -v))
        return
    }
    Write-Host '未检测到 Node.js（运行注入脚本与 @electron/asar 需要 Node.js 18+）。' -ForegroundColor Yellow
    $winget = Get-Command winget -ErrorAction SilentlyContinue
    if ($winget) {
        $ans = Read-Host '是否尝试通过 winget 自动安装 Node.js LTS？输入 Y 确认，其他键取消'
        if ($ans -match '^[Yy]$') {
            & winget install --id OpenJS.NodeJS.LTS --accept-source-agreements --accept-package-agreements
            $env:Path = [Environment]::GetEnvironmentVariable('Path', 'Machine') + ';' + [Environment]::GetEnvironmentVariable('Path', 'User')
            if ((Get-Command node -ErrorAction SilentlyContinue) -and (Get-Command npx -ErrorAction SilentlyContinue)) { return }
            throw 'Node.js 已安装，请关闭本窗口并重新双击 install-all.bat 以刷新环境变量。'
        }
    }
    throw '请先从 https://nodejs.org/ 安装 Node.js 18+ 后重新运行 install-all.bat。'
}

function Inspect-Asar([string]$asarPath) {
    $js = @'
const fs = require('fs');
const p = process.argv[2];
const fd = fs.openSync(p, 'r');
const hdrBuf = Buffer.alloc(16);
fs.readSync(fd, hdrBuf, 0, 16, 0);
const jsonSize = hdrBuf.readUInt32LE(12);
const headerSize = hdrBuf.readUInt32LE(4) + 8;
const jsonBuf = Buffer.alloc(jsonSize);
fs.readSync(fd, jsonBuf, 0, jsonSize, 16);
const hdr = JSON.parse(jsonBuf.toString('utf8'));
function readFile(rel) {
  let node = hdr;
  for (const part of rel.split('/')) {
    if (!node || !node.files || !node.files[part]) return '';
    node = node.files[part];
  }
  const buf = Buffer.alloc(node.size);
  fs.readSync(fd, buf, 0, node.size, headerSize + Number(node.offset));
  return buf.toString('utf8');
}
const pkg = JSON.parse(readFile('package.json') || '{}');
const mainJs = readFile('dist-electron/main.js');
const assets = (hdr.files && hdr.files.dist && hdr.files.dist.files && hdr.files.dist.files.assets && hdr.files.dist.files.assets.files) || {};
const g = Object.keys(assets).find(f => f.startsWith('GlobalTooltip-') && f.endsWith('.js'));
const gTxt = g ? readFile('dist/assets/' + g) : '';
const patched = gTxt.includes('简体中文') || mainJs.includes('__linerBridgeHttp') || mainJs.includes('lrclib.net') || mainJs.includes('c.y.qq.com');
fs.closeSync(fd);
console.log(JSON.stringify({ version: pkg.version || '', patched }));
'@
    $json = $js | & node - $asarPath
    if ($LASTEXITCODE -ne 0) { throw "读取 app.asar 元数据失败：$asarPath" }
    return ($json | ConvertFrom-Json)
}

function Stop-LinerAndEmbeddedCapsule([string]$capsuleDir) {
    $normCapsule = [IO.Path]::GetFullPath($capsuleDir).TrimEnd('\') + '\'
    $caps = Get-Process -Name 'AFMediaBar' -ErrorAction SilentlyContinue
    foreach ($p in $caps) {
        try {
            $exePath = $p.MainModule.FileName
            if ($exePath -and $exePath.StartsWith($normCapsule, [StringComparison]::OrdinalIgnoreCase)) {
                Write-Host "正在停止内置胶囊进程 (PID=$($p.Id))..."
                Stop-Process -Id $p.Id -Force -ErrorAction SilentlyContinue
            }
        } catch {}
    }
    $liners = Get-Process -Name 'liner' -ErrorAction SilentlyContinue
    if ($liners) {
        Write-Host '正在关闭运行中的 Liner...'
        $liners | Stop-Process -Force -ErrorAction SilentlyContinue
        Start-Sleep -Milliseconds 800
    }
}

function Verify-ZipSha256([string]$zipPath, [string]$sumsPath, [string]$expectedFileName) {
    if (-not (Test-Path -LiteralPath $sumsPath -PathType Leaf)) { return $false }
    $lines = Get-Content -LiteralPath $sumsPath -Encoding UTF8
    $expectedHash = $null
    foreach ($line in $lines) {
        if ($line -match '^\s*([0-9a-fA-F]{64})\s+\*?(.+?)\s*$') {
            if ($Matches[2] -ieq $expectedFileName) {
                $expectedHash = $Matches[1].ToLowerInvariant()
                break
            }
        }
    }
    if (-not $expectedHash) { throw "SHA256SUMS.txt 中未找到 $expectedFileName 的哈希项" }
    $actualHash = (Get-FileHash -LiteralPath $zipPath -Algorithm SHA256).Hash.ToLowerInvariant()
    if ($actualHash -ne $expectedHash) {
        throw "胶囊压缩包 SHA-256 校验失败！期望 $expectedHash，实际 $actualHash"
    }
    Write-Host "[OK] SHA-256 校验通过：$actualHash" -ForegroundColor Green
    return $true
}

function Apply-DownloadProxy([string]$url, [string]$proxyPrefix) {
    if ([string]::IsNullOrWhiteSpace($proxyPrefix)) { return $url }
    $prefix = $proxyPrefix.TrimEnd('/') + '/'
    return $prefix + $url
}

function Resolve-CapsulePackage([string]$explicitZip, [string]$workDir) {
    if (-not [string]::IsNullOrWhiteSpace($explicitZip)) {
        if (-not (Test-Path -LiteralPath $explicitZip -PathType Leaf)) {
            throw "未找到指定的胶囊压缩包：$explicitZip"
        }
        $localSums = Join-Path (Split-Path -Parent $explicitZip) 'SHA256SUMS.txt'
        if (Test-Path -LiteralPath $localSums) { [void](Verify-ZipSha256 $explicitZip $localSums ([IO.Path]::GetFileName($explicitZip))) }
        return $explicitZip
    }

    $besideZip = Join-Path $RepoRoot $CapsuleZipName
    if (Test-Path -LiteralPath $besideZip -PathType Leaf) {
        Write-Host "发现本地离线胶囊包：$besideZip"
        $besideSums = Join-Path $RepoRoot 'SHA256SUMS.txt'
        if (Test-Path -LiteralPath $besideSums) { [void](Verify-ZipSha256 $besideZip $besideSums $CapsuleZipName) }
        return $besideZip
    }

    Write-Host "正在查询 $ReleaseRepo 最新 Release..."
    $headers = @{ 'User-Agent' = 'liner-zh-cn-installer' }
    $apiUrl = "https://api.github.com/repos/$ReleaseRepo/releases/latest"
    try {
        $release = Invoke-RestMethod -Uri $apiUrl -Headers $headers -TimeoutSec 20
    } catch {
        throw "无法从 GitHub 获取最新 Release（$($_.Exception.Message)）。可手动下载 $CapsuleZipName 放到脚本同目录后重试，或传入 -DownloadProxy 参数。"
    }

    $zipAsset = $release.assets | Where-Object { $_.name -ieq $CapsuleZipName } | Select-Object -First 1
    $sumsAsset = $release.assets | Where-Object { $_.name -ieq 'SHA256SUMS.txt' } | Select-Object -First 1
    if (-not $zipAsset) {
        throw "最新 Release ($($release.tag_name)) 中未包含 $CapsuleZipName"
    }

    $zipOut = Join-Path $workDir $CapsuleZipName
    $zipUrl = Apply-DownloadProxy $zipAsset.browser_download_url $DownloadProxy
    Write-Host "正在下载 $($release.tag_name) / $CapsuleZipName ..."
    Invoke-WebRequest -Uri $zipUrl -OutFile $zipOut -Headers $headers -UseBasicParsing

    if ($sumsAsset) {
        $sumsOut = Join-Path $workDir 'SHA256SUMS.txt'
        $sumsUrl = Apply-DownloadProxy $sumsAsset.browser_download_url $DownloadProxy
        Invoke-WebRequest -Uri $sumsUrl -OutFile $sumsOut -Headers $headers -UseBasicParsing
        [void](Verify-ZipSha256 $zipOut $sumsOut $CapsuleZipName)
    } else {
        Write-Host '[警告] Release 未附带 SHA256SUMS.txt，跳过哈希校验。' -ForegroundColor Yellow
    }
    return $zipOut
}

Write-Step '1/6 检测环境与 Liner 安装目录'
Ensure-NodeAvailable
$LinerDir = Resolve-LinerDirectory $LinerDir
$ResourcesDir = Join-Path $LinerDir 'resources'
$TargetAsar = Join-Path $ResourcesDir 'app.asar'
$CapsuleDir = Join-Path $ResourcesDir 'capsule'
$LinerExe = Join-Path $LinerDir 'liner.exe'
Write-Host "Liner 目录：$LinerDir"

Write-Step '2/6 关闭运行中的 Liner 与内置胶囊'
Stop-LinerAndEmbeddedCapsule $CapsuleDir

Write-Step '3/6 检查并维护原始 app.asar 备份'
if (-not (Test-Path -LiteralPath $BackupDir)) { New-Item -ItemType Directory -Path $BackupDir | Out-Null }
$currentMeta = Inspect-Asar $TargetAsar
Write-Host ("当前安装的 Liner 版本：{0}（已打补丁：{1}）" -f $currentMeta.version, $currentMeta.patched)

if (-not (Test-Path -LiteralPath $BackupAsar)) {
    if (-not $currentMeta.patched) {
        Copy-Item -LiteralPath $TargetAsar -Destination $BackupAsar -Force
        Write-Host "已备份原始 app.asar 到：$BackupAsar"
    } else {
        $legacyCandidates = @(
            (Join-Path $RepoRoot 'app.asar.backup'),
            (Join-Path $RepoRoot 'bridge\app.asar.backup'),
            (Join-Path $RepoRoot 'lyrics\app.asar.backup'),
            (Join-Path $RepoRoot 'playlist\app.asar.backup'),
            (Join-Path $env:USERPROFILE 'liner-patch\app.asar.backup')
        )
        $picked = $null
        foreach ($cand in $legacyCandidates) {
            if (Test-Path -LiteralPath $cand -PathType Leaf) {
                try {
                    $m = Inspect-Asar $cand
                    if (-not $m.patched -and $m.version -eq $currentMeta.version) { $picked = $cand; break }
                } catch {}
            }
        }
        if ($picked) {
            Copy-Item -LiteralPath $picked -Destination $BackupAsar -Force
            Write-Host "已复用现有纯净备份 ($picked) -> $BackupAsar"
        } else {
            Copy-Item -LiteralPath $TargetAsar -Destination $BackupAsar -Force
            Write-Host "[提示] 当前 app.asar 已打过补丁且未找到未修改备份，已先将当前包备份到 $BackupAsar（将在此基础上增量升级）。" -ForegroundColor Yellow
        }
    }
} elseif (-not $currentMeta.patched) {
    $bakMeta = Inspect-Asar $BackupAsar
    if ($bakMeta.version -ne $currentMeta.version) {
        Copy-Item -LiteralPath $TargetAsar -Destination $BackupAsar -Force
        Write-Host "检测到 Liner 已更新（$($bakMeta.version) -> $($currentMeta.version)），已刷新原始备份。"
    }
}

$WorkDir = Join-Path ([IO.Path]::GetTempPath()) ("liner-zh-cn-install-" + [Guid]::NewGuid().ToString('N').Substring(0, 8))
$ExtractDir = Join-Path $WorkDir 'app_extracted'
$PackedAsar = Join-Path $WorkDir 'app.asar'
New-Item -ItemType Directory -Path $WorkDir -Force | Out-Null

try {
    Write-Step '4/6 解包并按顺序注入补丁'
    & npx --yes @electron/asar extract $BackupAsar $ExtractDir
    if ($LASTEXITCODE -ne 0) { throw '解包 app.asar 失败' }

    $extractMeta = Inspect-Asar $BackupAsar
    if (-not $SkipZh) {
        if (-not $extractMeta.patched) {
            Write-Host '  -> 注入简体中文汉化...'
            & node (Join-Path $RepoRoot 'inject.js') $ExtractDir
            if ($LASTEXITCODE -ne 0) { throw '汉化注入失败' }
        } else {
            Write-Host '  -> 跳过汉化（基准包已含补丁，避免重复触发检测）'
        }
    }
    if (-not $SkipLyrics) {
        Write-Host '  -> 注入歌词增强（网易云音乐 + LRCLIB）...'
        & node (Join-Path $RepoRoot 'lyrics\lyrics_inject.js') $ExtractDir
        if ($LASTEXITCODE -ne 0) { throw '歌词增强注入失败' }
    }
    if (-not $SkipPlaylist) {
        Write-Host '  -> 注入歌单导入增强（网易云 / QQ 音乐）...'
        & node (Join-Path $RepoRoot 'playlist\playlist_inject.js') $ExtractDir
        if ($LASTEXITCODE -ne 0) { throw '歌单导入注入失败' }
    }
    if (-not $SkipCapsule) {
        Write-Host '  -> 注入内置任务栏胶囊桥接与设置界面（v2）...'
        & node (Join-Path $RepoRoot 'bridge\bridge_inject.js') $ExtractDir
        if ($LASTEXITCODE -ne 0) { throw '内置胶囊桥接注入失败' }
    }

    Write-Host '  -> 重新打包 app.asar...'
    & npx --yes @electron/asar pack $ExtractDir $PackedAsar
    if ($LASTEXITCODE -ne 0) { throw '重新打包 app.asar 失败' }

    Copy-Item -LiteralPath $PackedAsar -Destination $TargetAsar -Force
    Write-Host "[OK] 已写入：$TargetAsar" -ForegroundColor Green

    if (-not $SkipCapsule) {
        Write-Step '5/6 部署瘦身伴生任务栏胶囊（resources\capsule）'
        $zipFile = Resolve-CapsulePackage $CapsuleZip $WorkDir
        if (Test-Path -LiteralPath $CapsuleDir) {
            Remove-Item -LiteralPath $CapsuleDir -Recurse -Force
        }
        New-Item -ItemType Directory -Path $CapsuleDir -Force | Out-Null
        Expand-Archive -LiteralPath $zipFile -DestinationPath $CapsuleDir -Force
        $exeCheck = Join-Path $CapsuleDir 'AFMediaBar.exe'
        if (-not (Test-Path -LiteralPath $exeCheck -PathType Leaf)) {
            throw "解压后的目录缺少 AFMediaBar.exe：$CapsuleDir"
        }
        Write-Host "[OK] 内置任务栏胶囊已部署到：$CapsuleDir" -ForegroundColor Green
    } else {
        Write-Step '5/6 已跳过胶囊部署（-SkipCapsule）'
    }

    Write-Step '6/6 完成'
    Write-Host '全部安装完成！' -ForegroundColor Green
    Write-Host '  - 启动 Liner 后任务栏胶囊会自动出现，关闭 Liner 时自动退出，不显示多余托盘图标。'
    Write-Host '  - 在 Liner「设置 -> 悬浮窗」顶部可随时开关任务栏胶囊或打开胶囊外观设置。'
    Write-Host '  - 如需完整还原原版，运行根目录 restore-all.bat 即可。'

    if (-not $NoRestart -and (Test-Path -LiteralPath $LinerExe -PathType Leaf)) {
        Write-Host '正在以普通用户权限启动 Liner...'
        Start-Process -FilePath 'explorer.exe' -ArgumentList "`"$LinerExe`""
    }
} finally {
    if (Test-Path -LiteralPath $WorkDir) {
        Remove-Item -LiteralPath $WorkDir -Recurse -Force -ErrorAction SilentlyContinue
    }
}
