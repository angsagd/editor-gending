#!/bin/bash
# Menjalankan GND Bali versi web di macOS/Linux: klik dua kali (macOS) atau jalankan ./jalankan.command
cd "$(dirname "$0")" || exit 1
PORT="${PORT:-8765}"
URL="http://127.0.0.1:$PORT"

if ! command -v python3 >/dev/null 2>&1; then
  echo "Python 3 tidak ditemukan. Pasang dari https://www.python.org/downloads/ lalu coba lagi."
  read -r -p "Tekan Enter untuk menutup..." _
  exit 1
fi

echo "GND Bali berjalan di $URL"
echo "Biarkan jendela ini terbuka selama memakai editor. Tekan Ctrl+C untuk berhenti."
( sleep 1; if command -v open >/dev/null 2>&1; then open "$URL"; elif command -v xdg-open >/dev/null 2>&1; then xdg-open "$URL"; fi ) &
exec python3 -m http.server "$PORT" --bind 127.0.0.1
