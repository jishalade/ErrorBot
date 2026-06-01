#!/bin/bash
echo ""
echo "=========================================="
echo " ErrorBot - AI Error Resolution Chatbot"
echo " Powered by Groq AI + sql.js"
echo "=========================================="
echo ""

command -v node &>/dev/null || { echo "❌ Node.js not found. Install from https://nodejs.org"; exit 1; }

[ -f backend/.env ] || { echo "❌ backend/.env missing. Run: cp backend/.env.example backend/.env"; exit 1; }
grep -q "your_groq_api_key_here" backend/.env && { echo "❌ Set your GROQ_API_KEY in backend/.env"; exit 1; }

echo "📦 Installing backend packages..."
cd backend && npm install && cd ..

echo "📦 Installing frontend packages..."
cd frontend && npm install && cd ..

echo ""
echo "🚀 Launching servers..."
cd backend && npm run dev &
BPID=$!
cd ..
sleep 3
cd frontend && npm start &
FPID=$!
cd ..

echo ""
echo "✅ ErrorBot is running!"
echo "   App: http://localhost:3000"
echo "   API: http://localhost:5000/api/health"
echo ""
echo "Press Ctrl+C to stop."
trap "kill $BPID $FPID 2>/dev/null; echo Stopped.; exit" INT
wait
