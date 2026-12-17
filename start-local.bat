@echo off
title BizHub
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed. Get it from https://nodejs.org and run this again.
  pause
  exit /b 1
)

echo Checking server packages...
pushd server
call npm install --no-audit --no-fund
if errorlevel 1 goto failed
popd

echo Checking client packages...
pushd client
call npm install --no-audit --no-fund
if errorlevel 1 goto failed
popd

start "BizHub server" /d "%~dp0server" cmd /k npm run dev
start "BizHub client" /d "%~dp0client" cmd /k npm run dev -- --open
exit /b 0

:failed
echo.
echo Installing packages failed. See the message above.
pause
exit /b 1
