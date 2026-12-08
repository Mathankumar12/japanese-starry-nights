@echo off
cd /d "%~dp0"
echo Starting Japanese Autumn Garden 3D experience...
echo Opening http://localhost:5173 in your browser...
start "" http://localhost:5173
npm run dev -- --port 5173
pause
