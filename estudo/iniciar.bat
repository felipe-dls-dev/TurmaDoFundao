@echo off
rem Abre o material de estudo em http://localhost:8765 (servidor local, nada sai do seu computador).
rem Feche a janela (ou Ctrl+C) para parar. O progresso fica salvo no navegador.
cd /d "%~dp0"
set PORTA=8765
echo.
echo  Arquiteto de IA em 14 dias
echo  Servindo em http://localhost:%PORTA%/index.html   (Ctrl+C para parar)
echo.
start "" "http://localhost:%PORTA%/index.html"
where python >nul 2>nul
if %errorlevel%==0 (
  python -m http.server %PORTA%
) else (
  py -m http.server %PORTA%
)
