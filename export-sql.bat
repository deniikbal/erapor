@echo off
title Export SQL eRapor
cd /d D:\KESISWAAN\projek\erapor
node --env-file=.env scripts/export-sql.mjs
if errorlevel 1 goto :err
for /f "delims=" %%F in ('dir /b /od backup\erapor-*.sql') do set "SQL=%%F"
%SystemRoot%\System32\tar.exe -a -c -f "backup\%SQL:.sql=.zip%" -C backup "%SQL%"
echo Hasil: backup\%SQL:.sql=.zip%
pause
exit /b 0
:err
echo Export gagal - cek DB lokal eRapor jalan (port 54945).
pause
