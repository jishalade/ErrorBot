# 🤖 ErrorBot — AI Error Resolution Chatbot (Groq Edition)

> ✅ **Windows-friendly** — uses `sql.js` (pure JavaScript SQLite). No C++ build tools or Visual Studio required.

---

## ⚡ Requirements

| Tool | Version | Download |
|------|---------|----------|
| Node.js | v18 or v20 LTS | https://nodejs.org |
| Groq API Key | Free | https://console.groq.com |

---

## 🚀 Setup in 3 Steps

### Step 1 — Get your FREE Groq API Key
1. Go to https://console.groq.com
2. Sign up / log in
3. Click **API Keys** → **Create API Key**
4. Copy the key (starts with `gsk_...`)

---

### Step 2 — Configure
```
1. Open the  errorbot_groq/backend/  folder
2. Copy  .env.example  →  rename it to  .env
3. Open .env and replace:
      GROQ_API_KEY=your_groq_api_key_here
   with your actual key:
      GROQ_API_KEY=gsk_xxxxxxxxxxxxxxxxxxxx
```

---

### Step 3 — Run

**Windows** — double-click `start.bat`

**Mac / Linux:**
```bash
chmod +x start.sh
./start.sh
```

**Manual (two terminals):**
```bash
# Terminal 1 — Backend
cd backend
npm install
npm run dev

# Terminal 2 — Frontend
cd frontend
npm install
npm start
```

---

## 🌐 Open the App
```
http://localhost:3000
```

---

## 📁 Project Structure
```
errorbot_groq/
├── backend/
│   ├── src/
│   │   ├── index.js          ← Express server (async DB init)
│   │   ├── db/database.js    ← sql.js SQLite (no C++ needed!)
│   │   └── routes/
│   │       ├── chat.js       ← Groq Vision + text AI + DB search
│   │       └── errors.js     ← CRUD for error knowledge base
│   └── .env.example
├── frontend/
│   └── src/
│       ├── pages/ChatPage.js
│       ├── pages/DatabasePage.js
│       ├── components/ChatMessage.js
│       ├── components/ChatInput.js
│       └── hooks/useChat.js
├── start.bat     ← Windows launcher
├── start.sh      ← Mac/Linux launcher
└── README.md
```

---

## 🤖 AI Models Used (Groq)

| Task | Model |
|------|-------|
| Screenshot analysis (Vision) | `llama-3.2-11b-vision-preview` |
| Resolution generation (Text) | `llama3-8b-8192` |

Both are **free** on Groq's generous free tier.

---

## ❓ Common Issues

**`npm install` fails?**
- Make sure you're using Node.js v18 or v20 (not v24 — too new for some packages)
- Run: `node --version` to check

**"Invalid API Key" error?**
- Double check your `.env` file has no spaces around the `=`
- Key should start with `gsk_`

**Port already in use?**
- Backend: change `PORT=5000` in `.env` to `PORT=5001`
- Frontend: React will auto-ask you to use a different port

**Vision not detecting error?**
- Make sure the error text is clearly visible (not too small)
- You can also just type the error message directly in the text box

---

## ➕ Adding Custom Errors to the Database

Via the UI → Click **"🗄️ Manage DB"** → **"+ Add Error"**

Via API:
```bash
curl -X POST http://localhost:5000/api/errors \
  -H "Content-Type: application/json" \
  -d '{
    "title": "ReferenceError: x is not defined",
    "category": "JavaScript",
    "patterns": ["referenceerror", "is not defined"],
    "steps": [
      "Declare the variable before using it: let x = value",
      "Check for typos in the variable name",
      "Ensure the variable is in the correct scope"
    ]
  }'
```
