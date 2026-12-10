@echo off
rem FootPoloy : installe, compile au premier lancement, puis ouvre le jeu dans le navigateur.
cd /d "%~dp0"
where node >nul 2>nul || (echo Node.js est necessaire : https://nodejs.org & pause & exit /b 1)
if not exist node_modules call npm install
if not exist dist\index.html call npm run build
npx vite preview --port 4173 --open
