@echo off
echo.
echo  ==========================================
echo   ErrorBot - AI Error Resolution Chatbot
echo   Powered by GROQ AI + sql.js (no C++ needed)
echo  ==========================================
echo.

where node >nul 2>&1
if %errorlevel% neq 0 (
  echo ERROR: Node.js not found.
  echo Install from https://nodejs.org  (choose v18 or v20 LTS)
  pause & exit /b 1
)

if not exist backend\.env (
  echo ERROR: backend\.env not found.
  echo Steps:
  echo   1. Copy backend\.env.example  to  backend\.env
  echo   2. Open backend\.env and paste your GROQ_API_KEY
  pause & exit /b 1
)

findstr /c:"your_groq_api_key_here" backend\.env >nul 2>&1
if %errorlevel% equ 0 (
  echo ERROR: Please update GROQ_API_KEY in backend\.env
  echo Get your free key at https://console.groq.com
  pause & exit /b 1
)

echo [1/2] Installing backend packages (no C++ build tools needed)...
cd backend
npm install
if %errorlevel% neq 0 ( echo npm install failed. & pause & exit /b 1 )
cd ..

echo [2/2] Installing frontend packages...
cd frontend
npm install
if %errorlevel% neq 0 ( echo npm install failed. & pause & exit /b 1 )
cd ..

echo.
echo Starting backend on port 5000...
start "ErrorBot Backend" cmd /k "cd backend && npm run dev"

timeout /t 4 /nobreak >nul

echo Starting frontend on port 3000...
start "ErrorBot Frontend" cmd /k "cd frontend && npm start"

echo.
echo  ✅ ErrorBot is starting up!
echo     App:     http://localhost:3000
echo     API:     http://localhost:5000/api/health
echo.
echo  Close the two opened windows to stop the servers.
pause
