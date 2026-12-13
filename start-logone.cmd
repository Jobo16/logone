@echo off
chcp 65001 >nul
setlocal enabledelayedexpansion
cd /d "%~dp0"

echo logone - 本机 AI 会话资料库
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo [x] 未找到 Node.js。请安装 Node.js 24 或更新版本：https://nodejs.org
  pause
  exit /b 1
)

for /f "delims=" %%v in ('node -p "process.versions.node.split('.')[0]"') do set "NODE_MAJOR=%%v"
if !NODE_MAJOR! LSS 24 (
  echo [x] 当前 Node.js 主版本为 v!NODE_MAJOR!，本项目需要 24 或更新版本。
  echo     装好新版后重开一个终端再运行本脚本。
  pause
  exit /b 1
)

if not exist "node_modules" (
  echo 首次运行，正在安装依赖...
  call npm install || goto failed
)

if not exist "public\ui\index.html" (
  echo 首次运行，正在构建工作台...
  call npm run build:ui || goto failed
)

if exist "node_modules\electron\path.txt" (
  echo 启动桌面版...
  call npm run desktop
  goto done
)

echo 启动本地服务...
rem Serve directly: public\ui is already built above, and `npm start` would
rem rebuild it through prestart on every launch.
start "logone" /min cmd /c "node src\server.js"
set /a TRIES=0
:wait
ping -n 2 127.0.0.1 >nul
curl -fs -o nul "http://127.0.0.1:47821/api/state" 2>nul
if not errorlevel 1 goto ready
set /a TRIES+=1
if !TRIES! LSS 30 goto wait
echo [!] 服务启动较慢，请手动打开 http://127.0.0.1:47821
goto done

:ready
echo 已就绪：http://127.0.0.1:47821
start "" "http://127.0.0.1:47821"
goto done

:failed
echo [x] 启动失败，请查看上方输出。
pause
exit /b 1

:done
endlocal
