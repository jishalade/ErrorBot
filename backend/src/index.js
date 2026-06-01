require("dotenv").config();
const express = require("express");
const cors = require("cors");
const rateLimit = require("express-rate-limit");
const { initDB } = require("./db/database");
const errorsRouter = require("./routes/errors");
const chatRouter = require("./routes/chat");

const app = express();
app.set("trust proxy", 1);
const PORT = process.env.PORT || 5000;

app.use(cors({ origin: ["http://localhost:3000", "http://127.0.0.1:3000"] }));
app.use(express.json());
app.use("/api/chat", rateLimit({ windowMs: 60_000, max: 20, message: { success: false, error: "Too many requests." } }));

// DB init is async for sql.js
initDB().then((db) => {
  app.use("/api/errors", errorsRouter(db));
  app.use("/api/chat", chatRouter(db));

  app.get("/api/health", (req, res) => {
    const count = db.prepare("SELECT COUNT(*) as c FROM errors").get();
    res.json({ status: "ok", ai_provider: "Groq", errors_in_db: count?.c ?? 0, timestamp: new Date().toISOString() });
  });

  app.use((req, res) => res.status(404).json({ success: false, error: "Not found." }));
  app.use((err, req, res, next) => res.status(500).json({ success: false, error: err.message }));

  app.listen(PORT, () => {
    console.log(`\n🚀 ErrorBot running at http://localhost:${PORT}`);
    console.log(`📋 Health: http://localhost:${PORT}/api/health\n`);
  });
}).catch((err) => {
  console.error("❌ Failed to init database:", err);
  process.exit(1);
});
