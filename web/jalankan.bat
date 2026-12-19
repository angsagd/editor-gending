@echo off
rem Menjalankan GND Bali versi web di Windows: klik dua kali berkas ini.
cd /d "%~dp0"
set PORT=8765
set URL=http://127.0.0.1:%PORT%

where py >nul 2>nul && (set PY=py -3) || (
  where python >nul 2>nul && (set PY=python) || (
    echo Python 3 tidak ditemukan. Pasang dari https://www.python.org/downloads/ lalu coba lagi.
    pause
    exit /b 1
  )
)

echo GND Bali berjalan di %URL%
echo Biarkan jendela ini terbuka selama memakai editor. Tutup jendela ini untuk berhenti.
rem buka browser 2 detik kemudian, setelah server siap
start "" /b cmd /c "timeout /t 2 /nobreak >nul & start %URL%"
%PY% -m http.server %PORT% --bind 127.0.0.1
pause
