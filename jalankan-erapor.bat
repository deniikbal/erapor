@echo off
title eRapor KESISWAAN
cd /d D:\KESISWAAN\projek\erapor
call pnpm sync
if errorlevel 1 echo [!] Sync gagal - cek .env (LOCAL_DB_*) lalu jalankan ulang.
call pnpm dev
pause
