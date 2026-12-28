@echo off
setlocal
cd /d "%~dp0"
if not exist builds\main.json (
  echo Missing staged fixtures. See README.md.
  exit /b 1
)
where py >nul 2>nul
if errorlevel 1 (
  python -m venv .venv
) else (
  py -3 -m venv .venv
)
if errorlevel 1 goto fail
.venv\Scripts\python.exe -m pip install --disable-pip-version-check -r requirements.txt
if errorlevel 1 goto fail
set "OUT=results-%RANDOM%-%RANDOM%"
.venv\Scripts\python.exe bench.py builds "%OUT%"
if errorlevel 1 goto fail
echo Results in %OUT%\summary.json
pause
exit /b 0
:fail
echo Incomplete test. See errors above.
pause
exit /b 1
