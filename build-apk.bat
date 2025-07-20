@echo off
echo ====================================
echo RADAR APK Builder
echo ====================================

:: Получаем текущую дату и время для имени файла
for /f "tokens=2 delims==" %%a in ('wmic OS Get localdatetime /value') do set "dt=%%a"
set "YY=%dt:~2,2%" & set "YYYY=%dt:~0,4%" & set "MM=%dt:~4,2%" & set "DD=%dt:~6,2%"
set "HH=%dt:~8,2%" & set "Min=%dt:~10,2%" & set "Sec=%dt:~12,2%"
set "datestamp=%DD%-%MM%-%YY%_%HH%-%Min%"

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

echo Building APK...
call gradlew assembleDebug
if %errorlevel% neq 0 (
    echo APK build failed!
    pause
    exit /b 1
)

:: Создаем имя файла с датой и версией
set "apk_name=RADAR-v1.0.2_%datestamp%.apk"

echo Copying APK to Desktop...
if not exist "C:\Users\ASUS\Desktop\RADAR-APK-Builds" mkdir "C:\Users\ASUS\Desktop\RADAR-APK-Builds"
copy "app\build\outputs\apk\debug\app-debug.apk" "C:\Users\ASUS\Desktop\RADAR-APK-Builds\%apk_name%"

echo ====================================
echo APK built successfully!
echo File: %apk_name%
echo Location: C:\Users\ASUS\Desktop\RADAR-APK-Builds\
echo ====================================
pause 