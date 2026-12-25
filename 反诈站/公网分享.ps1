# 公网分享：起服务 + 开 Cloudflare 临时隧道，把链接复制到剪贴板
$ErrorActionPreference = "SilentlyContinue"
$root = Split-Path -Parent $MyInvocation.MyCommand.Path

function Find-Cloudflared {
  $cmd = Get-Command cloudflared -ErrorAction SilentlyContinue
  if ($cmd) { return $cmd.Source }
  $candidates = @(
    (Join-Path $env:ProgramFiles "cloudflared\cloudflared.exe"),
    (Join-Path ${env:ProgramFiles(x86)} "cloudflared\cloudflared.exe")
  )
  foreach ($p in $candidates) {
    if ($p -and (Test-Path $p)) { return $p }
  }
  return $null
}

function Find-Python {
  $pyCmd = Get-Command py -ErrorAction SilentlyContinue
  if ($pyCmd) { return @{ Exe = $pyCmd.Source; Args = @("-3", "server.py") } }
  $pythonCmd = Get-Command python -ErrorAction SilentlyContinue
  if ($pythonCmd -and $pythonCmd.Source -notmatch "WindowsApps\\python\.exe$") {
    return @{ Exe = $pythonCmd.Source; Args = @("server.py") }
  }
  $uvPy = Get-ChildItem -Path (Join-Path $env:APPDATA "uv\python") -Filter "python.exe" -Recurse -ErrorAction SilentlyContinue | Select-Object -First 1
  if ($uvPy) { return @{ Exe = $uvPy.FullName; Args = @("server.py") } }
  return $null
}

$cf = Find-Cloudflared
if (-not $cf) {
  Write-Host "找不到 cloudflared，请先安装 Cloudflare Tunnel (cloudflared)" -ForegroundColor Red
  Read-Host "按回车退出"
  exit 1
}

# 1. 读取 .env 中的 PORT（默认 8020）
$port = 8020
$envFile = Join-Path $root ".env"
if (Test-Path $envFile) {
  $mPort = Select-String -Path $envFile -Pattern '^\s*PORT\s*=\s*(\d+)' | Select-Object -First 1
  if ($mPort) { $port = [int]$mPort.Matches[0].Groups[1].Value }
}

# 2. 若端口已有本项目的旧 server.py 在跑，只停本项目进程；若被其他程序占用则立即中止
$existing = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue | Select-Object -ExpandProperty OwningProcess -Unique
foreach ($pidVal in $existing) {
  if ($pidVal -and $pidVal -gt 0) {
    $cim = Get-CimInstance Win32_Process -Filter "ProcessId = $pidVal" -ErrorAction SilentlyContinue
    $cmdLine = if ($cim) { [string]$cim.CommandLine } else { "" }
    $isThisProject = ($cmdLine -match 'server\.py') -and ($cmdLine -match [regex]::Escape($root) -or $cmdLine -match '反诈站')
    if ($isThisProject) {
      Write-Host "检测到本项目旧服务（PID $pidVal），正在重启以开启公网代理识别…" -ForegroundColor DarkGray
      Stop-Process -Id $pidVal -Force -ErrorAction SilentlyContinue
      Start-Sleep -Milliseconds 600
    } else {
      Write-Host "端口 $port 已被其他程序占用（PID $pidVal），为避免误杀或暴露错误服务已取消启动。请改用其他 PORT。" -ForegroundColor Red
      Read-Host "按回车退出"
      exit 1
    }
  }
}

$pyInfo = Find-Python
if (-not $pyInfo) {
  Write-Host "找不到 Python 3 环境，请先安装 Python" -ForegroundColor Red
  Read-Host "按回车退出"
  exit 1
}
Write-Host "正在启动本地服务（端口 $port）……" -ForegroundColor Cyan
$env:TRUST_PROXY = "cf"
$srvProc = Start-Process -FilePath $pyInfo.Exe -ArgumentList $pyInfo.Args -WorkingDirectory $root -WindowStyle Hidden -PassThru

# 健康检查：确认 /api/meta 返回本应用数据再开公网隧道
$ready = $false
for ($i = 0; $i -lt 20; $i++) {
  Start-Sleep -Milliseconds 500
  try {
    $resp = Invoke-WebRequest -UseBasicParsing -Uri "http://127.0.0.1:$port/api/meta" -TimeoutSec 2
    if ($resp.StatusCode -eq 200 -and $resp.Content -match '"story"') {
      $ready = $true
      break
    }
  } catch {}
}
if (-not $ready) {
  Write-Host "本地服务未能通过健康检查（http://127.0.0.1:$port/api/meta），已取消开启公网隧道。" -ForegroundColor Red
  if ($srvProc -and -not $srvProc.HasExited) { Stop-Process -Id $srvProc.Id -Force -ErrorAction SilentlyContinue }
  Read-Host "按回车退出"
  exit 1
}
Write-Host "提示：公网链接开启后任何拿到链接的人均可访问，关闭本窗口或按 Ctrl+C 即可立即停止分享。" -ForegroundColor Yellow

# 3. 开隧道，失败就重试
$log = Join-Path $env:TEMP "cf-share.log"
$url = $null
$p = $null

try {
  for ($attempt = 1; $attempt -le 4; $attempt++) {
    if (Test-Path $log) { Remove-Item $log -Force }
    Write-Host "第 $attempt 次尝试开通道……" -ForegroundColor Cyan
    $p = Start-Process -FilePath $cf -ArgumentList "tunnel","--url","http://127.0.0.1:$port","--no-autoupdate" -RedirectStandardError $log -RedirectStandardOutput ($log + ".out") -WindowStyle Hidden -PassThru

    for ($i = 0; $i -lt 45; $i++) {
      Start-Sleep -Seconds 1
      if (Test-Path $log) {
        $m = Select-String -Path $log -Pattern 'https://(?!api\.)[a-z0-9-]{6,}\.trycloudflare\.com' -AllMatches
        if ($m) { $url = $m.Matches[0].Value; break }
      }
    }
    if ($url) { break }
    Stop-Process -Id $p.Id -Force -ErrorAction SilentlyContinue
    Start-Sleep -Seconds 3
  }

  if (-not $url) {
    Clear-Host
    Write-Host ""
    Write-Host "  通道没连上。Cloudflare 的免费通道时不时抽风，再点一次通常就好了。" -ForegroundColor Red
    Write-Host "  日志：" $log -ForegroundColor DarkGray
    Write-Host ""
    Read-Host "按回车退出"
    exit 1
  }

  # 4. 亮出来 + 复制
  $url | Set-Clipboard
  Clear-Host
  Write-Host ""
  Write-Host "  这个链接发给别人就能打开（已经复制到剪贴板）：" -ForegroundColor Green
  Write-Host ""
  Write-Host "  $url" -ForegroundColor Yellow
  Write-Host ""
  Write-Host "  手机、别的电脑都能看，不用跟你同一个 WiFi。" -ForegroundColor Gray
  Write-Host "  关掉这个窗口 = 链接失效；电脑关机也会失效。" -ForegroundColor Gray
  Write-Host "  每次重新打开，链接都会换一个新的。" -ForegroundColor Gray
  Write-Host ""
  Start-Process $url
  Write-Host "  按 Ctrl+C 关闭分享" -ForegroundColor DarkGray
  Write-Host ""
  Wait-Process -Id $p.Id
} finally {
  if ($p -and -not $p.HasExited) { Stop-Process -Id $p.Id -Force -ErrorAction SilentlyContinue }
  if ($srvProc -and -not $srvProc.HasExited) { Stop-Process -Id $srvProc.Id -Force -ErrorAction SilentlyContinue }
}
