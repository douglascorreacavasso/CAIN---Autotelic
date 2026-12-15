@echo off
cd /d "%~dp0.."
where py >nul 2>&1
if errorlevel 1 (
 echo Python 3 nao localizado. Instale Python 3 e o launcher py.
 pause
 exit /b 1
)
if not exist ".venv\Scripts\python.exe" py -3 -m venv .venv
if errorlevel 1 goto fail
".venv\Scripts\python.exe" -c "import webview, pypdf" >nul 2>&1
if errorlevel 1 ".venv\Scripts\python.exe" -m pip install -r requirements.txt
if errorlevel 1 goto fail
".venv\Scripts\python.exe" programa\desktop\desktop.py
if errorlevel 1 goto fail
exit /b 0
:fail
echo Nao foi possivel iniciar. Verifique a mensagem acima.
pause
exit /b 1
