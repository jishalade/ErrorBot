const express = require("express");
const router = express.Router();

module.exports = (db) => {

  // GET all errors
  router.get("/", (req, res) => {
    try {
      const errors = db.all("SELECT * FROM errors ORDER BY category, title");
      const result = errors.map((err) => ({
        ...err,
        patterns: db.all("SELECT pattern FROM patterns WHERE error_id = ?", [err.id]).map((p) => p.pattern),
        steps: db.all("SELECT step_text FROM resolution_steps WHERE error_id = ? ORDER BY step_order", [err.id]).map((s) => s.step_text),
      }));
      res.json({ success: true, data: result, count: result.length });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // GET single error
  router.get("/:id", (req, res) => {
    try {
      const error = db.get("SELECT * FROM errors WHERE id = ?", [req.params.id]);
      if (!error) return res.status(404).json({ success: false, error: "Not found" });
      error.patterns = db.all("SELECT pattern FROM patterns WHERE error_id = ?", [req.params.id]).map((p) => p.pattern);
      error.steps = db.all("SELECT step_text FROM resolution_steps WHERE error_id = ? ORDER BY step_order", [req.params.id]).map((s) => s.step_text);
      res.json({ success: true, data: error });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // POST create error
  router.post("/", (req, res) => {
    const { title, category, patterns, steps } = req.body;
    if (!title || !category || !patterns?.length || !steps?.length)
      return res.status(400).json({ success: false, error: "title, category, patterns[], steps[] are all required." });
    try {
      const { lastInsertRowid: errorId } = db.run("INSERT INTO errors (title, category) VALUES (?, ?)", [title, category]);
      patterns.forEach((p) => db.run("INSERT INTO patterns (error_id, pattern) VALUES (?, ?)", [errorId, p.toLowerCase().trim()]));
      steps.forEach((s, i) => db.run("INSERT INTO resolution_steps (error_id, step_order, step_text) VALUES (?, ?, ?)", [errorId, i + 1, s.trim()]));
      db.save();
      res.status(201).json({ success: true, message: "Error entry created.", id: errorId });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // PUT update error
  router.put("/:id", (req, res) => {
    const { title, category, patterns, steps } = req.body;
    try {
      if (!db.get("SELECT id FROM errors WHERE id = ?", [req.params.id]))
        return res.status(404).json({ success: false, error: "Not found" });
      if (title) db.run("UPDATE errors SET title = ? WHERE id = ?", [title, req.params.id]);
      if (category) db.run("UPDATE errors SET category = ? WHERE id = ?", [category, req.params.id]);
      if (patterns) {
        db.run("DELETE FROM patterns WHERE error_id = ?", [req.params.id]);
        patterns.forEach((p) => db.run("INSERT INTO patterns (error_id, pattern) VALUES (?, ?)", [req.params.id, p.toLowerCase().trim()]));
      }
      if (steps) {
        db.run("DELETE FROM resolution_steps WHERE error_id = ?", [req.params.id]);
        steps.forEach((s, i) => db.run("INSERT INTO resolution_steps (error_id, step_order, step_text) VALUES (?, ?, ?)", [req.params.id, i + 1, s.trim()]));
      }
      db.save();
      res.json({ success: true, message: "Updated." });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // DELETE error
  router.delete("/:id", (req, res) => {
    try {
      if (!db.get("SELECT id FROM errors WHERE id = ?", [req.params.id]))
        return res.status(404).json({ success: false, error: "Not found" });
      db.run("DELETE FROM patterns WHERE error_id = ?", [req.params.id]);
      db.run("DELETE FROM resolution_steps WHERE error_id = ?", [req.params.id]);
      db.run("DELETE FROM errors WHERE id = ?", [req.params.id]);
      db.save();
      res.json({ success: true, message: "Deleted." });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  return router;
};
