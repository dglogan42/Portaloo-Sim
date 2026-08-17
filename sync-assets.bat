@echo off
cd /d "%~dp0"
xcopy /E /I /Y "www\*" "android\app\src\main\assets\www\"
echo Synced www -^> android assets
