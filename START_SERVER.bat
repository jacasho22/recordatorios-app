@echo off
echo ========================================
echo     RECORDATORIOS PWA - SERVIDOR LOCAL
echo ========================================
echo.
echo Iniciando servidor en puerto 8000...
echo.
echo Abre tu navegador en:
echo   http://localhost:8000
echo.
echo Para probar en iPhone (misma red WiFi):
echo   1. Obtén tu IP: ipconfig
echo   2. En iPhone Safari: http://TU-IP:8000
echo.
echo Presiona Ctrl+C para detener el servidor
echo ========================================
echo.

python -m http.server 8000

pause
