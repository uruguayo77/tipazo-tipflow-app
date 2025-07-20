@echo off
echo ====================================
echo Firebase MCP Setup
echo ====================================

echo Installing Firebase CLI...
npm install -g firebase-tools

echo Installing Firebase MCP Server...
npm install -g @firebase/mcp-server

echo Installing Firebase Admin SDK...
npm install firebase-admin

echo ====================================
echo Firebase MCP Setup Complete!
echo ====================================
echo.
echo Следующие шаги:
echo 1. Войдите в Firebase: firebase login
echo 2. Создайте service account key в Firebase Console
echo 3. Обновите .cursor/mcp.json с вашими данными
echo 4. Скопируйте переменные из firebase-env-template.txt в .env
echo ====================================
pause 