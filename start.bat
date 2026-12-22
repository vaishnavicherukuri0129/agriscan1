@echo off
chcp 65001 >nul
title Scan2Farm AI Server
cd /d "%~dp0"

set "PY_CMD="
if exist "backend\.venv\Scripts\python.exe" (
  set "PY_CMD=backend\.venv\Scripts\python.exe"
) else if exist "%LOCALAPPDATA%\Programs\Python\Python314\python.exe" (
  set "PY_CMD=%LOCALAPPDATA%\Programs\Python\Python314\python.exe"
) else (
  where py >nul 2>&1 && set "PY_CMD=py"
)

if "%PY_CMD%"=="" (
  where python >nul 2>&1 && set "PY_CMD=python"
)

if "%PY_CMD%"=="" (
  echo [Scan2Farm AI] Python was not found.
  echo Install Python 3.12+ from https://www.python.org/downloads/ and run:
  echo   pip install flask flask-cors pillow numpy
  pause
  exit /b 1
)

"%PY_CMD%" -c "import flask, flask_cors, numpy, PIL" >nul 2>&1
if errorlevel 1 (
  echo [Scan2Farm AI] Missing required Python packages.
  echo Installing flask flask-cors pillow numpy ...
  "%PY_CMD%" -m pip install flask flask-cors pillow numpy
  if errorlevel 1 (
    echo [Scan2Farm AI] Failed to install dependencies. Please run manually:
    echo   "%PY_CMD%" -m pip install flask flask-cors pillow numpy
    pause
    exit /b 1
  )
)

set "PYTHONUTF8=1"
echo Starting Scan2Farm AI at http://127.0.0.1:5000 using "%PY_CMD%" ...
start "" /b cmd /c "timeout /t 2 /nobreak >nul && start http://127.0.0.1:5000"
"%PY_CMD%" backend\app.py
pause
