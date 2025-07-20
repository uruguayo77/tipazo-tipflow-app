@echo off
echo ====================================
echo Starting Firebase MCP Server
echo ====================================

echo Checking Firebase login status...
firebase projects:list

echo.
echo Starting Firebase MCP Server...
echo MCP Server will run on background
echo.

npx @firebase/mcp-server

echo.
echo Firebase MCP Server started!
echo You can now use Firebase commands in Cursor
echo ====================================
pause 