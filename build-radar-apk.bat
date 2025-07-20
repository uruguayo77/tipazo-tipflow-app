@echo off
echo ====================================
echo RADAR APK Builder
echo ====================================

echo Building React project...
call npm run build
if %errorlevel% neq 0 (
    echo Build failed!
    pause
    exit /b 1
)

echo Syncing with Capacitor...
call npx cap sync android
if %errorlevel% neq 0 (
    echo Capacitor sync failed!
    pause
    exit /b 1
)

:: Переходим в папку android
cd android

echo Building Release APK...
call gradlew assembleRelease
if %errorlevel% neq 0 (
    echo APK build failed!
    pause
    exit /b 1
)

:: Устанавливаем имя файла
set "apk_name=Radar v1.0.0 - Push test.apk"

echo Copying APK to Desktop...
copy "app\build\outputs\apk\release\app-release.apk" "C:\Users\ASUS\Desktop\%apk_name%"

echo ====================================
echo APK built successfully!
echo File: %apk_name%
echo Location: C:\Users\ASUS\Desktop\
echo ====================================
pause