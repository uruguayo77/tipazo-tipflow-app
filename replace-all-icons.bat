@echo off
echo ================================
echo ЗАМЕНА ВСЕХ ИКОНОК RADAR
echo ================================

echo Заменяем иконки во всех mipmap папках...

:: mipmap-xhdpi
copy "radar-logo.png" "android\app\src\main\res\mipmap-xhdpi\ic_launcher.png"
copy "radar-logo.png" "android\app\src\main\res\mipmap-xhdpi\ic_launcher_round.png"
copy "radar-logo.png" "android\app\src\main\res\mipmap-xhdpi\ic_launcher_foreground.png"

:: mipmap-xxhdpi
copy "radar-logo.png" "android\app\src\main\res\mipmap-xxhdpi\ic_launcher.png"
copy "radar-logo.png" "android\app\src\main\res\mipmap-xxhdpi\ic_launcher_round.png"
copy "radar-logo.png" "android\app\src\main\res\mipmap-xxhdpi\ic_launcher_foreground.png"

:: mipmap-xxxhdpi
copy "radar-logo.png" "android\app\src\main\res\mipmap-xxxhdpi\ic_launcher.png"
copy "radar-logo.png" "android\app\src\main\res\mipmap-xxxhdpi\ic_launcher_round.png"
copy "radar-logo.png" "android\app\src\main\res\mipmap-xxxhdpi\ic_launcher_foreground.png"

echo.
echo Обновляем публичные иконки...
copy "radar-logo.png" "public\app-icon.png"
copy "radar-logo.png" "public\favicon.png"

echo.
echo Обновляем background для adaptive icon...
echo ^<?xml version="1.0" encoding="utf-8"?^> > "android\app\src\main\res\values\ic_launcher_background.xml"
echo ^<resources^> >> "android\app\src\main\res\values\ic_launcher_background.xml"
echo     ^<color name="ic_launcher_background"^>#000000^</color^> >> "android\app\src\main\res\values\ic_launcher_background.xml"
echo ^</resources^> >> "android\app\src\main\res\values\ic_launcher_background.xml"

echo.
echo ================================
echo ВСЕ ИКОНКИ ЗАМЕНЕНЫ!
echo ================================
pause 