@echo off
echo Запуск приложения...
echo.
echo Сервер будет доступен по адресу: http://localhost:5173
echo.
echo Откройте браузер и перейдите по адресу: http://localhost:5173
echo.
npx vite --port 5173 --host localhost --open
pause 