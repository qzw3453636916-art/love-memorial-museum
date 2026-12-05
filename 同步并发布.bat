@echo off
chcp 936 >nul
setlocal
cd /d "%~dp0"
echo ============================================================
echo    同步根目录到 docs 并发布到 GitHub Pages
echo ============================================================
echo.
echo [1/4] 同步 index.html 与 assets ...
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "scripts\sync-docs.ps1"
if errorlevel 1 (
  echo 同步失败。
  pause
  exit /b 1
)
echo.
echo [2/4] 暂存更改 ...
git add -A
echo.
echo [3/4] 提交 ...
git diff --cached --quiet
if errorlevel 1 (
  git commit -m "sync docs and publish"
) else (
  echo 没有需要提交的更改。
)
echo.
echo [4/4] 推送 ...
if "%HTTPS_PROXY%"=="" (
  powershell.exe -NoProfile -Command "try{$c=[System.Net.Sockets.TcpClient]::new();if($c.ConnectAsync('127.0.0.1',10808).Wait(300) -and $c.Connected){$c.Close();exit 0};$c.Close();exit 1}catch{exit 1}"
  if not errorlevel 1 (
    set "HTTPS_PROXY=http://127.0.0.1:10808"
    set "HTTP_PROXY=http://127.0.0.1:10808"
  )
)
git push
if errorlevel 1 (
  echo.
  echo 推送失败，请检查网络或代理。
) else (
  echo.
  echo 已推送。网站将在 1~2 分钟内自动更新：
  echo https://our-galaxy-story.pages.dev/
  echo 备用：https://qzw3453636916-art.github.io/love-memorial-museum/
)
echo.
pause