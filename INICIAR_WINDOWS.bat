@echo off
setlocal
pushd "%~dp0" || exit /b 1
if not exist "scripts\INICIAR_WINDOWS.bat" (
  echo Codigo incompleto. Baixe e extraia o ZIP inteiro, ou use o instalador EXE oficial.
  echo https://github.com/douglascorreacavasso/CAIN---Autotelic/releases/download/v2.0.0-alpha.10/CAIN-Autotelic-Setup-x64.exe
  pause
  popd
  exit /b 1
)
call "scripts\INICIAR_WINDOWS.bat"
set "RC=%ERRORLEVEL%"
popd
exit /b %RC%
