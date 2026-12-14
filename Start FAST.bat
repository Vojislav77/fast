@echo off
cd /d "%~dp0"
if exist "release\FAST-Portable.exe" (
  start "" "release\FAST-Portable.exe"
  exit /b 0
)
if not exist "node_modules" (
  echo Installing dependencies...
  call npm install
)
if not exist "dist-electron\main.js" (
  echo Building application...
  call npm run build
)
start "" /b npm run start:fast
