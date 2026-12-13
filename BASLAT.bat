@echo off
cd /d "%~dp0"
echo Karsiyaka 3D Tur
echo Tarayicida su adresi acin: http://127.0.0.1:8091
echo Bu pencere acik kalmalidir. Durdurmak icin Ctrl+C.
echo.
where py >nul 2>nul
if errorlevel 1 goto use_python
py sunucu.py
goto done
:use_python
python sunucu.py
:done
pause
