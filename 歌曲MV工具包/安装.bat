@echo off
rem Song MV toolkit installer for Windows: double-click this file.
rem It checks what is already installed and asks before installing anything.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0setup\setup-windows.ps1"
pause
