@echo off
title Nico
cd /d "%~dp0"
if not exist "bot\telegram.js" goto unzip
where node >nul 2>nul
if errorlevel 1 goto nonode
node "bot\telegram.js"
echo.
echo Nico has stopped. Double-click this file to wake her again.
pause
exit /b

:unzip
echo Unzip the folder first.
echo Close this window, right-click the zip file, and choose Extract All.
echo Then open the new folder and double-click this file again.
echo.
pause
exit /b

:nonode
echo Nico needs a free program called Node.js.
echo The download page will open now. Install it with the normal choices.
echo When it is finished, double-click this file again.
echo.
pause
start "" "https://nodejs.org/en/download"
exit /b
