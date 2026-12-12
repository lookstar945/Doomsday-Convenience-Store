@echo off
setlocal
cd /d "%~dp0"
set "HOST=0.0.0.0"
set "PORT=4187"
if not exist "node_modules\tsx" call npm.cmd ci
if not exist "dist-carnival\index.html" call npm.cmd run build:carnival
if not exist "dist-carnival\index.html" goto fail
echo Local game: http://127.0.0.1:4187/
echo Use only on a trusted LAN. Close this window to stop sharing.
node -e "for (const list of Object.values(require('node:os').networkInterfaces())) for (const n of list) if(!n.internal && n.family==='IPv4') console.log('LAN game: http://'+n.address+':4187/')"
node --import tsx server/index.ts --carnival --lan
exit /b
:fail
echo Failed to start. Please install Node.js and run npm ci and npm run build:carnival.
pause
