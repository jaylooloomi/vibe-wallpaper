@echo off
setlocal
cd /d "%~dp0"
title Vibe Wallpaper - GPU Benchmark
if not exist "runtime\python.exe" goto missing
if not exist "builds\main.json" goto missing
echo Vibe Wallpaper - GPU Benchmark
echo 12 cold starts and 4 diagnostic runs. Keep Edge visible and do not close its windows.
echo Your local HTML report opens automatically when the test finishes.
"runtime\python.exe" -X utf8 -B "portable.py"
if errorlevel 1 pause
exit /b
:missing
echo Extract the entire Windows portable ZIP to a local folder first.
pause
exit /b 1
