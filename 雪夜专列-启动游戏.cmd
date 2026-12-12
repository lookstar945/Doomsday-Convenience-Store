@echo off
setlocal
cd /d "%~dp0"
set "PORT=4178"
set "HOST=127.0.0.1"
powershell -NoProfile -Command "try { if ((Invoke-WebRequest -UseBasicParsing -TimeoutSec 2 http://127.0.0.1:4178/).Content.Contains('dhs1-launcher')) { exit 0 } } catch {} exit 1"
if not errorlevel 1 goto ready
if not exist "node_modules\tsx" call npm.cmd ci
if not exist "dist-express\index.html" call npm.cmd run build:express
if not exist "dist-express\index.html" goto fail
start "Last Shop 0.5 local server" /min node --import tsx server/index.ts --express
timeout /t 2 /nobreak >nul
:ready
start "" "http://127.0.0.1:4178/"
exit /b
:fail
echo Failed to start. Please install Node.js and run npm ci and npm run build:express.
pause
