@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul || (echo Installer Node.js 24 LTS depuis https://nodejs.org puis relancer. & pause & exit /b 1)
node -e "if(Number(process.versions.node.split('.')[0])<22)process.exit(1)" || (echo Installer Node.js 24 LTS. & pause & exit /b 1)
call npm ci --no-audit --no-fund --ignore-scripts
if errorlevel 1 goto fin
call npm test
if errorlevel 1 goto fin
call npm run installer
:fin
pause

