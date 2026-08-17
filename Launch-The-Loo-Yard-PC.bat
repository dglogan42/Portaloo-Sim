@echo off
title The Loo Yard
cd /d "%~dp0www"

set "GAME=%cd%\index.html"
set "URL=file:///%GAME:\=/%"

echo Starting The Loo Yard (offline portaloo hire sim)...
echo.

where msedge >nul 2>&1
if %ERRORLEVEL%==0 (
  start "" msedge --app="%URL%" --disable-features=msEdgeSidebar
  goto :done
)

if exist "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" (
  start "" "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" --app="%URL%"
  goto :done
)

if exist "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe" (
  start "" "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe" --app="%URL%"
  goto :done
)

where chrome >nul 2>&1
if %ERRORLEVEL%==0 (
  start "" chrome --app="%URL%"
  goto :done
)

if exist "%ProgramFiles%\Google\Chrome\Application\chrome.exe" (
  start "" "%ProgramFiles%\Google\Chrome\Application\chrome.exe" --app="%URL%"
  goto :done
)

if exist "%LocalAppData%\Google\Chrome\Application\chrome.exe" (
  start "" "%LocalAppData%\Google\Chrome\Application\chrome.exe" --app="%URL%"
  goto :done
)

echo Edge/Chrome not found — opening default browser...
start "" "%GAME%"

:done
exit /b 0
