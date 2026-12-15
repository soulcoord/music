@echo off
setlocal
cd /d "%~dp0"
title FOLIA Music Stage

set "HTML=%CD%\player.html"
set "BRIDGE=%TEMP%\immersive_music_bridge.py"

where py >nul 2>nul
if not errorlevel 1 (
  set "PY=py"
  goto :python_ok
)

where python >nul 2>nul
if not errorlevel 1 (
  set "PY=python"
  goto :python_ok
)

echo Python 3 was not found.
echo Please install Python 3 and enable "Add Python to PATH".
pause
exit /b 1

:python_ok
%PY% -c "import requests" >nul 2>nul
if errorlevel 1 (
  echo Installing required package...
  %PY% -m pip install requests -q
  if errorlevel 1 (
    echo Failed to install requests.
    pause
    exit /b 1
  )
)

echo Starting FOLIA Bridge and checking /api/health...

powershell.exe -NoProfile -ExecutionPolicy Bypass -Command "$h=[IO.File]::ReadAllText($env:HTML); $m=[regex]::Match($h,'(?s)<script id=\"embedded-python-bridge\" type=\"application/octet-stream\">(.*?)</script>'); if(-not $m.Success){exit 2}; [IO.File]::WriteAllBytes($env:BRIDGE,[Convert]::FromBase64String($m.Groups[1].Value.Trim()))"
if errorlevel 1 (
  echo Failed to prepare local bridge.
  pause
  exit /b 1
)

set "PLAYER_ROOT=%CD%"
%PY% "%BRIDGE%"
if errorlevel 1 (
  echo Bridge did not become ready. See the message above.
  pause
)

del /q "%BRIDGE%" >nul 2>nul
endlocal
