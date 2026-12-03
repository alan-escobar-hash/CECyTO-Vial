@echo off
cd /d "%~dp0"
start "Servidor CECyTO Vial" cmd /k "python -m http.server 5500 --bind 127.0.0.1"
timeout /t 2 /nobreak >nul
start "" "http://127.0.0.1:5500/index.html"
