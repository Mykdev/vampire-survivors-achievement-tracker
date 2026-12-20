@echo off
cd /d "%~dp0"
where py >nul 2>nul
if errorlevel 1 (
  python tracker.py
) else (
  py -3 tracker.py
)
if errorlevel 1 pause
