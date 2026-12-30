@echo off
title Remove GGO mods
cd /d "%~dp0"
if not exist "tools\install.ps1" goto unzip
powershell -NoProfile -ExecutionPolicy Bypass -File "tools\install.ps1" -Uninstall
echo.
pause
exit /b

:unzip
echo Unzip the folder first.
echo Close this window, right-click the zip file, and choose Extract All.
echo Then open the new folder and double-click this file again.
echo.
pause
exit /b
