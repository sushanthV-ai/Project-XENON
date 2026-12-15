@echo off
title Project XENON - Namma Bengaluru 3D (Intel OpenVINO Offline)
cd /d "%~dp0backend"
if not exist ".venv\Scripts\python.exe" (
    echo Creating Python virtual environment and installing dependencies...
    python -m venv .venv
    .venv\Scripts\python.exe -m pip install -r requirements.txt
)
echo Starting Project XENON on http://127.0.0.1:8000 ...
start "" http://127.0.0.1:8000/
.venv\Scripts\uvicorn.exe app.main:app --host 127.0.0.1 --port 8000
pause
