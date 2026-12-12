@echo off
setlocal
cd /d "%~dp0"
title Last Shop 1.0 LAN
set "CHECK="
if "%~1"=="--verify" (
  set "CHECK=--verify"
  goto launch
)
powershell.exe -NoProfile -Command "try { if ((Invoke-WebRequest -UseBasicParsing -TimeoutSec 2 http://127.0.0.1:4189/).Content.Contains('dhs1-launcher')) { exit 0 } } catch {} exit 1"
if not errorlevel 1 (
  start "" "http://127.0.0.1:4189/"
  exit /b 0
)
:launch
if not exist "node_modules\tsx" call npm.cmd ci
if not exist "node_modules\tsx" goto fail
if not exist "dist-release\index.html" call npm.cmd run build:release
if not exist "dist-release\index.html" goto fail
node --import tsx server/index.ts --release --lan --open %CHECK%
if defined CHECK exit /b %errorlevel%
if not errorlevel 1 exit /b 0
:fail
echo Check Node.js and run npm ci and npm run build:release in the game folder.
pause
exit /b 1
