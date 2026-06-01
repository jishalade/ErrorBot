const express = require("express");
const multer = require("multer");
const Groq = require("groq-sdk");
const { v4: uuidv4 } = require("uuid");
const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (!file.mimetype.startsWith("image/")) return cb(new Error("Only image files allowed."));
    cb(null, true);
  },
});

function searchDatabase(db, text) {
  const lower = text.toLowerCase();
  const words = lower.split(/\s+/).filter((w) => w.length > 2);
  if (!words.length) return null;

  // Search patterns, titles, and categories
  for (const word of words) {
    const candidates = db.all(
      "SELECT DISTINCT e.id FROM errors e JOIN patterns p ON p.error_id = e.id WHERE p.pattern LIKE ? OR LOWER(e.title) LIKE ? OR LOWER(e.category) LIKE ?",
      [`%${word}%`, `%${word}%`, `%${word}%`]
    );
    if (candidates.length) {
      const err = db.get("SELECT * FROM errors WHERE id = ?", [candidates[0].id]);
      if (err) {
        err.steps = db.all("SELECT step_text FROM resolution_steps WHERE error_id = ? ORDER BY step_order", [err.id]).map((s) => s.step_text);
        err.patterns = db.all("SELECT pattern FROM patterns WHERE error_id = ?", [err.id]).map((p) => p.pattern);
        return err;
      }
    }
  }
  return null;
}

module.exports = (db) => {
  const client = new Groq({ apiKey: process.env.GROQ_API_KEY });

  router.post("/", upload.single("image"), async (req, res) => {
    const { message = "", session_id } = req.body;
    const sessionId = session_id || uuidv4();

    if (!req.file && !message.trim())
      return res.status(400).json({ success: false, error: "Provide an image or message." });

    try {
      db.run("INSERT INTO chat_history (session_id, role, content, has_image) VALUES (?, ?, ?, ?)",
        [sessionId, "user", message || "[Image uploaded]", req.file ? 1 : 0]);
      db.save();

      let detectedError = message;
      let errorType = "";
      let confidence = "high";

      // Step 1: Vision — extract error from screenshot
      if (req.file) {
        const base64Image = req.file.buffer.toString("base64");
        const mediaType = req.file.mimetype;

        const visionResponse = await client.chat.completions.create({
          model: "meta-llama/llama-4-scout-17b-16e-instruct",
          max_tokens: 500,
          messages: [{
            role: "user",
            content: [
              { type: "image_url", image_url: { url: `data:${mediaType};base64,${base64Image}` } },
              {
                type: "text",
                text: `Analyze this screenshot and extract the exact error message or error code visible.
Return ONLY valid JSON, no markdown, no extra text:
{"detected_error": "exact error text", "error_type": "category like TypeError/CORS/HTTP500/node-gyp", "confidence": "high|medium|low"}
If no error visible: {"detected_error": "", "error_type": "unknown", "confidence": "low"}`
              }
            ]
          }]
        });

        try {
          const raw = visionResponse.choices[0].message.content.replace(/```json|```/g, "").trim();
          const parsed = JSON.parse(raw);
          detectedError = parsed.detected_error || message;
          errorType = parsed.error_type || "";
          confidence = parsed.confidence || "medium";
        } catch (e) {
          detectedError = visionResponse.choices[0].message.content.slice(0, 300);
        }
      }

      // Step 2: Search DB
      const searchQuery = `${detectedError} ${errorType} ${message}`;
      const dbMatch = searchQuery.trim() ? searchDatabase(db, searchQuery) : null;

      let responseData;

      if (dbMatch) {
        responseData = {
          source: "database",
          detected_error: detectedError,
          error_type: errorType || dbMatch.category,
          confidence,
          match: { id: dbMatch.id, title: dbMatch.title, category: dbMatch.category, steps: dbMatch.steps }
        };
      } else if (detectedError) {
        // Step 3: AI fallback — generate resolution via Groq text model
        const aiResponse = await client.chat.completions.create({
          model: "llama-3.1-8b-instant",
          max_tokens: 1000,
          messages: [{
            role: "user",
            content: `You are a senior developer. Give a concise step-by-step resolution for this error:
Error: "${detectedError}"
Type: "${errorType}"

Return ONLY valid JSON, no markdown, no extra text:
{"title": "short error title", "category": "error category", "steps": ["step 1 with specific command", "step 2", "step 3", "step 4", "step 5"]}`
          }]
        });

        try {
          const raw = aiResponse.choices[0].message.content.replace(/```json|```/g, "").trim();
          const parsed = JSON.parse(raw);
          responseData = {
            source: "ai_generated",
            detected_error: detectedError,
            error_type: errorType || parsed.category,
            confidence,
            match: {
              title: parsed.title || detectedError,
              category: parsed.category || errorType || "General",
              steps: parsed.steps || []
            }
          };
        } catch (e) {
          responseData = {
            source: "ai_generated",
            detected_error: detectedError,
            error_type: errorType,
            confidence: "low",
            match: { title: detectedError, category: "General", steps: ["Could not parse AI response. Please try again."] }
          };
        }
      } else {
        responseData = {
          source: "none",
          detected_error: "",
          message: "No error detected. Ensure the error is visible in the screenshot, or type it directly."
        };
      }

      db.run("INSERT INTO chat_history (session_id, role, content) VALUES (?, ?, ?)",
        [sessionId, "assistant", JSON.stringify(responseData)]);
      db.save();

      res.json({ success: true, session_id: sessionId, data: responseData });

    } catch (err) {
      console.error("Chat error:", err.message);
      res.status(500).json({ success: false, error: err.message });
    }
  });

  router.get("/history/:sessionId", (req, res) => {
    try {
      const history = db.all("SELECT * FROM chat_history WHERE session_id = ? ORDER BY created_at ASC", [req.params.sessionId]);
      res.json({ success: true, data: history });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  router.delete("/history/:sessionId", (req, res) => {
    try {
      db.run("DELETE FROM chat_history WHERE session_id = ?", [req.params.sessionId]);
      db.save();
      res.json({ success: true, message: "History cleared." });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  return router;
};
