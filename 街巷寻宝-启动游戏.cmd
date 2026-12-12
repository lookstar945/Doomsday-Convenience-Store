@echo off
setlocal
cd /d "%~dp0"
set "PORT=4176"
set "HOST=127.0.0.1"
powershell -NoProfile -Command "try { if ((Invoke-WebRequest -UseBasicParsing -TimeoutSec 2 http://127.0.0.1:4176/).Content.Contains('dhs1-launcher')) { exit 0 } } catch {} exit 1"
if not errorlevel 1 goto ready
if not exist "node_modules\tsx" call npm.cmd ci
if not exist "dist-lanes\index.html" call npm.cmd run build:lanes
if not exist "dist-lanes\index.html" goto fail
start "Last Shop 0.4 local server" /min node --import tsx server/index.ts --lanes
timeout /t 2 /nobreak >nul
:ready
start "" "http://127.0.0.1:4176/"
exit /b
:fail
echo Failed to start. Please install Node.js and run npm ci and npm run build:lanes.
pause
